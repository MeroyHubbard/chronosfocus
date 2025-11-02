import { clsx } from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

type CardVariant = "elevated" | "translucent" | "outlined";
type CardPadding = "none" | "sm" | "md" | "lg";

const variantStyles: Record<CardVariant, string> = {
  elevated:
    "bg-white/80 shadow-lg shadow-neutral-200/60 dark:bg-neutral-900/70 dark:shadow-black/20",
  translucent:
    "bg-white/60 backdrop-blur border border-white/40 shadow-sm dark:bg-neutral-900/60 dark:border-neutral-800",
  outlined:
    "border border-neutral-200 bg-white/70 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/60",
};

const paddingStyles: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
  interactive?: boolean;
  children: ReactNode;
}

export function Card({
  variant = "elevated",
  padding = "md",
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={clsx(
        "group relative rounded-2xl transition-shadow",
        variantStyles[variant],
        paddingStyles[padding],
        interactive &&
          "hover:shadow-xl hover:shadow-primary/15 dark:hover:shadow-primary/25",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}




