import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Badges, Rating } from "@/components/Cards";
import { Area, Field, TradeField } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { Photos } from "@/components/Photos";
import { LeadFields } from "@/components/LeadFields";
import { sendLead, submitReview } from "@/lib/actions";
import { galleryOf } from "@/lib/photos";
import { db } from "@/lib/supabase";
import { tradeName } from "@/lib/trades";
import type { Review, Trader } from "@/lib/types";
import { fmtDate } from "@/lib/util";

type P = { params: Promise<{ slug: string }> };

const getTrader = cache(async (slug: string) => {
  const sb = await db();
  if (!sb) return null;
  const { data } = await sb.from("trader_listings").select("*").eq("slug", slug).eq("status", "approved").maybeSingle();
  return data as Trader | null;
});

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = await getTrader((await params).slug);
  if (!t) return {};
  return {
    title: `${t.business_name}${t.town ? `, ${t.town}` : ""}`,
    description: t.description.slice(0, 155) || `${t.business_name} on Traderverb`,
    alternates: { canonical: `/traders/${t.slug}` },
  };
}

export default async function Page({ params }: P) {
  const t = await getTrader((await params).slug);
  if (!t) notFound();
  const sb = (await db())!;
  const [{ data: rev }, { data: auth }] = await Promise.all([
    sb.from("reviews").select("*").eq("trader_id", t.id).eq("status", "published").order("created_at", { ascending: false }).limit(100),
    sb.auth.getUser(),
  ]);
  const reviews = (rev ?? []) as Review[];
  const gallery = await galleryOf(sb, t.id);
  const ld = {
    "@context": "https://schema.org", "@type": "HomeAndConstructionBusiness", name: t.business_name,
    description: t.description, telephone: t.phone, areaServed: t.coverage,
    ...(t.review_count ? { aggregateRating: { "@type": "AggregateRating", ratingValue: t.rating, reviewCount: t.review_count } } : {}),
  };
  return (
    <div className="wrap grid gap-8 py-8 lg:grid-cols-[1.5fr_1fr]">
      {/* Escape "<" so profile text cannot close the script tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="space-y-6">
        <header className="space-y-2">
          <h1 className="text-3xl">{t.business_name}</h1>
          <p>{t.trade_slugs.map(tradeName).join(", ")}{t.town && ` · ${t.town}`}</p>
          <Rating rating={t.rating} count={t.review_count} />
          <Badges t={t} />
        </header>
        <section><h2 className="mb-2 text-xl">About</h2><p className="whitespace-pre-line">{t.description || "This business has not added a description yet."}</p></section>
        {gallery.length > 0 && <section><h2 className="mb-2 text-xl">Photos of their work</h2><Photos urls={gallery.map((g) => g.url)} alt={`Work by ${t.business_name}`} /></section>}
        <section><h2 className="mb-2 text-xl">Areas covered</h2><p>{t.coverage.join(", ")}</p></section>
        <section className="card">
          <h2 className="mb-2 text-xl">Contact</h2>
          <p><a href={`tel:${t.phone}`} className="font-semibold underline">{t.phone}</a></p>
          {t.website && <p><a href={t.website} rel="nofollow ugc noopener" target="_blank" className="underline">Visit website</a></p>}
        </section>
        <section className="space-y-3">
          <h2 className="text-xl">Reviews</h2>
          {reviews.length === 0 && <p>No published reviews yet.</p>}
          {reviews.map((r) => (
            <article key={r.id} className="card">
              <p className="font-semibold"><span className="text-brand">{"★".repeat(r.rating)}</span><span className="sr-only">{r.rating} out of 5</span> {r.author_name}</p>
              <p className="text-xs text-slate-500">{fmtDate(r.created_at)}</p>
              <p className="mt-2 whitespace-pre-line">{r.body}</p>
              {r.trader_reply && <p className="mt-3 border-l-4 border-brand pl-3 text-sm"><strong>Reply from {t.business_name}:</strong> {r.trader_reply}</p>}
            </article>
          ))}
        </section>
        <section className="card">
          <h2 className="mb-3 text-xl">Write a review</h2>
          {!auth.user ? (
            <p><Link href={`/login?next=/traders/${t.slug}`} className="underline">Log in</Link> to review this business.</p>
          ) : auth.user.id === t.owner_id ? (
            <p>You cannot review your own business.</p>
          ) : (
            <ActionForm action={submitReview} submit="Submit review">
              <input type="hidden" name="trader_id" value={t.id} />
              <Field label="Name shown with your review" name="author_name" required minLength={2} maxLength={60} />
              <label className="block"><span className="label">Rating</span>
                <select name="rating" className="input" required defaultValue="">
                  <option value="" disabled>Choose</option>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} out of 5</option>)}
                </select>
              </label>
              <Area label="Your experience (at least 30 characters)" name="body" required minLength={30} maxLength={2000} />
              <label className="flex gap-3 text-sm"><input type="checkbox" name="genuine" required className="mt-1" /><span>This is my own experience of this business, and I was not paid or rewarded for it.</span></label>
            </ActionForm>
          )}
        </section>
      </div>
      <aside>
        <div className="card lg:sticky lg:top-4">
          <h2 className="mb-3 text-xl">Request a quote</h2>
          <ActionForm action={sendLead} submit="Send request">
            <input type="hidden" name="trader_id" value={t.id} />
            <TradeField defaultValue={tradeName(t.trade_slugs[0])} />
            <LeadFields email={auth.user?.email} consent={`I agree that ${t.business_name} can use these details to contact me about this job.`} />
          </ActionForm>
        </div>
      </aside>
    </div>
  );
}
