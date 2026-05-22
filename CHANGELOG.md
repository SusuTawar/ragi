# Changelog

All notable changes to `ragi` will be documented in this file.

The format is based on Keep a Changelog and uses lightweight semver tags.

## [Unreleased]


## [0.1.3] - 2026-05-05

- Project IDs are now derived from git remote URL or package name instead of local path, ensuring the same repository gets the same ID across machines. Local path is used as fallback only.
- `createIngestionPipeline()` now accepts `ProjectContext` instead of raw path string.
- `ragListProjectsHandler` now uses `createProjectContext` for consistency and properly checks `isPathAllowed` again.
### Added
- `resolveProjectId()` selects deterministic ID from git-remote > package-name > path.
- `normalizeGitRemoteUrl()` canonicalizes SSH/HTTPS git URLs to the same form for consistent hashing.
- `SqliteAdapter.migrateProjectId()` in-place migration of legacy path-based IDs to identifier-based IDs on init.
- Init script tests that assumed non-interactive TTY now explicitly pass `interactive: false`, fixing failures in Git Bash on Windows.
- Fix `bunx` unsupported: document that `bunx` does not install transitive deps; use `npx` instead.
- Fix `npx` inside project on Windows: add `postinstall` shim generator for dev workflow.
- Fix missing `@inquirer/prompts` in published dependencies (was already in source `package.json`).
- Remove `bun.lock` and add to `.gitignore`; switch to npm-only for development.

## [0.1.2] - 2026-05-01

- Fix init script doesnt work on windows

## [0.1.1] - 2026-04-30

- Fix package rename fallout so generated `npx` and MCP registration snippets use `@susutawar/ragi` while the CLI/MCP server name remains `ragi`.
- Add a GitHub Actions `publish.yml` workflow for npm Trusted Publisher with OIDC provenance.
- Remove the unused top-level `sharp` dependency and document `sharp.node` troubleshooting for Node users.

## [0.1.0] - 2026-04-29

- Initial release of the `ragi` local-first RAG indexing and semantic search MCP server.
- Ship the CLI entrypoint, MCP server, init flow, and Bun-based test suite.
