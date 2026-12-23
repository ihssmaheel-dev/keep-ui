import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  UndoDock,
  type UndoDockAction,
} from "@/registry/components/undo-dock";
import { UndoDock as RadixUndoDock } from "@/registry/components/radix/undo-dock";
import { UndoDock as UISdkUndoDock } from "@/registry/components/ui-sdk/undo-dock";

const SAMPLE_ITEMS: UndoDockAction[] = [
  {
    id: "inv-1",
    title: "Archive invoice INV-2026-0842",
    description: "Acme Corp · $1,426.00",
  },
  {
    id: "inv-2",
    title: "Revoke staging token",
    description: "tok_stage_88f1",
  },
];

describe("UndoDock", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("hides when empty by default and shows clean empty card when hideWhenEmpty=false", () => {
    const { container, rerender } = render(
      <UndoDock items={[]} onCommit={vi.fn()} onUndo={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <UndoDock
        items={[]}
        hideWhenEmpty={false}
        onCommit={vi.fn()}
        onUndo={vi.fn()}
      />,
    );
    expect(screen.getByText("No pending actions")).toBeInTheDocument();
  });

  it("counts down and commits automatically when countdown completes", async () => {
    vi.useFakeTimers();
    const onCommit = vi.fn().mockResolvedValue(undefined);
    const onCommitSuccess = vi.fn();

    render(
      <UndoDock
        items={[SAMPLE_ITEMS[0]]}
        durationMs={3000}
        onCommit={onCommit}
        onCommitSuccess={onCommitSuccess}
        onUndo={vi.fn()}
      />,
    );

    expect(screen.getByText("3s")).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(3100);
    });

    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith(SAMPLE_ITEMS[0]);
    expect(onCommitSuccess).toHaveBeenCalledWith(SAMPLE_ITEMS[0]);
  });

  it("supports immediate undo and pauses countdown on hover and focus", async () => {
    vi.useFakeTimers();
    const onCommit = vi.fn();
    const onUndo = vi.fn();

    render(
      <UndoDock
        items={[SAMPLE_ITEMS[0]]}
        durationMs={3000}
        pauseOnHover
        pauseOnFocus
        onCommit={onCommit}
        onUndo={onUndo}
      />,
    );

    const region = screen.getByRole("region");
    fireEvent.mouseEnter(region);
    expect(screen.getByText("Paused")).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    expect(onCommit).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Undo Archive invoice INV-2026-0842",
      }),
    );
    expect(onUndo).toHaveBeenCalledWith(SAMPLE_ITEMS[0]);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("resets hover/focus pause state when dock empties and reopens", () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <UndoDock
        items={[SAMPLE_ITEMS[0]]}
        durationMs={3000}
        onCommit={vi.fn()}
        onUndo={vi.fn()}
      />,
    );

    fireEvent.mouseEnter(screen.getByRole("region"));
    expect(screen.getByText("Paused")).toBeInTheDocument();

    rerender(<UndoDock items={[]} onCommit={vi.fn()} onUndo={vi.fn()} />);
    rerender(
      <UndoDock
        items={[SAMPLE_ITEMS[1]]}
        durationMs={3000}
        onCommit={vi.fn()}
        onUndo={vi.fn()}
      />,
    );
    expect(screen.queryByText("Paused")).not.toBeInTheDocument();
  });

  it("keeps failed commits visible with Retry and Undo recovery and guards double clicks", async () => {
    let rejectFirst!: (err: Error) => void;
    let resolveSecond!: () => void;

    const onCommit = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((_resolve, reject) => {
            rejectFirst = reject;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveSecond = resolve;
          }),
      );
    const onCommitError = vi.fn();
    const onCommitSuccess = vi.fn();

    render(
      <UndoDock
        items={[SAMPLE_ITEMS[0]]}
        durationMs={5000}
        allowCommitNow
        onCommit={onCommit}
        onCommitError={onCommitError}
        onCommitSuccess={onCommitSuccess}
        onUndo={vi.fn()}
      />,
    );

    const commitBtn = screen.getByRole("button", {
      name: "Commit now: Archive invoice INV-2026-0842",
    });
    fireEvent.click(commitBtn);
    fireEvent.click(commitBtn);

    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: "Committing..." }),
    ).toHaveAttribute("aria-disabled", "true");

    await act(async () => {
      rejectFirst(new Error("Foreign key lock active"));
    });

    expect(onCommitError).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Foreign key lock active",
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Retry Archive invoice INV-2026-0842",
      }),
    );
    await act(async () => {
      resolveSecond();
    });

    expect(onCommitSuccess).toHaveBeenCalledWith(SAMPLE_ITEMS[0]);
  });

  it("registers beforeunload warning only while pending actions exist and cleans up on unmount", () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, "clearInterval");

    const { rerender, unmount } = render(
      <UndoDock
        items={[SAMPLE_ITEMS[0]]}
        durationMs={5000}
        onCommit={vi.fn()}
        onUndo={vi.fn()}
      />,
    );

    const eventWithItems = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(eventWithItems);
    expect(eventWithItems.defaultPrevented).toBe(true);

    rerender(
      <UndoDock items={[]} onCommit={vi.fn()} onUndo={vi.fn()} />,
    );
    const eventEmpty = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(eventEmpty);
    expect(eventEmpty.defaultPrevented).toBe(false);

    rerender(
      <UndoDock items={SAMPLE_ITEMS} onCommit={vi.fn()} onUndo={vi.fn()} />,
    );
    unmount();
    expect(clearSpy).toHaveBeenCalled();

    const eventAfterUnmount = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(eventAfterUnmount);
    expect(eventAfterUnmount.defaultPrevented).toBe(false);
  });

  it("collapses overflow items cleanly when queue exceeds maxVisible", () => {
    const manyItems: UndoDockAction[] = [
      ...SAMPLE_ITEMS,
      { id: "inv-3", title: "Delete draft #14" },
      { id: "inv-4", title: "Purge stale webhook log" },
    ];

    render(
      <UndoDock
        items={manyItems}
        maxVisible={2}
        onCommit={vi.fn()}
        onUndo={vi.fn()}
      />,
    );

    expect(
      screen.getByText("Archive invoice INV-2026-0842"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Delete draft #14")).not.toBeInTheDocument();

    const overflowBtn = screen.getByRole("button", { name: /\+2 more/i });
    fireEvent.click(overflowBtn);
    expect(screen.getByText("Delete draft #14")).toBeInTheDocument();
    expect(screen.getByText("Purge stale webhook log")).toBeInTheDocument();
  });

  it("supports Radix UI and UI SDK variants cleanly with zero axe violations", async () => {
    const variants = [
      { Comp: UndoDock },
      { Comp: RadixUndoDock },
      { Comp: UISdkUndoDock },
    ] as const;

    for (const { Comp } of variants) {
      const { container, unmount } = render(
        <Comp
          position="inline"
          title="Queued changes"
          items={SAMPLE_ITEMS}
          onCommit={vi.fn()}
          onUndo={vi.fn()}
        />,
      );

      expect(screen.getByText("Queued changes")).toBeInTheDocument();
      expect((await axe.run(container)).violations).toEqual([]);
      unmount();
    }
  });
});
