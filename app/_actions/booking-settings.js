"use server";

import { revalidatePath } from "next/cache";
import { getAdminAccess } from "@/lib/supabase/admin";

export async function setOnlineBookingEnabled(enabled) {
  if (typeof enabled !== "boolean") {
    return { success: false, error: "Neispravno podešavanje zakazivanja." };
  }

  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste promenili podešavanje.");
  }

  const { data, error } = await supabase
    .from("booking_settings")
    .update({ online_booking_enabled: enabled })
    .eq("id", true)
    .select("online_booking_enabled")
    .maybeSingle();

  if (error || typeof data?.online_booking_enabled !== "boolean") {
    console.error(
      "Greška pri izmeni podešavanja online zakazivanja:",
      error ?? "Podešavanje nije pronađeno.",
    );
    return {
      success: false,
      error: "Podešavanje nije sačuvano. Pokušajte ponovo.",
    };
  }

  revalidatePath("/", "layout");
  return { success: true, enabled: data.online_booking_enabled };
}
