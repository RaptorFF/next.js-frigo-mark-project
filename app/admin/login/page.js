import AdminLoginForm from "../_components/AdminLoginForm";
import { getAdminAccess } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export default async function AdminLoginPage() {
  const { authorized } = await getAdminAccess();
  if (authorized) redirect("/admin");

  return (
    <main className="theme-admin flex min-h-screen items-center justify-center bg-gray-100 px-4 py-24 dark:bg-slate-950">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin prijava</h1>
          <p className="mt-2 text-gray-600 dark:text-slate-300">
            Pristup je dozvoljen samo ovlašćenim članovima firme.
          </p>
        </div>
        <AdminLoginForm />
      </div>
    </main>
  );
}
