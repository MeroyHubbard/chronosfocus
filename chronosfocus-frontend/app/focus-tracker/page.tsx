"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { MetricTile } from "@/components/ui/MetricTile";
import { useMetaMask } from "@/hooks/metamask/useMetaMaskProvider";
import { useChronosFocus } from "@/hooks/useChronosFocus";

function getTodayTimestamp(): bigint {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return BigInt(Math.floor(today.getTime() / 1000));
}

export default function FocusTrackerPage() {
  const { isConnected, connect } = useMetaMask();
  const {
    recordFocusTime,
    recordFocusInterruption,
    calculateFocusScore,
    getFocusTime,
    getFocusScore,
    canRecord,
    message,
  } = useChronosFocus();
  const [isFocusing, setIsFocusing] = useState(false);
  const [focusStartTime, setFocusStartTime] = useState<Date | null>(null);
  const [interruptions, setInterruptions] = useState(0);
  const [todayFocusTime, setTodayFocusTime] = useState<number | undefined>();
  const [focusScore, setFocusScore] = useState<number | undefined>();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (isConnected && canRecord) {
      const loadData = async () => {
        const today = getTodayTimestamp();
        const focusTime = await getFocusTime(today);
        setTodayFocusTime(focusTime);
        const score = await getFocusScore(today);
        setFocusScore(score);
      };
      loadData();
    }
  }, [isConnected, canRecord, getFocusTime, getFocusScore]);

  useEffect(() => {
    if (isFocusing && focusStartTime) {
      const update = () => {
        setElapsedSeconds(
          Math.max(0, Math.floor((Date.now() - focusStartTime.getTime()) / 1000)),
        );
      };
      update();
      const timer = setInterval(update, 1000);
      return () => clearInterval(timer);
    }
    setElapsedSeconds(0);
    return () => undefined;
  }, [isFocusing, focusStartTime]);

  const elapsedDisplay = useMemo(() => {
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    return `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
  }, [elapsedSeconds]);

  const handleStartFocus = () => {
    setIsFocusing(true);
    setFocusStartTime(new Date());
    setElapsedSeconds(0);
    setInterruptions(0);
  };

  const handleStopFocus = async () => {
    if (!focusStartTime) return;

    const endTime = new Date();
    const diffMinutes = Math.floor((endTime.getTime() - focusStartTime.getTime()) / 60000);

    if (diffMinutes > 0) {
      const today = getTodayTimestamp();
      await recordFocusTime(today, diffMinutes);

      if (interruptions > 0) {
        await recordFocusInterruption(today, interruptions);
      }

      await calculateFocusScore(today);

      const focusTime = await getFocusTime(today);
      setTodayFocusTime(focusTime);
      const score = await getFocusScore(today);
      setFocusScore(score);
    }

    setIsFocusing(false);
    setFocusStartTime(null);
    setElapsedSeconds(0);
    setInterruptions(0);
  };

  const handleInterruption = () => {
    setInterruptions((prev) => prev + 1);
  };

  if (!isConnected) {
    return (
      <AppShell>
        <EmptyState
          title="Connect to start encrypted focus sessions"
          description="ChronosFocus keeps every interruption and duration private. Connect your wallet to begin tracking."
          actionLabel="Connect Wallet"
          onAction={connect}
          icon="🧘"
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        overline="Deep Work"
        title="Focus Tracker"
        description="Monitor current focus sessions, interruptions, and encrypted scores to refine your productivity habits."
      />

      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <Card variant="translucent" padding="lg" interactive>
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Focus Session</h2>
              <p className="mt-2 text-sm text-foreground/70">
                Start a session to track duration in real time. Interruptions are counted locally and
                encrypted when you stop.
              </p>
            </div>

            {!isFocusing ? (
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-primary/20 bg-primary/5 px-6 py-8 text-center">
                <p className="text-sm text-primary">
                  Ready to dive into a distraction-free block.
                </p>
                <Button
                  size="lg"
                  variant="primary"
                  onClick={handleStartFocus}
                  disabled={!canRecord}
                >
                  Start Focus Session
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="rounded-2xl border border-secondary/30 bg-secondary/5 px-6 py-6 text-center">
                  <p className="text-sm uppercase tracking-wide text-secondary">Session in progress</p>
                  <p className="mt-3 text-3xl font-semibold text-secondary">{elapsedDisplay}</p>
                  <p className="mt-2 text-xs text-secondary/70">
                    Interruptions recorded locally. Submit when you stop.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button
                    variant="warning"
                    onClick={handleInterruption}
                    disabled={!canRecord}
                  >
                    Record Interruption ({interruptions})
                  </Button>
                  <Button variant="danger" onClick={handleStopFocus}>
                    Stop Focus
                  </Button>
                </div>
              </div>
            )}
            {message ? (
              <p className="text-sm text-foreground/60">{message}</p>
            ) : null}
          </div>
        </Card>

        <div className="grid gap-6">
          <MetricTile
            label="Today Focus Time"
            value={todayFocusTime !== undefined ? `${Math.floor((todayFocusTime ?? 0) / 60)}h ${(todayFocusTime ?? 0) % 60}m` : "—"}
            description="Encrypted total minutes accumulated today."
          />
          <MetricTile
            label="Focus Score"
            value={focusScore !== undefined ? `${focusScore}/100` : "—"}
            description="Weighs duration against interruptions for an encrypted productivity index."
          />
        </div>
      </div>
    </AppShell>
  );
}
