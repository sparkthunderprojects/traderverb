-- Phase 3: agent-confirmed work history, private shortlist, repeat booking (send a job to one tradesperson).

alter table traderverb.agent_jobs add column completed_at timestamptz;
alter table traderverb.agent_jobs add column invited_trader uuid references traderverb.traders(id) on delete set null;

create table traderverb.agent_shortlist (
  agent_id uuid not null,
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  primary key (agent_id, trader_id)
);
alter table traderverb.agent_shortlist enable row level security;

-- Job alerts now respect a job sent to one tradesperson.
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
      E'\n\nLog in to read it and apply: https://traders.traderverb.co.uk/dashboard/agent-jobs\n\nTo stop these emails, untick email alerts in your dashboard.');
  end loop;
  return new;
exception when others then
  raise warning 'traderverb agent job alert failed: %', sqlerrm;
  return new;
end $$;

-- Posting: optional p_invite sends the job to one tradesperson only (used by "Use them again").
drop function traderverb.agent_post_job(text, text, text, text, text, text, text);
create function traderverb.agent_post_job(p_trade text, p_title text, p_description text, p_outcode text, p_town text, p_needed text, p_address text, p_invite uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can post jobs.'; end if;
  if (select count(*) from traderverb.agent_jobs where agent_id = traderverb.my_agency() and created_at > now() - interval '1 day') >= 30 then
    raise exception 'That is the limit of 30 jobs a day. Try again tomorrow.';
  end if;
  if p_invite is not null and not exists (select 1 from traderverb.traders where id = p_invite and status = 'approved' and plan = 'pro') then
    raise exception 'That tradesperson is not on the Contractor profile.';
  end if;
  insert into traderverb.agent_jobs (agent_id, posted_by, trade_slug, title, description, outcode, town, needed, address, invited_trader)
  values (traderverb.my_agency(), auth.uid(), p_trade, btrim(p_title), btrim(p_description), upper(btrim(p_outcode)), btrim(coalesce(p_town, '')), coalesce(p_needed, 'flexible'), btrim(coalesce(p_address, '')), p_invite)
  returning id into v;
  return v;
end $$;

-- A job sent to one tradesperson is only visible to, and open to, that tradesperson.
create or replace function traderverb.trader_agent_jobs()
returns table (id uuid, title text, trade_slug text, outcode text, town text, needed text, description text, status text, created_at timestamptz,
  applicants int, applied boolean, my_message text, my_price_pence int, chosen_me boolean, address text)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := traderverb.my_trader();
begin
  if not exists (select 1 from traderverb.traders t where t.id = me and t.status = 'approved' and t.plan = 'pro') then
    raise exception 'Agents'' jobs are part of the Contractor profile.';
  end if;
  return query
  select j.id, j.title, j.trade_slug, j.outcode, j.town, j.needed, j.description, j.status, j.created_at,
    (select count(*) from traderverb.job_applications a where a.job_id = j.id)::int,
    exists (select 1 from traderverb.job_applications a where a.job_id = j.id and a.trader_id = me),
    (select a.message from traderverb.job_applications a where a.job_id = j.id and a.trader_id = me),
    (select a.price_pence from traderverb.job_applications a where a.job_id = j.id and a.trader_id = me),
    j.chosen_trader = me,
    case when j.chosen_trader = me then j.address else '' end
  from traderverb.agent_jobs j
  join traderverb.traders t on t.id = me
  where (j.status = 'open' and (j.invited_trader is null or j.invited_trader = me) and traderverb.matches_job(t.trade_slugs, t.coverage, j.trade_slug, j.outcode))
     or j.chosen_trader = me
     or exists (select 1 from traderverb.job_applications a where a.job_id = j.id and a.trader_id = me)
  order by (j.status = 'open') desc, j.created_at desc limit 100;
end $$;

create or replace function traderverb.trader_apply(p_job uuid, p_message text, p_price_pence int default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := traderverb.my_trader();
begin
  if not exists (select 1 from traderverb.traders t where t.id = me and t.status = 'approved' and t.plan = 'pro') then
    raise exception 'Agents'' jobs are part of the Contractor profile.';
  end if;
  if not exists (select 1 from traderverb.agent_jobs j join traderverb.traders t on t.id = me
    where j.id = p_job and j.status = 'open' and (j.invited_trader is null or j.invited_trader = me)
      and traderverb.matches_job(t.trade_slugs, t.coverage, j.trade_slug, j.outcode)) then
    raise exception 'This job is closed or is not in your trades and areas.';
  end if;
  insert into traderverb.job_applications (job_id, trader_id, message, price_pence) values (p_job, me, btrim(p_message), p_price_pence)
  on conflict (job_id, trader_id) do update set message = excluded.message, price_pence = excluded.price_pence;
end $$;

-- The agent's own jobs, now with completion and who was chosen.
drop function traderverb.agent_my_jobs();
create function traderverb.agent_my_jobs()
returns table (id uuid, title text, trade_slug text, outcode text, town text, needed text, description text, address text, status text, created_at timestamptz,
  applicants int, chosen_trader uuid, completed_at timestamptz, chosen_name text, chosen_slug text, invited_trader uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can see jobs.'; end if;
  return query
  select j.id, j.title, j.trade_slug, j.outcode, j.town, j.needed, j.description, j.address, j.status, j.created_at,
    (select count(*) from traderverb.job_applications a where a.job_id = j.id)::int, j.chosen_trader, j.completed_at,
    c.business_name, c.slug, j.invited_trader
  from traderverb.agent_jobs j left join traderverb.traders c on c.id = j.chosen_trader
  where j.agent_id = traderverb.my_agency()
  order by (j.status = 'open') desc, j.created_at desc limit 100;
end $$;

-- The agent confirms the chosen tradesperson did the job. This is what profiles count.
create function traderverb.agent_complete_job(p_job uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from traderverb.agent_jobs j where j.id = p_job and j.agent_id = traderverb.my_agency() and j.status = 'closed' and j.chosen_trader is not null) then
    raise exception 'Choose a tradesperson and close the job first.';
  end if;
  update traderverb.agent_jobs set completed_at = coalesce(completed_at, now()) where id = p_job;
end $$;

create function traderverb.agent_shortlist_set(p_trader uuid, p_on boolean, p_note text default '') returns void language plpgsql security definer set search_path = '' as $$
declare ag uuid := traderverb.my_agency();
begin
  if ag is null then raise exception 'Only letting agents on Homeverb can do this.'; end if;
  if p_on then
    if not exists (select 1 from traderverb.traders where id = p_trader and status = 'approved' and plan = 'pro') then raise exception 'That tradesperson is not on the Contractor profile.'; end if;
    insert into traderverb.agent_shortlist (agent_id, trader_id, note) values (ag, p_trader, left(btrim(coalesce(p_note, '')), 300))
    on conflict (agent_id, trader_id) do update set note = excluded.note;
  else
    delete from traderverb.agent_shortlist where agent_id = ag and trader_id = p_trader;
  end if;
end $$;

-- Search: now with the agent's own shortlist, a can-start filter, and completed-job counts.
drop function traderverb.agent_search_traders(text, text, text, boolean);
create function traderverb.agent_search_traders(p_trade text default null, p_outcode text default null, p_town text default null, p_insured boolean default false, p_regulars boolean default false)
returns table (id uuid, slug text, business_name text, trade_slugs text[], town text, coverage text[], phone text, email text, website text,
  checked_id boolean, checked_insurance boolean, checked_address boolean, review_count integer, featured boolean,
  jobs_completed integer, shortlisted boolean, note text)
language plpgsql stable security definer set search_path = '' as $$
declare ag uuid := traderverb.my_agency();
begin
  if ag is null then raise exception 'Only letting agents on Homeverb can search.'; end if;
  return query
  select t.id, t.slug, t.business_name, t.trade_slugs, t.town, t.coverage, t.phone, t.email, t.website,
    t.checked_id, t.checked_insurance, t.checked_address,
    (select count(*) from traderverb.reviews r where r.trader_id = t.id and r.status = 'published')::int,
    coalesce(t.featured_until >= current_date, false),
    (select count(*) from traderverb.agent_jobs j where j.chosen_trader = t.id and j.completed_at is not null)::int,
    s.trader_id is not null, coalesce(s.note, '')
  from traderverb.traders t left join traderverb.agent_shortlist s on s.trader_id = t.id and s.agent_id = ag
  where t.status = 'approved' and t.plan = 'pro'
    and (coalesce(p_trade, '') = '' or exists (select 1 from unnest(t.trade_slugs) x where x = p_trade or starts_with(x, p_trade || '--') or starts_with(p_trade, x || '--')))
    and (coalesce(p_outcode, '') = '' or upper(p_outcode) = any (t.coverage) or substring(upper(p_outcode) from '^[A-Z]+') = any (t.coverage))
    and (coalesce(p_town, '') = '' or t.town ilike '%' || p_town || '%')
    and (not coalesce(p_insured, false) or t.checked_insurance)
    and (not coalesce(p_regulars, false) or s.trader_id is not null)
  order by t.business_name limit 100;
end $$;

-- Profile: adds completed jobs, shortlist state, start date and document expiry dates (facts only).
create or replace function traderverb.agent_trader_profile(p_slug text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t record; ag uuid := traderverb.my_agency(); sl record;
begin
  if ag is null then raise exception 'Only letting agents on Homeverb can view this.'; end if;
  select * into t from traderverb.traders where slug = p_slug and status = 'approved' and plan = 'pro';
  if not found then return null; end if;
  select * into sl from traderverb.agent_shortlist where agent_id = ag and trader_id = t.id;
  return jsonb_build_object(
    'id', t.id, 'slug', t.slug, 'business_name', t.business_name, 'description', t.description, 'trade_slugs', t.trade_slugs,
    'town', t.town, 'coverage', t.coverage, 'phone', t.phone, 'email', t.email, 'website', t.website,
    'checked_id', t.checked_id, 'checked_insurance', t.checked_insurance, 'checked_address', t.checked_address,
    'featured', coalesce(t.featured_until >= current_date, false),
    'review_count', (select count(*) from traderverb.reviews r where r.trader_id = t.id and r.status = 'published'),
    'jobs_completed', (select count(*) from traderverb.agent_jobs j where j.chosen_trader = t.id and j.completed_at is not null),
    'shortlisted', sl.trader_id is not null, 'note', coalesce(sl.note, ''),
    'qualifications', coalesce((select jsonb_agg(q.label) from traderverb.trader_qualifications(t.id) q), '[]'::jsonb),
    'services', coalesce((select jsonb_agg(jsonb_build_object('title', s.title, 'description', s.description, 'price_pence', s.price_pence) order by s.created_at) from traderverb.trader_services s where s.trader_id = t.id), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('author_name', r.author_name, 'rating', r.rating, 'body', r.body, 'trader_reply', r.trader_reply, 'created_at', r.created_at) order by r.created_at desc)
      from (select * from traderverb.reviews where trader_id = t.id and status = 'published' order by created_at desc limit 20) r), '[]'::jsonb)
  );
end $$;

revoke execute on function traderverb.agent_post_job(text, text, text, text, text, text, text, uuid), traderverb.agent_my_jobs(), traderverb.agent_complete_job(uuid),
  traderverb.agent_shortlist_set(uuid, boolean, text), traderverb.agent_search_traders(text, text, text, boolean, boolean), traderverb.agent_trader_profile(text) from public, anon;
grant execute on function traderverb.agent_post_job(text, text, text, text, text, text, text, uuid), traderverb.agent_my_jobs(), traderverb.agent_complete_job(uuid),
  traderverb.agent_shortlist_set(uuid, boolean, text), traderverb.agent_search_traders(text, text, text, boolean, boolean), traderverb.agent_trader_profile(text) to authenticated;
