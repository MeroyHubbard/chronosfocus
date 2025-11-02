"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { MetricTile } from "@/components/ui/MetricTile";
import { EmptyState } from "@/components/ui/EmptyState";
import { useMetaMask } from "@/hooks/metamask/useMetaMaskProvider";
import { useChronosFocus } from "@/hooks/useChronosFocus";

function getTodayTimestamp(): bigint {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return BigInt(Math.floor(today.getTime() / 1000));
}

function getWeekStartTimestamp(): bigint {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const weekStart = new Date(now.setDate(diff));
  weekStart.setHours(0, 0, 0, 0);
  return BigInt(Math.floor(weekStart.getTime() / 1000));
}

export default function AnalyticsPage() {
  const { isConnected, connect } = useMetaMask();
  const {
    getWorkTime,
    getFocusTime,
    getEfficiencyScore,
    calculateEfficiencyScore,
    canGet,
    canRecord,
  } = useChronosFocus();
  const [weekData, setWeekData] = useState<
    Array<{ date: string; workTime: number; focusTime: number; efficiency: number }>
  >([]);
  const [averageWorkTime, setAverageWorkTime] = useState<number | undefined>();
  const [averageFocusTime, setAverageFocusTime] = useState<number | undefined>();
  const [averageEfficiency, setAverageEfficiency] = useState<number | undefined>();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isConnected && canGet) {
      const loadAnalytics = async () => {
        setIsLoading(true);
        const weekStart = getWeekStartTimestamp();
        const weekDataList = [] as typeof weekData;
        let totalWorkTime = 0;
        let totalFocusTime = 0;
        let totalEfficiency = 0;
        let daysWithData = 0;

        for (let i = 0; i < 7; i++) {
          const date = weekStart + BigInt(i * 86400);
          const dateObj = new Date(Number(date) * 1000);
          const dateStr = dateObj.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          });

          const [workTime, focusTime, efficiency] = await Promise.all([
            getWorkTime(date),
            getFocusTime(date),
            getEfficiencyScore(date),
          ]);

          if (workTime || focusTime || efficiency) {
            daysWithData++;
            totalWorkTime += workTime || 0;
            totalFocusTime += focusTime || 0;
            totalEfficiency += efficiency || 0;
          }

          weekDataList.push({
            date: dateStr,
            workTime: workTime || 0,
            focusTime: focusTime || 0,
            efficiency: efficiency || 0,
          });
        }

        setWeekData(weekDataList);
        setAverageWorkTime(daysWithData > 0 ? Math.floor(totalWorkTime / daysWithData) : 0);
        setAverageFocusTime(daysWithData > 0 ? Math.floor(totalFocusTime / daysWithData) : 0);
        setAverageEfficiency(daysWithData > 0 ? Math.floor(totalEfficiency / daysWithData) : 0);
        setIsLoading(false);
      };
      loadAnalytics();
    } else {
      setIsLoading(false);
    }
  }, [isConnected, canGet, getWorkTime, getFocusTime, getEfficiencyScore]);

  const handleCalculateEfficiency = async () => {
    if (!canRecord) return;
    const today = getTodayTimestamp();
    await calculateEfficiencyScore(today);

    const efficiency = await getEfficiencyScore(today);
    setWeekData((prev) => {
      const todayLabel = new Date(Number(today) * 1000).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
      const next = prev.map((day) =>
        day.date === todayLabel ? { ...day, efficiency: efficiency || 0 } : day,
      );
      return next;
    });
  };

  const summaryMetrics = useMemo(
    () => [
      {
        label: "Average Work Time",
        value: isLoading
          ? "…"
          : `${Math.floor((averageWorkTime ?? 0) / 60)}h ${(averageWorkTime ?? 0) % 60}m`,
        description: "Mean of encrypted work durations across the current week.",
      },
      {
        label: "Average Focus Time",
        value: isLoading
          ? "…"
          : `${Math.floor((averageFocusTime ?? 0) / 60)}h ${(averageFocusTime ?? 0) % 60}m`,
        description: "Average daily focus minutes, decrypted only for you.",
      },
      {
        label: "Average Efficiency",
        value: isLoading ? "…" : `${averageEfficiency ?? 0}/100`,
        description: "Weekly efficiency index combining tasks, time, and focus.",
      },
    ],
    [isLoading, averageWorkTime, averageFocusTime, averageEfficiency],
  );

  if (!isConnected) {
    return (
      <AppShell>
        <EmptyState
          title="Connect to explore analytics"
          description="Review encrypted time, focus, and efficiency trends after connecting your wallet."
          actionLabel="Connect Wallet"
          onAction={connect}
          icon="📈"
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        overline="Insights"
        title="Analytics"
        description="A privacy-preserving overview of your weekly performance across work, focus, and efficiency."
        actions={
          canRecord ? (
            <Button variant="primary" onClick={handleCalculateEfficiency}>
              Calculate Efficiency
            </Button>
          ) : null
        }
      />

      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {summaryMetrics.map((metric) => (
          <MetricTile
            key={metric.label}
            label={metric.label}
            value={metric.value}
            description={metric.description}
          />
        ))}
      </section>

      <section className="mt-12 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <Card variant="translucent" padding="lg" interactive>
          <h2 className="text-xl font-semibold text-foreground">Weekly Timeline</h2>
          <p className="mt-2 text-sm text-foreground/70">
            Each day aggregates encrypted minutes and efficiency scores. Hovering over a row can help
            identify productive patterns while your granular data stays private.
          </p>
          <div className="mt-6">
            {isLoading ? (
              <p className="text-sm text-foreground/60">Loading data…</p>
            ) : (
              <ul className="space-y-3">
                {weekData.map((day) => (
                  <li
                    key={day.date}
                    className="flex flex-col gap-2 rounded-2xl border border-neutral-200/80 bg-white/70 px-4 py-3 transition hover:border-primary/30 hover:shadow-md dark:border-neutral-700 dark:bg-neutral-900/70"
                  >
                    <div className="flex items-center justify-between text-sm font-medium text-foreground">
                      <span>{day.date}</span>
                      <span className="text-primary">{day.efficiency}/100</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-foreground/60">
                      <span>Work: {Math.floor(day.workTime / 60)}h {day.workTime % 60}m</span>
                      <span>Focus: {Math.floor(day.focusTime / 60)}h {day.focusTime % 60}m</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card variant="elevated" padding="lg">
          <h2 className="text-xl font-semibold text-foreground">How scores are computed</h2>
          <p className="mt-3 text-sm text-foreground/70">
            Efficiency combines task completion rate, time utilization, and focus score using weighted
            averages. Trigger a recalculation whenever you log new activity to refresh the encrypted
            index.
          </p>
          <div className="mt-6 space-y-4 text-sm text-foreground/65">
            <div className="rounded-xl bg-primary/10 px-4 py-4">
              <p className="font-semibold text-primary">Task Completion (50%)</p>
              <p className="mt-1">
                Completed tasks are tallied on-chain while priorities remain encrypted.
              </p>
            </div>
            <div className="rounded-xl bg-secondary/10 px-4 py-4">
              <p className="font-semibold text-secondary">Time Utilization (30%)</p>
              <p className="mt-1">
                Work and break minutes feed the utilization component without exposing raw entries.
              </p>
            </div>
            <div className="rounded-xl bg-primary/5 px-4 py-4 dark:bg-neutral-800/80">
              <p className="font-semibold text-foreground">Focus Score (20%)</p>
              <p className="mt-1">
                Session length and interruptions determine a privacy-preserving focus index.
              </p>
            </div>
          </div>
        </Card>
      </section>
    </AppShell>
  );
}
