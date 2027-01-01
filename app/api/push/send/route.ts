import { sendPush, type PushSub } from "@/lib/webpush";

const env = (k: string) => process.env[k] || "";

/** Called by the database when something happens that a tradesperson wants to know about. Needs the shared secret. */
export async function POST(req: Request) {
  const pub = env("VAPID_PUBLIC_KEY"), priv = env("VAPID_PRIVATE_KEY"), secret = env("PUSH_SECRET");
  if (!pub || !priv || !secret) return new Response("Phone alerts are not switched on", { status: 503 });
  const given = req.headers.get("x-push-secret") ?? "";
  if (given.length !== secret.length || [...given].reduce((d, c, i) => d | (c.charCodeAt(0) ^ secret.charCodeAt(i)), 0) !== 0) return new Response("Forbidden", { status: 403 });
  let m: { subs?: PushSub[]; title?: string; body?: string; url?: string };
  try { m = await req.json(); } catch { return new Response("Bad request", { status: 400 }); }
  const subs = (m.subs ?? []).filter((s) => typeof s?.endpoint === "string" && s.endpoint.startsWith("https://") && s.p256dh && s.auth).slice(0, 500);
  if (!subs.length || !m.title || !(m.url ?? "/dashboard").startsWith("/")) return new Response("Bad request", { status: 400 });
  const message = { title: m.title.slice(0, 80), body: (m.body ?? "").slice(0, 140), url: m.url ?? "/dashboard" };
  const gone: string[] = [];
  await Promise.allSettled(subs.map(async (s) => {
    const status = await sendPush(s, message, pub, priv);
    if (status === 404 || status === 410) gone.push(s.endpoint);
  }));
  if (gone.length) {
    // Forget devices that have unsubscribed. The database checks the shared secret itself.
    await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/push_prune`, {
      method: "POST",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, "Content-Type": "application/json", "Content-Profile": "traderverb" },
      body: JSON.stringify({ p_secret: secret, p_endpoints: gone }),
    }).catch(() => null);
  }
  return Response.json({ sent: subs.length - gone.length, removed: gone.length });
}
