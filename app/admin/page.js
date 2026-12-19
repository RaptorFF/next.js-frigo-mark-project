import { getReservations } from "@/app/_actions/reservations";
import { getAdminAccess } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import AdminCalendar from "./AdminCalendar";
import AdminSignOutButton from "./_components/AdminSignOutButton";

export const dynamic = "force-dynamic"; // uvek svježi podaci

export default async function AdminPage() {
  const { authorized } = await getAdminAccess();
  if (!authorized) redirect("/admin/login");

  const reservations = await getReservations();

  return (
    <main className="theme-admin min-h-screen bg-gray-100 dark:bg-slate-950 pt-24 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Pregled Rezervacija
            </h1>
            <p className="text-gray-500 dark:text-slate-300 mt-1">
              Zakazane intervencije — FrigoMark
            </p>
          </div>
          <div className="flex items-center gap-5">
            <a
              href="/admin/pricing"
              className="text-sm text-blue-600 dark:text-sky-300 hover:underline"
            >
              Uredi cenovnik
            </a>
            <a
              href="/serviceBooking"
              className="text-sm text-blue-600 dark:text-sky-300 hover:underline"
            >
              + Nova rezervacija
            </a>
            <AdminSignOutButton />
          </div>
        </div>

        <AdminCalendar reservations={reservations} />
      </div>
    </main>
  );
}
