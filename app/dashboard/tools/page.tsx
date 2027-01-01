import type { Metadata } from "next";
import Link from "next/link";
import { Area, Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { PushSetup } from "@/components/PushSetup";
import { addService, removeService, saveBilling, saveBusy, saveStart } from "@/lib/actions-trader";
import { myListing } from "@/lib/me";
import { dayLabel, money, nextDays } from "@/lib/money";
import { SITE_URL } from "@/lib/site";
import type { Service } from "@/lib/types";

export const metadata: Metadata = { title: "Services and tools", robots: { index: false } };

export default async function Page() {
  const { sb, t } = await myListing("/dashboard/tools");
  const days = nextDays(28);
  const from = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const [s, b, busy, views, plan, start] = await Promise.all([
    sb.from("trader_services").select("*").eq("trader_id", t.id).order("created_at"),
    sb.from("trader_billing").select("*").eq("trader_id", t.id).maybeSingle(),
    sb.from("trader_busy").select("day").eq("trader_id", t.id).gte("day", days[0]),
    sb.from("trader_views").select("views").eq("trader_id", t.id).gte("day", from),
    sb.from("plans").select("name, monthly_jobs").eq("id", t.plan).maybeSingle(),
    sb.from("traders").select("available_from").eq("id", t.id).maybeSingle(),
  ]);
  const services = (s.data ?? []) as Service[];
  const taken = new Set((busy.data ?? []).map((x) => x.day));
  const review = `${SITE_URL}/traders/${t.slug}#review`;
  const share = encodeURIComponent(`Thanks for choosing ${t.business_name}. Would you leave us a review? ${review}`);
  return (
    <>
      <h1 className="text-3xl">Services and tools</h1>
      <section className="card">
        <p><strong>{(views.data ?? []).reduce((n, x) => n + x.views, 0)}</strong> profile page views in the last 30 days.</p>
        <p>Plan: <strong>{plan.data?.name}</strong>{plan.data?.monthly_jobs != null && ` · ${plan.data.monthly_jobs} jobs a month`}{t.featured && " · featured listing"} · <Link href="/plans" className="underline">See plans</Link></p>
      </section>
      <section className="card space-y-2">
        <h2 className="text-xl">Phone alerts and app</h2>
        <p className="text-sm">Get a notification on your phone when a matching job, a quote request or a message arrives. Turn it on for each device you use.</p>
        <PushSetup publicKey={process.env.VAPID_PUBLIC_KEY ?? ""} />
      </section>
      <section className="card space-y-2">
        <h2 className="text-xl">Ask for a review</h2>
        <p className="break-all text-sm">{review}</p>
        <div className="flex flex-wrap gap-2">
          <a className="btn-alt" href={`https://wa.me/?text=${share}`} target="_blank" rel="noopener">Send by WhatsApp</a>
          <a className="btn-alt" href={`mailto:?subject=${encodeURIComponent("How did we do?")}&body=${share}`}>Send by email</a>
        </div>
      </section>
      <section className="card space-y-3">
        <h2 className="text-xl">Fixed-price services</h2>
        <p className="text-sm">Customers can book these from your profile. They pay you directly.</p>
        {services.map((x) => (
          <form key={x.id} action={removeService} className="flex items-center gap-3 border-b border-slate-200 pb-2">
            <input type="hidden" name="id" value={x.id} />
            <p className="mr-auto">{x.title} · <strong>{money(x.price_pence)}</strong></p>
            <button className="btn-alt text-sm">Remove</button>
          </form>
        ))}
        <ActionForm key={services.length} action={addService} submit="Add service" keep>
          <Field label="Service" name="title" placeholder="e.g. Replace a kitchen tap" required minLength={5} maxLength={100} />
          <Field label="Fixed price (£)" name="price" inputMode="decimal" required />
          <Area label="What is included" name="description" maxLength={600} rows={3} />
        </ActionForm>
      </section>
      <section className="card space-y-2">
        <h2 className="text-xl">Can start from</h2>
        <p className="text-sm">Letting agents can filter for tradespeople who can start within a week. Set the first date you can take on new work and update it as your diary changes. A date stops showing a week after it passes, so nobody sees an out-of-date one.</p>
        <ActionForm action={saveStart} submit="Save date" keep>
          <Field label="First day you can start" name="available_from" type="date" defaultValue={start.data?.available_from ?? ""} />
        </ActionForm>
      </section>
      <section className="card">
        <h2 className="mb-2 text-xl">Availability</h2>
        <p className="mb-3 text-sm">Tick the days you are already booked. Your profile shows the next two weeks.</p>
        <ActionForm action={saveBusy} submit="Save availability" keep>
          <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
            {days.map((d) => <label key={d} className="flex gap-2 text-sm"><input type="checkbox" name="busy" value={d} defaultChecked={taken.has(d)} />{dayLabel(d)}</label>)}
          </div>
        </ActionForm>
      </section>
      <section className="card">
        <h2 className="mb-2 text-xl">Quote and invoice details</h2>
        <ActionForm action={saveBilling} submit="Save details" keep>
          <Area label="Address, company and VAT numbers (shown on quotes and invoices)" name="details" defaultValue={b.data?.details} maxLength={500} rows={3} />
          <Field label="Your own payment link (optional: Stripe, PayPal.me, SumUp, Square or GoCardless)" name="payment_link" type="url" defaultValue={b.data?.payment_link ?? ""} />
        </ActionForm>
      </section>
    </>
  );
}
