"use server";

import { revalidatePath } from "next/cache";
import { getAdminAccess } from "@/lib/supabase/admin";
import { PRODUCT_CATEGORIES } from "@/app/_data/productCategories";

const imagePathPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

export async function createProduct(product) {
  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste menjali ponudu.");
  }

  if (
    !product ||
    typeof product.category !== "string" ||
    !PRODUCT_CATEGORIES.includes(product.category) ||
    typeof product.brand !== "string" ||
    product.brand.trim().length < 2 ||
    product.brand.length > 100 ||
    typeof product.description !== "string" ||
    product.description.trim().length < 2 ||
    product.description.length > 1000 ||
    typeof product.price !== "string" ||
    product.price.trim().length < 1 ||
    product.price.length > 100 ||
    !Array.isArray(product.imagePaths) ||
    product.imagePaths.length < 1 ||
    product.imagePaths.length > 10 ||
    product.imagePaths.some(
      (imagePath) =>
        typeof imagePath !== "string" || !imagePathPattern.test(imagePath),
    ) ||
    new Set(product.imagePaths).size !== product.imagePaths.length
  ) {
    return {
      success: false,
      error: "Podaci proizvoda nisu ispravni.",
    };
  }

  const { data: createdProduct, error } = await supabase
    .from("products")
    .insert({
      category: product.category,
      brand: product.brand.trim(),
      description: product.description.trim(),
      price: product.price.trim(),
    })
    .select("id")
    .single();

  if (error) {
    console.error("Greška pri dodavanju proizvoda:", error);
    return {
      success: false,
      error: "Proizvod nije sačuvan. Proverite podatke i pokušajte ponovo.",
    };
  }

  const imageRecords = product.imagePaths.map((imagePath, index) => ({
    product_id: createdProduct.id,
    image_path: imagePath,
    sort_order: index,
  }));
  const { error: imagesError } = await supabase
    .from("product_images")
    .insert(imageRecords);

  if (imagesError) {
    console.error("Greška pri čuvanju slika proizvoda:", imagesError);
    const { error: rollbackError } = await supabase
      .from("products")
      .delete()
      .eq("id", createdProduct.id);
    if (rollbackError) {
      console.error("Greška pri uklanjanju nepotpunog proizvoda:", rollbackError);
    }
    return {
      success: false,
      error: "Slike proizvoda nisu sačuvane. Pokušajte ponovo.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/products");
  return { success: true };
}

export async function updateProduct(product) {
  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste menjali katalog.");
  }

  if (
    !product ||
    !Number.isSafeInteger(product.id) ||
    typeof product.category !== "string" ||
    !PRODUCT_CATEGORIES.includes(product.category) ||
    typeof product.brand !== "string" ||
    product.brand.trim().length < 2 ||
    product.brand.length > 100 ||
    typeof product.description !== "string" ||
    product.description.trim().length < 2 ||
    product.description.length > 1000 ||
    typeof product.price !== "string" ||
    product.price.trim().length < 1 ||
    product.price.length > 100
  ) {
    return {
      success: false,
      error: "Podaci proizvoda nisu ispravni.",
    };
  }

  const { error } = await supabase
    .from("products")
    .update({
      category: product.category,
      brand: product.brand.trim(),
      description: product.description.trim(),
      price: product.price.trim(),
    })
    .eq("id", product.id)
    .select("id")
    .single();

  if (error) {
    console.error("Greška pri izmeni proizvoda:", error);
    return {
      success: false,
      error: "Izmene proizvoda nisu sačuvane. Pokušajte ponovo.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/products");
  return { success: true };
}

export async function deleteProduct(id, imagePaths) {
  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste menjali ponudu.");
  }

  if (
    !Number.isSafeInteger(id) ||
    !Array.isArray(imagePaths) ||
    imagePaths.length < 1 ||
    imagePaths.length > 10 ||
    imagePaths.some(
      (imagePath) =>
        typeof imagePath !== "string" || !imagePathPattern.test(imagePath),
    )
  ) {
    return {
      success: false,
      error: "Podaci proizvoda nisu ispravni.",
    };
  }

  const { data: deletedProducts, error } = await supabase
    .from("products")
    .delete()
    .eq("id", id)
    .select("id");

  if (error || deletedProducts.length === 0) {
    console.error("Greška pri brisanju proizvoda:", error);
    return {
      success: false,
      error: "Proizvod nije obrisan. Pokušajte ponovo.",
    };
  }

  const { error: imageError } = await supabase.storage
    .from("climate-products")
    .remove(imagePaths);

  if (imageError) {
    console.error("Greška pri brisanju slika proizvoda:", imageError);
  }

  revalidatePath("/");
  revalidatePath("/admin/products");
  return {
    success: true,
    warning: imageError
      ? "Proizvod je obrisan, ali sliku nije bilo moguće ukloniti."
      : "",
  };
}
