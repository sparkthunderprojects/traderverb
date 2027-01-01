/** Stripe and Supabase service-role calls for plan billing. Uses plain fetch, so it runs on Workers without the Stripe SDK. */
const env = (k: string) => process.env[k] || "";

export const billingOn = () =>
  ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_PLUS", "STRIPE_PRICE_PRO", "SUPABASE_SERVICE_ROLE_KEY"].every((k) => env(k));

export const PLAN_PRICE: Record<string, string> = { plus: "STRIPE_PRICE_PLUS", pro: "STRIPE_PRICE_PRO" };
export const planForPrice = (price: string | undefined) => (price && price === env("STRIPE_PRICE_PRO") ? "pro" : price && price === env("STRIPE_PRICE_PLUS") ? "plus" : null);

export async function stripe(path: string, params: Record<string, string>) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  const json = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok) throw new Error(json.error?.message || "Stripe refused the request");
  return json;
}

/** Checks the Stripe-Signature header against the raw body: HMAC-SHA256, five-minute tolerance. */
export async function verifyStripe(raw: string, header: string | null) {
  const secret = env("STRIPE_WEBHOOK_SECRET");
  if (!secret || !header) return false;
  const parts = header.split(",").map((p) => p.split("="));
  const t = parts.find((p) => p[0] === "t")?.[1];
  const sigs = parts.filter((p) => p[0] === "v1").map((p) => p[1]);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  const hex = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  return sigs.some((s) => s.length === hex.length && [...s].reduce((d, c, i) => d | (c.charCodeAt(0) ^ hex.charCodeAt(i)), 0) === 0);
}

/** A call to the traderverb schema with the service role. Only the webhook uses this. */
export async function service(method: "GET" | "PATCH" | "POST" | "DELETE", path: string, body?: unknown, prefer?: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: env("SUPABASE_SERVICE_ROLE_KEY"), Authorization: `Bearer ${env("SUPABASE_SERVICE_ROLE_KEY")}`,
      "Content-Type": "application/json", "Accept-Profile": "traderverb", "Content-Profile": "traderverb", ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`database ${res.status}`);
  return res.status === 204 ? null : res.json();
}
