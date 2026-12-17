"use client";

import { useEffect, useRef, useState } from "react";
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
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;

    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        setIsVisible(true);
        observer.disconnect();
      },
      {
        threshold: 0.2,
      },
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="services"
      ref={sectionRef}
      className="section-container scroll-mt-24 flex flex-col items-center"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight">
            Naše usluge
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-300 mx-auto leading-relaxed text-center py-4">
            Sveobuhvatna HVAC rešenja prilagođena vašim potrebama
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
          {services.map((service, idx) => (
            <div
              key={service.id}
              className={`bg-white dark:bg-slate-900/95 rounded-xl overflow-hidden shadow-xl border border-blue-100 dark:border-blue-200/15 min-h-130 flex flex-col transform transition-all duration-1000 ease-out hover:-translate-y-2 hover:shadow-blue-950/50 ${
                isVisible
                  ? "translate-y-0 opacity-100"
                  : "translate-y-8 opacity-0"
              }`}
              style={{ transitionDelay: `${idx * 280}ms` }}
            >
              <div className="relative w-full" style={{ height: "220px" }}>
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
              <div className="p-8 md:p-10 md:pt-8 basis-[60%] flex flex-col">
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
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
