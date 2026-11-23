import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  ChevronLeft,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  UtensilsCrossed,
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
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

  const isSearchPending = searchValue.trim() !== debouncedSearch;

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
              onClick={() => updateParams((params) => params.delete('cuisine'), { resetPage: true })}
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
            {isLoading ? 'Loading cuisines…' : 'No cuisine filters available yet.'}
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
      <div className="relative mb-8 border-b border-border bg-primary/5 py-8 dark:bg-card md:py-10">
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
              Browse approved restaurants with real cuisines, delivery fees and
              delivery times.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-primary/20 bg-background p-2 text-xs font-bold text-muted-foreground shadow-sm">
            <MapPin className="size-4 text-primary" />
            <span>
              {location ? location.label : 'Browsing all delivery areas'}
            </span>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-4">
          {/* Desktop filter sidebar */}
          <aside className="sticky top-24 hidden rounded-2xl border border-muted/50 bg-card p-5 shadow-sm lg:col-span-1 lg:block">
            <div className="mb-5 flex items-center gap-2 border-b border-muted pb-3">
              <SlidersHorizontal className="size-4.5 text-primary" />
              <h2 className="text-base font-extrabold text-foreground font-heading">
                Refine Results
              </h2>
            </div>
            {filterPanel}
          </aside>

          <div className="flex flex-col gap-6 lg:col-span-3">
            {/* Active filter chips */}
            {activeFilters.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-muted/50 bg-card p-3 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Active filters
                </span>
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

            {/* Toolbar */}
            <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-muted/50 bg-card p-3 shadow-sm sm:flex-row">
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <div className="w-full lg:hidden">
                  <Sheet>
                    <SheetTrigger asChild>
                      <Button
                        variant="outline"
                        className="h-9 w-full gap-2 border-muted-foreground/20 bg-background text-xs font-bold"
                      >
                        <SlidersHorizontal className="size-4 text-primary" />
                        Filters
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-[280px] overflow-y-auto">
                      <SheetHeader className="mb-4 border-b pb-3">
                        <SheetTitle className="flex items-center gap-2 text-base font-extrabold text-foreground">
                          <SlidersHorizontal className="size-4.5 text-primary" />
                          Filter Directory
                        </SheetTitle>
                      </SheetHeader>
                      {filterPanel}
                    </SheetContent>
                  </Sheet>
                </div>

                <div className="hidden items-center gap-1.5 text-xs font-bold text-muted-foreground lg:flex">
                  {isLoading ? (
                    <span>Loading restaurants…</span>
                  ) : (
                    <>
                      <span>Found</span>
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 font-black text-primary">
                        {total}
                      </span>
                      <span>{total === 1 ? 'partner' : 'partners'}</span>
                      {isSearchPending ? (
                        <span className="font-semibold text-muted-foreground/70">
                          · updating…
                        </span>
                      ) : null}
                    </>
                  )}
                </div>
              </div>

              <div className="flex w-full shrink-0 items-center justify-end gap-2.5 sm:w-auto">
                <span className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground/80">
                  <ArrowUpDown className="size-3.5 text-primary" /> Sort:
                </span>
                <Select
                  value={sort}
                  onValueChange={handleSortChange}
                  disabled={isLoading}
                >
                  <SelectTrigger className="h-9 w-full rounded-lg border-muted-foreground/20 bg-background text-xs font-bold focus:ring-primary sm:w-[170px]">
                    <SelectValue placeholder="Sort directory" />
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

            {/* Results */}
            {isLoading ? (
              <CatalogGridSkeleton count={PAGE_SIZE} />
            ) : error ? (
              <CatalogErrorState message={error} onRetry={retry} />
            ) : restaurants.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {restaurants.map((restaurant) => (
                  <RestaurantCard
                    key={restaurant._id}
                    restaurant={restaurant}
                  />
                ))}
              </div>
            ) : (
              <CatalogEmptyState
                title="No restaurants match these filters"
                description="Try removing a filter or searching for a different restaurant, cuisine or city."
                actionLabel="Reset filters"
                onAction={resetFilters}
              />
            )}

            <CatalogPagination
              page={page}
              totalPages={totalPages}
              total={total}
              itemLabel={total === 1 ? 'restaurant' : 'restaurants'}
              disabled={isLoading}
              onPageChange={handlePageChange}
            />

            {restaurants.length === 0 && !isLoading && !error ? (
              <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-muted-foreground">
                <UtensilsCrossed className="size-3.5" />
                New approved restaurants appear here automatically.
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
