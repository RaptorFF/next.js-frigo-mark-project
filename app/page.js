import { Suspense } from "react";
import Hero from "./_components/Hero";
import Services from "./_components/Services";
import ProductOffer from "./_components/ProductOffer";
import Brands from "./_components/Brands";
import Testimonials from "./_components/Testimonials";
import WhyUs from "./_components/WhyUs";
import ProductOfferFallback from "./_components/ProductOfferFallback";

export default function Home() {
  return (
    <>
      <Hero />
      <div className="home-sections">
        <Services />
        <Suspense fallback={<ProductOfferFallback />}>
          <ProductOffer />
        </Suspense>
        <Brands />
        <WhyUs />
        <Testimonials />
      </div>
    </>
  );
}
