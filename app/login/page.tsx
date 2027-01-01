import type { Metadata } from "next";
import Link from "next/link";
import { AccessShell } from "@/components/AccessShell";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { signIn } from "@/lib/actions";
import { onTraders } from "@/lib/host";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; confirmed?: string }> }) {
  const { next: n = "", error, confirmed } = await searchParams;
  const traders = await onTraders();
  const next = n || (traders ? "/dashboard" : "");
  const notes = (
    <>
      {confirmed && <p role="status" className="mb-4 rounded-xl bg-green-50 p-3 text-green-800">Your email is confirmed. Log in to continue.</p>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-red-800">That link has expired or was already used. Please try again.</p>}
    </>
  );
  if (traders) {
    return (
      <AccessShell title="Sign in" subtitle="Manage your jobs, quotes and invoices." cards
        side={<>
          <p>New to Traderverb? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-bold text-navy underline">Create a trader account</Link></p>
          <p>Not a tradesperson? <a href={`${SITE_URL}/login`} className="font-bold text-navy underline">Log in on Traderverb</a></p>
        </>}>
        {notes}
        <ActionForm action={signIn} submit="Sign in">
          <input type="hidden" name="next" value={next} />
          <Field label="Email" name="email" type="email" required autoComplete="email" placeholder="you@yourbusiness.co.uk" />
          <label className="block"><span className="label"><span className="flex items-baseline justify-between">Password <Link href="/forgot-password" className="text-sm font-normal underline">Forgot password?</Link></span></span><input className="input" name="password" type="password" required autoComplete="current-password" /></label>
        </ActionForm>
      </AccessShell>
    );
  }
  return (
    <div className="wrap py-12"><div className="mx-auto max-w-md">
      <h1 className="mb-5 text-3xl">Log in</h1>
      {notes}
      <ActionForm action={signIn} submit="Log in">
        <input type="hidden" name="next" value={next} />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required autoComplete="current-password" />
      </ActionForm>
      <p className="mt-4 text-sm"><Link href="/forgot-password" className="underline">Forgot your password?</Link> · <Link href={`/signup?next=${encodeURIComponent(next)}`} className="underline">Create an account</Link></p>
    </div></div>
  );
}
