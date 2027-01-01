-- Wave 2: tenant repair reports. An agent makes a link for a property; the tenant reports a fault without an account;
-- the agent reads it and, if they choose, sends it on as a job. Nobody is assigned automatically.
create table traderverb.repair_links (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null,
  label text not null check (char_length(label) between 3 and 200),
  outcode text not null check (outcode ~ '^[A-Z]{1,2}[0-9][A-Z0-9]?$'),
  token uuid not null unique default gen_random_uuid(),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index repair_links_agent on traderverb.repair_links (agent_id);
create table traderverb.repair_reports (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references traderverb.repair_links(id) on delete cascade,
  agent_id uuid not null,
  category text not null check (char_length(category) between 2 and 40),
  description text not null check (char_length(description) between 10 and 2000),
  tenant_name text not null default '' check (char_length(tenant_name) <= 100),
  tenant_phone text not null default '' check (char_length(tenant_phone) <= 30),
  access text not null default '' check (char_length(access) <= 300),
  status text not null default 'new' check (status in ('new','sent','dismissed')),
  job_id uuid,
  created_at timestamptz not null default now()
);
create index repair_reports_agent on traderverb.repair_reports (agent_id, created_at desc);
alter table traderverb.repair_links enable row level security;
alter table traderverb.repair_reports enable row level security;

-- Public: what the tenant sees when they open the link.
create function traderverb.repair_link_info(p_token uuid) returns table (label text, agency text)
language sql stable security definer set search_path = '' as $$
  select l.label, coalesce((select a.name from homeverb.agents a where a.id = l.agent_id), 'your letting agent')
  from traderverb.repair_links l where l.token = p_token and l.active
$$;

-- Public: the tenant sends a report. Limits stop one link, or one agency, being flooded.
create function traderverb.repair_report_submit(p_token uuid, p_category text, p_description text, p_name text, p_phone text, p_access text)
returns void language plpgsql security definer set search_path = '' as $$
declare l traderverb.repair_links%rowtype;
begin
  select * into l from traderverb.repair_links where token = p_token and active;
  if not found then raise exception 'This link is no longer in use. Contact your letting agent.'; end if;
  if char_length(btrim(coalesce(p_description, ''))) < 10 then raise exception 'Describe the problem in a sentence or two.'; end if;
  if (select count(*) from traderverb.repair_reports where link_id = l.id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Enough reports have been sent for this home today. Contact your letting agent directly.';
  end if;
  if (select count(*) from traderverb.repair_reports where agent_id = l.agent_id and created_at > now() - interval '1 day') >= 200 then
    raise exception 'Reports cannot be sent right now. Contact your letting agent directly.';
  end if;
  insert into traderverb.repair_reports (link_id, agent_id, category, description, tenant_name, tenant_phone, access)
  values (l.id, l.agent_id, left(btrim(coalesce(p_category, 'Other')), 40), left(btrim(p_description), 2000),
    left(btrim(coalesce(p_name, '')), 100), left(btrim(coalesce(p_phone, '')), 30), left(btrim(coalesce(p_access, '')), 300));
end $$;

-- Agents.
create function traderverb.agent_repair_link_create(p_label text, p_outcode text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can do this.'; end if;
  if (select count(*) from traderverb.repair_links where agent_id = traderverb.my_agency() and active) >= 500 then raise exception 'That is the limit of 500 active links.'; end if;
  insert into traderverb.repair_links (agent_id, label, outcode) values (traderverb.my_agency(), btrim(p_label), upper(btrim(p_outcode))) returning token into v;
  return v;
end $$;

create function traderverb.agent_repair_links() returns table (id uuid, label text, outcode text, token uuid, created_at timestamptz, reports int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can do this.'; end if;
  return query select l.id, l.label, l.outcode, l.token, l.created_at, (select count(*) from traderverb.repair_reports r where r.link_id = l.id)::int
    from traderverb.repair_links l where l.agent_id = traderverb.my_agency() and l.active order by l.created_at desc limit 500;
end $$;

create function traderverb.agent_repair_link_off(p_link uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can do this.'; end if;
  update traderverb.repair_links set active = false where id = p_link and agent_id = traderverb.my_agency();
end $$;

create function traderverb.agent_repair_reports() returns table (id uuid, label text, outcode text, category text, description text, tenant_name text, tenant_phone text, access text, status text, job_id uuid, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can do this.'; end if;
  return query select r.id, l.label, l.outcode, r.category, r.description, r.tenant_name, r.tenant_phone, r.access, r.status, r.job_id, r.created_at
    from traderverb.repair_reports r join traderverb.repair_links l on l.id = r.link_id
    where r.agent_id = traderverb.my_agency() order by (r.status = 'new') desc, r.created_at desc limit 200;
end $$;

create function traderverb.agent_repair_set(p_report uuid, p_status text, p_job uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can do this.'; end if;
  if p_status not in ('new','sent','dismissed') then raise exception 'Not allowed'; end if;
  if p_job is not null and not exists (select 1 from traderverb.agent_jobs where id = p_job and agent_id = traderverb.my_agency()) then raise exception 'Not allowed'; end if;
  update traderverb.repair_reports set status = p_status, job_id = case when p_status = 'sent' then p_job else null end
  where id = p_report and agent_id = traderverb.my_agency();
end $$;

revoke execute on function traderverb.repair_link_info(uuid), traderverb.repair_report_submit(uuid,text,text,text,text,text),
  traderverb.agent_repair_link_create(text,text), traderverb.agent_repair_links(), traderverb.agent_repair_link_off(uuid),
  traderverb.agent_repair_reports(), traderverb.agent_repair_set(uuid,text,uuid) from public, anon, authenticated;
grant execute on function traderverb.repair_link_info(uuid), traderverb.repair_report_submit(uuid,text,text,text,text,text) to anon, authenticated;
grant execute on function traderverb.agent_repair_link_create(text,text), traderverb.agent_repair_links(), traderverb.agent_repair_link_off(uuid),
  traderverb.agent_repair_reports(), traderverb.agent_repair_set(uuid,text,uuid) to authenticated;

-- Tenant contact details are not kept for long: reports are deleted after 90 days.
select cron.schedule('traderverb-repair-purge', '50 3 * * *', $$delete from traderverb.repair_reports where created_at < now() - interval '90 days'$$);
