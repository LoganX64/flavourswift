import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  MotionItem,
  MotionReveal,
  MotionStagger,
} from "@/components/MotionReveal";
import {
  createFadeUpVariants,
  createStaggerVariants,
  HOME_EASE,
  HOME_VIEWPORT,
  STATIC_REVEAL_VARIANTS,
} from "@/utils/home-motion";
import {
  ArrowRight,
  Check,
  Heart,
  MailIcon,
  PhoneIcon,
  ShieldCheck,
  ShieldCheckIcon,
  Utensils,
  Zap,
} from "lucide-react";

const ABOUT_HERO_STAGGER = createStaggerVariants(0.09, 0.04);
const ABOUT_HERO_ITEM = createFadeUpVariants(18, 0.48);
const ABOUT_PILLARS_STAGGER = createStaggerVariants(0.09, 0.06);

function PageLayout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <MotionReveal y={14}>
        <h1 className="text-4xl font-extrabold tracking-tight mb-8 text-center">
          {title}
        </h1>
      </MotionReveal>
      <MotionReveal y={18} delay={0.08} amount={0.06}>
        <Card>
          <CardContent className="p-6 md:p-10 flex flex-col gap-6 text-muted-foreground leading-relaxed">
            {children}
          </CardContent>
        </Card>
      </MotionReveal>
    </div>
  );
}

const MISSION_PILLARS = [
  {
    icon: Utensils,
    title: "Delight Food Lovers",
    description: "With a wide variety of cuisines.",
    iconClassName: "text-[#F97316]",
  },
  {
    icon: Zap,
    title: "Deliver with Speed",
    description: "Because your time matters.",
    iconClassName: "fill-[#F97316] text-[#F97316]",
  },
  {
    icon: ShieldCheck,
    title: "Build Trust",
    description: "With secure and reliable service.",
    iconClassName: "text-[#F97316]",
  },
] as const;

const WHY_CHOOSE_POINTS = [
  "Wide Variety of Cuisines",
  "Fast & Reliable Delivery",
  "Secure Payments",
  "Exclusive Offers",
] as const;

function SectionHeadingWithRules({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-center gap-3">
      <span className="h-0.5 w-10 rounded-full bg-linear-to-r from-transparent to-primary/70 sm:w-14" />
      <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        {title}
      </h2>
      <span className="h-0.5 w-10 rounded-full bg-linear-to-l from-transparent to-primary/70 sm:w-14" />
    </div>
  );
}

export function AboutUs() {
  const shouldReduceMotion = useReducedMotion();
  const heroItemVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : ABOUT_HERO_ITEM;
  const pillarVariants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : ABOUT_HERO_ITEM;

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      {/* Top Hero */}
      <section className="relative -mt-16 overflow-hidden bg-[#FFF6EC] pt-16">
        <div className="relative z-10 container mx-auto max-w-5xl px-4 pb-12 pt-10 sm:px-6 md:pb-16 md:pt-14">
          <motion.div
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={HOME_VIEWPORT}
            variants={ABOUT_HERO_STAGGER}
            className="max-w-md md:max-w-[48%]"
          >
            <motion.h1
              variants={heroItemVariants}
              className="text-4xl font-extrabold leading-[1.04] tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem]"
            >
              <span className="relative inline-block">
                About
                <motion.svg
                  aria-hidden="true"
                  viewBox="0 0 44 44"
                  fill="none"
                  initial={
                    shouldReduceMotion ? false : { opacity: 0, scale: 0.7 }
                  }
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={HOME_VIEWPORT}
                  transition={{ duration: 0.42, delay: 0.25, ease: HOME_EASE }}
                  className="pointer-events-none absolute -right-11 -top-2 size-9 text-[#F97316]"
                >
                  <path
                    d="M6 18L13 4M14 26L30 12M18 35L36 30"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </motion.svg>
              </span>
              <br />
              <span className="relative inline-block text-primary">
                <span className="relative inline-block">
                  Flavor
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 120 14"
                    preserveAspectRatio="none"
                    className="absolute -bottom-2 left-0 h-3 w-full text-[#F97316]"
                  >
                    <motion.path
                      d="M 2 11 C 36 4, 82 3, 118 9"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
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
                          duration: 0.55,
                          delay: 0.28,
                          ease: HOME_EASE,
                        },
                        opacity: { duration: 0.15, delay: 0.28 },
                      }}
                    />
                  </svg>
                </span>
                Swift
              </span>
            </motion.h1>

            <motion.p
              variants={heroItemVariants}
              className="mt-5 max-w-sm text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Bringing delicious food closer to you,
              <br className="hidden sm:inline" /> one order at a time.
            </motion.p>
          </motion.div>
        </div>

        {/* Right hero biryani image */}
        <motion.div
          aria-hidden="true"
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.04 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={HOME_VIEWPORT}
          transition={{ duration: 0.65, ease: HOME_EASE }}
          className="pointer-events-none relative mx-auto -mt-4 flex h-56 max-w-lg items-center justify-center px-4 md:absolute md:inset-y-0 md:right-0 md:mt-0 md:h-full md:w-[56%] md:max-w-none md:justify-end md:px-0"
        >
          <img
            src="/assets/steaming-biryani-feast.webp"
            alt=""
            className="h-full w-full object-contain object-center mix-blend-multiply md:object-cover md:object-left"
          />
          <div className="hidden md:block absolute inset-y-0 left-0 w-44 bg-linear-to-r from-[#FFF6EC] via-[#FFF6EC]/85 to-transparent" />

          {/* Hand-drawn heart accent */}
          <svg
            viewBox="0 0 40 36"
            fill="none"
            className="absolute right-12 top-24 hidden size-8 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)] md:block"
          >
            <path
              d="M20 31C12 24 5 18.5 5 12a7 7 0 0 1 13-3.5A7 7 0 0 1 35 12c0 6.5-7 12-15 19Z"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>

        {/* Bottom wave into white */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 48"
          preserveAspectRatio="none"
          className="relative z-10 block h-7 w-full sm:h-9"
        >
          <path
            d="M0 16C260 48 560 0 920 24c220 15 380 18 520-8v32H0Z"
            fill="var(--background)"
          />
        </svg>
      </section>

      {/* Our Story */}
      <section className="container mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16">
        <div className="grid items-center gap-10 md:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] md:gap-12">
          <MotionReveal y={22} className="relative mx-auto w-full max-w-md">
            {/* Offset orange accent card behind the photo */}
            <div
              aria-hidden="true"
              className="absolute -bottom-2.5 -left-2.5 right-4 top-3 -rotate-2 rounded-3xl bg-[#F97316]"
            />
            <div className="relative flex items-center justify-center overflow-hidden rounded-3xl bg-[#FFF6EC] p-2 sm:p-3">
              <img
                src="/assets/Speedy Orange Food Delivery Rider.png"
                alt="FlavorSwift delivery rider on an orange scooter"
                className="h-64 w-auto object-contain mix-blend-multiply sm:h-80"
              />
            </div>
          </MotionReveal>

          <MotionReveal y={20} delay={0.08}>
            <div className="flex justify-center">
              <SectionHeadingWithRules title="Our Story" />
            </div>

            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              FlavorSwift was born with a simple idea &ndash; to make great food
              easily accessible, fast and hassle-free.
            </p>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              We&apos;re food lovers at heart, and we understand the joy of good
              food. Our platform connects you with the best restaurants in your
              city, delivering your favourite meals right to your doorstep.
            </p>

            <div className="mt-6 flex w-full items-center gap-3 rounded-xl bg-[#FFEFE2] px-4 py-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#F97316]/15 text-[#F97316]">
                <Heart className="size-4 fill-[#F97316]" />
              </span>
              <span className="text-sm font-semibold text-foreground">
                Great food. Greater convenience.
              </span>
            </div>
          </MotionReveal>
        </div>
      </section>

      {/* Our Mission */}
      <section className="relative overflow-hidden py-10 sm:py-14">
        {/* Subtle organic cream wave accent behind Our Mission */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d="M0 120c220-60 440 40 720 10 260-28 480-90 720-20v210c-220-40-470 10-740-12-260-22-470-48-700 8Z"
            fill="#FFF6EC"
            opacity="0.55"
          />
        </svg>
        <div className="container relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
          <MotionReveal y={18}>
            <SectionHeadingWithRules title="Our Mission" />
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
              To bring joy through food, by making ordering simple, delivery fast,
              and dining delightful.
            </p>
          </MotionReveal>

          <motion.ul
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={HOME_VIEWPORT}
            variants={ABOUT_PILLARS_STAGGER}
            className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-0"
          >
            {MISSION_PILLARS.map(
              ({ icon: Icon, title, description, iconClassName }, index) => (
                <motion.li
                  key={title}
                  variants={pillarVariants}
                  className="relative flex flex-col items-center px-6 text-center"
                >
                  {index > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 hidden h-28 w-px -translate-y-1/2 bg-border sm:block"
                    />
                  )}
                  <div className="flex size-16 items-center justify-center rounded-full bg-[#FFEAD5]">
                    <Icon
                      aria-hidden="true"
                      className={`size-8 ${iconClassName}`}
                    />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-foreground">
                    {title}
                  </h3>
                  <p className="mt-1 max-w-48 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </motion.li>
              ),
            )}
          </motion.ul>
        </div>
      </section>

      {/* Bottom Why Choose FlavorSwift */}
      <section className="relative flex-1 overflow-hidden bg-[#FFF4E8]">
        {/* Soft top wave from white */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 44"
          preserveAspectRatio="none"
          className="block h-7 w-full bg-background sm:h-9"
        >
          <path
            d="M0 24C240 4 560 36 900 18c220-12 390-14 540 8v18H0Z"
            fill="#FFF4E8"
          />
        </svg>

        <div className="container mx-auto grid max-w-5xl items-center gap-8 px-4 pb-8 pt-2 sm:px-6 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] md:gap-4 md:pb-10">
          <MotionReveal y={20}>
            <h2 className="text-3xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-4xl">
              Why Choose
              <br />
              <span className="relative inline-block text-primary">
                FlavorSwift?
                <svg
                  aria-hidden="true"
                  viewBox="0 0 210 14"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1.5 left-0 h-3 w-full text-[#F97316]"
                >
                  <motion.path
                    d="M 2 11 C 54 3, 134 2, 208 8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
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
                        duration: 0.55,
                        delay: 0.25,
                        ease: HOME_EASE,
                      },
                      opacity: { duration: 0.15, delay: 0.25 },
                    }}
                  />
                </svg>
              </span>
            </h2>

            <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
              We make food ordering simple, convenient and delightful for
              everyone.
            </p>

            <MotionStagger
              staggerChildren={0.06}
              delayChildren={0.12}
              className="mt-5 flex flex-col gap-2.5"
            >
              {WHY_CHOOSE_POINTS.map((point) => (
                <MotionItem key={point} y={10} duration={0.35}>
                  <div className="flex items-center gap-2.5 text-sm font-medium text-foreground sm:text-base">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-white">
                      <Check className="size-3.5 stroke-3" />
                    </span>
                    <span>{point}</span>
                  </div>
                </MotionItem>
              ))}
            </MotionStagger>

            <Button asChild className="mt-6 h-10 rounded-full px-6 font-bold">
              <Link to="/menus">
                Order Now
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </MotionReveal>

          {/* Ultimate Fast-Casual Feast Image */}
          <MotionReveal
            y={26}
            delay={0.08}
            className="relative mx-auto flex w-full items-center justify-center md:justify-end"
          >
            {/* Top-left & top-right spark bursts */}
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              fill="none"
              className="pointer-events-none absolute left-4 top-8 z-20 hidden size-9 text-[#F97316] sm:block"
            >
              <path
                d="M36 32L18 14M28 38L8 28M40 22L32 6"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              fill="none"
              className="pointer-events-none absolute right-[25%] top-0 z-20 hidden size-9 text-[#F97316] sm:block"
            >
              <path
                d="M12 32L24 10M20 38L40 24M10 22L8 8"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>

            <img
              src="/assets/ultimate-fast-casual-feast.webp"
              alt="Pizza, noodles, cheeseburger, and iced drink spread"
              className="w-full max-w-170 object-contain mix-blend-multiply md:scale-[1.06] md:origin-right"
            />
          </MotionReveal>
        </div>
      </section>
    </div>
  );
}

export function Careers() {
  return (
    <PageLayout title="Careers">
      <p className="text-lg text-foreground font-medium">
        Join our growing team!
      </p>
      <p>
        At FlavorSwift, we are always on the lookout for passionate, driven, and
        innovative individuals to help us build the future of food tech. Whether
        you're an engineer, designer, or operations expert, we have a place for
        you.
      </p>
      <div className="bg-primary/5 p-6 rounded-xl border border-primary/10 mt-6">
        <h3 className="text-xl font-bold text-foreground mb-2">How to Apply</h3>
        <p className="mb-4">
          Ready to make an impact? Send your resume, portfolio, and a brief
          cover letter directly to our hiring team:
        </p>
        <a
          href="mailto:loganxtream@gmail.com"
          className="flex items-center gap-2 text-primary font-bold hover:underline"
        >
          <MailIcon className="size-5" /> loganxtream@gmail.com
        </a>
      </div>
    </PageLayout>
  );
}

export function Contact() {
  return (
    <PageLayout title="Contact Us">
      <p>
        Have a question or need to get in touch with a human? We'd love to hear
        from you. Our customer support team is available 24/7 to assist you.
      </p>
      <div className="flex flex-col gap-4 mt-6">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-3 rounded-full">
            <MailIcon className="size-5 text-primary" />
          </div>
          <div>
            <p className="font-bold text-foreground">Email</p>
            <p className="text-sm">support@flavorswift.com</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-3 rounded-full">
            <PhoneIcon className="size-5 text-primary" />
          </div>
          <div>
            <p className="font-bold text-foreground">Phone</p>
            <p className="text-sm">+1 (555) 123-4567</p>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}

export function Blog() {
  return (
    <PageLayout title="FlavorSwift Blog">
      <p>
        Discover the latest news, updates, and culinary trends from the
        FlavorSwift team. Check back soon as we prepare to launch our brand new
        food tech blog!
      </p>
      <div className="mt-8 text-center p-12 bg-muted/30 border-2 border-dashed rounded-xl">
        <p className="font-bold text-foreground text-xl">Coming Soon!</p>
        <p className="text-sm mt-2">We are cooking up some amazing content.</p>
      </div>
    </PageLayout>
  );
}

export function Support() {
  return (
    <PageLayout title="Help & Support">
      <p>
        Need assistance with a recent order? Our dedicated support staff is here
        to resolve your issues as quickly as possible.
      </p>
      <ul className="list-disc pl-5 mt-4 flex flex-col gap-2">
        <li>Track your order in real-time through the Orders tab.</li>
        <li>Request a refund for missing or incorrect items.</li>
        <li>Update your account settings and preferences.</li>
      </ul>
      <p className="mt-6">
        If you need immediate help, please navigate to your Order History and
        click "Help with this order".
      </p>
    </PageLayout>
  );
}

export function SafetyConcerns() {
  return (
    <PageLayout title="Safety Concerns">
      <p>
        Your safety is our top priority. We maintain strict food handling and
        delivery protocols to ensure your meals arrive securely.
      </p>
      <p className="mt-4">
        If you suspect any tampering, severe allergies, or other safety
        violations with your delivery, please contact our emergency hotline
        immediately.
      </p>
      <div className="bg-destructive/10 text-destructive p-4 rounded-xl mt-6 border border-destructive/20 font-medium flex items-center gap-2">
        <ShieldCheckIcon className="size-5" /> Safety Hotline: +1 (800) 999-0000
      </div>
    </PageLayout>
  );
}

export function FAQs() {
  return (
    <PageLayout title="Frequently Asked Questions">
      <div className="flex flex-col gap-6">
        <div>
          <h3 className="font-bold text-foreground text-lg">
            How do I track my order?
          </h3>
          <p className="mt-1">
            You can track your order in real-time by going to the "Order
            History" section in your Profile.
          </p>
        </div>
        <div>
          <h3 className="font-bold text-foreground text-lg">
            What payment methods are accepted?
          </h3>
          <p className="mt-1">
            We accept all major credit cards, debit cards, and digital wallets.
          </p>
        </div>
        <div>
          <h3 className="font-bold text-foreground text-lg">
            Can I cancel my order?
          </h3>
          <p className="mt-1">
            Orders can only be cancelled before the restaurant accepts them.
            Once accepted, preparation begins and cancellation is no longer
            possible.
          </p>
        </div>
      </div>
    </PageLayout>
  );
}

export function PrivacyPolicy() {
  return (
    <PageLayout title="Privacy Policy">
      <p>
        At FlavorSwift, we take your privacy seriously. This Privacy Policy
        describes how your personal information is collected, used, and shared
        when you visit or make a purchase from our app.
      </p>
      <h3 className="font-bold text-foreground mt-6 mb-2">
        Personal Information We Collect
      </h3>
      <p>
        When you visit the Site, we automatically collect certain information
        about your device, including information about your web browser, IP
        address, time zone, and some of the cookies that are installed on your
        device.
      </p>

      <h3 className="font-bold text-foreground mt-6 mb-2">
        How Do We Use Your Personal Information?
      </h3>
      <p>
        We use the Order Information that we collect generally to fulfill any
        orders placed through the Site (including processing your payment
        information, arranging for shipping, and providing you with invoices
        and/or order confirmations).
      </p>
    </PageLayout>
  );
}

export function TermsOfService() {
  return (
    <PageLayout title="Terms of Service">
      <p>
        By accessing or using FlavorSwift, you agree to be bound by these Terms
        of Service and all applicable laws and regulations.
      </p>
      <h3 className="font-bold text-foreground mt-6 mb-2">1. Use License</h3>
      <p>
        Permission is granted to temporarily download one copy of the materials
        (information or software) on FlavorSwift's website for personal,
        non-commercial transitory viewing only.
      </p>

      <h3 className="font-bold text-foreground mt-6 mb-2">2. Disclaimer</h3>
      <p>
        The materials on FlavorSwift's website are provided on an 'as is' basis.
        FlavorSwift makes no warranties, expressed or implied, and hereby
        disclaims and negates all other warranties including, without
        limitation, implied warranties or conditions of merchantability.
      </p>
    </PageLayout>
  );
}

export function CookiePolicy() {
  return (
    <PageLayout title="Cookie Policy">
      <p>
        This Cookie Policy explains how FlavorSwift uses cookies and similar
        technologies to recognize you when you visit our website.
      </p>
      <h3 className="font-bold text-foreground mt-6 mb-2">What are cookies?</h3>
      <p>
        Cookies are small data files that are placed on your computer or mobile
        device when you visit a website. Cookies are widely used by website
        owners in order to make their websites work, or to work more
        efficiently, as well as to provide reporting information.
      </p>

      <h3 className="font-bold text-foreground mt-6 mb-2">
        Why do we use cookies?
      </h3>
      <p>
        We use first and third-party cookies for several reasons. Some cookies
        are required for technical reasons in order for our Website to operate,
        and we refer to these as "essential" or "strictly necessary" cookies.
      </p>
    </PageLayout>
  );
}

export function Accessibility() {
  return (
    <PageLayout title="Accessibility Statement">
      <p>
        FlavorSwift is committed to ensuring digital accessibility for people
        with disabilities. We are continually improving the user experience for
        everyone and applying the relevant accessibility standards.
      </p>
      <h3 className="font-bold text-foreground mt-6 mb-2">
        Conformance Status
      </h3>
      <p>
        The Web Content Accessibility Guidelines (WCAG) defines requirements for
        designers and developers to improve accessibility for people with
        disabilities. FlavorSwift strives to be partially conformant with WCAG
        2.1 level AA.
      </p>
      <h3 className="font-bold text-foreground mt-6 mb-2">Feedback</h3>
      <p>
        We welcome your feedback on the accessibility of FlavorSwift. Please let
        us know if you encounter accessibility barriers on our platform.
      </p>
    </PageLayout>
  );
}
