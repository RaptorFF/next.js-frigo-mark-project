import Link from "next/link";
import Image from "next/image";
import { Suspense, use } from "react";
import { FaArrowUp, FaFacebook, FaInstagram } from "react-icons/fa";
import ScrollToTopLink from "./ScrollToTopLink";

function BookingFooterLink({ bookingEnabled }) {
  if (!use(bookingEnabled)) return null;

  return (
    <li>
      <Link href="/serviceBooking" className="hover:text-white transition">
        Zakažite termin
      </Link>
    </li>
  );
}

export default function Footer({ bookingEnabled }) {
  const currentYear = new Date().getFullYear();
  const frigoClass =
    "bg-linear-to-b from-sky-300 via-blue-500 to-blue-700 bg-clip-text text-transparent";
  const markClass =
    "bg-linear-to-b from-white via-slate-100 to-slate-300 bg-clip-text text-transparent";

  return (
    <footer className="bg-gray-900 text-white py-16 border-t border-gray-800">
      <div className="mx-auto px-6 sm:px-8 lg:px-10">
        <div className="grid md:grid-cols-3 gap-x-12 gap-y-6 mb-6">
          {/* Company Info */}
          <div>
            <h3 className="text-xl font-bold mb-6 leading-tight">
              <ScrollToTopLink
                ariaLabel="Nazad na vrh stranice"
                className="flex items-center gap-2"
              >
                <Image
                  src="/images/frigomark-logo.png"
                  alt="Frigomark icon"
                  width={36}
                  height={36}
                  className="h-8 w-auto object-contain shrink-0 scale-115"
                />
                <span className="font-extrabold tracking-tight leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.35)]">
                  <span className={frigoClass}>FRIGO</span>
                  <span className={markClass}>MARK</span>
                </span>
              </ScrollToTopLink>
            </h3>
            <p className="text-gray-400 leading-relaxed">
              Vaš pouzdani HVAC servis provajder već više od 15 godina.
            </p>
            <p className="text-gray-400 mt-4 text-sm">
              📞{" "}
              <a
                href="tel:+381642869648"
                className="inline-flex items-center rounded-md bg-blue-500/20 px-2 py-1 text-blue-200 hover:bg-blue-500/30 hover:text-white transition sm:bg-transparent sm:px-0 sm:py-0 sm:text-gray-300"
                aria-label="Pozovite broj +381 64 286 9648"
              >
                +381 64 286 9648
              </a>
            </p>
            <p className="text-gray-400 text-sm mt-2">
              ✉️{" "}
              <a
                href="mailto:aleksandarm985@gmail.com"
                className="inline-flex items-center rounded-md bg-blue-500/20 px-2 py-1 text-blue-200 hover:bg-blue-500/30 hover:text-white transition sm:bg-transparent sm:px-0 sm:py-0 sm:text-gray-300"
                aria-label="Pošaljite email na aleksandarm985@gmail.com"
              >
                aleksandarm985@gmail.com
              </a>
            </p>
            <p className="text-gray-400 text-sm mt-2">
              <span className="block">🕘 Radno vreme:</span>
              <span className="block pl-6">Pon - Pet 09:00 - 17:00</span>
            </p>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-lg font-bold mb-6 leading-tight">Usluge</h4>
            <ul className="space-y-3 text-gray-400 text-sm">
              <li>
                <Link
                  href="/installation"
                  className="hover:text-white transition"
                >
                  Instalacija klima uređaja
                </Link>
              </li>
              <li>
                <Link
                  href="/maintenance"
                  className="hover:text-white transition"
                >
                  Održavanje i servis klima uređaja
                </Link>
              </li>

              <li>
                <Link href="/servicing" className="hover:text-white transition">
                  Servis kućnih aparata
                </Link>
              </li>
              <li>
                <Link
                  href="/heatingPump"
                  className="hover:text-white transition"
                >
                  Popravka i servis toplotnih pumpi
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-lg font-bold mb-6 leading-tight">Kompanija</h4>
            <ul className="space-y-3 text-gray-400 text-sm">
              <li>
                <Link href="/about" className="hover:text-white transition">
                  O nama
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition">
                  Kontakt
                </Link>
              </li>
              <Suspense fallback={null}>
                <BookingFooterLink bookingEnabled={bookingEnabled} />
              </Suspense>
              <li>
                <div className="flex text-2xl pt-1" style={{ gap: "1rem" }}>
                  <Link
                    href="https://www.facebook.com/frigomark.frigomark"
                    className="hover:text-white transition"
                    aria-label="Facebook"
                  >
                    <FaFacebook />
                  </Link>
                  <Link
                    href="https://www.instagram.com/frigomarkfrigomark/"
                    className="hover:text-white transition"
                    aria-label="Instagram"
                  >
                    <FaInstagram />
                  </Link>
                </div>
              </li>
            </ul>
          </div>

          <div className="flex justify-end text-gray-400 text-sm md:col-start-3">
            <ScrollToTopLink
              className="inline-flex items-center gap-2 hover:text-white transition"
            >
              Nazad na vrh
              <FaArrowUp aria-hidden="true" />
            </ScrollToTopLink>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-700 pt-12">
          <div className="flex justify-center items-center text-gray-400 text-sm">
            <p>
              &copy; {currentYear} Frigomark HVAC Usluge. Sva prava zadržana.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
