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

## Pipeline

[![L'Atelier — one task, end to end](docs/pipeline.svg)](https://uriz.github.io/agentic-dev-team-/)

A new project starts with the system design: the TL asks you one question at a time, the
architect writes `architecture.md`, a second architect reviews it, a judge gates it, and you
approve. Then the quality bar, then the breakdown.
Per-task design only happens when a task needs it — small or obvious work goes straight to
code. Judges are optional: drop one between any two stages and it scores the work against
the task's acceptance criteria and that role's bar in `criteria.md`. A FAIL sends the work
back to whoever caused it. GitHub holds the state throughout — every stage reads the issue
and writes back to it.

## Setup — run this in your project

Requires: the project is a git repo with a GitHub `origin`; `gh auth login` done (optional — without it, team-init prints the label commands instead).

**1. Add the team to `.claude/settings.json`** (merge these keys if the file already exists):

```json
{
  "extraKnownMarketplaces": {
    "agentic-dev-team": {
      "source": { "source": "github", "repo": "UriZ/agentic-dev-team-" }
    }
  },
  "enabledPlugins": { "agentic-dev-team@agentic-dev-team": true },
  "agent": "agentic-dev-team:tl",
  "permissions": {
    "allow": ["WebSearch", "WebFetch"]
  }
}
```

The TL, architect and ui-designer are granted `WebSearch`/`WebFetch` by the plugin, but a plugin cannot grant *permissions* — without the `allow` entries above, research during design just prompts or fails. Add whatever else your project needs (`Read`, `Edit`, `Bash(...)`) to the same block.

**2. Install the plugin** (once per clone):

```bash
claude plugin install agentic-dev-team@agentic-dev-team --scope project
```

**3. Start Claude and scaffold the project files** (trust the folder when asked):

```bash
claude
```

```
/agentic-dev-team:team-init
```

The header should show `@agentic-dev-team:tl`. team-init creates the files below (never overwriting) and the pipeline's GitHub labels, then asks what you want to build.

**4. Answer it.** On a new project the TL opens a `System design` issue and runs `agentic-dev-team:design-doc`: one question at a time, then the architect writes `architecture.md`, a second architect reviews it, a judge gates it, and you approve. Then you set the quality bar in `criteria.md` together, then the breakdown into issues. You don't fill the files in by hand — the only values worth setting yourself are `App URL:` and `QA pages:` under `## Runtime / environments` once a dev server exists.

On an existing project with `architecture.md` already filled, work starts from `BACKLOG.md` instead: add items with acceptance criteria and say "start on the backlog".

Notes:
- **Cloud sessions** ignore a repo's `extraKnownMarketplaces`: add the marketplace `UriZ/agentic-dev-team-` and enable the plugin once at claude.ai/customize/plugins. The `agent` setting still applies.
- **Not the TL?** If the plugin isn't installed or enabled, `"agent": "agentic-dev-team:tl"` silently falls back to the default agent. Check `/plugin`.
- **Local checkout instead of GitHub** (e.g. before a release): put only `{"agent": "agentic-dev-team:tl"}` in `.claude/settings.json` and run `claude --plugin-dir /path/to/agentic-dev-team`.

## Per-project files

| File | Purpose | Written by |
|------|---------|------------|
| `BACKLOG.md` | Work items; the entry point for the pipeline | the user and the TL |
| `SESSION_LOG.md` | Activity log | all agents |
| `criteria.md` | Quality bar and judge knobs (`STRICTNESS`, `GATE_MODE`, `MAX_RETRIES`, `SCORE_THRESHOLD`) | the user, plus retro edits |
| `architecture.md` | Tech stack, constraints, design principles, `Runtime / environments` (App URL, QA pages) | the architect, via `design-doc` and later specs (the user may fill runtime values) |
| `team-overrides.md` | Retro lessons per role and the optional `Approver:` line | TL retros (the `Approver:` line by the user) |

The approver defaults to the GitHub owner of `origin`. Permissions belong in your own `.claude/settings.json`; plugins can't grant them.

## Using the team

Ask the TL directly ("let's build X") or add items to `BACKLOG.md` and say "start on the backlog". A direct request is recorded in the backlog too. The TL proposes what to work on next at the start of each session and after every task — you say go or pick something else. Optional roles (senior-developer, ui-designer, visual-qa, devops) are spawned only when needed.

The first request on a project runs **design → quality bar → breakdown**, each a separate step: the architect writes `architecture.md` through `agentic-dev-team:design-doc`, a second architect reviews it, and a judge gates it before you approve. Later requests skip straight to the breakdown.

Configure in `criteria.md`, or per task with an issue label (the label wins):

| Setting | Values | Effect |
|---|---|---|
| `MODE` | `hil` (default) / `yolo` | `hil`: you approve the system design, the task breakdown and each per-task design before work continues |
| `JUDGES` | `on` (default) / `off` | `off`: no judge gates; code review, QA and security still run |

Labels: `hil`, `yolo`, `judges-on`, `judges-off`, plus `design` on the system-design issue. In `yolo` nothing stops inside a task; three things still do, in both modes: a push or deploy, filing an issue on another repo, and your go-ahead on which task runs next.

## Trust and updates

An update is code execution: agent prompts and skills run with your session's tools. `autoUpdate: true` (opt-in; add it next to `source` in the marketplace entry) means trusting every commit to the marketplace's default branch. Prefer a manual update after reading the diff, or pin the marketplace to a tag or branch with `ref`: `"source": { "source": "github", "repo": "UriZ/agentic-dev-team-", "ref": "v1.0.0" }` (also accepted on `"source": "git"`; CLI form `owner/repo#ref`). Tags can be moved by whoever controls the repo, so read the diff either way.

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


## Key Concepts

- **GitHub issues are the source of truth** — all tasks tracked as issues with labels driving the pipeline
- **Session log** — every agent logs what it did, decisions made, and improvement suggestions
- **Judge as gate** — independent agent evaluates work quality, no confirmation bias from the TL
- **Continuous self-improvement** — agents suggest improvements, TL applies them via retrospective
- **No push without approval** — git push and deployment always require user confirmation
- **Agent models** are set in the plugin's agent frontmatter; propose changes via an issue.
