import Image from "next/image";
import Link from "next/link";
import { FaWrench } from "react-icons/fa";

import { services } from "@/app/_data/services";
import { BLUR_DATA_URL } from "@/app/_data/media";

const serviceBackgrounds = [
  "/images/ac-installation.jpeg",
  "/images/ac-washing.webp",
  "/images/stove.webp",
];

export default function Services() {
  return (
    <section
      id="services"
      className="section-container scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        <div className="text-center mb-14">
          <h2 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight">
            Naše usluge
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-300 mx-auto leading-relaxed py-2">
            Sveobuhvatna HVAC rešenja prilagođena vašim potrebama
          </p>
        </div>

        <div className="grid items-start gap-8 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service, idx) => (
            <article
              key={service.id}
              className="flex min-h-130 flex-col overflow-hidden rounded-xl border border-blue-100 bg-white shadow-xl transition duration-300 hover:-translate-y-1 hover:shadow-blue-950/50 dark:border-blue-200/15 dark:bg-slate-900/95"
            >
              <div className="group relative h-55 w-full">
                <Image
                  src={serviceBackgrounds[idx % serviceBackgrounds.length]}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  placeholder="blur"
                  blurDataURL={BLUR_DATA_URL}
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-blue-900/35" />
                <div className="relative z-10 h-full flex items-start justify-start p-4 md:p-5">
                  <div className="text-4xl inline-flex items-center justify-center w-16 h-16 bg-white/85 backdrop-blur-xs rounded-lg shadow-sm">
                    {service.id === 2 ? (
                      <FaWrench className="text-slate-800" aria-label="Alat" />
                    ) : (
                      service.icon
                    )}
                  </div>
                </div>
              </div>
              <div className="flex basis-[60%] flex-1 flex-col p-8 md:p-10 md:pt-8">
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 leading-tight">
                  {service.title}
                </h3>
                <p className="text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
                  {service.description}
                </p>
                <ul className="space-y-3 mb-8">
                  {service.features.map((feature, idx) => (
                    <li
                      key={idx}
                      className="flex items-center text-slate-700 dark:text-slate-300 text-sm"
                    >
                      <span className="text-blue-600 dark:text-sky-300 mr-3 font-bold">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link
                  href={
                    idx === 0
                      ? "/installation"
                      : idx === 1
                        ? "/maintenance"
                        : "/servicing"
                  }
                  className="w-full mt-auto bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-semibold hover:shadow-md flex items-center justify-center"
                  scroll={false}
                >
                  Saznajte više
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
