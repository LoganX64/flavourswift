import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';
import { RestaurantCard } from './catalog/restaurant-card';
import {
  CatalogEmptyState,
  CatalogErrorState,
} from './catalog/catalog-states';
import { usePublicRestaurants } from '@/hooks/usePublicRestaurants';
import { useDeliveryLocation } from '@/hooks/useDeliveryLocation';

function RestaurantCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-muted/50 bg-card">
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const { location, clearLocation } = useDeliveryLocation();

  const { restaurants, isLoading, error, retry } = usePublicRestaurants({
    sort: 'rating',
    limit: 6,
    pincode: location?.pincode,
  });

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;

    const { scrollLeft, clientWidth } = scrollRef.current;
    const amount = clientWidth * 0.8;
    scrollRef.current.scrollTo({
      left: direction === 'left' ? scrollLeft - amount : scrollLeft + amount,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="restaurants"
      className="container mx-auto px-4 pt-2 pb-8 md:pt-2 md:pb-12 relative"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground">
            Popular Restaurants
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <MapPin className="size-3.5 text-primary" />
            {location
              ? `Delivering to ${location.label}`
              : 'Browse approved partner restaurants'}
          </p>
        </div>
        <Button
          onClick={() => navigate('/restaurants')}
          variant="ghost"
          className="text-primary hover:text-primary-hover font-bold flex items-center gap-1 p-0 h-auto hover:bg-transparent underline underline-offset-4 decoration-2"
        >
          See All <ArrowRight className="size-4" />
        </Button>
      </div>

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
              : 'No restaurants are listed yet. Please check back soon.'
          }
          actionLabel={location ? 'Clear delivery location' : undefined}
          onAction={location ? clearLocation : undefined}
        >
          <Button asChild variant="outline" size="sm" className="font-bold">
            <Link to="/restaurants">Browse all restaurants</Link>
          </Button>
        </CatalogEmptyState>
      ) : (
        <>
          {/* Desktop: horizontal scroller with hover arrows */}
          <div className="hidden md:block relative group/scroller">
            <div className="absolute top-1/2 -left-5 z-30 -translate-y-1/2 opacity-0 transition-opacity group-hover/scroller:opacity-100">
              <Button
                variant="outline"
                size="icon"
                onClick={() => scroll('left')}
                aria-label="Scroll restaurants left"
                className="rounded-full size-10 shadow-xl bg-background border border-border hover:bg-primary hover:text-white transition-all"
              >
                <ChevronLeft className="size-6" />
              </Button>
            </div>
            <div className="absolute top-1/2 -right-5 z-30 -translate-y-1/2 opacity-0 transition-opacity group-hover/scroller:opacity-100">
              <Button
                variant="outline"
                size="icon"
                onClick={() => scroll('right')}
                aria-label="Scroll restaurants right"
                className="rounded-full size-10 shadow-xl bg-background border border-border hover:bg-primary hover:text-white transition-all"
              >
                <ChevronRight className="size-6" />
              </Button>
            </div>

            <div
              ref={scrollRef}
              className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-4"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {restaurants.map((restaurant) => (
                <div
                  key={restaurant._id}
                  className="flex-none w-[320px] snap-start"
                >
                  <RestaurantCard restaurant={restaurant} />
                </div>
              ))}
            </div>
          </div>

          {/* Mobile: vertical list */}
          <div className="flex flex-col gap-5 md:hidden">
            {restaurants.map((restaurant) => (
              <RestaurantCard key={restaurant._id} restaurant={restaurant} />
            ))}
          </div>
        </>
      )}
    </section>
  );
};
