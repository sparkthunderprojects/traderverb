import type { Metadata } from "next";
import Link from "next/link";
import { Area, Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { applyToJob } from "@/lib/actions-agentjobs";
import { NEEDED, type AgentJob } from "@/lib/agentjobs";
import { myListing } from "@/lib/me";
import { money } from "@/lib/money";
import { SITE_URL } from "@/lib/site";
import { tradeName } from "@/lib/trades";
import { fmtDate } from "@/lib/util";

export const metadata: Metadata = { title: "Jobs from letting agents", robots: { index: false } };

export default async function Page() {
  const { sb, t } = await myListing("/dashboard/agent-jobs");
  if (t.plan !== "pro") {
    return (
      <>
        <h1 className="text-3xl">Jobs from letting agents</h1>
        <div className="card space-y-3">
          <p>Letting agents on Homeverb post repairs, maintenance and building jobs here, and tradespeople on the Contractor profile apply for them.</p>
          <p>Agents&apos; jobs are part of the Contractor profile, with no pay per lead.</p>
          <Link href={`${SITE_URL}/connect#costs`} className="btn w-fit">See the Contractor profile</Link>
        </div>
      </>
    );
  }
  const { data } = await sb.rpc("trader_agent_jobs");
  const jobs = (data ?? []) as AgentJob[];
  const { data: pd } = jobs.length ? await sb.rpc("job_properties", { p_jobs: jobs.map((j) => j.id) }) : { data: [] };
  const props = new Map(((pd ?? []) as { id: string; properties: number }[]).map((r) => [r.id, r.properties]));
  return (
    <>
      <h1 className="text-3xl">Jobs from letting agents</h1>
      <p className="text-slate-600">Open jobs posted by letting agents on Homeverb, in your trades and the areas you cover. Apply with a short message and, if you like, a price. The agent chooses who to contact, and can choose anyone or no one. This is included in your Contractor profile, with no pay per lead.</p>
      {t.status !== "approved" && <p className="card">You can apply once your profile is approved.</p>}
      {jobs.length === 0 && <p className="card">No open jobs in your trades and areas right now. New jobs appear here when agents post them. Check that your profile lists every trade and postcode area you cover.</p>}
      {jobs.map((j) => (
        <article key={j.id} className="card space-y-3">
          <div>
            <h2 className="text-xl">{j.title}</h2>
            <p className="text-sm text-slate-500">{tradeName(j.trade_slug)} · {j.outcode}{j.town ? `, ${j.town}` : ""}{(props.get(j.id) ?? 1) > 1 ? ` · ${props.get(j.id)} properties` : ""} · {NEEDED[j.needed] ?? j.needed} · posted {fmtDate(j.created_at)} · {j.applicants} applied</p>
          </div>
          <p className="whitespace-pre-line">{j.description}</p>
          {(props.get(j.id) ?? 1) > 1 && <p className="rounded-xl bg-slate-50 p-3 text-sm">This job covers {props.get(j.id)} properties. Give your price <strong>per property</strong>; the agent sees the total.</p>}
          {j.chosen_me && (
            <p role="status" className="whitespace-pre-line rounded-xl bg-green-50 p-4 font-semibold text-green-800">The agent chose you for this job.{j.address ? `${(props.get(j.id) ?? 1) > 1 ? " Addresses:\n" : " Address: "}${j.address}` : ""}</p>
          )}
          {j.status === "closed" && !j.chosen_me && <p className="text-sm font-semibold text-slate-500">This job is closed.</p>}
          {j.status === "open" && t.status === "approved" && (
            <details className="rounded-xl border border-slate-200 p-4" open={j.applied}>
              <summary className="cursor-pointer font-semibold">{j.applied ? "You applied. View or change your application" : "Apply for this job"}</summary>
              <div className="mt-4">
                <ActionForm action={applyToJob} submit={j.applied ? "Update application" : "Send application"} keep>
                  <input type="hidden" name="job" value={j.id} />
                  <Area label="Your message to the agent" name="message" rows={4} maxLength={1000} required defaultValue={j.my_message ?? ""} />
                  <Field label={(props.get(j.id) ?? 1) > 1 ? "Your price per property in pounds (optional)" : "Your price in pounds (optional)"} name="price" inputMode="decimal" defaultValue={j.my_price_pence ? String(j.my_price_pence / 100) : ""} />
                </ActionForm>
                <p className="mt-3 text-sm text-slate-500">The agent sees your business name, your checks and your contact details. {j.my_price_pence ? `You offered ${money(j.my_price_pence)}. ` : ""}The exact address is shared only if you are chosen.</p>
              </div>
            </details>
          )}
        </article>
      ))}
    </>
  );
}
