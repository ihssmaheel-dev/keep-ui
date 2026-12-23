import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChangeReviewBar } from "@/registry/components/change-review-bar";
import { ChangeReviewBar as RadixChangeReviewBar } from "@/registry/components/radix/change-review-bar";
import { ChangeReviewBar as UISdkChangeReviewBar } from "@/registry/components/ui-sdk/change-review-bar";
import { revertDiffPath } from "@/registry/lib/diff";

describe("ChangeReviewBar", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders clean empty state and supports hideWhenClean", () => {
    const baseline = { tier: "Pro", seats: 12 };
    const { container, rerender } = render(
      <ChangeReviewBar before={baseline} after={baseline} />,
    );

    expect(screen.getByText("No unsaved changes")).toBeInTheDocument();

    rerender(
      <ChangeReviewBar before={baseline} after={baseline} hideWhenClean />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("expands nested object, array, and Date diffs and reverts individual fields", () => {
    const beforeDate = new Date("2026-03-01T00:00:00.000Z");
    const afterDate = new Date("2026-04-01T00:00:00.000Z");

    const before = {
      tier: "Pro",
      billing: { terms: "Net 15", autoRenew: true },
      items: [{ qty: 2 }],
      dueDate: beforeDate,
    };
    const after = {
      tier: "Team",
      billing: { terms: "Net 30", autoRenew: true },
      items: [{ qty: 5 }, { qty: 1 }],
      dueDate: afterDate,
    };

    const onRevertField = vi.fn();
    render(
      <ChangeReviewBar
        before={before}
        after={after}
        fieldLabels={{
          "billing.terms": "Payment terms",
          "items[0].qty": "Seat pack qty",
        }}
        onRevertField={onRevertField}
      />,
    );

    expect(screen.getByText("5 changes")).toBeInTheDocument();

    const reviewTrigger = screen.getByRole("button", { name: /Review/i });
    expect(reviewTrigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(reviewTrigger);
    expect(reviewTrigger).toHaveAttribute("aria-expanded", "true");

    expect(screen.getByText("Payment terms")).toBeInTheDocument();
    expect(screen.getByText("Seat pack qty")).toBeInTheDocument();
    expect(screen.getByText("2026-03-01T00:00:00.000Z")).toBeInTheDocument();
    expect(screen.getByText("2026-04-01T00:00:00.000Z")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Revert Payment terms" }),
    );
    expect(onRevertField).toHaveBeenCalledWith(
      "billing.terms",
      "Net 15",
      expect.objectContaining({
        tier: "Team",
        billing: { terms: "Net 15", autoRenew: true },
      }),
    );

    // Collapses cleanly on Escape
    fireEvent.keyDown(screen.getByRole("region"), { key: "Escape" });
    expect(reviewTrigger).toHaveAttribute("aria-expanded", "false");
  });

  it("immutably reverts array additions and Date instances via revertDiffPath", () => {
    const d1 = new Date("2026-01-10T00:00:00.000Z");
    const d2 = new Date("2026-02-10T00:00:00.000Z");

    const before = { tags: ["core"], due: d1 };
    const after = { tags: ["core", "priority"], due: d2 };

    const revertedTag = revertDiffPath(before, after, "tags[1]");
    expect(revertedTag.tags).toEqual(["core"]);
    expect(after.tags).toEqual(["core", "priority"]);

    const revertedDate = revertDiffPath(before, after, "due");
    expect(revertedDate.due).toEqual(d1);
    expect(revertedDate.due).not.toBe(d1);

    const withAdded = { meta: { note: "Initial" } } as Record<string, unknown>;
    const afterAdded = { meta: { note: "Initial", extra: "Temp" } };
    expect(revertDiffPath(withAdded, afterAdded, "meta.extra")).toEqual({
      meta: { note: "Initial" },
    });
  });

  it("handles falsy values (0, false, NaN, empty string) without dropping changes", () => {
    render(
      <ChangeReviewBar
        defaultExpanded
        before={{ count: 0, active: false, note: "", score: Number.NaN }}
        after={{ count: 1, active: true, note: "Ready", score: Number.NaN }}
      />,
    );

    expect(screen.getByText("3 changes")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.getByText("false")).toBeInTheDocument();
  });

  it("guards double clicks on Save, preserves edits on failure, and recovers on retry", async () => {
    vi.useFakeTimers();
    let rejectFirst!: (error: Error) => void;
    let resolveSecond!: () => void;

    const onSave = vi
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

    const onSaveError = vi.fn();
    const onSaveSuccess = vi.fn();

    render(
      <ChangeReviewBar
        before={{ seats: 12 }}
        after={{ seats: 18 }}
        onSave={onSave}
        onSaveError={onSaveError}
        onSaveSuccess={onSaveSuccess}
        saveResetDelayMs={1500}
      />,
    );

    const saveBtn = screen.getByRole("button", { name: "Save changes" });
    fireEvent.click(saveBtn);
    fireEvent.click(saveBtn);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Saving..." })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await act(async () => {
      rejectFirst(new Error("Server unavailable"));
    });

    expect(onSaveError).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert")).toHaveTextContent("Server unavailable");
    const retryBtn = screen.getByRole("button", { name: "Retry save" });

    fireEvent.click(retryBtn);
    await act(async () => {
      resolveSecond();
    });

    expect(onSaveSuccess).toHaveBeenCalledWith({ seats: 18 });
    expect(screen.getByRole("status")).toHaveTextContent("Changes saved.");

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).toBeInTheDocument();
  });

  it("cleans up timers safely if unmounted mid-save or during reset timer", async () => {
    vi.useFakeTimers();
    let resolveSave!: () => void;
    const onSaveSuccess = vi.fn();

    const { unmount } = render(
      <ChangeReviewBar
        before={{ tier: "Pro" }}
        after={{ tier: "Team" }}
        onSave={
          () =>
            new Promise<void>((resolve) => {
              resolveSave = resolve;
            })
        }
        onSaveSuccess={onSaveSuccess}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    unmount();

    await act(async () => {
      resolveSave();
    });
    expect(onSaveSuccess).not.toHaveBeenCalled();

    act(() => {
      vi.runOnlyPendingTimers();
    });
  });

  it("supports Radix UI and UI SDK variants with consistent callbacks and zero axe violations", async () => {
    const variants = [
      { name: "Base UI", Comp: ChangeReviewBar },
      { name: "Radix UI", Comp: RadixChangeReviewBar },
      { name: "UI SDK", Comp: UISdkChangeReviewBar },
    ] as const;

    for (const { Comp } of variants) {
      const onDiscard = vi.fn();
      const { container, unmount } = render(
        <Comp
          position="inline"
          defaultExpanded
          title="Invoice draft"
          before={{ tier: "Pro", seats: 12 }}
          after={{ tier: "Team", seats: 18 }}
          onDiscard={onDiscard}
        />,
      );

      expect(screen.getByText("Invoice draft")).toBeInTheDocument();
      expect(screen.getByText("2 changes")).toBeInTheDocument();
      expect(screen.getByText("tier")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Discard" }));
      expect(onDiscard).toHaveBeenCalledWith({ tier: "Pro", seats: 12 });

      const results = await axe.run(container);
      expect(results.violations).toEqual([]);
      unmount();
    }
  });
});
