import { JOB_MAX } from "@/lib/photos";
import { PhotoInput } from "./PhotoInput";
import { Area, Field, Honeypot } from "./Field";

export function LeadFields({ email = "", postcode = "", title = "", consent }: { email?: string; postcode?: string; title?: string; consent: string }) {
  return (
    <>
      <Honeypot />
      <Field label="Job title" name="title" defaultValue={title} placeholder="e.g. Leaking kitchen tap" required minLength={5} maxLength={120} />
      <Area label="Describe the job" name="details" required minLength={20} maxLength={3000} />
      <PhotoInput label={`Photos of the job (optional, up to ${JOB_MAX})`} max={JOB_MAX} />
      <Field label="Postcode" name="postcode" defaultValue={postcode} required maxLength={10} autoComplete="postal-code" />
      <Field label="Your name" name="name" required maxLength={100} autoComplete="name" />
      <Field label="Email" name="email" type="email" defaultValue={email} required maxLength={200} autoComplete="email" />
      <Field label="Phone (optional)" name="phone" type="tel" maxLength={30} autoComplete="tel" />
      <label className="flex gap-3 text-sm"><input type="checkbox" name="consent" required className="mt-1" /><span>{consent}</span></label>
    </>
  );
}
