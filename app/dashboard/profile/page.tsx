import type { Metadata } from "next";
import { Area, Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { PhotoInput } from "@/components/PhotoInput";
import { Photos } from "@/components/Photos";
import { addPhotos, removePhoto, saveTrader } from "@/lib/actions";
import { savePhoto } from "@/lib/actions-polish";
import { GALLERY_MAX, albumsOf } from "@/lib/photos";
import { requireUser } from "@/lib/supabase";
import { TRADES, servicesOf } from "@/lib/trades";
import type { Trader } from "@/lib/types";

export const metadata: Metadata = { title: "Your profile", robots: { index: false } };

export default async function Page() {
  const { sb, user } = await requireUser("/dashboard/profile");
  const { data: firm } = await sb.rpc("my_trader");
  const { data } = firm ? await sb.from("trader_listings").select("*").eq("id", firm).maybeSingle() : { data: null };
  const t = data as Trader | null;
  if (t && t.owner_id !== user.id) {
    return (
      <>
        <h1 className="text-3xl">Profile and photos</h1>
        <p className="card">You are part of the team at {t.business_name}. Only the account owner can change the business profile and photos. You can work on jobs, messages, quotes and documents.</p>
      </>
    );
  }
  const [email, gallery] = await Promise.all([
    t ? sb.rpc("trader_email", { p_trader: t.id }).then((r) => r.data as string | null) : null,
    t ? albumsOf(sb, t.id) : [],
  ]);
  return (
    <>
      <h1 className="text-3xl">{t ? "Your profile" : "Create your business profile"}</h1>
      {t && (
        <section className="card space-y-3">
          <h2 className="text-xl">Photos of your work ({gallery.length} of {GALLERY_MAX})</h2>
          {gallery.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {gallery.map((g) => (
                <div key={g.path} className="space-y-1">
                  <Photos urls={[g.url]} alt={t.business_name} />
                  {g.cover && <p className="text-xs font-bold text-brand-dark">Cover image</p>}
                  <form action={savePhoto} className="space-y-1">
                    <input type="hidden" name="path" value={g.path} />
                    <input name="album" defaultValue={g.album} maxLength={40} placeholder="Album name" aria-label="Album name" className="input !px-3 !py-2 text-sm" />
                    <button className="btn-alt w-full !py-1.5 text-sm">Save album</button>
                    {!g.cover && <button name="cover" value="yes" className="btn-alt w-full !py-1.5 text-sm">Use as cover</button>}
                  </form>
                  <form action={removePhoto}><input type="hidden" name="path" value={g.path} /><button className="btn-alt w-full !py-1.5 text-sm">Remove</button></form>
                </div>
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
          <label className="flex gap-3 text-sm"><input type="checkbox" name="alerts" defaultChecked={t?.alerts ?? true} className="mt-1" /><span>Email me about new jobs, messages and reviews</span></label>
        </ActionForm>
      </section>
    </>
  );
}
