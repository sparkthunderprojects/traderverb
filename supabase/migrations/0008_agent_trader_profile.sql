-- Full profile of one Contractor-plan trader, for letting agents inside the Homeverb admin.
-- Read-only. Agents only (my_agency()), approved + plan 'pro' traders only.
create or replace function traderverb.agent_trader_profile(p_slug text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare t record; out jsonb;
begin
  if traderverb.my_agency() is null then raise exception 'Only letting agents on Homeverb can view this.'; end if;
  select * into t from traderverb.traders where slug = p_slug and status = 'approved' and plan = 'pro';
  if not found then return null; end if;
  out := jsonb_build_object(
    'slug', t.slug, 'business_name', t.business_name, 'description', t.description, 'trade_slugs', t.trade_slugs,
    'town', t.town, 'coverage', t.coverage, 'phone', t.phone, 'email', t.email, 'website', t.website,
    'checked_id', t.checked_id, 'checked_insurance', t.checked_insurance, 'checked_address', t.checked_address,
    'featured', coalesce(t.featured_until >= current_date, false),
    'review_count', (select count(*) from traderverb.reviews r where r.trader_id = t.id and r.status = 'published'),
    'qualifications', coalesce((select jsonb_agg(q.label) from traderverb.trader_qualifications(t.id) q), '[]'::jsonb),
    'services', coalesce((select jsonb_agg(jsonb_build_object('title', s.title, 'description', s.description, 'price_pence', s.price_pence) order by s.created_at) from traderverb.trader_services s where s.trader_id = t.id), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('author_name', r.author_name, 'rating', r.rating, 'body', r.body, 'trader_reply', r.trader_reply, 'created_at', r.created_at) order by r.created_at desc) from (select * from traderverb.reviews where trader_id = t.id and status = 'published' order by created_at desc limit 20) r), '[]'::jsonb)
  );
  return out;
end $$;
revoke all on function traderverb.agent_trader_profile(text) from public, anon;
grant execute on function traderverb.agent_trader_profile(text) to authenticated;
