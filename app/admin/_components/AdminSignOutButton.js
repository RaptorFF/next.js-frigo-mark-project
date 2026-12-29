"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FaSignOutAlt } from "react-icons/fa";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminSignOutButton() {
  const router = useRouter();
  const [error, setError] = useState("");

  const handleSignOut = async () => {
    setError("");
    const { error: signOutError } =
      await createSupabaseBrowserClient().auth.signOut();

    if (signOutError) {
      console.error("Greška pri odjavi admina:", signOutError);
      setError("Odjava nije uspela. Pokušajte ponovo.");
      return;
    }

    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <div className="text-right">
      <button
        type="button"
        onClick={handleSignOut}
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-start justify-center pt-1 text-sm font-semibold text-blue-600 hover:underline dark:text-sky-300 sm:items-center sm:pt-0"
      >
        <span className="inline-flex items-center gap-1.5">
          <FaSignOutAlt aria-hidden="true" />
          Odjava
        </span>
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
