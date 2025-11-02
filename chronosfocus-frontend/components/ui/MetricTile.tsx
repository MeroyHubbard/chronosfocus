import { clsx } from "clsx";
import type { ReactNode } from "react";
import { Card } from "./Card";

interface MetricDelta {
  label: string;
  direction?: "up" | "down" | "neutral";
}

interface MetricTileProps {
  label: string;
  value: ReactNode;
  description?: string;
  icon?: ReactNode;
  delta?: MetricDelta;
  variant?: "default" | "accent" | "warning";
}

export function MetricTile({
  label,
  value,
  description,
  icon,
  delta,
  variant = "default",
}: MetricTileProps) {
  const accentClasses: Record<"default" | "accent" | "warning", string> = {
    default:
      "bg-white/80 dark:bg-neutral-900/70 border border-white/40 dark:border-neutral-800",
    accent: "bg-primary/10 border border-primary/20 text-primary",
    warning: "bg-warning/10 border border-warning/20 text-warning",
  };

  const deltaColor =
    delta?.direction === "up"
      ? "text-success"
      : delta?.direction === "down"
      ? "text-error"
      : "text-foreground/60";

  return (
    <Card
      variant="translucent"
      padding="lg"
      className={clsx(
        "flex h-full flex-col gap-4", 
        accentClasses[variant],
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-foreground/60">
            {label}
          </p>
          <div className="mt-3 text-3xl font-semibold text-foreground">
            {value}
          </div>
        </div>
        {icon ? (
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {icon}
          </span>
        ) : null}
      </div>
      {description ? (
        <p className="text-sm text-foreground/60">{description}</p>
      ) : null}
      {delta ? (
        <div className={clsx("text-sm font-medium", deltaColor)}>
          {delta.direction === "up"
            ? "▲ "
            : delta.direction === "down"
            ? "▼ "
            : ""}
          {delta.label}
        </div>
      ) : null}
    </Card>
  );
}


