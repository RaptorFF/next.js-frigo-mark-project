import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/supabase/admin";
import AdminPricingEditor from "./AdminPricingEditor";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) redirect("/admin/login");

  const { data: categories, error } = await supabase
    .from("service_price_categories")
    .select(
      "id, title, subtitle, sort_order, service_prices(id, name, note, price, sort_order)",
    )
    .order("sort_order", { ascending: true })
    .order("sort_order", {
      ascending: true,
      foreignTable: "service_prices",
    });

  if (error) {
    console.error("Greška pri učitavanju cenovnika za admina:", error);
    throw new Error("Cenovnik trenutno nije moguće učitati.");
  }

  return (
    <main className="theme-admin min-h-screen bg-gray-100 px-4 pb-16 pt-24 dark:bg-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Uređivanje cenovnika
            </h1>
            <p className="mt-2 text-gray-600 dark:text-slate-300">
              Promene se odmah prikazuju na javnoj stranici cenovnika.
            </p>
          </div>
          <Link
            href="/admin"
            className="font-semibold text-blue-700 hover:underline dark:text-sky-300"
          >
            Nazad na rezervacije
          </Link>
        </div>
        <AdminPricingEditor categories={categories ?? []} />
      </div>
    </main>
  );
}
