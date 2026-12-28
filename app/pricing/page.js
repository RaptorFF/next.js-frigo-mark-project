import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getOnlineBookingSettings } from "@/lib/booking-settings";

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const { enabled: bookingEnabled } = await getOnlineBookingSettings();
  const supabase = await createSupabaseServerClient();
  const { data: categories, error } = await supabase
    .from("service_price_categories")
    .select(
      "id, title, subtitle, sort_order, service_prices(id, name, note, price, sort_order)",
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("sort_order", {
      ascending: true,
      foreignTable: "service_prices",
    });

  if (error) {
    console.error("Greška pri učitavanju javnog cenovnika:", error);
    throw new Error("Cenovnik trenutno nije moguće prikazati.");
  }

  return (
    <main
      className="theme-pricing min-h-screen bg-blue-50"
      style={{ paddingTop: "var(--header-height)" }}
    >
      <section className="mx-auto max-w-5xl space-y-12 px-6 pb-16 pt-16 sm:px-8 lg:px-10">
        <div>
          <h1 className="mb-8 text-left text-4xl font-bold tracking-tight text-blue-900 md:text-5xl">
            Cenovnik usluga
          </h1>
          <p className="mb-10 text-lg leading-relaxed text-gray-700">
            Transparentne cene bez skrivenih troškova. Cene su okvirne,
            usklađene sa trenutnim tržištem i mogu varirati u zavisnosti od
            modela uređaja i uslova ugradnje. Cene su bez PDV-a.
          </p>
        </div>

        {categories.map((category) => (
          <div
            key={category.id}
            className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md"
          >
            <div className="bg-blue-600 px-8 py-5">
              <h2 className="text-xl font-bold text-white">{category.title}</h2>
              {category.subtitle && (
                <p className="mt-1 text-sm font-medium text-white">
                  ({category.subtitle})
                </p>
              )}
            </div>

            <table className="w-full table-fixed sm:table-auto">
              <tbody>
                {category.service_prices.map((item, index) => (
                  <tr
                    key={item.id}
                    className={`border-b border-gray-100 last:border-0 ${
                      index % 2 === 0 ? "bg-white" : "bg-blue-50/40"
                    }`}
                  >
                    <td className="wrap-break-word px-4 py-4 sm:px-8">
                      <span className="text-sm font-semibold text-gray-900 md:text-base">
                        {item.name}
                      </span>
                      {item.note && (
                        <span className="mt-0.5 block text-xs text-gray-500">
                          {item.note}
                        </span>
                      )}
                    </td>
                    <td className="wrap-break-word px-4 py-4 text-right sm:whitespace-nowrap sm:px-8">
                      <span className="text-sm font-bold text-blue-700 md:text-base">
                        {item.price}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-20 sm:px-8 lg:px-10">
        <div className="flex flex-col items-center justify-between gap-6 rounded-2xl border border-blue-100 bg-white p-10 shadow-md md:flex-row">
          <div>
            <h3 className="mb-2 text-2xl font-bold text-gray-900">
              Niste sigurni koja usluga vam je potrebna?
            </h3>
            <p className="leading-relaxed text-gray-600">
              Kontaktirajte nas za besplatnu procenu — dolazimo na lice mesta i
              dajemo tačnu ponudu.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-4 sm:flex-row">
            <Link
              href="/contact"
              className="rounded-lg bg-blue-600 px-8 py-3 text-center font-bold text-white shadow-md transition hover:bg-blue-700 hover:shadow-lg"
            >
              Kontaktirajte nas
            </Link>
            {bookingEnabled && (
              <Link
                href="/serviceBooking"
                className="rounded-lg border-2 border-blue-600 px-8 py-3 text-center font-bold text-blue-600 transition hover:bg-blue-50 dark:hover:bg-slate-800"
              >
                Zakažite termin
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
