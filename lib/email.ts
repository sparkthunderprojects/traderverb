import { SITE_URL } from "./site";

/** Optional notification. Does nothing without RESEND_API_KEY, and never blocks a customer's request. */
export async function sendLeadEmail(to: string, title: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Traderverb <no-reply@traderverb.com>",
        to, subject: "You have a new quote request",
        text: `A customer sent you a request: "${title}".\n\nLog in to read it: ${SITE_URL}/dashboard`,
      }),
    });
  } catch (e) {
    console.error("Lead email failed", e);
  }
}
