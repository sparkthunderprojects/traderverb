import type { Metadata } from "next";
import Link from "next/link";
import { Area, Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { PhotoInput } from "@/components/PhotoInput";
import { Photos } from "@/components/Photos";
import { addPhotos, removePhoto, replyToReview, saveTrader } from "@/lib/actions";
import { GALLERY_MAX, galleryOf, jobPhotos } from "@/lib/photos";
import { requireUser } from "@/lib/supabase";
import { TRADES, matchesJob, servicesOf, tradeName } from "@/lib/trades";
import type { Lead, Review, Trader } from "@/lib/types";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "Trader dashboard", robots: { index: false } };

const STATUS = {
  pending: "Your profile is waiting for review. It is not public yet.",
  approved: "Your profile is live.",
  rejected: "Your application was not approved. Contact us if you think this is a mistake.",
  suspended: "Your profile is suspended. Contact us for details.",
};

export default async function Page() {
  const { sb, user } = await requireUser("/dashboard");
  const { data } = await sb.from("trader_listings").select("*").eq("owner_id", user.id).maybeSingle();
  const t = data as Trader | null;
  let leads: Lead[] = [], reviews: Review[] = [];
  if (t?.status === "approved") {
    // Row level security limits this to direct requests and matching posted jobs.
    const [l, r] = await Promise.all([
      sb.from("leads").select("*").or(`trader_id.eq.${t.id},trader_id.is.null`).eq("status", "open").order("created_at", { ascending: false }).limit(100),
      sb.from("reviews").select("*").eq("trader_id", t.id).eq("status", "published").order("created_at", { ascending: false }),
    ]);
    // A trader who is also a customer or admin can read more rows than their own matches, so filter again.
    leads = ((l.data ?? []) as Lead[]).filter((x) => x.trader_id === t.id ||
      (matchesJob(t.trade_slugs, x.trade_slug) && t.coverage.some((c) => c === x.outcode || c === x.outcode.match(/^[A-Z]+/)?.[0])));
    reviews = (r.data ?? []) as Review[];
  }
  const [email, gallery, photos] = await Promise.all([
    t ? sb.rpc("trader_email", { p_trader: t.id }).then((r) => r.data as string | null) : null,
    t ? galleryOf(sb, t.id) : [],
    jobPhotos(sb, leads.map((l) => l.id)),
  ]);
  return (
    <div className="wrap max-w-3xl space-y-8 py-10">
      <div className="flex items-center gap-3"><h1 className="mr-auto text-3xl">Trader dashboard</h1><Link href="/account" className="btn-alt">My account</Link></div>
      {t && <p role="status" className="card font-semibold">{STATUS[t.status]} {t.status === "approved" && <Link href={`/traders/${t.slug}`} className="underline">View it</Link>}</p>}
      {t?.status === "approved" && (
        <>
          <section className="space-y-3">
            <h2 className="text-xl">Job requests</h2>
            {leads.length === 0 && <p>No open requests right now.</p>}
            {leads.map((l) => (
              <article key={l.id} className="card">
                <h3>{l.title} {l.trader_id && <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs">Sent to you</span>}</h3>
                <p className="text-sm text-slate-500">{tradeName(l.trade_slug)} · {l.outcode} · {fmtDate(l.created_at)}</p>
                <p className="my-2 whitespace-pre-line">{l.details}</p>
                <Photos urls={photos[l.id]} alt={l.title} />
                <p className="text-sm font-semibold">{l.name} · <a className="underline" href={`mailto:${l.email}`}>{l.email}</a>{l.phone && <> · <a className="underline" href={`tel:${l.phone}`}>{l.phone}</a></>}</p>
              </article>
            ))}
          </section>
          {reviews.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl">Your reviews</h2>
              {reviews.map((r) => (
                <form key={r.id} action={replyToReview} className="card space-y-2">
                  <p><strong>{r.rating}/5</strong> · {r.author_name}: {r.body}</p>
                  <input type="hidden" name="id" value={r.id} />
                  <textarea name="reply" defaultValue={r.trader_reply ?? ""} maxLength={1000} aria-label="Your reply" className="input" />
                  <button className="btn-alt text-sm">Save reply</button>
                </form>
              ))}
            </section>
          )}
        </>
      )}
      {t && (
        <section className="card space-y-3">
          <h2 className="text-xl">Photos of your work ({gallery.length} of {GALLERY_MAX})</h2>
          {gallery.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {gallery.map((g) => (
                <form key={g.path} action={removePhoto} className="space-y-1">
                  <input type="hidden" name="path" value={g.path} />
                  <Photos urls={[g.url]} alt={t.business_name} />
                  <button className="btn-alt w-full text-sm">Remove</button>
                </form>
              ))}
            </div>
          )}
          {gallery.length < GALLERY_MAX && (
            <ActionForm key={gallery.length} action={addPhotos} submit="Upload photos" keep>
              <PhotoInput label="Add photos (up to 4 at a time)" max={Math.min(4, GALLERY_MAX - gallery.length)} />
            </ActionForm>
          )}
        </section>
      )}
      <section className="card">
        <h2 className="mb-4 text-xl">{t ? "Edit your profile" : "Create your business profile"}</h2>
        <ActionForm keep action={saveTrader} submit={t ? "Save profile" : "Submit for review"}>
          <Field label="Business name" name="business_name" defaultValue={t?.business_name} required minLength={2} maxLength={100} />
          <fieldset>
            <legend className="label">Trades and services you offer (up to 40)</legend>
            <p className="mb-2 text-sm">Open a trade and tick the whole trade, or only the services you do.</p>
            {TRADES.map((x) => {
              const options = [{ slug: x.slug, name: `All ${x.name.toLowerCase()} services` }, ...servicesOf(x.slug)];
              const chosen = options.filter((o) => t?.trade_slugs.includes(o.slug)).length;
              return (
                <details key={x.slug} open={chosen > 0} className="border-b border-slate-200 py-2">
                  <summary className="cursor-pointer font-semibold">{x.name}{chosen > 0 && ` (${chosen})`}</summary>
                  <div className="mt-2 grid gap-1 sm:grid-cols-2">
                    {options.map((o) => <label key={o.slug} className="flex gap-2 text-sm"><input type="checkbox" name="trades" value={o.slug} defaultChecked={t?.trade_slugs.includes(o.slug)} />{o.name}</label>)}
                  </div>
                </details>
              );
            })}
          </fieldset>
          <Area label="About your business" name="description" defaultValue={t?.description} maxLength={3000} />
          <Field label="Town or city" name="town" defaultValue={t?.town} maxLength={80} />
          <Field label="Areas covered (e.g. SW18, SW19, CR)" name="coverage" defaultValue={t?.coverage.join(", ")} required />
          <Field label="Public phone number" name="phone" type="tel" defaultValue={t?.phone} required minLength={7} maxLength={30} />
          <Field label="Email for job requests (not shown publicly)" name="email" type="email" defaultValue={email ?? user.email} required maxLength={200} />
          <Field label="Website (optional)" name="website" type="url" defaultValue={t?.website ?? ""} />
          <label className="flex gap-3 text-sm"><input type="checkbox" name="alerts" defaultChecked={t?.alerts ?? true} className="mt-1" /><span>Email me about new jobs and reviews</span></label>
        </ActionForm>
      </section>
    </div>
  );
}
