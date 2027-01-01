import { headers } from "next/headers";
import { currentUser } from "@/lib/supabase";
import { HeaderBar } from "@/components/HeaderBar";
import { TRADERS_HOST } from "@/lib/site";

export async function Header() {
  const [user, h] = await Promise.all([currentUser(), headers()]);
  return <HeaderBar loggedIn={!!user} traders={(h.get("host") ?? "") === TRADERS_HOST} />;
}
