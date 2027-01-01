import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PRIMARY = "traderverb.co.uk";
const ALIASES = ["www.traderverb.co.uk", "traderverb.com", "www.traderverb.com"];

export async function middleware(req: NextRequest) {
  const host = req.headers.get("host") ?? "";
  if (ALIASES.includes(host)) {
    return NextResponse.redirect(new URL(req.nextUrl.pathname + req.nextUrl.search, `https://${PRIMARY}`), 301);
  }
  let res = NextResponse.next({ request: req });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !req.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return res;
  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach((c) => req.cookies.set(c.name, c.value));
        res = NextResponse.next({ request: req });
        list.forEach((c) => res.cookies.set(c.name, c.value, c.options));
      },
    },
  });
  await sb.auth.getUser(); // refreshes an expiring session
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|ico|svg|txt|xml)$).*)"] };
