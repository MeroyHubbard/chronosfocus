import { forwardRef, type InputHTMLAttributes } from "react";
import { clsx } from "clsx";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  fullWidth?: boolean;
}

const baseStyles =
  "rounded-xl border border-neutral-200 bg-white/80 px-4 py-2.5 text-sm text-foreground shadow-inner transition placeholder:text-foreground/40 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900/70";

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, fullWidth = true, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={clsx(baseStyles, fullWidth && "w-full", className)}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";




