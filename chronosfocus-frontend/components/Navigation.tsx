"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMetaMask } from "@/hooks/metamask/useMetaMaskProvider";
import { clsx } from "clsx";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

const navItems = [
  { href: "/?stay=1", label: "Welcome" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/time-tracker", label: "Time Tracker" },
  { href: "/focus-tracker", label: "Focus Tracker" },
  { href: "/tasks", label: "Tasks" },
  { href: "/analytics", label: "Analytics" },
  { href: "/goals", label: "Goals" },
];

export function Navigation() {
  const pathname = usePathname();
  const { isConnected, accounts, connect } = useMetaMask();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}…${address.slice(-4)}`;
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-white/60 bg-white/70 backdrop-blur-[18px] shadow-sm dark:border-neutral-800/80 dark:bg-neutral-950/70">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-lg font-semibold tracking-tight text-foreground">
            ChronosFocus
          </Link>
          <div className="hidden items-center gap-2 lg:flex">
            {navItems.map((item) => {
              const targetPath = item.href.split("?")[0];
              const isActive = pathname === targetPath;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "rounded-full px-4 py-2 text-sm font-medium transition-all",
                    isActive
                      ? "bg-primary/15 text-primary shadow-sm"
                      : "text-foreground/70 hover:bg-primary/10 hover:text-primary",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isConnected && accounts && accounts.length > 0 ? (
            <span className="hidden rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-xs font-medium text-primary md:inline-flex">
              {formatAddress(accounts[0])}
            </span>
          ) : (
            <Button variant="primary" size="sm" onClick={connect}>
              Connect Wallet
            </Button>
          )}
          <button
            type="button"
            aria-label="Toggle navigation"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 text-foreground transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden dark:border-neutral-700"
            onClick={() => setIsMenuOpen((prev) => !prev)}
          >
            <span className="sr-only">Toggle navigation</span>
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      <div
        className={clsx(
          "lg:hidden",
          isMenuOpen ? "block" : "hidden",
        )}
      >
        <div className="space-y-1 border-t border-white/80 bg-white/80 px-4 pb-4 pt-2 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/80">
          {navItems.map((item) => {
            const targetPath = item.href.split("?")[0];
            const isActive = pathname === targetPath;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "block rounded-xl px-4 py-2 text-sm font-medium",
                  isActive
                    ? "bg-primary/15 text-primary"
                    : "text-foreground/70 hover:bg-primary/10 hover:text-primary",
                )}
                onClick={() => setIsMenuOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
          {isConnected && accounts && accounts.length > 0 ? (
            <div className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-2 text-xs font-medium text-primary">
              {formatAddress(accounts[0])}
            </div>
          ) : null}
        </div>
      </div>
    </nav>
  );
}


