import type { Metadata } from "next";
import { Field } from "@/components/Field";
import { ActionForm } from "@/components/Forms";
import { forgotPassword } from "@/lib/actions";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };
export default function Page() {
  return (
    <div className="wrap max-w-md py-12">
      <h1 className="mb-5 text-3xl">Reset your password</h1>
      <ActionForm action={forgotPassword} submit="Send reset link"><Field label="Email" name="email" type="email" required autoComplete="email" /></ActionForm>
    </div>
  );
}
