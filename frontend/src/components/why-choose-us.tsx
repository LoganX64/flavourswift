import { Link } from "react-router-dom";
import { ArrowRight, ChefHat, Headphones, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "./ui/button";

type Feature = {
  title: string;
  icon?: LucideIcon;
  image?: string;
};

const FEATURES: Feature[] = [
  {
    title: "Lightning Fast Delivery",
    image: "/assets/Speedy Orange Food Delivery Rider.png",
  },
  { title: "100% Secure Payments", icon: ShieldCheck },
  { title: "Top Restaurants Nearby", icon: ChefHat },
  { title: "24/7 Support", icon: Headphones },
];

export const WhyChooseUs = () => {
  return (
    <section
      aria-labelledby="why-choose-heading"
      className="container mx-auto px-4 pb-10 md:pb-16"
    >
      <div className="relative">
        <svg aria-hidden="true" className="pointer-events-none absolute size-0">
          <defs>
            <filter
              id="why-choose-rough-edge"
              x="-3%"
              y="-8%"
              width="106%"
              height="116%"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.018 0.045"
                numOctaves="2"
                seed="8"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="16"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>

        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-[3.5rem_2.5rem_3.25rem_2.75rem/2.75rem_3.5rem_2.5rem_3.25rem] bg-[#FFF6EC]"
          style={{ filter: "url(#why-choose-rough-edge)" }}
        />

        <div className="relative px-6 py-9 md:px-10 md:py-11 lg:px-12">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] lg:items-center lg:gap-8">
            <div className="flex flex-col items-start">
              <h2
                id="why-choose-heading"
                className="text-3xl font-bold font-heading leading-[1.08] tracking-tight text-foreground md:text-4xl"
              >
                Why Choose
                <br />
                <span className="relative inline-block text-primary">
                  FlavorSwift?
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 200 14"
                    preserveAspectRatio="none"
                    className="absolute -bottom-1.5 left-0 h-3 w-full text-[#F97316]"
                  >
                    <path
                      d="M 2 11 C 52 3, 128 2, 198 8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h2>

              <p className="mt-4 max-w-[16rem] text-sm leading-relaxed text-muted-foreground">
                We make food ordering simple, convenient and delightful.
              </p>

              <Button
                asChild
                className="mt-5 h-10 rounded-full px-5 font-bold"
              >
                <Link to="/menus">
                  Order Now
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>

            <ul className="relative grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-0 lg:pl-8">
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 hidden h-44 w-px -translate-y-1/2 bg-[#E6D4C2] lg:block lg:h-48"
              />

              {FEATURES.map(({ icon: Icon, image, title }, index) => (
                <li
                  key={title}
                  className="relative flex flex-col items-center gap-3 text-center md:px-4 md:first:pl-0"
                >
                  {index > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 hidden h-44 w-px -translate-y-1/2 bg-[#E6D4C2] md:block lg:h-48"
                    />
                  )}

                  <div className="flex h-24 items-center justify-center md:h-28">
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="h-24 w-auto object-contain mix-blend-multiply md:h-28"
                      />
                    ) : Icon ? (
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.5}
                        className="size-20 text-primary md:size-24"
                      />
                    ) : null}
                  </div>
                  <span className="max-w-[8.5rem] text-sm font-semibold leading-snug text-foreground">
                    {title}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
