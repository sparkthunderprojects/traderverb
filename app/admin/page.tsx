import type { Metadata } from "next";
import { Photos } from "@/components/Photos";
import { moderateReview, moderateTrader, removePhoto } from "@/lib/actions";
import { galleryOf } from "@/lib/photos";
import { reviewDoc, savePlan, setPlan } from "@/lib/actions-trader";
import { requireAdmin } from "@/lib/supabase";
import { tradeName } from "@/lib/trades";
import type { Doc, Plan, Review, Trader } from "@/lib/types";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function Page() {
  const { sb } = await requireAdmin();
  const [{ data: traders }, { data: reviews }] = await Promise.all([
    sb.from("trader_listings").select("*").order("status", { ascending: false }).order("created_at", { ascending: false }).limit(200),
    sb.from("reviews").select("*, traders(business_name)").eq("status", "pending").order("created_at").limit(100),
  ]);
  const list = ((traders ?? []) as Trader[]).sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  const extra = await Promise.all(list.map(async (t) => ({
    email: (await sb.rpc("trader_email", { p_trader: t.id })).data as string | null,
    gallery: await galleryOf(sb, t.id),
  })));
  const [{ data: planRows }, { data: docRows }] = await Promise.all([
    sb.from("plans").select("*").order("sort"),
    sb.from("trader_documents").select("*").eq("status", "pending").order("created_at").limit(100),
  ]);
  const plans = (planRows ?? []) as Plan[];
  const docs = await Promise.all(((docRows ?? []) as Doc[]).map(async (d) => ({
    ...d, url: (await sb.storage.from("traderverb-docs").createSignedUrl(d.path, 3600)).data?.signedUrl,
    trader: list.find((t) => t.id === d.trader_id)?.business_name,
  })));
  return (
    <div className="wrap max-w-3xl space-y-8 py-10">
      <h1 className="text-3xl">Admin</h1>
      <section className="space-y-3">
        <h2 className="text-xl">Reviews waiting ({reviews?.length ?? 0})</h2>
        {(reviews as (Review & { traders: { business_name: string } })[] | null)?.map((r) => (
          <form key={r.id} action={moderateReview} className="card space-y-2">
            <p className="font-semibold">{r.traders.business_name}: {r.rating}/5 from {r.author_name}</p>
            <p className="whitespace-pre-line">{r.body}</p>
            <input type="hidden" name="id" value={r.id} />
            <div className="flex gap-2">
              <button name="status" value="published" className="btn">Publish</button>
              <button name="status" value="rejected" className="btn-alt">Reject</button>
            </div>
          </form>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl">Documents waiting ({docs.length})</h2>
        {docs.map((d) => (
          <form key={d.id} action={reviewDoc} className="card space-y-2 text-sm">
            <p className="font-semibold">{d.trader}: {d.label} ({d.kind}){d.expires_on && `, expires ${d.expires_on}`}</p>
            {(d.scheme || d.reference) && <p className="text-slate-600">Scheme: {d.scheme ?? "none given"}. Number: {d.reference ?? "none given"}. Check the number on the scheme's own register before you approve; agents are told the certificate was seen, not that the scheme verified it.</p>}
            {d.url && <a href={d.url} target="_blank" rel="noopener" className="underline">Open file</a>}
            <input type="hidden" name="id" value={d.id} />
            <div className="flex gap-2">
              <button name="status" value="approved" className="btn">Approve</button>
              <button name="status" value="rejected" className="btn-alt">Reject</button>
            </div>
          </form>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl">Plans</h2>
        <p className="text-sm">Leave price empty for &quot;to be announced&quot; and jobs empty for unlimited.</p>
        {plans.map((x) => (
          <form key={x.id} action={savePlan} className="card flex flex-wrap items-end gap-3 text-sm">
            <input type="hidden" name="id" value={x.id} />
            <p className="w-16 font-semibold">{x.name}</p>
            <label>£ a month<input name="price" inputMode="decimal" className="input !w-28" defaultValue={x.price_pence == null ? "" : (x.price_pence / 100).toFixed(2)} /></label>
            <label>Jobs a month<input name="jobs" inputMode="numeric" className="input !w-28" defaultValue={x.monthly_jobs ?? ""} /></label>
            <label className="w-full">Description<input name="blurb" className="input" defaultValue={x.blurb} maxLength={300} /></label>
            <button className="btn">Save</button>
          </form>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl">Traders ({list.length})</h2>
        {list.map((t, i) => (
          <div key={t.id} className="space-y-2">
          <form key={`${t.id}-${t.status}-${t.checked_id}-${t.checked_insurance}-${t.checked_address}`} action={moderateTrader} className="card space-y-2 text-sm">
            <p className="text-base font-semibold">{t.business_name}</p>
            <p>{t.trade_slugs.map(tradeName).join(", ")} · {t.coverage.join(", ")} · {extra[i].email} · {t.phone}</p>
            <p className="whitespace-pre-line">{t.description}</p>
            <input type="hidden" name="id" value={t.id} />
            <div className="flex flex-wrap gap-4">
              {(["checked_id", "checked_insurance", "checked_address"] as const).map((k) => (
                <label key={k} className="flex gap-2"><input type="checkbox" name={k} defaultChecked={t[k]} />{k.replace("checked_", "")} checked</label>
              ))}
            </div>
            <div className="flex gap-2">
              <select name="status" defaultValue={t.status} className="input !w-auto" aria-label="Status">
                {["pending", "approved", "rejected", "suspended"].map((s) => <option key={s}>{s}</option>)}
              </select>
              <button className="btn">Save</button>
            </div>
          </form>
          <form key={`${t.plan}-${t.featured_until}`} action={setPlan} className="card flex flex-wrap items-end gap-3 text-sm">
            <input type="hidden" name="id" value={t.id} />
            <label>Plan<select name="plan" className="input" defaultValue={t.plan}>{plans.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            <label>Featured until<input type="date" name="featured_until" className="input" defaultValue={t.featured_until ?? ""} /></label>
            <button className="btn-alt">Save plan</button>
          </form>
          {extra[i].gallery.map((g) => (
            <form key={g.path} action={removePhoto} className="inline-block w-28 align-top mr-2">
              <input type="hidden" name="path" value={g.path} />
              <Photos urls={[g.url]} alt={t.business_name} />
              <button className="btn-alt w-full text-sm">Remove</button>
            </form>
          ))}
          </div>
        ))}
      </section>
    </div>
  );
}
