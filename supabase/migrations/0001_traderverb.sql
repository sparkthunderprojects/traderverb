-- Traderverb schema. Lives in its own "traderverb" schema inside a Supabase project shared with other sites.
-- Adds no triggers on auth.users, so other sites' sign-ups are unaffected.
create schema traderverb;
grant usage on schema traderverb to anon, authenticated, service_role;

create table traderverb.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create function traderverb.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from traderverb.admins where user_id = auth.uid())
$$;

create table traderverb.traders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  business_name text not null check (char_length(business_name) between 2 and 100),
  trade_slugs text[] not null check (cardinality(trade_slugs) between 1 and 5),
  description text not null default '' check (char_length(description) <= 3000),
  phone text not null check (char_length(phone) between 7 and 30),
  email text not null check (char_length(email) <= 200),
  website text check (website is null or website ~* '^https?://'),
  town text not null default '' check (char_length(town) <= 80),
  coverage text[] not null check (cardinality(coverage) between 1 and 60),
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  checked_id boolean not null default false,
  checked_insurance boolean not null default false,
  checked_address boolean not null default false,
  created_at timestamptz not null default now()
);
create index traders_trades_idx on traderverb.traders using gin (trade_slugs);
create index traders_coverage_idx on traderverb.traders using gin (coverage);

-- Owners cannot approve or verify themselves, or change their public address.
create function traderverb.guard_trader() returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and not traderverb.is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.checked_id := false; new.checked_insurance := false; new.checked_address := false;
    else
      new.owner_id := old.owner_id; new.slug := old.slug; new.status := old.status;
      new.checked_id := old.checked_id; new.checked_insurance := old.checked_insurance; new.checked_address := old.checked_address;
      -- A renamed business has to be checked again.
      if new.business_name is distinct from old.business_name then
        new.status := case when old.status = 'approved' then 'pending' else old.status end;
        new.checked_id := false; new.checked_insurance := false; new.checked_address := false;
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger guard_trader before insert or update on traderverb.traders for each row execute function traderverb.guard_trader();

create table traderverb.leads (
  id uuid primary key default gen_random_uuid(),
  trader_id uuid references traderverb.traders(id) on delete cascade, -- null = job posted to all matching traders
  customer_id uuid references auth.users(id) on delete set null,
  trade_slug text not null check (char_length(trade_slug) <= 60),
  title text not null check (char_length(title) between 5 and 120),
  details text not null check (char_length(details) between 20 and 3000),
  outcode text not null check (outcode ~ '^[A-Z]{1,2}[0-9][A-Z0-9]?$'),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone text not null default '' check (char_length(phone) <= 30),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);

create table traderverb.reviews (
  id uuid primary key default gen_random_uuid(),
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 2 and 60),
  rating int not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 30 and 2000),
  trader_reply text check (char_length(trader_reply) <= 1000),
  status text not null default 'pending' check (status in ('pending','published','rejected')),
  created_at timestamptz not null default now(),
  unique (trader_id, author_id)
);

create view traderverb.trader_listings with (security_invoker = true) as
  select t.*, coalesce(r.review_count, 0)::int as review_count, r.rating
  from traderverb.traders t
  left join (
    select trader_id, count(*) as review_count, round(avg(rating), 1)::float as rating
    from traderverb.reviews where status = 'published' group by trader_id
  ) r on r.trader_id = t.id;

create function traderverb.reply_to_review(review_id uuid, reply text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update traderverb.reviews r set trader_reply = nullif(trim(reply), '')
  where r.id = review_id and r.status = 'published'
    and exists (select 1 from traderverb.traders t where t.id = r.trader_id and t.owner_id = auth.uid());
  if not found then raise exception 'Not allowed'; end if;
end $$;

alter table traderverb.admins enable row level security;
alter table traderverb.traders enable row level security;
alter table traderverb.leads enable row level security;
alter table traderverb.reviews enable row level security;

create policy "own admin row" on traderverb.admins for select to authenticated using (user_id = auth.uid());

create policy "read traders" on traderverb.traders for select using (status = 'approved' or owner_id = auth.uid() or traderverb.is_admin());
create policy "apply" on traderverb.traders for insert to authenticated with check (owner_id = auth.uid());
create policy "edit own" on traderverb.traders for update to authenticated using (owner_id = auth.uid() or traderverb.is_admin()) with check (owner_id = auth.uid() or traderverb.is_admin());

create policy "send request" on traderverb.leads for insert to anon, authenticated with check (
  status = 'open'
  and (customer_id is null or customer_id = auth.uid())
  and (trader_id is null or exists (select 1 from traderverb.traders t where t.id = trader_id and t.status = 'approved'))
);
create policy "read requests" on traderverb.leads for select to authenticated using (
  customer_id = auth.uid()
  or traderverb.is_admin()
  or exists (
    select 1 from traderverb.traders t
    where t.owner_id = auth.uid() and t.status = 'approved' and (
      leads.trader_id = t.id
      or (leads.trader_id is null and leads.status = 'open'
          and leads.trade_slug = any (t.trade_slugs)
          and (leads.outcode = any (t.coverage) or substring(leads.outcode from '^[A-Z]+') = any (t.coverage)))
    )
  )
);
create policy "close own request" on traderverb.leads for update to authenticated using (customer_id = auth.uid() or traderverb.is_admin()) with check (customer_id = auth.uid() or traderverb.is_admin());

create policy "read reviews" on traderverb.reviews for select using (
  status = 'published' or author_id = auth.uid() or traderverb.is_admin()
);
create policy "write review" on traderverb.reviews for insert to authenticated with check (
  author_id = auth.uid() and status = 'pending' and trader_reply is null
  and exists (select 1 from traderverb.traders t where t.id = trader_id and t.status = 'approved' and t.owner_id <> auth.uid())
);
create policy "moderate reviews" on traderverb.reviews for update to authenticated using (traderverb.is_admin()) with check (traderverb.is_admin());

-- A new schema has no default privileges. Row level security above still decides which rows.
grant select on traderverb.traders, traderverb.reviews, traderverb.trader_listings to anon, authenticated;
grant select on traderverb.leads, traderverb.admins to authenticated;
grant insert on traderverb.leads to anon, authenticated;
grant insert on traderverb.traders, traderverb.reviews to authenticated;
grant update on traderverb.traders to authenticated;
grant update (status) on traderverb.leads, traderverb.reviews to authenticated;
revoke execute on function traderverb.reply_to_review(uuid, text) from public, anon;
grant execute on function traderverb.reply_to_review(uuid, text) to authenticated;
grant all on all tables in schema traderverb to service_role;

-- Add traderverb to the schemas the API serves, keeping the ones already there.
do $$
declare current text;
begin
  select split_part(c, '=', 2) into current
  from pg_db_role_setting s join pg_roles r on r.oid = s.setrole, unnest(s.setconfig) c
  where r.rolname = 'authenticator' and s.setdatabase = 0 and c like 'pgrst.db_schemas=%';
  current := coalesce(current, 'public, graphql_public');
  if current !~ '\mtraderverb\M' then
    execute format('alter role authenticator set pgrst.db_schemas = %L', current || ', traderverb');
  end if;
end $$;
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
