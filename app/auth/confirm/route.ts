import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { TRADERS_HOST_LIVE, TRADERS_URL } from "@/lib/site";
import { safeNext } from "@/lib/util";

/** Target of the confirmation and password reset emails. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const code = p.get("code"), token_hash = p.get("token_hash"), type = p.get("type") as EmailOtpType | null;
  const sb = await db();
  let ok = false;
  if (sb && code) ok = !(await sb.auth.exchangeCodeForSession(code)).error;
  else if (sb && token_hash && type) ok = !(await sb.auth.verifyOtp({ token_hash, type })).error;
  const next = safeNext(p.get("next"));
  // Traders are confirmed on the main address, then sent to sign in where their dashboard lives.
  if (ok && TRADERS_HOST_LIVE && (next === "/dashboard" || next.startsWith("/dashboard/")) && req.nextUrl.host !== new URL(TRADERS_URL).host) {
    return NextResponse.redirect(`${TRADERS_URL}/login?next=${encodeURIComponent(next)}&confirmed=1`);
  }
  return NextResponse.redirect(new URL(ok ? next : "/login?error=link", req.url));
}
