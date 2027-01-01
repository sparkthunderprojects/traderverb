-- Layer 1: photos, email alerts, and private trader email addresses.

-- 1. A trader's job-request email is private. Only the owner and admins can read it.
alter table traderverb.traders add column alerts boolean not null default true;
drop view traderverb.trader_listings;
create view traderverb.trader_listings with (security_invoker = true) as
  select t.id, t.owner_id, t.slug, t.business_name, t.trade_slugs, t.description, t.phone, t.website, t.town,
    t.coverage, t.status, t.checked_id, t.checked_insurance, t.checked_address, t.created_at, t.alerts,
    coalesce(r.review_count, 0)::int as review_count, r.rating
  from traderverb.traders t
  left join (
    select trader_id, count(*) as review_count, round(avg(rating), 1)::float as rating
    from traderverb.reviews where status = 'published' group by trader_id
  ) r on r.trader_id = t.id;
grant select on traderverb.trader_listings to anon, authenticated;
grant all on traderverb.trader_listings to service_role;

revoke select on traderverb.traders from anon, authenticated;
grant select (id, owner_id, slug, business_name, trade_slugs, description, phone, website, town, coverage,
  status, checked_id, checked_insurance, checked_address, created_at, alerts) on traderverb.traders to anon, authenticated;

create function traderverb.trader_email(p_trader uuid) returns text language sql stable security definer set search_path = '' as $$
  select t.email from traderverb.traders t where t.id = p_trader and (t.owner_id = auth.uid() or traderverb.is_admin())
$$;
revoke execute on function traderverb.trader_email(uuid) from public, anon;
grant execute on function traderverb.trader_email(uuid) to authenticated;

-- 2. Photos. Gallery photos are public. Job photos follow who can read the job.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('traderverb-gallery', 'traderverb-gallery', true, 3145728, array['image/jpeg']),
  ('traderverb-jobs', 'traderverb-jobs', false, 3145728, array['image/jpeg']);

create function traderverb.can_add_gallery_photo(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from traderverb.traders t where t.owner_id = auth.uid() and p_name like t.id::text || '/%')
    and (select count(*) from storage.objects o where o.bucket_id = 'traderverb-gallery'
         and split_part(o.name, '/', 1) = split_part(p_name, '/', 1)) < 12
    and p_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
$$;
create function traderverb.can_add_job_photo(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select p_name ~ '^[0-9a-f-]{36}/[1-3]\.jpg$'
    and exists (select 1 from traderverb.leads l where l.id::text = split_part(p_name, '/', 1)
                and l.created_at > now() - interval '15 minutes'
                and (l.customer_id is null or l.customer_id = auth.uid()))
$$;

create policy "traderverb gallery add" on storage.objects for insert to authenticated
  with check (bucket_id = 'traderverb-gallery' and traderverb.can_add_gallery_photo(name));
create policy "traderverb gallery list" on storage.objects for select to anon, authenticated
  using (bucket_id = 'traderverb-gallery' and exists (select 1 from traderverb.traders t where t.id::text = (storage.foldername(name))[1]));
create policy "traderverb gallery remove" on storage.objects for delete to authenticated
  using (bucket_id = 'traderverb-gallery' and (traderverb.is_admin() or exists (
    select 1 from traderverb.traders t where t.owner_id = auth.uid() and t.id::text = (storage.foldername(objects.name))[1])));
create policy "traderverb job photo add" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'traderverb-jobs' and traderverb.can_add_job_photo(name));
create policy "traderverb job photo read" on storage.objects for select to authenticated
  using (bucket_id = 'traderverb-jobs' and exists (select 1 from traderverb.leads l where l.id::text = (storage.foldername(objects.name))[1]));

-- 3. Email alerts, sent by the database through Resend.
-- They stay off until a Vault secret named traderverb_resend_key exists.
create function traderverb.stamp_lead() returns trigger language plpgsql set search_path = '' as $$
begin new.created_at := now(); return new; end $$;
create trigger stamp_lead before insert on traderverb.leads for each row execute function traderverb.stamp_lead();

create function traderverb.send_alert(p_to text, p_subject text, p_body text) returns void language plpgsql security definer set search_path = '' as $$
declare api_key text;
begin
  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'traderverb_resend_key';
  if api_key is null or p_to is null then return; end if;
  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || api_key, 'Content-Type', 'application/json'),
    body := jsonb_build_object('from', 'Traderverb <alerts@traderverb.com>', 'to', p_to, 'subject', p_subject, 'text', p_body));
end $$;
revoke execute on function traderverb.send_alert(text, text, text) from public, anon, authenticated;

create function traderverb.alert_new_lead() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  -- Flood limits: anyone can post a job, so cap how much mail that can cause.
  if (select count(*) from traderverb.leads where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') > 3
     or (select count(*) from traderverb.leads where created_at > now() - interval '1 hour') > 40 then
    return new;
  end if;
  for r in
    select t.email from traderverb.traders t
    where t.status = 'approved' and t.alerts and (
      t.id = new.trader_id
      or (new.trader_id is null
          and exists (select 1 from unnest(t.trade_slugs) s
                      where s = new.trade_slug or starts_with(new.trade_slug, s || '--') or starts_with(s, new.trade_slug || '--'))
          and (new.outcode = any (t.coverage) or substring(new.outcode from '^[A-Z]+') = any (t.coverage))))
    order by random() limit 25
  loop
    perform traderverb.send_alert(r.email,
      case when new.trader_id is null then 'New job in ' else 'New quote request in ' end || new.outcode,
      'Job: ' || new.title || E'\nArea: ' || new.outcode ||
      E'\n\nLog in to see the details: https://traderverb.com/dashboard\n\nTo stop these emails, untick email alerts in your dashboard.');
  end loop;
  return new;
exception when others then
  raise warning 'traderverb lead alert failed: %', sqlerrm;
  return new; -- an alert must never block a job
end $$;
create trigger alert_new_lead after insert on traderverb.leads for each row execute function traderverb.alert_new_lead();

create function traderverb.alert_review() returns trigger language plpgsql security definer set search_path = '' as $$
declare t traderverb.traders%rowtype; author text;
begin
  select * into t from traderverb.traders where id = new.trader_id;
  if old.status is distinct from 'published' and new.status = 'published' and t.alerts then
    perform traderverb.send_alert(t.email, 'You have a new review on Traderverb',
      'A ' || new.rating || E' out of 5 review has been published.\n\nRead it and reply: https://traderverb.com/dashboard');
  end if;
  if old.trader_reply is null and new.trader_reply is not null then
    select email into author from auth.users where id = new.author_id;
    perform traderverb.send_alert(author, 'A business replied to your review',
      t.business_name || E' replied to your review.\n\nSee the reply: https://traderverb.com/traders/' || t.slug);
  end if;
  return new;
exception when others then
  raise warning 'traderverb review alert failed: %', sqlerrm;
  return new;
end $$;
create trigger alert_review after update on traderverb.reviews for each row execute function traderverb.alert_review();

notify pgrst, 'reload schema';
