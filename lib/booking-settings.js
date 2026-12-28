import "server-only";

import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const getOnlineBookingSettings = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("booking_settings")
    .select("online_booking_enabled")
    .eq("id", true)
    .maybeSingle();

  if (error || typeof data?.online_booking_enabled !== "boolean") {
    console.error(
      "Greška pri učitavanju podešavanja online zakazivanja:",
      error ?? "Podešavanje nije pronađeno.",
    );
    return { available: false, enabled: false };
  }

  return { available: true, enabled: data.online_booking_enabled };
});
