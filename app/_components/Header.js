"use client";

import { Suspense, use, useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import ScrollToTopLink from "./ScrollToTopLink";

function AdminLink({ adminAccess, className, isActive, onClick }) {
  const isAdmin = use(adminAccess);

  if (!isAdmin) return null;

  return (
    <Link
      href="/admin"
      className={className}
      aria-current={isActive ? "page" : undefined}
      onClick={onClick}
    >
      Admin panel
    </Link>
  );
}

function BookingCTA({ bookingEnabled, className }) {
  if (!use(bookingEnabled)) return null;

  return (
    <Link href="/serviceBooking" className={className}>
      Zakažite termin
    </Link>
  );
}

export default function Header({ adminAccess, bookingEnabled }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isTop, setIsTop] = useState(true);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const mobileNavRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);
  const pathname = usePathname();
  const LogoLink = pathname === "/" ? ScrollToTopLink : Link;
  const isHomePage = pathname === "/" || pathname === "/contact";
  const isScrolled = !isTop;
  const isCompact = (!isHomePage || isScrolled) && !mobileMenuOpen;
  const shouldUseSolidHeader = !isHomePage || isScrolled || mobileMenuOpen;
  const frigoClass = shouldUseSolidHeader
    ? "bg-linear-to-b from-cyan-100 to-blue-100 dark:from-cyan-100 dark:to-blue-300 bg-clip-text text-transparent"
    : "bg-linear-to-b from-blue-300 via-blue-500 to-blue-700 bg-clip-text text-transparent";
  const markClass = shouldUseSolidHeader
    ? "bg-linear-to-b from-white via-slate-100 to-slate-300 bg-clip-text text-transparent dark:bg-none dark:text-slate-100"
    : "bg-linear-to-b from-slate-100 via-slate-300 to-slate-500 bg-clip-text text-transparent";
  const isServicePage = ["/installation", "/maintenance", "/servicing", "/heatingPump"].includes(pathname);
  const showBookingCTA =
    pathname !== "/serviceBooking" && !pathname.startsWith("/admin");
  const navItemClass = (active, highlighted = false) => `rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
    highlighted
      ? shouldUseSolidHeader
        ? "border border-white/35 text-white hover:border-white/65 hover:bg-white/10 hover:text-white dark:border-sky-300/35 dark:text-sky-300 dark:hover:border-sky-200/50 dark:hover:bg-white/10 dark:hover:text-sky-200"
        : "border border-blue-300/65 text-blue-300 hover:border-blue-200/80 hover:bg-blue-300/15 hover:text-blue-200 dark:border-sky-300/35 dark:text-sky-300 dark:hover:border-sky-200/50 dark:hover:bg-white/10 dark:hover:text-sky-200"
      : shouldUseSolidHeader
      ? active
        ? "bg-white/20 text-white dark:bg-sky-400/15 dark:text-sky-200"
        : "text-white hover:bg-white/15 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white"
      : active
        ? "bg-white/20 text-white"
        : "text-white hover:bg-white/15"
  } ${
    isCompact ? "px-2.5 py-1.5 xl:px-2.5" : "px-3 py-2 xl:px-3"
  }`;
  const adminNavItemClass = (active) => `rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
    shouldUseSolidHeader
      ? active
        ? "border-sky-100/80 text-white dark:border-sky-300/40 dark:text-sky-200"
        : "border-sky-200/70 text-white hover:border-white/80 hover:text-sky-100 dark:border-sky-300/35 dark:text-sky-300 dark:hover:border-sky-200/50 dark:hover:text-sky-200"
      : active
        ? "border-blue-300/65 text-blue-300 dark:border-sky-300/40 dark:text-sky-300"
        : "border-blue-300/65 text-blue-300 hover:border-blue-200/80 hover:text-blue-200 dark:border-sky-300/35 dark:text-sky-300 dark:hover:border-sky-200/50 dark:hover:text-sky-200"
  } ${
    isCompact ? "px-2.5 py-1.5 xl:px-2.5" : "px-3 py-2 xl:px-3"
  }`;
  const dropdownItemClass = (active) => `block rounded-lg px-4 py-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
    active
      ? "bg-blue-50 text-blue-800 dark:bg-sky-400/15 dark:text-sky-200"
      : "text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white"
  }`;
  const mobileItemClass = (active) => `block w-full rounded-lg px-4 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
    active
      ? "bg-white/20 text-white dark:bg-sky-400/15 dark:text-sky-200"
      : "text-white hover:bg-white/15 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white"
  }`;
  const mobileAdminItemClass = (active) => `block w-full rounded-lg border px-4 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-sky-300 ${
    shouldUseSolidHeader
      ? active
        ? "border-sky-100/80 text-white dark:border-sky-300/40 dark:text-sky-200"
        : "border-sky-200/70 text-white hover:border-white/80 hover:text-sky-100 dark:border-sky-300/35 dark:text-sky-300 dark:hover:border-sky-200/50 dark:hover:text-sky-200"
      : active
        ? "border-blue-300/65 text-blue-300 dark:border-sky-300/40 dark:text-sky-300"
        : "border-blue-300/65 text-blue-300 hover:border-blue-200/80 hover:text-blue-200 dark:border-sky-300/35 dark:text-sky-300 dark:hover:border-sky-200/50 dark:hover:text-sky-200"
  }`;

  useEffect(() => {
    const handleScroll = () => {
      setIsTop(window.scrollY <= 10);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handlePointerDown = (event) => {
      if (
        !mobileNavRef.current?.contains(event.target) &&
        !mobileMenuButtonRef.current?.contains(event.target)
      ) {
        setMobileMenuOpen(false);
        setMobileServicesOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [mobileMenuOpen]);

  return (
    <header
      className={`isolate fixed w-full z-50 transition-all duration-500 before:pointer-events-none before:absolute before:inset-0 before:z-0 before:transition-opacity before:duration-700 before:ease-in-out before:content-[''] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-transparent after:transition-opacity after:duration-500 after:content-[''] dark:after:bg-white/10
        ${
          shouldUseSolidHeader
            ? "before:bg-linear-to-r before:from-blue-600/90 before:to-blue-800/90 before:opacity-100 text-white shadow-[0_4px_24px_rgba(15,23,42,0.08)] backdrop-blur-md after:opacity-100 dark:before:bg-slate-950/95 dark:before:bg-none dark:text-white"
            : "before:opacity-0 bg-linear-to-b from-slate-950/60 to-transparent text-white after:opacity-0"
        }`}
    >
      <div className="relative z-10 mx-auto">
        <div
          className={`flex justify-between items-center gap-2 px-3 min-[390px]:px-4 min-[924px]:px-8 transition-all duration-500 ${
            isCompact
              ? "h-13 min-[924px]:h-14"
              : shouldUseSolidHeader
                ? "h-20"
                : "h-19"
          }`}
        >
          {/* Logo */}
          <LogoLink
            href={pathname === "/" ? "#top" : "/#top"}
            className="flex items-center gap-1 min-[390px]:gap-2 min-[924px]:gap-3 hover:opacity-90 transition-all duration-500"
          >
            <Image
              src="/images/frigomark-logo.png"
              alt="Frigomark icon"
              width={657}
              height={355}
              sizes="(max-width: 389px) 28px, (max-width: 923px) 40px, (max-width: 1279px) 48px, 56px"
              quality={100}
              className={`w-auto object-contain shrink-0 transition-all duration-500 ${
                isCompact
                  ? "h-7 min-[390px]:h-8 min-[924px]:h-9 xl:h-10"
                  : "h-8 min-[390px]:h-10 min-[924px]:h-11 xl:h-12"
              }`}
              priority
            />
            <span
              className={`font-extrabold tracking-tight leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.35)] transition-all duration-500 ${
                isCompact
                  ? "text-base min-[390px]:text-lg min-[924px]:text-xl"
                  : "text-lg min-[390px]:text-xl min-[924px]:text-2xl"
              }`}
            >
              <span className={frigoClass}>FRIGO</span>
              <span className={markClass}>MARK</span>
            </span>
          </LogoLink>

          {/* Desktop Navigation */}
          <nav
            className={`hidden min-[924px]:flex ml-auto items-center space-x-0.5 xl:space-x-1 font-medium transition-all duration-500 ${
              isCompact ? "text-sm xl:text-base" : "text-base"
            }`}
          >
            <Link href="/about" className={navItemClass(pathname === "/about")} aria-current={pathname === "/about" ? "page" : undefined}>
              O nama
            </Link>
            {/* Usluge with Dropdown */}
            <div
              className="relative group"
              onMouseEnter={() => setServicesDropdownOpen(true)}
              onMouseLeave={() => setServicesDropdownOpen(false)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setServicesDropdownOpen(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setServicesDropdownOpen(false);
              }}
            >
              <button
                type="button"
                aria-expanded={servicesDropdownOpen}
                aria-controls="desktop-services-menu"
                onClick={(event) => setServicesDropdownOpen((isOpen) => event.detail === 0 ? !isOpen : true)}
                className={`${navItemClass(isServicePage)} flex items-center gap-2`}
              >
                Usluge
                <sub className="text-xs">▼</sub>
              </button>

              {/* Dropdown Menu */}
              {servicesDropdownOpen && (
                <div id="desktop-services-menu" className="absolute left-0 top-full z-50 w-64 rounded-xl border border-blue-100 bg-white p-2 text-sm shadow-xl dark:border-white/10 dark:bg-slate-900">
                  <Link
                    href="/installation"
                    className={dropdownItemClass(pathname === "/installation")}
                    aria-current={pathname === "/installation" ? "page" : undefined}
                    onClick={() => setServicesDropdownOpen(false)}
                  >
                    Instalacija klima uređaja
                  </Link>
                  <Link
                    href="/maintenance"
                    className={dropdownItemClass(pathname === "/maintenance")}
                    aria-current={pathname === "/maintenance" ? "page" : undefined}
                    onClick={() => setServicesDropdownOpen(false)}
                  >
                    Održavanje i servis
                  </Link>
                  <Link
                    href="/servicing"
                    className={dropdownItemClass(pathname === "/servicing")}
                    aria-current={pathname === "/servicing" ? "page" : undefined}
                    onClick={() => setServicesDropdownOpen(false)}
                  >
                    Popravka i servis kućnih aparata
                  </Link>

                  <Link
                    href="/heatingPump"
                    className={dropdownItemClass(pathname === "/heatingPump")}
                    aria-current={pathname === "/heatingPump" ? "page" : undefined}
                    onClick={() => setServicesDropdownOpen(false)}
                  >
                    Servisiranje toplotnih pumpi
                  </Link>
                </div>
              )}
            </div>
            <Link href="/pricing" className={navItemClass(pathname === "/pricing")} aria-current={pathname === "/pricing" ? "page" : undefined}>
              Cenovnik
            </Link>

            <Link href="/contact" className={navItemClass(pathname === "/contact")} aria-current={pathname === "/contact" ? "page" : undefined}>
              Kontakt
            </Link>
            {showBookingCTA && (
              <Suspense fallback={null}>
                <BookingCTA
                  bookingEnabled={bookingEnabled}
                  className={navItemClass(false, true)}
                />
              </Suspense>
            )}
            <Suspense fallback={null}>
              <AdminLink
                adminAccess={adminAccess}
                className={adminNavItemClass(pathname.startsWith("/admin"))}
                isActive={pathname.startsWith("/admin")}
              />
            </Suspense>
          </nav>

          <div className="flex items-center gap-2 min-[924px]:ml-2">
            <ThemeToggle onSolidHeader={shouldUseSolidHeader} />
            {/* Mobile Menu Button */}
            <button
              ref={mobileMenuButtonRef}
              type="button"
              aria-label={mobileMenuOpen ? "Zatvori meni" : "Otvori meni"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              className="min-[924px]:hidden rounded-lg p-1 transition-colors hover:bg-blue-500/10 focus-visible:outline-2 focus-visible:outline-blue-400"
              onClick={() => {
                setMobileMenuOpen((isOpen) => {
                  if (isOpen) setMobileServicesOpen(false);
                  return !isOpen;
                });
              }}
            >
              <svg
                className="w-5 h-5 min-[390px]:w-6 min-[390px]:h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <nav
            id="mobile-navigation"
            ref={mobileNavRef}
            className="min-[924px]:hidden space-y-1 border-t border-blue-100 px-3 pb-5 pt-3 text-lg font-medium dark:border-white/10 min-[390px]:px-4"
          >
            <Link
              href="/about"
              className={mobileItemClass(pathname === "/about")}
              aria-current={pathname === "/about" ? "page" : undefined}
              onClick={() => {
                setMobileMenuOpen(false);
              }}
            >
              O nama
            </Link>
            {/* Usluge with dropdown */}
            <div>
              <button
                type="button"
                aria-expanded={mobileServicesOpen}
                aria-controls="mobile-services-menu"
                className={`${mobileItemClass(isServicePage)} flex items-center gap-2`}
                onClick={() => setMobileServicesOpen(!mobileServicesOpen)}
              >
                Usluge
                <sub className="text-xs">{mobileServicesOpen ? "▲" : "▼"}</sub>
              </button>
              {mobileServicesOpen && (
                <div id="mobile-services-menu" className="ml-4 mt-1 max-w-88 space-y-1 border-l border-blue-200 pl-4 dark:border-sky-400/30">
                  <Link
                    href="/installation"
                    className={`${mobileItemClass(pathname === "/installation")} text-base leading-snug wrap-break-word`}
                    aria-current={pathname === "/installation" ? "page" : undefined}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileServicesOpen(false);
                    }}
                  >
                    Instalacija klima uređaja
                  </Link>
                  <Link
                    href="/maintenance"
                    className={`${mobileItemClass(pathname === "/maintenance")} text-base leading-snug wrap-break-word`}
                    aria-current={pathname === "/maintenance" ? "page" : undefined}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileServicesOpen(false);
                    }}
                  >
                    Održavanje i servis
                  </Link>
                  <Link
                    href="/servicing"
                    className={`${mobileItemClass(pathname === "/servicing")} text-base leading-snug wrap-break-word`}
                    aria-current={pathname === "/servicing" ? "page" : undefined}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileServicesOpen(false);
                    }}
                  >
                    Popravka rashladnih uređaja (frižideri, zamrzivači)
                  </Link>
                  <Link
                    href="/servicing"
                    className={`${mobileItemClass(pathname === "/servicing")} text-base leading-snug wrap-break-word`}
                    aria-current={pathname === "/servicing" ? "page" : undefined}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileServicesOpen(false);
                    }}
                  >
                    Popravka električnih uređaja (veš mašine, šporeti)
                  </Link>
                  <Link
                    href="/heatingPump"
                    className={`${mobileItemClass(pathname === "/heatingPump")} text-base leading-snug wrap-break-word`}
                    aria-current={pathname === "/heatingPump" ? "page" : undefined}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileServicesOpen(false);
                    }}
                  >
                    Servisiranje toplotnih pumpi
                  </Link>
                </div>
              )}
            </div>
            <Link
              href="/pricing"
              className={mobileItemClass(pathname === "/pricing")}
              aria-current={pathname === "/pricing" ? "page" : undefined}
              onClick={() => {
                setMobileMenuOpen(false);
              }}
            >
              Cenovnik
            </Link>

            <Link
              href="/contact"
              className={mobileItemClass(pathname === "/contact")}
              aria-current={pathname === "/contact" ? "page" : undefined}
              onClick={() => {
                setMobileMenuOpen(false);
              }}
            >
              Kontakt
            </Link>
            <Suspense fallback={null}>
              <AdminLink
                adminAccess={adminAccess}
                className={mobileAdminItemClass(pathname.startsWith("/admin"))}
                isActive={pathname.startsWith("/admin")}
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
              />
            </Suspense>
          </nav>
        )}
      </div>
    </header>
  );
}
