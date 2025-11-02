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

interface TaskItem {
  id: number;
  name: string;
  completed: boolean;
}

export default function TasksPage() {
  const { isConnected, connect } = useMetaMask();
  const {
    createTask,
    completeTask,
    getTaskCounter,
    getTask,
    canRecord,
    message,
  } = useChronosFocus();
  const [taskName, setTaskName] = useState("");
  const [priority, setPriority] = useState("3");
  const [estimatedTime, setEstimatedTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshTasks = async () => {
    const counter = await getTaskCounter();
    const taskList: TaskItem[] = [];
    for (let i = 1; i <= counter; i++) {
      const task = await getTask(i);
      if (task) {
        taskList.push({
          id: i,
          name: task.name,
          completed: task.completed,
        });
      }
    }
    setTasks(taskList);
  };

  useEffect(() => {
    if (isConnected && canRecord) {
      const loadTasks = async () => {
        setIsLoading(true);
        await refreshTasks();
        setIsLoading(false);
      };
      loadTasks();
    } else {
      setIsLoading(false);
    }
  }, [isConnected, canRecord, getTaskCounter, getTask]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canRecord || !taskName || !estimatedTime) return;

    setIsSubmitting(true);
    const taskId = await createTask(taskName, parseInt(priority), parseInt(estimatedTime));
    setIsSubmitting(false);

    if (taskId) {
      setTaskName("");
      setPriority("3");
      setEstimatedTime("");
      await refreshTasks();
    }
  };

  const handleCompleteTask = async (taskId: number) => {
    if (!canRecord) return;
    await completeTask(taskId);
    await refreshTasks();
  };

  if (!isConnected) {
    return (
      <AppShell>
        <EmptyState
          title="Connect to manage encrypted tasks"
          description="Tasks retain encrypted priority and time estimates. Connect your wallet to create and complete items."
          actionLabel="Connect Wallet"
          onAction={connect}
          icon="🗂"
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        overline="Execution"
        title="Tasks"
        description="Create and complete encrypted tasks. Priorities and durations stay private while progress remains visible."
      />

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <Card variant="translucent" padding="lg" interactive>
          <h2 className="text-xl font-semibold text-foreground">Create Task</h2>
          <p className="mt-2 text-sm text-foreground/70">
            Add a new task with encrypted priority and estimated duration. Completion status remains
            in plaintext for quick overviews.
          </p>
          <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground">Task Name</label>
              <Input
                type="text"
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
                placeholder="Write quarterly report"
                required
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground">Priority (1-5)</label>
              <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="1">1 - Low</option>
                <option value="2">2</option>
                <option value="3">3 - Medium</option>
                <option value="4">4</option>
                <option value="5">5 - High</option>
              </Select>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground">Estimated Time (minutes)</label>
              <Input
                type="number"
                min="1"
                value={estimatedTime}
                onChange={(e) => setEstimatedTime(e.target.value)}
                placeholder="90"
                required
              />
            </div>
            <Button type="submit" block disabled={!canRecord || isSubmitting}>
              {isSubmitting ? "Creating…" : "Create Task"}
            </Button>
          </form>
          {message ? <p className="mt-4 text-sm text-foreground/60">{message}</p> : null}
        </Card>

        <Card variant="elevated" padding="lg">
          <h2 className="text-xl font-semibold text-foreground">Task List</h2>
          <p className="mt-2 text-sm text-foreground/70">
            Toggle tasks as you complete them. Each update triggers an encrypted on-chain write.
          </p>
          <div className="mt-5 space-y-3">
            {isLoading ? (
              <p className="text-sm text-foreground/60">Loading tasks…</p>
            ) : tasks.length === 0 ? (
              <p className="text-sm text-foreground/60">
                No tasks yet. Create your first task to begin tracking progress securely.
              </p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white/70 px-4 py-3 transition hover:border-primary/40 hover:shadow-md dark:border-neutral-700 dark:bg-neutral-900/70"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => handleCompleteTask(task.id)}
                      disabled={task.completed}
                      className="h-4 w-4 rounded border-neutral-300 text-primary focus:ring-primary"
                    />
                    <span
                      className={task.completed ? "line-through text-foreground/40" : "text-foreground"}
                    >
                      {task.name}
                    </span>
                  </div>
                  {task.completed ? (
                    <span className="text-xs font-medium uppercase tracking-wide text-secondary">
                      Completed
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCompleteTask(task.id)}
                    >
                      Mark complete
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
