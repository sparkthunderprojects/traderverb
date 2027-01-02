-- Trust badges: which scheme a document is for (Gas Safe, NICEIC, NAPIT, public liability insurance), the number on it,
-- and the date the Traderverb team saw it. Shown to letting agents as "certificate seen", never as "verified by" the scheme.
alter table traderverb.trader_documents
  add column scheme text check (scheme in ('pli', 'gas_safe', 'niceic', 'napit', 'other')),
  add column reference text check (reference is null or char_length(reference) between 3 and 40),
  add column seen_on date;

-- seen_on is set by the database when a document is approved. A trader can never set it themselves.
create function traderverb.doc_seen() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then new.seen_on := null;
  elsif new.status = 'approved' and old.status is distinct from 'approved' then new.seen_on := current_date;
  else new.seen_on := old.seen_on;
  end if;
  return new;
end $$;
create trigger doc_seen before insert or update on traderverb.trader_documents for each row execute function traderverb.doc_seen();

-- The nightly job only re-checked documents that expired yesterday, so one missed run left an expired tick in place.
-- It now re-checks everything already expired. The email link also points at the traders address.
create or replace function traderverb.daily() returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select d.label, d.expires_on, t.email from traderverb.trader_documents d join traderverb.traders t on t.id = d.trader_id
    where d.status = 'approved' and d.expires_on in (current_date + 30, current_date + 7) loop
    perform traderverb.send_alert(r.email, 'A document on Traderverb expires soon',
      r.label || ' expires on ' || to_char(r.expires_on, 'DD Mon YYYY') || E'.\n\nUpload the new one: https://traders.traderverb.co.uk/dashboard/documents');
  end loop;
  -- Touching an expired document re-runs the check that sets the badges.
  update traderverb.trader_documents set status = status where status = 'approved' and expires_on < current_date;
end $$;

-- Agents see the scheme, number and date seen on each approved, unexpired document.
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
    'documents', coalesce((select jsonb_agg(jsonb_build_object('kind', d.kind, 'label', d.label, 'expires_on', d.expires_on, 'scheme', d.scheme, 'reference', d.reference, 'seen_on', d.seen_on) order by d.kind, d.label)
      from traderverb.trader_documents d where d.trader_id = t.id and d.status = 'approved' and d.kind in ('insurance', 'qualification')
        and (d.expires_on is null or d.expires_on >= current_date)), '[]'::jsonb),
    'services', coalesce((select jsonb_agg(jsonb_build_object('title', s.title, 'description', s.description, 'price_pence', s.price_pence) order by s.created_at) from traderverb.trader_services s where s.trader_id = t.id), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('author_name', r.author_name, 'rating', r.rating, 'body', r.body, 'trader_reply', r.trader_reply, 'created_at', r.created_at) order by r.created_at desc)
      from (select * from traderverb.reviews where trader_id = t.id and status = 'published' order by created_at desc limit 20) r), '[]'::jsonb)
  );
end $$;
