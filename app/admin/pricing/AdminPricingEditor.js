"use client";

import { useState } from "react";
import { savePriceCategory } from "@/app/_actions/pricing";

function PricingCategoryEditor({ category }) {
  const [title, setTitle] = useState(category.title);
  const [subtitle, setSubtitle] = useState(category.subtitle);
  const [items, setItems] = useState(category.service_prices);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const updateItem = (id, field, value) => {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const result = await savePriceCategory({
        categoryId: category.id,
        title,
        subtitle,
        items: items.map(({ id, name, note, price }) => ({
          id,
          name,
          note,
          price,
        })),
      });

      if (result.success) {
        setMessage("Izmene su sačuvane.");
      } else {
        setError(result.error);
      }
    } catch (saveError) {
      console.error("Greška pri čuvanju kategorije cenovnika:", saveError);
      setError("Izmene nisu sačuvane. Pokušajte ponovo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="space-y-4 border-b border-l-4 border-l-blue-500 border-b-slate-200 bg-slate-50 p-4 dark:border-b-slate-700 dark:border-l-sky-400 dark:bg-slate-800 sm:p-6">
        <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200">
          Naziv kategorije
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={150}
            required
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200">
          Opis kategorije
          <textarea
            value={subtitle}
            onChange={(event) => setSubtitle(event.target.value)}
            maxLength={1000}
            rows={2}
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      <div className="divide-y divide-gray-200 dark:divide-slate-700">
        {items.map((item) => (
          <div
            key={item.id}
            className="grid gap-4 p-4 sm:p-6 md:grid-cols-[1.2fr_1.2fr_0.8fr]"
          >
            <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
              Usluga
              <input
                value={item.name}
                onChange={(event) =>
                  updateItem(item.id, "name", event.target.value)
                }
                maxLength={200}
                required
                className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>
            <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
              Napomena
              <input
                value={item.note}
                onChange={(event) =>
                  updateItem(item.id, "note", event.target.value)
                }
                maxLength={500}
                className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>
            <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
              Cena
              <input
                value={item.price}
                onChange={(event) =>
                  updateItem(item.id, "price", event.target.value)
                }
                maxLength={100}
                required
                className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 p-4 dark:border-slate-700 sm:p-6">
        <div aria-live="polite">
          {message && (
            <p role="status" className="text-sm font-medium text-green-700 dark:text-green-400">
              {message}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
              {error}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-5 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Čuvanje..." : "Sačuvaj kategoriju"}
        </button>
      </div>
    </form>
  );
}

export default function AdminPricingEditor({ categories }) {
  return (
    <div className="space-y-8">
      {categories.map((category) => (
        <PricingCategoryEditor key={category.id} category={category} />
      ))}
    </div>
  );
}
