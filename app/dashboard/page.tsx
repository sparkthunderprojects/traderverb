import type { Metadata } from "next";
import Link from "next/link";
import { Area, Field } from "@/components/Field";
import { Photos } from "@/components/Photos";
import { replyToReview } from "@/lib/actions";
import { respond, updateJob } from "@/lib/actions-jobs";
import { dayLabel, fmtDateTime, isoToUk, nextDays } from "@/lib/money";
import { myListing } from "@/lib/me";
import { tips } from "@/lib/tips";
import { galleryOf, jobPhotos } from "@/lib/photos";
import { matchesJob, tradeName } from "@/lib/trades";
import type { Lead, Response, Review } from "@/lib/types";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "Trader dashboard", robots: { index: false } };

const STATUS = {
  pending: "Your profile is waiting for review. It is not public yet.",
  approved: "Your profile is live.",
  rejected: "Your application was not approved. Contact us if you think this is a mistake.",
  suspended: "Your profile is suspended. Contact us for details.",
};
const PROBLEMS: Record<string, string> = {
  full: "Three traders have already accepted that job.",
  closed: "The customer has closed that job.",
  allowance: "You have used this month's job allowance on your plan.",
  failed: "That did not work. Please try again.",
};
const STAGES = { new: "New", quoted: "Quoted", booked: "Booked", completed: "Completed", lost: "Lost" };
const COLS = "id, trader_id, customer_id, trade_slug, title, details, outcode, status, created_at, service_id, preferred_date";

export default async function Page({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const { problem } = await searchParams;
  const { sb, t } = await myListing("/dashboard");
  let leads: Lead[] = [], reviews: Review[] = [], responses: Response[] = [];
  const notes = new Map<string, string>();
  if (t.status === "approved") {
    const [l, r, rs, n] = await Promise.all([
      sb.from("leads").select(COLS).order("created_at", { ascending: false }).limit(200),
      sb.from("reviews").select("*").eq("trader_id", t.id).eq("status", "published").order("created_at", { ascending: false }),
      sb.from("lead_responses").select("*").eq("trader_id", t.id),
      sb.from("response_notes").select("lead_id, body").eq("trader_id", t.id),
    ]);
    responses = (rs.data ?? []) as Response[];
    const answered = new Set(responses.map((x) => x.lead_id));
    // A trader who is also a customer or admin can read more rows than their own matches, so filter again.
    leads = ((l.data ?? []) as Lead[]).filter((x) => answered.has(x.id) || (x.status === "open" && (x.trader_id === t.id ||
      (!x.trader_id && matchesJob(t.trade_slugs, x.trade_slug) && t.coverage.some((c) => c === x.outcode || c === x.outcode.match(/^[A-Z]+/)?.[0])))));
    reviews = (r.data ?? []) as Review[];
    for (const row of n.data ?? []) notes.set(row.lead_id, row.body);
  }
  const since = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const [seen, viewed, meta, docs, services, gallery] = await Promise.all([
    sb.from("trader_appearances").select("n").eq("trader_id", t.id).gte("day", since),
    sb.from("trader_views").select("views").eq("trader_id", t.id).gte("day", since),
    sb.from("photo_meta").select("path").eq("trader_id", t.id).eq("is_cover", true),
    sb.from("trader_documents").select("expires_on, status").eq("trader_id", t.id),
    sb.from("trader_services").select("id").eq("trader_id", t.id),
    galleryOf(sb, t.id),
  ]);
  const appearances = (seen.data ?? []).reduce((a, x) => a + x.n, 0);
  const views = (viewed.data ?? []).reduce((a, x) => a + x.views, 0);
  const contacts = responses.filter((r) => r.status === "accepted").length;
  const answer = new Map(responses.map((r) => [r.lead_id, r]));
  const fresh = leads.filter((l) => !answer.has(l.id));
  const mine = leads.filter((l) => answer.get(l.id)?.status === "accepted");
  const [photos, details] = await Promise.all([
    jobPhotos(sb, [...fresh, ...mine].map((l) => l.id)),
    Promise.all(mine.map(async (l) => [l.id, (await sb.rpc("lead_contact", { p_lead: l.id })).data?.[0]] as const)).then((x) => new Map(x)),
  ]);
  const limit = nextDays(31)[30];
  const todo = tips(t, {
    unanswered: fresh.length, unreplied: reviews.filter((r) => !r.trader_reply).length,
    expiring: (docs.data ?? []).filter((d) => d.status === "approved" && d.expires_on && d.expires_on < limit).length,
    photos: gallery.length, cover: Boolean(meta.data?.length), services: services.data?.length ?? 0, documents: docs.data?.length ?? 0,
  });
  const head = (l: Lead) => (
    <>
      <h3>{l.title} {l.trader_id && <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs">Sent to you</span>}</h3>
      <p className="text-sm text-slate-500">{tradeName(l.trade_slug)} · {l.outcode} · {fmtDate(l.created_at)}{l.preferred_date && ` · wants ${dayLabel(l.preferred_date)}`}{l.service_id && " · fixed-price booking"}</p>
      <p className="whitespace-pre-line">{l.details}</p>
      <Photos urls={photos[l.id]} alt={l.title} />
    </>
  );
  return (
    <>
      <h1 className="text-3xl">Jobs</h1>
      <p role="status" className="card font-semibold">{STATUS[t.status]} {t.status === "approved" && <Link href={`/traders/${t.slug}`} className="underline">View it</Link>}</p>
      {problem && PROBLEMS[problem] && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{PROBLEMS[problem]}</p>}
      {t.status === "approved" && (
        <>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {([["Search appearances", appearances], ["Profile views", views], ["Jobs accepted", contacts]] as const).map(([label, value]) => (
              <div key={label} className="card !p-3"><dd className="text-2xl font-bold text-navy">{value}</dd><dt className="text-xs">{label}</dt></div>
            ))}
          </dl>
          <p className="-mt-4 text-xs text-slate-500">Appearances and views cover the last 30 days. Jobs accepted is your total.</p>
          {todo.length > 0 && (
            <section className="card"><h2 className="mb-2 text-lg">To do</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm">{todo.map((x) => <li key={x.text}><Link href={x.href} className="underline">{x.text}</Link></li>)}</ul>
            </section>
          )}
          <section id="new" className="space-y-3">
            <h2 className="text-xl">New requests ({fresh.length})</h2>
            {!fresh.length && <p>No new requests right now.</p>}
            {fresh.map((l) => (
              <article key={l.id} className="card space-y-2">
                {head(l)}
                <p className="text-sm">Accept to see the customer&apos;s contact details.</p>
                <form action={respond} className="flex gap-2">
                  <input type="hidden" name="lead" value={l.id} />
                  <button name="accept" value="yes" className="btn">Accept</button>
                  <button name="accept" value="no" className="btn-alt">Decline</button>
                </form>
              </article>
            ))}
          </section>
          <section className="space-y-3">
            <h2 className="text-xl">Your jobs ({mine.length})</h2>
            {mine.map((l) => {
              const r = answer.get(l.id)!, c = details.get(l.id);
              return (
                <article key={l.id} className="card space-y-3">
                  {head(l)}
                  {c && <p className="text-sm font-semibold">{c.name} · <a className="underline" href={`mailto:${c.email}`}>{c.email}</a>{c.phone && <> · <a className="underline" href={`tel:${c.phone}`}>{c.phone}</a></>}</p>}
                  <p className="text-sm">Stage: <strong>{STAGES[r.stage as keyof typeof STAGES]}</strong>{r.visit_at && ` · visit ${fmtDateTime(r.visit_at)}`}</p>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/messages/${l.id}/${t.id}`} className="btn-alt text-sm">Messages</Link>
                    <Link href={`/dashboard/quotes/edit?lead=${l.id}`} className="btn-alt text-sm">Write a quote</Link>
                    <Link href={`/dashboard/signoff/${l.id}`} className="btn-alt text-sm">Sign-off form</Link>
                  </div>
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold">Update stage, visit and notes</summary>
                    <form action={updateJob} className="mt-3 space-y-3">
                      <input type="hidden" name="lead" value={l.id} />
                      <input type="hidden" name="trader" value={t.id} />
                      <label className="block"><span className="label">Stage</span>
                        <select name="stage" defaultValue={r.stage} className="input">{Object.entries(STAGES).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
                      </label>
                      <Field label="Visit date and time" name="visit" type="datetime-local" defaultValue={r.visit_at ? isoToUk(r.visit_at) : ""} />
                      <Area label="Private notes" name="notes" defaultValue={notes.get(l.id)} maxLength={2000} rows={3} />
                      <button className="btn">Save</button>
                    </form>
                  </details>
                </article>
              );
            })}
          </section>
          {reviews.length > 0 && (
            <section id="reviews" className="space-y-3">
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
    </>
  );
}
