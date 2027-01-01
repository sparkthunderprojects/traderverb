-- Traders can list many specific services, and jobs match a trade and its services either way.
alter table traderverb.traders drop constraint traders_trade_slugs_check;
alter table traderverb.traders add constraint traders_trade_slugs_check check (cardinality(trade_slugs) between 1 and 40);

drop policy "read requests" on traderverb.leads;
create policy "read requests" on traderverb.leads for select to authenticated using (
  customer_id = auth.uid()
  or traderverb.is_admin()
  or exists (
    select 1 from traderverb.traders t
    where t.owner_id = auth.uid() and t.status = 'approved' and (
      leads.trader_id = t.id
      or (leads.trader_id is null and leads.status = 'open'
          and exists (select 1 from unnest(t.trade_slugs) s
                      where s = leads.trade_slug or starts_with(leads.trade_slug, s || '--') or starts_with(s, leads.trade_slug || '--'))
          and (leads.outcode = any (t.coverage) or substring(leads.outcode from '^[A-Z]+') = any (t.coverage)))
    )
  )
);
