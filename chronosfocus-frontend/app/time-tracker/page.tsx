"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { useChronosFocus } from "@/hooks/useChronosFocus";
import { useMetaMask } from "@/hooks/metamask/useMetaMaskProvider";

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

function formatMinutes(totalMinutes?: number) {
  if (totalMinutes === undefined) return "—";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export default function TimeTrackerPage() {
  const { isConnected, connect } = useMetaMask();
  const { recordWorkTime, getWorkTime, canRecord, message } = useChronosFocus();
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [todayTotal, setTodayTotal] = useState<number | undefined>();
  const [weekTotal, setWeekTotal] = useState<number | undefined>();

  useEffect(() => {
    if (isConnected && canRecord) {
      const loadStats = async () => {
        const today = getTodayTimestamp();
        const weekStart = getWeekStartTimestamp();

        const todayMinutes = await getWorkTime(today);
        setTodayTotal(todayMinutes);

        let weekMinutes = 0;
        for (let i = 0; i < 7; i++) {
          const date = weekStart + BigInt(i * 86400);
          const minutes = await getWorkTime(date);
          weekMinutes += minutes || 0;
        }
        setWeekTotal(weekMinutes);
      };
      loadStats();
    }
  }, [isConnected, canRecord, getWorkTime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canRecord || !startTime || !endTime) return;

    const start = new Date(`2000-01-01T${startTime}`);
    const end = new Date(`2000-01-01T${endTime}`);
    const diffMinutes = Math.floor((end.getTime() - start.getTime()) / 60000);

    if (diffMinutes <= 0) {
      alert("End time must be after start time");
      return;
    }

    setIsSubmitting(true);
    const today = getTodayTimestamp();
    await recordWorkTime(today, diffMinutes);
    setIsSubmitting(false);
    setStartTime("");
    setEndTime("");

    const todayMinutes = await getWorkTime(today);
    setTodayTotal(todayMinutes);
  };

  if (!isConnected) {
    return (
      <AppShell>
        <EmptyState
          title="Connect to record your work sessions"
          description="Your entries remain encrypted at all times. Connect your wallet to submit new records."
          actionLabel="Connect Wallet"
          onAction={connect}
          icon="⏱"
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        overline="Tracking"
        title="Time Tracker"
        description="Record encrypted work sessions and review your total minutes for today and this week."
      />

      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <Card variant="translucent" padding="lg" interactive>
          <h2 className="text-xl font-semibold text-foreground">Record Time</h2>
          <p className="mt-2 text-sm text-foreground/70">
            Choose the start and end time for your work session. The duration is encrypted before it
            leaves your device.
          </p>
          <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground">Start Time</label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground">End Time</label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              block
              disabled={!canRecord || isSubmitting}
            >
              {isSubmitting ? "Recording…" : "Record Work Time"}
            </Button>
          </form>
          {message ? (
            <p className="mt-4 text-sm text-foreground/60">{message}</p>
          ) : null}
        </Card>

        <Card variant="elevated" padding="lg">
          <h2 className="text-xl font-semibold text-foreground">Statistics</h2>
          <p className="mt-2 text-sm text-foreground/70">
            Both daily and weekly totals are computed in encrypted form. Only aggregated minutes are
            revealed to you.
          </p>
          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-primary/10 px-4 py-4">
              <p className="text-xs uppercase tracking-wide text-primary">Today</p>
              <p className="mt-1 text-2xl font-semibold text-primary">
                {formatMinutes(todayTotal)}
              </p>
            </div>
            <div className="rounded-xl bg-secondary/10 px-4 py-4">
              <p className="text-xs uppercase tracking-wide text-secondary">This Week</p>
              <p className="mt-1 text-2xl font-semibold text-secondary">
                {formatMinutes(weekTotal)}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
