"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setOnlineBookingEnabled } from "@/app/_actions/booking-settings";

export default function OnlineBookingToggle({ settings }) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(settings.enabled);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(
    settings.available ? "" : "Podešavanje online zakazivanja nije dostupno.",
  );

  const handleToggle = async () => {
    setSaving(true);
    setError("");

    try {
      const result = await setOnlineBookingEnabled(!enabled);
      if (!result.success) {
        setError(result.error);
        return;
      }

      setEnabled(result.enabled);
      router.refresh();
    } catch (saveError) {
      console.error("Greška pri izmeni online zakazivanja:", saveError);
      setError("Podešavanje nije sačuvano. Pokušajte ponovo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-100 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div>
        <h2 id="online-booking-label" className="font-bold text-gray-900 dark:text-white">
          Online zakazivanje
        </h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">
          {settings.available
            ? enabled
              ? "Korisnici mogu da zakažu termin putem sajta."
              : "Javno zakazivanje je isključeno. Telefonske rezervacije su dostupne."
            : "Proverite podešavanje baze pre promene statusa."}
        </p>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-labelledby="online-booking-label"
        aria-checked={enabled}
        disabled={saving || !settings.available}
        onClick={handleToggle}
        className="inline-flex min-h-11 items-center gap-3 rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:text-sky-200 dark:hover:bg-slate-800"
      >
        <span aria-hidden="true" className={`relative h-6 w-11 rounded-full transition-colors ${enabled ? "bg-blue-600 dark:bg-sky-400" : "bg-slate-400"}`}>
          <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${enabled ? "translate-x-5" : "translate-x-0"}`} />
        </span>
        {saving ? "Čuvanje..." : enabled ? "Uključeno" : "Isključeno"}
      </button>
    </section>
  );
}
