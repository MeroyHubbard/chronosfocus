"use client";

import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { useEffect, Suspense } from "react";
import { useMetaMask } from "@/hooks/metamask/useMetaMaskProvider";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const features = [
  {
    title: "Privacy First",
    description:
      "All time data remains encrypted end-to-end. Analyze patterns without ever exposing raw entries.",
    icon: "🔒",
  },
  {
    title: "Encrypted Computing",
    description:
      "Leverage FHEVM to process utilization, efficiency, and focus scores securely on-chain.",
    icon: "⚡",
  },
  {
    title: "Comprehensive Analytics",
    description:
      "Visualize time distribution, task completion, and productivity trends without losing privacy.",
    icon: "📊",
  },
  {
    title: "Goal Tracking",
    description:
      "Set daily or weekly targets and follow encrypted progress updates with confidence.",
    icon: "🎯",
  },
  {
    title: "Focus Mode",
    description:
      "Monitor sessions, interruptions, and encrypted focus scores to refine deep work habits.",
    icon: "🧘",
  },
  {
    title: "Task Management",
    description:
      "Create tasks with encrypted priorities and durations, then track completion effortlessly.",
    icon: "✅",
  },
];

const welcomeNav = [
  { label: "Overview", href: "#overview" },
  { label: "Workflow", href: "#workflow" },
  { label: "Features", href: "#features" },
];

// Separate component for redirect logic to use Suspense
function WelcomeRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const stayOnWelcome = searchParams?.get("stay") === "1";
  const { isConnected } = useMetaMask();

  useEffect(() => {
    if (isConnected && !stayOnWelcome) {
      router.push("/dashboard");
    }
  }, [isConnected, stayOnWelcome, router]);

  return null;
}

function WelcomeContent() {
  const router = useRouter();
  const { isConnected, connect } = useMetaMask();

  return (
    <AppShell className="flex flex-col gap-16 pb-24">
      <section id="overview" className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="space-y-6">
          <span className="inline-flex items-center rounded-full bg-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-primary">
            Privacy-Preserving Productivity
          </span>
          <h1 className="text-4xl font-semibold leading-tight text-foreground sm:text-5xl">
            Own your time. Unlock encrypted insights.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-foreground/70">
            ChronosFocus is a fully homomorphic encryption powered suite for time tracking, focus
            monitoring, and efficiency analytics. Record every minute with confidence—only you can
            decrypt the details.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {!isConnected ? (
              <Button size="lg" onClick={connect}>
                Connect Wallet to Get Started
              </Button>
            ) : (
              <Button size="lg" variant="primary" onClick={() => router.push("/dashboard")}> 
                Go to Dashboard
              </Button>
            )}
            <Button
              size="lg"
              variant="ghost"
              onClick={() => router.push("/analytics")}
            >
              Explore Analytics
            </Button>
          </div>

          <nav className="mt-8 flex flex-wrap items-center gap-3 text-sm text-foreground/60">
            {welcomeNav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full border border-neutral-200/80 px-4 py-2 transition-colors hover:border-primary/40 hover:text-primary dark:border-neutral-700"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
        <Card
          id="workflow"
          variant="translucent"
          padding="lg"
          className="grid gap-6 border border-primary/15 bg-white/70 backdrop-blur dark:bg-neutral-900/70"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Encrypted Workflow</p>
            <h2 className="mt-2 text-2xl font-semibold text-foreground">
              A single flow covering time, focus, tasks, and goals—fully private.
            </h2>
          </div>
          <ul className="space-y-3 text-sm text-foreground/70">
            <li>• Encrypt inputs locally, submit proofs automatically.</li>
            <li>• Receive on-chain handles, authorize decryption only when needed.</li>
            <li>• Unlock analytics via secure relayer or local mock environments.</li>
          </ul>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-primary/10 p-4 text-primary">
              <p className="text-xs uppercase tracking-wide">Encryption</p>
              <p className="mt-1 text-lg font-semibold">FHEVM Native</p>
            </div>
            <div className="rounded-xl bg-secondary/10 p-4 text-secondary">
              <p className="text-xs uppercase tracking-wide">Time to Insight</p>
              <p className="mt-1 text-lg font-semibold">Instant</p>
            </div>
          </div>
        </Card>
      </section>

      <section id="features">
        <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
          Everything you need to stay focused—securely
        </h2>
        <p className="mt-3 max-w-3xl text-sm text-foreground/70">
          ChronosFocus removes frictions between meticulous time tracking and privacy. Each module
          is designed with deterministic design tokens for consistency, responsive layouts, and WCAG
          AA contrast compliance.
        </p>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card
              key={feature.title}
              variant="translucent"
              padding="lg"
              interactive
              className="h-full"
            >
              <span className="text-3xl" aria-hidden>
                {feature.icon}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm text-foreground/65">{feature.description}</p>
            </Card>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

export default function WelcomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <WelcomeRedirect />
      </Suspense>
      <WelcomeContent />
    </>
  );
}


