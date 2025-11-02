import { forwardRef, type SelectHTMLAttributes } from "react";
import { clsx } from "clsx";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  fullWidth?: boolean;
}

const baseStyles =
  "rounded-xl border border-neutral-200 bg-white/80 px-4 py-2.5 text-sm text-foreground shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900/70";

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, fullWidth = true, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={clsx(baseStyles, fullWidth && "w-full", className)}
        {...props}
      />
    );
  }
);

Select.displayName = "Select";




