"use client";

import { use, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

export function HomeBookingBar({ heroRef }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) {
      console.error("Hero sekcija za dugme za zakazivanje nije pronađena.");
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [heroRef]);

  return visible ? <BookingButton /> : null;
}

function BookingButton() {
  return (
    <Link
      href="/serviceBooking"
      className="mobile-booking-button fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-40 inline-flex items-center justify-center rounded-lg border-2 border-blue-600 bg-white px-4 py-2.5 text-sm font-bold text-blue-700 shadow-lg transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-sky-400 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800 min-[924px]:hidden"
    >
      Zakažite termin
    </Link>
  );
}

export default function MobileBookingBar({ bookingEnabled }) {
  const pathname = usePathname();
  const isBookingEnabled = use(bookingEnabled);

  if (
    pathname === "/" ||
    pathname === "/contact" ||
    pathname === "/serviceBooking" ||
    pathname.startsWith("/admin")
  ) {
    return null;
  }

  return isBookingEnabled ? <BookingButton /> : null;
}
