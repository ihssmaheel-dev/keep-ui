# Keep UI

**Accessible `shadcn/ui` components that make every change visible.**  
Never wonder what changed.

An open-source component registry built with React, TypeScript, and Tailwind CSS v4, supporting **Base UI**, **Radix UI**, and **UI SDK** primitives.

## Components

| Component | Description | Base UI | Radix UI | UI SDK |
| --- | --- | --- | --- | --- |
| **Animated Diff** | Visualizes before and after values with meaningful CSS transitions and accessible diff cues. | `animated-diff` | `animated-diff-radix` | `animated-diff-ui-sdk` |
| **Change Review Bar** | Sticky or inline review bar with per-field revert, discard, and recoverable save handling. | `change-review-bar` | `change-review-bar-radix` | `change-review-bar-ui-sdk` |
| **History Scrubber** | Keyboard-accessible timeline scrubber to inspect diffs across snapshots and restore prior versions. | `history-scrubber` | `history-scrubber-radix` | `history-scrubber-ui-sdk` |
| **Undo Dock** | Delayed destructive action dock with live countdown, pause on hover/focus, tab-close warning, and retry recovery. | `undo-dock` | `undo-dock-radix` | `undo-dock-ui-sdk` |
| **Draft Recovery** | Restores unsaved form inputs after reload while skipping password/payment fields and expiring stale drafts. | `draft-recovery` | `draft-recovery-radix` | `draft-recovery-ui-sdk` |
| **Why Disabled** | Keeps blocked actions focusable with `aria-disabled`, lists missing requirements, and jumps focus to fields. | `why-disabled` | `why-disabled-radix` | `why-disabled-ui-sdk` |
| **What-If Field** | Models speculative numeric edits with live projected deltas while keeping committed state isolated. | `what-if-field` | `what-if-field-radix` | `what-if-field-ui-sdk` |
| **Task Island** | Compact background job tracker with determinate/indeterminate progress, cancel, and per-task retry recovery. | `task-island` | `task-island-radix` | `task-island-ui-sdk` |
| **Repeat My Edit** | Propagates one field edit to matching rows with before/after preview and partial failure recovery. | `repeat-my-edit` | `repeat-my-edit-radix` | `repeat-my-edit-ui-sdk` |
| **Paste to Form** | Deterministically maps pasted structured text to form fields without silent guessing. | `paste-to-form` | `paste-to-form-radix` | `paste-to-form-ui-sdk` |
| **Copy Button** | Accessible one-click copy trigger with loading, copied, and recoverable error feedback. | `copy-button` | `copy-button-radix` | `copy-button-ui-sdk` |

## Installation

Install any component directly with the `shadcn` CLI once hosted (replace `https://example.com` with your deployed site URL, or configure `NEXT_PUBLIC_SITE_URL` and `registry.json` `homepage` before building):

```bash
npx shadcn@latest add https://example.com/r/animated-diff.json
```

For Radix UI or UI SDK variants, append `-radix` or `-ui-sdk`:

```bash
npx shadcn@latest add https://example.com/r/animated-diff-radix.json
npx shadcn@latest add https://example.com/r/animated-diff-ui-sdk.json
```

## Local Development

Requires **Node.js `>=22.15.0`** and **pnpm**.

```bash
pnpm install
pnpm registry:build
pnpm dev
```

After editing files in `registry/` or `registry.json`, run `pnpm registry:build` to regenerate `public/r/`. Never edit files in `public/r/` by hand.

## Verification

```bash
pnpm registry:build
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
pnpm test:install
```

## License

[MIT](./LICENSE)
