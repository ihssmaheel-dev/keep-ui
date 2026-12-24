"use client";

import * as React from "react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import { WhatIfField as BaseWhatIfField } from "@/registry/components/what-if-field";
import { WhatIfField as RadixWhatIfField } from "@/registry/components/radix/what-if-field";
import { WhatIfField as UISdkWhatIfField } from "@/registry/components/ui-sdk/what-if-field";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

const UNIT_PRICE = 29;
const TAX_RATE = 0.085;

function modelSeatPricing(previewSeats: number, committedSeats: number) {
  const volumeDiscount = (seats: number) => (seats >= 25 ? 0.15 : 0);
  const calcSubtotal = (seats: number) =>
    seats * UNIT_PRICE * (1 - volumeDiscount(seats));
  const calcTax = (seats: number) => calcSubtotal(seats) * TAX_RATE;
  const calcTotal = (seats: number) => calcSubtotal(seats) + calcTax(seats);

  return [
    {
      id: "discount",
      label: "Volume tier discount",
      before: volumeDiscount(committedSeats) * 100,
      after: volumeDiscount(previewSeats) * 100,
      format: "percent" as const,
      polarity: "positive" as const,
    },
    {
      id: "monthly",
      label: "Monthly subtotal",
      before: calcSubtotal(committedSeats),
      after: calcSubtotal(previewSeats),
      format: "currency" as const,
      polarity: "neutral" as const,
    },
    {
      id: "annual",
      label: "Projected annual total (incl. 8.5% tax)",
      before: calcTotal(committedSeats) * 12,
      after: calcTotal(previewSeats) * 12,
      format: "currency" as const,
      polarity: "negative" as const,
    },
  ];
}

export function WhatIfFieldDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [committedSeats, setCommittedSeats] = React.useState(18);
  const [previewSeats, setPreviewSeats] = React.useState(30);
  const [note, setNote] = React.useState(
    "Slide or pick a seat count to model invoice impact without mutating your committed plan.",
  );

  const WhatIfComponent =
    primitive === "radix"
      ? RadixWhatIfField
      : primitive === "ui-sdk"
        ? UISdkWhatIfField
        : BaseWhatIfField;

  const controlledStatus =
    scenario === "loading"
      ? "applying"
      : scenario === "error"
        ? "error"
        : scenario === "success"
          ? "applied"
          : undefined;

  return (
    <div className="w-full max-w-xl space-y-3">
      <WhatIfComponent
        label="Licensed seats"
        description="25+ seats unlock a 15% volume discount. Committed state updates only on Apply."
        committedValue={committedSeats}
        previewValue={previewSeats}
        onPreviewChange={setPreviewSeats}
        min={5}
        max={100}
        step={1}
        unit="seats"
        presets={[
          { label: "18 seats", value: 18 },
          { label: "25 seats (15% off)", value: 25 },
          { label: "50 seats", value: 50 },
        ]}
        impacts={modelSeatPricing}
        status={controlledStatus}
        errorMessage="Annual contract amendment requires billing owner approval. Preview kept intact."
        onReset={() => setNote(`Reset preview back to committed ${committedSeats} seats.`)}
        onApply={async (nextValue) => {
          await new Promise((resolve) => setTimeout(resolve, 400));
          setCommittedSeats(nextValue);
          setNote(`Committed plan updated to ${nextValue} seats.`);
        }}
      />

      <p className="text-xs text-muted-foreground">{note}</p>
    </div>
  );
}
