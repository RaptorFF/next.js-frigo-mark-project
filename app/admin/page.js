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
    <main className="theme-admin min-h-screen bg-gray-100 dark:bg-slate-950 pt-20 pb-16 px-4 sm:pt-24 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 sm:gap-y-4">
          <div className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:col-start-1 sm:row-start-1">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Administracija
            </h1>
            <p className="text-gray-500 dark:text-slate-300 mt-1">
              Upravljanje cenovnikom, katalogom proizvoda i rezervacijama
            </p>
          </div>
          <div className="col-span-2 row-start-1 self-start sm:col-span-1 sm:col-start-2">
            <AdminSignOutButton />
          </div>
          <div className="col-span-2 row-start-3 mt-4 flex flex-wrap items-center gap-3 sm:row-start-2 sm:mt-0">
            <a
              href="/admin/pricing"
              className="rounded-md border border-blue-700/60 px-3 py-2 text-sm font-medium text-blue-800 transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-sky-300/40 dark:text-sky-300 dark:hover:bg-sky-300/10 dark:focus-visible:outline-sky-300"
            >
              Uredi cenovnik
            </a>
            <a
              href="/admin/products"
              className="rounded-md border border-blue-700/60 px-3 py-2 text-sm font-medium text-blue-800 transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-sky-300/40 dark:text-sky-300 dark:hover:bg-sky-300/10 dark:focus-visible:outline-sky-300"
            >
              Uredi katalog proizvoda
            </a>
          </div>
        </div>

        <OnlineBookingToggle settings={bookingSettings} />
        <AdminCalendar reservations={reservations} />
      </div>
    </main>
  );
}
