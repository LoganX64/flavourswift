import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Search } from "lucide-react";
import {
  createFadeUpVariants,
  createStaggerVariants,
  HOME_EASE,
  HOME_VIEWPORT,
  STATIC_REVEAL_VARIANTS,
} from "@/utils/home-motion";

const PROMO_STAGGER = createStaggerVariants(0.08, 0.08);
const PROMO_ITEM = createFadeUpVariants(18, 0.45);
const PHONE_VARIANTS = {
  hidden: { opacity: 0, y: 32 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: HOME_EASE },
  },
};
const BURST_VARIANTS = {
  hidden: { opacity: 0, scale: 0.72 },
  show: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.42, delay: 0.24, ease: HOME_EASE },
  },
};

const PHONE_CATEGORIES = [
  {
    name: "Pastry",
    image: "/categories/Strawberry Kiwi Cream Pastry.webp",
  },
  {
    name: "Chinese",
    image: "/categories/Chinese Takeout Feast.webp",
  },
  {
    name: "Pasta",
    image: "/categories/Classic Tomato Basil Pasta.webp",
  },
] as const;

const AppleLogo = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    focusable="false"
    className={className}
  >
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
  </svg>
);

const GooglePlayLogo = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    focusable="false"
    className={className}
  >
    <path
      fill="#00D2FF"
      d="M3.61 1.81 13.79 12 3.61 22.19a1.57 1.57 0 0 1-.61-1.24V3.05c0-.48.21-.9.61-1.24Z"
    />
    <path
      fill="#FFD400"
      d="M17.05 15.26 13.79 12 3.61 22.19c.44.47 1.16.51 1.68.22l11.76-6.68c.35-.2.35-.9 0-1.1Z"
    />
    <path
      fill="#FF3A44"
      d="M17.05 8.74 13.79 12 3.61 1.81c.44-.47 1.16-.51 1.68-.22l11.76 6.68c.35.2.35.9 0 1.1Z"
    />
    <path
      fill="#00E676"
      d="m20.81 10.24-3.76-2.14L13.79 12l3.26 3.26 3.76-2.14c1.12-.64 1.12-2.24 0-2.88Z"
    />
  </svg>
);

interface StoreBadgeProps {
  href: string;
  label: string;
  eyebrow: string;
  name: string;
  icon: ReactNode;
}

function StoreBadge({ href, label, eyebrow, name, icon }: StoreBadgeProps) {
  return (
    <a
      href={href}
      aria-label={label}
      title="FlavorSwift mobile app coming soon"
      className="group flex h-12 items-center gap-2.5 rounded-lg bg-neutral-950 px-4 text-white shadow-sm ring-1 ring-black/10 transition-transform duration-200 hover:-translate-y-0.5 hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF4E8]"
    >
      <span className="shrink-0">{icon}</span>
      <span className="flex flex-col items-start">
        <span className="text-[8.5px] font-medium leading-none tracking-[0.04em] text-white/80">
          {eyebrow}
        </span>
        <span className="mt-1 text-[15px] font-semibold leading-none tracking-tight">
          {name}
        </span>
      </span>
    </a>
  );
}

/**
 * Clean mobile app promo screen matching the reference phone showcase:
 * branded header, search bar, 4 category items, and first-order pizza banner.
 */
function PhoneHomePreview() {
  return (
    <div className="relative flex h-full w-full flex-col bg-white px-4 pt-9 font-sans">
      <div className="flex items-center justify-center gap-1.5">
        <img
          src="/assets/flavorswift-icon.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="h-5 w-auto shrink-0 object-contain"
        />
        <span className="text-[19px] font-extrabold tracking-tight text-neutral-900">
          Flavor<span className="text-[#F97316]">Swift</span>
        </span>
      </div>

      <div className="mt-4 flex h-10 items-center gap-2.5 rounded-full border border-neutral-200/80 bg-white px-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
        <Search className="size-4 shrink-0 text-neutral-400" />
        <span className="truncate text-[11.5px] text-neutral-500">
          Search for restaurants...
        </span>
      </div>

      <div className="mt-5 grid grid-cols-4 items-end gap-2 text-center">
        {PHONE_CATEGORIES.map((category) => (
          <div key={category.name} className="flex h-16 items-end justify-center">
            <img
              src={category.image}
              alt=""
              loading="lazy"
              decoding="async"
              className="max-h-full w-full object-contain object-bottom"
            />
          </div>
        ))}

        <div className="flex h-16 flex-col items-center justify-end gap-1.5">
          <div className="flex size-11 items-center justify-center gap-1 rounded-full bg-[#FFEFE2]">
            <span className="size-1.5 rounded-full bg-[#F97316]" />
            <span className="size-2 rounded-full bg-[#F97316]" />
            <span className="size-1.5 rounded-full bg-[#F97316]" />
          </div>
          <span className="text-[10.5px] font-medium leading-none text-neutral-800">
            More
          </span>
        </div>
      </div>

      <div className="relative mt-5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#FFE8A6] via-[#FFD878] to-[#FFC34D] p-3.5 shadow-sm">
        <div className="relative z-10 max-w-[58%]">
          <p className="text-[16px] font-extrabold leading-tight tracking-tight text-neutral-900">
            Flat 50% OFF
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-neutral-800">
            on your first order
          </p>
          <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#F97316] px-3 py-1 text-[10px] font-bold text-white shadow-sm">
            Order Now &rarr;
          </span>
        </div>

        <div className="absolute -bottom-4 -right-4 size-[114px] overflow-hidden rounded-full shadow-md ring-2 ring-white/40">
          <img
            src="/categories/Stretchy Pepperoni Pizza on Wooden Board.webp"
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full scale-[1.32] object-cover object-top"
          />
        </div>
      </div>
    </div>
  );
}

function PhoneMockup() {
  return (
    <div
      aria-hidden="true"
      className="relative w-[240px] -rotate-[8deg] sm:w-[272px] lg:w-[298px]"
    >
      <div className="absolute inset-x-8 -bottom-4 h-8 rounded-full bg-[#7C3A0F]/20 blur-2xl" />

      {/* Outer phone chassis */}
      <div className="relative rounded-[2.2rem] bg-[#1E1E1E] p-[8px] shadow-[0_28px_55px_-20px_rgba(40,20,5,0.45)] ring-1 ring-white/25 sm:rounded-[2.5rem] sm:p-[9px]">
        {/* Screen */}
        <div className="relative h-[430px] overflow-hidden rounded-[1.75rem] bg-white sm:h-[480px] sm:rounded-[2rem] lg:h-[520px]">
          {/* Classic centered top notch */}
          <div className="absolute left-1/2 top-0 z-20 flex h-5 w-24 -translate-x-1/2 items-center justify-center gap-2 rounded-b-xl bg-[#1E1E1E] sm:h-[22px] sm:w-28">
            <span className="h-1 w-8 rounded-full bg-neutral-700" />
            <span className="size-1.5 rounded-full bg-neutral-700" />
          </div>

          <PhoneHomePreview />
        </div>
      </div>

      {/* Side hardware buttons */}
      <span
        aria-hidden="true"
        className="absolute -right-[2px] top-[24%] h-12 w-[3px] rounded-r-full bg-[#2B2B2B]"
      />
      <span
        aria-hidden="true"
        className="absolute -left-[2px] top-[19%] h-7 w-[3px] rounded-l-full bg-[#2B2B2B]"
      />
      <span
        aria-hidden="true"
        className="absolute -left-[2px] top-[28%] h-10 w-[3px] rounded-l-full bg-[#2B2B2B]"
      />
    </div>
  );
}

function SparkBursts() {
  return (
    <>
      {/* Top-right burst */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        className="pointer-events-none absolute -right-14 top-8 hidden h-14 w-14 text-[#F97316] sm:block lg:-right-16 lg:top-10 lg:h-16 lg:w-16"
      >
        <path
          d="M12 26L22 6M22 36L46 18M28 48L54 44"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>

      {/* Bottom-left burst */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        className="pointer-events-none absolute -left-16 top-52 hidden h-14 w-14 text-[#F97316] sm:block lg:-left-20 lg:top-60 lg:h-16 lg:w-16"
      >
        <path
          d="M44 20L20 6M40 34L10 30M44 48L20 56"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </>
  );
}

/**
 * Soft peach city skyline with a curved dashed delivery route leading up to an
 * orange location pin on the right edge.
 */
function DeliveryRouteArt({
  shouldReduceMotion,
}: {
  shouldReduceMotion: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 460 280"
      preserveAspectRatio="xMaxYMax meet"
      className="pointer-events-none absolute bottom-0 right-0 hidden h-[85%] w-[44%] md:block"
    >
      <g fill="#F4D3B4" opacity="0.58">
        <path d="M35 280v-28h18v28Zm24 0v-44h22v-12h12v12h6v44Zm48 0v-68h26v68Zm32 0v-50h20v-18h8v-14h4v14h8v18h14v50Zm58 0v-86h16v-18h14v18h12v86Zm46 0v-62h24v62Zm30 0v-125h12v-22h8v-28h4v28h8v22h12v125Zm48 0v-74h26v74Zm32 0v-108h14v-16h12v16h12v108Zm42 0v-82h20v82Z" />
      </g>

      <motion.path
        d="M52 276c14-36 32-58 64-56 30 2 48 16 74 4 24-11 22-48 48-60 28-13 54 6 82-8 25-13 24-44 48-56"
        fill="none"
        stroke="#E9AE80"
        strokeWidth="2"
        strokeDasharray="5 5"
        strokeLinecap="round"
        initial={shouldReduceMotion ? false : { pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={HOME_VIEWPORT}
        transition={{
          pathLength: { duration: 0.85, delay: 0.2, ease: HOME_EASE },
          opacity: { duration: 0.2, delay: 0.2 },
        }}
      />

      <motion.g
        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.6 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={HOME_VIEWPORT}
        transition={{ duration: 0.35, delay: 0.72, ease: HOME_EASE }}
        style={{ transformOrigin: "376px 76px" }}
      >
        <path
          d="M376 58c-7.5 0-13.5 6-13.5 13.5 0 10.5 13.5 23.5 13.5 23.5s13.5-13 13.5-23.5C389.5 64 383.5 58 376 58Z"
          fill="#F97316"
        />
        <circle cx="376" cy="71.5" r="4.5" fill="#FFF4E8" />
      </motion.g>
    </svg>
  );
}

export const AppPromo = () => {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const phoneVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : PHONE_VARIANTS;
  const burstVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : BURST_VARIANTS;
  const itemVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : PROMO_ITEM;

  return (
    <section
      id="app-download"
      aria-labelledby="app-promo-heading"
      className="relative isolate w-full overflow-hidden bg-background"
    >
      {/* Wavy warm peach/cream backdrop starting below white top margin */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M0 72C160 118 320 18 540 36c240 20 430-26 670 6 105 14 175 18 230 10v308H0Z"
          fill="#FFF4E8"
        />
      </svg>

      <DeliveryRouteArt shouldReduceMotion={shouldReduceMotion} />

      <motion.div
        initial={shouldReduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={HOME_VIEWPORT}
        className="container relative z-10 mx-auto grid min-h-[340px] items-center gap-6 px-4 pt-8 sm:px-6 lg:min-h-[360px] lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:gap-4 lg:px-8 lg:pt-6"
      >
        <div className="relative order-2 h-[265px] sm:h-[310px] lg:order-1 lg:h-[360px]">
          <div className="absolute left-1/2 top-2 -translate-x-1/2 lg:left-[47%] lg:top-4">
            <motion.div variants={burstVariants}>
              <SparkBursts />
            </motion.div>
            <motion.div variants={phoneVariants}>
              <PhoneMockup />
            </motion.div>
          </div>
        </div>

        <motion.div
          variants={PROMO_STAGGER}
          className="order-1 pt-4 text-center lg:order-2 lg:pb-4 lg:pl-2 lg:pr-16 lg:pt-8 lg:text-left xl:pr-24"
        >
          <motion.h2
            id="app-promo-heading"
            variants={itemVariants}
            className="text-[1.75rem] font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-[2.5rem] xl:text-[2.75rem]"
          >
            Get the <span className="text-primary">FlavorSwift</span> App
          </motion.h2>
          <motion.p
            variants={itemVariants}
            className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base lg:mx-0"
          >
            Order on the go, track your order in real-time
            <br className="hidden sm:inline" /> and enjoy exclusive app-only
            offers!
          </motion.p>

          <motion.div
            variants={itemVariants}
            className="mt-6 flex flex-wrap justify-center gap-3.5 lg:justify-start"
          >
            <StoreBadge
              href="#app-download"
              label="FlavorSwift app on the App Store (coming soon)"
              eyebrow="Download on the"
              name="App Store"
              icon={<AppleLogo className="size-7" />}
            />
            <StoreBadge
              href="#app-download"
              label="FlavorSwift app on Google Play (coming soon)"
              eyebrow="GET IT ON"
              name="Google Play"
              icon={<GooglePlayLogo className="size-7" />}
            />
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  );
};
