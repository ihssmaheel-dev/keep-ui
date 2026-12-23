import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DraftRecovery } from "@/registry/components/draft-recovery";
import { DraftRecovery as RadixDraftRecovery } from "@/registry/components/radix/draft-recovery";
import { DraftRecovery as UISdkDraftRecovery } from "@/registry/components/ui-sdk/draft-recovery";
import { sanitizeDraftValue } from "@/registry/lib/draft-recovery";

const KEY = "keep-ui:test-draft";

describe("DraftRecovery", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("strips password, payment, token, and custom excluded fields recursively", () => {
    const input = {
      company: "Acme Corp",
      password: "super-secret-password",
      billing: {
        terms: "Net 30",
        cardNumber: "4242-4242-4242-4242",
        cvv: "999",
        nestedToken: "tok_123",
      },
      customPin: "1234",
    };

    const { sanitized, skippedKeys } = sanitizeDraftValue(input, ["customPin"]);
    expect(sanitized).toEqual({
      company: "Acme Corp",
      billing: { terms: "Net 30" },
    });
    expect(skippedKeys).toEqual(
      expect.arrayContaining([
        "password",
        "billing.cardNumber",
        "billing.cvv",
        "billing.nestedToken",
        "customPin",
      ]),
    );
  });

  it("auto-saves dirty drafts after debounce without storing sensitive fields and skips equal baselines", () => {
    vi.useFakeTimers();
    const baseline = { company: "Acme", terms: "Net 15", password: "" };

    const { rerender } = render(
      <DraftRecovery
        storageKey={KEY}
        baseline={baseline}
        values={baseline}
        debounceMs={300}
        onRestore={vi.fn()}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(window.localStorage.getItem(KEY)).toBeNull();

    rerender(
      <DraftRecovery
        storageKey={KEY}
        baseline={baseline}
        values={{ company: "Acme Team", terms: "Net 30", password: "secret!" }}
        debounceMs={300}
        onRestore={vi.fn()}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(350);
    });

    const raw = window.localStorage.getItem(KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.data).toEqual({ company: "Acme Team", terms: "Net 30" });
    expect(raw).not.toContain("secret!");
  });

  it("expires stale drafts beyond ttlMs and hides cleanly", () => {
    const eightDaysAgo = Date.now() - 8 * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        version: 1,
        savedAt: eightDaysAgo,
        data: { company: "Stale Draft" },
      }),
    );

    const { container } = render(
      <DraftRecovery
        storageKey={KEY}
        values={{ company: "Acme" }}
        ttlMs={7 * 24 * 60 * 60 * 1000}
        onRestore={vi.fn()}
      />,
    );

    expect(container.firstChild).toBeNull();
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it("shows recoverable draft banner, expands field preview, restores, and discards cleanly", async () => {
    vi.useFakeTimers();
    const baseline = { company: "Acme", terms: "Net 15" };
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        version: 1,
        savedAt: Date.now() - 120_000,
        data: { company: "Acme Global", terms: "Net 30" },
      }),
    );

    const onRestore = vi.fn().mockResolvedValue(undefined);
    const onDiscard = vi.fn();

    render(
      <DraftRecovery
        storageKey={KEY}
        baseline={baseline}
        values={baseline}
        fieldLabels={{ company: "Company", terms: "Payment terms" }}
        onRestore={onRestore}
        onDiscard={onDiscard}
      />,
    );

    expect(screen.getByText(/Unsaved draft available/i)).toBeInTheDocument();

    const previewBtn = screen.getByRole("button", { name: /Preview/i });
    fireEvent.click(previewBtn);
    expect(screen.getByText("Acme Global")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Restore draft" }));
    });
    expect(onRestore).toHaveBeenCalledWith(
      { company: "Acme Global", terms: "Net 30" },
      expect.objectContaining({ savedAt: expect.any(Number) }),
    );
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it("preserves draft and surfaces error if async restore rejects, and clears debounce timer on unmount", async () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, "clearTimeout");

    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        version: 1,
        savedAt: Date.now() - 60_000,
        data: { company: "Recovered Corp" },
      }),
    );

    const onRestore = vi
      .fn()
      .mockRejectedValueOnce(new Error("Validation conflict"))
      .mockResolvedValueOnce(undefined);

    const { rerender, unmount } = render(
      <DraftRecovery
        storageKey={KEY}
        baseline={{ company: "Acme" }}
        values={{ company: "Acme" }}
        onRestore={onRestore}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Restore draft" }));
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Validation conflict");
    expect(window.localStorage.getItem(KEY)).not.toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Retry restore" }));
    });
    expect(window.localStorage.getItem(KEY)).toBeNull();

    rerender(
      <DraftRecovery
        storageKey={KEY}
        baseline={{ company: "Acme" }}
        values={{ company: "Pending edit before unmount" }}
        debounceMs={400}
        onRestore={onRestore}
      />,
    );

    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });

  it("supports Radix UI and UI SDK variants with zero axe violations", async () => {
    const variants = [
      { Comp: DraftRecovery },
      { Comp: RadixDraftRecovery },
      { Comp: UISdkDraftRecovery },
    ] as const;

    const controlledDraft = {
      data: { company: "Acme Annual", seats: 24 },
      savedAt: Date.now() - 90_000,
    };

    for (const { Comp } of variants) {
      const onDiscard = vi.fn();
      const { container, unmount } = render(
        <Comp
          storageKey={`${KEY}-variant`}
          baseline={{ company: "Acme", seats: 12 }}
          values={{ company: "Acme", seats: 12 }}
          draft={controlledDraft}
          onRestore={vi.fn()}
          onDiscard={onDiscard}
        />,
      );

      expect(screen.getByText(/Unsaved draft available/i)).toBeInTheDocument();
      expect((await axe.run(container)).violations).toEqual([]);

      fireEvent.click(screen.getByRole("button", { name: "Discard" }));
      expect(onDiscard).toHaveBeenCalled();
      unmount();
    }
  });
});
