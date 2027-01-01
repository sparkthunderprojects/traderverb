-- Wave 2: planned-maintenance batches. One job can cover many properties (annual gas checks, smoke alarm tests).
-- Tradespeople quote a price per property. The addresses stay private until a tradesperson is chosen.
alter table traderverb.agent_jobs add column properties int not null default 1 check (properties between 1 and 200);

create function traderverb.agent_post_batch(p_trade text, p_title text, p_description text, p_outcode text, p_town text, p_needed text, p_addresses text, p_invite uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid; lines text[]; n int;
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can post jobs.'; end if;
  select coalesce(array_agg(btrim(l)) filter (where btrim(l) <> ''), '{}') into lines from unnest(string_to_array(replace(coalesce(p_addresses, ''), E'\r', ''), E'\n')) as l;
  n := coalesce(array_length(lines, 1), 0);
  if n < 2 then raise exception 'Add at least two addresses, one on each line. For a single property, post a normal job.'; end if;
  if n > 200 then raise exception 'A batch can cover up to 200 properties.'; end if;
  if char_length(array_to_string(lines, E'\n')) > 20000 then raise exception 'That list of addresses is too long.'; end if;
  if (select count(*) from traderverb.agent_jobs where agent_id = traderverb.my_agency() and created_at > now() - interval '1 day') >= 30 then
    raise exception 'That is the limit of 30 jobs a day. Try again tomorrow.';
  end if;
  if p_invite is not null and not exists (select 1 from traderverb.traders where id = p_invite and status = 'approved' and plan = 'pro') then
    raise exception 'That tradesperson is not on the Contractor profile.';
  end if;
  insert into traderverb.agent_jobs (agent_id, posted_by, trade_slug, title, description, outcode, town, needed, address, invited_trader, properties)
  values (traderverb.my_agency(), auth.uid(), p_trade, btrim(p_title), btrim(p_description), upper(btrim(p_outcode)), btrim(coalesce(p_town, '')), coalesce(p_needed, 'flexible'),
    array_to_string(lines, E'\n'), p_invite, n)
  returning id into v;
  return v;
end $$;

-- How many properties a job covers. Not private: the addresses are, the count is not.
create function traderverb.job_properties(p_jobs uuid[]) returns table (id uuid, properties int)
language sql stable security definer set search_path = '' as $$
  select j.id, j.properties from traderverb.agent_jobs j where j.id = any (p_jobs[1:200]) and j.properties > 1
$$;

create or replace function traderverb.alert_agent_job() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if (select count(*) from traderverb.agent_jobs where created_at > now() - interval '1 hour') > 60 then return new; end if;
  for r in
    select t.email from traderverb.traders t
    where t.status = 'approved' and t.plan = 'pro' and t.alerts
      and (new.invited_trader is null or t.id = new.invited_trader)
      and traderverb.matches_job(t.trade_slugs, t.coverage, new.trade_slug, new.outcode)
    order by random() limit 25
  loop
    perform traderverb.send_alert(r.email, 'New job from a letting agent in ' || new.outcode,
      'Job: ' || new.title || E'\nTrade: ' || replace(new.trade_slug, '--', ' / ') || E'\nArea: ' || new.outcode ||
      case when new.properties > 1 then E'\nCovers: ' || new.properties || ' properties (quote a price per property)' else '' end ||
      E'\n\nLog in to read it and apply: https://traders.traderverb.co.uk/dashboard/agent-jobs\n\nTo stop these emails, untick email alerts in your dashboard.');
  end loop;
  return new;
exception when others then
  raise warning 'traderverb agent job alert failed: %', sqlerrm;
  return new;
end $$;

revoke execute on function traderverb.agent_post_batch(text,text,text,text,text,text,text,uuid), traderverb.job_properties(uuid[]) from public, anon;
grant execute on function traderverb.agent_post_batch(text,text,text,text,text,text,text,uuid), traderverb.job_properties(uuid[]) to authenticated;
