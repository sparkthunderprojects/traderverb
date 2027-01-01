import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Area } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { sendMessage } from "@/lib/actions-jobs";
import { fmtDateTime } from "@/lib/money";
import { requireUser } from "@/lib/supabase";
import type { Message } from "@/lib/types";

export const metadata: Metadata = { title: "Messages", robots: { index: false } };
const UUID = /^[0-9a-f-]{36}$/;

export default async function Page({ params }: { params: Promise<{ lead: string; trader: string }> }) {
  const { lead, trader } = await params;
  if (!UUID.test(lead) || !UUID.test(trader)) notFound();
  const { sb, user } = await requireUser(`/messages/${lead}/${trader}`);
  const [{ data: job }, { data: t }, { data: rows }, { data: resp }, { data: mine_id }] = await Promise.all([
    sb.from("leads").select("title, customer_id").eq("id", lead).maybeSingle(),
    sb.from("trader_listings").select("business_name, owner_id").eq("id", trader).maybeSingle(),
    sb.from("messages").select("*").eq("lead_id", lead).eq("trader_id", trader).order("created_at").limit(200),
    sb.from("lead_responses").select("status").eq("lead_id", lead).eq("trader_id", trader).maybeSingle(),
    sb.rpc("my_trader"),
  ]);
  if (!job || !t || resp?.status !== "accepted" || (job.customer_id !== user.id && mine_id !== trader)) notFound();
  const mine = job.customer_id === user.id ? "customer" : "trader";
  const other = mine === "customer" ? t.business_name : "Customer";
  return (
    <div className="wrap max-w-2xl space-y-4 py-8">
      <Link href={mine === "customer" ? "/account" : "/dashboard"} className="text-sm underline">Back</Link>
      <h1 className="text-2xl">{job.title}</h1>
      <p className="text-sm text-slate-500">Messages with {other}</p>
      {!job.customer_id ? (
        <p className="card">This customer posted without an account, so use their phone number or email.</p>
      ) : (
        <>
          <ol className="space-y-2">
            {((rows ?? []) as Message[]).map((m) => (
              <li key={m.id} className={`max-w-[85%] rounded-2xl p-3 ${m.sender === mine ? "ml-auto bg-navy text-white" : "bg-mist"}`}>
                <p className="whitespace-pre-line">{m.body}</p>
                <p className="mt-1 text-xs opacity-70">{m.sender === mine ? "You" : other} · {fmtDateTime(m.created_at)}</p>
              </li>
            ))}
          </ol>
          {!rows?.length && <p>No messages yet.</p>}
          <ActionForm key={rows?.length ?? 0} action={sendMessage} submit="Send message" keep>
            <input type="hidden" name="lead" value={lead} />
            <input type="hidden" name="trader" value={trader} />
            <Area label="Your message" name="body" required maxLength={2000} rows={3} />
          </ActionForm>
        </>
      )}
    </div>
  );
}
