"use client";

import { testimonials } from "@/app/_data/testimonials";
import { useInfiniteMarquee } from "@/app/_hooks/useInfiniteMarquee";

export default function Testimonials() {
  const { isDragging, marqueeRef, trackRef, marqueeHandlers } = useInfiniteMarquee({
    desktopDuration: 38000,
    mobileDuration: 50000,
  });

  const marqueeTestimonials = [...testimonials, ...testimonials];

  return (
    <section
      id="testimonials"
      className="section-container flex flex-col items-center overflow-x-clip"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-10 overflow-x-clip">
        <div className="text-center mb-12 md:mb-20">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight">
            Šta naši korisnici kažu
          </h2>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mx-auto leading-relaxed py-4">
            Pravi komentari zadovoljnih korisnika koji su isprobali naše usluge.
            Njihova iskustva i preporuke su naša najveća nagrada.
          </p>
        </div>

        <div
          ref={marqueeRef}
          className={`overflow-hidden relative mx-auto w-full max-w-full marquee-fade touch-pan-y select-none ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          {...marqueeHandlers}
        >
          <div
            ref={trackRef}
            className="flex w-max gap-4 sm:gap-6 py-2 will-change-transform"
          >
            {marqueeTestimonials.map((testimonial, idx) => (
              <article
                key={`${testimonial.id}-${idx}`}
                aria-hidden={idx >= testimonials.length}
                className="bg-white dark:bg-slate-900/95 rounded-xl shadow-xl p-5 sm:p-6 border border-blue-100 dark:border-blue-200/15 w-[min(19rem,calc(100vw-2rem))] sm:w-88 md:w-[24rem] shrink-0 hover:shadow-blue-950/50 transition-shadow"
              >
                <div className="flex text-yellow-400 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <span key={i}>⭐</span>
                  ))}
                </div>

                <p className="text-slate-700 dark:text-slate-300 mb-6 italic leading-relaxed line-clamp-4">
                  &quot;{testimonial.text}&quot;
                </p>

                <div className="flex items-center">
                  <div className="text-4xl mr-4">{testimonial.image}</div>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {testimonial.name}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 text-sm">{testimonial.title}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
