import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyButton } from "@/registry/components/copy-button";
import { CopyButton as RadixCopyButton } from "@/registry/components/radix/copy-button";
import { CopyButton as UISdkCopyButton } from "@/registry/components/ui-sdk/copy-button";

describe("CopyButton", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("copies value via clipboard API and resets after delay", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const onCopySuccess = vi.fn();
    render(
      <CopyButton
        value="INV-2026-0842"
        label="Copy ID"
        copiedLabel="Copied ID"
        resetDelayMs={1500}
        onCopySuccess={onCopySuccess}
      />,
    );

    const button = screen.getByRole("button", { name: "Copy ID" });
    await act(async () => {
      fireEvent.click(button);
    });

    expect(writeText).toHaveBeenCalledWith("INV-2026-0842");
    expect(onCopySuccess).toHaveBeenCalledWith("INV-2026-0842");
    expect(screen.getByRole("button", { name: "Copied ID" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Copied ID.");

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByRole("button", { name: "Copy ID" })).toBeInTheDocument();
  });

  it("shows visible error state and prevents duplicate in-flight clicks", async () => {
    let rejectCopy!: (err: Error) => void;
    const onCopy = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectCopy = reject;
        }),
    );
    const onCopyError = vi.fn();

    render(
      <CopyButton
        value="INV-2026-0842"
        errorLabel="Copy failed"
        onCopy={onCopy}
        onCopyError={onCopyError}
      />,
    );

    const button = screen.getByRole("button", { name: "Copy" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Copying..." })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await act(async () => {
      rejectCopy(new Error("Clipboard denied"));
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Copy failed" }),
      ).toBeInTheDocument();
    });
    expect(onCopyError).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Copy failed. Try copying manually.",
    );
  });

  it("cleans up pending timer on unmount", async () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, "clearTimeout");
    const onCopy = vi.fn().mockResolvedValue(undefined);

    const { unmount } = render(
      <CopyButton value="INV-2026-0842" onCopy={onCopy} resetDelayMs={2000} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    });

    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });

  it("renders Radix UI and UI SDK CopyButton variants accessibly", async () => {
    const onRadixSuccess = vi.fn();
    const { container, rerender } = render(
      <RadixCopyButton
        value="INV-RADIX"
        onCopy={vi.fn().mockResolvedValue(undefined)}
        onCopySuccess={onRadixSuccess}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    });
    expect(onRadixSuccess).toHaveBeenCalledWith("INV-RADIX");
    expect((await axe.run(container)).violations).toEqual([]);

    const onSdkSuccess = vi.fn();
    rerender(
      <UISdkCopyButton
        value="INV-UISDK"
        onCopy={vi.fn().mockResolvedValue(undefined)}
        onCopySuccess={onSdkSuccess}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    });
    expect(onSdkSuccess).toHaveBeenCalledWith("INV-UISDK");
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it("renders a single root element, supports iconOnly, and allows Radix asChild safely", async () => {
    const onRadixSuccess = vi.fn();
    const { container, rerender } = render(
      <CopyButton
        value="INV-2026-0842"
        label="Copy invoice ID"
        iconOnly
        size="xs"
      />,
    );
    expect(container.childElementCount).toBe(1);
    expect(
      screen.getByRole("button", { name: "Copy invoice ID" }),
    ).toBeInTheDocument();
    expect((await axe.run(container)).violations).toEqual([]);

    rerender(
      <RadixCopyButton
        asChild
        value="INV-ASCHILD"
        label="Custom copy link"
        onCopy={vi.fn().mockResolvedValue(undefined)}
        onCopySuccess={onRadixSuccess}
      >
        <a href="#copied">Custom copy link</a>
      </RadixCopyButton>,
    );
    const linkTrigger = screen.getByRole("link", { name: "Custom copy link" });
    await act(async () => {
      fireEvent.click(linkTrigger);
    });
    expect(onRadixSuccess).toHaveBeenCalledWith("INV-ASCHILD");
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it("has no axe accessibility violations", async () => {
    const { container } = render(
      <CopyButton value="INV-2026-0842" label="Copy invoice ID" />,
    );
    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
