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

export type ChangeGroup =
  | "See changes"
  | "Preview changes"
  | "Control changes"
  | "Travel through changes"
  | "Utilities";

export interface RegistryCatalogItem {
  slug: string;
  name: string;
  description: string;
  group: ChangeGroup;
  docsPath: string;
  isNew?: boolean;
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
    slug: "history-scrubber",
    name: "History Scrubber",
    description:
      "Keyboard-accessible timeline scrubber to inspect diffs across snapshots and restore prior versions.",
    group: "Travel through changes",
    docsPath: "/docs/components/history-scrubber",
  },
  {
    slug: "undo-dock",
    name: "Undo Dock",
    description:
      "Queues destructive actions with live countdowns, pause on hover/focus, tab-close protection, and error recovery.",
    group: "Control changes",
    docsPath: "/docs/components/undo-dock",
  },
  {
    slug: "draft-recovery",
    name: "Draft Recovery",
    description:
      "Restores unsaved form inputs after reload while skipping password/payment fields and expiring stale drafts.",
    group: "Control changes",
    docsPath: "/docs/components/draft-recovery",
  },
  {
    slug: "why-disabled",
    name: "Why Disabled",
    description:
      "Keeps blocked actions focusable with aria-disabled, explains unmet requirements, and jumps straight to the missing field.",
    group: "Control changes",
    docsPath: "/docs/components/why-disabled",
  },
  {
    slug: "what-if-field",
    name: "What-If Field",
    description:
      "Models speculative numeric edits with live before-and-after impact deltas while keeping committed values isolated.",
    group: "Preview changes",
    docsPath: "/docs/components/what-if-field",
  },
  {
    slug: "task-island",
    name: "Task Island",
    description:
      "Compact background job tracker with determinate and indeterminate progress, cancel controls, and per-task retry recovery.",
    group: "Control changes",
    docsPath: "/docs/components/task-island",
  },
  {
    slug: "repeat-my-edit",
    name: "Repeat My Edit",
    description:
      "Applies one row or field edit across matching rows with before/after diff previews and partial failure recovery.",
    group: "Control changes",
    docsPath: "/docs/components/repeat-my-edit",
    isNew: true,
  },
  {
    slug: "paste-to-form",
    name: "Paste to Form",
    description:
      "Parses pasted structured text into form fields deterministically without silent guessing.",
    group: "Preview changes",
    docsPath: "/docs/components/paste-to-form",
    isNew: true,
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

export const utilitiesCatalog: RegistryCatalogItem[] = [
  {
    slug: "diff-engine",
    name: "Diff Engine",
    description:
      "Pure diffing, token LCS comparison, and immutable path revert helpers shared across components.",
    group: "Utilities",
    docsPath: "/docs/utilities/diff-engine",
  },
  {
    slug: "use-change-review",
    name: "Change Review Model",
    description:
      "State machine hook powering dirty detection, field-level revert, save locks, and retryable errors.",
    group: "Utilities",
    docsPath: "/docs/utilities/use-change-review",
    isNew: true,
  },
  {
    slug: "use-copy-action",
    name: "Copy Action Hook",
    description:
      "Async clipboard hook with fallback support, timer cleanup, and live-region status announcements.",
    group: "Utilities",
    docsPath: "/docs/utilities/use-copy-action",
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
