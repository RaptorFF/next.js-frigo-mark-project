"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
        className="cursor-pointer text-sm font-semibold text-blue-600 hover:underline"
      >
        Odjava
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
