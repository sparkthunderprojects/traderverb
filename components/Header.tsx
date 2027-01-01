import { currentUser } from "@/lib/supabase";
import { HeaderBar } from "@/components/HeaderBar";

export async function Header() {
  const user = await currentUser();
  return <HeaderBar loggedIn={!!user} />;
}
