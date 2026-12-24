"use client";

import * as React from "react";
import { Plus, RotateCcw } from "lucide-react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import { Button } from "@/components/ui/button";
import {
  TaskIsland as BaseTaskIsland,
  type TaskIslandItem,
} from "@/registry/components/task-island";
import { TaskIsland as RadixTaskIsland } from "@/registry/components/radix/task-island";
import { TaskIsland as UISdkTaskIsland } from "@/registry/components/ui-sdk/task-island";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

const INITIAL_TASKS: TaskIslandItem[] = [
  {
    id: "ledger-export",
    title: "Export Q4 invoice ledger CSV",
    detail: "8,420 of 12,000 rows · 70%",
    status: "running",
    progress: 70,
    cancellable: true,
  },
  {
    id: "webhook-replay",
    title: "Replay 36 failed billing webhooks",
    detail: "2 attempts timed out",
    status: "failed",
    errorMessage: "Partner endpoint returned 504 Gateway Timeout.",
    retryable: true,
  },
  {
    id: "tax-receipts",
    title: "Generate PDF tax receipts",
    detail: "Queued behind ledger export",
    status: "queued",
    cancellable: true,
  },
  {
    id: "audit-archive",
    title: "Archive November audit snapshot",
    detail: "Saved 4.2 MB to vault",
    status: "completed",
    progress: 100,
  },
];

export function TaskIslandDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [tasks, setTasks] = React.useState<TaskIslandItem[]>(INITIAL_TASKS);
  const [counter, setCounter] = React.useState(1);

  const IslandComponent =
    primitive === "radix"
      ? RadixTaskIsland
      : primitive === "ui-sdk"
        ? UISdkTaskIsland
        : BaseTaskIsland;

  const scenarioTasks: TaskIslandItem[] = tasks.map((task, idx) => {
    if (idx !== 0) return task;
    if (scenario === "loading") {
      return { ...task, status: "running", progress: 45 };
    }
    if (scenario === "error") {
      return {
        ...task,
        status: "failed",
        errorMessage: "Storage bucket quota exceeded during export.",
        retryable: true,
      };
    }
    if (scenario === "success") {
      return {
        ...task,
        status: "completed",
        progress: 100,
        detail: "Completed · 12,000 rows exported",
      };
    }
    return task;
  });

  function enqueueMockUpload() {
    const nextNum = counter;
    setCounter((prev) => prev + 1);
    setTasks((prev) => [
      {
        id: `batch-job-${nextNum}`,
        title: `Re-index customer invoices (#${nextNum})`,
        detail: "Processing batch · 35%",
        status: "running",
        progress: 35,
        cancellable: true,
      },
      ...prev,
    ]);
  }

  return (
    <div className="w-full max-w-xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={enqueueMockUpload}
          >
            <Plus className="size-3" aria-hidden="true" />
            Queue job
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setTasks(INITIAL_TASKS)}
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            Reset tasks
          </Button>
        </div>
        <span className="text-[11px] text-muted-foreground">
          {tasks.length} {tasks.length === 1 ? "task" : "tasks"} tracked
        </span>
      </div>

      <IslandComponent
        position="inline"
        title="Background jobs"
        maxVisible={3}
        hideWhenEmpty={false}
        tasks={scenarioTasks}
        onCancel={async (task) => {
          await new Promise((resolve) => setTimeout(resolve, 250));
          setTasks((prev) =>
            prev.map((t) =>
              t.id === task.id
                ? { ...t, status: "cancelled", detail: "Cancelled by user" }
                : t,
            ),
          );
        }}
        onRetry={async (task) => {
          await new Promise((resolve) => setTimeout(resolve, 350));
          setTasks((prev) =>
            prev.map((t) =>
              t.id === task.id
                ? {
                    ...t,
                    status: "completed",
                    progress: 100,
                    errorMessage: undefined,
                    detail: "Recovered & completed on retry",
                  }
                : t,
            ),
          );
        }}
        onDismiss={(task) => {
          setTasks((prev) => prev.filter((t) => t.id !== task.id));
        }}
        onClearCompleted={() => {
          setTasks((prev) =>
            prev.filter(
              (t) => t.status !== "completed" && t.status !== "cancelled",
            ),
          );
        }}
      />
    </div>
  );
}
