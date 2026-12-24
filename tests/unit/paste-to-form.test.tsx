import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import {
  PasteToForm,
  parseStructuredText,
  type PasteTargetField,
} from "@/registry/components/paste-to-form";
import { PasteToForm as RadixPasteToForm } from "@/registry/components/radix/paste-to-form";
import { PasteToForm as UISdkPasteToForm } from "@/registry/components/ui-sdk/paste-to-form";

const FIELDS: PasteTargetField[] = [
  { name: "company", label: "Company", aliases: ["organization", "client"] },
  { name: "billingEmail", label: "Billing email", kind: "email" },
  { name: "backupEmail", label: "Backup email", kind: "email" },
  { name: "phone", label: "Phone", kind: "phone" },
  { name: "dueDate", label: "Due date", kind: "date" },
];

describe("PasteToForm", () => {
  it("parses labeled lines cleanly and flags ambiguous multiple-email matches without guessing silently", () => {
    const raw = [
      "Client: Northwind Traders",
      "ap@northwind.example",
      "+1 (415) 555-0192",
      "2026-12-31",
      "PO-9941 urgent rush",
    ].join("\n");

    const parsed = parseStructuredText(raw, FIELDS);

    // Exact alias label & unique pattern fields auto-accept cleanly
    const acceptedNames = parsed.matches
      .filter((m) => m.accepted && m.targetField)
      .map((m) => `${m.targetField}:${m.value}`);
    expect(acceptedNames).toEqual([
      "company:Northwind Traders",
      "phone:+1 (415) 555-0192",
      "dueDate:2026-12-31",
    ]);

    // Email is NOT guessed silently because 2 email fields exist ("billingEmail" and "backupEmail")
    const emailMatch = parsed.matches.find(
      (m) => m.value === "ap@northwind.example",
    );
    expect(emailMatch).toMatchObject({
      confidence: "ambiguous",
      accepted: false,
      targetField: null,
    });

    // Unrecognized line is preserved visibly
    expect(parsed.unmatched).toContain("PO-9941 urgent rush");
  });

  it("requires explicit user assignment for ambiguous values and supports async failure recovery", async () => {
    const onApply = vi
      .fn()
      .mockRejectedValueOnce(new Error("Validation failed for company"))
      .mockResolvedValueOnce(undefined);

    render(
      <PasteToForm
        fields={FIELDS}
        defaultPastedText={
          "Company: Acme Labs\nap@acme.example\n+1 (415) 555-0148"
        }
        onApply={onApply}
      />,
    );

    expect(screen.getByText("Ambiguous — needs pick")).toBeInTheDocument();
    expect(screen.getByText("Apply 2 fields")).toBeInTheDocument();

    // User manually assigns the ambiguous email to "Billing email"
    const select = screen.getByRole("combobox", {
      name: /Target field for ap@acme\.example/i,
    });
    fireEvent.change(select, { target: { value: "billingEmail" } });
    expect(screen.getByText("Apply 3 fields")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Apply 3 fields/i }));
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Validation failed for company",
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Retry apply/i }));
    });

    expect(onApply).toHaveBeenLastCalledWith(
      {
        company: "Acme Labs",
        phone: "+1 (415) 555-0148",
        billingEmail: "ap@acme.example",
      },
      expect.objectContaining({ acceptedCount: 3 }),
    );
  });

  it("supports Radix UI and UI SDK variants with zero axe violations", async () => {
    const variants = [
      { Comp: PasteToForm },
      { Comp: RadixPasteToForm },
      { Comp: UISdkPasteToForm },
    ] as const;

    for (const { Comp } of variants) {
      const { container, unmount } = render(
        <Comp
          fields={FIELDS}
          defaultPastedText={"Company: Acme Labs\n2026-12-31\nUnmatched line"}
          onApply={vi.fn()}
        />,
      );

      expect(screen.getByText("Acme Labs")).toBeInTheDocument();
      const results = await axe.run(container);
      expect(results.violations).toEqual([]);
      unmount();
    }
  });
});
