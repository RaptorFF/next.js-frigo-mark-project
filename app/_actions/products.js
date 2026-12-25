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

  const { data: lastProduct, error: orderError } = await supabase
    .from("products")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (orderError) {
    console.error("Greška pri određivanju redosleda novog proizvoda:", orderError);
    return {
      success: false,
      error: "Redosled proizvoda nije moguće odrediti. Pokušajte ponovo.",
    };
  }

  const nextSortOrder = lastProduct ? lastProduct.sort_order + 1 : 0;
  const { data: createdProduct, error } = await supabase
    .from("products")
    .insert({
      category: product.category,
      brand: product.brand.trim(),
      description: product.description.trim(),
      price: product.price.trim(),
      sort_order: nextSortOrder,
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
    product.price.length > 100 ||
    !Array.isArray(product.existingImagePaths) ||
    product.existingImagePaths.length > 10 ||
    product.existingImagePaths.some(
      (imagePath) =>
        typeof imagePath !== "string" || !imagePathPattern.test(imagePath),
    ) ||
    new Set(product.existingImagePaths).size !==
      product.existingImagePaths.length ||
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

  const { data: currentImages, error: currentImagesError } = await supabase
    .from("product_images")
    .select("image_path, sort_order")
    .eq("product_id", product.id)
    .order("sort_order", { ascending: true });

  if (currentImagesError) {
    console.error("Greška pri učitavanju galerije proizvoda:", currentImagesError);
    return {
      success: false,
      error: "Galerija proizvoda nije mogla da se učita. Pokušajte ponovo.",
    };
  }

  const currentImagePaths = new Set(
    (currentImages ?? []).map((image) => image.image_path),
  );
  const expectedImagePaths = new Set(product.existingImagePaths);
  if (
    expectedImagePaths.size !== currentImagePaths.size ||
    product.existingImagePaths.some(
      (imagePath) => !currentImagePaths.has(imagePath),
    )
  ) {
    return {
      success: false,
      error: "Galerija proizvoda je promenjena. Osvežite stranicu i pokušajte ponovo.",
    };
  }

  const removedImages = (currentImages ?? []).filter(
    (image) => !product.imagePaths.includes(image.image_path),
  );
  const existingImageRecords = (currentImages ?? [])
    .filter((image) => product.imagePaths.includes(image.image_path))
    .map((image) => ({
      product_id: product.id,
      image_path: image.image_path,
      sort_order: product.imagePaths.indexOf(image.image_path),
    }));
  const newImageRecords = product.imagePaths
    .filter((imagePath) => !currentImagePaths.has(imagePath))
    .map((imagePath) => ({
      product_id: product.id,
      image_path: imagePath,
      sort_order: product.imagePaths.indexOf(imagePath),
    }));

  if (newImageRecords.length > 0) {
    const { error: insertImagesError } = await supabase
      .from("product_images")
      .insert(newImageRecords);

    if (insertImagesError) {
      console.error("Greška pri dodavanju slika proizvoda:", insertImagesError);
      return {
        success: false,
        error: "Nove slike proizvoda nisu sačuvane. Pokušajte ponovo.",
      };
    }
  }

  let deletedImages = [];
  if (removedImages.length > 0) {
    const { data, error: deleteImagesError } = await supabase
      .from("product_images")
      .delete()
      .eq("product_id", product.id)
      .in(
        "image_path",
        removedImages.map((image) => image.image_path),
      )
      .select("image_path");

    deletedImages = data ?? [];
    if (deleteImagesError || deletedImages.length !== removedImages.length) {
      console.error("Greška pri uklanjanju slika iz galerije:", deleteImagesError);
      if (newImageRecords.length > 0) {
        const { error: rollbackError } = await supabase
          .from("product_images")
          .delete()
          .eq("product_id", product.id)
          .in(
            "image_path",
            newImageRecords.map((image) => image.image_path),
          );
        if (rollbackError) {
          console.error("Greška pri vraćanju galerije proizvoda:", rollbackError);
        }
      }
      if (deletedImages.length > 0) {
        const { error: restoreError } = await supabase
          .from("product_images")
          .insert(
            removedImages
              .filter((image) =>
                deletedImages.some(
                  (deletedImage) => deletedImage.image_path === image.image_path,
                ),
              )
              .map((image) => ({
                product_id: product.id,
                image_path: image.image_path,
                sort_order: image.sort_order,
              })),
          );
        if (restoreError) {
          console.error("Greška pri vraćanju uklonjenih slika:", restoreError);
        }
      }
      return {
        success: false,
        error: "Galerija nije izmenjena. Pokušajte ponovo.",
      };
    }
  }

  if (existingImageRecords.length > 0) {
    const { error: reorderError } = await supabase
      .from("product_images")
      .upsert(existingImageRecords, { onConflict: "image_path" });

    if (reorderError) {
      console.error("Greška pri promeni redosleda slika:", reorderError);
      if (newImageRecords.length > 0) {
        const { error: rollbackError } = await supabase
          .from("product_images")
          .delete()
          .eq("product_id", product.id)
          .in(
            "image_path",
            newImageRecords.map((image) => image.image_path),
          );
        if (rollbackError) {
          console.error("Greška pri vraćanju galerije proizvoda:", rollbackError);
        }
      }
      if (deletedImages.length > 0) {
        const { error: restoreError } = await supabase
          .from("product_images")
          .insert(
            removedImages
              .filter((image) =>
                deletedImages.some(
                  (deletedImage) => deletedImage.image_path === image.image_path,
                ),
              )
              .map((image) => ({
                product_id: product.id,
                image_path: image.image_path,
                sort_order: image.sort_order,
              })),
          );
        if (restoreError) {
          console.error("Greška pri vraćanju uklonjenih slika:", restoreError);
        }
      }
      return {
        success: false,
        error: "Redosled slika nije sačuvan. Pokušajte ponovo.",
      };
    }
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
    if (newImageRecords.length > 0) {
      const { error: rollbackError } = await supabase
        .from("product_images")
        .delete()
        .eq("product_id", product.id)
        .in(
          "image_path",
          newImageRecords.map((image) => image.image_path),
        );
      if (rollbackError) {
        console.error("Greška pri vraćanju galerije proizvoda:", rollbackError);
      }
    }
    if (deletedImages.length > 0) {
      const { error: restoreError } = await supabase
        .from("product_images")
        .insert(
          removedImages
            .filter((image) =>
              deletedImages.some(
                (deletedImage) => deletedImage.image_path === image.image_path,
              ),
            )
            .map((image) => ({
              product_id: product.id,
              image_path: image.image_path,
              sort_order: image.sort_order,
            })),
        );
      if (restoreError) {
        console.error("Greška pri vraćanju uklonjenih slika:", restoreError);
      }
    }
    if (existingImageRecords.length > 0) {
      const { error: reorderRestoreError } = await supabase
        .from("product_images")
        .upsert(
          (currentImages ?? []).map((image) => ({
            product_id: product.id,
            image_path: image.image_path,
            sort_order: image.sort_order,
          })),
          { onConflict: "image_path" },
        );
      if (reorderRestoreError) {
        console.error(
          "Greška pri vraćanju redosleda slika:",
          reorderRestoreError,
        );
      }
    }
    return {
      success: false,
      error: "Izmene proizvoda nisu sačuvane. Pokušajte ponovo.",
    };
  }

  let warning = "";
  if (deletedImages.length > 0) {
    const { error: storageError } = await supabase.storage
      .from("climate-products")
      .remove(removedImages.map((image) => image.image_path));
    if (storageError) {
      console.error("Greška pri brisanju uklonjenih slika:", storageError);
      warning = "Izmene su sačuvane, ali neke stare slike nisu obrisane iz skladišta.";
    }
  }

  revalidatePath("/");
  revalidatePath("/admin/products");
  return { success: true, warning };
}

export async function moveProduct(id, direction) {
  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste menjali redosled.");
  }

  if (!Number.isSafeInteger(id) || ![-1, 1].includes(direction)) {
    return {
      success: false,
      error: "Podaci za promenu redosleda nisu ispravni.",
    };
  }

  const { data: moved, error } = await supabase.rpc("move_product", {
    p_product_id: id,
    p_direction: direction,
  });

  if (error || moved !== true) {
    if (error) {
      console.error("Greška pri promeni redosleda proizvoda:", error);
    }
    return {
      success: false,
      error: "Redosled proizvoda nije sačuvan. Pokušajte ponovo.",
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
