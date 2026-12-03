import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { CATEGORIES } from "@/utils/categories";
import { Button } from "./ui/button";
import {
  createFadeUpVariants,
  createStaggerVariants,
  HOME_EASE,
  HOME_VIEWPORT,
  STATIC_REVEAL_VARIANTS,
} from "@/utils/home-motion";

const HEADER_VARIANTS = createFadeUpVariants(18, 0.45);
const GRID_STAGGER = createStaggerVariants(0.03, 0.05);
const TILE_VARIANTS = {
  hidden: { opacity: 0, y: 14, scale: 0.96 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.35, ease: HOME_EASE },
  },
};

export const Categories = () => {
  const shouldReduceMotion = useReducedMotion();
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
    setCanScrollRight(
      isOverflowing && container.scrollLeft < maxScrollLeft - 1,
    );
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

  const headerVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : HEADER_VARIANTS;
  const tileVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : TILE_VARIANTS;

  return (
    <section
      id="categories"
      className="container mx-auto px-4 pt-6 pb-0 md:pt-6 md:pb-0"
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
              Explore Popular Cuisines
            </h2>
            <span
              aria-hidden="true"
              className="h-0.5 w-12 rounded-full bg-linear-to-l from-transparent to-primary/70 md:h-0.75 md:w-20 lg:w-24"
            />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground md:text-base">
            From local favorites to global delights
          </p>

          {hasOverflow && (
            <div className="mt-3 hidden items-center gap-2 md:absolute md:right-0 md:top-1/2 md:mt-0 md:flex md:-translate-y-1/2">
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
      </motion.div>

      <motion.div
        ref={scrollRef}
        initial={shouldReduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={HOME_VIEWPORT}
        variants={GRID_STAGGER}
        className="grid grid-flow-col grid-rows-2 auto-cols-[80px] md:auto-cols-[160px] gap-4 md:gap-6 overflow-x-auto no-scrollbar pb-4"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {CATEGORIES.map((category) => (
          <motion.div
            key={category.id}
            variants={tileVariants}
            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl"
          >
            <Link
              to={`/menus?category=${encodeURIComponent(category.name)}`}
              className="block rounded-xl"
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
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
};
