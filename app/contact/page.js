import Image from "next/image";
import Link from "next/link";
import { BLUR_DATA_URL } from "@/app/_data/media";
import { getOnlineBookingSettings } from "@/lib/booking-settings";

export default async function ContactPage() {
  const { enabled: bookingEnabled } = await getOnlineBookingSettings();

  return (
    <section className="theme-contact relative isolate z-10 w-full overflow-hidden min-h-screen flex flex-col justify-center">
      {/* Pozadina - slika */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/contact-background.jpg"
          alt="Pozadina"
          fill
          priority
          sizes="100vw"
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          className="object-cover"
        />
        {/* Overlay za bolje čitanje teksta */}
        <div className="absolute inset-0 bg-black/40" />
      </div>

      {/* Sadržaj - kartice */}
      <div className="relative z-10 w-full mx-auto px-4 md:px-10 py-8 pt-24 md:pt-32">
        <div className="max-w-450 mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight text-center">
            Kontaktirajte nas
          </h1>
          <p className="text-lg text-gray-100 mb-16 text-center">
            Pozovite nas ili pronađite našu lokaciju
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-22 mt-8 lg:mt-16 lg:pt-10 lg:px-16">
            {/* Leva kartica - Kontakt podaci */}
            <article className="rounded-2xl border border-white/16 bg-white/75 p-6 md:p-8 shadow-2xl backdrop-blur-md transition-all duration-300">
              <h2 className="text-2xl md:text-3xl font-bold text-gray-950 mb-3 tracking-tight">
                Kontakt
              </h2>
              <p className="text-gray-900 leading-relaxed text-base md:text-lg mb-6 font-medium">
                Pozovite nas, bilo da vam je potreban servis, instalacija ili
                savet, naš tim je spreman da pomogne.
              </p>
              <div className="text-gray-950 text-base md:text-lg space-y-3 font-medium mb-6">
                <p>
                  <span className="font-bold">Telefon:</span>{" "}
                  <a
                    href="tel:+381642869648"
                    className="text-blue-600 hover:text-blue-700 underline transition"
                  >
                    064/286-9648
                  </a>
                </p>
                <p>
                  <span className="font-bold">Adresa:</span> Subotička 12, Niš,
                  Srbija
                </p>
                <p>
                  <span className="font-bold">Email:</span>{" "}
                  <a
                    href="mailto:aleksandarm985@gmail.com"
                    className="break-all text-blue-600 hover:text-blue-700 underline transition"
                  >
                    aleksandarm985@gmail.com
                  </a>
                </p>
                <p>
                  <span className="font-bold">Radno vreme:</span> Pon-Pet
                  09:00-17:00
                </p>
              </div>

              <div
                className={
                  bookingEnabled ? "grid grid-cols-2 gap-3" : "flex"
                }
              >
                <a
                  href="tel:+381642869648"
                  className={`inline-flex items-center justify-center rounded-lg bg-blue-600 py-3 text-center font-bold text-white transition duration-300 hover:bg-blue-700 ${
                    bookingEnabled
                      ? "w-full min-w-0 whitespace-nowrap px-2 text-sm sm:px-8 sm:text-base"
                      : "px-8"
                  }`}
                >
                  Pozovi sada
                </a>
                {bookingEnabled && (
                  <Link
                    href="/serviceBooking"
                    className="inline-flex w-full min-w-0 items-center justify-center whitespace-nowrap rounded-lg border border-blue-600 px-2 py-3 text-center text-sm font-bold text-blue-700 transition duration-300 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-8 sm:text-base"
                  >
                    Zakažite termin
                  </Link>
                )}
              </div>
            </article>

            {/* Desna kartica - Mapa */}
            <article className="relative h-72 sm:h-80 lg:h-auto lg:min-h-96 rounded-2xl border border-white/16 bg-white/35 overflow-hidden shadow-lg backdrop-blur-md transition-all duration-300">
              <iframe
                title="Lokacija firme"
                src="https://maps.google.com/maps?q=Suboti%C4%8Dka%2012%2C%20Ni%C5%A1&t=&z=15&ie=UTF8&iwloc=&output=embed"
                className="absolute inset-0 block h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
