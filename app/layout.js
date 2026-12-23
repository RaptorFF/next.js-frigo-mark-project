import { Suspense } from "react";
import "./_styles/globals.css";
import "./_styles/theme-pages.css";
import Header from "./_components/Header";
import Footer from "./_components/Footer";
import ScrollToTop from "./_components/ScrollToTop";
import ThemeInitializer from "./_components/ThemeInitializer";
import { getAdminAccess } from "@/lib/supabase/admin";

export const metadata = {
  title: "Frigomark - Profesionalne usluge klimatizacije i grejanja",
  description:
    "Profesionalna ugradnja, popravka i održavanje klima uređaja, grejanja i kućnih aparata.",
};

export default async function RootLayout({ children }) {
  const { authorized } = await getAdminAccess();

  return (
    <html lang="sr-Latn" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="antialiased">
        <div id="top" />
        <ThemeInitializer />
        <ScrollToTop />
        <Header isAdmin={authorized} />
        <Suspense fallback={<main className="" />}>
          <main className="relative z-10">{children}</main>
        </Suspense>
        <Footer />
      </body>
    </html>
  );
}
