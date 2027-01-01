import type { Metadata } from "next";
import Link from "next/link";
import { AccessShell } from "@/components/AccessShell";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { forgotPassword } from "@/lib/actions";
import { onTraders } from "@/lib/host";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };
export default async function Page() {
  const form = <ActionForm action={forgotPassword} submit="Send reset link"><Field label="Email" name="email" type="email" required autoComplete="email" /></ActionForm>;
  if (await onTraders()) {
    return <AccessShell title="Reset your password" subtitle="We will email you a link to choose a new one." side={<p>Remembered it? <Link href="/login" className="font-bold text-navy underline">Back to sign in</Link></p>}>{form}</AccessShell>;
  }
  return (
    <div className="wrap py-12"><div className="mx-auto max-w-md">
      <h1 className="mb-5 text-3xl">Reset your password</h1>
      {form}
    </div></div>
  );
}
