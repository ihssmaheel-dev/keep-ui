import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import {
  TaskIsland,
  type TaskIslandItem,
} from "@/registry/components/task-island";
import { TaskIsland as RadixTaskIsland } from "@/registry/components/radix/task-island";
import { TaskIsland as UISdkTaskIsland } from "@/registry/components/ui-sdk/task-island";

const SAMPLE_TASKS: TaskIslandItem[] = [
  {
    id: "export-csv",
    title: "Export Q4 ledger CSV",
    detail: "12,400 rows · 42% complete",
    status: "running",
    progress: 42,
    cancellable: true,
  },
  {
    id: "sync-crm",
    title: "Sync 84 customer contacts",
    detail: "Webhook returned 503",
    status: "failed",
    errorMessage: "Remote CRM timed out after 10s",
    retryable: true,
  },
  {
    id: "pdf-batch",
    title: "Generate PDF receipts",
    detail: "Waiting for worker slot",
    status: "queued",
    cancellable: true,
  },
  {
    id: "audit-log",
    title: "Archive November audit log",
    detail: "Saved 4.2 MB",
    status: "completed",
    progress: 100,
  },
];

describe("TaskIsland", () => {
  it("hides when empty by default and supports cancel, retry recovery, dismiss, and overflow", async () => {
    const onCancel = vi.fn();
    let rejectRetry!: (err?: unknown) => void;
    const onRetry = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((_res, reject) => {
            rejectRetry = reject;
          }),
      )
      .mockResolvedValueOnce(undefined);
    const onClearCompleted = vi.fn();

    const { rerender } = render(
      <TaskIsland tasks={[]} hideWhenEmpty position="inline" />,
    );
    expect(screen.queryByRole("region")).not.toBeInTheDocument();

    rerender(
      <TaskIsland
        tasks={SAMPLE_TASKS}
        position="inline"
        maxVisible={2}
        defaultExpanded
        onCancel={onCancel}
        onRetry={onRetry}
        onClearCompleted={onClearCompleted}
      />,
    );

    expect(screen.getByText("Export Q4 ledger CSV")).toBeInTheDocument();
    expect(screen.getByText("Sync 84 customer contacts")).toBeInTheDocument();
    expect(screen.queryByText("Generate PDF receipts")).not.toBeInTheDocument();

    // Expand overflow items
    fireEvent.click(screen.getByRole("button", { name: /\+2 more tasks/i }));
    expect(screen.getByText("Generate PDF receipts")).toBeInTheDocument();

    // Cancel running task
    fireEvent.click(
      screen.getByRole("button", { name: /Cancel: Export Q4 ledger CSV/i }),
    );
    expect(onCancel).toHaveBeenCalledWith(
      expect.objectContaining({ id: "export-csv" }),
    );

    // Retry failed task, verify duplicate click guard & error retention
    const retryBtn = screen.getByRole("button", {
      name: /Retry: Sync 84 customer contacts/i,
    });
    fireEvent.click(retryBtn);
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);

    await act(async () => {
      rejectRetry(new Error("CRM still unreachable"));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("CRM still unreachable");

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", {
          name: /Retry: Sync 84 customer contacts/i,
        }),
      );
    });
    expect(onRetry).toHaveBeenCalledTimes(2);

    // Clear done tasks
    fireEvent.click(screen.getByRole("button", { name: /Clear done/i }));
    expect(onClearCompleted).toHaveBeenCalledTimes(1);
  });

  it("supports Radix UI and UI SDK variants with zero axe violations", async () => {
    const variants = [
      { Comp: TaskIsland },
      { Comp: RadixTaskIsland },
      { Comp: UISdkTaskIsland },
    ] as const;

    for (const { Comp } of variants) {
      const { container, unmount } = render(
        <Comp
          tasks={SAMPLE_TASKS}
          position="inline"
          defaultExpanded
          onCancel={vi.fn()}
          onRetry={vi.fn()}
        />,
      );

      expect(screen.getByText("Export Q4 ledger CSV")).toBeInTheDocument();
      const results = await axe.run(container);
      expect(results.violations).toEqual([]);
      unmount();
    }
  });
});
