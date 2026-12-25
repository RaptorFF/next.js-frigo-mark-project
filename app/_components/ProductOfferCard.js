"use client";

import Image from "next/image";
import Link from "next/link";
import { FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";
import { useEffect, useRef, useState } from "react";

export default function ProductOfferCard({ product, images, isLcpProduct }) {
  const [expanded, setExpanded] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [imageOpen, setImageOpen] = useState(false);
  const dialogRef = useRef(null);
  const previousScrollPosition = useRef(null);
  const shouldRestoreScrollPosition = useRef(false);
  const hasLongDescription = product.description.length > 160;
  const descriptionId = `product-description-${product.id}`;
  const activeImage = images[activeImageIndex];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (imageOpen && !dialog.open) {
      dialog.showModal();
    } else if (!imageOpen && dialog.open) {
      dialog.close();
    }
  }, [imageOpen]);

  useEffect(() => {
    if (expanded || !shouldRestoreScrollPosition.current) return;

    shouldRestoreScrollPosition.current = false;
    const scrollPosition = previousScrollPosition.current;
    if (scrollPosition === null) return;

    const frameId = window.requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      window.scrollTo({
        top: scrollPosition,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [expanded]);

  const toggleDescription = () => {
    if (!expanded) {
      previousScrollPosition.current = window.scrollY;
      setExpanded(true);
      return;
    }

    shouldRestoreScrollPosition.current = true;
    setExpanded(false);
  };

  const changeImage = (direction) => {
    setActiveImageIndex(
      (current) => (current + direction + images.length) % images.length,
    );
  };

  return (
    <article className="flex min-h-130 flex-col overflow-hidden rounded-xl border border-blue-100 bg-white shadow-xl transition duration-300 hover:-translate-y-1 hover:shadow-blue-950/50 dark:border-blue-200/15 dark:bg-slate-900/95">
      {activeImage ? (
        <div className="group relative h-55 w-full bg-slate-50 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setImageOpen(true)}
            aria-label={`Uvećaj sliku ${product.brand}`}
            className="absolute inset-0 z-0 cursor-zoom-in"
          >
            <Image
              src={activeImage.url}
              alt={`${product.category} ${product.brand}`}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              loading={
                isLcpProduct && activeImageIndex === 0 ? "eager" : "lazy"
              }
              unoptimized
              className="object-contain p-5"
            />
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Prethodna slika"
                onClick={() => changeImage(-1)}
                className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/70 text-white transition hover:bg-slate-950"
              >
                <FaChevronLeft aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Sledeća slika"
                onClick={() => changeImage(1)}
                className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/70 text-white transition hover:bg-slate-950"
              >
                <FaChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
              <span
                aria-live="polite"
                className="absolute bottom-3 right-3 z-10 rounded-full bg-slate-950/70 px-3 py-1 text-xs font-semibold text-white"
              >
                {activeImageIndex + 1} / {images.length}
              </span>
            </>
          )}
        </div>
      ) : (
        <div className="flex h-55 items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-300">
          Slika nije dostupna
        </div>
      )}

      <div className="flex basis-[60%] flex-1 flex-col p-8 md:p-10 md:pt-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-blue-600 dark:text-sky-300">
          {product.category}
        </p>
        <h3 className="mb-3 text-2xl font-bold text-slate-900 dark:text-white">
          {product.brand}
        </h3>
        <div className="mb-6">
          <p
            id={descriptionId}
            className={`leading-relaxed text-slate-600 dark:text-slate-300 ${
              hasLongDescription && !expanded ? "line-clamp-4" : ""
            }`}
          >
            {product.description}
          </p>
          {hasLongDescription && (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={descriptionId}
              onClick={toggleDescription}
              className="mt-2 font-semibold text-blue-700 hover:underline dark:text-sky-300"
            >
              {expanded ? "Prikaži manje" : "Proširi opis"}
            </button>
          )}
        </div>
        <p className="mb-6 text-xl font-bold text-slate-900 dark:text-white">
          {product.price} RSD
        </p>
        <Link
          href="/contact"
          className="mt-auto flex w-full items-center justify-center rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 hover:shadow-md"
        >
          Zatražite ponudu
        </Link>
      </div>

      {activeImage && (
        <dialog
          ref={dialogRef}
          aria-label={`Galerija slika proizvoda ${product.brand}`}
          onClose={() => setImageOpen(false)}
          onCancel={() => setImageOpen(false)}
          onClick={(event) => {
            if (event.target === event.currentTarget) setImageOpen(false);
          }}
          className="fixed left-1/2 top-1/2 m-0 w-[90vw] max-w-5xl -translate-x-1/2 -translate-y-1/2 rounded-xl border border-slate-200 bg-white p-3 text-slate-900 shadow-2xl backdrop:bg-black/50 dark:border-white/10 dark:bg-slate-950 dark:text-white dark:backdrop:bg-black/80"
        >
          <div className="mb-3 flex items-center justify-between gap-4">
            <p className="font-semibold">
              {product.brand}
              {images.length > 1 &&
                ` — slika ${activeImageIndex + 1} od ${images.length}`}
            </p>
            <button
              type="button"
              onClick={() => setImageOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
              aria-label="Zatvori uvećanu sliku"
            >
              <FaTimes aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          <div className="relative flex h-[70vh] min-h-60 max-h-200 items-center justify-center">
            <Image
              src={activeImage.url}
              alt={`${product.category} ${product.brand}`}
              fill
              sizes="90vw"
              loading="eager"
              unoptimized
              className="object-contain"
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Prethodna slika"
                  onClick={() => changeImage(-1)}
                  className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                >
                  <FaChevronLeft aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Sledeća slika"
                  onClick={() => changeImage(1)}
                  className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                >
                  <FaChevronRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </dialog>
      )}
    </article>
  );
}
