-- Phase 4: a "can start from" date the trader sets, a filter for it in the agent search, and document
-- expiry dates (facts only) on the agent's view of a profile.
alter table traderverb.traders add column available_from date;
grant select (available_from) on traderverb.traders to anon, authenticated;
grant update (available_from) on traderverb.traders to authenticated;

-- Valid only while recent: a date more than a week old, or more than a week ahead, is treated as not set.
drop function traderverb.agent_search_traders(text, text, text, boolean, boolean);
create function traderverb.agent_search_traders(p_trade text default null, p_outcode text default null, p_town text default null, p_insured boolean default false,
  p_regulars boolean default false, p_soon boolean default false)
returns table (id uuid, slug text, business_name text, trade_slugs text[], town text, coverage text[], phone text, email text, website text,
  checked_id boolean, checked_insurance boolean, checked_address boolean, review_count integer, featured boolean,
  jobs_completed integer, shortlisted boolean, note text, start_from date)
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
    s.trader_id is not null, coalesce(s.note, ''),
    case when t.available_from between current_date - 7 and current_date + 7 then t.available_from end
  from traderverb.traders t left join traderverb.agent_shortlist s on s.trader_id = t.id and s.agent_id = ag
  where t.status = 'approved' and t.plan = 'pro'
    and (coalesce(p_trade, '') = '' or exists (select 1 from unnest(t.trade_slugs) x where x = p_trade or starts_with(x, p_trade || '--') or starts_with(p_trade, x || '--')))
    and (coalesce(p_outcode, '') = '' or upper(p_outcode) = any (t.coverage) or substring(upper(p_outcode) from '^[A-Z]+') = any (t.coverage))
    and (coalesce(p_town, '') = '' or t.town ilike '%' || p_town || '%')
    and (not coalesce(p_insured, false) or t.checked_insurance)
    and (not coalesce(p_regulars, false) or s.trader_id is not null)
    and (not coalesce(p_soon, false) or t.available_from between current_date - 7 and current_date + 7)
  order by t.business_name limit 100;
end $$;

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
    'start_from', case when t.available_from between current_date - 7 and current_date + 7 then t.available_from end,
    'qualifications', coalesce((select jsonb_agg(q.label) from traderverb.trader_qualifications(t.id) q), '[]'::jsonb),
    'documents', coalesce((select jsonb_agg(jsonb_build_object('kind', d.kind, 'label', d.label, 'expires_on', d.expires_on) order by d.kind, d.label)
      from traderverb.trader_documents d where d.trader_id = t.id and d.status = 'approved' and d.kind in ('insurance', 'qualification')
        and (d.expires_on is null or d.expires_on >= current_date)), '[]'::jsonb),
    'services', coalesce((select jsonb_agg(jsonb_build_object('title', s.title, 'description', s.description, 'price_pence', s.price_pence) order by s.created_at) from traderverb.trader_services s where s.trader_id = t.id), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('author_name', r.author_name, 'rating', r.rating, 'body', r.body, 'trader_reply', r.trader_reply, 'created_at', r.created_at) order by r.created_at desc)
      from (select * from traderverb.reviews where trader_id = t.id and status = 'published' order by created_at desc limit 20) r), '[]'::jsonb)
  );
end $$;

revoke execute on function traderverb.agent_search_traders(text, text, text, boolean, boolean, boolean) from public, anon;
grant execute on function traderverb.agent_search_traders(text, text, text, boolean, boolean, boolean) to authenticated;
