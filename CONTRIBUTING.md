# Contributing to Kovra

Thanks for helping. This repository contains the Kovra website, documentation, TypeScript SDK, Kovra Pay API spec, examples and network parameters. Small fixes are as welcome as big features: a typo fixed in the docs helps the next reader.

## Ways to contribute

- **Fix or improve the docs.** Every docs page has an "Edit this page on GitHub" link.
- **Report a bug.** Open an issue using the bug report template. Include versions, the cluster, and a transaction signature if relevant.
- **Propose a feature.** Open an issue with the feature request template before writing a large pull request, so we can agree on the approach.
- **Add your project to the ecosystem list.** Edit [ECOSYSTEM.md](ECOSYSTEM.md).
- **Improve the SDK or examples.** See below.

Security vulnerabilities must **not** be reported in public issues. Follow [SECURITY.md](SECURITY.md).

## Working on the docs

Docs live in `docs/` as Markdown, one file per page. The sidebar order and titles come from `docs/nav.json`.

1. Edit or add a Markdown file. Start each page with a single `# Title`.
2. If you add a page, add it to `docs/nav.json`.
3. Link between pages with relative paths, such as `[Webhooks](../payments/webhooks.md)`. These work on GitHub and on the website.
4. Run the checks:

```bash
node scripts/check-docs.mjs
node scripts/build-search-index.mjs
```

### Style

- Write for a busy developer. Short sentences, active voice, sentence-case headings.
- Use real numbers instead of adjectives ("final in about 0.8 seconds", not "blazing fast").
- Show working code. Every snippet should run as written, or say clearly what's omitted.
- Use GitHub alerts (`> [!NOTE]`, `> [!TIP]`, `> [!WARNING]`) sparingly.

## Working on the SDK

```bash
cd sdk/typescript
npm install
npm run build
npm test
```

- Keep public APIs backwards compatible within a minor version.
- Amounts are always decimal strings, never floats.
- Add a changelog entry in `docs/resources/changelog.md` for user-facing changes.

## Pull requests

- Keep each pull request focused on one change.
- Fill in the pull request template.
- CI must pass. It runs the docs checks on every pull request.
- A maintainer will review within three business days. Consensus and runtime changes need two approvals from maintainers outside the author's team.

## Commit messages

Use the imperative mood and a short summary line, for example `docs: explain fee sponsorship budgets`. Prefixes we use: `docs`, `sdk`, `site`, `api`, `examples`, `network`, `ci`.

## Code of conduct

By taking part you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
