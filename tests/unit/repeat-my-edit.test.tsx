import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import {
  RepeatMyEdit,
  type RepeatEditCandidate,
} from "@/registry/components/repeat-my-edit";
import { RepeatMyEdit as RadixRepeatMyEdit } from "@/registry/components/radix/repeat-my-edit";
import { RepeatMyEdit as UISdkRepeatMyEdit } from "@/registry/components/ui-sdk/repeat-my-edit";

const CANDIDATES: RepeatEditCandidate[] = [
  {
    id: "inv-843",
    label: "INV-2026-0843 · Acme Corp",
    description: "Same client · Unpaid",
    currentValue: "Net 15",
    matchedBy: "Client match",
    recommended: true,
  },
  {
    id: "inv-844",
    label: "INV-2026-0844 · Acme Corp",
    description: "Same client · Draft",
    currentValue: "Net 15",
    matchedBy: "Client match",
    recommended: true,
  },
  {
    id: "inv-845",
    label: "INV-2026-0845 · Northwind",
    description: "Different client",
    currentValue: "Due on receipt",
    matchedBy: "Recent batch",
    recommended: false,
  },
];

const SOURCE_EDIT = {
  field: "terms",
  fieldLabel: "Payment terms",
  sourceRowLabel: "INV-2026-0842",
  before: "Net 15",
  after: "Net 30",
};

describe("RepeatMyEdit", () => {
  it("shows before/after preview, toggles candidate selection, and handles partial failures without re-applying succeeded rows", async () => {
    const onApply = vi
      .fn()
      .mockResolvedValueOnce({
        succeededIds: ["inv-843"],
        failed: [{ id: "inv-844", error: "Invoice locked by period close" }],
      })
      .mockResolvedValueOnce({
        succeededIds: ["inv-844"],
        failed: [],
      });

    render(
      <RepeatMyEdit
        sourceEdit={SOURCE_EDIT}
        candidates={CANDIDATES}
        onApply={onApply}
      />,
    );

    expect(
      screen.getByText(/INV-2026-0843 · Acme Corp/),
    ).toBeInTheDocument();
    expect(screen.getByText("Apply to 2 rows")).toBeInTheDocument();

    // Toggle third row on, then back off cleanly
    const thirdCheckbox = screen.getByRole("checkbox", {
      name: /INV-2026-0845 · Northwind/i,
    });
    fireEvent.click(thirdCheckbox);
    expect(screen.getByText("Apply to 3 rows")).toBeInTheDocument();
    fireEvent.click(thirdCheckbox);
    expect(screen.getByText("Apply to 2 rows")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Apply to 2 rows/i }));
    });

    expect(onApply).toHaveBeenCalledTimes(1);
    expect(
      onApply.mock.calls[0]?.[0].map((c: RepeatEditCandidate) => c.id),
    ).toEqual(["inv-843", "inv-844"]);

    expect(screen.getByText("Updated")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Invoice locked by period close",
    );

    const retryBtn = screen.getByRole("button", { name: /Retry 1 failed/i });
    await act(async () => {
      fireEvent.click(retryBtn);
    });

    expect(onApply).toHaveBeenCalledTimes(2);
    // Only failed row is retried, never duplicating succeeded row
    expect(
      onApply.mock.calls[1]?.[0].map((c: RepeatEditCandidate) => c.id),
    ).toEqual(["inv-844"]);
  });

  it("supports async rejection recovery and overflow toggles", async () => {
    const onApply = vi.fn().mockRejectedValueOnce(new Error("Network offline"));

    render(
      <RepeatMyEdit
        sourceEdit={SOURCE_EDIT}
        candidates={CANDIDATES}
        maxVisible={2}
        onApply={onApply}
      />,
    );

    expect(
      screen.queryByText(/INV-2026-0845 · Northwind/),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /\+1 more row/i }));
    expect(
      screen.getByText(/INV-2026-0845 · Northwind/),
    ).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Apply to 2 rows/i }));
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Network offline");
  });

  it("supports Radix UI and UI SDK variants with zero axe violations", async () => {
    const variants = [
      { Comp: RepeatMyEdit },
      { Comp: RadixRepeatMyEdit },
      { Comp: UISdkRepeatMyEdit },
    ] as const;

    for (const { Comp } of variants) {
      const { container, unmount } = render(
        <Comp
          sourceEdit={SOURCE_EDIT}
          candidates={CANDIDATES}
          onApply={vi.fn()}
        />,
      );

      expect(
        screen.getByText(/INV-2026-0843 · Acme Corp/),
      ).toBeInTheDocument();
      const results = await axe.run(container);
      expect(results.violations).toEqual([]);
      unmount();
    }
  });
});
