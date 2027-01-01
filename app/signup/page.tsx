import type { Metadata } from "next";
import Link from "next/link";
import { AccessShell } from "@/components/AccessShell";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { signUp } from "@/lib/actions";
import { onTraders } from "@/lib/host";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next: n = "" } = await searchParams;
  const traders = await onTraders();
  const next = n || (traders ? "/dashboard" : "");
  const form = (
    <ActionForm action={signUp} submit="Sign up">
      <input type="hidden" name="next" value={next} />
      <Field label="Full name" name="full_name" required maxLength={100} autoComplete="name" />
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      <Field label="Password (10 characters or more)" name="password" type="password" required minLength={10} autoComplete="new-password" />
    </ActionForm>
  );
  if (traders) {
    return (
      <AccessShell title="Create a trader account" subtitle="Then set up your business profile and start receiving job requests."
        side={<>
          <p>Already registered? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-bold text-navy underline">Sign in</Link></p>
          <p>By signing up you accept our <a href={`${SITE_URL}/terms`} className="font-bold text-navy underline">terms</a> and <a href={`${SITE_URL}/privacy`} className="font-bold text-navy underline">privacy notice</a>.</p>
          <p>One flat monthly fee. No pay per lead.</p>
        </>}>
        {form}
      </AccessShell>
    );
  }
  return (
    <div className="wrap py-12"><div className="mx-auto max-w-md">
      <h1 className="mb-5 text-3xl">Create an account</h1>
      {form}
      <p className="mt-4 text-sm">Already have an account with us or one of our sister sites, such as Homeverb? <Link href={`/login?next=${encodeURIComponent(next)}`} className="underline">Log in</Link>.</p>
      <p className="mt-2 text-sm">By signing up you accept our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy notice</Link>.</p>
    </div></div>
  );
}
