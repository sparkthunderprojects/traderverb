import type { Metadata } from "next";
import { TradeField } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { LeadFields } from "@/components/LeadFields";
import { sendLead } from "@/lib/actions";
import { currentUser } from "@/lib/supabase";
import { findTrade } from "@/lib/trades";

export const metadata: Metadata = { title: "Post a job", description: "Describe your job once and let local tradespeople who cover your postcode get in touch.", alternates: { canonical: "/post-a-job" } };

export default async function Page({ searchParams }: { searchParams: Promise<{ trade?: string; postcode?: string }> }) {
  const q = await searchParams;
  const user = await currentUser();
  return (
    <div className="wrap max-w-2xl py-10">
      <h1 className="mb-2 text-3xl">Post a job</h1>
      <p className="mb-6">Tell us what needs doing. Approved traders in the matching trade who cover your postcode can see the job. Up to 3 can accept it, and only they see your contact details.{!user && " Log in first if you want to track or close it later."}</p>
      <div className="card">
        <ActionForm action={sendLead} submit="Post job">
          <TradeField defaultValue={findTrade(q.trade ?? "")?.name} />
          <LeadFields email={user?.email} postcode={q.postcode} consent="I agree that matching traders can see this job, and that up to 3 who accept it can see my contact details and contact me." />
        </ActionForm>
      </div>
    </div>
  );
}
