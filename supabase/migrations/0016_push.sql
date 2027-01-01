-- Wave 2: phone alerts (web push). Devices are stored per person and firm. Sending is done by the site's /api/push/send route,
-- which the database calls with a shared secret kept in the Supabase vault as traderverb_push_secret. Without that secret nothing is sent.
create table traderverb.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) between 20 and 200),
  auth text not null check (char_length(auth) between 10 and 100),
  created_at timestamptz not null default now()
);
create index push_subscriptions_trader on traderverb.push_subscriptions (trader_id);
alter table traderverb.push_subscriptions enable row level security;
grant all on traderverb.push_subscriptions to service_role;

create function traderverb.push_subscribe(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := traderverb.my_trader();
begin
  if me is null or auth.uid() is null then raise exception 'Create your business profile first.'; end if;
  if (select count(*) from traderverb.push_subscriptions where user_id = auth.uid() and endpoint <> p_endpoint) >= 10 then
    raise exception 'That is the limit of 10 devices. Turn alerts off on one you no longer use.';
  end if;
  insert into traderverb.push_subscriptions (trader_id, user_id, endpoint, p256dh, auth) values (me, auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set trader_id = excluded.trader_id, user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

create function traderverb.push_unsubscribe(p_endpoint text) returns void language sql security definer set search_path = '' as $$
  delete from traderverb.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid()
$$;

create function traderverb.push_has_endpoint(p_endpoint text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from traderverb.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid())
$$;

create function traderverb.push_to_traders(p_traders uuid[], p_title text, p_body text, p_url text) returns void
language plpgsql security definer set search_path = '' as $$
declare secret text;
begin
  if p_traders is null or array_length(p_traders, 1) is null then return; end if;
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'traderverb_push_secret';
  if secret is null then return; end if;
  perform net.http_post(
    url := 'https://traderverb.co.uk/api/push/send',
    headers := jsonb_build_object('x-push-secret', secret, 'Content-Type', 'application/json'),
    body := jsonb_build_object('traders', to_jsonb(p_traders), 'title', left(p_title, 80), 'body', left(p_body, 140), 'url', p_url));
end $$;

-- A new job or quote request reaches the phones of matching tradespeople who turned alerts on.
create function traderverb.push_new_lead() returns trigger language plpgsql security definer set search_path = '' as $$
declare ids uuid[];
begin
  if (select count(*) from traderverb.leads where created_at > now() - interval '1 hour') > 40 then return new; end if;
  select coalesce(array_agg(x.id), '{}') into ids from (
    select t.id from traderverb.traders t
    where t.status = 'approved' and exists (select 1 from traderverb.push_subscriptions s where s.trader_id = t.id)
      and (t.id = new.trader_id or (new.trader_id is null and traderverb.matches_job(t.trade_slugs, t.coverage, new.trade_slug, new.outcode)))
    order by random() limit 25) x;
  perform traderverb.push_to_traders(ids, case when new.trader_id is null then 'New job in ' else 'New quote request in ' end || new.outcode, new.title, '/dashboard');
  return new;
exception when others then
  raise warning 'traderverb lead push failed: %', sqlerrm;
  return new;
end $$;
create trigger push_new_lead after insert on traderverb.leads for each row execute function traderverb.push_new_lead();

create function traderverb.push_new_agent_job() returns trigger language plpgsql security definer set search_path = '' as $$
declare ids uuid[];
begin
  if (select count(*) from traderverb.agent_jobs where created_at > now() - interval '1 hour') > 60 then return new; end if;
  select coalesce(array_agg(x.id), '{}') into ids from (
    select t.id from traderverb.traders t
    where t.status = 'approved' and t.plan = 'pro' and exists (select 1 from traderverb.push_subscriptions s where s.trader_id = t.id)
      and (new.invited_trader is null or t.id = new.invited_trader)
      and traderverb.matches_job(t.trade_slugs, t.coverage, new.trade_slug, new.outcode)
    order by random() limit 25) x;
  perform traderverb.push_to_traders(ids, 'New job from a letting agent in ' || new.outcode,
    new.title || case when new.properties > 1 then ' (' || new.properties || ' properties)' else '' end, '/dashboard/agent-jobs');
  return new;
exception when others then
  raise warning 'traderverb agent job push failed: %', sqlerrm;
  return new;
end $$;
create trigger push_new_agent_job after insert on traderverb.agent_jobs for each row execute function traderverb.push_new_agent_job();

create function traderverb.push_new_message() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.sender = 'customer' then
    perform traderverb.push_to_traders(array[new.trader_id], 'New message', left(new.body, 100), '/messages/' || new.lead_id || '/' || new.trader_id);
  end if;
  return new;
exception when others then
  raise warning 'traderverb message push failed: %', sqlerrm;
  return new;
end $$;
create trigger push_new_message after insert on traderverb.messages for each row execute function traderverb.push_new_message();

revoke execute on function traderverb.push_subscribe(text,text,text), traderverb.push_unsubscribe(text), traderverb.push_has_endpoint(text),
  traderverb.push_to_traders(uuid[],text,text,text) from public, anon, authenticated;
grant execute on function traderverb.push_subscribe(text,text,text), traderverb.push_unsubscribe(text), traderverb.push_has_endpoint(text) to authenticated;
