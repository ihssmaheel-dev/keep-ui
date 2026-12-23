<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Registry Project Rules

### Product Rules
1. Data comes in through props. Actions go out through callbacks. No backend required.
2. No database, AI key, or account needed to use any component.
3. Sensible defaults first, with a small API.
4. Add a dependency only when writing it yourself would be worse.
5. Never lose user data silently. Failed actions stay visible and recoverable.

### Tech & Architecture Rules
- **Primitives:** Support Base UI (`@base-ui/react`), Radix UI (`radix-ui`), and UI SDK (`@ui-sdk/react`) variants cleanly so developers can pick their primitive base, keeping consistent props and behavior across all three.
- **Styling:** Tailwind CSS v4 with standard shadcn CSS variables (`--background`, `--foreground`, `--primary`, `--destructive`, `--border`, `--ring`). Components must follow the user's own shadcn theme.
- **Motion:** CSS transitions first (150–250 ms), used only to explain a change. Always respect `prefers-reduced-motion`.
- **Single source of truth:** Demos in `registry/examples/` must import directly from `registry/components/`, never duplicate code.
- **Generated registry output:** Never edit files inside `public/r/` by hand. Run `pnpm registry:build` (`shadcn build`) after editing `registry/` or `registry.json`.
- **Safety & privacy:** Never place secrets in demos or the repo. Demo data stays fake and in the browser (realistic data like invoices and users, never filler text).

### Per-Component AI Build Workflow
1. **Spec:** Problem, API, states, edge cases, and non-goals. List unclear points before coding.
2. **Tests:** Write Vitest + Testing Library + axe tests from the spec first.
3. **Build:** Logic first, then interface, then motion. Do not add dependencies without asking.
4. **Attack:** Review and try to break edge cases (320px width, long text, rapid double clicks, slow/failing async handlers, timer/listener cleanup, keyboard/screen reader).
5. **Verify:** Run `pnpm registry:build`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:e2e`, and `pnpm test:install`. Report anything unverified.
6. **Document:** Add live demo + MDX docs in `content/docs/components/`.

