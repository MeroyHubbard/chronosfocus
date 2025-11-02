"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { useMetaMask } from "@/hooks/metamask/useMetaMaskProvider";
import { useChronosFocus } from "@/hooks/useChronosFocus";

function getTodayTimestamp(): bigint {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return BigInt(Math.floor(today.getTime() / 1000));
}

function getWeekEndTimestamp(): bigint {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1) + 6;
  const weekEnd = new Date(now.setDate(diff));
  weekEnd.setHours(23, 59, 59, 999);
  return BigInt(Math.floor(weekEnd.getTime() / 1000));
}

export default function GoalsPage() {
  const { isConnected, connect } = useMetaMask();
  const { setTimeGoal, getGoalCounter, canRecord, message } = useChronosFocus();
  const [goalType, setGoalType] = useState("0");
  const [targetTime, setTargetTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [goalCount, setGoalCount] = useState(0);

  useEffect(() => {
    if (isConnected && canRecord) {
      const loadGoalCount = async () => {
        const count = await getGoalCounter();
        setGoalCount(count);
      };
      loadGoalCount();
    }
  }, [isConnected, canRecord, getGoalCounter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canRecord || !targetTime) return;

    setIsSubmitting(true);
    const today = getTodayTimestamp();
    const endDate = goalType === "0" ? today + BigInt(86400) : getWeekEndTimestamp();

    const goalId = await setTimeGoal(parseInt(goalType), parseInt(targetTime), today, endDate);
    setIsSubmitting(false);

    if (goalId) {
      setTargetTime("");
      const count = await getGoalCounter();
      setGoalCount(count);
    }
  };

  if (!isConnected) {
    return (
      <AppShell>
        <EmptyState
          title="Connect to define encrypted goals"
          description="Daily and weekly targets remain private. Connect your wallet to set and track progress."
          actionLabel="Connect Wallet"
          onAction={connect}
          icon="🎯"
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        overline="Objectives"
        title="Goals"
        description="Set encrypted time-based goals and monitor progress without revealing individual entries."
      />

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <Card variant="translucent" padding="lg" interactive>
          <h2 className="text-xl font-semibold text-foreground">Set Goal</h2>
          <p className="mt-2 text-sm text-foreground/70">
            Choose a daily or weekly cadence, then enter your target minutes. Everything is encrypted
            before submission.
          </p>
          <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground">Goal Type</label>
              <Select value={goalType} onChange={(e) => setGoalType(e.target.value)}>
                <option value="0">Daily</option>
                <option value="1">Weekly</option>
              </Select>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground">Target Time (minutes)</label>
              <Input
                type="number"
                min="1"
                value={targetTime}
                onChange={(e) => setTargetTime(e.target.value)}
                placeholder="240"
                required
              />
            </div>
            <Button type="submit" block disabled={!canRecord || isSubmitting}>
              {isSubmitting ? "Setting…" : "Set Goal"}
            </Button>
          </form>
          {message ? <p className="mt-4 text-sm text-foreground/60">{message}</p> : null}
        </Card>

        <Card variant="elevated" padding="lg">
          <h2 className="text-xl font-semibold text-foreground">Your Goals</h2>
          <p className="mt-2 text-sm text-foreground/70">
            Goal metadata is stored on-chain, while progress values remain encrypted. You can refresh
            metrics anytime from the dashboard or analytics pages.
          </p>
          <div className="mt-6 grid gap-4">
            <div className="rounded-2xl bg-primary/10 px-4 py-4">
              <p className="text-xs uppercase tracking-wide text-primary">Total Goals Set</p>
              <p className="mt-1 text-2xl font-semibold text-primary">{goalCount}</p>
            </div>
            <div className="rounded-2xl bg-secondary/10 px-4 py-4 text-sm text-secondary">
              <p className="font-semibold">Encrypted progress</p>
              <p className="mt-1 text-secondary/80">
                Progress percentages are decrypted only when you authorize it, preserving your precise
                time investments.
              </p>
            </div>
            <div className="rounded-2xl border border-neutral-200/80 bg-white/70 px-4 py-4 text-sm text-foreground/70 dark:border-neutral-700 dark:bg-neutral-900/70">
              You can combine goals with focus sessions and task completions to maintain a healthy,
              privacy-first productivity streak.
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
