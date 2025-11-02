"use client";

import { clsx } from "clsx";
import type { ReactNode } from "react";
import { Navigation } from "@/components/Navigation";

interface AppShellProps {
  children: ReactNode;
  className?: string;
}

export function AppShell({ children, className }: AppShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.18),transparent_55%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.14),transparent_55%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/80 to-white dark:from-neutral-950 dark:via-neutral-950/95 dark:to-neutral-950" />
      </div>
      <Navigation />
      <main
        className={clsx(
          "mx-auto w-full max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8",
          className,
        )}
      >
        {children}
      </main>
    </div>
  );
}


