# Backlog

The backlog is the starting point for all work. The user adds items here, and the TL picks them up, creates GitHub issues with acceptance criteria, and runs them through the pipeline.

## How it works

1. **User adds items** to this file — features, bugs, ideas, improvements
2. **TL reads the backlog** at the start of each session
3. **TL prioritizes** — picks the next item(s) to work on based on priority and dependencies
4. **TL creates GitHub issues** — with acceptance criteria, labels, and assigns to architect
5. **Item moves through pipeline** — architect → judge → developer → judge → QA → judge → done
6. **TL updates backlog** — marks items as done, adds new items discovered during work

## Format

```markdown
## Priority: High / Medium / Low

### [Short title]
[Description of what's needed. Be specific about the desired outcome.]

**Acceptance criteria:**
- [ ] [What must be true when this is done]
- [ ] [What must be true when this is done]

**Notes:** [optional context, constraints, references]
**Status:** new / in-progress (#issue) / done (#issue)
```

---

## Priority: High

<!-- Add high-priority items here -->

## Priority: Medium

<!-- Add medium-priority items here -->

### Fix smoke-check instructions (`/agents` removed)
`/agents` no longer exists in current Claude Code. Spec §8.5 and any README/agent text that tells users to run it must use a working check instead (ask the session to list spawnable subagent types, or `claude -p … --output-format stream-json --verbose` and read `system/init` agents).

**Acceptance criteria:**
- [ ] No instruction anywhere tells users to run `/agents`
- [ ] Replacement check documented and verified on the current CLI

**Status:** new

## Priority: Low

<!-- Add low-priority items here -->

### Regression tests for #2 code-review invariants
Tests that enforce: shared preamble directly after each agent's intro paragraph; root `architecture.md` ≤ 50 lines; team-init CLI output in scaffold order; non-EEXIST errors rethrown by `scaffold()`. Also: README Migrating — general design principles go under `## Design Principles`, only UI ones under `### UI / visual`. Also: team-init step 3 reports `gh label create` results by exit status (no improvised re-verify). Also: preamble still contains the push/deploy live-approval clause and every cannot-relax item; push rule stated once; a stubbed `gh` so the team-init command check proves label creation.

**Acceptance criteria:**
- [ ] Each invariant has a test that fails when violated
- [ ] `npm test` passes

**Notes:** found by code review / developer judge on #2 (non-blocking).
**Status:** new

---

## Done

<!-- TL moves completed items here with issue references -->

### Configurable judges, YOLO/HIL mode, direct-request entry
Direct request from the owner (2026-11-27). `JUDGES: on|off` and `MODE: yolo|hil` in `criteria.md` with per-task labels (`judges-on/off`, `hil/yolo`); HIL = user approves breakdown + design; work can start from a direct ask, recorded in the backlog.

**Status:** done (no issue; implemented by TL without pipeline — owner-approved option b, session had no team agents). v1.1.0

### Package the team as a Claude Code plugin
Make the team usable from any project X without copying agents into X. This repo becomes a plugin + marketplace; X enables it via `.claude/settings.json`. Agents become project-agnostic; project data (backlog, log, criteria, architecture, project config) lives in X.

**Acceptance criteria:**
- [x] Repo is a valid Claude Code plugin and marketplace (`.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`); `claude plugin validate .` passes
- [x] No `{{...}}` placeholders in any plugin-shipped agent/skill/command; working dir = cwd, repo = `git remote get-url origin`, project-specific values read from a per-project config file
- [x] Pipeline rules ship with the plugin — project X does not need the team's CLAUDE.md copied in
- [x] `/team-init` command scaffolds project files into X (backlog, session log, criteria, architecture, project config) without overwriting existing files, and sets up GitHub labels
- [x] Retrospectives never edit plugin files: project lessons → project-local overrides file read by agents; team-wide lessons → issue/PR on the team repo
- [x] Agent/skill cross-references use the plugin-namespaced names
- [x] README documents install into X (settings snippet), update flow, and per-project files; copy-based instructions removed
- [x] Automated tests: manifests valid, no leftover placeholders in shipped files, every referenced agent/skill exists, init scaffolding idempotent; runnable with one command

**Notes:** user-requested 2026-11-27. Work on branch `claude/confident-faraday-ykdif5`.
**Status:** done (#2, #3; follow-up #4)

