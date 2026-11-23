import { useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import pizzaImg from "@/assets/pizza.png";
import burgerImg from "@/assets/burger.png";
import pastaImg from "@/assets/pasta.png";
import dessertImg from "@/assets/dessert.png";
import drinksImg from "@/assets/drinks.png";
import healthyImg from "@/assets/healthy.png";

const CATEGORIES = [
  { id: "pizza", name: "Pizza", image: pizzaImg },
  { id: "burgers", name: "Burgers", image: burgerImg },
  { id: "pasta", name: "Pasta", image: pastaImg },
  { id: "desserts", name: "Desserts", image: dessertImg },
  { id: "drinks", name: "Drinks", image: drinksImg },
  { id: "healthy", name: "Healthy", image: healthyImg },
];

export const Categories = () => {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const infiniteCategories = [...CATEGORIES, ...CATEGORIES, ...CATEGORIES];
  const isScrollingRef = useRef(false);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleScroll = () => {
    if (!scrollRef.current || isScrollingRef.current) return;
    const { scrollLeft, scrollWidth } = scrollRef.current;
    const singleSetWidth = scrollWidth / 3;

    // Jump to middle set if scrolled too far left or right
    if (scrollLeft <= 0.5) {
      scrollRef.current.scrollLeft = singleSetWidth;
    } else if (scrollLeft >= singleSetWidth * 2 - 0.5) {
      scrollRef.current.scrollLeft = singleSetWidth;
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      const singleSetWidth = scrollRef.current.scrollWidth / 3;
      scrollRef.current.scrollLeft = singleSetWidth;
    }
  }, []);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      isScrollingRef.current = true;
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollAmount = clientWidth * 0.8;
      const scrollTo = direction === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount;

      scrollRef.current.scrollTo({ left: scrollTo, behavior: "smooth" });

      // Re-enable handleScroll after the smooth animation is likely to be finished
      scrollTimeoutRef.current = setTimeout(() => {
        isScrollingRef.current = false;
        handleScroll(); // Check if we need to jump after animation
      }, 600);
    }
  };

  return (
    <section id="categories" className="container mx-auto px-4 pt-6 pb-0 md:pt-6 md:pb-0 relative group">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground">
            Quick Categories
          </h2>
          <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
            Category shortcuts
          </p>
        </div>
        <Button
          onClick={() => navigate("/menus")}
          variant="ghost"
          className="text-primary hover:text-primary-hover font-bold flex items-center gap-1 p-0 h-auto hover:bg-transparent underline underline-offset-4 decoration-2"
        >
          See All <ArrowRight className="size-4" />
        </Button>
      </div>

      <div className="relative">
        {/* Desktop Navigation Buttons - Floating over cards */}
        <div className="hidden md:block">
          <div className="absolute left-[-20px] top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="outline"
              size="icon"
              onClick={() => scroll("left")}
              className="rounded-full shadow-lg bg-background hover:bg-primary hover:text-white border-muted"
            >
              <ChevronLeft className="size-6" />
            </Button>
          </div>
          <div className="absolute right-[-20px] top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="outline"
              size="icon"
              onClick={() => scroll("right")}
              className="rounded-full shadow-lg bg-background hover:bg-primary hover:text-white border-muted"
            >
              <ChevronRight className="size-6" />
            </Button>
          </div>
        </div>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex gap-4 md:gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-4"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {infiniteCategories.map((category, index) => (
            <div
              key={`${category.id}-${index}`}
              onClick={() => navigate(`/menus?category=${encodeURIComponent(category.name)}`)}
              className="flex-none snap-start cursor-pointer group/item"
            >
              {/* Desktop View: Rectangular Card with Overlay */}
              <div className="hidden md:block w-[240px] h-[160px] relative rounded-xl overflow-hidden shadow-sm group-hover/item:shadow-xl transition-all duration-300">
                <img
                  src={category.image}
                  alt={category.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover/item:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
                <span className="absolute bottom-4 left-4 text-white font-bold text-lg">
                  {category.name}
                </span>
              </div>

              {/* Mobile View: Circular Image with Text Below */}
              <div className="md:hidden flex flex-col items-center gap-2">
                <div className="size-20 rounded-full overflow-hidden shadow-sm border border-muted-soft bg-muted-soft">
                  <img
                    src={category.image}
                    alt={category.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide text-center">
                  {category.name}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

