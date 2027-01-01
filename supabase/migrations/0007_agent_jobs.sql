-- Letting agents on Homeverb: find Contractor-profile traders, and post jobs for them to apply to.
-- Homeverb agents and Traderverb traders both sign in through the same Supabase Auth. Every read and write
-- here goes through the functions below, which check who is calling. The tables have no direct access.

create table traderverb.agent_jobs (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid,
  posted_by uuid references auth.users(id) on delete set null,
  trade_slug text not null,
  title text not null check (char_length(title) between 3 and 100),
  description text not null check (char_length(description) between 10 and 2000),
  outcode text not null check (outcode ~ '^[A-Z]{1,2}[0-9][A-Z0-9]?$'),
  town text not null default '' check (char_length(town) <= 80),
  needed text not null default 'flexible' check (needed in ('urgent','week','fortnight','month','flexible')),
  address text not null default '' check (char_length(address) <= 300),
  status text not null default 'open' check (status in ('open','closed')),
  chosen_trader uuid references traderverb.traders(id) on delete set null,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index agent_jobs_open_idx on traderverb.agent_jobs (status, outcode);
create index agent_jobs_agent_idx on traderverb.agent_jobs (agent_id, created_at desc);

create table traderverb.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references traderverb.agent_jobs(id) on delete cascade,
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  message text not null check (char_length(message) between 3 and 1000),
  price_pence int check (price_pence is null or price_pence between 1 and 100000000),
  created_at timestamptz not null default now(),
  unique (job_id, trader_id)
);
create index job_applications_trader_idx on traderverb.job_applications (trader_id);

alter table traderverb.agent_jobs enable row level security;
alter table traderverb.job_applications enable row level security;
revoke all on traderverb.agent_jobs, traderverb.job_applications from anon, authenticated;

create function traderverb.my_agency() returns uuid language sql stable security definer set search_path = '' as $$
  select agent_id from homeverb.agent_users where id = auth.uid()
$$;

-- Approved traders on the Contractor profile plan, A to Z. No ranking.
create function traderverb.agent_search_traders(p_trade text default null, p_outcode text default null, p_town text default null, p_insured boolean default false)
returns table (id uuid, slug text, business_name text, trade_slugs text[], town text, coverage text[], phone text, email text, website text,
  checked_id boolean, checked_insurance boolean, checked_address boolean, review_count int, featured boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can search.'; end if;
  return query
  select t.id, t.slug, t.business_name, t.trade_slugs, t.town, t.coverage, t.phone, t.email, t.website,
    t.checked_id, t.checked_insurance, t.checked_address,
    (select count(*) from traderverb.reviews r where r.trader_id = t.id and r.status = 'published')::int,
    coalesce(t.featured_until >= current_date, false)
  from traderverb.traders t
  where t.status = 'approved' and t.plan = 'pro'
    and (coalesce(p_trade, '') = '' or exists (select 1 from unnest(t.trade_slugs) s where s = p_trade or starts_with(s, p_trade || '--') or starts_with(p_trade, s || '--')))
    and (coalesce(p_outcode, '') = '' or upper(p_outcode) = any (t.coverage) or substring(upper(p_outcode) from '^[A-Z]+') = any (t.coverage))
    and (coalesce(p_town, '') = '' or t.town ilike '%' || p_town || '%')
    and (not coalesce(p_insured, false) or t.checked_insurance)
  order by t.business_name
  limit 100;
end $$;

create function traderverb.agent_post_job(p_trade text, p_title text, p_description text, p_outcode text, p_town text, p_needed text, p_address text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can post jobs.'; end if;
  if (select count(*) from traderverb.agent_jobs where agent_id = traderverb.my_agency() and created_at > now() - interval '1 day') >= 30 then
    raise exception 'That is the limit of 30 jobs a day. Try again tomorrow.';
  end if;
  insert into traderverb.agent_jobs (agent_id, posted_by, trade_slug, title, description, outcode, town, needed, address)
  values (traderverb.my_agency(), auth.uid(), p_trade, btrim(p_title), btrim(p_description), upper(btrim(p_outcode)), btrim(coalesce(p_town, '')), coalesce(p_needed, 'flexible'), btrim(coalesce(p_address, '')))
  returning id into v;
  return v;
end $$;

create function traderverb.agent_my_jobs()
returns table (id uuid, title text, trade_slug text, outcode text, town text, needed text, description text, address text, status text, created_at timestamptz, applicants int, chosen_trader uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can see jobs.'; end if;
  return query
  select j.id, j.title, j.trade_slug, j.outcode, j.town, j.needed, j.description, j.address, j.status, j.created_at,
    (select count(*) from traderverb.job_applications a where a.job_id = j.id)::int, j.chosen_trader
  from traderverb.agent_jobs j where j.agent_id = traderverb.my_agency()
  order by (j.status = 'open') desc, j.created_at desc limit 100;
end $$;

create function traderverb.agent_job_applicants(p_job uuid)
returns table (trader_id uuid, slug text, business_name text, trade_slugs text[], town text, phone text, email text, website text,
  checked_id boolean, checked_insurance boolean, checked_address boolean, review_count int, message text, price_pence int, applied_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from traderverb.agent_jobs j where j.id = p_job and j.agent_id = traderverb.my_agency()) then raise exception 'Job not found.'; end if;
  return query
  select t.id, t.slug, t.business_name, t.trade_slugs, t.town, t.phone, t.email, t.website, t.checked_id, t.checked_insurance, t.checked_address,
    (select count(*) from traderverb.reviews r where r.trader_id = t.id and r.status = 'published')::int,
    a.message, a.price_pence, a.created_at
  from traderverb.job_applications a join traderverb.traders t on t.id = a.trader_id
  where a.job_id = p_job and t.status = 'approved'
  order by a.created_at;
end $$;

create function traderverb.agent_close_job(p_job uuid, p_chosen uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from traderverb.agent_jobs j where j.id = p_job and j.agent_id = traderverb.my_agency()) then raise exception 'Job not found.'; end if;
  if p_chosen is not null and not exists (select 1 from traderverb.job_applications a where a.job_id = p_job and a.trader_id = p_chosen) then
    raise exception 'That tradesperson did not apply for this job.';
  end if;
  update traderverb.agent_jobs set status = 'closed', chosen_trader = p_chosen, closed_at = now() where id = p_job;
end $$;

-- The trader's view. The address only reaches the trader the agent chose.
create function traderverb.trader_agent_jobs()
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
  where (j.status = 'open' and traderverb.matches_job(t.trade_slugs, t.coverage, j.trade_slug, j.outcode))
     or j.chosen_trader = me
     or exists (select 1 from traderverb.job_applications a where a.job_id = j.id and a.trader_id = me)
  order by (j.status = 'open') desc, j.created_at desc limit 100;
end $$;

create function traderverb.trader_apply(p_job uuid, p_message text, p_price_pence int default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := traderverb.my_trader();
begin
  if not exists (select 1 from traderverb.traders t where t.id = me and t.status = 'approved' and t.plan = 'pro') then
    raise exception 'Agents'' jobs are part of the Contractor profile.';
  end if;
  if not exists (select 1 from traderverb.agent_jobs j join traderverb.traders t on t.id = me
    where j.id = p_job and j.status = 'open' and traderverb.matches_job(t.trade_slugs, t.coverage, j.trade_slug, j.outcode)) then
    raise exception 'This job is closed or is not in your trades and areas.';
  end if;
  insert into traderverb.job_applications (job_id, trader_id, message, price_pence) values (p_job, me, btrim(p_message), p_price_pence)
  on conflict (job_id, trader_id) do update set message = excluded.message, price_pence = excluded.price_pence;
end $$;

revoke execute on function traderverb.my_agency(), traderverb.agent_search_traders(text, text, text, boolean), traderverb.agent_post_job(text, text, text, text, text, text, text),
  traderverb.agent_my_jobs(), traderverb.agent_job_applicants(uuid), traderverb.agent_close_job(uuid, uuid), traderverb.trader_agent_jobs(), traderverb.trader_apply(uuid, text, int) from public, anon;
grant execute on function traderverb.my_agency(), traderverb.agent_search_traders(text, text, text, boolean), traderverb.agent_post_job(text, text, text, text, text, text, text),
  traderverb.agent_my_jobs(), traderverb.agent_job_applicants(uuid), traderverb.agent_close_job(uuid, uuid), traderverb.trader_agent_jobs(), traderverb.trader_apply(uuid, text, int) to authenticated;
