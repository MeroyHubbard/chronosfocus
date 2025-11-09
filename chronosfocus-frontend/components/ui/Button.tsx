"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { clsx } from "clsx";

// Reusable button component with multiple variants

type ButtonVariant =
  | "primary"
  | "secondary"
  | "soft"
  | "outline"
  | "ghost"
  | "warning"
  | "danger";

type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
}

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary-hover focus-visible:outline-primary",
  secondary:
    "bg-secondary text-secondary-foreground shadow-md shadow-secondary/20 hover:bg-secondary-hover focus-visible:outline-secondary",
  soft:
    "bg-primary/10 text-primary hover:bg-primary/15 focus-visible:outline-primary",
  outline:
    "border border-neutral-200 bg-white/60 text-foreground hover:border-primary hover:text-primary focus-visible:outline-primary dark:border-neutral-700 dark:bg-neutral-900/60",
  ghost:
    "text-foreground hover:bg-primary/10 focus-visible:outline-primary",
  warning:
    "bg-warning text-white shadow-md shadow-warning/20 hover:bg-warning/90 focus-visible:outline-warning",
  danger:
    "bg-error text-white shadow-md shadow-error/20 hover:bg-error/90 focus-visible:outline-error",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-sm",
  lg: "px-6 py-3 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      block = false,
      type = "button",
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={clsx(
          baseStyles,
          variantStyles[variant],
          sizeStyles[size],
          block && "w-full",
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";


