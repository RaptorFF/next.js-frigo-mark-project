export default function ProductOfferFallback() {
  return (
    <section
      id="ponuda"
      className="section-container scroll-mt-24"
      aria-labelledby="product-offer-title"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        <div className="text-center mb-14">
          <h2
            id="product-offer-title"
            className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight"
          >
            Proizvodi u ponudi
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-300 mx-auto leading-relaxed py-2">
            Pogledajte aktuelne modele i pronađite uređaj koji odgovara vašem
            prostoru i budžetu.
          </p>
        </div>

        <p className="sr-only" role="status">
          Učitavanje ponude proizvoda.
        </p>
        <div
          aria-hidden="true"
          className="grid items-start gap-8 md:grid-cols-2 lg:grid-cols-3"
        >
          {[0, 1, 2].map((card) => (
            <div
              key={card}
              className="min-h-130 animate-pulse overflow-hidden rounded-xl border border-blue-100 bg-white shadow-xl dark:border-blue-200/15 dark:bg-slate-900/95"
            >
              <div className="h-55 w-full bg-slate-200 dark:bg-slate-700" />
              <div className="space-y-5 p-8 md:p-10 md:pt-8">
                <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-7 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-16 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-6 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-12 rounded bg-slate-200 dark:bg-slate-700" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
