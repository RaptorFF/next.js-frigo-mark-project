import ProductOfferCard from "./ProductOfferCard";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ProductOffer() {
  const supabase = await createSupabaseServerClient();
  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id, category, brand, description, price, product_images(id, image_path, sort_order)",
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("sort_order", {
      ascending: true,
      foreignTable: "product_images",
    })
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    console.error("Greška pri učitavanju ponude proizvoda:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    throw new Error("Ponudu proizvoda trenutno nije moguće učitati.");
  }

  return (
    <section
      id="ponuda"
      className="section-container scroll-mt-24"
      aria-labelledby="product-offer-title"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        <div className="text-center mb-14">
          <h2
            id="product-offer-title"
            className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight"
          >
            Proizvodi u ponudi
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-300 mx-auto leading-relaxed py-2">
            Pogledajte aktuelne modele i pronađite uređaj koji odgovara vašem
            prostoru i budžetu.
          </p>
        </div>

        <div className="grid items-start gap-8 md:grid-cols-2 lg:grid-cols-3">
          {(products ?? []).map((product, index) => {
            const images = (product.product_images ?? []).map(
              (image) => ({
                ...image,
                url: supabase.storage
                  .from("climate-products")
                  .getPublicUrl(image.image_path).data.publicUrl,
              }),
            );

            return (
              <ProductOfferCard
                key={product.id}
                product={product}
                images={images}
                isLcpProduct={index === 0}
              />
            );
          })}
        </div>

        {products?.length === 0 && (
          <p className="text-center text-slate-600 dark:text-slate-300">
            Trenutno nema proizvoda u ponudi.
          </p>
        )}
      </div>
    </section>
  );
}
