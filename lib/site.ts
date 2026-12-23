export const siteConfig = {
  name: "Keep UI",
  namespace: "keep-ui",
  concept: "Change UI",
  headline: "Components that make every change visible",
  tagline: "Never wonder what changed.",
  description:
    "Accessible Base UI, Radix UI, and UI SDK components built with React, TypeScript, and Tailwind CSS. Copy-paste ready and fully customizable.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com",
  githubUrl: "https://github.com/ihssmaheel-dev/keep-ui",
} as const;

export type ChangeGroup = "See changes" | "Control changes" | "Utilities";

export interface RegistryCatalogItem {
  slug: string;
  name: string;
  description: string;
  group: ChangeGroup;
  docsPath: string;
}

export const registryCatalog: RegistryCatalogItem[] = [
  {
    slug: "animated-diff",
    name: "Animated Diff",
    description:
      "Visualizes before and after values with meaningful transitions and accessible diff cues.",
    group: "See changes",
    docsPath: "/docs/components/animated-diff",
  },
  {
    slug: "change-review-bar",
    name: "Change Review Bar",
    description:
      "Sticky or inline review bar with per-field revert, discard, and recoverable save handling.",
    group: "Control changes",
    docsPath: "/docs/components/change-review-bar",
  },
  {
    slug: "copy-button",
    name: "Copy Button",
    description:
      "Accessible one-click copy trigger with loading, copied, and recoverable error feedback.",
    group: "Utilities",
    docsPath: "/docs/components/copy-button",
  },
];

export function getInstallCommand(
  componentName: string,
  pm: "npm" | "pnpm" | "yarn" | "bun" = "npm",
): string {
  const baseUrl = siteConfig.url.replace(/\/$/, "");
  const target = `${baseUrl}/r/${componentName}.json`;
  switch (pm) {
    case "pnpm":
      return `pnpm dlx shadcn@latest add ${target}`;
    case "yarn":
      return `yarn dlx shadcn@latest add ${target}`;
    case "bun":
      return `bunx --bun shadcn@latest add ${target}`;
    default:
      return `npx shadcn@latest add ${target}`;
  }
}
