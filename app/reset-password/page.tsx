import type { Metadata } from "next";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { resetPassword } from "@/lib/actions";
import { requireUser } from "@/lib/supabase";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export default async function Page() {
  await requireUser("/reset-password");
  return (
    <div className="wrap max-w-md py-12">
      <h1 className="mb-5 text-3xl">Choose a new password</h1>
      <ActionForm action={resetPassword} submit="Update password"><Field label="New password" name="password" type="password" required minLength={10} autoComplete="new-password" /></ActionForm>
    </div>
  );
}
