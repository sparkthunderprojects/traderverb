// Wraps the OpenNext worker with an edge cache for signed-out visitors and crawlers on public pages.
// Signed-in requests (any "sb-" cookie), non-GET requests and every other path go straight through.
import openNext from "./.open-next/worker.js";
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

const HOST = "traderverb.co.uk";
const PUBLIC_EXACT = new Set(["/", "/trades", "/costs", "/plans", "/about", "/how-it-works", "/connect", "/connect/homeverb", "/connect/features", "/for-traders", "/join", "/contact", "/privacy", "/terms", "/sitemap.xml", "/robots.txt"]);
const PUBLIC_PREFIX = ["/trades/", "/traders/"];
const SHORT = 300;   // trader profiles and trade pages: five minutes
const LONG = 3600;   // pages that rarely change, and the sitemap

function ttl(path: string): number {
  if (path.startsWith("/traders/") || path.startsWith("/trades/") || path === "/trades" || path === "/sitemap.xml") return SHORT;
  return PUBLIC_EXACT.has(path) ? LONG : 0;
}

export default {
  async fetch(request: Request, env: unknown, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(request.url);
    const cacheable = request.method === "GET" && url.hostname === HOST && !request.headers.has("authorization")
      && !/(^|;\s*)sb-/.test(request.headers.get("cookie") ?? "")
      && (PUBLIC_EXACT.has(url.pathname) || PUBLIC_PREFIX.some((p) => url.pathname.startsWith(p)));
    const seconds = cacheable ? ttl(url.pathname) : 0;
    if (!seconds) return openNext.fetch(request, env, ctx);

    const cache = (caches as unknown as { default: Cache }).default;
    const key = new Request(`${url.origin}${url.pathname}${url.search}`, { method: "GET" });
    const hit = await cache.match(key);
    if (hit) {
      const r = new Response(hit.body, hit);
      r.headers.set("X-Edge-Cache", "HIT");
      return r;
    }
    const res: Response = await openNext.fetch(request, env, ctx);
    if (res.status !== 200 || res.headers.has("set-cookie")) return res;
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", `public, max-age=0, s-maxage=${seconds}`);
    out.headers.set("X-Edge-Cache", "MISS");
    ctx.waitUntil(cache.put(key, out.clone()));
    return out;
  },
};
