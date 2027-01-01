-- Phase 1: email matching Contractor-profile traders when a letting agent posts a job.
-- Area and trade only, never the address. Reuses traderverb.send_alert (Resend key in the vault).
create function traderverb.alert_agent_job() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if (select count(*) from traderverb.agent_jobs where created_at > now() - interval '1 hour') > 60 then return new; end if;
  for r in
    select t.email from traderverb.traders t
    where t.status = 'approved' and t.plan = 'pro' and t.alerts
      and traderverb.matches_job(t.trade_slugs, t.coverage, new.trade_slug, new.outcode)
    order by random() limit 25
  loop
    perform traderverb.send_alert(r.email, 'New job from a letting agent in ' || new.outcode,
      'Job: ' || new.title || E'\nTrade: ' || replace(new.trade_slug, '--', ' / ') || E'\nArea: ' || new.outcode ||
      E'\n\nLog in to read it and apply: https://traders.traderverb.co.uk/dashboard/agent-jobs\n\nTo stop these emails, untick email alerts in your dashboard.');
  end loop;
  return new;
exception when others then
  raise warning 'traderverb agent job alert failed: %', sqlerrm;
  return new; -- an alert must never block a job
end $$;
create trigger alert_agent_job after insert on traderverb.agent_jobs for each row execute function traderverb.alert_agent_job();
