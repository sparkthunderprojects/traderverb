-- The push route no longer needs the database's service-role key: the database sends the device details with each request,
-- and the route reports dead devices back through push_prune, which checks the shared secret itself.
create or replace function traderverb.push_to_traders(p_traders uuid[], p_title text, p_body text, p_url text) returns void
language plpgsql security definer set search_path = '' as $$
declare secret text; subs jsonb;
begin
  if p_traders is null or array_length(p_traders, 1) is null then return; end if;
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'traderverb_push_secret';
  if secret is null then return; end if;
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]'::jsonb) into subs
  from (select endpoint, p256dh, auth from traderverb.push_subscriptions where trader_id = any (p_traders) limit 500) s;
  if subs = '[]'::jsonb then return; end if;
  perform net.http_post(
    url := 'https://traderverb.co.uk/api/push/send',
    headers := jsonb_build_object('x-push-secret', secret, 'Content-Type', 'application/json'),
    body := jsonb_build_object('subs', subs, 'title', left(p_title, 80), 'body', left(p_body, 140), 'url', p_url));
end $$;

create function traderverb.push_prune(p_secret text, p_endpoints text[]) returns void language plpgsql security definer set search_path = '' as $$
declare secret text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'traderverb_push_secret';
  if secret is null or p_secret is distinct from secret then return; end if;
  delete from traderverb.push_subscriptions where endpoint = any (p_endpoints[1:500]);
end $$;
revoke execute on function traderverb.push_prune(text, text[]) from public, authenticated;
grant execute on function traderverb.push_prune(text, text[]) to anon;
