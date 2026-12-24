import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { WhatIfField } from "@/registry/components/what-if-field";
import { WhatIfField as RadixWhatIfField } from "@/registry/components/radix/what-if-field";
import { WhatIfField as UISdkWhatIfField } from "@/registry/components/ui-sdk/what-if-field";

function calcImpacts(previewSeats: number, committedSeats: number) {
  const seatRate = 29;
  const beforeTotal = committedSeats * seatRate;
  const afterTotal = previewSeats * seatRate;
  return [
    {
      id: "monthly-total",
      label: "Monthly invoice",
      before: beforeTotal,
      after: afterTotal,
      format: "currency" as const,
      polarity: "neutral" as const,
    },
    {
      id: "annual-total",
      label: "Annual run-rate",
      before: beforeTotal * 12,
      after: afterTotal * 12,
      format: "currency" as const,
      polarity: "neutral" as const,
    },
  ];
}

describe("WhatIfField", () => {
  it("keeps speculative preview separate from committed value and handles resets cleanly", () => {
    const onApply = vi.fn();
    const onPreviewChange = vi.fn();

    render(
      <WhatIfField
        label="Licensed seats"
        committedValue={10}
        min={1}
        max={100}
        step={1}
        unit="seats"
        presets={[
          { label: "20 seats", value: 20 },
          { label: "50 seats", value: 50 },
        ]}
        impacts={calcImpacts}
        onPreviewChange={onPreviewChange}
        onApply={onApply}
      />,
    );

    expect(screen.getByText(/Current: 10 seats/i)).toBeInTheDocument();
    expect(screen.getByText("Monthly invoice")).toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "20 seats" }));
    expect(onPreviewChange).toHaveBeenCalledWith(20);
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByText("What-if preview")).toBeInTheDocument();
    expect(screen.getByText(/\+\$290\.00/)).toBeInTheDocument();

    // Invalid empty text input should not propagate NaN
    const input = screen.getByRole("spinbutton", { name: /Licensed seats/i });
    fireEvent.change(input, { target: { value: "" } });
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByText("No change")).toBeInTheDocument();
  });

  it("applies asynchronously, blocks duplicate commits, and preserves preview on rejection", async () => {
    let rejectFirst!: (err?: unknown) => void;
    const onApply = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((_resolve, reject) => {
            rejectFirst = reject;
          }),
      )
      .mockResolvedValueOnce(undefined);

    render(
      <WhatIfField
        label="Licensed seats"
        committedValue={10}
        defaultPreviewValue={25}
        min={1}
        max={100}
        impacts={calcImpacts}
        onApply={onApply}
      />,
    );

    const applyBtn = screen.getByRole("button", { name: /Apply change/i });
    fireEvent.click(applyBtn);
    fireEvent.click(applyBtn);
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledWith(25);

    await act(async () => {
      rejectFirst(new Error("Seat quota exceeded"));
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Seat quota exceeded");
    expect(screen.getByText("What-if preview")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Retry apply/i }));
    });
    expect(onApply).toHaveBeenCalledTimes(2);
  });

  it("supports Radix UI and UI SDK variants with zero axe violations", async () => {
    const variants = [
      { Comp: WhatIfField },
      { Comp: RadixWhatIfField },
      { Comp: UISdkWhatIfField },
    ] as const;

    for (const { Comp } of variants) {
      const { container, unmount } = render(
        <Comp
          label="Discount rate"
          committedValue={10}
          defaultPreviewValue={15}
          min={0}
          max={40}
          unit="%"
          impacts={calcImpacts}
          onApply={vi.fn()}
        />,
      );

      expect(screen.getByText("Annual run-rate")).toBeInTheDocument();
      const results = await axe.run(container);
      expect(results.violations).toEqual([]);
      unmount();
    }
  });
});
