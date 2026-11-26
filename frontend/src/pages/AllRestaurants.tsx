import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from 'framer-motion';
import {
  ChevronLeft,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  Store,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { RestaurantCard } from '@/components/catalog/restaurant-card';
import {
  CatalogEmptyState,
  CatalogErrorState,
  CatalogGridSkeleton,
} from '@/components/catalog/catalog-states';
import { CatalogPagination } from '@/components/catalog/catalog-pagination';
import {
  FilterCheckbox,
  FilterChip,
  FilterSection,
} from '@/components/catalog/filters';
import { usePublicRestaurants } from '@/hooks/usePublicRestaurants';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDeliveryLocation } from '@/hooks/useDeliveryLocation';
import {
  parseOptionalNumber,
  parsePageParam,
} from '@/utils/query-params';
import type { PublicRestaurantSort } from '@/api/restaurant.api';

const PAGE_SIZE = 6;
const DEFAULT_SORT: PublicRestaurantSort = 'rating';
const RATING_OPTIONS = [4.5, 4, 3.5];
const SORT_OPTIONS: { value: PublicRestaurantSort; label: string }[] = [
  { value: 'rating', label: 'Highest rating' },
  { value: 'delivery_time', label: 'Fastest delivery' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'newest', label: 'Newest' },
];

/** Fade used by loading, error and empty panels. */
const PANEL_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: 'easeInOut' } },
};

/** Staggered grid entrance for a freshly filtered result set. */
const GRID_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: 0.15, staggerChildren: 0.05, delayChildren: 0.02 },
  },
  exit: { opacity: 0, transition: { duration: 0.15, ease: 'easeIn' } },
};

const CARD_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.15 } },
};

const STATIC_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0 } },
  exit: { opacity: 0, transition: { duration: 0 } },
};

function readSort(value: string | null): PublicRestaurantSort {
  return SORT_OPTIONS.some((option) => option.value === value)
    ? (value as PublicRestaurantSort)
    : DEFAULT_SORT;
}

function readMinRating(value: string | null): number | undefined {
  const rating = parseOptionalNumber(value);
  return rating !== undefined && rating >= 0 && rating <= 5 ? rating : undefined;
}

export default function AllRestaurants() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { location } = useDeliveryLocation();
  const shouldReduceMotion = useReducedMotion();
  const panelVariants = shouldReduceMotion ? STATIC_VARIANTS : PANEL_VARIANTS;
  const gridVariants = shouldReduceMotion ? STATIC_VARIANTS : GRID_VARIANTS;
  const cardVariants = shouldReduceMotion ? STATIC_VARIANTS : CARD_VARIANTS;

  const searchValue = searchParams.get('search') ?? '';
  const debouncedSearch = useDebouncedValue(searchValue.trim(), 350);
  const cuisineParam = searchParams.get('cuisine') ?? '';
  const selectedCuisines = cuisineParam
    .split(',')
    .map((cuisine) => cuisine.trim())
    .filter(Boolean);
  const minRating = readMinRating(searchParams.get('minRating'));
  const freeDelivery = searchParams.get('freeDelivery') === 'true';
  const fastDelivery = searchParams.get('fastDelivery') === 'true';
  const sort = readSort(searchParams.get('sort'));
  const page = parsePageParam(searchParams.get('page'));

  const {
    restaurants,
    facets,
    total,
    lastTotal,
    totalPages,
    isLoading,
    error,
    retry,
  } = usePublicRestaurants({
    pincode: location?.pincode,
    search: debouncedSearch || undefined,
    cuisine: selectedCuisines.length > 0 ? selectedCuisines : undefined,
    minRating,
    maxDeliveryFee: freeDelivery ? 0 : undefined,
    maxDeliveryTime: fastDelivery ? 30 : undefined,
    sort,
    page,
    limit: PAGE_SIZE,
  });

  // Keep the previous count visible while a filter request is in flight so the
  // label never collapses into a loading placeholder.
  const displayTotal = isLoading ? lastTotal : total;

  const updateParams = (
    mutate: (params: URLSearchParams) => void,
    options: { replace?: boolean; resetPage?: boolean } = {}
  ) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        mutate(next);
        if (options.resetPage) next.delete('page');
        return next;
      },
      { replace: options.replace ?? false }
    );
  };

  const handleSearchChange = (value: string) => {
    updateParams(
      (params) => {
        if (value) params.set('search', value);
        else params.delete('search');
      },
      { replace: true, resetPage: true }
    );
  };

  const toggleCuisine = (cuisine: string) => {
    const next = selectedCuisines.includes(cuisine)
      ? selectedCuisines.filter((entry) => entry !== cuisine)
      : [...selectedCuisines, cuisine];

    updateParams(
      (params) => {
        if (next.length > 0) params.set('cuisine', next.join(','));
        else params.delete('cuisine');
      },
      { resetPage: true }
    );
  };

  const setMinRating = (rating: number | null) => {
    updateParams(
      (params) => {
        if (rating === null) params.delete('minRating');
        else params.set('minRating', String(rating));
      },
      { resetPage: true }
    );
  };

  const setDeliveryFilter = (
    key: 'freeDelivery' | 'fastDelivery',
    checked: boolean
  ) => {
    updateParams(
      (params) => {
        if (checked) params.set(key, 'true');
        else params.delete(key);
      },
      { resetPage: true }
    );
  };

  const handleSortChange = (value: string) => {
    updateParams(
      (params) => {
        if (value === DEFAULT_SORT) params.delete('sort');
        else params.set('sort', value);
      },
      { resetPage: true }
    );
  };

  const handlePageChange = (nextPage: number) => {
    updateParams(
      (params) => {
        if (nextPage > 1) params.set('page', String(nextPage));
        else params.delete('page');
      },
      { resetPage: false }
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => {
    updateParams(
      (params) => {
        [
          'search',
          'cuisine',
          'minRating',
          'freeDelivery',
          'fastDelivery',
          'sort',
          'page',
        ].forEach((key) => params.delete(key));
      },
      { replace: true }
    );
  };

  const activeFilters: { key: string; label: string; remove: () => void }[] = [];

  if (searchValue.trim()) {
    activeFilters.push({
      key: 'search',
      label: `Search: "${searchValue.trim()}"`,
      remove: () => handleSearchChange(''),
    });
  }

  selectedCuisines.forEach((cuisine) => {
    activeFilters.push({
      key: `cuisine-${cuisine}`,
      label: cuisine,
      remove: () => toggleCuisine(cuisine),
    });
  });

  if (minRating !== undefined) {
    activeFilters.push({
      key: 'minRating',
      label: `${minRating}+ rating`,
      remove: () => setMinRating(null),
    });
  }

  if (freeDelivery) {
    activeFilters.push({
      key: 'freeDelivery',
      label: 'Free delivery',
      remove: () => setDeliveryFilter('freeDelivery', false),
    });
  }

  if (fastDelivery) {
    activeFilters.push({
      key: 'fastDelivery',
      label: 'Under 30 min',
      remove: () => setDeliveryFilter('fastDelivery', false),
    });
  }

  const hasFilters = activeFilters.length > 0;

  const filterPanel = (
    <div className="flex flex-col gap-6">
      <FilterSection title="Search" className="border-t-0 pt-0">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search restaurants..."
            value={searchValue}
            onChange={(event) => handleSearchChange(event.target.value)}
            className="h-9 rounded-lg border-muted-foreground/20 bg-background pl-9 text-xs focus-visible:ring-primary"
          />
        </div>
      </FilterSection>

      <FilterSection
        title="Cuisines"
        action={
          selectedCuisines.length > 0 ? (
            <Button
              type="button"
              variant="link"
              onClick={() =>
                updateParams((params) => params.delete('cuisine'), {
                  resetPage: true,
                })
              }
              className="h-auto p-0 text-[10px] font-bold"
            >
              Clear
            </Button>
          ) : undefined
        }
      >
        {facets.cuisines.length > 0 ? (
          <div className="flex max-h-[180px] flex-col gap-2 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {facets.cuisines.map((cuisine) => (
              <FilterCheckbox
                key={cuisine}
                label={cuisine}
                checked={selectedCuisines.includes(cuisine)}
                onCheckedChange={() => toggleCuisine(cuisine)}
                disabled={isLoading}
              />
            ))}
          </div>
        ) : (
          <p className="text-[11px] font-semibold text-muted-foreground">
            {isLoading
              ? 'Loading cuisines…'
              : 'No cuisine filters available yet.'}
          </p>
        )}
      </FilterSection>

      <FilterSection title="Minimum Rating">
        <div className="flex flex-wrap gap-1.5">
          {RATING_OPTIONS.map((rating) => (
            <Button
              key={rating}
              type="button"
              variant={minRating === rating ? 'default' : 'outline'}
              onClick={() => setMinRating(minRating === rating ? null : rating)}
              disabled={isLoading}
              className="h-7 gap-1 rounded-lg px-2.5 text-[10px] font-bold"
            >
              <Star
                className={`size-3 ${
                  minRating === rating
                    ? 'fill-current'
                    : 'fill-amber-500 text-amber-500'
                }`}
              />
              {rating}+ Stars
            </Button>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Delivery Options">
        <div className="flex flex-col gap-2.5">
          <FilterCheckbox
            label="Free delivery only"
            checked={freeDelivery}
            onCheckedChange={(checked) =>
              setDeliveryFilter('freeDelivery', checked)
            }
            disabled={isLoading}
          />
          <FilterCheckbox
            label="Fast delivery (≤ 30 min)"
            checked={fastDelivery}
            onCheckedChange={(checked) =>
              setDeliveryFilter('fastDelivery', checked)
            }
            disabled={isLoading}
          />
        </div>
      </FilterSection>

      <div className="border-t pt-4">
        <Button
          type="button"
          onClick={resetFilters}
          variant="outline"
          className="h-9 w-full gap-1.5 border-destructive/20 text-xs font-bold text-destructive hover:bg-destructive/10"
        >
          <RotateCcw className="size-3.5" />
          Reset Filters
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/10 pb-20">
      {/* Banner */}
      <div className="relative mb-8 py-8 md:py-10">
        <div className="absolute left-3 top-3 z-10 md:hidden">
          <Button
            onClick={() => navigate(-1)}
            variant="secondary"
            size="icon"
            aria-label="Go back"
            className="size-8 rounded-full border-none bg-background/95 text-foreground shadow-lg backdrop-blur-sm transition-all hover:bg-primary hover:text-white"
          >
            <ChevronLeft className="size-4.5" />
          </Button>
        </div>

        <div className="container mx-auto flex flex-col items-center justify-between gap-6 px-4 text-center md:flex-row md:text-left">
          <div className="flex flex-col gap-2">
            <Badge className="border-none bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary hover:bg-primary/20">
              Restaurant Directory
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground font-heading md:text-4xl">
              Explore Partner Restaurants
            </h1>
            <p className="text-xs font-semibold text-muted-foreground/90 md:text-sm">
              Discover trusted restaurants near you and find the perfect spot
              by cuisine, rating, or delivery time.
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-4">
          {/* Desktop filter sidebar */}
          <aside className="sticky top-24 hidden rounded-2xl border border-muted/50 bg-card p-5 shadow-sm lg:col-span-1 lg:block">
            <div className="mb-5 flex items-center gap-2 border-b border-muted pb-3">
              <Store className="size-4.5 text-primary" />
              <h2 className="text-base font-extrabold text-foreground font-heading">
                Refine Restaurants
              </h2>
            </div>
            {filterPanel}
          </aside>

          <div className="flex flex-col gap-6 lg:col-span-3">
            {/* Toolbar + active filters */}
            <div className="flex flex-col gap-3 rounded-xl border border-muted/50 bg-card p-3 shadow-sm">
              <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <div className="w-full lg:hidden">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          className="h-9 w-full gap-2 border-muted-foreground/20 bg-background text-xs font-bold"
                        >
                          <SlidersHorizontal className="size-4 text-primary" />
                          Filters
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-h-[85dvh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle className="flex items-center gap-2 text-base font-extrabold text-foreground">
                            <SlidersHorizontal className="size-4.5 text-primary" />
                            Filter Restaurants
                          </DialogTitle>
                          <DialogDescription className="sr-only">
                            Filter restaurants by search, cuisine, rating and
                            delivery options.
                          </DialogDescription>
                        </DialogHeader>
                        {filterPanel}
                      </DialogContent>
                    </Dialog>
                  </div>

                  <div className="hidden items-center gap-1.5 text-xs font-bold text-muted-foreground lg:flex">
                    <span>Found</span>
                    <span className="inline-flex min-w-[2.5rem] justify-center rounded-md bg-primary/10 px-2 py-0.5 font-black tabular-nums text-primary">
                      {displayTotal ?? '—'}
                    </span>
                    <span>
                      {displayTotal === 1 ? 'restaurant' : 'restaurants'}
                    </span>
                  </div>

                  {activeFilters.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {activeFilters.map((filter) => (
                        <FilterChip
                          key={filter.key}
                          label={filter.label}
                          onRemove={filter.remove}
                          disabled={isLoading}
                        />
                      ))}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={resetFilters}
                        className="h-7 text-[10px] font-bold text-muted-foreground"
                      >
                        Clear all
                      </Button>
                    </div>
                  ) : null}
                </div>

                <div className="flex w-full shrink-0 items-center justify-end gap-2.5 sm:w-auto">
                  <span className="text-[11px] font-bold text-muted-foreground/80">
                    Sort restaurants:
                  </span>
                  <Select
                    value={sort}
                    onValueChange={handleSortChange}
                    disabled={isLoading}
                  >
                    <SelectTrigger className="h-9 w-full rounded-lg border-muted-foreground/20 bg-background text-xs font-bold focus:ring-primary sm:w-[170px]">
                      <SelectValue placeholder="Sort restaurants" />
                    </SelectTrigger>
                    <SelectContent>
                      {SORT_OPTIONS.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={option.value}
                          className="text-xs font-semibold"
                        >
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Results */}
            <AnimatePresence mode="wait" initial={false}>
              {isLoading ? (
                <motion.div
                  key="loading"
                  variants={panelVariants}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                >
                  <CatalogGridSkeleton count={PAGE_SIZE} />
                </motion.div>
              ) : error ? (
                <motion.div
                  key="error"
                  variants={panelVariants}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                >
                  <CatalogErrorState message={error} onRetry={retry} />
                </motion.div>
              ) : restaurants.length > 0 ? (
                <motion.div
                  key="results"
                  variants={gridVariants}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                  className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
                >
                  {restaurants.map((restaurant) => (
                    <motion.div key={restaurant._id} variants={cardVariants}>
                      <RestaurantCard restaurant={restaurant} />
                    </motion.div>
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  variants={panelVariants}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                >
                  <CatalogEmptyState
                    title={
                      hasFilters
                        ? 'No restaurants match these filters'
                        : 'No restaurants available yet'
                    }
                    description={
                      hasFilters
                        ? 'Try removing a filter or searching for a different restaurant, cuisine or city.'
                        : 'Approved restaurants will appear here as soon as they join. Check back soon.'
                    }
                    actionLabel={hasFilters ? 'Reset filters' : undefined}
                    onAction={hasFilters ? resetFilters : undefined}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <CatalogPagination
              page={page}
              totalPages={totalPages}
              total={total}
              itemLabel={total === 1 ? 'restaurant' : 'restaurants'}
              disabled={isLoading}
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
