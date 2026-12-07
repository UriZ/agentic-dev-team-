# Spec — #2 Package the team as a Claude Code plugin (v2.1)

**Changes since v1**:
- **v2.1 F (owner 1b, judge v2 gap 1)**: the worktree moves inside the repo, to `/home/user/agentic-dev-team-/.worktrees/plugin-2`, ignored through `.git/info/exclude` (untracked, no `.gitignore` edit). The `/add-dir` step is gone. Nested loading was verified with CLI 2.1.332 (§8.0): no agents and no skills load from the worktree; its `CLAUDE.md` / `.claude/CLAUDE.md` load on demand and are harmless. Affects TLDR, §5, §8.
- **v2.1 G (owner 2a, judge v2 gap 3)**: the TL pushes `claude/confident-faraday-ykdif5` now and after every stage. `plugin-2` stays local-only until the final merge, and this is recorded as an accepted risk (TLDR, §8.6). It is not merged early, because merging removes `.claude/agents/` from this checkout before review and QA.
- **v2.1 H (judge v2 gap 2)**: the §6 criteria diff check appends the newline that is missing at the end of `criteria.md@0d72312`, so it prints nothing. This was dry-run against a correct template and a broken one.
- **v2.1 I (judge v2 gap 4)**: neither side edits `docs/` (§4 note 5, §5, §8.2). The v1 risk that `mcp__github__*` only matches a server named `github` is back (TLDR). The preamble now includes the "never break the pipeline" rule (§2.4). Every step in §8 names who performs it.
- **A (owner)**: `team-config.md` removed everywhere. Tech stack, constraints and design principles live in X's `architecture.md` (architect-owned). App URL and QA pages go in a new `## Runtime / environments` section of `templates/architecture.md`. The approver defaults to the owner from `git remote get-url origin`, and an `Approver: <github-username>` line in `team-overrides.md` overrides it. The quality bar stays in `criteria.md`. Affects §2.1–2.7, §3.2, §3.4, §3.5, §4.5, §5, §6, §7.
- **B (judge gap 2, owner option A)**: new §8 "Migration of the in-flight pipeline" (worktree, disjoint file ownership, merge, smoke check).
- **C (judge gap 1)**: every template derived from a live file is pinned to commit `0d72312`, with exact line ranges and the edits applied on top (§3.4). Manual diff checks added in §6.
- **D (judge gap 3)**: auto-update timing corrected (§4.4). README notes the silent fallback when `agentic-dev-team:tl` is missing (§4.5). §2.2 maps the "scratch work" bullet and the reworded "Team Lead Retrospective" section, and the retro steps in §2.6 item 10 are split into "after every agent" and "after the stage's judge gate PASSes".
- **E**: test 9's lookbehind is described in words, so the spec text no longer contains the character pair that GitHub strips (§6).
- Tests: 14–18 now count 5 templates. Test 13 is extended, and test 20 is new (architecture template sections; no `team-config` references).

## TLDR

**What**: Turn this repo into a Claude Code plugin (`agentic-dev-team`) that is also its own marketplace. Any project X enables it from `.claude/settings.json` and keeps only its own project files.

**Key decisions**:
- **Plugin root = repo root.** `agents/`, `skills/`, `scripts/`, `templates/`, `shared/` sit at the root, next to `.claude-plugin/{plugin,marketplace}.json`, and use the default locations (no custom path fields). The marketplace entry is `"source": "./"`. The repo's own dev instructions move from `CLAUDE.md` to `.claude/CLAUDE.md`. A root `CLAUDE.md` makes `validate` warn, and it is never loaded from a plugin anyway.
- **TL becomes the main agent through the *project's* settings** (`"agent": "agentic-dev-team:tl"`), not through a plugin-root `settings.json`. CLI 2.1.332 reports a plugin's `agent` setting as deprecated. All pipeline rules move into `agents/tl.md`. Specialists get a shared "Project context" preamble, copied verbatim into each agent and enforced by a test.
- **Per-project data lives in X's existing project files, at X's root.** Design data (tech stack, constraints, design principles, runtime/App URL/QA pages) goes in `architecture.md`. The quality bar and judge knobs go in `criteria.md`. Retro lessons per role, plus an optional `Approver:` line, go in `team-overrides.md`. The approver defaults to the repo owner. Nothing goes in `.claude/`: it is a protected path, so retro writes would prompt every time.
- **`/agentic-dev-team:team-init` is a skill** (commands are the legacy format in the current docs). A zero-dependency Node script copies the 5 `templates/*` files with `COPYFILE_EXCL` (never overwrites). Labels come from `scripts/labels.json` and are created via `gh` or the GitHub MCP tools, whichever can write. The won't-fix label is `wontfix`.
- **Versioning + migration.** `plugin.json` pins a semver `version`, and every release bumps it. X sets `autoUpdate: true` on the marketplace. The #2 implementation happens in the in-repo worktree `/home/user/agentic-dev-team-/.worktrees/plugin-2` (branch `plugin-2`, ignored through `.git/info/exclude`). This checkout keeps `.claude/agents/` until the final gate, then the branch is merged with `--no-ff` and the owner runs a `claude --plugin-dir .` smoke check (§8).

**Modules**:
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`: plugin and marketplace manifests
- `agents/*.md` (moved from `.claude/agents/`): project-agnostic agents with namespaced cross-references
- `skills/*/SKILL.md` (moved from `.claude/skills/`), plus the new `skills/team-init/SKILL.md`
- `shared/agent-preamble.md`: the single source of the "Project context" block every agent embeds
- `scripts/team-init.mjs`, `scripts/labels.json`: scaffolding script and label definitions
- `templates/`: the five files copied into X
- `tests/*.test.mjs`, `tests/lib.mjs`, `package.json`: the `npm test` suite (`node --test`, no dependencies)
- `.claude/CLAUDE.md`, `.claude/settings.json`, `README.md`, `criteria.md`, `architecture.md`, `team-overrides.md`: this repo's own (dogfood) files and the docs

**Risks**:
- Cloud sessions ignore a repository's `extraKnownMarketplaces`. X (and this repo) must add the marketplace in their claude.ai account for cloud use. This goes in the README.
- `"agent": "agentic-dev-team:tl"` names an agent that exists only once the plugin is installed, and a missing agent silently falls back to the default agent. Until this branch is merged to `main`, the GitHub-sourced marketplace has no manifest, so use `claude --plugin-dir .` here.
- MCP tool names vary by environment. Agents get `mcp__github__*` in `tools`, which matches only a server named `github` (as in Claude cloud sessions). Other server names won't match, and `gh` is the fallback.
- **Accepted risk (owner decision 2a)**: `plugin-2` is local-only until the final merge. If the container is lost before then, the implementation commits are lost. The spec, logs and gate results survive on the pushed `claude/confident-faraday-ykdif5` (§8.6).

---

## 1. Context

Today users copy `.claude/agents`, `.claude/skills`, `CLAUDE.md`, etc. into each project and hand-fill `{{PLACEHOLDERS}}`. That duplicates the team definition in every project, and improvements never flow back. The goal: X references the team as a plugin, the agents stay project-agnostic, and X holds only project data.

Facts verified for this design (docs at code.claude.com/docs/en/plugins/*, CLI 2.1.332):

| Fact | Source |
|---|---|
| Components are namespaced `<plugin>:<name>`. Agent `tl` becomes `agentic-dev-team:tl`, and skill dir `team-init` becomes `/agentic-dev-team:team-init` | components.md, sub-agents.md |
| Default dirs `agents/`, `skills/`, `commands/` sit at the plugin root. The `agents`/`commands` keys *replace* the default scan; `skills` *adds* to it | manifest-reference.md |
| Plugin agents ignore `permissionMode`, `hooks`, `mcpServers`, `initialPrompt` | components.md |
| `${CLAUDE_PLUGIN_ROOT}` is substituted in skill/agent/command Markdown bodies and in skill `allowed-tools` Bash rules. `${CLAUDE_SKILL_DIR}` and `${CLAUDE_PROJECT_DIR}` are substituted in skill bodies. None of them is set in the Bash tool's environment | manifest-reference.md, skills.md |
| A root `CLAUDE.md` gives the validate warning "not loaded as project context". A plugin `settings.json` with `agent` gives "deprecated … tell people to set `agent` in their own settings" | `claude plugin validate` output, tested locally |
| The `agent` setting accepts scoped plugin agent names and works in any settings file. A missing agent silently falls back to the default | settings-reference.md, sub-agents.md; judge verification (SESSION_LOG 2026-11-27 20:15) |
| Commands are the older format. Prefer skills | components.md |
| `version` in plugin.json pins users until it changes. Without a version, the git SHA is used | loading.md |
| Third-party marketplace auto-update is off by default. Turn it on with `autoUpdate: true` on the `extraKnownMarketplaces` entry. It runs after the session's first message, with a random delay of up to ~10 minutes | loading.md, settings-reference.md |
| Project-enabled plugins still need a per-clone `claude plugin install … --scope project`. Cloud sessions don't add a repo's `extraKnownMarketplaces`; their plugins come from the claude.ai account | loading.md, install.md |
| `.claude/` is a protected path (writes prompt even with allow rules) | permissions.md |
| `node --test tests/` also executes non-test helper files. `node --test "tests/*.test.mjs"` doesn't | tested on Node 22 |

## 2. Design

### 2.1 Target layout

```
.claude-plugin/
  plugin.json
  marketplace.json
agents/                      # git mv from .claude/agents/ (all 10)
skills/
  architecture-review/SKILL.md   # git mv
  code-review/SKILL.md           # git mv
  design-doc/SKILL.md            # git mv
  qa-screenshot/SKILL.md         # git mv
  qa-screenshot/scripts/qa-screenshot.js  # git mv
  team-init/SKILL.md             # NEW
shared/agent-preamble.md         # NEW — canonical preamble text
scripts/team-init.mjs            # NEW
scripts/labels.json              # NEW
templates/                       # NEW — copied into X by team-init
  BACKLOG.md  SESSION_LOG.md  criteria.md  architecture.md  team-overrides.md
tests/lib.mjs  tests/*.test.mjs  # NEW
package.json                     # NEW
docs/                            # unchanged (GitHub Pages)
specs/                           # unchanged (architect specs)
.claude/CLAUDE.md                # was ./CLAUDE.md — rewritten as dev notes for this repo
.claude/settings.json            # modified
README.md                        # rewritten
BACKLOG.md SESSION_LOG.md criteria.md architecture.md team-overrides.md   # this repo's own project files (dogfood)
```

`.claude/agents/` and `.claude/skills/` go away: their contents are moved with `git mv`, so the directories disappear. Root `CLAUDE.md` goes away too (`git mv CLAUDE.md .claude/CLAUDE.md`, then rewrite).

**Why the root layout and not `.claude/` plus path fields**: the `agents` key needs one entry per file (directories aren't accepted), so every new agent would need a manifest edit. Leaving the files under `.claude/` would also make Claude Code load them a second time, un-namespaced, as project agents whenever someone works in this repo with the plugin enabled (duplicates). The root layout uses the defaults with zero path config, and criterion 1 names `.claude-plugin/plugin.json` at the root.

**Dogfooding**: this repo's `.claude/settings.json` gets the same snippet as X (§3.3). Local sessions load the released plugin from GitHub. To test working-copy changes, run `claude --plugin-dir .`: a `--plugin-dir` plugin replaces a same-named installed plugin (loading.md, "Name conflicts"). Cloud sessions use the claude.ai-account plugin. No agent definition exists twice.

I rejected a self-referencing `.claude/skills/agentic-dev-team -> ../..` symlink (a skills-dir plugin). I couldn't verify that it loads, it is a symlink to an ancestor, and an installed marketplace copy outranks it anyway.

### 2.2 Where the rules live

| Content (from CLAUDE.md at `3c22bf1`) | New home |
|---|---|
| Pipeline, backlog flow, judge system, labels, issue lifecycle, session-log rules, deployment/push policy | `agents/tl.md` body (the main-thread system prompt via the `agent` setting) |
| "Team Lead Retrospective (MANDATORY)" (CLAUDE.md lines 178–185 at `3c22bf1`: capture the TLDR and evaluate after every agent; apply and log after the stage's judge gate PASSes) | `agents/tl.md` §2.6 item 10, same timing split |
| Agent behaviour bullets (CLAUDE.md lines 22–29 at `3c22bf1`), including **scratch work** (line 28: `rm -rf` denied → fresh temp dirs, `fs.rmSync` in tests), GitHub as source of truth, how to find the repo/approver/project files/overrides, no-push | `shared/agent-preamble.md`, embedded verbatim in **every** agent (tl included) |
| Per-role session-log format, TLDR format | stays in each agent (unchanged) |
| Project name/description/concept/structure | dropped. X's own README/CLAUDE.md/architecture.md describe X |
| Dev notes for this repo | `.claude/CLAUDE.md` |

Why verbatim embedding and not a preloaded skill: the agent `skills:` frontmatter doesn't document how plugin skill names resolve, and a missing skill is silently skipped (debug log only). Having agents Read a file under `${CLAUDE_PLUGIN_ROOT}` means reading outside the working dir, which can prompt and depends on the model complying. Embedding is deterministic, and the test in §6 keeps every copy identical to `shared/agent-preamble.md`.

### 2.3 Placeholder replacement

| Old placeholder | Replacement |
|---|---|
| `{{WORKING_DIRECTORY}}` | the session cwd (preamble) |
| `{{GITHUB_REPO}}` | `git remote get-url origin` → strip a trailing `.git` → the last two `/`- or `:`-separated segments = `owner/repo`. Works for https, ssh, and proxy URLs such as `http://proxy@127.0.0.1:1234/git/owner/repo` |
| `{{GITHUB_USERNAME}}` (approver) | the first line of `team-overrides.md` that, after trimming, matches `^Approver:\s*([A-Za-z0-9-]+)$` (capture group = username, written without `@`). If there is no such line: the `owner` part of `owner/repo` |
| `{{TECH_STACK_CONSTRAINTS}}` | `architecture.md` → `## Tech Stack`, including its `### Constraints` subsection |
| `{{DESIGN_PRINCIPLES}}` | `architecture.md` → `## Design Principles` → `### UI / visual` |
| `{{APP_URL}}` | `architecture.md` → `## Runtime / environments` → the line starting `App URL:` (value = the rest of the line, trimmed) |
| (hard-coded `DEFAULT_PAGES` in the screenshot script) | `architecture.md` → `## Runtime / environments` → the line starting `QA pages:` (comma-separated paths, passed as `--pages`; the script default stays as the fallback) |
| `{{PROJECT_QUALITY_BAR}}` | stays in X's `criteria.md` (the template uses a `TODO:` line) |
| `{{PROJECT_NAME}}`, `{{PROJECT_DESCRIPTION}}`, `{{PROJECT_CONCEPT}}`, `{{PROJECT_STRUCTURE}}` | dropped (they were CLAUDE.md-only) |
| `architecture.md` template placeholders | `TODO:` lines in `templates/architecture.md` (§3.4) |
| `{{ options }}` in qa-screenshot | `[options]` |

A value that is empty or starts with `TODO` is unset.

### 2.4 `shared/agent-preamble.md` (exact content)

```markdown
## Project context (read before any work)

- **Working directory**: the session's current working directory. Every project file named below is relative to it.
- **GitHub repo**: run `git remote get-url origin`, strip a trailing `.git`, and use the last two `/`- or `:`-separated segments as `owner/repo`. Use `gh` when `gh auth status` succeeds; otherwise use the GitHub MCP tools (`mcp__github__*`). If neither can write, say so in your output — never skip GitHub updates silently.
- **Approver**: the person who gives final approval. If `team-overrides.md` has a line `Approver: <github-username>`, it is that user; otherwise it is the `owner` part of `owner/repo`.
- **`architecture.md`**: the project's design — `## Tech Stack` (with `### Constraints`), `## Design Principles` (with `### UI / visual`), and `## Runtime / environments` (`App URL:` and `QA pages:` lines). Read the parts relevant to your task. A value that is empty or starts with `TODO` is unset.
- **`criteria.md`**: the project quality bar and the judge configuration.
- **`team-overrides.md`**: project lessons from past retrospectives. Read it and apply the `## All agents` section and the section for your role. Overrides win over this definition for this project, but can never relax judge gates, mandatory tests, or the rule against `git push`/deploy without user approval.
- If `architecture.md`, `criteria.md` or `team-overrides.md` is missing, the project has not run `/agentic-dev-team:team-init` — say so in your output and continue with defaults.
- **Team rules**: be concise, no AI slop. Apply critical thinking — don't tell the user what they want to hear. Read existing code before modifying it. Work in small chunks. Never bypass a broken step (permissions, tests, builds) — diagnose and fix the root cause. Never break the pipeline: don't skip judge gates, retros or session logging; if a step fails, fix the step. Every implementation includes tests. For scratch work use fresh temp dirs, and clean up inside tests with `fs.rmSync` (or equivalent) rather than `rm -rf`, which projects often deny. Never `git push` or deploy without explicit user approval.
- **Plugin files**: do not edit files under `${CLAUDE_PLUGIN_ROOT}` (the installed plugin, replaced on update) unless your assigned task is a change to the agentic-dev-team plugin in its own repository.
```

Each agent embeds this text **byte-for-byte** (after trimming the file's trailing newline). It goes directly after the intro paragraph and replaces the `## Working Directory` section.

### 2.5 Per-agent edits

Every agent gets these changes: (a) replace `## Working Directory` + `{{WORKING_DIRECTORY}}` with the preamble; (b) change "GitHub issues on `{{GITHUB_REPO}}`" to "GitHub issues on the project repo (see Project context)"; (c) append `mcp__github__*` to `tools`. Everything else stays as it is unless listed:

| File | Additional changes |
|---|---|
| `agents/tl.md` | Body rewritten per §2.6. `tools: Read, Write, Edit, Glob, Grep, Bash, Agent, Skill, mcp__github__*` |
| `agents/architect.md` | `## Key Constraints` body → "Read `## Tech Stack` (including `### Constraints`) and `## Design Principles` in `architecture.md` and treat them as binding. You own `architecture.md`: keep these sections and `## Runtime / environments` current when your design changes them." `## Key Files`: replace the `CLAUDE.md` bullet with `team-overrides.md — project lessons`. Add `Skill` to tools (needed for `agentic-dev-team:architecture-review` from design-doc) |
| `agents/ui-designer.md` | `## Design Principles` body → "Use `### UI / visual` under `## Design Principles` in `architecture.md`. If it is unset, ask the TL before designing." |
| `agents/qa.md`, `agents/visual-qa.md` | Screenshot section: "Invoke the `agentic-dev-team:qa-screenshot` skill (user form: `/agentic-dev-team:qa-screenshot [options]`). Pass `--url` from the `App URL:` line and `--pages` from the `QA pages:` line in the `## Runtime / environments` section of `architecture.md` when they are set." Replace every bare `/qa-screenshot` |
| `agents/senior-developer.md` | Add `Skill` to tools. Add a section `## Code Review`: "When assigned a code review, invoke the `agentic-dev-team:code-review` skill and follow it." |
| `agents/developer.md`, `devops.md`, `security.md`, `judge.md` | common changes only |

Frontmatter `name` stays un-namespaced (a `:` is not allowed there). Don't add `permissionMode`/`hooks`/`mcpServers`/`initialPrompt`.

### 2.6 `agents/tl.md` body

Order and content (merge tl.md and CLAUDE.md as of `3c22bf1`; drop duplicates):

1. Intro paragraph (unchanged), then the preamble (§2.4).
2. `## Your Responsibilities`: the current 10 items.
3. `## Team`: a table of every agent as `agentic-dev-team:<name>` with a one-line role. Core: architect, developer, qa, security, judge. Optional (spawn only when the task needs it): senior-developer, ui-designer, visual-qa, devops. Skills: `agentic-dev-team:code-review` (senior-developer, code review step), `agentic-dev-team:design-doc`, `agentic-dev-team:architecture-review`, `agentic-dev-team:qa-screenshot`, `/agentic-dev-team:team-init` (user-run).
4. `## Backlog → Pipeline`: CLAUDE.md's backlog flow and diagram.
5. `## Pipeline Execution`: one numbered list that reconciles the two current lists. Create issue → architect → judge → developer → code review (spawn `agentic-dev-team:senior-developer` with "invoke the `agentic-dev-team:code-review` skill") → developer fixes the "must fix" items (TL never fixes them) → judge → qa → judge → security if relevant → final judge → present to the approver (see Project context). Spawn agents with `subagent_type` set to the namespaced name.
6. `## Agent Prompts`: unchanged.
7. `## Judge Gates`: the current text, plus: read the judge configuration (`STRICTNESS`, `GATE_MODE`, `MAX_RETRIES`, `SCORE_THRESHOLD`) from the project's `criteria.md`. Never override a judge FAIL without user approval.
8. `## GitHub Issues`: source of truth. Label list (exactly the names in `scripts/labels.json`, with `wontfix` for won't-fix). The issue lifecycle from CLAUDE.md (lines 142–147 at `3c22bf1`), with `{{GITHUB_USERNAME}} is the FINAL approver` reworded to "the approver (see Project context) is the FINAL approver". Create/update via `gh issue create|comment|edit`, or the GitHub MCP issue tools when `gh` can't write.
9. `## Session Logging`: after every agent completes, append its TLDR verbatim (item 10, step 1).
10. `## Retrospective (MANDATORY)`: exact text:

```markdown
After every agent completes:
1. Append the agent's TLDR verbatim to `SESSION_LOG.md`, and read its Improvement Insights.

After the stage's judge gate PASSes (before the next stage starts):
2. Classify every Improvement Insight (the agent's and the judge's):
   - **Project lesson** — true only for this project (its stack, conventions, quality bar, recurring mistakes here). Apply it now: append `- [YYYY-MM-DD] (#ISSUE) <lesson>` under the matching role heading in `team-overrides.md` (`## All agents` if it applies to everyone; add the heading if missing). If it changes what the judge checks, edit the project's `criteria.md` instead. If it is a design fact (stack, constraint, principle, runtime), ask the architect to record it in `architecture.md`.
   - **Team lesson** — would improve the team on any project (an agent definition, skill, template, or the pipeline). Do NOT edit plugin files and do NOT copy plugin agents into the project to patch them. Add it to the iteration's team-proposal list.
   - **Rejected** — invalid or not worth the cost. Record why.
3. Log under `### Retrospective — <phase>` in `SESSION_LOG.md`: **Applied** (file + bullet), **Team proposals** (pending), **Rejected** (reason).
4. At the end of the iteration, show the team-proposal list to the user. For each one they approve, open an issue on `UriZ/agentic-dev-team-` titled `Retro: <one-line summary>` with label `enhancement`; body = the lesson, the plugin file(s) it targets (e.g. `agents/developer.md`), and the proposed change. Describe the lesson generically — no private project code, names, or URLs. Use `gh` or the GitHub MCP tools; if neither can write to that repo, list the proposals under `### Pending team proposals` in `SESSION_LOG.md` and tell the user. Log each issue URL.
```

Why the user confirms team proposals: the team repo is public and X may be private, so filing to another repo is an external action. One confirmation per iteration keeps the pipeline moving.

11. `## Deployment & Git Push Policy`: CLAUDE.md's two policies, verbatim (CLAUDE.md lines 187–193 at `3c22bf1`).
12. `## Iteration Summary`: the current block, plus a line `Team proposals: N filed (#links), N pending`.

### 2.7 Skills

| File | Change |
|---|---|
| `skills/qa-screenshot/SKILL.md` | Remove all placeholders. Prerequisite: `npm install -D puppeteer` in the project root. Every command becomes `NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" [options]`, because the script runs from the plugin cache, where `require('puppeteer')` can't find the project's `node_modules`. Default URL: "`--url` from the `App URL:` line in `## Runtime / environments` of `architecture.md`; if unset, the script uses `QA_URL` or `http://localhost:3000`". Default pages: the same, from the `QA pages:` line. Keep `allowed-tools: Bash, Read` |
| `skills/qa-screenshot/scripts/qa-screenshot.js` | Header comment only: replace "Customize APP_URL and DEFAULT_PAGES for your project." with "Defaults: QA_URL env or http://localhost:3000, pages / and /about. Agents pass --url/--pages from the Runtime / environments section of architecture.md." No logic change |
| `skills/design-doc/SKILL.md` | The Phase 3 call becomes `Agent(subagent_type="agentic-dev-team:architect", prompt="Invoke the agentic-dev-team:architecture-review skill with the Skill tool, then follow its instructions to review architecture.md in the working directory. Skip issue tracking and spec output.")`. Reword the sentence after it to match |
| `skills/code-review/SKILL.md`, `skills/architecture-review/SKILL.md` | no change |
| `skills/team-init/SKILL.md` | NEW, §3.2 |

## 3. Contracts

### 3.1 Manifests

`.claude-plugin/plugin.json`:
```json
{
  "name": "agentic-dev-team",
  "version": "1.0.0",
  "description": "A multi-agent dev team for Claude Code: team lead, architect, developers, QA, security, and an independent judge running a gated pipeline over GitHub issues.",
  "author": { "name": "UriZ" },
  "homepage": "https://uriz.github.io/agentic-dev-team-/",
  "repository": "https://github.com/UriZ/agentic-dev-team-",
  "keywords": ["agents", "multi-agent", "pipeline", "judge", "code-review"]
}
```
No `agents`/`skills`/`commands` keys (defaults). No `license` (owner decision 2026-11-27: none for now).

`.claude-plugin/marketplace.json`:
```json
{
  "name": "agentic-dev-team",
  "owner": { "name": "UriZ" },
  "description": "Marketplace for the agentic-dev-team Claude Code plugin.",
  "plugins": [
    {
      "name": "agentic-dev-team",
      "source": "./",
      "description": "Multi-agent dev team with a judge-gated pipeline."
    }
  ]
}
```
No `version` in the entry (plugin.json wins, and a mismatch makes validate warn).

Resulting ids: plugin id `agentic-dev-team@agentic-dev-team`; agents `agentic-dev-team:<name>`; skills `/agentic-dev-team:<dir>`.

### 3.2 `/agentic-dev-team:team-init`

`skills/team-init/SKILL.md` frontmatter:
```yaml
---
name: team-init
description: Scaffold the agentic dev team's project files (BACKLOG.md, SESSION_LOG.md, criteria.md, architecture.md, team-overrides.md) into the current project and create the pipeline's GitHub labels. Never overwrites existing files or labels.
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/team-init.mjs"), Bash(cat "${CLAUDE_PLUGIN_ROOT}/scripts/labels.json"), Bash(git remote get-url origin)
---
```
Body steps (write them exactly in this order):
1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/team-init.mjs"` from the project root. Show its `create`/`skip` lines. Never edit, recreate, or merge a skipped file.
2. Resolve `owner/repo` with the rule from §2.3. If there is no `origin`, skip step 3 and tell the user that no labels were created.
3. Labels: `cat "${CLAUDE_PLUGIN_ROOT}/scripts/labels.json"`. List the repo's existing label names and create **only the missing ones** (existing labels are left untouched, colour and description included).
   - If `gh auth status` succeeds: `gh label list --repo OWNER/REPO --limit 200 --json name`, then `gh label create "NAME" --repo OWNER/REPO --color COLOR --description "DESC"` for each missing label.
   - Otherwise, if GitHub MCP label tools are available (e.g. `mcp__github__list_label` / `mcp__github__label_write` with method `create`), use them.
   - Otherwise, print the `gh label create` commands for the missing labels and state clearly that the labels were **not** created.
4. Report next steps. Fill the `TODO` lines of `architecture.md` (tech stack, constraints, design principles, and `## Runtime / environments`). Set the quality bar in `criteria.md`. If the approver is not the repo owner (`OWNER` from step 2), add `Approver: <github-username>` under `## All agents` in `team-overrides.md`. Make sure `.claude/settings.json` contains `"agent": "agentic-dev-team:tl"` (show the README snippet if it is missing; don't edit settings).

`scripts/team-init.mjs` (ESM, Node ≥ 22 built-ins only):
```js
// export for tests
export function scaffold(targetDir, templatesDir = TEMPLATES_DIR) // → { created: string[], skipped: string[] }
```
- `TEMPLATES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'templates')`.
- Throws `Error('Target is not a directory: <path>')` if `targetDir` doesn't exist or isn't a directory.
- Takes the regular files directly in `templatesDir` (non-recursive), sorted by name. For each, runs `fs.copyFileSync(src, join(targetDir, name), fs.constants.COPYFILE_EXCL)` and pushes the name to `created`. On `EEXIST` it pushes to `skipped`; any other error is rethrown. The exists check and the write are one atomic call, so no race can overwrite a file.
- CLI (when `import.meta.url === pathToFileURL(process.argv[1]).href`): `targetDir = process.argv[2] ?? process.cwd()`. Prints `create <name>` / `skip   <name> (exists)` per file in template order, then `team-init: N created, M skipped`, and exits 0. On a thrown error it prints the message to stderr and exits 1.

`scripts/labels.json` (array, in the order listed):

| name | color | description |
|---|---|---|
| enhancement | a2eeef | New feature or request |
| bug | d73a4a | Something isn't working |
| security | DC143C | Security finding or security-related task |
| architect | 7B68EE | Needs architect design before implementation |
| ui-design | FF69B4 | Needs UI/visual design spec |
| developer | 2E8B57 | Ready for developer implementation |
| qa | 4169E1 | Needs QA verification |
| in-progress | FFD700 | Currently being worked on |
| judge-fail | FF4500 | Failed a judge gate, needs rework |
| wontfix | ffffff | This will not be worked on |

Shape: `[{ "name": "...", "color": "RRGGBB", "description": "..." }]`. **`wontfix`** replaces `won't fix`: it is GitHub's default label (new repos already have it), and it avoids apostrophe quoting in the shell.

### 3.3 Settings snippet for project X (README and this repo)

```json
{
  "extraKnownMarketplaces": {
    "agentic-dev-team": {
      "source": { "source": "github", "repo": "UriZ/agentic-dev-team-" },
      "autoUpdate": true
    }
  },
  "enabledPlugins": { "agentic-dev-team@agentic-dev-team": true },
  "agent": "agentic-dev-team:tl"
}
```
This repo's `.claude/settings.json` = this snippet merged with its existing `permissions` block. Its `"agent": "tl"` becomes `"agentic-dev-team:tl"`.

### 3.4 Templates (exact rules, pinned)

All sources are pinned to commit **`0d72312`** (the last commit before #2 work touched these files) and read with `git show 0d72312:<file>`. Every template ends with exactly one trailing newline.

- `templates/BACKLOG.md` = `BACKLOG.md@0d72312` lines **1–35 followed by lines 52–64**. Lines 36–51 (the "Package the team as a Claude Code plugin" item and the blank line after it) are dropped, so the template has no backlog items. Nothing else changes.
- `templates/SESSION_LOG.md` = `SESSION_LOG.md@0d72312` lines **1–24** (the title plus the HTML-comment format guide), no entries. These lines are byte-identical in `3c22bf1`.
- `templates/criteria.md` = `criteria.md@0d72312` lines **1–118**, with two edits on top:
  1. after line 10 (`MAX_RETRIES: …`), insert `SCORE_THRESHOLD: 7          # minimum judge score (1-10) to pass` (this is the line added in `e8d4528`; it matches root `criteria.md` line 11 at `3c22bf1`);
  2. replace line 17 (`{{PROJECT_QUALITY_BAR}}`) with `TODO: the overall quality standard for this project.` and keep the example comment on lines 19–24.
- `templates/architecture.md` = `architecture.md@0d72312` lines **1–64** (unchanged through `3c22bf1`), with these edits:
  - line 5 → `TODO: 2-3 sentences on what the system does.`
  - lines 16 and 20 → `### Module 1: TODO name` / `### Module 2: TODO name`; lines 18 and 22 → `TODO: what it does, what it owns, what it depends on.`
  - line 33 (inside the code fence) → `TODO: boundary diagram`
  - line 42 → `### TODO: technology`; line 44 → `TODO: why it was chosen and which tradeoffs were accepted.`
  - after line 44, insert a blank line, then `### Constraints`, a blank line, and `TODO: hard constraints (hosting, budget, compliance, allowed dependencies).`
  - lines 62–64 → `- TODO: principle 1`, `- TODO: principle 2`, `- TODO: principle 3`
  - append after line 64 (exact text):

```markdown

### UI / visual

TODO: visual design principles for UI work. Leave as TODO if the project has no UI.

## Runtime / environments

Read by QA. A value that is empty or starts with `TODO` is unset.

App URL: TODO: URL QA uses for screenshots and API checks, e.g. http://localhost:3000
QA pages: TODO: comma-separated paths QA screenshots by default, e.g. /,/about
```

- `templates/team-overrides.md` (new, no live source):
```markdown
# Team overrides

Project-specific lessons from retrospectives. The TL appends here; every agent reads `## All agents` plus its own role section. Entries override the plugin's agent definitions for this project only and can never relax judge gates, mandatory tests, or the no-push/no-deploy-without-approval rule.

Format: `- [YYYY-MM-DD] (#ISSUE) lesson`

The approver defaults to the owner in `git remote get-url origin`. To use someone else, add a line that is exactly `Approver: <github-username>` (no `@`) under `## All agents`.

## All agents

## tl

## architect

## developer

## senior-developer

## qa

## visual-qa

## security

## judge

## ui-designer

## devops
```
(The sentence about the approver mentions the format mid-line, so it never matches the approver regex in §2.3.)

### 3.5 This repo's own project files (dogfood)

- Run `node scripts/team-init.mjs` at the repo root. It must print `create team-overrides.md` and `skip` for the other four, which doubles as a manual idempotency check. No `Approver:` line is added: the approver is `UriZ`, the remote owner.
- Root `criteria.md`: replace `{{PROJECT_QUALITY_BAR}}` with three bullets: "`npm test` and `claude plugin validate --strict .` pass"; "Files under agents/, skills/, shared/, scripts/, templates/ contain nothing project-specific"; "No npm dependencies".
- Root `architecture.md`: replace the template with a short (≤ 50 lines) real description of this plugin, using the same headings as `templates/architecture.md`. Overview; Modules = the layout from §2.1; Boundaries = the data flow (X settings → marketplace → plugin cache → TL main agent → specialists reading X's `architecture.md`/`criteria.md`/`team-overrides.md`); `## Tech Stack`: "Claude Code plugin: Markdown agents/skills, JSON manifests. Scripts and tests use Node ≥ 22 built-ins only." with `### Constraints`: "No npm dependencies. `docs/` is a static GitHub Pages site; specs live in `specs/`."; `## Design Principles`: the rules in §2.2 and the release flow in §4.4, with `### UI / visual`: "Match the existing visual language of `docs/index.html`."; `## Runtime / environments`: `App URL: TODO: none — no running app.` and `QA pages: TODO: none — no running app.`
- `.claude/CLAUDE.md` (≤ 40 lines): this repo is the `agentic-dev-team` plugin. It covers the layout; the rule that shipped dirs stay project-agnostic (no double-brace placeholders, no project names); that cross-references use `agentic-dev-team:` names; that the preamble is edited only in `shared/agent-preamble.md` and copied into every agent; running `npm test` + `claude plugin validate --strict .` before a PR; bumping `version` per release; testing the working copy with `claude --plugin-dir .`; and that the root BACKLOG/SESSION_LOG/criteria/architecture/team-overrides are this repo's own project files while `templates/` is what X gets. Don't repeat the pipeline rules (they are in tl.md).

## 4. Implementation notes

1. **Use `git mv`** for every move (history is preserved; the repo's deny rule blocks `rm -rf`).
2. **No `"type": "module"` in package.json.** `qa-screenshot.js` is CommonJS (`require`), and the type field would break it. New JS files use `.mjs`.
3. `package.json`:
   ```json
   { "name": "agentic-dev-team", "private": true, "engines": { "node": ">=22" }, "scripts": { "test": "node --test \"tests/*.test.mjs\"" } }
   ```
   The glob is quoted so that Node expands it (Node ≥ 21) and `tests/lib.mjs` isn't run as a test. With no lockfile and no deps, Claude Code skips its dependency install for the cached plugin.
4. `${CLAUDE_PLUGIN_ROOT}` / `${CLAUDE_SKILL_DIR}` work only inside Markdown bodies (and skill `allowed-tools`). They are **not** env vars in Bash. Never write `$CLAUDE_PLUGIN_ROOT` without braces, and never expect it inside scripts. That's why `team-init.mjs` resolves its own path.
5. `docs/` stays as it is: neither the worktree nor this checkout edits it during #2 (§8.2). It ships inside the plugin cache, but nothing loads it, and GitHub Pages keeps serving `/docs`. Specs live in top-level `specs/`, outside the Pages root.
6. The plugin cache is read-only by intent: updates replace it. Nothing may be written there at runtime (team-init writes only to the target dir).
7. Updates never touch X's files. New templates added in a later version reach X only when `/agentic-dev-team:team-init` is re-run, and it creates only the missing files.
8. Add `Skill` to tools only where listed (tl, qa, visual-qa already have it; architect and senior-developer get it). `mcp__github__*` goes to all ten agents.
9. For #2 itself, all of this work happens in the worktree, under the file-ownership rules in §8.

### 4.4 Release and update flow

- Maintainer: merge to `main` → bump `version` in `.claude-plugin/plugin.json` (semver: patch for wording, minor for new agents/skills/project-file sections, major for renamed agents or renamed project-file sections/lines such as `App URL:`) → `claude plugin tag .` (creates `agentic-dev-team--v<version>` and validates that plugin.json and the marketplace entry agree) → push the tag (with user approval).
- Users of X: with `autoUpdate: true`, Claude Code checks for updates after the session's first message, with a random delay of up to ~10 minutes. When an update lands it shows "Plugin updated … Run /reload-plugins". Manual path: `claude plugin marketplace update agentic-dev-team && claude plugin update agentic-dev-team@agentic-dev-team`. Commits that don't bump `version` never reach users.

### 4.5 README (rewrite, remove all copy-based instructions)

Sections in order:
1. **What it is.** One paragraph, plus the layout tree from §2.1 (short).
2. **Install into a project.**
   - The §3.3 snippet in `.claude/settings.json`.
   - Trust the folder, then run `claude plugin install agentic-dev-team@agentic-dev-team --scope project` once per clone. One-step alternative inside a session: `/plugin install agentic-dev-team --marketplace UriZ/agentic-dev-team-`.
   - Then `/reload-plugins`, and `/agentic-dev-team:team-init`.
   - **Cloud sessions**: add the marketplace `UriZ/agentic-dev-team-` and enable the plugin at claude.ai/customize/plugins, because cloud sessions ignore a repo's `extraKnownMarketplaces`. The `agent` setting still applies.
   - **Note**: if the plugin isn't installed or enabled, `"agent": "agentic-dev-team:tl"` silently falls back to the default Claude Code agent (no error). If the session doesn't behave as the team lead, check `/plugin` and `/agents`.
3. **Per-project files.** A table with columns file / purpose / written by:
   - `BACKLOG.md`: written by the user and the TL
   - `SESSION_LOG.md`: written by all agents
   - `criteria.md`: quality bar and judge knobs; written by the user, plus retro edits
   - `architecture.md`: tech stack, constraints, design principles, `Runtime / environments` (App URL, QA pages); written by the architect (the user may fill runtime values)
   - `team-overrides.md`: retro lessons per role and the optional `Approver:` line; written by TL retros (the `Approver:` line by the user)
   Plus: the approver defaults to the GitHub owner of `origin`. Permissions belong in X's own `.claude/settings.json`; plugins can't grant them.
4. **Using the team.** Talk to the TL. Optional roles are spawned only when needed. Judge knobs live in `criteria.md`.
5. **Updating.** §4.4, user side.
6. **Changing the team.** Agent definitions are never edited per project. Project lessons go in `team-overrides.md`. Team-wide changes are proposed as issues on this repo.
7. **Migrating from the copy-based template.** Delete the copied `.claude/agents/` and `.claude/skills/` (otherwise you get duplicate un-namespaced agents). Remove the team sections from your CLAUDE.md. Run init. Move the filled placeholder values: tech stack/constraints → `## Tech Stack`, design principles → `### UI / visual`, app URL and pages → `## Runtime / environments` (all in `architecture.md`); the GitHub username → an `Approver:` line in `team-overrides.md`, only if it differs from the repo owner.
8. **Developing this repo.** `npm test`, `claude plugin validate --strict .`, `claude --plugin-dir .`; release = §4.4, maintainer side.
9. **Pipeline.** Keep the existing section (svg + paragraph) and the Key Concepts bullets.

Remove the old "What's Inside", "How to Use" steps 1–6, and the `.claude/`-based Customization bullets. Replace the "Agent models" bullet with: "Agent models are set in the plugin's agent frontmatter; propose changes via an issue."

## 5. Files to create/modify

All paths are relative to the worktree root `/home/user/agentic-dev-team-/.worktrees/plugin-2` (§8).

| Path | Action |
|---|---|
| `.claude-plugin/plugin.json` | create (§3.1) |
| `.claude-plugin/marketplace.json` | create (§3.1) |
| `agents/{tl,architect,developer,senior-developer,qa,visual-qa,security,judge,ui-designer,devops}.md` | `git mv` from `.claude/agents/`, then edit (§2.5, §2.6) |
| `skills/{architecture-review,code-review,design-doc,qa-screenshot}/…` | `git mv` from `.claude/skills/`, then edit (§2.7) |
| `skills/team-init/SKILL.md` | create (§3.2) |
| `shared/agent-preamble.md` | create (§2.4) |
| `scripts/team-init.mjs`, `scripts/labels.json` | create (§3.2) |
| `templates/{BACKLOG,SESSION_LOG,criteria,architecture,team-overrides}.md` | create (§3.4) |
| `tests/lib.mjs`, `tests/manifest.test.mjs`, `tests/placeholders.test.mjs`, `tests/references.test.mjs`, `tests/team-init.test.mjs` | create (§6) |
| `package.json` | create (§4.3) |
| `CLAUDE.md` → `.claude/CLAUDE.md` | `git mv` + rewrite (§3.5) |
| `.claude/settings.json` | modify (§3.3) |
| `README.md` | rewrite (§4.5) |
| `criteria.md`, `architecture.md` | modify (§3.5) |
| `team-overrides.md` | create via `node scripts/team-init.mjs` (§3.5) |
| `specs/`, `SESSION_LOG.md`, `BACKLOG.md` | **not touched in the worktree** (§8.2; edited only in this checkout) |
| `docs/` | **not touched by either side** (§4 note 5, §8.2) |

## 6. Tests and acceptance criteria

`npm test` runs everything. `tests/lib.mjs` exports:
- `ROOT`: the repo root.
- `read(rel)`.
- `listFiles(relDir)`: recursive, files only.
- `frontmatter(text)`: the text between the first two `---` lines, parsed as `key: value` lines; values trimmed, list values ignored.
- `agentNames()`: frontmatter names of `agents/*.md`.
- `skillNames()`: directory names under `skills/` that contain `SKILL.md`.
- `shippedMarkdown()`: `agents/*.md`, `skills/*/SKILL.md`, `shared/*.md`.

| # | File | Test | Verifies AC |
|---|---|---|---|
| 1 | manifest | `plugin.json` parses; `name === 'agentic-dev-team'`; `version` matches `/^\d+\.\d+\.\d+$/`; `repository === 'https://github.com/UriZ/agentic-dev-team-'`; no `agents`, `skills`, or `commands` key | 1 |
| 2 | manifest | `marketplace.json` parses; `name === 'agentic-dev-team'`; `owner.name` non-empty; exactly one plugin entry, with `name` equal to plugin.json `name`, `source === './'`, and no `version` | 1 |
| 3 | manifest | Neither a root `CLAUDE.md` nor a root `settings.json` exists | 1, 3 |
| 4 | manifest | `claude plugin validate --strict .` exits 0. If `spawnSync('claude', ['--version'])` errors (CLI absent), call `t.skip('claude CLI not installed')` | 1 |
| 5 | placeholders | No file under `agents/`, `skills/`, `shared/`, `scripts/`, `templates/` matches `/\{\{[^}]*\}\}/`. On failure, report file:line | 2 |
| 6 | placeholders | No `.md` file under those dirs contains `WORKING_DIRECTORY`, `GITHUB_REPO`, `GITHUB_USERNAME`, `TECH_STACK_CONSTRAINTS`, `DESIGN_PRINCIPLES`, `APP_URL`, or `PROJECT_QUALITY_BAR` (Markdown only: `qa-screenshot.js` legitimately has an `APP_URL` constant) | 2 |
| 7 | references | Each `agents/*.md` has a frontmatter `name` equal to its filename stem, a non-empty `description`, and none of `permissionMode`, `hooks`, `mcpServers`, `initialPrompt` | 6 |
| 8 | references | Every match of `/agentic-dev-team:([a-z][a-z0-9-]*)/g` in `shippedMarkdown()` plus `README.md` names an agent from `agentNames()` or a skill from `skillNames()` | 6 |
| 9 | references | In `shippedMarkdown()`: no `subagent_type="<x>"` whose `x` lacks `:`; no `@agent-<x>` whose `x` lacks `:`; for each skill name `s`, no bare `/skill` invocation. The regex for that is `new RegExp(` + a template literal + `)`, where the literal is: a **negative lookbehind** for the class `[\\w:./-]`, followed by `/${s}\\b`. The lookbehind opener is the three characters `(`, `?`, then less-than and exclamation mark written adjacent, as usual in JS; it is spelled out here only because GitHub strips that character pair from comments. The class inside it is exactly `[\\w:./-]` | 6 |
| 10 | references | Every `agents/*.md` contains the trimmed content of `shared/agent-preamble.md` verbatim | 2, 5 |
| 11 | references | `agents/tl.md` contains `agentic-dev-team:<name>` for every other agent, contains `team-overrides.md`, and contains the plugin.json repository as `owner/repo` (`UriZ/agentic-dev-team-`) | 3, 5, 6 |
| 12 | references | `scripts/labels.json` is an array with unique `name`s; every `color` matches `/^[0-9a-fA-F]{6}$/`; it includes `wontfix`; every label name appears in `agents/tl.md`; the string `won't fix` appears in no shipped markdown and not in `README.md` | 4 |
| 13 | references | `templates/team-overrides.md` has an `## <name>` heading for every agent in `agentNames()` plus `## All agents`; contains the text `Approver: <github-username>`; and has **no** line that, trimmed, matches `/^Approver:\s*([A-Za-z0-9-]+)$/` (so the remote-owner default applies). `shared/agent-preamble.md` contains `Approver: <github-username>` | 2, 5 |
| 14 | team-init | `templates/` contains exactly `BACKLOG.md, SESSION_LOG.md, architecture.md, criteria.md, team-overrides.md` | 4 |
| 15 | team-init | `scaffold(emptyTmp)` → `created` = all 5, `skipped` = []; each target's content equals its template | 4 |
| 16 | team-init | A second `scaffold` on the same dir → `created` = [], `skipped` = all 5; content unchanged | 4, 8 |
| 17 | team-init | Pre-create `BACKLOG.md` containing `custom`, then run `scaffold` → `BACKLOG.md` is skipped and still `custom`; the other 4 are created | 4 |
| 18 | team-init | CLI via `spawnSync(process.execPath, [script, tmp])`: exit 0; stdout has 5 `create` lines and a summary line. With a non-existent dir: exit 1, and stderr contains `Target is not a directory` | 4 |
| 19 | team-init | `skills/team-init/SKILL.md` frontmatter has `name: team-init` and `disable-model-invocation: true`; its body references `scripts/team-init.mjs` and `scripts/labels.json` | 4 |
| 20 | placeholders | `templates/architecture.md` has the headings `## Tech Stack`, `### Constraints`, `## Design Principles`, `### UI / visual`, `## Runtime / environments`, and one line each starting with `App URL:` and `QA pages:`. The string `team-config` appears in no file under `agents/`, `skills/`, `shared/`, `scripts/`, `templates/`, and not in `README.md` or `.claude/CLAUDE.md` | 2, 5 |

Temp dirs: `fs.mkdtempSync(path.join(os.tmpdir(), 'adt-'))`, cleaned up with `fs.rmSync(dir, { recursive: true, force: true })` in `after`.

Manual acceptance checks (the developer reports the results in the TLDR; run them in the worktree):
- `claude plugin validate .` → "Validation passed". `claude plugin validate --strict .` → exit 0. The `Provides:` list shows 10 agents and 5 skills, all prefixed `agentic-dev-team:`.
- `node scripts/team-init.mjs` at the repo root → 1 create, 4 skip (§3.5).
- `grep -rn "{{" agents skills shared scripts templates` → no output.
- Pinned templates (each must print nothing):
  - `diff <(git show 0d72312:SESSION_LOG.md | sed -n '1,24p') templates/SESSION_LOG.md`
  - `diff <(git show 0d72312:BACKLOG.md | sed -n '1,35p;52,64p') templates/BACKLOG.md`
  - `diff <({ git show 0d72312:criteria.md; echo; } | sed '10a SCORE_THRESHOLD: 7          # minimum judge score (1-10) to pass' | sed 's/^{{PROJECT_QUALITY_BAR}}$/TODO: the overall quality standard for this project./') templates/criteria.md`. `criteria.md@0d72312` has no newline after its last line (line 118), so the `echo` adds the one the template must end with. Dry-run in a scratch clone at `ce5ec88`: a template built by the §3.4 rules gives no output and exit 0. A template missing the final newline gives `\ No newline at end of file` and exit 1, and so does the v2 command without the `echo`.
  - `git show 0d72312:architecture.md | diff - templates/architecture.md` → only the edits listed in §3.4 (reviewed by eye)
- README contains the §3.3 snippet, the install command, the cloud note and the fallback note, and has no `cp ` or `.claude/agents` instructions.

AC → design map:
- 1 → §3.1 and tests 1–4
- 2 → §2.3–2.5 and tests 5, 6, 10, 13, 20. "Project-specific values read from a per-project config file" is satisfied by **three per-project files in X's root**, each holding the values that belong to it:
  - `architecture.md` → tech stack and constraints (was `{{TECH_STACK_CONSTRAINTS}}`), design principles (`{{DESIGN_PRINCIPLES}}`), App URL (`{{APP_URL}}`), QA pages (was hard-coded `DEFAULT_PAGES`)
  - `team-overrides.md` → the approver override (`{{GITHUB_USERNAME}}`; the default comes from `git remote get-url origin`, like the repo) and per-role lessons
  - `criteria.md` → the quality bar (`{{PROJECT_QUALITY_BAR}}`) and the judge configuration
  The working dir = cwd and repo = `git remote get-url origin` (preamble, §2.4).
- 3 → §2.2, §2.6 and tests 3, 11
- 4 → §3.2, §3.4 and tests 12, 14–19 (the backlog, session log, criteria, architecture and project config are scaffolded; "project config" = `architecture.md` + `criteria.md` + `team-overrides.md`, per AC 2)
- 5 → §2.4 (overrides read), §2.6 item 10 (retro), §3.4 and tests 10, 11, 13
- 6 → §2.5, §2.7 and tests 7–9, 11
- 7 → §4.5 and the manual checks
- 8 → §6 and `npm test`

## 7. Wiring audit

| Defined | Used by |
|---|---|
| `.claude-plugin/plugin.json` `name` | namespace of every component; marketplace entry name; tests 1, 2 |
| plugin.json `version` | update detection (§4.4); `claude plugin tag`; test 1 |
| plugin.json `repository` | tl.md retro target `UriZ/agentic-dev-team-`; test 11 |
| `.claude-plugin/marketplace.json` | X settings `extraKnownMarketplaces` (§3.3); this repo's `.claude/settings.json`; README; test 2 |
| `shared/agent-preamble.md` | embedded in all 10 `agents/*.md`; tests 10, 13 |
| Approver rule (`Approver:` line in `team-overrides.md`, else remote owner) | preamble; tl.md pipeline step "present to the approver" and issue lifecycle; team-init step 4; `templates/team-overrides.md` header; README; test 13 |
| `architecture.md` `## Tech Stack` / `### Constraints` | preamble; architect.md Key Constraints; test 20 |
| `architecture.md` `### UI / visual` | ui-designer.md; test 20 |
| `architecture.md` `## Runtime / environments` (`App URL:`, `QA pages:`) | qa.md, visual-qa.md, `skills/qa-screenshot/SKILL.md` (`--url`, `--pages`), qa-screenshot.js header comment; test 20 |
| `criteria.md` quality bar + judge config | preamble; tl.md Judge Gates; judge (unchanged) |
| `team-overrides.md` | preamble (read by all agents); tl.md retro (writes); template; tests 13, 20 |
| `scripts/team-init.mjs` `scaffold()` | CLI entry in the same file; tests 15–17 |
| `team-init.mjs` CLI | `skills/team-init/SKILL.md` step 1; §3.5 dogfood run; test 18 |
| `TEMPLATES_DIR` / `templates/*` | `scaffold()` default; test 14 |
| `scripts/labels.json` | team-init skill step 3; tl.md label list; test 12 |
| `skills/team-init/SKILL.md` | user `/agentic-dev-team:team-init`; README; tl.md Team table; test 19 |
| `skills/code-review` | tl.md pipeline (code review step); senior-developer.md |
| `skills/architecture-review` | design-doc Phase 3 (via architect, which gets `Skill`) |
| `skills/design-doc` | user-invocable; tl.md Team table |
| `skills/qa-screenshot` | qa.md, visual-qa.md |
| `agents/*` namespaced names | tl.md Team table and pipeline `subagent_type`; design-doc; `agent` setting (`agentic-dev-team:tl`); tests 8, 9, 11 |
| `tests/lib.mjs` helpers | all `tests/*.test.mjs` |
| `package.json` `test` script | `npm test`; `.claude/CLAUDE.md`; README |

## 8. Migration of the in-flight pipeline

Problem: #2 moves `.claude/agents/*` and `.claude/skills/*` and rewrites `CLAUDE.md`. If that happened in this checkout (`/home/user/agentic-dev-team-`), the running TL session would lose the project agents (`architect`, `developer`, `judge`, …) that its remaining gates need. The `agentic-dev-team:*` agents only exist with `--plugin-dir` or an installed marketplace. Owner decisions: option A (implement in a separate worktree and merge only after the final gate); 1b (the worktree lives inside the repo and is git-ignored through `.git/info/exclude`, with no owner action); 2a (push `claude/confident-faraday-ykdif5` now and after every stage, and keep `plugin-2` local until the merge).

Names used below: `MAIN` = `/home/user/agentic-dev-team-`, `WT` = `/home/user/agentic-dev-team-/.worktrees/plugin-2`. Commands spell out the full paths.

### 8.0 Verified behaviour of an in-repo worktree (CLI 2.1.332, git 2.43)

Mock repo: the root had `.claude/agents/rootagent.md`, `.claude/skills/rootskill/`, and a `CLAUDE.md` containing a sentinel. A real `git worktree add .worktrees/x` on another branch had `.claude/agents/nestedagent.md`, `.claude/skills/nestedskill/`, `CLAUDE.md` and `.claude/CLAUDE.md`, each with its own sentinel, plus `notes.txt`. Each case ran `claude -p` from the mock root with `--debug-file`, then a second time after the post-move layout was committed in the worktree (`agents/`, `skills/`, `.claude-plugin/plugin.json`, `.claude/CLAUDE.md`, and a `.claude/settings.json` with `"agent": "mockplug:nestedagent"`). The mock had to live outside the session scratchpad, because Claude Code refuses to load any `CLAUDE.md` under a scratchpad path (debug log: "not loading … is in a session's scratchpad").

| Check | Result |
|---|---|
| `git status --porcelain` in the main checkout, with `.worktrees/` in `.git/info/exclude` | empty (without the exclude line it shows `?? .worktrees/`). `git check-ignore -v` names `.git/info/exclude:N:.worktrees/`. The worktree's own `git status` is unaffected |
| Agents at startup (`system/init` `agents` list) | `rootagent` only |
| Agents after Reading `.worktrees/x/notes.txt` and `.worktrees/x/agents/nestedagent.md` | `rootagent` only. Project agents are found only by walking **up** from the cwd, so a nested `.claude/agents/` (before the move) or `agents/` (after the move) never loads |
| Skills at startup | `rootskill` only |
| Skills after Reading a worktree file, **with** the exclude line | `rootskill` only. Debug log: `[skills] Skipped gitignored skills dir: …/.worktrees/x/.claude/skills` |
| Skills after Reading a worktree file, **without** the exclude line (control) | `nestedskill` **and** `.worktrees/x:rootskill` load. **The exclude line is what prevents nested skill loading, so it is load-bearing** |
| Nested `.claude/settings.json` `agent` key | ignored; the session is not running as `nestedagent` |
| `CLAUDE.md` and `.claude/CLAUDE.md` inside the worktree | not loaded at startup. **Loaded on demand**, as a system reminder, the first time the session reads a file under the worktree, and **the exclude line does not prevent it** |
| Grep/Glob (ripgrep 'rg') | a search rooted at the main checkout skips `.worktrees/` (it is ignored). A search given the worktree path explicitly (`rg … /…/.worktrees/x`) finds the files normally |

Why the on-demand `CLAUDE.md` is harmless here: before the move, the worktree's root `CLAUDE.md` is this checkout's `CLAUDE.md` at `BASE` (same rules). After the move, `.claude/CLAUDE.md` holds the plugin dev notes (§3.5). It describes the layout, `npm test`, `validate`, and the rule that shipped dirs stay project-agnostic, and it deliberately repeats no pipeline rules, so it cannot contradict this checkout's `CLAUDE.md`. It is in fact the right context for an agent editing the plugin. It loads only into the context (TL or subagent) that reads worktree files. If it ever becomes a problem, the mitigation is a `claudeMdExcludes` entry for `/home/user/agentic-dev-team-/.worktrees/**` in **user** settings (`~/.claude/settings.json`), which keeps it off the files the worktree owns. It is not applied now.

### 8.1 Setup (TL, after the v2.1 spec passes its judge gate and the gate + retro are committed and pushed)

Preconditions (TL): `git -C /home/user/agentic-dev-team- status --porcelain` prints nothing, and `git -C /home/user/agentic-dev-team- branch --show-current` prints `claude/confident-faraday-ykdif5`.

```bash
# TL — 1. ignore the worktree dir (local, untracked; no .gitignore edit)
grep -qxF '.worktrees/' /home/user/agentic-dev-team-/.git/info/exclude || printf '.worktrees/\n' >> /home/user/agentic-dev-team-/.git/info/exclude
# TL — 2. create the worktree
git -C /home/user/agentic-dev-team- worktree add /home/user/agentic-dev-team-/.worktrees/plugin-2 -b plugin-2 claude/confident-faraday-ykdif5
git -C /home/user/agentic-dev-team- rev-parse plugin-2          # record as BASE in SESSION_LOG.md
# TL — 3. verify; each must hold
git -C /home/user/agentic-dev-team- status --porcelain          # must print nothing
git -C /home/user/agentic-dev-team- check-ignore -q .worktrees/plugin-2/README.md && echo ignored   # must print "ignored"
```

- Step 1 writes under `.git/`, which is a Claude Code protected path. In `default` mode the write raises one permission prompt. That prompt is the permission system asking the owner, not an extra procedure step. In `auto` mode the classifier decides. If the prompt is denied, the TL stops and reports it. The TL must not skip the exclude, because without it nested skills load (§8.0). An equivalent that avoids `.git/` and was also verified in the mock (status clean, nested skills skipped): `printf '*\n' > /home/user/agentic-dev-team-/.worktrees/.gitignore` (an untracked file that ignores itself). Use it only if the owner says so.
- No `/add-dir` or other access step: `WT` is inside the session's working directory.
- Every agent prompt for #2 from here on states: "work only in `/home/user/agentic-dev-team-/.worktrees/plugin-2`; use absolute paths; run git as `git -C /home/user/agentic-dev-team-/.worktrees/plugin-2 …`; run tests as `cd /home/user/agentic-dev-team-/.worktrees/plugin-2 && npm test`; pass the worktree path explicitly to Grep/Glob (searches rooted at the main checkout skip `.worktrees/`); log to `/home/user/agentic-dev-team-/SESSION_LOG.md`". The canonical spec is `/home/user/agentic-dev-team-/specs/2-plugin.md`. The worktree's copy may lag behind later amendments.
- While the worktree exists, nobody runs `git clean -x`/`-X` or `git stash -a` in `MAIN`. Those commands act on ignored files.

### 8.2 File ownership (prevents merge conflicts)

The two branches edit **disjoint** file sets, so the merge can't conflict.

| Edited only in this checkout (`claude/confident-faraday-ykdif5`) | Edited only in the worktree (`plugin-2`) | Edited by neither |
|---|---|---|
| `SESSION_LOG.md`, `BACKLOG.md`, `specs/**` | everything else: `.claude/**` (agents, skills, `settings.json`, `CLAUDE.md` after the move), root `CLAUDE.md`, `criteria.md`, `architecture.md`, `README.md`, and all new files from §5 | `docs/**` |

`.git/info/exclude` is local git state, not a tracked file, so it belongs to neither branch.

Consequences:
- The developer, senior-developer, QA, security and judge never modify `SESSION_LOG.md`, `BACKLOG.md` or `specs/**` inside the worktree. Their log entries go to `/home/user/agentic-dev-team-/SESSION_LOG.md`.
- **Retro edits during #2**: after each gate PASS, the TL applies retro edits to agent definitions, skills, CLAUDE.md content, or `criteria.md` **in the worktree**, at the new paths (e.g. `agents/developer.md`, `.claude/CLAUDE.md`, `agents/tl.md`, `criteria.md`). Each lands as its own commit on `plugin-2` (`Retro: <summary> (#2)`), after which the TL re-runs `npm test` in the worktree. They are logged in this checkout's `SESSION_LOG.md`. The TL does **not** edit `/home/user/agentic-dev-team-/.claude/agents/*`, `.claude/skills/*`, `CLAUDE.md` or `criteria.md` in this checkout while the worktree exists. Trade-off: the running session's agents don't pick up those retro edits for the rest of #2. That is accepted, because they ship with the merge.
- Commits in this checkout (log/backlog/spec) continue as usual.

### 8.3 Stages on the worktree and pushes

Who does what:
- **Developer** (then the developer that fixes code-review findings): implements §1–§7 in `WT` and commits on `plugin-2` with `git -C /home/user/agentic-dev-team-/.worktrees/plugin-2 commit …`. Never pushes.
- **Senior-developer** (code review), **judge**, **QA**, **security**, **final judge**: review `WT` against `BASE` (`git -C /home/user/agentic-dev-team-/.worktrees/plugin-2 diff BASE..plugin-2`).
- **TL**: spawns these as the existing project agents of this checkout (`subagent_type` `architect`, `developer`, `senior-developer`, `qa`, `security`, `judge`, un-namespaced). They stay loaded because this checkout's `.claude/agents/` is untouched, and §8.0 shows the worktree adds no agents or skills.
- QA additionally runs `claude plugin validate --strict /home/user/agentic-dev-team-/.worktrees/plugin-2`. When the session supports it, QA can also load the plugin with `claude --plugin-dir /home/user/agentic-dev-team-/.worktrees/plugin-2` from `MAIN`, and then expects **both** the un-namespaced project agents of `MAIN` and the `agentic-dev-team:*` plugin agents (that duplication is expected until the merge).
- **TL, after each stage's gate + retro is logged and committed in `MAIN`**: `git -C /home/user/agentic-dev-team- push origin claude/confident-faraday-ykdif5` (owner decision 2a is the standing approval for this branch only). This push carries only the log/backlog/spec commits. `plugin-2` is never pushed, and `.worktrees/` is ignored, so nothing from the worktree is included.
- **Not done: merging `plugin-2` early** (e.g. at the end of the developer stage, to make it durable). The merge removes `.claude/agents/` from `MAIN`, and with it the agents that code review, QA, security and the final judge need. `plugin-2` stays local-only until §8.4 (§8.6).

### 8.4 Merge (TL, after the final judge gate PASSes and its retro is applied and committed on `plugin-2`)

```bash
# 1. both trees clean
git -C /home/user/agentic-dev-team- status --porcelain                         # must be empty
git -C /home/user/agentic-dev-team-/.worktrees/plugin-2 status --porcelain     # must be empty
# 2. ownership check — each must print nothing (the grep exits 1 when it prints nothing; that is the pass case)
git -C /home/user/agentic-dev-team- diff --name-only BASE plugin-2 -- SESSION_LOG.md BACKLOG.md specs docs
git -C /home/user/agentic-dev-team- diff --name-only BASE claude/confident-faraday-ykdif5 | grep -v -E '^(SESSION_LOG\.md|BACKLOG\.md|specs/)'
# 3. conflict pre-check — must exit 0
git -C /home/user/agentic-dev-team- merge-tree --write-tree claude/confident-faraday-ykdif5 plugin-2
# 4. merge (in this checkout, on claude/confident-faraday-ykdif5)
git -C /home/user/agentic-dev-team- merge --no-ff plugin-2 -m "Merge plugin-2: package the team as a Claude Code plugin (#2)"
# 5. verify on the merged branch
cd /home/user/agentic-dev-team- && npm test && claude plugin validate --strict .
# 6. clean up
git -C /home/user/agentic-dev-team- worktree remove /home/user/agentic-dev-team-/.worktrees/plugin-2
git -C /home/user/agentic-dev-team- branch -d plugin-2
git -C /home/user/agentic-dev-team- status --porcelain                         # must be empty
# 7. push the merged branch (owner decision 2a)
git -C /home/user/agentic-dev-team- push origin claude/confident-faraday-ykdif5
```

- All steps: TL. Steps 1–6 were dry-run in a scratch clone at `ce5ec88` with git 2.43: exclude append, in-repo `worktree add`, `git mv` + a `Retro:` commit in the worktree, a log commit in the main checkout, both ownership checks empty, `merge-tree` exit 0, `merge --no-ff`, `.claude/agents/` gone from the main checkout after the merge, `worktree remove`, `branch -d`, final status empty. The `.worktrees/` directory is left empty, and git doesn't show it.
- `--no-ff` (not rebase + fast-forward), because it keeps the reviewed `plugin-2` commit SHAs intact and records the integration point in a single commit. The merge commit message ends with the session's attribution lines.
- If step 2 or 3 fails, stop and fix it on the branch that broke ownership (move the stray change to its owning side), then repeat from step 1. Never resolve a conflict by picking a side wholesale.
- After step 4, this checkout's `.claude/agents/` is gone, so the running session can no longer spawn project agents. Everything that needs agents (all gates and retros) must already be done. Remaining TL actions are log-only (`SESSION_LOG.md`, `BACKLOG.md` status → done (#2)), followed by a push under the same standing decision.
- Pushing to `main` or tagging a release (§4.4) still needs explicit owner approval. Decision 2a covers only `claude/confident-faraday-ykdif5`.

### 8.5 Owner smoke check (owner, once, after the merge)

From `/home/user/agentic-dev-team-`, in a fresh terminal:

```bash
cd /home/user/agentic-dev-team-
npm test                                   # expect: all tests pass (test 4 may skip only if the CLI is absent)
claude plugin validate --strict .          # expect: exit 0; Provides: 10 agents + 5 skills, all agentic-dev-team:*
claude --plugin-dir .                      # start an interactive session
```

Inside the session:
1. `/agents` → lists exactly 10 plugin agents named `agentic-dev-team:<name>` (architect, developer, devops, judge, qa, security, senior-developer, tl, ui-designer, visual-qa), and **no** un-namespaced project agents.
2. Type `/agentic-dev-team:` → the completion menu lists `team-init`, `code-review`, `design-doc`, `architecture-review`, `qa-screenshot`.
3. Ask: `Which agent are you running as, and what subagent_type would you use to spawn the architect?` → the answer identifies the session as the team lead (TL) and names `agentic-dev-team:architect`. A generic Claude Code answer means the `agent` setting silently fell back to the default: check `/plugin` for load errors.

Expected noise: until the branch is merged to `main`, the GitHub-sourced `agentic-dev-team` marketplace from `.claude/settings.json` can't be fetched (there is no manifest on `main`), so Claude Code may report a marketplace/plugin load error for it. `--plugin-dir .` still supplies the plugin. Any other error fails the smoke check, and the owner (or the TL, on the owner's report) opens a `bug` issue referencing #2.

### 8.6 Accepted risks of the migration

- **`plugin-2` is local-only until the final merge (owner decision 2a).** Losing the container (or deleting `.worktrees/`) before §8.4 loses every implementation, fix and retro commit on `plugin-2`. What survives on the pushed `claude/confident-faraday-ykdif5`: this spec, `SESSION_LOG.md` (including the gate results and the retro text), and `BACKLOG.md`, so the work can be redone from them. An early merge is not a mitigation (§8.3).
- **Ownership slips** (an edit on the wrong side) cause a merge conflict. They are caught by the §8.4 step 2–3 checks before merging.
- **Retro edits made during #2 don't reach the running agents** (§8.2). They ship with the merge.
- **The exclude line is load-bearing** (§8.0): if it is removed while the worktree exists, nested skills from `WT` can load into sessions that read worktree files. The §8.1 step 3 check confirms it, and §8.4 step 1 (status empty) would also show `?? .worktrees/`.
