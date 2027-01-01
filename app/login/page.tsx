import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { TRADERS_HOST } from "@/lib/site";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { signIn } from "@/lib/actions";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; confirmed?: string }> }) {
  const { next: n = "", error, confirmed } = await searchParams;
  const next = n || ((await headers()).get("host") === TRADERS_HOST ? "/dashboard" : "");
  return (
    <div className="wrap py-12"><div className="mx-auto max-w-md">
      <h1 className="mb-5 text-3xl">Log in</h1>
      {confirmed && <p role="status" className="mb-4 rounded-xl bg-green-50 p-3 text-green-800">Your email is confirmed. Log in to continue.</p>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-red-800">That link has expired or was already used. Please try again.</p>}
      <ActionForm action={signIn} submit="Log in">
        <input type="hidden" name="next" value={next} />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required autoComplete="current-password" />
      </ActionForm>
      <p className="mt-4 text-sm"><Link href="/forgot-password" className="underline">Forgot your password?</Link> · <Link href={`/signup?next=${encodeURIComponent(next)}`} className="underline">Create an account</Link></p>
    </div></div>
  );
}
