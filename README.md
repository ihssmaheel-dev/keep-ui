# Keep UI

**Change UI: components that make every change visible.**
Never wonder what changed.

An open-source `shadcn` registry built with Base UI, Tailwind CSS, Next.js, and Fumadocs.

## Install a component

```bash
npx shadcn@latest add https://example.com/r/copy-button.json
```

> Note: `keep-ui` and `https://example.com` are Phase 0 placeholders configured in `registry.json` and `lib/site.ts` until the final domain is chosen.

## Local development

```bash
pnpm install
pnpm registry:build
pnpm dev
```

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
