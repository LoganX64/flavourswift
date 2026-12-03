import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  MapPin,
  Search,
  ShieldCheck,
  Smile,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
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
import {
  createFadeUpVariants,
  createStaggerVariants,
  HOME_EASE,
  HOME_VIEWPORT,
  STATIC_REVEAL_VARIANTS,
} from "@/utils/home-motion";

const HERO_STAGGER = createStaggerVariants(0.08, 0.04);
const HERO_ITEM = createFadeUpVariants(18, 0.48);
const TRUST_LIST = createStaggerVariants(0.07, 0.06);
const TRUST_ITEM = createFadeUpVariants(10, 0.35);

const PINCODE_PATTERN = /^[A-Za-z0-9 -]{3,10}$/;

const HERO_IMAGE = "/assets/steaming-biryani-feast.webp";

const TRUST_ITEMS: Array<{
  icon: LucideIcon;
  label: string;
  iconClassName: string;
}> = [
  {
    icon: Zap,
    label: "Fast Delivery",
    iconClassName: "fill-primary text-primary",
  },
  {
    icon: ShieldCheck,
    label: "Secure Payments",
    iconClassName: "fill-emerald-500 text-white",
  },
  {
    icon: Smile,
    label: "Great Taste",
    iconClassName: "fill-amber-400 text-amber-500",
  },
];

export const HeroSection = () => {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { location, setLocation, clearLocation } = useDeliveryLocation();

  const itemVariants = shouldReduceMotion ? STATIC_REVEAL_VARIANTS : HERO_ITEM;
  const trustItemVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : TRUST_ITEM;

  const [search, setSearch] = useState("");
  const [locationOpen, setLocationOpen] = useState(false);
  const [pincodeDraft, setPincodeDraft] = useState("");
  const [locationError, setLocationError] = useState<string | null>(null);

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
    <section className="relative">
      {/* Mobile Version - Hidden on Desktop */}
      <motion.div
        initial={shouldReduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={HOME_VIEWPORT}
        variants={HERO_STAGGER}
        className="container mx-auto mt-4 flex flex-col gap-4 px-4 pt-2 pb-2 md:hidden"
      >
        <motion.button
          variants={itemVariants}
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
        </motion.button>

        <motion.form
          variants={itemVariants}
          onSubmit={handleSearchSubmit}
          className="relative"
        >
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
        </motion.form>
      </motion.div>

      {/* Desktop Version - Hidden on Mobile */}
      <div className="relative hidden overflow-hidden bg-[#FFF6EC] md:-mt-16 md:block md:pt-16">
        <div className="relative z-10 container mx-auto px-4 pt-8 pb-20 md:px-8 lg:pt-10 lg:pb-24">
          <motion.div
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={HOME_VIEWPORT}
            variants={HERO_STAGGER}
            className="flex max-w-[58%] flex-col gap-4 lg:max-w-[52%] lg:gap-5 xl:max-w-[50%]"
          >
            <motion.div variants={itemVariants} className="flex flex-col gap-3">
              <h1 className="text-[2.75rem] font-bold leading-[1.02] tracking-[-0.035em] text-foreground lg:text-[3rem] xl:text-[3.25rem]">
                Delicious Food,
                <br />
                <span className="text-primary">
                  <span className="relative inline-block">
                    <span className="relative inline-block">
                      Deli
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 100 18"
                        preserveAspectRatio="none"
                        className="absolute -bottom-3 left-0 h-4.5 w-full text-[#F97316]"
                      >
                        <motion.path
                          d="M 2 18 C 35 7, 75 5, 110 15"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                          initial={
                            shouldReduceMotion
                              ? false
                              : { pathLength: 0, opacity: 0 }
                          }
                          whileInView={{ pathLength: 1, opacity: 1 }}
                          viewport={HOME_VIEWPORT}
                          transition={{
                            pathLength: {
                              duration: 0.6,
                              delay: 0.28,
                              ease: HOME_EASE,
                            },
                            opacity: { duration: 0.15, delay: 0.28 },
                          }}
                        />
                      </svg>
                    </span>
                    vered
                  </span>{" "}
                  Fast
                </span>
              </h1>

              <p className="mt-2 max-w-md text-base leading-relaxed text-muted-foreground lg:mt-3 lg:text-lg">
                Order from your favorite restaurants and get it delivered to
                your doorstep in no time.
              </p>
            </motion.div>

            <motion.form
              variants={itemVariants}
              onSubmit={handleSearchSubmit}
              className="w-full max-w-140"
            >
              <div className="flex flex-col gap-2 rounded-2xl bg-card p-2 shadow-[0_10px_28px_-20px_rgba(120,53,15,0.35)] ring-1 ring-black/5 lg:flex-row lg:items-center lg:gap-1 lg:rounded-full lg:p-1 lg:pl-4">
                <div className="relative min-w-0 flex-1">
                  <Search
                    aria-hidden="true"
                    className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search for dishes..."
                    aria-label="Search dishes"
                    className="h-10 border-0 bg-transparent pl-9 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>

                <div className="hidden h-6 w-px shrink-0 bg-border lg:block" />

                <button
                  type="button"
                  onClick={openLocationDialog}
                  aria-label="Change delivery location"
                  className="flex h-10 min-w-0 items-center gap-2 rounded-xl px-3 text-left transition-colors hover:bg-primary/5 lg:rounded-full"
                >
                  <MapPin
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground lg:max-w-30">
                    {location ? location.label : "Delivery location"}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                </button>

                <Button
                  type="submit"
                  className="h-10 shrink-0 rounded-xl px-5 font-bold lg:rounded-full lg:px-6"
                >
                  Find Food
                </Button>
              </div>
            </motion.form>

            <motion.ul
              variants={TRUST_LIST}
              className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:gap-x-6"
            >
              {TRUST_ITEMS.map(({ icon: Icon, label, iconClassName }) => (
                <motion.li
                  key={label}
                  variants={trustItemVariants}
                  className="inline-flex items-center gap-2 text-xs font-medium text-foreground/80"
                >
                  <Icon
                    aria-hidden="true"
                    className={`size-4.5 ${iconClassName}`}
                  />
                  {label}
                </motion.li>
              ))}
            </motion.ul>
          </motion.div>
        </div>

        {/* Food image bleeding into the cream background */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.04 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={HOME_VIEWPORT}
          transition={{ duration: 0.65, ease: HOME_EASE }}
          className="pointer-events-none absolute inset-y-0 right-0 w-[58%] lg:w-[54%]"
        >
          <img
            src={HERO_IMAGE}
            alt="Steaming biryani feast on a rustic table"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="size-full object-cover object-[70%_center] mix-blend-multiply"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#FFF6EC_0%,rgba(255,246,236,0.5)_28%,rgba(255,246,236,0)_62%)]" />
        </motion.div>

        {/* White wave transitioning into the next section */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 z-20 h-7 w-full fill-background lg:h-7"
        >
          <path d="M0,70 C240,100 520,100 760,82 C1000,66 1220,62 1440,72 L1440,100 L0,100 Z" />
        </svg>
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
