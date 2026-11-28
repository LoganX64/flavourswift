import { useEffect, useRef } from "react";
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
    image: `${CATEGORY_IMAGE_PATH}/Stretchy Pepperoni Pizza on Wooden Board.png`,
  },
  {
    id: "burgers",
    name: "Burgers",
    image: `${CATEGORY_IMAGE_PATH}/Classic Cheeseburger Category Icon.png`,
  },
  {
    id: "pasta",
    name: "Pasta",
    image: `${CATEGORY_IMAGE_PATH}/Classic Tomato Basil Pasta.png`,
  },
  {
    id: "desserts",
    name: "Desserts",
    image: `${CATEGORY_IMAGE_PATH}/Decadent Chocolate Cake Desserts.png`,
  },
  {
    id: "drinks",
    name: "Drinks",
    image: `${CATEGORY_IMAGE_PATH}/Refreshing Drinks Trio.png`,
  },
  {
    id: "healthy",
    name: "Healthy",
    image: `${CATEGORY_IMAGE_PATH}/Healthy Grilled Chicken Nourish Bowl.png`,
  },
  {
    id: "north-indian",
    name: "North Indian",
    image: `${CATEGORY_IMAGE_PATH}/North Indian Thali Feast.png`,
  },
  {
    id: "chinese",
    name: "Chinese",
    image: `${CATEGORY_IMAGE_PATH}/Chinese Takeout Feast.png`,
  },
  {
    id: "dosa",
    name: "Dosa",
    image: `${CATEGORY_IMAGE_PATH}/Golden Dosa with Chutneys.png`,
  },
  {
    id: "paratha",
    name: "Paratha",
    image: `${CATEGORY_IMAGE_PATH}/Golden Paratha with Yogurt and Pickle.png`,
  },
  {
    id: "rolls",
    name: "Rolls",
    image: `${CATEGORY_IMAGE_PATH}/Golden Crispy Rolls with Dipping Sauce.png`,
  },
  {
    id: "biryani",
    name: "Biryani",
    image: `${CATEGORY_IMAGE_PATH}/Copper Bowl Chicken Biryani.png`,
  },
  {
    id: "sweets",
    name: "Sweets",
    image: `${CATEGORY_IMAGE_PATH}/Indian Mithai Sweets Platter.png`,
  },
  {
    id: "salads",
    name: "Salads",
    image: `${CATEGORY_IMAGE_PATH}/Fresh Garden Salad.png`,
  },
  {
    id: "ice-cream",
    name: "Ice Cream",
    image: `${CATEGORY_IMAGE_PATH}/Ice Cream Sundae with Fresh Garnishes.png`,
  },
  {
    id: "pastry",
    name: "Pastry",
    image: `${CATEGORY_IMAGE_PATH}/Strawberry Kiwi Cream Pastry.png`,
  },
];

export const Categories = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollAnimationRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    return () => scrollAnimationRef.current?.stop();
  }, []);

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
    });
  };

  return (
    <section
      id="categories"
      className="container mx-auto px-4 pt-6 pb-0 md:pt-6 md:pb-0"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground">
            Quick Categories
          </h2>
          <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
            Pick Your Taste
          </p>
        </div>
        <div className="hidden md:flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll("left")}
            aria-label="Scroll categories left"
            className="rounded-full bg-background hover:bg-primary hover:text-white"
          >
            <ChevronLeft className="size-6" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll("right")}
            aria-label="Scroll categories right"
            className="rounded-full bg-background hover:bg-primary hover:text-white"
          >
            <ChevronRight className="size-6" />
          </Button>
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
