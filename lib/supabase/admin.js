import "server-only";

import { createSupabaseServerClient } from "./server";

export async function getAdminAccess() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    console.error("Greška pri proveri Supabase sesije:", sessionError);
    throw new Error("Prijavu trenutno nije moguće proveriti.");
  }

  if (!session) {
    return { supabase, authorized: false };
  }

  // The database RPC remains the authority for admin authorization.
  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError) {
    console.error("Greška pri proveri admin ovlašćenja:", adminError);
    throw new Error("Admin ovlašćenja trenutno nije moguće proveriti.");
  }

  return { supabase, authorized: isAdmin === true };
}
