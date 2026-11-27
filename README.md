# Agentic Dev Team

A Claude Code plugin that gives a project a multi-agent dev team: team lead, architect, developers, QA, security, and an independent judge as quality gate, coordinating through GitHub issues. The agents are project-agnostic; your project keeps only its own data files. This repo is both the plugin and its marketplace.

```
.claude-plugin/   plugin.json, marketplace.json
agents/           tl, architect, developer, senior-developer, qa, visual-qa, security, judge, ui-designer, devops
skills/           code-review, architecture-review, design-doc, qa-screenshot, team-init
shared/           agent-preamble.md (embedded in every agent)
scripts/          team-init.mjs, labels.json
templates/        the five project files team-init copies into your project
```

## Install into a project

Add to the project's `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "agentic-dev-team": {
      "source": { "source": "github", "repo": "UriZ/agentic-dev-team-" }
    }
  },
  "enabledPlugins": { "agentic-dev-team@agentic-dev-team": true },
  "agent": "agentic-dev-team:tl"
}
```

Trust the folder, then run once per clone:

```bash
claude plugin install agentic-dev-team@agentic-dev-team --scope project
```

One-step alternative inside a session: `/plugin install agentic-dev-team --marketplace UriZ/agentic-dev-team-`.

Then run `/reload-plugins` and `/agentic-dev-team:team-init`. It creates the project files below (never overwriting) and the pipeline's GitHub labels.

- **Cloud sessions**: add the marketplace `UriZ/agentic-dev-team-` and enable the plugin at claude.ai/customize/plugins, because cloud sessions ignore a repo's `extraKnownMarketplaces`. The `agent` setting still applies.
- **Note**: if the plugin isn't installed or enabled, `"agent": "agentic-dev-team:tl"` silently falls back to the default Claude Code agent (no error). If the session doesn't behave as the team lead, check `/plugin` and `/agents`.

## Per-project files

| File | Purpose | Written by |
|------|---------|------------|
| `BACKLOG.md` | Work items; the entry point for the pipeline | the user and the TL |
| `SESSION_LOG.md` | Activity log | all agents |
| `criteria.md` | Quality bar and judge knobs (`STRICTNESS`, `GATE_MODE`, `MAX_RETRIES`, `SCORE_THRESHOLD`) | the user, plus retro edits |
| `architecture.md` | Tech stack, constraints, design principles, `Runtime / environments` (App URL, QA pages) | the architect (the user may fill runtime values) |
| `team-overrides.md` | Retro lessons per role and the optional `Approver:` line | TL retros (the `Approver:` line by the user) |

The approver defaults to the GitHub owner of `origin`. Permissions belong in your own `.claude/settings.json`; plugins can't grant them.

## Using the team

Talk to the TL. Optional roles (senior-developer, ui-designer, visual-qa, devops) are spawned only when needed. Judge knobs live in `criteria.md`.

## Trust and updates

An update is code execution: agent prompts and skills run with your session's tools. `autoUpdate: true` (opt-in; add it next to `source` in the marketplace entry) means trusting every commit to the marketplace's default branch. Prefer a manual update after reading the diff, or pin the marketplace to a tag or branch with `ref`: `"source": { "source": "github", "repo": "UriZ/agentic-dev-team-", "ref": "v1.0.0" }` (also accepted on `"source": "git"`; CLI form `owner/repo#ref`). Tags can be moved by whoever controls the repo, so read the diff either way. `ref` was verified empirically (Claude Code's settings validation type-checks it, and `marketplace add owner/repo#ref` clones that ref); a `sha` field is not recognised for marketplace sources, so it is not documented.

## Updating

With `autoUpdate: true`, Claude Code checks for updates after the session's first message, with a random delay of up to ~10 minutes, then shows "Plugin updated ... Run /reload-plugins". Manually: `claude plugin marketplace update agentic-dev-team && claude plugin update agentic-dev-team@agentic-dev-team`. Your project files are never touched by updates; new templates reach you only when you re-run `/agentic-dev-team:team-init`.

## Changing the team

Agent definitions are never edited per project. Project lessons go in `team-overrides.md`. Team-wide changes are proposed as issues on this repo.

## Migrating from the copy-based template

Delete the copied `.claude/agents/` and `.claude/skills/` (otherwise you get duplicate un-namespaced agents). Remove the team sections from your CLAUDE.md. Run `/agentic-dev-team:team-init`. Move the filled placeholder values into `architecture.md`: tech stack/constraints to `## Tech Stack`, design principles to `### UI / visual`, app URL and pages to `## Runtime / environments`. Put your GitHub username in an `Approver:` line in `team-overrides.md`, only if it differs from the repo owner.

## Developing this repo

```bash
npm test
claude plugin validate --strict .
claude --plugin-dir .      # try the working copy
```

Release: merge to `main`, bump `version` in `.claude-plugin/plugin.json`, run `claude plugin tag .`, and push the tag.

## Pipeline

[![L'Atelier — one task, end to end](docs/pipeline.svg)](https://uriz.github.io/agentic-dev-team-/)

You settle the high-level design with the architect and the breakdown with the TL.
Detailed design only happens when a task needs it — small or obvious work goes straight to
code. Judges are optional: drop one between any two stages and it scores the work against
the task's acceptance criteria and that role's bar in `criteria.md`. A FAIL sends the work
back to whoever caused it. GitHub holds the state throughout — every stage reads the issue
and writes back to it.

## Key Concepts

- **GitHub issues are the source of truth** — all tasks tracked as issues with labels driving the pipeline
- **Session log** — every agent logs what it did, decisions made, and improvement suggestions
- **Judge as gate** — independent agent evaluates work quality, no confirmation bias from the TL
- **Continuous self-improvement** — agents suggest improvements, TL applies them via retrospective
- **No push without approval** — git push and deployment always require user confirmation
- **Agent models** are set in the plugin's agent frontmatter; propose changes via an issue.
