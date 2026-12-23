## Summary

<!-- Describe what changed and why. Link any related issues. -->

## Type of Change

- [ ] New component or variant
- [ ] Bug fix
- [ ] Accessibility or responsive improvement
- [ ] Documentation / demo update
- [ ] Tooling / CI

## Checklist

- [ ] Kept consistent props and behavior across `Base UI`, `Radix UI`, and `UI SDK` (where applicable)
- [ ] Ran `pnpm registry:build` and avoided editing `public/r/` by hand
- [ ] Ran `pnpm typecheck`, `pnpm lint`, and `pnpm test`
- [ ] Ran `pnpm build`, `pnpm test:e2e`, and `pnpm test:install`
- [ ] Verified keyboard navigation, `axe-core` accessibility, `prefers-reduced-motion`, and `320px` width
- [ ] Updated docs in `content/docs/` (and `content/docs/changelog.mdx` if user-facing)
