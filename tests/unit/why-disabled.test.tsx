import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { WhyDisabled } from "@/registry/components/why-disabled";
import { WhyDisabled as RadixWhyDisabled } from "@/registry/components/radix/why-disabled";
import { WhyDisabled as UISdkWhyDisabled } from "@/registry/components/ui-sdk/why-disabled";

const BLOCKERS = [
  {
    id: "tax-id",
    label: "Add company tax ID before publishing",
    targetId: "billing-tax-id",
    fieldLabel: "Tax ID",
    satisfied: false,
  },
  {
    id: "terms",
    label: "Confirm Net 30 payment terms",
    targetId: "billing-terms",
    fieldLabel: "Payment terms",
    satisfied: true,
  },
  {
    id: "missing-el",
    label: "Assign an owner for approval",
    targetId: "non-existent-field",
    fieldLabel: "Owner",
    satisfied: false,
  },
];

describe("WhyDisabled", () => {
  it("stays focusable with aria-disabled, explains blockers, and jumps focus to missing fields", async () => {
    const onAction = vi.fn();
    const onJumpToField = vi.fn();

    render(
      <div>
        <label htmlFor="billing-tax-id">Tax ID</label>
        <input id="billing-tax-id" type="text" />

        <WhyDisabled
          label="Publish invoice"
          blockers={BLOCKERS}
          onAction={onAction}
          onJumpToField={onJumpToField}
        />
      </div>,
    );

    const trigger = screen.getByRole("button", { name: "Publish invoice" });
    expect(trigger).toHaveAttribute("aria-disabled", "true");
    expect(trigger).not.toBeDisabled();
    expect(trigger.getAttribute("aria-describedby")).toBeTruthy();

    fireEvent.click(trigger);
    expect(onAction).not.toHaveBeenCalled();

    expect(
      screen.getByText("Add company tax ID before publishing"),
    ).toBeInTheDocument();

    const jumpBtn = screen.getByRole("button", { name: /Go to Tax ID/i });
    fireEvent.click(jumpBtn);

    expect(onJumpToField).toHaveBeenCalledWith(
      expect.objectContaining({ id: "tax-id", targetId: "billing-tax-id" }),
    );
    expect(document.activeElement).toBe(
      document.getElementById("billing-tax-id"),
    );

    // Re-open and jump to missing DOM element safely without throwing
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: /Go to Owner/i }));
    expect(onJumpToField).toHaveBeenCalledWith(
      expect.objectContaining({ id: "missing-el" }),
    );
  });

  it("fires async onAction when clear, guards double-clicks, and surfaces recoverable errors", async () => {
    let rejectFirst!: (reason?: unknown) => void;
    const onAction = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((_resolve, reject) => {
            rejectFirst = reject;
          }),
      )
      .mockResolvedValueOnce(undefined);

    render(
      <WhyDisabled
        label="Publish invoice"
        blockers={BLOCKERS.map((b) => ({ ...b, satisfied: true }))}
        onAction={onAction}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Publish invoice" });
    expect(trigger).not.toHaveAttribute("aria-disabled", "true");

    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(onAction).toHaveBeenCalledTimes(1);

    await act(async () => {
      rejectFirst(new Error("Gateway timeout"));
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Gateway timeout");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Publish invoice" }));
    });
    expect(onAction).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("supports Radix UI and UI SDK variants with inline mode and zero axe violations", async () => {
    const variants = [
      { Comp: WhyDisabled },
      { Comp: RadixWhyDisabled },
      { Comp: UISdkWhyDisabled },
    ] as const;

    for (const { Comp } of variants) {
      const { container, unmount } = render(
        <Comp
          label="Deploy release"
          mode="inline"
          showSatisfied
          blockers={BLOCKERS}
          onAction={vi.fn()}
        />,
      );

      expect(
        screen.getByText("Confirm Net 30 payment terms"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Deploy release" }),
      ).toHaveAttribute("aria-disabled", "true");

      const results = await axe.run(container);
      expect(results.violations).toEqual([]);
      unmount();
    }
  });
});
