import { HeroSection } from "@/components/hero-section";
import { Categories } from "@/components/categories";
import { Restaurants } from "@/components/restaurants";
import { WhyChooseUs } from "@/components/why-choose-us";
import { AppPromo } from "@/components/app-promo";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <Categories />
      <Restaurants />
      <WhyChooseUs />
      <AppPromo />
    </main>
  );
}
