"use client";

import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    let navigatingAway = false;

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError("Prijava nije uspela. Proverite email i lozinku.");
        return;
      }

      const { data: isAdmin, error: adminError } =
        await supabase.rpc("is_admin");

      if (adminError || !isAdmin) {
        await supabase.auth.signOut();
        if (adminError) {
          console.error("Greška pri proveri admin naloga:", adminError);
        }
        setError(
          adminError
            ? "Admin ovlašćenja trenutno nije moguće proveriti."
            : "Ovaj nalog nema admin pristup.",
        );
        return;
      }

      navigatingAway = true;
      window.location.replace("/admin");
    } catch (loginError) {
      console.error("Greška pri prijavi admina:", loginError);
      setError("Prijava trenutno nije moguća. Pokušajte ponovo.");
    } finally {
      if (!navigatingAway) {
        setLoading(false);
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-md space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-lg dark:border-slate-700 dark:bg-slate-900 sm:p-8"
    >
      <div>
        <label
          htmlFor="admin-email"
          className="mb-2 block font-semibold text-gray-700 dark:text-slate-200"
        >
          Email
        </label>
        <input
          id="admin-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:border-blue-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        />
      </div>
      <div>
        <label
          htmlFor="admin-password"
          className="mb-2 block font-semibold text-gray-700 dark:text-slate-200"
        >
          Lozinka
        </label>
        <div className="relative">
          <input
            id="admin-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            className="w-full rounded-lg border border-gray-300 bg-white py-3 pl-4 pr-12 text-gray-900 focus:border-blue-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Sakrij lozinku" : "Prikaži lozinku"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-gray-500 transition hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-slate-400 dark:hover:text-slate-100"
          >
            {showPassword ? (
              <FaEyeSlash aria-hidden="true" className="h-5 w-5" />
            ) : (
              <FaEye aria-hidden="true" className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-bold text-white transition hover:bg-blue-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading && (
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
          />
        )}
        {loading ? "Prijavljivanje..." : "Prijavite se"}
      </button>
    </form>
  );
}
