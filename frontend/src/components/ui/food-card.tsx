import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import React, { useState } from "react";

export interface FoodCardProps {
  image: string;
  title: string;
  subtitle?: string;
  /** Max lines shown for the subtitle before clamping (default: 1). */
  subtitleLines?: 1 | 2 | 3;
  // Image Overlays
  topLeftBadge?: React.ReactNode;
  topRightBadge?: React.ReactNode;
  // Content right of Title/Subtitle
  contentRight?: React.ReactNode;
  // Footer content
  footerLeft?: React.ReactNode;
  footerRight?: React.ReactNode;
  footerFull?: React.ReactNode;
  /** Push the footer to the bottom of the card (default) or keep it in flow. */
  footerAlign?: 'bottom' | 'content';
  // Optional onClick
  onClick?: () => void;
  // Container class name overrides
  className?: string;
}

export function FoodCard({
  image,
  title,
  subtitle,
  subtitleLines = 1,
  topLeftBadge,
  topRightBadge,
  contentRight,
  footerLeft,
  footerRight,
  footerFull,
  footerAlign = 'bottom',
  onClick,
  className = ""
}: FoodCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const subtitleClamp =
    subtitleLines === 1
      ? 'truncate'
      : subtitleLines === 2
        ? 'line-clamp-2'
        : 'line-clamp-3';

  const footerSpacing = footerAlign === 'bottom' ? 'pt-1 mt-auto' : '';

  return (
    <Card 
      onClick={onClick}
      className={`overflow-hidden rounded-2xl border-0 bg-card p-0 shadow-none ring-0 w-full flex flex-col gap-0 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {/* Image Container - Aspect 4/3 */}
      <div className="p-2 pb-0">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-muted/20">
          <AnimatePresence initial={false}>
            {!imageLoaded ? (
              <motion.div
                key="image-skeleton"
                className="absolute inset-0"
                initial={false}
                exit={{ opacity: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
              >
                <Skeleton className="size-full rounded-none" />
              </motion.div>
            ) : null}
          </AnimatePresence>

          <motion.img
            src={image}
            alt={title}
            loading="lazy"
            decoding="async"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageLoaded(true)}
            initial={false}
            animate={{ opacity: imageLoaded ? 1 : 0 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.4,
              ease: 'easeOut',
            }}
            className="w-full h-full object-cover"
          />

          {topLeftBadge && (
            <div className="absolute top-2 left-2 z-10">
              {topLeftBadge}
            </div>
          )}

          {topRightBadge && (
            <div className="absolute top-2 right-2 z-10">
              {topRightBadge}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <CardContent className="p-4 flex flex-col flex-1 gap-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-foreground leading-tight truncate">
              {title}
            </h3>
            {subtitle && (
              <p
                className={`text-muted-foreground text-[12px] font-semibold mt-1 ${subtitleClamp}`}
              >
                {subtitle}
              </p>
            )}
          </div>
          
          {contentRight && (
            <div className="shrink-0">
              {contentRight}
            </div>
          )}
        </div>

        {/* Footer */}
        {footerFull ? (
          <div className={footerSpacing}>
            {footerFull}
          </div>
        ) : (footerLeft || footerRight) ? (
          <div className={`flex items-center justify-between ${footerSpacing}`}>
            <div className="font-bold text-lg text-foreground">
              {footerLeft}
            </div>
            <div>
              {footerRight}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
