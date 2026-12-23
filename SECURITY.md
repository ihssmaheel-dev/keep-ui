# Security Policy

## Supported Versions

Keep UI is actively maintained on the `main` branch. Security fixes are applied to `main` and documented in the [Changelog](./content/docs/changelog.mdx).

| Version / Branch | Supported |
| --- | --- |
| `main` | Yes |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues, discussions, or pull requests.

Instead, report vulnerabilities privately through GitHub Security Advisories:

- **Private Advisory:** https://github.com/ihssmaheel-dev/keep-ui/security/advisories/new

Please include as much of the following as possible:

- Affected component, hook, helper, or site route
- Variant involved (`Base UI`, `Radix UI`, or `UI SDK`)
- Clear steps to reproduce or a minimal proof of concept
- Potential impact and any suggested remediation

We aim to acknowledge reports within **3 business days** and keep you updated as we investigate and ship a fix.

## Component Security & Privacy Posture

- Components are pure client-side UI primitives (`props` in, callbacks out) and make no hidden network requests.
- Demo data stays synthetic and local to the browser; no secrets, tokens, or credentials are stored in the repository.
- Components that persist or recover user input must never store passwords or payment fields silently.
