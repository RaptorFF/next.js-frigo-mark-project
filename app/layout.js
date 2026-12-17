import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import "./_styles/globals.css";
import "./_styles/theme-pages.css";
import Header from "./_components/Header";
import Footer from "./_components/Footer";
import ScrollToTop from "./_components/ScrollToTop";
import ThemeInitializer from "./_components/ThemeInitializer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Frigomark - Profesionalne usluge klimatizacije i grejanja",
  description:
    "Professional HVAC installation, repair, and maintenance services. 24/7 emergency support available.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <div id="top" />
        <ThemeInitializer />
        <ScrollToTop />
        <Header />
        <Suspense fallback={<main className="" />}>
          <main className="relative z-10">{children}</main>
        </Suspense>
        <Footer />
      </body>
    </html>
  );
}
