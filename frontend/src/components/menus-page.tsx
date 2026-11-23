import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Utensils,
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
import { DishCard } from '@/components/catalog/dish-card';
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
  PriceRangeFilter,
} from '@/components/catalog/filters';
import { useMenuCatalog } from '@/hooks/useMenuCatalog';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDeliveryLocation } from '@/hooks/useDeliveryLocation';
import { formatCurrency } from '@/utils/catalog';
import {
  parseOptionalNumber,
  parsePageParam,
} from '@/utils/query-params';
import type { PublicMenuSort } from '@/api/menu.api';

const PAGE_SIZE = 6;
const DEFAULT_SORT: PublicMenuSort = 'newest';
const SORT_OPTIONS: { value: PublicMenuSort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name', label: 'Name A–Z' },
];

function readSort(value: string | null): PublicMenuSort {
  return SORT_OPTIONS.some((option) => option.value === value)
    ? (value as PublicMenuSort)
    : DEFAULT_SORT;
}

export function MenusPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { location } = useDeliveryLocation();

  const searchValue = searchParams.get('search') ?? '';
  const debouncedSearch = useDebouncedValue(searchValue.trim(), 350);
  const category = searchParams.get('category') ?? '';
  const vegParam = searchParams.get('veg');
  const veg = vegParam === 'true' ? true : vegParam === 'false' ? false : undefined;

  const urlMinPrice = searchParams.get('minPrice') ?? '';
  const urlMaxPrice = searchParams.get('maxPrice') ?? '';
  const minPrice = parseOptionalNumber(urlMinPrice);
  const maxPrice = parseOptionalNumber(urlMaxPrice);
  const validPriceRange =
    minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice;
  const sort = readSort(searchParams.get('sort'));
  const page = parsePageParam(searchParams.get('page'));

  const {
    items,
    facets,
    total,
    totalPages,
    isLoading,
    error,
    retry,
  } = useMenuCatalog({
    search: debouncedSearch || undefined,
    category: category || undefined,
    isVeg: veg,
    minPrice: validPriceRange ? minPrice : undefined,
    maxPrice: validPriceRange ? maxPrice : undefined,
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

  const toggleCategory = (nextCategory: string) => {
    updateParams(
      (params) => {
        if (category === nextCategory) params.delete('category');
        else params.set('category', nextCategory);
      },
      { resetPage: true }
    );
  };

  const setVegFilter = (value: boolean | null) => {
    updateParams(
      (params) => {
        if (value === null) params.delete('veg');
        else params.set('veg', String(value));
      },
      { resetPage: true }
    );
  };

  const applyPriceRange = (
    nextMin: number | undefined,
    nextMax: number | undefined
  ) => {
    updateParams(
      (params) => {
        if (nextMin === undefined) params.delete('minPrice');
        else params.set('minPrice', String(nextMin));

        if (nextMax === undefined) params.delete('maxPrice');
        else params.set('maxPrice', String(nextMax));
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
          'category',
          'veg',
          'minPrice',
          'maxPrice',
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

  if (category) {
    activeFilters.push({
      key: 'category',
      label: category,
      remove: () => toggleCategory(category),
    });
  }

  if (veg !== undefined) {
    activeFilters.push({
      key: 'veg',
      label: veg ? 'Veg only' : 'Non-veg only',
      remove: () => setVegFilter(null),
    });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceLabel =
      minPrice !== undefined && maxPrice !== undefined
        ? `${formatCurrency(minPrice)} – ${formatCurrency(maxPrice)}`
        : minPrice !== undefined
          ? `From ${formatCurrency(minPrice)}`
          : `Up to ${formatCurrency(maxPrice as number)}`;

    activeFilters.push({
      key: 'price',
      label: priceLabel,
      remove: () => applyPriceRange(undefined, undefined),
    });
  }

  const priceKey = `${urlMinPrice}:${urlMaxPrice}`;

  const filterPanel = (
    <div className="flex flex-col gap-6">
      <FilterSection title="Search" className="border-t-0 pt-0">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search food items..."
            value={searchValue}
            onChange={(event) => handleSearchChange(event.target.value)}
            className="h-9 rounded-lg border-muted-foreground/20 bg-background pl-9 text-xs focus-visible:ring-primary"
          />
        </div>
      </FilterSection>

      <FilterSection title="Dietary">
        <div className="flex flex-col gap-2.5">
          <FilterCheckbox
            label="Vegetarian only"
            checked={veg === true}
            onCheckedChange={(checked) => setVegFilter(checked ? true : null)}
            disabled={isLoading}
          />
          <FilterCheckbox
            label="Non-vegetarian only"
            checked={veg === false}
            onCheckedChange={(checked) => setVegFilter(checked ? false : null)}
            disabled={isLoading}
          />
        </div>
      </FilterSection>

      <FilterSection
        title="Categories"
        action={
          category ? (
            <Button
              type="button"
              variant="link"
              onClick={() =>
                updateParams((params) => params.delete('category'), {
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
        {facets.categories.length > 0 ? (
          <div className="flex max-h-[160px] flex-col gap-2 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {facets.categories.map((categoryName) => (
              <FilterCheckbox
                key={categoryName}
                label={categoryName}
                checked={category === categoryName}
                onCheckedChange={() => toggleCategory(categoryName)}
                disabled={isLoading}
              />
            ))}
          </div>
        ) : (
          <p className="text-[11px] font-semibold text-muted-foreground">
            {isLoading
              ? 'Loading categories…'
              : 'No menu categories available yet.'}
          </p>
        )}
      </FilterSection>

      <FilterSection title="Price Range">
        <PriceRangeFilter
          key={priceKey}
          initialMin={urlMinPrice}
          initialMax={urlMaxPrice}
          bounds={facets.priceRange}
          disabled={isLoading}
          onApply={applyPriceRange}
        />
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

  const showCounts = !isLoading && !error;
  const hasFilters = activeFilters.length > 0;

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
              Food Catalog
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground font-heading md:text-4xl">
              Dine From Your Favorites
            </h1>
            <p className="text-xs font-semibold text-muted-foreground/90 md:text-sm">
              Explore real dishes from approved restaurants and filter by
              category, diet and price.
            </p>
          </div>

          <div className="flex flex-wrap items-stretch justify-center gap-2">
            <div className="flex min-w-[86px] flex-col items-center rounded-xl border border-primary/20 bg-background px-3 py-2 shadow-sm">
              <span className="text-lg font-extrabold text-foreground">
                {showCounts ? total : '—'}
              </span>
              <span className="text-[8px] font-black uppercase tracking-wider text-muted-foreground">
                Dishes
              </span>
            </div>
            <div className="flex min-w-[86px] flex-col items-center rounded-xl border border-primary/20 bg-background px-3 py-2 shadow-sm">
              <span className="text-lg font-extrabold text-foreground">
                {showCounts ? facets.categories.length : '—'}
              </span>
              <span className="text-[8px] font-black uppercase tracking-wider text-muted-foreground">
                Categories
              </span>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-primary/20 bg-background p-2 text-xs font-bold text-muted-foreground shadow-sm">
              <MapPin className="size-4 text-primary" />
              <span className="max-w-[180px] truncate">
                {location ? location.label : 'All delivery areas'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-4">
          {/* Desktop filter sidebar */}
          <aside className="sticky top-24 hidden rounded-2xl border border-muted/50 bg-card p-5 shadow-sm lg:col-span-1 lg:block">
            <div className="mb-5 flex items-center gap-2 border-b border-muted pb-3">
              <Utensils className="size-4.5 text-primary" />
              <h2 className="text-base font-extrabold text-foreground font-heading">
                Refine Dishes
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
                          Filter Dishes
                        </SheetTitle>
                      </SheetHeader>
                      {filterPanel}
                    </SheetContent>
                  </Sheet>
                </div>

                <div className="hidden items-center gap-1.5 text-xs font-bold text-muted-foreground lg:flex">
                  {isLoading ? (
                    <span>Loading dishes…</span>
                  ) : (
                    <>
                      <span>Found</span>
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 font-black text-primary">
                        {total}
                      </span>
                      <span>{total === 1 ? 'dish' : 'dishes'}</span>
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
                <span className="text-[11px] font-bold text-muted-foreground/80">
                  Sort dishes:
                </span>
                <Select
                  value={sort}
                  onValueChange={handleSortChange}
                  disabled={isLoading}
                >
                  <SelectTrigger className="h-9 w-full rounded-lg border-muted-foreground/20 bg-background text-xs font-bold focus:ring-primary sm:w-[170px]">
                    <SelectValue placeholder="Sort dishes" />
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
            ) : items.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => (
                  <DishCard key={item._id} item={item} />
                ))}
              </div>
            ) : (
              <CatalogEmptyState
                title={
                  hasFilters
                    ? 'No dishes match these filters'
                    : 'No dishes available yet'
                }
                description={
                  hasFilters
                    ? 'Try removing a filter, widening the price range or searching for a different dish.'
                    : 'Approved restaurants have not published any available dishes yet. Check back soon.'
                }
                actionLabel={hasFilters ? 'Reset filters' : undefined}
                onAction={hasFilters ? resetFilters : undefined}
              />
            )}

            <CatalogPagination
              page={page}
              totalPages={totalPages}
              total={total}
              itemLabel={total === 1 ? 'dish' : 'dishes'}
              disabled={isLoading}
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
