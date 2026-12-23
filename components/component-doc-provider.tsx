"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type PrimitiveBase = "base" | "radix" | "ui-sdk";

export type StylePreset =
  | "vega"
  | "nova"
  | "maia"
  | "lyra"
  | "mira"
  | "luma"
  | "sera"
  | "rhea";

export const PRIMITIVE_OPTIONS: { id: PrimitiveBase; label: string }[] = [
  { id: "base", label: "Base UI" },
  { id: "radix", label: "Radix UI" },
  { id: "ui-sdk", label: "UI SDK" },
];

export const STYLE_PRESETS: { id: StylePreset; label: string }[] = [
  { id: "vega", label: "Vega" },
  { id: "nova", label: "Nova" },
  { id: "maia", label: "Maia" },
  { id: "lyra", label: "Lyra" },
  { id: "mira", label: "Mira" },
  { id: "luma", label: "Luma" },
  { id: "sera", label: "Sera" },
  { id: "rhea", label: "Rhea" },
];

interface ComponentDocContextValue {
  primitive: PrimitiveBase;
  setPrimitive: (primitive: PrimitiveBase) => void;
  stylePreset: StylePreset;
  setStylePreset: (style: StylePreset) => void;
}

const ComponentDocContext = React.createContext<ComponentDocContextValue | null>(
  null,
);

export function ComponentDocProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [primitive, setPrimitive] = React.useState<PrimitiveBase>("base");
  const [stylePreset, setStylePreset] = React.useState<StylePreset>("luma");

  const value = React.useMemo(
    () => ({
      primitive,
      setPrimitive,
      stylePreset,
      setStylePreset,
    }),
    [primitive, stylePreset],
  );

  return (
    <ComponentDocContext.Provider value={value}>
      {children}
    </ComponentDocContext.Provider>
  );
}

export function useComponentDoc(): ComponentDocContextValue {
  const ctx = React.useContext(ComponentDocContext);
  if (!ctx) {
    return {
      primitive: "base",
      setPrimitive: () => {},
      stylePreset: "luma",
      setStylePreset: () => {},
    };
  }
  return ctx;
}

export function PrimitiveTabs() {
  const { primitive, setPrimitive } = useComponentDoc();

  return (
    <div
      className="not-prose mt-4 mb-5 flex items-center gap-6 border-b"
      role="tablist"
      aria-label="Primitive library"
    >
      {PRIMITIVE_OPTIONS.map((option) => {
        const active = primitive === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => setPrimitive(option.id)}
            className={cn(
              "-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
