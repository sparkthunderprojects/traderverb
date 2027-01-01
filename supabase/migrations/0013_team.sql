-- Wave 2, phase 1: team accounts. A business has one owner (traders.owner_id) and up to ten staff.
-- Staff work the firm's leads, messages, quotes and agent jobs. Only the owner edits the business
-- profile, the plan and billing, and the team. my_trader() now returns the firm for owner and staff alike.

create table traderverb.trader_members (
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (trader_id, user_id)
);
create table traderverb.trader_invites (
  id uuid primary key default gen_random_uuid(),
  trader_id uuid not null references traderverb.traders(id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 5 and 254),
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  unique (trader_id, email)
);
alter table traderverb.trader_members enable row level security;
alter table traderverb.trader_invites enable row level security;

create or replace function traderverb.my_trader() returns uuid language sql stable security definer set search_path = '' as $$
  select coalesce((select id from traderverb.traders where owner_id = auth.uid()),
                  (select trader_id from traderverb.trader_members where user_id = auth.uid()))
$$;
create function traderverb.my_role() returns text language sql stable security definer set search_path = '' as $$
  select case when exists (select 1 from traderverb.traders where owner_id = auth.uid()) then 'owner'
              when exists (select 1 from traderverb.trader_members where user_id = auth.uid()) then 'staff' end
$$;
create function traderverb.my_owned_trader() returns uuid language sql stable security definer set search_path = '' as $$
  select id from traderverb.traders where owner_id = auth.uid()
$$;

-- Staff can see the firm's row; only owners edit it (the edit policy is unchanged).
alter policy "read traders" on traderverb.traders using (status = 'approved' or owner_id = auth.uid() or id = traderverb.my_trader() or traderverb.is_admin());
-- Someone on a team cannot also start a business of their own.
alter policy "apply" on traderverb.traders with check (owner_id = auth.uid() and traderverb.my_trader() is null);
-- Nobody reviews their own firm.
alter policy "write review" on traderverb.reviews with check (author_id = auth.uid() and status = 'pending' and trader_reply is null and exists (
  select 1 from traderverb.traders t where t.id = reviews.trader_id and t.status = 'approved' and t.id is distinct from traderverb.my_trader()));
alter policy "read requests" on traderverb.leads using (customer_id = auth.uid() or traderverb.is_admin() or exists (
  select 1 from traderverb.traders t where t.id = traderverb.my_trader() and t.status = 'approved' and (
    leads.trader_id = t.id or traderverb.has_accepted(leads.id, t.id)
    or (leads.trader_id is null and leads.status = 'open' and traderverb.matches_job(t.trade_slugs, t.coverage, leads.trade_slug, leads.outcode) and traderverb.accepted_count(leads.id) < 3))));

create or replace function traderverb.reply_to_review(review_id uuid, reply text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update traderverb.reviews r set trader_reply = nullif(trim(reply), '')
  where r.id = review_id and r.status = 'published' and r.trader_id = traderverb.my_trader();
  if not found then raise exception 'Not allowed'; end if;
end $$;

create or replace function traderverb.get_quote(p_token uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('kind', q.kind, 'number', q.number, 'customer_name', q.customer_name, 'items', q.items,
    'vat_rate', q.vat_rate, 'notes', q.notes, 'due_date', q.due_date, 'status', q.status, 'created_at', q.created_at,
    'business_name', t.business_name, 'town', t.town, 'phone', t.phone,
    'details', coalesce(b.details, ''), 'payment_link', b.payment_link)
  from traderverb.quotes q join traderverb.traders t on t.id = q.trader_id
  left join traderverb.trader_billing b on b.trader_id = t.id
  where q.token = p_token and t.status = 'approved' and (q.status <> 'draft' or t.id is not distinct from traderverb.my_trader())
$$;

create or replace function traderverb.respond_to_lead(p_lead uuid, p_accept boolean) returns text language plpgsql security definer set search_path = '' as $$
declare t traderverb.traders%rowtype; l traderverb.leads%rowtype; allowance int;
begin
  select * into t from traderverb.traders where id = traderverb.my_trader() and status = 'approved';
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

create or replace function traderverb.send_message(p_lead uuid, p_trader uuid, p_body text) returns void language plpgsql security definer set search_path = '' as $$
declare l traderverb.leads%rowtype; t traderverb.traders%rowtype; who text; recent boolean;
begin
  select * into l from traderverb.leads where id = p_lead;
  select * into t from traderverb.traders where id = p_trader;
  if not traderverb.has_accepted(p_lead, p_trader) then raise exception 'Not allowed'; end if;
  if l.customer_id = auth.uid() then who := 'customer';
  elsif t.id = traderverb.my_trader() and t.status = 'approved' then who := 'trader';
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

create or replace function traderverb.bump_view(p_trader uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from traderverb.traders where id = p_trader and status = 'approved' and id is distinct from traderverb.my_trader()) then
    insert into traderverb.trader_views (trader_id) values (p_trader)
    on conflict (trader_id, day) do update set views = traderverb.trader_views.views + 1;
  end if;
end $$;
create or replace function traderverb.bump_appearances(p_traders uuid[]) returns void language sql security definer set search_path = '' as $$
  insert into traderverb.trader_appearances (trader_id)
  select id from traderverb.traders
  where id = any (p_traders[1:50]) and status = 'approved' and id is distinct from traderverb.my_trader()
  on conflict (trader_id, day) do update set n = traderverb.trader_appearances.n + 1
$$;
create or replace function traderverb.get_signoff(p_token uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('work', s.work, 'created_at', s.created_at, 'signed_at', s.signed_at, 'signed_name', s.signed_name,
    'comment', s.comment, 'by_account', s.by_account, 'title', l.title, 'business_name', t.business_name,
    'needs_login', l.customer_id is not null and l.customer_id is distinct from auth.uid(),
    'own', t.id is not distinct from traderverb.my_trader())
  from traderverb.signoffs s join traderverb.leads l on l.id = s.lead_id join traderverb.traders t on t.id = s.trader_id
  where s.token = p_token and t.status = 'approved'
$$;
create or replace function traderverb.sign_signoff(p_token uuid, p_name text, p_comment text) returns void language plpgsql security definer set search_path = '' as $$
declare s traderverb.signoffs%rowtype; l traderverb.leads%rowtype; t traderverb.traders%rowtype;
begin
  select * into s from traderverb.signoffs where token = p_token for update;
  if not found or s.signed_at is not null then raise exception 'Not allowed'; end if;
  select * into l from traderverb.leads where id = s.lead_id;
  select * into t from traderverb.traders where id = s.trader_id;
  if t.status <> 'approved' or t.id is not distinct from traderverb.my_trader()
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

-- Plan and billing stay with the owner.
create or replace function traderverb.my_subscription() returns table (status text, plan text, has_customer boolean) language sql stable security definer set search_path = '' as $$
  select s.status, s.plan, s.customer_id is not null from traderverb.trader_subscriptions s where s.trader_id = traderverb.my_owned_trader()
$$;
create or replace function traderverb.my_stripe_customer() returns text language sql stable security definer set search_path = '' as $$
  select s.customer_id from traderverb.trader_subscriptions s where s.trader_id = traderverb.my_owned_trader()
$$;

-- Team management. Owner only, except accepting an invitation and leaving.
create function traderverb.team_list() returns table (kind text, id uuid, email text, created_at timestamptz, expires_at timestamptz, token uuid)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := traderverb.my_owned_trader();
begin
  if me is null then raise exception 'Only the owner can manage the team.'; end if;
  return query
    select 'member'::text, m.user_id, u.email::text, m.added_at, null::timestamptz, null::uuid from traderverb.trader_members m join auth.users u on u.id = m.user_id where m.trader_id = me
    union all
    select 'invite'::text, i.id, i.email, i.created_at, i.expires_at, i.token from traderverb.trader_invites i where i.trader_id = me and i.accepted_at is null
    order by 1, 4;
end $$;

create function traderverb.team_invite(p_email text) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := traderverb.my_owned_trader(); e text := lower(btrim(p_email)); tok uuid; biz text;
begin
  if me is null then raise exception 'Only the owner can manage the team.'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(e) > 254 then raise exception 'Enter a valid email address.'; end if;
  if exists (select 1 from traderverb.trader_members m join auth.users u on u.id = m.user_id where m.trader_id = me and lower(u.email) = e)
     or exists (select 1 from traderverb.traders t join auth.users u on u.id = t.owner_id where t.id = me and lower(u.email) = e) then
    raise exception 'That person is already on your team.';
  end if;
  if (select count(*) from traderverb.trader_members where trader_id = me) + (select count(*) from traderverb.trader_invites where trader_id = me and accepted_at is null and expires_at > now()) >= 10 then
    raise exception 'A team can have up to 10 staff, counting open invitations.';
  end if;
  if (select count(*) from traderverb.trader_invites where trader_id = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'That is the limit of 20 invitations a day. Try again tomorrow.';
  end if;
  insert into traderverb.trader_invites (trader_id, email) values (me, e)
  on conflict (trader_id, email) do update set token = gen_random_uuid(), created_at = now(), expires_at = now() + interval '7 days', accepted_at = null
  returning token into tok;
  select business_name into biz from traderverb.traders where id = me;
  perform traderverb.send_alert(e, biz || ' invited you to their team on Traderverb',
    biz || E' has invited you to work on their Traderverb account: jobs, messages and quotes.\n\nJoin here (sign in or create an account with this email address): https://traders.traderverb.co.uk/team/join?token=' || tok ||
    E'\n\nThe link works for 7 days. If you were not expecting this, ignore this email.');
  return tok;
end $$;

create function traderverb.team_cancel_invite(p_invite uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if traderverb.my_owned_trader() is null then raise exception 'Only the owner can manage the team.'; end if;
  delete from traderverb.trader_invites where id = p_invite and trader_id = traderverb.my_owned_trader() and accepted_at is null;
end $$;

create function traderverb.team_remove(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if traderverb.my_owned_trader() is null then raise exception 'Only the owner can manage the team.'; end if;
  delete from traderverb.trader_members where user_id = p_user and trader_id = traderverb.my_owned_trader();
end $$;

create function traderverb.team_leave() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from traderverb.trader_members where user_id = auth.uid();
end $$;

create function traderverb.team_preview(p_token uuid) returns table (business_name text, invited_email text, my_email text)
language sql stable security definer set search_path = '' as $$
  select t.business_name, i.email, (select lower(u.email) from auth.users u where u.id = auth.uid())
  from traderverb.trader_invites i join traderverb.traders t on t.id = i.trader_id
  where i.token = p_token and i.accepted_at is null and i.expires_at > now() and auth.uid() is not null
$$;

create function traderverb.team_accept(p_token uuid) returns void language plpgsql security definer set search_path = '' as $$
declare i traderverb.trader_invites%rowtype; e text;
begin
  select lower(u.email) into e from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
  if e is null then raise exception 'Confirm your email address first, then open the invitation again.'; end if;
  select * into i from traderverb.trader_invites where token = p_token and accepted_at is null and expires_at > now() for update;
  if not found then raise exception 'This invitation has expired or was already used.'; end if;
  if e <> i.email then raise exception 'This invitation was sent to a different email address. Sign in with that address.'; end if;
  if traderverb.my_role() is not null then raise exception 'This account already belongs to a business on Traderverb.'; end if;
  insert into traderverb.trader_members (trader_id, user_id) values (i.trader_id, auth.uid());
  update traderverb.trader_invites set accepted_at = now() where id = i.id;
end $$;

revoke execute on function traderverb.my_role(), traderverb.my_owned_trader(), traderverb.team_list(), traderverb.team_invite(text), traderverb.team_cancel_invite(uuid),
  traderverb.team_remove(uuid), traderverb.team_leave(), traderverb.team_preview(uuid), traderverb.team_accept(uuid) from public, anon;
grant execute on function traderverb.my_role(), traderverb.my_owned_trader(), traderverb.team_list(), traderverb.team_invite(text), traderverb.team_cancel_invite(uuid),
  traderverb.team_remove(uuid), traderverb.team_leave(), traderverb.team_preview(uuid), traderverb.team_accept(uuid) to authenticated;
