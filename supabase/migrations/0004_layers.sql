-- Layers 2 to 7.

create function traderverb.matches_job(p_trades text[], p_coverage text[], p_slug text, p_outcode text) returns boolean language sql immutable set search_path = '' as $$
  select exists (select 1 from unnest(p_trades) s where s = p_slug or starts_with(p_slug, s || '--') or starts_with(s, p_slug || '--'))
    and (p_outcode = any (p_coverage) or substring(p_outcode from '^[A-Z]+') = any (p_coverage))
$$;

-- Plans and featured listings ------------------------------------------------
create table traderverb.plans (
  id text primary key, name text not null, sort int not null,
  price_pence int check (price_pence >= 0),          -- null = not announced yet
  monthly_jobs int check (monthly_jobs >= 0),        -- null = unlimited
  blurb text not null default ''
);
insert into traderverb.plans (id, name, sort, price_pence, blurb) values
  ('free', 'Free', 1, 0, 'Profile, photos, reviews, job requests, quotes and invoices.'),
  ('plus', 'Plus', 2, null, 'Everything in Free, with a job allowance set for busier traders.'),
  ('pro', 'Pro', 3, null, 'Everything in Plus, for firms that want the most work.');

alter table traderverb.traders add column plan text not null default 'free' references traderverb.plans(id);
alter table traderverb.traders add column featured_until date;
grant select (plan, featured_until) on traderverb.traders to anon, authenticated;

create or replace function traderverb.guard_trader() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') and not traderverb.is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'pending'; new.plan := 'free'; new.featured_until := null;
      new.checked_id := false; new.checked_insurance := false; new.checked_address := false;
    else
      new.owner_id := old.owner_id; new.slug := old.slug; new.status := old.status;
      new.plan := old.plan; new.featured_until := old.featured_until;
      new.checked_id := old.checked_id; new.checked_insurance := old.checked_insurance; new.checked_address := old.checked_address;
      if new.business_name is distinct from old.business_name then
        new.status := case when old.status = 'approved' then 'pending' else old.status end;
        new.checked_id := false; new.checked_insurance := false; new.checked_address := false;
      end if;
    end if;
  end if;
  return new;
end $$;

drop view traderverb.trader_listings;
create view traderverb.trader_listings with (security_invoker = true) as
  select t.id, t.owner_id, t.slug, t.business_name, t.trade_slugs, t.description, t.phone, t.website, t.town,
    t.coverage, t.status, t.checked_id, t.checked_insurance, t.checked_address, t.created_at, t.alerts,
    t.plan, t.featured_until, coalesce(t.featured_until >= current_date, false) as featured,
    coalesce(r.review_count, 0)::int as review_count, r.rating
  from traderverb.traders t
  left join (
    select trader_id, count(*) as review_count, round(avg(rating), 1)::float as rating
    from traderverb.reviews where status = 'published' group by trader_id
  ) r on r.trader_id = t.id;
grant select on traderverb.trader_listings to anon, authenticated;

create function traderverb.my_trader() returns uuid language sql stable security definer set search_path = '' as $$
  select id from traderverb.traders where owner_id = auth.uid()
$$;

-- Fixed-price services -------------------------------------------------------
create table traderverb.trader_services (
  id uuid primary key default gen_random_uuid(),
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 100),
  description text not null default '' check (char_length(description) <= 600),
  price_pence int not null check (price_pence between 100 and 10000000),
  created_at timestamptz not null default now()
);
alter table traderverb.leads add column service_id uuid references traderverb.trader_services(id) on delete set null;
alter table traderverb.leads add column preferred_date date;

-- Job handling ---------------------------------------------------------------
create table traderverb.lead_responses (
  lead_id uuid not null references traderverb.leads(id) on delete cascade,
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  status text not null check (status in ('accepted','declined')),
  stage text not null default 'new' check (stage in ('new','quoted','booked','completed','lost')),
  visit_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (lead_id, trader_id)
);
create table traderverb.response_notes (
  lead_id uuid not null references traderverb.leads(id) on delete cascade,
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  primary key (lead_id, trader_id)
);
create table traderverb.messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references traderverb.leads(id) on delete cascade,
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  sender text not null check (sender in ('customer','trader')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_thread_idx on traderverb.messages (lead_id, trader_id, created_at);

-- Definer helpers, so that policies on leads and responses do not call each other forever.
create function traderverb.accepted_count(p_lead uuid) returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from traderverb.lead_responses where lead_id = p_lead and status = 'accepted'
$$;
create function traderverb.has_accepted(p_lead uuid, p_trader uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from traderverb.lead_responses where lead_id = p_lead and trader_id = p_trader and status = 'accepted')
$$;
create function traderverb.is_lead_customer(p_lead uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from traderverb.leads where id = p_lead and customer_id = auth.uid())
$$;

-- Contact details are no longer readable straight from the table.
revoke select on traderverb.leads from authenticated;
grant select (id, trader_id, customer_id, trade_slug, title, details, outcode, status, created_at, service_id, preferred_date)
  on traderverb.leads to authenticated;

drop policy "send request" on traderverb.leads;
create policy "send request" on traderverb.leads for insert to anon, authenticated with check (
  status = 'open'
  and (customer_id is null or customer_id = auth.uid())
  and (trader_id is null or exists (select 1 from traderverb.traders t where t.id = trader_id and t.status = 'approved'))
  and (service_id is null or exists (select 1 from traderverb.trader_services s where s.id = service_id and s.trader_id = leads.trader_id))
);
drop policy "read requests" on traderverb.leads;
create policy "read requests" on traderverb.leads for select to authenticated using (
  customer_id = auth.uid()
  or traderverb.is_admin()
  or exists (
    select 1 from traderverb.traders t
    where t.owner_id = auth.uid() and t.status = 'approved' and (
      leads.trader_id = t.id
      or traderverb.has_accepted(leads.id, t.id)
      or (leads.trader_id is null and leads.status = 'open'
          and traderverb.matches_job(t.trade_slugs, t.coverage, leads.trade_slug, leads.outcode)
          and traderverb.accepted_count(leads.id) < 3)
    )
  )
);

create function traderverb.lead_contact(p_lead uuid) returns table (name text, email text, phone text)
language sql stable security definer set search_path = '' as $$
  select l.name, l.email, l.phone from traderverb.leads l
  where l.id = p_lead and (l.customer_id = auth.uid() or traderverb.is_admin() or traderverb.has_accepted(l.id, traderverb.my_trader()))
$$;

create function traderverb.respond_to_lead(p_lead uuid, p_accept boolean) returns text language plpgsql security definer set search_path = '' as $$
declare t traderverb.traders%rowtype; l traderverb.leads%rowtype; allowance int;
begin
  select * into t from traderverb.traders where owner_id = auth.uid() and status = 'approved';
  if not found then raise exception 'Not allowed'; end if;
  select * into l from traderverb.leads where id = p_lead for update;
  if not found or not (l.trader_id is not distinct from t.id
      or (l.trader_id is null and traderverb.matches_job(t.trade_slugs, t.coverage, l.trade_slug, l.outcode))) then
    raise exception 'Not allowed';
  end if;
  if p_accept and not traderverb.has_accepted(p_lead, t.id) then
    if l.status <> 'open' then return 'closed'; end if;
    if traderverb.accepted_count(p_lead) >= 3 then return 'full'; end if;
    select monthly_jobs into allowance from traderverb.plans where id = t.plan;
    if allowance is not null and (select count(*) from traderverb.lead_responses
        where trader_id = t.id and status = 'accepted' and created_at >= date_trunc('month', now())) >= allowance then
      return 'allowance';
    end if;
  end if;
  insert into traderverb.lead_responses (lead_id, trader_id, status) values (p_lead, t.id, case when p_accept then 'accepted' else 'declined' end)
  on conflict (lead_id, trader_id) do update set status = excluded.status,
    created_at = case when traderverb.lead_responses.status = excluded.status then traderverb.lead_responses.created_at else now() end;
  if p_accept then
    perform traderverb.send_alert(l.email, 'A trader has accepted your job',
      t.business_name || ' accepted "' || l.title || E'".\n\n' ||
      case when l.customer_id is null then 'They can now contact you on the details you gave.' else 'See it: https://traderverb.com/account' end);
  end if;
  return 'ok';
end $$;

create function traderverb.update_response(p_lead uuid, p_stage text, p_visit timestamptz) returns void language plpgsql security definer set search_path = '' as $$
begin
  update traderverb.lead_responses set stage = p_stage, visit_at = p_visit
  where lead_id = p_lead and trader_id = traderverb.my_trader() and status = 'accepted';
  if not found then raise exception 'Not allowed'; end if;
end $$;

create function traderverb.send_message(p_lead uuid, p_trader uuid, p_body text) returns void language plpgsql security definer set search_path = '' as $$
declare l traderverb.leads%rowtype; t traderverb.traders%rowtype; who text; recent boolean;
begin
  select * into l from traderverb.leads where id = p_lead;
  select * into t from traderverb.traders where id = p_trader;
  if not traderverb.has_accepted(p_lead, p_trader) then raise exception 'Not allowed'; end if;
  if l.customer_id = auth.uid() then who := 'customer';
  elsif t.owner_id = auth.uid() and t.status = 'approved' then who := 'trader';
  else raise exception 'Not allowed';
  end if;
  if l.customer_id is null then raise exception 'Customer has no account'; end if;
  recent := exists (select 1 from traderverb.messages where lead_id = p_lead and trader_id = p_trader and sender = who and created_at > now() - interval '10 minutes');
  insert into traderverb.messages (lead_id, trader_id, sender, body) values (p_lead, p_trader, who, trim(p_body));
  if not recent and (who = 'customer' and t.alerts or who = 'trader') then
    perform traderverb.send_alert(case when who = 'customer' then t.email else l.email end, 'New message on Traderverb',
      'You have a new message about "' || l.title || E'".\n\nRead it: https://traderverb.com/messages/' || p_lead || '/' || p_trader);
  end if;
end $$;

-- Reviews from a job accepted on the site are marked.
alter table traderverb.reviews add column verified boolean not null default false;
create function traderverb.stamp_review() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.verified := exists (select 1 from traderverb.leads l join traderverb.lead_responses r on r.lead_id = l.id
    where l.customer_id = new.author_id and r.trader_id = new.trader_id and r.status = 'accepted');
  return new;
end $$;
create trigger stamp_review before insert on traderverb.reviews for each row execute function traderverb.stamp_review();

-- Documents ------------------------------------------------------------------
create table traderverb.trader_documents (
  id uuid primary key default gen_random_uuid(),
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  kind text not null check (kind in ('id','address','insurance','qualification')),
  label text not null check (char_length(label) between 2 and 100),
  path text not null unique,
  expires_on date,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create function traderverb.sync_checks() returns trigger language plpgsql security definer set search_path = '' as $$
declare d traderverb.trader_documents%rowtype; ok boolean;
begin
  if tg_op = 'DELETE' then d := old; else d := new; end if;
  ok := exists (select 1 from traderverb.trader_documents x where x.trader_id = d.trader_id and x.kind = d.kind
    and x.status = 'approved' and (x.expires_on is null or x.expires_on >= current_date));
  -- A rejected or pending upload leaves ticks an admin set by hand.
  if ok or (tg_op = 'DELETE' and old.status = 'approved') or (tg_op = 'UPDATE' and old.status = 'approved') then
    update traderverb.traders set
      checked_id = case when d.kind = 'id' then ok else checked_id end,
      checked_insurance = case when d.kind = 'insurance' then ok else checked_insurance end,
      checked_address = case when d.kind = 'address' then ok else checked_address end
    where id = d.trader_id;
  end if;
  return null;
end $$;
create trigger sync_checks after update or delete on traderverb.trader_documents for each row execute function traderverb.sync_checks();

create function traderverb.trader_qualifications(p_trader uuid) returns table (label text, expires_on date)
language sql stable security definer set search_path = '' as $$
  select d.label, d.expires_on from traderverb.trader_documents d join traderverb.traders t on t.id = d.trader_id
  where d.trader_id = p_trader and t.status = 'approved' and d.kind = 'qualification' and d.status = 'approved'
    and (d.expires_on is null or d.expires_on >= current_date)
  order by d.label
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('traderverb-docs', 'traderverb-docs', false, 3145728, array['image/jpeg','image/png','application/pdf']);
create policy "traderverb docs add" on storage.objects for insert to authenticated
  with check (bucket_id = 'traderverb-docs' and (storage.foldername(name))[1] = traderverb.my_trader()::text);
create policy "traderverb docs read" on storage.objects for select to authenticated
  using (bucket_id = 'traderverb-docs' and ((storage.foldername(name))[1] = traderverb.my_trader()::text or traderverb.is_admin()));
create policy "traderverb docs remove" on storage.objects for delete to authenticated
  using (bucket_id = 'traderverb-docs' and ((storage.foldername(name))[1] = traderverb.my_trader()::text or traderverb.is_admin()));

create function traderverb.daily() returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select d.label, d.expires_on, t.email from traderverb.trader_documents d join traderverb.traders t on t.id = d.trader_id
    where d.status = 'approved' and d.expires_on in (current_date + 30, current_date + 7) loop
    perform traderverb.send_alert(r.email, 'A document on Traderverb expires soon',
      r.label || ' expires on ' || to_char(r.expires_on, 'DD Mon YYYY') || E'.\n\nUpload the new one: https://traderverb.com/dashboard/documents');
  end loop;
  -- Touching an expired document re-runs the check that sets the badges.
  update traderverb.trader_documents set status = status where status = 'approved' and expires_on = current_date - 1;
end $$;

-- Trader tools ---------------------------------------------------------------
create table traderverb.trader_busy (
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  day date not null, primary key (trader_id, day)
);
create table traderverb.trader_views (
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  day date not null default current_date, views int not null default 1, primary key (trader_id, day)
);
create function traderverb.bump_view(p_trader uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from traderverb.traders where id = p_trader and status = 'approved' and owner_id is distinct from auth.uid()) then
    insert into traderverb.trader_views (trader_id) values (p_trader)
    on conflict (trader_id, day) do update set views = traderverb.trader_views.views + 1;
  end if;
end $$;

create table traderverb.trader_billing (
  trader_id uuid primary key references traderverb.traders(id) on delete cascade,
  details text not null default '' check (char_length(details) <= 500),
  payment_link text check (payment_link ~ '^https://(buy\.stripe\.com|paypal\.me|www\.paypal\.com/paypalme|pay\.sumup\.com|square\.link|pay\.gocardless\.com)/[A-Za-z0-9._~/?=&%-]+$')
);

create table traderverb.quotes (
  id uuid primary key default gen_random_uuid(),
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  lead_id uuid references traderverb.leads(id) on delete set null,
  kind text not null default 'quote' check (kind in ('quote','invoice')),
  number int not null default 0,
  customer_name text not null check (char_length(customer_name) between 2 and 100),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 30),
  vat_rate int not null default 0 check (vat_rate in (0, 20)),
  notes text not null default '' check (char_length(notes) <= 2000),
  due_date date,
  status text not null default 'draft' check (status in ('draft','sent','accepted','declined','paid')),
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create function traderverb.guard_quote() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform 1 from traderverb.traders where id = new.trader_id for update;
    new.number := (select coalesce(max(number), 0) + 1 from traderverb.quotes where trader_id = new.trader_id and kind = new.kind);
    new.token := gen_random_uuid(); new.status := 'draft';
  else
    new.trader_id := old.trader_id; new.number := old.number; new.token := old.token; new.kind := old.kind; new.lead_id := old.lead_id;
    -- What a customer has agreed to cannot be rewritten.
    if old.status in ('accepted','paid') then
      new.items := old.items; new.vat_rate := old.vat_rate; new.customer_name := old.customer_name;
    end if;
  end if;
  return new;
end $$;
create trigger guard_quote before insert or update on traderverb.quotes for each row execute function traderverb.guard_quote();

create function traderverb.alert_quote() returns trigger language plpgsql security definer set search_path = '' as $$
declare l traderverb.leads%rowtype;
begin
  if old.status <> 'sent' and new.status = 'sent' and new.lead_id is not null then
    select * into l from traderverb.leads where id = new.lead_id;
    perform traderverb.send_alert(l.email, 'You have a ' || new.kind || ' on Traderverb',
      'For "' || l.title || E'".\n\nView it: https://traderverb.com/q/' || new.token);
  end if;
  return new;
end $$;
create trigger alert_quote after update on traderverb.quotes for each row execute function traderverb.alert_quote();

create function traderverb.get_quote(p_token uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('kind', q.kind, 'number', q.number, 'customer_name', q.customer_name, 'items', q.items,
    'vat_rate', q.vat_rate, 'notes', q.notes, 'due_date', q.due_date, 'status', q.status, 'created_at', q.created_at,
    'business_name', t.business_name, 'town', t.town, 'phone', t.phone,
    'details', coalesce(b.details, ''), 'payment_link', b.payment_link)
  from traderverb.quotes q join traderverb.traders t on t.id = q.trader_id
  left join traderverb.trader_billing b on b.trader_id = t.id
  where q.token = p_token and t.status = 'approved' and (q.status <> 'draft' or t.owner_id = auth.uid())
$$;
create function traderverb.respond_quote(p_token uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare q traderverb.quotes%rowtype; t traderverb.traders%rowtype;
begin
  update traderverb.quotes set status = case when p_accept then 'accepted' else 'declined' end
  where token = p_token and kind = 'quote' and status = 'sent' returning * into q;
  if not found then raise exception 'Not allowed'; end if;
  select * into t from traderverb.traders where id = q.trader_id;
  if t.alerts then
    perform traderverb.send_alert(t.email, 'Your quote was ' || q.status,
      q.customer_name || ' ' || q.status || ' quote ' || q.number || E'.\n\nhttps://traderverb.com/dashboard/quotes');
  end if;
end $$;
create function traderverb.my_quotes() returns table (lead_id uuid, token uuid, kind text, number int, status text)
language sql stable security definer set search_path = '' as $$
  select q.lead_id, q.token, q.kind, q.number, q.status from traderverb.quotes q
  join traderverb.leads l on l.id = q.lead_id where l.customer_id = auth.uid() and q.status <> 'draft' order by q.created_at
$$;

-- Access ---------------------------------------------------------------------
alter table traderverb.plans enable row level security;
alter table traderverb.trader_services enable row level security;
alter table traderverb.lead_responses enable row level security;
alter table traderverb.response_notes enable row level security;
alter table traderverb.messages enable row level security;
alter table traderverb.trader_documents enable row level security;
alter table traderverb.trader_busy enable row level security;
alter table traderverb.trader_views enable row level security;
alter table traderverb.trader_billing enable row level security;
alter table traderverb.quotes enable row level security;

create policy "read plans" on traderverb.plans for select using (true);
create policy "edit plans" on traderverb.plans for update to authenticated using (traderverb.is_admin()) with check (traderverb.is_admin());

create policy "read services" on traderverb.trader_services for select using (exists (select 1 from traderverb.traders t where t.id = trader_id));
-- A policy cannot count its own table directly (it recurses), so the 20-service limit goes through a function.
create or replace function traderverb.service_count() returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from traderverb.trader_services where trader_id = traderverb.my_trader()
$$;
create policy "own services add" on traderverb.trader_services for insert to authenticated
  with check (trader_id = traderverb.my_trader() and traderverb.service_count() < 20);
create policy "own services remove" on traderverb.trader_services for delete to authenticated using (trader_id = traderverb.my_trader());

create policy "read responses" on traderverb.lead_responses for select to authenticated
  using (trader_id = traderverb.my_trader() or traderverb.is_lead_customer(lead_id) or traderverb.is_admin());
create policy "own notes" on traderverb.response_notes for all to authenticated
  using (trader_id = traderverb.my_trader()) with check (trader_id = traderverb.my_trader() and traderverb.has_accepted(lead_id, trader_id));
create policy "read thread" on traderverb.messages for select to authenticated
  using (trader_id = traderverb.my_trader() or traderverb.is_lead_customer(lead_id));

create policy "read documents" on traderverb.trader_documents for select to authenticated using (trader_id = traderverb.my_trader() or traderverb.is_admin());
create policy "add document" on traderverb.trader_documents for insert to authenticated
  with check (trader_id = traderverb.my_trader() and status = 'pending' and path like trader_id::text || '/%');
create policy "review document" on traderverb.trader_documents for update to authenticated using (traderverb.is_admin()) with check (traderverb.is_admin());
create policy "remove document" on traderverb.trader_documents for delete to authenticated using (trader_id = traderverb.my_trader() or traderverb.is_admin());

create policy "read busy days" on traderverb.trader_busy for select using (exists (select 1 from traderverb.traders t where t.id = trader_id));
create policy "own busy days" on traderverb.trader_busy for all to authenticated using (trader_id = traderverb.my_trader()) with check (trader_id = traderverb.my_trader());
create policy "own views" on traderverb.trader_views for select to authenticated using (trader_id = traderverb.my_trader());
create policy "own billing" on traderverb.trader_billing for all to authenticated using (trader_id = traderverb.my_trader()) with check (trader_id = traderverb.my_trader());
create policy "own quotes" on traderverb.quotes for all to authenticated using (trader_id = traderverb.my_trader())
  with check (trader_id = traderverb.my_trader() and (lead_id is null or traderverb.has_accepted(lead_id, trader_id)));

grant select on traderverb.plans, traderverb.trader_services, traderverb.trader_busy to anon, authenticated;
grant update on traderverb.plans to authenticated;
grant insert, delete on traderverb.trader_services to authenticated;
grant select on traderverb.lead_responses, traderverb.messages, traderverb.trader_views to authenticated;
grant select, insert, update, delete on traderverb.response_notes, traderverb.trader_billing, traderverb.quotes to authenticated;
grant select, insert, delete on traderverb.trader_documents to authenticated;
grant update (status) on traderverb.trader_documents to authenticated;
grant insert, delete on traderverb.trader_busy to authenticated;
grant all on all tables in schema traderverb to service_role;

revoke execute on function traderverb.lead_contact(uuid), traderverb.respond_to_lead(uuid, boolean),
  traderverb.update_response(uuid, text, timestamptz), traderverb.send_message(uuid, uuid, text), traderverb.my_quotes(),
  traderverb.daily() from public, anon;
grant execute on function traderverb.lead_contact(uuid), traderverb.respond_to_lead(uuid, boolean),
  traderverb.update_response(uuid, text, timestamptz), traderverb.send_message(uuid, uuid, text), traderverb.my_quotes() to authenticated;
revoke execute on function traderverb.daily() from authenticated;

notify pgrst, 'reload schema';
