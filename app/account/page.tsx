import type { Metadata } from "next";
import Link from "next/link";
import { Photos } from "@/components/Photos";
import { closeLead, signOut } from "@/lib/actions";
import { fmtDateTime } from "@/lib/money";
import { jobPhotos } from "@/lib/photos";
import { requireUser } from "@/lib/supabase";
import { tradeName } from "@/lib/trades";
import type { Lead, Response, Trader } from "@/lib/types";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "My account", robots: { index: false } };
const COLS = "id, trader_id, customer_id, trade_slug, title, details, outcode, status, created_at, service_id, preferred_date";

export default async function Page() {
  const { sb, user } = await requireUser("/account");
  const [{ data }, { data: admin }, { data: q }, { data: so }] = await Promise.all([
    sb.from("leads").select(COLS).eq("customer_id", user.id).order("created_at", { ascending: false }),
    sb.from("admins").select("user_id").eq("user_id", user.id).maybeSingle(),
    sb.rpc("my_quotes"),
    sb.rpc("my_signoffs"),
  ]);
  const leads = (data ?? []) as Lead[];
  const quotes = (q ?? []) as { lead_id: string; token: string; kind: string; number: number; status: string }[];
  const ids = leads.map((l) => l.id);
  const [photos, res] = await Promise.all([
    jobPhotos(sb, ids),
    ids.length ? sb.from("lead_responses").select("*").in("lead_id", ids).eq("status", "accepted") : null,
  ]);
  const responses = (res?.data ?? []) as Response[];
  const t = responses.length ? await sb.from("trader_listings").select("*").in("id", responses.map((r) => r.trader_id)) : null;
  const traders = new Map(((t?.data ?? []) as Trader[]).map((x) => [x.id, x]));
  return (
    <div className="wrap max-w-3xl space-y-6 py-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl">My account</h1>
        {admin && <Link href="/admin" className="btn-alt">Admin</Link>}
        <Link href="/dashboard" className="btn-alt">Trader dashboard</Link>
        <form action={signOut}><button className="btn-alt">Log out</button></form>
      </div>
      <p>Signed in as {user.email}</p>
      <section className="space-y-3">
        <h2 className="text-xl">My jobs</h2>
        {!leads.length && <p>Nothing yet. <Link href="/post-a-job" className="underline">Post a job</Link>.</p>}
        {leads.map((l) => (
          <article key={l.id} className="card space-y-2">
            <h3>{l.title}</h3>
            <p className="text-sm text-slate-500">{tradeName(l.trade_slug)} · {l.outcode} · {fmtDate(l.created_at)} · {l.status}</p>
            <p className="whitespace-pre-line">{l.details}</p>
            <Photos urls={photos[l.id]} alt={l.title} />
            {responses.filter((r) => r.lead_id === l.id).map((r) => {
              const who = traders.get(r.trader_id);
              return (
                <div key={r.trader_id} className="flex flex-wrap items-center gap-2 rounded-xl bg-mist p-3 text-sm">
                  <p className="mr-auto"><strong>{who ? <Link href={`/traders/${who.slug}`} className="underline">{who.business_name}</Link> : "A trader"}</strong> accepted{r.visit_at && ` · visit ${fmtDateTime(r.visit_at)}`}{who && ` · ${who.phone}`}</p>
                  <Link href={`/messages/${l.id}/${r.trader_id}`} className="btn-alt !py-1.5">Messages</Link>
                </div>
              );
            })}
            {quotes.filter((x) => x.lead_id === l.id).map((x) => <p key={x.token} className="text-sm"><Link href={`/q/${x.token}`} className="underline">View {x.kind} {x.number}</Link> ({x.status})</p>)}
            {((so ?? []) as { lead_id: string; token: string; signed_at: string | null }[]).filter((x) => x.lead_id === l.id).map((x) => <p key={x.token} className="text-sm"><Link href={`/s/${x.token}`} className="underline">{x.signed_at ? "View signed sign-off form" : "Sign off this job"}</Link></p>)}
            {l.status === "open" && <form action={closeLead}><input type="hidden" name="id" value={l.id} /><button className="btn-alt text-sm">Close job</button></form>}
          </article>
        ))}
      </section>
    </div>
  );
}
