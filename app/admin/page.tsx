import type { Metadata } from "next";
import { Photos } from "@/components/Photos";
import { moderateReview, moderateTrader, removePhoto } from "@/lib/actions";
import { galleryOf } from "@/lib/photos";
import { requireAdmin } from "@/lib/supabase";
import { tradeName } from "@/lib/trades";
import type { Review, Trader } from "@/lib/types";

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
