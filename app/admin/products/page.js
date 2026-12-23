import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/supabase/admin";
import AdminProductCatalog from "./AdminProductCatalog";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) redirect("/admin/login");

  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id, category, brand, description, price, product_images(id, image_path, sort_order)",
    )
    .order("sort_order", { ascending: true })
    .order("sort_order", {
      ascending: true,
      foreignTable: "product_images",
    })
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    console.error("Greška pri učitavanju kataloga za admina:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    throw new Error("Katalog proizvoda trenutno nije moguće učitati.");
  }

  const productsWithImages = (products ?? []).map((product) => ({
    ...product,
    images: (product.product_images ?? []).map((image) => ({
      ...image,
      imageUrl: supabase.storage
        .from("climate-products")
        .getPublicUrl(image.image_path).data.publicUrl,
    })),
  }));

  return (
    <main className="theme-admin min-h-screen bg-gray-100 px-4 pb-16 pt-24 dark:bg-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Katalog proizvoda
            </h1>
            <p className="mt-2 text-gray-600 dark:text-slate-300">
              Dodajte proizvode koji će biti prikazani na početnoj stranici.
            </p>
          </div>
          <Link
            href="/admin"
            className="font-semibold text-blue-700 hover:underline dark:text-sky-300"
          >
            Nazad na rezervacije
          </Link>
        </div>
        <AdminProductCatalog products={productsWithImages} />
      </div>
    </main>
  );
}
