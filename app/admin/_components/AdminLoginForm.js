"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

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

      router.replace("/admin");
      router.refresh();
    } catch (loginError) {
      console.error("Greška pri prijavi admina:", loginError);
      setError("Prijava trenutno nije moguća. Pokušajte ponovo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-md space-y-5 rounded-xl border border-gray-200 bg-white p-8 shadow-lg"
    >
      <div>
        <label
          htmlFor="admin-email"
          className="mb-2 block font-semibold text-gray-700"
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
          className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-600 focus:outline-none"
        />
      </div>
      <div>
        <label
          htmlFor="admin-password"
          className="mb-2 block font-semibold text-gray-700"
        >
          Lozinka
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-600 focus:outline-none"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-blue-600 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Prijavljivanje..." : "Prijavite se"}
      </button>
    </form>
  );
}
