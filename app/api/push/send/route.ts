import { service } from "@/lib/billing";
import { sendPush, type PushSub } from "@/lib/webpush";

const env = (k: string) => process.env[k] || "";
const UUID = /^[0-9a-f-]{36}$/;

/** Called by the database when something happens that a tradesperson wants to know about. Needs the shared secret. */
export async function POST(req: Request) {
  const pub = env("VAPID_PUBLIC_KEY"), priv = env("VAPID_PRIVATE_KEY"), secret = env("PUSH_SECRET");
  if (!pub || !priv || !secret || !env("SUPABASE_SERVICE_ROLE_KEY")) return new Response("Phone alerts are not switched on", { status: 503 });
  const given = req.headers.get("x-push-secret") ?? "";
  if (given.length !== secret.length || [...given].reduce((d, c, i) => d | (c.charCodeAt(0) ^ secret.charCodeAt(i)), 0) !== 0) return new Response("Forbidden", { status: 403 });
  let m: { traders?: string[]; title?: string; body?: string; url?: string };
  try { m = await req.json(); } catch { return new Response("Bad request", { status: 400 }); }
  const ids = (m.traders ?? []).filter((x) => UUID.test(x)).slice(0, 50);
  if (!ids.length || !m.title || !(m.url ?? "/dashboard").startsWith("/")) return new Response("Bad request", { status: 400 });
  const rows = (await service("GET", `push_subscriptions?trader_id=in.(${ids.join(",")})&select=id,endpoint,p256dh,auth&limit=500`)) as (PushSub & { id: string })[];
  const message = { title: m.title.slice(0, 80), body: (m.body ?? "").slice(0, 140), url: m.url ?? "/dashboard" };
  const gone: string[] = [];
  await Promise.allSettled(rows.map(async (r) => {
    const status = await sendPush(r, message, pub, priv);
    if (status === 404 || status === 410) gone.push(r.id);
  }));
  for (const id of gone) await service("DELETE", `push_subscriptions?id=eq.${id}`).catch(() => null);
  return Response.json({ sent: rows.length - gone.length, removed: gone.length });
}
