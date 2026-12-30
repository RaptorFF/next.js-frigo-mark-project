import "./_styles/globals.css";
import "./_styles/theme-pages.css";
import { Suspense } from "react";
import Header from "./_components/Header";
import SiteFooter from "./_components/SiteFooter";
import ScrollToTop from "./_components/ScrollToTop";
import ThemeInitializer from "./_components/ThemeInitializer";
import MobileBookingBar from "./_components/MobileBookingBar";
import { getAdminAccess } from "@/lib/supabase/admin";
import { getOnlineBookingSettings } from "@/lib/booking-settings";

export const metadata = {
  title: "Frigomark - Profesionalne usluge klimatizacije i grejanja",
  description:
    "Profesionalna ugradnja, popravka i održavanje klima uređaja, grejanja i kućnih aparata.",
};

export default async function RootLayout({ children }) {
  const adminAccess = getAdminAccess().then(({ authorized }) => authorized);
  const bookingEnabled = getOnlineBookingSettings().then(
    ({ enabled }) => enabled,
  );

  return (
    <html lang="sr-Latn" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="antialiased">
        <div id="top" />
        <ThemeInitializer />
        <ScrollToTop />
        <Header adminAccess={adminAccess} bookingEnabled={bookingEnabled} />
        <main className="relative z-10">{children}</main>
        <SiteFooter bookingEnabled={bookingEnabled} />
        <Suspense fallback={null}>
          <MobileBookingBar bookingEnabled={bookingEnabled} />
        </Suspense>
      </body>
    </html>
  );
}
