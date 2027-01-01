-- Layer 8: albums and cover image, search appearance counts, job sign-off forms.
create table traderverb.photo_meta (
  path text primary key,
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  album text not null default '' check (char_length(album) <= 40),
  is_cover boolean not null default false,
  check (starts_with(path, trader_id::text || '/'))
);
create unique index photo_meta_one_cover on traderverb.photo_meta (trader_id) where is_cover;

create table traderverb.trader_appearances (
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  day date not null default current_date, n int not null default 1, primary key (trader_id, day)
);
create function traderverb.bump_appearances(p_traders uuid[]) returns void language sql security definer set search_path = '' as $$
  insert into traderverb.trader_appearances (trader_id)
  select id from traderverb.traders
  where id = any (p_traders[1:50]) and status = 'approved' and owner_id is distinct from auth.uid()
  on conflict (trader_id, day) do update set n = traderverb.trader_appearances.n + 1
$$;

create table traderverb.signoffs (
  lead_id uuid not null references traderverb.leads(id) on delete cascade,
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  work text not null check (char_length(work) between 10 and 2000),
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  signed_at timestamptz,
  signed_name text,
  comment text not null default '',
  by_account boolean not null default false,
  primary key (lead_id, trader_id)
);
create function traderverb.get_signoff(p_token uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('work', s.work, 'created_at', s.created_at, 'signed_at', s.signed_at, 'signed_name', s.signed_name,
    'comment', s.comment, 'by_account', s.by_account, 'title', l.title, 'business_name', t.business_name,
    'needs_login', l.customer_id is not null and l.customer_id is distinct from auth.uid(),
    'own', t.owner_id is not distinct from auth.uid())
  from traderverb.signoffs s join traderverb.leads l on l.id = s.lead_id join traderverb.traders t on t.id = s.trader_id
  where s.token = p_token and t.status = 'approved'
$$;
-- A customer with an account must be signed in to it. Without one, holding the link is the only proof, and the record says so.
create function traderverb.sign_signoff(p_token uuid, p_name text, p_comment text) returns void language plpgsql security definer set search_path = '' as $$
declare s traderverb.signoffs%rowtype; l traderverb.leads%rowtype; t traderverb.traders%rowtype;
begin
  select * into s from traderverb.signoffs where token = p_token for update;
  if not found or s.signed_at is not null then raise exception 'Not allowed'; end if;
  select * into l from traderverb.leads where id = s.lead_id;
  select * into t from traderverb.traders where id = s.trader_id;
  if t.status <> 'approved' or t.owner_id is not distinct from auth.uid()
     or (l.customer_id is not null and l.customer_id is distinct from auth.uid())
     or char_length(trim(p_name)) not between 2 and 100 then
    raise exception 'Not allowed';
  end if;
  update traderverb.signoffs set signed_at = now(), signed_name = trim(p_name), comment = left(coalesce(p_comment, ''), 1000),
    by_account = l.customer_id is not null
  where token = p_token;
  if t.alerts then
    perform traderverb.send_alert(t.email, 'A job was signed off', trim(p_name) || ' signed off "' || l.title || E'".\n\nhttps://traderverb.com/s/' || p_token);
  end if;
end $$;
create function traderverb.my_signoffs() returns table (lead_id uuid, token uuid, signed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.lead_id, s.token, s.signed_at from traderverb.signoffs s join traderverb.leads l on l.id = s.lead_id
  where l.customer_id = auth.uid() order by s.created_at
$$;

alter table traderverb.photo_meta enable row level security;
alter table traderverb.trader_appearances enable row level security;
alter table traderverb.signoffs enable row level security;
create policy "read photo details" on traderverb.photo_meta for select using (exists (select 1 from traderverb.traders t where t.id = trader_id));
create policy "own photo details" on traderverb.photo_meta for all to authenticated using (trader_id = traderverb.my_trader()) with check (trader_id = traderverb.my_trader());
create policy "own appearances" on traderverb.trader_appearances for select to authenticated using (trader_id = traderverb.my_trader());
create policy "read own signoffs" on traderverb.signoffs for select to authenticated using (trader_id = traderverb.my_trader());
create policy "add signoff" on traderverb.signoffs for insert to authenticated
  with check (trader_id = traderverb.my_trader() and traderverb.has_accepted(lead_id, trader_id));
create policy "change unsigned signoff" on traderverb.signoffs for update to authenticated
  using (trader_id = traderverb.my_trader() and signed_at is null) with check (trader_id = traderverb.my_trader());
create policy "remove unsigned signoff" on traderverb.signoffs for delete to authenticated using (trader_id = traderverb.my_trader() and signed_at is null);

grant select on traderverb.photo_meta to anon, authenticated;
grant insert, update, delete on traderverb.photo_meta to authenticated;
grant select on traderverb.trader_appearances, traderverb.signoffs to authenticated;
grant insert (lead_id, trader_id, work), update (work), delete on traderverb.signoffs to authenticated;
grant all on all tables in schema traderverb to service_role;
revoke execute on function traderverb.my_signoffs() from public, anon;
grant execute on function traderverb.my_signoffs() to authenticated;
notify pgrst, 'reload schema';
