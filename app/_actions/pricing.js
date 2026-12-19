"use server";

import { getAdminAccess } from "@/lib/supabase/admin";

export async function savePriceCategory(data) {
  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste menjali cenovnik.");
  }

  if (
    !data ||
    !Number.isSafeInteger(data.categoryId) ||
    typeof data.title !== "string" ||
    typeof data.subtitle !== "string" ||
    !Array.isArray(data.items) ||
    data.items.length > 100 ||
    data.items.some(
      (item) =>
        !Number.isSafeInteger(item.id) ||
        typeof item.name !== "string" ||
        typeof item.note !== "string" ||
        typeof item.price !== "string",
    )
  ) {
    return {
      success: false,
      error: "Podaci cenovnika nisu ispravni.",
    };
  }

  const { data: saved, error } = await supabase.rpc("save_price_category", {
    p_category_id: data.categoryId,
    p_title: data.title,
    p_subtitle: data.subtitle,
    p_items: data.items,
  });

  if (error || saved !== true) {
    if (error) {
      console.error("Greška pri čuvanju cenovnika:", error);
    }
    return {
      success: false,
      error: "Cenovnik nije sačuvan. Proverite podatke i pokušajte ponovo.",
    };
  }

  return { success: true };
}
