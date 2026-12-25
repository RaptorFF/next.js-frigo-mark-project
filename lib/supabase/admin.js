import "server-only";

import { createSupabaseServerClient } from "./server";

export async function getAdminAccess() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (
    userError?.name === "AuthSessionMissingError" ||
    userError?.code === "refresh_token_not_found"
  ) {
    return { supabase, authorized: false };
  }

  if (userError) {
    console.error("Greška pri proveri Supabase prijave:", userError);
    throw new Error("Prijavu trenutno nije moguće proveriti.");
  }

  if (!user) {
    return { supabase, authorized: false };
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError) {
    console.error("Greška pri proveri admin ovlašćenja:", adminError);
    throw new Error("Admin ovlašćenja trenutno nije moguće proveriti.");
  }

  return { supabase, authorized: isAdmin === true };
}
