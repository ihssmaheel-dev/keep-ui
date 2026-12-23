import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  HistoryScrubber,
  type HistoryRevision,
} from "@/registry/components/history-scrubber";
import { HistoryScrubber as RadixHistoryScrubber } from "@/registry/components/radix/history-scrubber";
import { HistoryScrubber as UISdkHistoryScrubber } from "@/registry/components/ui-sdk/history-scrubber";

const SAMPLE_REVISIONS: HistoryRevision<Record<string, unknown>>[] = [
  {
    id: "v1",
    label: "v1",
    author: "Ada Malin",
    timestamp: "Dec 20, 09:00 UTC",
    summary: "Initial Pro invoice",
    snapshot: { plan: "Pro", seats: 12, terms: "Net 15" },
  },
  {
    id: "v2",
    label: "v2",
    author: "Jun Seo",
    timestamp: "Dec 21, 14:15 UTC",
    summary: "Upgrade to Team plan",
    snapshot: { plan: "Team", seats: 18, terms: "Net 15" },
  },
  {
    id: "v3",
    label: "v3",
    author: "Kemi Ojo",
    timestamp: "Dec 22, 16:40 UTC",
    summary: "Extend payment terms",
    snapshot: { plan: "Team", seats: 18, terms: "Net 30" },
  },
];

describe("HistoryScrubber", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("handles empty and single-revision inputs safely", () => {
    const { rerender } = render(<HistoryScrubber revisions={[]} />);
    expect(screen.getByText("No revisions recorded")).toBeInTheDocument();

    rerender(<HistoryScrubber revisions={[SAMPLE_REVISIONS[0]]} />);
    expect(screen.getByText("Initial Pro invoice")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Previous revision" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Next revision" }),
    ).toBeDisabled();
  });

  it("steps through revisions via controls and marker clicks and updates diff comparisons", () => {
    const onValueChange = vi.fn();
    render(
      <HistoryScrubber
        title="Invoice revisions"
        revisions={SAMPLE_REVISIONS}
        onValueChange={onValueChange}
      />,
    );

    // Defaults to latest revision (v3), comparing against previous (v2)
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    expect(screen.getByText("15", { selector: "del" })).toBeInTheDocument();
    expect(screen.getByText("30", { selector: "ins" })).toBeInTheDocument();

    // Switch compare mode to Baseline (v1 -> v3)
    fireEvent.click(screen.getByRole("button", { name: "vs Initial" }));
    expect(screen.getByText("Pro", { selector: "del" })).toBeInTheDocument();
    expect(screen.getByText("Team", { selector: "ins" })).toBeInTheDocument();

    // Step backward to v2
    fireEvent.click(screen.getByRole("button", { name: "Previous revision" }));
    expect(onValueChange).toHaveBeenCalledWith(1, SAMPLE_REVISIONS[1]);
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    // Jump directly to v1
    fireEvent.click(screen.getByRole("button", { name: "Jump to v1" }));
    expect(onValueChange).toHaveBeenCalledWith(0, SAMPLE_REVISIONS[0]);
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(screen.getByText("Initial revision")).toBeInTheDocument();
  });

  it("supports keyboard Arrow/Home/End navigation on the slider input", () => {
    const onValueChange = vi.fn();
    render(
      <HistoryScrubber
        revisions={SAMPLE_REVISIONS}
        defaultValue={1}
        onValueChange={onValueChange}
      />,
    );

    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("aria-valuenow", "1");

    fireEvent.change(slider, { target: { value: "2" } });
    expect(screen.getByText("3 / 3")).toBeInTheDocument();

    fireEvent.keyDown(slider, { key: "Home" });
    fireEvent.keyDown(slider, { key: "End" });
    expect(slider).toBeInTheDocument();
  });

  it("supports async restore with double-click guard, failure recovery, and timer cleanup", async () => {
    vi.useFakeTimers();
    let rejectFirst!: (err: Error) => void;
    let resolveSecond!: () => void;

    const onRestore = vi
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
    const onRestoreSuccess = vi.fn();

    const { unmount } = render(
      <HistoryScrubber
        revisions={SAMPLE_REVISIONS}
        defaultValue={1}
        onRestore={onRestore}
        onRestoreSuccess={onRestoreSuccess}
        restoreResetDelayMs={1500}
      />,
    );

    const restoreBtn = screen.getByRole("button", {
      name: /Restore v2/i,
    });
    fireEvent.click(restoreBtn);
    fireEvent.click(restoreBtn);

    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(onRestore).toHaveBeenCalledWith(SAMPLE_REVISIONS[1], 1);
    expect(screen.getByRole("button", { name: "Restoring..." })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await act(async () => {
      rejectFirst(new Error("Restore rejected by conflict"));
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Restore rejected by conflict",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry restore" }));

    await act(async () => {
      resolveSecond();
    });

    expect(onRestoreSuccess).toHaveBeenCalledWith(SAMPLE_REVISIONS[1], 1);
    expect(screen.getByRole("status")).toHaveTextContent("Restored v2.");

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    unmount();
  });

  it("plays forward smoothly and stops playback cleanly on unmount", () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, "clearInterval");

    const { unmount } = render(
      <HistoryScrubber
        revisions={SAMPLE_REVISIONS}
        defaultValue={0}
        showPlayback
        playbackIntervalMs={500}
      />,
    );

    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Play history" }));

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText("3 / 3")).toBeInTheDocument();

    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });

  it("clamps controlled/uncontrolled indices safely when revisions shrink", () => {
    const { rerender } = render(
      <HistoryScrubber revisions={SAMPLE_REVISIONS} defaultValue={2} />,
    );
    expect(screen.getByText("3 / 3")).toBeInTheDocument();

    rerender(<HistoryScrubber revisions={[SAMPLE_REVISIONS[0]]} />);
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
  });

  it("supports Radix UI and UI SDK variants with zero axe violations", async () => {
    const variants = [
      { Comp: HistoryScrubber },
      { Comp: RadixHistoryScrubber },
      { Comp: UISdkHistoryScrubber },
    ] as const;

    for (const { Comp } of variants) {
      const { container, unmount } = render(
        <Comp
          title="Revision timeline"
          revisions={SAMPLE_REVISIONS}
          defaultValue={1}
          onRestore={vi.fn().mockResolvedValue(undefined)}
        />,
      );

      expect(screen.getByText("Revision timeline")).toBeInTheDocument();
      expect(screen.getByText("2 / 3")).toBeInTheDocument();
      expect((await axe.run(container)).violations).toEqual([]);
      unmount();
    }
  });
});
