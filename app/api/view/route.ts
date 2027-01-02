import { db } from "@/lib/supabase";

const UUID = /^[0-9a-f-]{36}$/i;
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|headless|lighthouse/i;

export async function POST(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  if (origin && new URL(origin).hostname.replace(/^www\./, "") !== new URL(req.url).hostname.replace(/^www\./, "")) return new Response(null, { status: 204 });
  if (BOT.test(req.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  if (!id || !UUID.test(id)) return new Response(null, { status: 204 });
  const sb = await db();
  if (sb) await sb.rpc("bump_view", { p_trader: id });
  return new Response(null, { status: 204 });
}
