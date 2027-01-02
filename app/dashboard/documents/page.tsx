import type { Metadata } from "next";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { removeDoc, uploadDoc } from "@/lib/actions-trader";
import { myListing } from "@/lib/me";
import { nextDays } from "@/lib/money";
import type { Doc } from "@/lib/types";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "Documents", robots: { index: false } };
const SCHEMES: Record<string, string> = { pli: "Public liability insurance", gas_safe: "Gas Safe register", niceic: "NICEIC", napit: "NAPIT", other: "Other scheme" };
const KINDS: Record<string, string> = { id: "Photo ID", address: "Proof of address", insurance: "Insurance", qualification: "Qualification" };

export default async function Page() {
  const { sb, t } = await myListing("/dashboard/documents");
  const { data } = await sb.from("trader_documents").select("*").eq("trader_id", t.id).order("created_at", { ascending: false });
  const docs = (data ?? []) as Doc[];
  const soon = nextDays(31)[30], today = nextDays(1)[0];
  return (
    <>
      <h1 className="text-3xl">Documents</h1>
      <p>Only you and the Traderverb team can open these files. Approved ones add a tick to your profile, and approved qualifications are listed by name. Letting agents also see the scheme, the number and the date we saw the certificate.</p>
      {docs.map((d) => (
        <article key={d.id} className="card flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <h2 className="text-base">{d.label}</h2>
            <p className="text-sm text-slate-500">{KINDS[d.kind]}{d.scheme && ` · ${SCHEMES[d.scheme] ?? d.scheme}`}{d.reference && ` · no. ${d.reference}`} · {d.status}{d.seen_on && ` · seen ${fmtDate(d.seen_on)}`}{d.expires_on && ` · expires ${fmtDate(d.expires_on)}`}</p>
            {d.expires_on && d.expires_on < soon && <p className="text-sm font-semibold text-red-700">{d.expires_on < today ? "Expired. Upload a new one." : "Expires soon."}</p>}
          </div>
          <form action={removeDoc}><input type="hidden" name="id" value={d.id} /><button className="btn-alt text-sm">Remove</button></form>
        </article>
      ))}
      <section className="card">
        <h2 className="mb-3 text-xl">Add a document</h2>
        <ActionForm key={docs.length} action={uploadDoc} submit="Upload" keep>
          <label className="block"><span className="label">Type</span><select name="kind" className="input">{Object.entries(KINDS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
          <label className="block"><span className="label">Scheme (if it is one of these)</span><select name="scheme" className="input"><option value="">None of these</option>{Object.entries(SCHEMES).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
          <Field label="Name, e.g. Gas Safe registration" name="label" required minLength={2} maxLength={100} />
          <Field label="Registration or certificate number (agents can check it on the scheme's own register)" name="reference" minLength={3} maxLength={40} />
          <Field label="Expiry date (if it has one)" name="expires_on" type="date" />
          <Field label="File (PDF, JPG or PNG, under 3 MB)" name="file" type="file" accept=".pdf,image/jpeg,image/png" required />
        </ActionForm>
      </section>
    </>
  );
}
