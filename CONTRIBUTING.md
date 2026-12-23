# Contributing to Keep UI

Thank you for contributing to **Keep UI** (`https://github.com/ihssmaheel-dev/keep-ui`). Keep UI is an open-source `shadcn/ui` component registry focused on making every change visible across **Base UI**, **Radix UI**, and **UI SDK** primitives.

Please read the [Code of Conduct](./CODE_OF_CONDUCT.md) before participating.

## Prerequisites

- **Node.js `>=22.15.0`** (see [`.nvmrc`](./.nvmrc))
- **pnpm** (`10.x`)

## Getting Started

1. Fork the repository and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/keep-ui.git
   cd keep-ui
   ```
2. Install dependencies and build the registry JSON output:
   ```bash
   pnpm install
   pnpm registry:build
   ```
3. Start the local docs and demo server:
   ```bash
   pnpm dev
   ```

## Architecture & Component Rules

- **Props in, callbacks out:** Components must work without a backend, database, AI key, or external account.
- **Primitive parity:** Provide consistent props, styling, and behavior across:
  - `registry/components/<name>.tsx` (**Base UI**)
  - `registry/components/radix/<name>.tsx` (**Radix UI**)
  - `registry/components/ui-sdk/<name>.tsx` (**UI SDK**)
- **Shared logic:** Put shared utilities in `registry/lib/` and shared hooks in `registry/hooks/` so behavior does not drift between variants.
- **Theme-first styling:** Use Tailwind CSS v4 utilities and standard shadcn CSS variables (`--background`, `--foreground`, `--primary`, `--destructive`, `--border`, `--ring`).
- **Motion:** Prefer concise CSS transitions (`150–250ms`) used only to explain a change, and respect `prefers-reduced-motion`.
- **Single source of truth:** Examples in `registry/examples/` must import directly from `registry/components/`, never duplicate component source.
- **Generated registry files:** After changing `registry/` or `registry.json`, run `pnpm registry:build`. Never hand-edit files in `public/r/`.
- **Documentation:** Add or update component docs in `content/docs/components/` and keep `lib/site.ts` (`registryCatalog`) in sync for shipped components.

## Quality Checks

Before opening a pull request, run the full verification suite:

```bash
pnpm registry:build
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
pnpm test:install
```

All components must also meet accessibility and UX expectations:

- Keyboard navigation and visible focus indicators
- Clean `axe-core` accessibility results in both dark and light themes
- Clean layout down to `320px` viewport width
- Safe handling of loading, empty, error, and rapid repeat interactions
- Timer and event listener cleanup on unmount
- Clean install into fresh Next.js and Vite projects (`pnpm test:install`)

## Pull Requests

1. Create a focused branch off `main`.
2. Add or update Vitest unit/axe tests in `tests/unit/` and Playwright smoke coverage in `tests/browser/` when adding or modifying components.
3. Update `content/docs/changelog.mdx` for user-facing releases or breaking API changes.
4. Keep commits clear and concise, then open a pull request against `main`.
