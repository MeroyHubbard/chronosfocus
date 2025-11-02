"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { MetricTile } from "@/components/ui/MetricTile";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useChronosFocus } from "@/hooks/useChronosFocus";
import { useMetaMask } from "@/hooks/metamask/useMetaMaskProvider";

function getTodayTimestamp(): bigint {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return BigInt(Math.floor(today.getTime() / 1000));
}

function formatMinutes(totalMinutes?: number) {
  if (totalMinutes === undefined) return "—";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export default function DashboardPage() {
  const router = useRouter();
  const { isConnected, connect } = useMetaMask();
  const {
    isDeployed,
    getWorkTime,
    getFocusTime,
    getCompletedTasksCount,
    getEfficiencyScore,
    canGet,
  } = useChronosFocus();

  const [todayWorkTime, setTodayWorkTime] = useState<number | undefined>();
  const [todayFocusTime, setTodayFocusTime] = useState<number | undefined>();
  const [completedTasks, setCompletedTasks] = useState<number | undefined>();
  const [efficiencyScore, setEfficiencyScore] = useState<number | undefined>();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isConnected && isDeployed && canGet) {
      const loadData = async () => {
        setIsLoading(true);
        const today = getTodayTimestamp();
        const [workTime, focusTime, tasks, score] = await Promise.all([
          getWorkTime(today),
          getFocusTime(today),
          getCompletedTasksCount(),
          getEfficiencyScore(today),
        ]);
        setTodayWorkTime(workTime);
        setTodayFocusTime(focusTime);
        setCompletedTasks(tasks);
        setEfficiencyScore(score);
        setIsLoading(false);
      };
      loadData();
    } else {
      setIsLoading(false);
    }
  }, [
    isConnected,
    isDeployed,
    canGet,
    getWorkTime,
    getFocusTime,
    getCompletedTasksCount,
    getEfficiencyScore,
  ]);

  const metrics = useMemo(
    () => [
      {
        label: "Today Work Time",
        value: isLoading ? "…" : formatMinutes(todayWorkTime ?? 0),
        description: "Track encrypted work sessions recorded today.",
      },
      {
        label: "Today Focus Time",
        value: isLoading ? "…" : formatMinutes(todayFocusTime ?? 0),
        description: "Monitor encrypted focus duration and interruptions.",
      },
      {
        label: "Tasks Completed",
        value: isLoading ? "…" : (completedTasks ?? 0).toString(),
        description: "Encrypted priority and duration keep details private.",
      },
      {
        label: "Efficiency Score",
        value: isLoading ? "…" : `${efficiencyScore ?? 0}/100`,
        description: "Weighted score combining tasks, utilization, and focus.",
      },
    ],
    [isLoading, todayWorkTime, todayFocusTime, completedTasks, efficiencyScore],
  );

  if (!isConnected) {
    return (
      <AppShell>
        <EmptyState
          title="Connect your wallet to unlock the dashboard"
          description="ChronosFocus keeps all metrics encrypted. Connect your wallet to decrypt your personal insights."
          actionLabel="Connect Wallet"
          onAction={connect}
          icon="🔐"
        />
      </AppShell>
    );
  }

  if (isDeployed === false) {
    return (
      <AppShell>
        <EmptyState
          title="Contract not deployed on this network"
          description="Switch to the configured FHEVM network or deploy ChronosFocus to continue."
          icon="⚠️"
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        overline="Overview"
        title="Dashboard"
        description="A unified glance across your encrypted work, focus, and task activity for today."
        actions={
          <Button variant="soft" onClick={() => router.push("/analytics")}>
            View Analytics
          </Button>
        }
      />

      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <MetricTile
            key={metric.label}
            label={metric.label}
            value={metric.value}
            description={metric.description}
          />
        ))}
      </section>

      <section className="mt-12 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <Card padding="lg" variant="translucent" interactive>
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Quick Actions
              </h2>
              <p className="mt-2 text-sm text-foreground/70">
                Jump straight into recording sessions, tasks, or goals. Each action respects your
                encrypted workflow.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={() => router.push("/time-tracker")}>Record Time</Button>
              <Button variant="secondary" onClick={() => router.push("/focus-tracker")}>
                Focus Mode
              </Button>
              <Button variant="outline" onClick={() => router.push("/tasks")}>Manage Tasks</Button>
              <Button variant="ghost" onClick={() => router.push("/goals")}>Review Goals</Button>
            </div>
          </div>
        </Card>

        <Card padding="lg" variant="elevated">
          <h3 className="text-lg font-semibold text-foreground">Today&apos;s Summary</h3>
          <p className="mt-2 text-sm text-foreground/70">
            Work and focus durational analytics are calculated in encrypted form. Revisit the
            analytics page for detailed comparisons over time.
          </p>
          <dl className="mt-6 space-y-3 text-sm text-foreground/65">
            <div className="flex items-center justify-between rounded-lg bg-primary/5 px-4 py-3">
              <dt>Work Minutes</dt>
              <dd className="font-semibold text-primary">
                {formatMinutes(todayWorkTime ?? 0)}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-secondary/5 px-4 py-3">
              <dt>Focus Minutes</dt>
              <dd className="font-semibold text-secondary">
                {formatMinutes(todayFocusTime ?? 0)}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-foreground/5 px-4 py-3 dark:bg-white/10">
              <dt>Tasks Completed</dt>
              <dd className="font-semibold text-foreground">
                {completedTasks ?? 0}
              </dd>
            </div>
          </dl>
        </Card>
      </section>
    </AppShell>
  );
}
