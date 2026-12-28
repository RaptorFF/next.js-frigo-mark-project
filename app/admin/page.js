import { getReservations } from "@/app/_actions/reservations";
import { getAdminAccess } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import AdminCalendar from "./AdminCalendar";
import AdminSignOutButton from "./_components/AdminSignOutButton";
import OnlineBookingToggle from "./_components/OnlineBookingToggle";
import { getOnlineBookingSettings } from "@/lib/booking-settings";

export const dynamic = "force-dynamic"; // uvek svježi podaci

export default async function AdminPage() {
  const { authorized } = await getAdminAccess();
  if (!authorized) redirect("/admin/login");

  const [reservations, bookingSettings] = await Promise.all([
    getReservations(),
    getOnlineBookingSettings(),
  ]);

  return (
    <main className="theme-admin min-h-screen bg-gray-100 dark:bg-slate-950 pt-24 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Pregled Rezervacija
            </h1>
            <p className="text-gray-500 dark:text-slate-300 mt-1">
              Zakazane intervencije — FrigoMark
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href="/admin/pricing"
              className="text-sm text-blue-600 dark:text-sky-300 hover:underline"
            >
              Uredi cenovnik
            </a>
            <a
              href="/admin/products"
              className="text-sm text-blue-600 dark:text-sky-300 hover:underline"
            >
              Uredi katalog proizvoda
            </a>
            <AdminSignOutButton />
          </div>
        </div>

        <OnlineBookingToggle settings={bookingSettings} />
        <AdminCalendar reservations={reservations} />
      </div>
    </main>
  );
}
