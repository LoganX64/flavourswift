import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";
import { RestaurantCard } from "./catalog/restaurant-card";
import { CatalogEmptyState, CatalogErrorState } from "./catalog/catalog-states";
import { usePublicRestaurants } from "@/hooks/usePublicRestaurants";
import { useDeliveryLocation } from "@/hooks/useDeliveryLocation";
import {
  createFadeUpVariants,
  createStaggerVariants,
  HOME_VIEWPORT,
  STATIC_REVEAL_VARIANTS,
} from "@/utils/home-motion";

const HEADER_VARIANTS = createFadeUpVariants(18, 0.45);
const LIST_STAGGER = createStaggerVariants(0.07, 0.04);
const CARD_VARIANTS = createFadeUpVariants(20, 0.42);
const LIST_VIEWPORT = { once: true, amount: 0.08 } as const;

function RestaurantCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <div className="p-2 pb-0">
        <Skeleton className="aspect-4/3 w-full rounded-2xl" />
      </div>
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-3.5 w-full" />
        <div className="flex items-center justify-between pt-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
    </div>
  );
}

function RestaurantStripSkeleton() {
  return (
    <>
      <div className="hidden gap-5 overflow-hidden md:flex">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="w-[320px] flex-none">
            <RestaurantCardSkeleton />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-5 md:hidden">
        {Array.from({ length: 2 }).map((_, index) => (
          <RestaurantCardSkeleton key={index} />
        ))}
      </div>
    </>
  );
}

export const Restaurants = () => {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { location, clearLocation } = useDeliveryLocation();

  const headerVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : HEADER_VARIANTS;
  const cardVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : CARD_VARIANTS;

  const { restaurants, isLoading, error, retry } = usePublicRestaurants({
    sort: "rating",
    limit: 6,
    pincode: location?.pincode,
  });

  const seeAllButton = (
    <Button
      onClick={() => navigate("/restaurants")}
      variant="ghost"
      className="flex h-auto items-center gap-1 p-0 font-bold text-primary underline decoration-2 underline-offset-4 hover:bg-transparent hover:text-primary-hover"
    >
      See All <ArrowRight className="size-4" />
    </Button>
  );

  return (
    <section
      id="restaurants"
      className="container mx-auto px-4 pt-2 pb-8 md:pt-2 md:pb-12 relative"
    >
      <motion.div
        initial={shouldReduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={HOME_VIEWPORT}
        variants={headerVariants}
        className="mb-5 md:mb-6"
      >
        <div className="relative flex flex-col items-center text-center">
          <div className="flex items-center justify-center gap-3 md:gap-5">
            <span
              aria-hidden="true"
              className="h-0.5 w-12 rounded-full bg-linear-to-r from-transparent to-primary/70 md:h-0.75 md:w-20 lg:w-24"
            />
            <h2 className="text-2xl font-bold font-heading text-foreground md:text-3xl">
              Popular Restaurants
            </h2>
            <span
              aria-hidden="true"
              className="h-0.5 w-12 rounded-full bg-linear-to-l from-transparent to-primary/70 md:h-0.75 md:w-20 lg:w-24"
            />
          </div>
          <p className="mt-1.5 flex items-center justify-center gap-1.5 text-sm text-muted-foreground md:text-base">
            <MapPin className="size-3.5 text-primary" />
            {location
              ? `Delivering to ${location.label}`
              : "Restaurants You'll Love"}
          </p>
          {/* Mobile places the "See All" link at the end of the section */}
          <div className="hidden md:absolute md:right-0 md:top-1/2 md:block md:-translate-y-1/2">
            {seeAllButton}
          </div>
        </div>
      </motion.div>

      {isLoading ? (
        <RestaurantStripSkeleton />
      ) : error ? (
        <CatalogErrorState message={error} onRetry={retry} />
      ) : restaurants.length === 0 ? (
        <CatalogEmptyState
          title="No restaurants to show"
          description={
            location
              ? `No approved restaurants deliver to ${location.label} yet. Try a different pincode or browse everything.`
              : "No restaurants are listed yet. Please check back soon."
          }
          actionLabel={location ? "Clear delivery location" : undefined}
          onAction={location ? clearLocation : undefined}
        >
          <Button asChild variant="outline" size="sm" className="font-bold">
            <Link to="/restaurants">Browse all restaurants</Link>
          </Button>
        </CatalogEmptyState>
      ) : (
        <>
          {/* Desktop: horizontal scroller */}
          <div className="hidden md:block">
            <motion.div
              initial={shouldReduceMotion ? false : "hidden"}
              whileInView="show"
              viewport={LIST_VIEWPORT}
              variants={LIST_STAGGER}
              className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-4"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {restaurants.map((restaurant) => (
                <motion.div
                  key={restaurant._id}
                  variants={cardVariants}
                  className="flex-none w-[320px] snap-start"
                >
                  <RestaurantCard restaurant={restaurant} />
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Mobile: vertical list */}
          <motion.div
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={LIST_VIEWPORT}
            variants={LIST_STAGGER}
            className="flex flex-col gap-5 md:hidden"
          >
            {restaurants.map((restaurant) => (
              <motion.div key={restaurant._id} variants={cardVariants}>
                <RestaurantCard restaurant={restaurant} />
              </motion.div>
            ))}
          </motion.div>
        </>
      )}

      {/* Mobile: end-of-section "See All" link */}
      <motion.div
        initial={shouldReduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={HOME_VIEWPORT}
        variants={headerVariants}
        className="mt-6 flex justify-center md:hidden"
      >
        {seeAllButton}
      </motion.div>
    </section>
  );
};
