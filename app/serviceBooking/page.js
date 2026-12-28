import ServiceBooking from "../_components/ServiceBooking";
import Link from "next/link";
import { getOnlineBookingSettings } from "@/lib/booking-settings";

export default async function ServiceBookingPage() {
  const { enabled } = await getOnlineBookingSettings();
  return (
    <div className="theme-booking min-h-screen bg-blue-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      {enabled ? (
        <ServiceBooking />
      ) : (
        <section className="max-w-xl px-6 pt-20 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Online zakazivanje trenutno nije dostupno
          </h1>
          <p className="mt-4 text-gray-700 dark:text-slate-300">
            Za dogovor oko termina kontaktirajte nas.
          </p>
          <Link
            href="/contact"
            className="mt-6 inline-flex rounded-lg bg-blue-600 px-6 py-3 font-bold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Kontaktirajte nas
          </Link>
        </section>
      )}
    </div>
  );
}
