import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Returns null until the Supabase environment variables are set, so the site still builds and renders. */
export async function db() {
  const store = await cookies();
  if (!url || !key) return null;
  return createServerClient(url, key, {
    db: { schema: "traderverb" },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach((c) => store.set(c.name, c.value, c.options)); } catch { /* read-only during render; middleware refreshes */ }
      },
    },
  });
}

export async function currentUser() {
  const sb = await db();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user;
}

export async function requireUser(next: string) {
  const sb = await db();
  const user = sb ? (await sb.auth.getUser()).data.user : null;
  if (!sb || !user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { sb, user };
}

export async function requireAdmin() {
  const { sb, user } = await requireUser("/admin");
  const { data } = await sb.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!data) redirect("/account");
  return { sb, user };
}
