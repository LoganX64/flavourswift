import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  createFadeUpVariants,
  createStaggerVariants,
  HOME_VIEWPORT,
  STATIC_REVEAL_VARIANTS,
} from "@/utils/home-motion";

interface MotionRevealProps {
  children: ReactNode;
  className?: string;
  y?: number;
  duration?: number;
  delay?: number;
  amount?: number;
}

/**
 * Scroll/viewport reveal wrapper matching the homepage motion language.
 * Respects `prefers-reduced-motion` automatically.
 */
export function MotionReveal({
  children,
  className,
  y = 18,
  duration = 0.45,
  delay = 0,
  amount = HOME_VIEWPORT.amount,
}: MotionRevealProps) {
  const shouldReduceMotion = useReducedMotion();
  const variants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : createFadeUpVariants(y, duration, delay);

  return (
    <motion.div
      initial={shouldReduceMotion ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount }}
      variants={variants}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MotionStaggerProps {
  children: ReactNode;
  className?: string;
  staggerChildren?: number;
  delayChildren?: number;
  amount?: number;
}

/**
 * Stagger container that reveals child `<MotionItem>` blocks sequentially on view.
 */
export function MotionStagger({
  children,
  className,
  staggerChildren = 0.07,
  delayChildren = 0.04,
  amount = HOME_VIEWPORT.amount,
}: MotionStaggerProps) {
  const shouldReduceMotion = useReducedMotion();
  const variants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : createStaggerVariants(staggerChildren, delayChildren);

  return (
    <motion.div
      initial={shouldReduceMotion ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount }}
      variants={variants}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MotionItemProps {
  children: ReactNode;
  className?: string;
  y?: number;
  duration?: number;
}

/** Child item paired with `<MotionStagger>` for staggered entrance animations. */
export function MotionItem({
  children,
  className,
  y = 18,
  duration = 0.42,
}: MotionItemProps) {
  const shouldReduceMotion = useReducedMotion();
  const variants = shouldReduceMotion
    ? STATIC_REVEAL_VARIANTS
    : createFadeUpVariants(y, duration);

  return (
    <motion.div variants={variants} className={className}>
      {children}
    </motion.div>
  );
}
