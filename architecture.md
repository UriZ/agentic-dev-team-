# Architecture

## Overview

`agentic-dev-team` is a Claude Code plugin (and its own marketplace) that gives any project a judge-gated multi-agent dev team coordinating through GitHub issues. The agents are project-agnostic; each project keeps only its own data files.

## Modules

### Plugin: `.claude-plugin/`, `agents/`, `skills/`, `shared/`

Manifests (`plugin.json` with a pinned semver `version`, `marketplace.json`).

Ten agents, each embedding the preamble from `shared/agent-preamble.md`; `tl` is the main agent and holds the pipeline rules. Skills: `code-review`, `architecture-review`, `design-doc`, `qa-screenshot`, `team-init`.

### Scaffolding and tests: `scripts/`, `templates/`, `tests/`

`team-init.mjs` copies the five `templates/*` files into a project without overwriting; `labels.json` defines the labels.

## Boundaries

```
X settings -> marketplace UriZ/agentic-dev-team- -> plugin cache -> agentic-dev-team:tl (main agent)
  -> specialists (agentic-dev-team:*) read X's architecture.md, criteria.md, team-overrides.md
```

## Tech Stack

Claude Code plugin: Markdown agents/skills, JSON manifests. Scripts and tests use Node >= 22 built-ins only.

### Constraints

No npm dependencies. `docs/` is a static GitHub Pages site; specs live in `specs/`.

## Data Model

None. State lives in GitHub issues and the project files.

## Design Principles

- Shipped directories stay project-agnostic: no placeholders, no project names. Project data lives in the consuming project's `architecture.md`, `criteria.md` and `team-overrides.md`.
- Cross-references use namespaced `agentic-dev-team:` names; the preamble is edited only in `shared/agent-preamble.md`.
- Release: merge to main, bump `version` in `plugin.json`, `claude plugin tag .`, push the tag (with user approval). Commits without a bump never reach users.

### UI / visual

Match the existing visual language of `docs/index.html`.

## Runtime / environments

App URL: TODO: none — no running app.
QA pages: TODO: none — no running app.
