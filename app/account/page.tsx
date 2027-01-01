import type { Metadata } from "next";
import Link from "next/link";
import { Photos } from "@/components/Photos";
import { closeLead, signOut } from "@/lib/actions";
import { jobPhotos } from "@/lib/photos";
import { requireUser } from "@/lib/supabase";
import { tradeName } from "@/lib/trades";
import type { Lead } from "@/lib/types";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function Page() {
  const { sb, user } = await requireUser("/account");
  const [{ data: leads }, { data: admin }] = await Promise.all([
    sb.from("leads").select("*").eq("customer_id", user.id).order("created_at", { ascending: false }),
    sb.from("admins").select("user_id").eq("user_id", user.id).maybeSingle(),
  ]);
  const photos = await jobPhotos(sb, (leads ?? []).map((l) => l.id));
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
        <h2 className="text-xl">My requests</h2>
        {!leads?.length && <p>Nothing yet. <Link href="/post-a-job" className="underline">Post a job</Link>.</p>}
        {(leads as Lead[] | null)?.map((l) => (
          <article key={l.id} className="card">
            <h3>{l.title}</h3>
            <p className="text-sm text-slate-500">{tradeName(l.trade_slug)} · {l.outcode} · {fmtDate(l.created_at)} · {l.status}</p>
            <p className="my-2 whitespace-pre-line">{l.details}</p>
            <Photos urls={photos[l.id]} alt={l.title} />
            {l.status === "open" && <form action={closeLead}><input type="hidden" name="id" value={l.id} /><button className="btn-alt text-sm">Close request</button></form>}
          </article>
        ))}
      </section>
    </div>
  );
}
