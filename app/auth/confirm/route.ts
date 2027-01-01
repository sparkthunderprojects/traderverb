import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { safeNext } from "@/lib/util";

/** Target of the confirmation and password reset emails. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const code = p.get("code"), token_hash = p.get("token_hash"), type = p.get("type") as EmailOtpType | null;
  const sb = await db();
  let ok = false;
  if (sb && code) ok = !(await sb.auth.exchangeCodeForSession(code)).error;
  else if (sb && token_hash && type) ok = !(await sb.auth.verifyOtp({ token_hash, type })).error;
  return NextResponse.redirect(new URL(ok ? safeNext(p.get("next")) : "/login?error=link", req.url));
}
