import type { ReactNode } from "react";
import { clsx } from "clsx";

interface PageHeaderProps {
  overline?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  overline,
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={clsx(
        "mb-10 flex flex-col gap-6 border-b border-white/20 pb-8 lg:flex-row lg:items-end lg:justify-between",
        className,
      )}
    >
      <div>
        {overline ? (
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">
            {overline}
          </p>
        ) : null}
        <h1 className="mt-1 text-3xl font-semibold text-foreground sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-sm text-foreground/70">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </header>
  );
}




