-- Phase 2: where Stripe ids are kept. No table access for anyone; the webhook uses the service role,
-- and traders read only their own status through my_subscription().
create table traderverb.trader_subscriptions (
  trader_id uuid primary key references traderverb.traders(id) on delete cascade,
  customer_id text, subscription_id text, status text, plan text, updated_at timestamptz not null default now()
);
create unique index trader_subscriptions_sub_idx on traderverb.trader_subscriptions (subscription_id);
alter table traderverb.trader_subscriptions enable row level security;

create function traderverb.my_subscription() returns table (status text, plan text, has_customer boolean)
language sql stable security definer set search_path = '' as $$
  select s.status, s.plan, s.customer_id is not null from traderverb.trader_subscriptions s where s.trader_id = traderverb.my_trader()
$$;
revoke execute on function traderverb.my_subscription() from public, anon;
grant execute on function traderverb.my_subscription() to authenticated;

-- The portal needs the Stripe customer id. Only the trader it belongs to can ask for it.
create function traderverb.my_stripe_customer() returns text language sql stable security definer set search_path = '' as $$
  select s.customer_id from traderverb.trader_subscriptions s where s.trader_id = traderverb.my_trader()
$$;
revoke execute on function traderverb.my_stripe_customer() from public, anon;
grant execute on function traderverb.my_stripe_customer() to authenticated;
