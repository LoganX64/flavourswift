import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  ChevronLeft,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DishCard } from "@/components/catalog/dish-card";
import {
  CatalogEmptyState,
  CatalogErrorState,
  CatalogGridSkeleton,
} from "@/components/catalog/catalog-states";
import { CatalogPagination } from "@/components/catalog/catalog-pagination";
import {
  FilterCheckbox,
  FilterChip,
  FilterSection,
  PriceRangeFilter,
} from "@/components/catalog/filters";
import { useMenuCatalog } from "@/hooks/useMenuCatalog";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatCurrency } from "@/utils/catalog";
import { parseOptionalNumber, parsePageParam } from "@/utils/query-params";
import type { PublicMenuSort } from "@/api/menu.api";

// 8 fills two complete rows on the 4-column desktop grid.
const PAGE_SIZE = 8;
const DEFAULT_SORT: PublicMenuSort = "newest";
const SORT_OPTIONS: { value: PublicMenuSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "name", label: "Name A–Z" },
];

/** Fade used by loading, error and empty panels. */
const PANEL_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.2, ease: "easeOut" } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: "easeInOut" } },
};

/** Staggered grid entrance for a freshly filtered result set. */
const GRID_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: 0.15, staggerChildren: 0.05, delayChildren: 0.02 },
  },
  exit: { opacity: 0, transition: { duration: 0.15, ease: "easeIn" } },
};

const CARD_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.15 } },
};

const STATIC_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0 } },
  exit: { opacity: 0, transition: { duration: 0 } },
};

function readSort(value: string | null): PublicMenuSort {
  return SORT_OPTIONS.some((option) => option.value === value)
    ? (value as PublicMenuSort)
    : DEFAULT_SORT;
}

export function MenusPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const shouldReduceMotion = useReducedMotion();
  const panelVariants = shouldReduceMotion ? STATIC_VARIANTS : PANEL_VARIANTS;
  const gridVariants = shouldReduceMotion ? STATIC_VARIANTS : GRID_VARIANTS;
  const cardVariants = shouldReduceMotion ? STATIC_VARIANTS : CARD_VARIANTS;

  const searchValue = searchParams.get("search") ?? "";
  const debouncedSearch = useDebouncedValue(searchValue.trim(), 350);
  const category = searchParams.get("category") ?? "";
  const vegParam = searchParams.get("veg");
  const veg =
    vegParam === "true" ? true : vegParam === "false" ? false : undefined;

  const urlMinPrice = searchParams.get("minPrice") ?? "";
  const urlMaxPrice = searchParams.get("maxPrice") ?? "";
  const minPrice = parseOptionalNumber(urlMinPrice);
  const maxPrice = parseOptionalNumber(urlMaxPrice);
  const validPriceRange =
    minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice;
  const sort = readSort(searchParams.get("sort"));
  const page = parsePageParam(searchParams.get("page"));

  const {
    items,
    facets,
    total,
    lastTotal,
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

  // Keep the previous count visible while a filter request is in flight so the
  // label never collapses into a loading placeholder.
  const displayTotal = isLoading ? lastTotal : total;

  const updateParams = (
    mutate: (params: URLSearchParams) => void,
    options: { replace?: boolean; resetPage?: boolean } = {},
  ) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        mutate(next);
        if (options.resetPage) next.delete("page");
        return next;
      },
      { replace: options.replace ?? false },
    );
  };

  const handleSearchChange = (value: string) => {
    updateParams(
      (params) => {
        if (value) params.set("search", value);
        else params.delete("search");
      },
      { replace: true, resetPage: true },
    );
  };

  const toggleCategory = (nextCategory: string) => {
    updateParams(
      (params) => {
        if (category === nextCategory) params.delete("category");
        else params.set("category", nextCategory);
      },
      { resetPage: true },
    );
  };

  const setVegFilter = (value: boolean | null) => {
    updateParams(
      (params) => {
        if (value === null) params.delete("veg");
        else params.set("veg", String(value));
      },
      { resetPage: true },
    );
  };

  const applyPriceRange = (
    nextMin: number | undefined,
    nextMax: number | undefined,
  ) => {
    updateParams(
      (params) => {
        if (nextMin === undefined) params.delete("minPrice");
        else params.set("minPrice", String(nextMin));

        if (nextMax === undefined) params.delete("maxPrice");
        else params.set("maxPrice", String(nextMax));
      },
      { resetPage: true },
    );
  };

  const handleSortChange = (value: string) => {
    updateParams(
      (params) => {
        if (value === DEFAULT_SORT) params.delete("sort");
        else params.set("sort", value);
      },
      { resetPage: true },
    );
  };

  const handlePageChange = (nextPage: number) => {
    updateParams(
      (params) => {
        if (nextPage > 1) params.set("page", String(nextPage));
        else params.delete("page");
      },
      { resetPage: false },
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetFilters = () => {
    updateParams(
      (params) => {
        [
          "search",
          "category",
          "veg",
          "minPrice",
          "maxPrice",
          "sort",
          "page",
        ].forEach((key) => params.delete(key));
      },
      { replace: true },
    );
  };

  const activeFilters: { key: string; label: string; remove: () => void }[] =
    [];

  if (searchValue.trim()) {
    activeFilters.push({
      key: "search",
      label: `Search: "${searchValue.trim()}"`,
      remove: () => handleSearchChange(""),
    });
  }

  if (category) {
    activeFilters.push({
      key: "category",
      label: category,
      remove: () => toggleCategory(category),
    });
  }

  if (veg !== undefined) {
    activeFilters.push({
      key: "veg",
      label: veg ? "Veg only" : "Non-veg only",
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
      key: "price",
      label: priceLabel,
      remove: () => applyPriceRange(undefined, undefined),
    });
  }

  const priceKey = `${urlMinPrice}:${urlMaxPrice}`;

  const filterPanel = (
    <div className="flex flex-col gap-4">
      <FilterSection title="Search" compact className="border-t-0 pt-0">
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

      <FilterSection title="Dietary" compact>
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
        compact
        action={
          category ? (
            <Button
              type="button"
              variant="link"
              onClick={() =>
                updateParams((params) => params.delete("category"), {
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
          <div className="flex max-h-35 flex-col gap-2 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
              ? "Loading categories…"
              : "No menu categories available yet."}
          </p>
        )}
      </FilterSection>

      <FilterSection title="Price Range" compact>
        <PriceRangeFilter
          key={priceKey}
          initialMin={urlMinPrice}
          initialMax={urlMaxPrice}
          bounds={facets.priceRange}
          disabled={isLoading}
          onApply={applyPriceRange}
        />
      </FilterSection>

      <div className="border-t pt-3">
        <Button
          type="button"
          onClick={resetFilters}
          variant="outline"
          className="h-8 w-full gap-1.5 border-destructive/20 text-xs font-bold text-destructive hover:bg-destructive/10"
        >
          <RotateCcw className="size-3.5" />
          Reset Filters
        </Button>
      </div>
    </div>
  );

  const hasFilters = activeFilters.length > 0;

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
              Food Catalog
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground font-heading md:text-4xl">
              Discover Your Next Favorite
            </h1>
            <p className="text-xs font-semibold text-muted-foreground/90 md:text-sm">
              Explore delicious meals from trusted restaurants and find the
              perfect bite by category, dietary preference, or price.
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)] 2xl:grid-cols-[260px_minmax(0,1fr)]">
          {/* Desktop filter sidebar */}
          <aside className="sticky top-24 hidden rounded-2xl bg-card p-4 shadow-sm lg:block">
            <div className="mb-4 flex items-center gap-2 border-b border-muted pb-2.5">
              <Utensils className="size-4.5 text-primary" />
              <h2 className="text-base font-extrabold text-foreground font-heading">
                Refine Dishes
              </h2>
            </div>
            {filterPanel}
          </aside>

          <div className="flex flex-col gap-6">
            {/* Toolbar + active filters */}
            <div className="flex flex-col gap-3 rounded-xl bg-card p-3 shadow-sm">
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
                            Filter Dishes
                          </DialogTitle>
                          <DialogDescription className="sr-only">
                            Filter dishes by search, dietary preference,
                            category and price.
                          </DialogDescription>
                        </DialogHeader>
                        {filterPanel}
                      </DialogContent>
                    </Dialog>
                  </div>

                  <div className="hidden items-center gap-1.5 text-xs font-bold text-muted-foreground lg:flex">
                    <span>Found</span>
                    <span className="inline-flex min-w-10 justify-center rounded-md bg-primary/10 px-2 py-0.5 font-black tabular-nums text-primary">
                      {displayTotal ?? "—"}
                    </span>
                    <span>{displayTotal === 1 ? "dish" : "dishes"}</span>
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
                    Sort dishes:
                  </span>
                  <Select
                    value={sort}
                    onValueChange={handleSortChange}
                    disabled={isLoading}
                  >
                    <SelectTrigger className="h-9 w-full rounded-lg border-muted-foreground/20 bg-background text-xs font-bold focus:ring-primary sm:w-42.5">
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
              ) : items.length > 0 ? (
                <motion.div
                  key="results"
                  variants={gridVariants}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                >
                  {items.map((item) => (
                    <motion.div key={item._id} variants={cardVariants}>
                      <DishCard item={item} />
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
                        ? "No dishes match these filters"
                        : "No dishes available yet"
                    }
                    description={
                      hasFilters
                        ? "Try removing a filter, widening the price range or searching for a different dish."
                        : "Approved restaurants have not published any available dishes yet. Check back soon."
                    }
                    actionLabel={hasFilters ? "Reset filters" : undefined}
                    onAction={hasFilters ? resetFilters : undefined}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <CatalogPagination
              page={page}
              totalPages={totalPages}
              total={total}
              itemLabel={total === 1 ? "dish" : "dishes"}
              disabled={isLoading}
              className="shadow-sm"
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
