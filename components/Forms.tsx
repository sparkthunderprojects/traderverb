"use client";
import { startTransition, useActionState } from "react";

export type FormState = { error?: string; ok?: string };
export type FormAction = (state: FormState, data: FormData) => Promise<FormState>;

/** A form wired to a server action, showing its error or success message. */
export function ActionForm({ action, submit, keep, children }: { action: FormAction; submit: string; keep?: boolean; children: React.ReactNode }) {
  const [state, run, pending] = useActionState(action, {});
  // Keep typed values after a failed submit (React resets forms by default).
  return (
    <form
      action={run}
      onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => run(data)); }}
      className="space-y-4"
    >
      {state.ok && <p role="status" className="rounded-xl bg-green-50 p-4 font-semibold text-green-800">{state.ok}</p>}
      {(!state.ok || keep) && (
        <>
          {children}
          {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{state.error}</p>}
          <button className="btn w-full" disabled={pending}>{pending ? "Please wait…" : submit}</button>
        </>
      )}
    </form>
  );
}
