import type { ReactNode } from "react";
import { Card } from "./Card";
import { Button } from "./Button";

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center gap-4 text-center" padding="lg" variant="translucent">
      {icon ? <div className="text-3xl text-primary">{icon}</div> : null}
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      {description ? (
        <p className="max-w-sm text-sm text-foreground/70">{description}</p>
      ) : null}
      {actionLabel && onAction ? (
        <Button onClick={onAction} size="sm" variant="primary">
          {actionLabel}
        </Button>
      ) : null}
    </Card>
  );
}




