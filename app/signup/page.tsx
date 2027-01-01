import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { TRADERS_HOST } from "@/lib/site";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { signUp } from "@/lib/actions";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next: n = "" } = await searchParams;
  const next = n || ((await headers()).get("host") === TRADERS_HOST ? "/dashboard" : "");
  return (
    <div className="wrap py-12"><div className="mx-auto max-w-md">
      <h1 className="mb-5 text-3xl">Create an account</h1>
      <ActionForm action={signUp} submit="Sign up">
        <input type="hidden" name="next" value={next} />
        <Field label="Full name" name="full_name" required maxLength={100} autoComplete="name" />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password (10 characters or more)" name="password" type="password" required minLength={10} autoComplete="new-password" />
      </ActionForm>
      <p className="mt-4 text-sm">Already have an account with us or one of our sister sites, such as Homeverb? <Link href={`/login?next=${encodeURIComponent(next)}`} className="underline">Log in</Link> with it.</p>
      <p className="mt-2 text-sm">By signing up you accept our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy notice</Link>.</p>
    </div></div>
  );
}
