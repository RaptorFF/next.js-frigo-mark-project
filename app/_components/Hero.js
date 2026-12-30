"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Suspense, use, useRef } from "react";
import { HomeBookingBar } from "./MobileBookingBar";

// Dynamically import HeroBackdrop with SSR disabled to prevent hydration issues
const HeroBackdrop = dynamic(() => import("./HeroBackdrop"), {
  ssr: false,
});

function BookingHeroLink({ bookingEnabled }) {
  if (!use(bookingEnabled)) return null;

  return (
    <Link
      href="/serviceBooking"
      className="hero-link inline-flex items-center justify-center border-2 border-sky-300 bg-slate-950/75 text-sky-100 px-8 py-3 sm:px-10 sm:py-4 rounded-lg font-bold hover:bg-sky-200 hover:text-slate-950 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
    >
      Zakažite termin
    </Link>
  );
}

function BookingHomeBar({ bookingEnabled, heroRef }) {
  return use(bookingEnabled) ? <HomeBookingBar heroRef={heroRef} /> : null;
}

export default function Hero({ bookingEnabled }) {
  const heroRef = useRef(null);
  const frigoClass =
    "bg-linear-to-b from-blue-500 via-blue-700 to-blue-900 md:from-blue-300 md:via-blue-500 md:to-blue-700 bg-clip-text text-transparent";
  const markClass =
    "bg-linear-to-b from-slate-100 via-slate-300 to-slate-500 bg-clip-text text-transparent";

  return (
    <>
      <section ref={heroRef} className="hero relative isolate z-10 w-full min-h-svh md:min-h-screen overflow-hidden bg-transparent">
        <div
          aria-hidden="true"
          className="hero-image pointer-events-none absolute inset-0 bg-[url('/images/Livingroom1_mobile_day.webp')] bg-cover bg-center landscape:bg-top dark:bg-[url('/images/Livingroom1_mobile_night.webp')] md:hidden"
        />
        <HeroBackdrop />
        <div className="hero-content relative z-10 flex min-h-svh md:min-h-screen flex-col items-start justify-center pt-40 pb-8 md:py-0 text-left w-full max-w-3xl pl-4 md:pl-12 pr-4 md:translate-y-24">
          <h1 className="hero-title text-[clamp(2rem,5vw,3.75rem)] font-bold text-white leading-tight tracking-tight mb-6 fade-in-up [animation-delay:100ms] [animation-fill-mode:both]">
            Budi cool sa{" "}
            <span className="hero-brand block text-[0.9em]">
              <span className={frigoClass}>FRIGO</span>
              <span className={markClass}>MARK</span>
            </span>{" "}
            <span className="hero-service">HVAC uslugama</span>
          </h1>
          <p className="hero-description text-lg text-blue-100 leading-relaxed mb-8 max-w-2xl fade-in-up [animation-delay:350ms] [animation-fill-mode:both]">
            Profesionalne HVAC usluge za grejanje, hlađenje i kvalitet vazduha.
          </p>
          <div className="flex flex-col sm:flex-row gap-5 fade-in-up [animation-delay:550ms] [animation-fill-mode:both]">
            <Link
              href="/about"
              className="hero-link inline-flex items-center justify-center border-2 border-white text-white px-8 py-3 sm:px-10 sm:py-4 rounded-lg font-bold hover:bg-white hover:text-blue-600 transition"
            >
              Saznaj više
            </Link>
            <Suspense fallback={null}>
              <BookingHeroLink bookingEnabled={bookingEnabled} />
            </Suspense>
          </div>
        </div>
      </section>
      <Suspense fallback={null}>
        <BookingHomeBar bookingEnabled={bookingEnabled} heroRef={heroRef} />
      </Suspense>
    </>
  );
}
