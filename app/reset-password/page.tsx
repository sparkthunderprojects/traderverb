import type { Metadata } from "next";
import Link from "next/link";
import { AccessShell } from "@/components/AccessShell";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { resetPassword } from "@/lib/actions";
import { onTraders } from "@/lib/host";
import { requireUser } from "@/lib/supabase";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export default async function Page() {
  await requireUser("/reset-password");
  const form = <ActionForm action={resetPassword} submit="Update password"><Field label="New password (10 characters or more)" name="password" type="password" required minLength={10} autoComplete="new-password" /></ActionForm>;
  if (await onTraders()) {
    return <AccessShell title="Choose a new password" subtitle="Use at least 10 characters." side={<p>Done? <Link href="/dashboard" className="font-bold text-navy underline">Go to your dashboard</Link></p>}>{form}</AccessShell>;
  }
  return (
    <div className="wrap py-12"><div className="mx-auto max-w-md">
      <h1 className="mb-5 text-3xl">Choose a new password</h1>
      {form}
    </div></div>
  );
}
