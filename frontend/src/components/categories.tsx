import { useCallback, useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "./ui/button";

const CATEGORY_IMAGE_PATH = "/categories";

type Category = {
  id: string;
  name: string;
  image?: string;
};

const CATEGORIES: Category[] = [
  {
    id: "pizza",
    name: "Pizza",
    image: `${CATEGORY_IMAGE_PATH}/Stretchy Pepperoni Pizza on Wooden Board.webp`,
  },
  {
    id: "burgers",
    name: "Burgers",
    image: `${CATEGORY_IMAGE_PATH}/Classic Cheeseburger Category Icon.webp`,
  },
  {
    id: "pasta",
    name: "Pasta",
    image: `${CATEGORY_IMAGE_PATH}/Classic Tomato Basil Pasta.webp`,
  },
  {
    id: "desserts",
    name: "Desserts",
    image: `${CATEGORY_IMAGE_PATH}/Decadent Chocolate Cake Desserts.webp`,
  },
  {
    id: "drinks",
    name: "Drinks",
    image: `${CATEGORY_IMAGE_PATH}/Refreshing Drinks Trio.webp`,
  },
  {
    id: "healthy",
    name: "Healthy",
    image: `${CATEGORY_IMAGE_PATH}/Healthy Grilled Chicken Nourish Bowl.webp`,
  },
  {
    id: "north-indian",
    name: "North Indian",
    image: `${CATEGORY_IMAGE_PATH}/North Indian Thali Feast.webp`,
  },
  {
    id: "chinese",
    name: "Chinese",
    image: `${CATEGORY_IMAGE_PATH}/Chinese Takeout Feast.webp`,
  },
  {
    id: "dosa",
    name: "Dosa",
    image: `${CATEGORY_IMAGE_PATH}/Golden Dosa with Chutneys.webp`,
  },
  {
    id: "paratha",
    name: "Paratha",
    image: `${CATEGORY_IMAGE_PATH}/Golden Paratha with Yogurt and Pickle.webp`,
  },
  {
    id: "rolls",
    name: "Rolls",
    image: `${CATEGORY_IMAGE_PATH}/Golden Crispy Rolls with Dipping Sauce.webp`,
  },
  {
    id: "biryani",
    name: "Biryani",
    image: `${CATEGORY_IMAGE_PATH}/Copper Bowl Chicken Biryani.webp`,
  },
  {
    id: "sweets",
    name: "Sweets",
    image: `${CATEGORY_IMAGE_PATH}/Indian Mithai Sweets Platter.webp`,
  },
  {
    id: "salads",
    name: "Salads",
    image: `${CATEGORY_IMAGE_PATH}/Fresh Garden Salad.webp`,
  },
  {
    id: "ice-cream",
    name: "Ice Cream",
    image: `${CATEGORY_IMAGE_PATH}/Ice Cream Sundae with Fresh Garnishes.webp`,
  },
  {
    id: "pastry",
    name: "Pastry",
    image: `${CATEGORY_IMAGE_PATH}/Strawberry Kiwi Cream Pastry.webp`,
  },
];

export const Categories = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollAnimationRef = useRef<{ stop: () => void } | null>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;

    const maxScrollLeft = container.scrollWidth - container.clientWidth;
    const isOverflowing = maxScrollLeft > 1;

    setHasOverflow(isOverflowing);
    setCanScrollLeft(isOverflowing && container.scrollLeft > 1);
    setCanScrollRight(isOverflowing && container.scrollLeft < maxScrollLeft - 1);
  }, []);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    updateScrollState();

    const stopAnimation = () => scrollAnimationRef.current?.stop();

    // Re-check whenever the container or the viewport is resized so the
    // arrows only appear while the categories actually overflow.
    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(container);
    window.addEventListener("resize", updateScrollState);
    container.addEventListener("scroll", updateScrollState, { passive: true });
    container.addEventListener("pointerdown", stopAnimation);
    container.addEventListener("wheel", stopAnimation, { passive: true });
    container.addEventListener("touchstart", stopAnimation, { passive: true });

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateScrollState);
      container.removeEventListener("scroll", updateScrollState);
      container.removeEventListener("pointerdown", stopAnimation);
      container.removeEventListener("wheel", stopAnimation);
      container.removeEventListener("touchstart", stopAnimation);
      scrollAnimationRef.current?.stop();
    };
  }, [updateScrollState]);

  const scroll = (direction: "left" | "right") => {
    const container = scrollRef.current;
    if (!container) return;

    scrollAnimationRef.current?.stop();

    const maxScrollLeft = container.scrollWidth - container.clientWidth;
    const scrollAmount = container.clientWidth * 0.8;
    const target =
      direction === "left"
        ? Math.max(container.scrollLeft - scrollAmount, 0)
        : Math.min(container.scrollLeft + scrollAmount, maxScrollLeft);

    scrollAnimationRef.current = animate(container.scrollLeft, target, {
      duration: 0.55,
      ease: "easeInOut",
      onUpdate: (value) => {
        container.scrollLeft = value;
      },
      onComplete: updateScrollState,
    });
  };

  return (
    <section
      id="categories"
      className="container mx-auto px-4 pt-6 pb-0 md:pt-6 md:pb-0"
    >
      <div className="mb-5 md:mb-6">
        <div className="relative flex flex-col items-center text-center">
          <div className="flex items-center justify-center gap-3 md:gap-5">
            <span
              aria-hidden="true"
              className="h-0.5 w-12 rounded-full bg-gradient-to-r from-transparent to-primary/70 md:h-[3px] md:w-20 lg:w-24"
            />
            <h2 className="text-2xl font-bold font-heading text-foreground md:text-3xl">
              Explore Popular Cuisines
            </h2>
            <span
              aria-hidden="true"
              className="h-0.5 w-12 rounded-full bg-gradient-to-l from-transparent to-primary/70 md:h-[3px] md:w-20 lg:w-24"
            />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground md:text-base">
            From local favorites to global delights
          </p>

          {hasOverflow && (
            <div className="mt-3 flex items-center gap-2 md:absolute md:right-0 md:top-1/2 md:mt-0 md:-translate-y-1/2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => scroll("left")}
                disabled={!canScrollLeft}
                aria-label="Scroll categories left"
                className="rounded-full bg-background hover:bg-primary hover:text-white"
              >
                <ChevronLeft className="size-6" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => scroll("right")}
                disabled={!canScrollRight}
                aria-label="Scroll categories right"
                className="rounded-full bg-background hover:bg-primary hover:text-white"
              >
                <ChevronRight className="size-6" />
              </Button>
            </div>
          )}
        </div>
      </div>

      <div
        ref={scrollRef}
        className="grid grid-flow-col grid-rows-2 auto-cols-[80px] md:auto-cols-[160px] gap-4 md:gap-6 overflow-x-auto no-scrollbar pb-4"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {CATEGORIES.map((category) => (
          <Link
            key={category.id}
            to={`/menus?category=${encodeURIComponent(category.name)}`}
            className="rounded-xl"
          >
            {/* Desktop View */}
            <div className="hidden md:flex w-40 h-40 rounded-xl overflow-hidden bg-muted-soft items-center justify-center p-3">
              {category.image ? (
                <img
                  src={category.image}
                  alt={category.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-center text-sm font-semibold text-foreground">
                  {category.name}
                </span>
              )}
            </div>

            {/* Mobile View */}
            <div className="md:hidden flex size-20 rounded-full overflow-hidden bg-muted-soft items-center justify-center p-2">
              {category.image ? (
                <img
                  src={category.image}
                  alt={category.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-center text-[10px] font-semibold leading-tight text-foreground">
                  {category.name}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};
