import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import {
  ChevronDown,
  CreditCard,
  MapPin,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { useDeliveryLocation } from "@/hooks/useDeliveryLocation";

const PINCODE_PATTERN = /^[A-Za-z0-9 -]{3,10}$/;

const HERO_IMAGES: Array<{ src: string; alt: string; scaleClass?: string }> = [
  {
    src: "/assets/indian-food-thali-on-transparent-background.webp",
    alt: "Indian food thali",
    scaleClass: "scale-[1.2]",
  },
  {
    src: "/assets/roasted-chicken-dinner-platter-delicious-feast.webp",
    alt: "Roasted chicken platter",
  },
  {
    src: "/assets/delicious-korean-fried-chicken-with-sesame-seeds-green-onions.webp",
    alt: "Korean fried chicken with sesame seeds and green onions",
  },
  {
    src: "/assets/delicious-sesame-chicken-wings-platter.webp",
    alt: "Sesame chicken wings platter",
  },
];

const HERO_IMAGE_VARIANTS: Variants = {
  center: { scale: 1, rotateY: 0, opacity: 1, filter: "blur(0px)", zIndex: 20 },
  hidden: {
    scale: 0.72,
    rotateY: 35,
    opacity: 0,
    filter: "blur(16px)",
    zIndex: 10,
  },
};

const HERO_IMAGE_TRANSITION = {
  scale: { type: "spring", stiffness: 60, damping: 20, mass: 1 },
  rotateY: { type: "spring", stiffness: 60, damping: 20, mass: 1 },
  opacity: { duration: 1, ease: "easeInOut" },
  filter: { duration: 1, ease: "easeInOut" },
} as const;

export const HeroSection = () => {
  const navigate = useNavigate();
  const { location, setLocation, clearLocation } = useDeliveryLocation();

  const [search, setSearch] = useState("");
  const [locationOpen, setLocationOpen] = useState(false);
  const [pincodeDraft, setPincodeDraft] = useState("");
  const [locationError, setLocationError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) return;

    const timer = window.setInterval(() => {
      setActiveImage((index) => (index + 1) % HERO_IMAGES.length);
    }, 4000);

    return () => window.clearInterval(timer);
  }, [shouldReduceMotion]);

  const openLocationDialog = () => {
    setPincodeDraft(location?.pincode ?? "");
    setLocationError(null);
    setLocationOpen(true);
  };

  const savePincode = () => {
    const pincode = pincodeDraft.trim();

    if (!pincode) {
      clearLocation();
      setLocationOpen(false);
      return;
    }

    if (!PINCODE_PATTERN.test(pincode)) {
      setLocationError("Enter a valid pincode (3–10 letters or numbers).");
      return;
    }

    setLocation(pincode);
    setLocationOpen(false);
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = search.trim();
    if (query) {
      navigate(`/menus?search=${encodeURIComponent(query)}`);
      return;
    }

    document
      .getElementById("restaurants")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="container mx-auto px-4 mt-4 md:mt-4">
      {/* Mobile Version - Hidden on Desktop */}
      <div className="flex flex-col gap-4 pt-2 pb-2 md:hidden">
        <button
          type="button"
          onClick={openLocationDialog}
          className="flex items-center gap-3 px-1 text-left"
        >
          <MapPin className="size-5 text-primary" />
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase leading-none mb-1">
              Delivering to
            </span>
            <div className="flex items-center gap-1">
              <span className="text-xl font-bold text-foreground tracking-tight leading-tight">
                {location ? location.label : "Set delivery location"}
              </span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </div>
          </div>
        </button>

        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search for restaurants, dishes"
            aria-label="Search dishes"
            className="pl-12 pr-28 h-12 bg-muted border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-sm rounded-xl placeholder:text-muted-foreground/60 shadow-none"
          />
          <Button
            type="submit"
            size="sm"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 font-bold"
          >
            Find Food
          </Button>
        </form>
      </div>

      {/* Desktop Version - Hidden on Mobile */}
      <div className="hidden md:grid relative w-full grid-cols-2 items-center py-10 lg:py-16">
        {/* Text & Search - Left */}
        <div className="relative z-10 flex flex-col gap-6">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="size-3.5" />
            Multi-restaurant ordering
          </div>

          <div className="flex flex-col gap-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl lg:leading-[1.1]">
              Discover your next <span className="text-primary">craving</span>
            </h1>
            <p className="max-w-md text-base text-muted-foreground lg:text-lg">
              Fresh ingredients, bold flavors, and unforgettable meals await.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="max-w-xl">
            <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-lg shadow-primary/5 transition-shadow focus-within:shadow-xl lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search for dishes..."
                  aria-label="Search dishes"
                  className="h-11 border-0 bg-transparent pl-10 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </div>

              <div className="hidden h-8 w-px bg-border lg:block" />

              <button
                type="button"
                onClick={openLocationDialog}
                className="flex h-11 items-center gap-2 rounded-xl px-3 text-left transition-colors hover:bg-muted/60"
              >
                <MapPin className="size-4 shrink-0 text-primary" />
                <span className="truncate text-sm font-medium text-foreground">
                  {location ? location.label : "Select location"}
                </span>
                <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground lg:ml-1" />
              </button>

              <Button
                type="submit"
                className="h-11 shrink-0 rounded-xl px-6 font-semibold"
              >
                Find Food
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="size-4 text-primary" />
              Multi-restaurant cart
            </span>
            <span className="inline-flex items-center gap-2">
              <CreditCard className="size-4 text-primary" />
              One secure checkout
            </span>
            <span className="inline-flex items-center gap-2">
              <Truck className="size-4 text-primary" />
              Order tracking
            </span>
          </div>
        </div>

        {/* Food Showcase - Right */}
        <div className="relative flex h-full items-center justify-center">
          <div className="relative aspect-square w-full max-w-75 perspective-[1400px] lg:max-w-105 xl:max-w-115">
            {HERO_IMAGES.map((image, index) => {
              const isActive = index === activeImage;

              return (
                <motion.div
                  key={image.src}
                  initial={false}
                  animate={isActive ? "center" : "hidden"}
                  variants={HERO_IMAGE_VARIANTS}
                  transition={
                    shouldReduceMotion ? { duration: 0 } : HERO_IMAGE_TRANSITION
                  }
                  aria-hidden={!isActive}
                  className="absolute inset-0"
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    loading={isActive ? "eager" : "lazy"}
                    fetchPriority={isActive ? "high" : "low"}
                    decoding="async"
                    className={`size-full object-contain drop-shadow-2xl ${image.scaleClass ?? ""}`}
                  />
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      <Dialog open={locationOpen} onOpenChange={setLocationOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delivery location</DialogTitle>
            <DialogDescription>
              Enter a delivery pincode to filter restaurant discovery. You can
              browse without setting one.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="hero-pincode">Pincode</Label>
            <Input
              id="hero-pincode"
              value={pincodeDraft}
              onChange={(event) => {
                setPincodeDraft(event.target.value);
                setLocationError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  savePincode();
                }
              }}
              placeholder="e.g. 110001"
              autoFocus
            />
            {locationError ? (
              <p className="text-xs font-semibold text-destructive">
                {locationError}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                This is used for browsing only. Checkout uses a saved address.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                clearLocation();
                setLocationOpen(false);
              }}
            >
              Clear
            </Button>
            <Button type="button" onClick={savePincode}>
              Save location
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};
