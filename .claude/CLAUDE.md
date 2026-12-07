# agentic-dev-team (plugin repo)

This repo is the `agentic-dev-team` Claude Code plugin and its own marketplace. The plugin root is the repo root.

## Layout

- `.claude-plugin/` — `plugin.json`, `marketplace.json`
- `agents/` — the ten agents; `tl` is the main agent and holds the pipeline rules
- `skills/` — `code-review`, `architecture-review`, `design-doc`, `qa-screenshot`, `team-init`
- `shared/agent-preamble.md` — canonical "Project context" block
- `scripts/` — `team-init.mjs`, `labels.json`
- `templates/` — the five files `team-init` copies into a consuming project
- `tests/` — `npm test`
- `docs/` — GitHub Pages site; `specs/` — architect specs

The root `BACKLOG.md`, `SESSION_LOG.md`, `criteria.md`, `architecture.md` and `team-overrides.md` are this repo's own project files. `templates/` is what other projects get.

## Rules

- Shipped dirs (`agents/`, `skills/`, `shared/`, `scripts/`, `templates/`) stay project-agnostic: no double-brace placeholders, no project names.
- Cross-references use `agentic-dev-team:` names (`agentic-dev-team:architect`, `/agentic-dev-team:qa-screenshot`).
- Edit the preamble only in `shared/agent-preamble.md`, then copy it verbatim into every agent (a test enforces it).
- Don't repeat pipeline rules here; they live in `agents/tl.md`.
- Node scripts are `.mjs`; no `"type": "module"` (`qa-screenshot.js` is CommonJS). No npm dependencies.

## Workflow

- Before a PR: `npm test` and `claude plugin validate --strict .`
- Test the working copy with `claude --plugin-dir .`
- The version in `.claude-plugin/plugin.json` is how Claude Code decides to refresh an installed plugin. `.github/workflows/release.yml` bumps the patch and tags it automatically when anything under `agents/`, `skills/`, `shared/`, `scripts/`, `templates/` or `.claude-plugin/` lands on `main` — don't bump by hand unless you want a minor or major, in which case edit `version` in the same PR and the workflow leaves it alone.
