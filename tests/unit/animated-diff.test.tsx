import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnimatedDiff } from "@/registry/components/animated-diff";
import { AnimatedDiff as RadixAnimatedDiff } from "@/registry/components/radix/animated-diff";
import { AnimatedDiff as UISdkAnimatedDiff } from "@/registry/components/ui-sdk/animated-diff";

describe("AnimatedDiff", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders an unchanged state when before and after are identical", () => {
    render(
      <AnimatedDiff
        before={{ tier: "Pro", seats: 12 }}
        after={{ tier: "Pro", seats: 12 }}
      />,
    );

    expect(screen.getByText("No changes")).toBeInTheDocument();
  });

  it("renders inline scalar diffs with del/ins semantics and custom formatter", () => {
    render(
      <AnimatedDiff
        before={940}
        after={1426}
        formatValue={(v) => `$${v}`}
      />,
    );

    const del = screen.getByText("$940", { selector: "del" });
    const ins = screen.getByText("$1426", { selector: "ins" });
    expect(del).toBeInTheDocument();
    expect(ins).toBeInTheDocument();
  });

  it("handles falsy and special primitive values (0, false, NaN, null, Date)", () => {
    const d1 = new Date("2026-01-15T00:00:00.000Z");
    const d2 = new Date("2026-02-01T00:00:00.000Z");

    const { rerender } = render(<AnimatedDiff before={0} after={false} />);
    expect(screen.getByText("0", { selector: "del" })).toBeInTheDocument();
    expect(screen.getByText("false", { selector: "ins" })).toBeInTheDocument();

    rerender(<AnimatedDiff before={Number.NaN} after={Number.NaN} />);
    expect(screen.getByText("No changes")).toBeInTheDocument();

    rerender(<AnimatedDiff before={d1} after={d2} />);
    expect(
      screen.getByText("2026-01-15T00:00:00.000Z", { selector: "del" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("2026-02-01T00:00:00.000Z", { selector: "ins" }),
    ).toBeInTheDocument();
  });

  it("diffs words in single-line strings", () => {
    render(
      <AnimatedDiff
        before="Payment terms: Net 15 on standard plans"
        after="Payment terms: Net 30 on Team plans"
        granularity="word"
      />,
    );

    expect(screen.getByText("15", { selector: "del" })).toBeInTheDocument();
    expect(screen.getByText("30", { selector: "ins" })).toBeInTheDocument();
    expect(screen.getByText("standard", { selector: "del" })).toBeInTheDocument();
    expect(screen.getByText("Team", { selector: "ins" })).toBeInTheDocument();
  });

  it("supports nested objects, arrays, and circular object guards", () => {
    const circular: Record<string, unknown> = { name: "Alpha" };
    circular.self = circular;

    const { rerender } = render(
      <AnimatedDiff
        before={{
          tier: "Pro",
          billing: { terms: "Net 15", unchangedField: "USD" },
          tags: ["core", "v1"],
        }}
        after={{
          tier: "Team",
          billing: { terms: "Net 30", unchangedField: "USD" },
          tags: ["core", "v2"],
          approved: true,
        }}
      />,
    );

    expect(screen.getByText("tier")).toBeInTheDocument();
    expect(screen.getByText("billing.terms")).toBeInTheDocument();
    expect(screen.getByText("tags[1]")).toBeInTheDocument();
    expect(screen.getByText("approved")).toBeInTheDocument();

    // Unchanged field is collapsed behind Base UI Collapsible trigger by default
    const unchangedToggle = screen.getByRole("button", {
      name: /2 unchanged/i,
    });
    expect(unchangedToggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(unchangedToggle);
    expect(unchangedToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("billing.unchangedField")).toBeInTheDocument();

    // Circular objects should never throw
    rerender(<AnimatedDiff before={{ name: "Alpha" }} after={circular} />);
    expect(screen.getByText("self")).toBeInTheDocument();
  });

  it("supports switching between inline, unified, and split modes", () => {
    const onModeChange = vi.fn();
    render(
      <AnimatedDiff
        before={{ tier: "Pro", seats: 12 }}
        after={{ tier: "Team", seats: 18 }}
        showModeToggle
        defaultMode="unified"
        onModeChange={onModeChange}
      />,
    );

    const splitBtn = screen.getByRole("button", { name: "Split" });
    fireEvent.click(splitBtn);

    expect(onModeChange).toHaveBeenCalledWith("split");
    expect(screen.getByText("Before")).toBeInTheDocument();
    expect(screen.getByText("After")).toBeInTheDocument();
  });

  it("does not pulse when re-rendered with structurally equal object references", () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <AnimatedDiff
        before={{ tier: "Pro", seats: 12 }}
        after={{ tier: "Team", seats: 18 }}
      />,
    );
    const region = screen.getByRole("region");
    expect(region).toHaveAttribute("data-animating", "false");

    rerender(
      <AnimatedDiff
        before={{ tier: "Pro", seats: 12 }}
        after={{ tier: "Team", seats: 18 }}
      />,
    );
    expect(region).toHaveAttribute("data-animating", "false");
  });

  it("highlights changed words inside structured object string fields and split views", () => {
    render(
      <AnimatedDiff
        before={{ policy: "Auto-archive stale drafts after 14 days" }}
        after={{ policy: "Auto-archive stale drafts after 30 days" }}
        showModeToggle
      />,
    );

    expect(screen.getByText("14", { selector: "del" })).toBeInTheDocument();
    expect(screen.getByText("30", { selector: "ins" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Split" }));
    expect(screen.getByText("14", { selector: "del" })).toBeInTheDocument();
    expect(screen.getByText("30", { selector: "ins" })).toBeInTheDocument();
  });

  it("cleans up highlight timers on rapid prop updates and unmount", () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, "clearTimeout");

    const { rerender, unmount } = render(<AnimatedDiff before={10} after={20} />);
    const region = screen.getByRole("region");

    rerender(<AnimatedDiff before={10} after={30} />);
    expect(region).toHaveAttribute("data-animating", "true");

    rerender(<AnimatedDiff before={10} after={40} />);
    expect(clearSpy).toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(region).toHaveAttribute("data-animating", "false");

    rerender(<AnimatedDiff before={10} after={50} />);
    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });

  it("handles multiline line insertions without shifting unchanged trailing lines", () => {
    render(
      <AnimatedDiff
        before={"Line A\nLine C"}
        after={"Line A\nLine B\nLine C"}
      />,
    );

    expect(screen.getByText("Line B", { selector: "ins" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /2 unchanged/i })).toBeInTheDocument();
  });

  it("renders Radix UI and UI SDK variants with consistent behavior", async () => {
    const onRadixMode = vi.fn();
    const { container, rerender } = render(
      <RadixAnimatedDiff
        title="Radix diff"
        before={{ tier: "Pro", stable: "yes" }}
        after={{ tier: "Team", stable: "yes" }}
        showModeToggle
        onModeChange={onRadixMode}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Split" }));
    expect(onRadixMode).toHaveBeenCalledWith("split");
    expect((await axe.run(container)).violations).toEqual([]);

    const onSdkMode = vi.fn();
    rerender(
      <UISdkAnimatedDiff
        title="UI SDK diff"
        before={{ tier: "Pro", stable: "yes" }}
        after={{ tier: "Team", stable: "yes" }}
        showModeToggle
        onModeChange={onSdkMode}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Split" }));
    expect(onSdkMode).toHaveBeenCalledWith("split");
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it("has no axe accessibility violations across modes", async () => {
    const { container, rerender } = render(
      <AnimatedDiff
        title="Invoice changes"
        before={{ total: 940, terms: "Net 15", currency: "USD" }}
        after={{ total: 1426, terms: "Net 30", currency: "USD" }}
        showModeToggle
      />,
    );

    let results = await axe.run(container);
    expect(results.violations).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Split" }));
    results = await axe.run(container);
    expect(results.violations).toEqual([]);

    rerender(
      <AnimatedDiff
        title="Inline text diff"
        before="Shipped v1 yesterday"
        after="Shipped v2 today"
        mode="inline"
      />,
    );
    results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
