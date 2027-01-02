import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { TRADERS_HOST, TRADERS_HOST_LIVE } from "@/lib/site";

const PRIMARY = "traderverb.co.uk";
// /search is different on every request, so it can never be cached and each hit reads the database (and counts an "appearance" for every trader shown).
// Crawlers and scripts that name themselves are turned away there; it is already excluded in robots.txt. Real visitors are unaffected.
const BOT_UA = /bot|crawl|spider|slurp|scrape|fetch|scan|python|curl|wget|httpclient|axios|okhttp|go-http|java\/|libwww|node-|headless|phantom|semrush|ahrefs|mj12|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot|amazonbot|dataforseo|barkrowler/i;
const ALIASES = ["www.traderverb.co.uk", "traderverb.com", "www.traderverb.com"];

export async function middleware(req: NextRequest) {
  const host = req.headers.get("host") ?? "";
  if (ALIASES.includes(host)) {
    return NextResponse.redirect(new URL(req.nextUrl.pathname + req.nextUrl.search, `https://${PRIMARY}`), 301);
  }
  const path = req.nextUrl.pathname;
  const search = req.nextUrl.search;
  // The main site sends the trader area to the traders address (only once that address is live).
  if (TRADERS_HOST_LIVE && (host === PRIMARY || host === `www.${PRIMARY}`) && (path === "/dashboard" || path.startsWith("/dashboard/"))) {
    return NextResponse.redirect(`https://${TRADERS_HOST}${path}${search}`, 307);
  }
  if ((path === "/search" || path.startsWith("/search/")) && (!(req.headers.get("user-agent") ?? "") || BOT_UA.test(req.headers.get("user-agent") ?? ""))) {
    return new NextResponse("Automated requests to search are not allowed.", { status: 429, headers: { "Retry-After": "86400", "Cache-Control": "public, max-age=3600" } });
  }
  const onTraders = host === TRADERS_HOST;
  if (onTraders) {
    // Only the trader area lives here. Everything else, such as public profiles and the customer pages, stays on the main site.
    const own = ["/dashboard", "/login", "/signup", "/forgot-password", "/reset-password", "/auth", "/account", "/messages", "/team"];
    const isFile = /\.[a-z0-9]+$/i.test(path.split("/").pop() ?? "");
    if (path === "/") return NextResponse.redirect(`https://${TRADERS_HOST}/dashboard`, 307);
    if (!isFile && !own.some((o) => path === o || path.startsWith(`${o}/`))) return NextResponse.redirect(`https://${PRIMARY}${path}${search}`, 307);
  }
  // Sign-in, sign-up and password pages on the traders address are full-page screens with no site header or footer.
  const bare = onTraders && ["/login", "/signup", "/forgot-password", "/reset-password"].includes(path);
  const reqHeaders = new Headers(req.headers);
  if (bare) reqHeaders.set("x-bare", "1");
  let res = (bare ? NextResponse.next({ request: { headers: reqHeaders } }) : NextResponse.next({ request: req }));
  if (onTraders) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !req.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return res;
  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach((c) => req.cookies.set(c.name, c.value));
        res = (bare ? NextResponse.next({ request: { headers: reqHeaders } }) : NextResponse.next({ request: req }));
        if (onTraders) res.headers.set("X-Robots-Tag", "noindex, nofollow");
        list.forEach((c) => res.cookies.set(c.name, c.value, c.options));
      },
    },
  });
  await sb.auth.getUser(); // refreshes an expiring session
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|ico|svg|txt|xml)$).*)"] };
