import type { Variants } from "framer-motion";

export const HOME_EASE = [0.22, 1, 0.36, 1] as const;

export const HOME_VIEWPORT = {
  once: true,
  amount: 0.12,
} as const;

export const STATIC_REVEAL_VARIANTS: Variants = {
  hidden: { opacity: 1, y: 0, scale: 1 },
  show: { opacity: 1, y: 0, scale: 1 },
};

export function createStaggerVariants(
  staggerChildren = 0.06,
  delayChildren = 0,
): Variants {
  return {
    hidden: {},
    show: {
      transition: {
        staggerChildren,
        delayChildren,
      },
    },
  };
}

export function createFadeUpVariants(
  y = 18,
  duration = 0.45,
  delay = 0,
): Variants {
  return {
    hidden: { opacity: 0, y },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration, delay, ease: HOME_EASE },
    },
  };
}
