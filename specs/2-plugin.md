# Spec — #2 Package the team as a Claude Code plugin

## TLDR

**What**: Turn this repo into a Claude Code plugin (`agentic-dev-team`) that is also its own marketplace. Any project X enables it from `.claude/settings.json` and keeps only its own project files.

**Key decisions**:
- **Plugin root = repo root.** `agents/`, `skills/`, `scripts/`, `templates/`, `shared/` sit at the root, next to `.claude-plugin/{plugin,marketplace}.json`, and use the default locations (no custom path fields). The marketplace entry is `"source": "./"`. The repo's own dev instructions move from `CLAUDE.md` to `.claude/CLAUDE.md`. A root `CLAUDE.md` makes `validate` warn, and it is never loaded from a plugin anyway.
- **TL becomes the main agent through the *project's* settings** (`"agent": "agentic-dev-team:tl"`), not through a plugin-root `settings.json`. CLI 2.1.332 reports a plugin's `agent` setting as deprecated. All pipeline rules move into `agents/tl.md`. Specialists get a shared "Project context" preamble, copied verbatim into each agent and enforced by a test.
- **Per-project data lives in X's root.** `team-config.md` holds per-project config (Markdown with fixed `##` sections) and `team-overrides.md` holds retro lessons per role. Both sit next to BACKLOG/SESSION_LOG/criteria/architecture. They are not in `.claude/`, because that is a protected path and retro writes would prompt every time.
- **`/agentic-dev-team:team-init` is a skill** (commands are the legacy format in the current docs). A zero-dependency Node script copies `templates/*` with `COPYFILE_EXCL` (never overwrites). Labels come from `scripts/labels.json`, created via `gh` or the GitHub MCP tools, whichever can write. The won't-fix label is `wontfix`.
- **Versioning.** `plugin.json` pins `version` (semver). Every release bumps it. X uses `autoUpdate: true` on the marketplace. Dogfooding: this repo's `.claude/settings.json` uses the same snippet as X, plus `claude --plugin-dir .` to test the working copy.

**Modules**:
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`: plugin and marketplace manifests
- `agents/*.md` (moved from `.claude/agents/`): project-agnostic agents with namespaced cross-references
- `skills/*/SKILL.md` (moved from `.claude/skills/`) plus the new `skills/team-init/SKILL.md`
- `shared/agent-preamble.md`: the single source of the "Project context" block that every agent embeds
- `scripts/team-init.mjs`, `scripts/labels.json`: scaffolding script and the label definitions
- `templates/`: the six files copied into X
- `tests/*.test.mjs`, `tests/lib.mjs`, `package.json`: the `npm test` suite (`node --test`, no dependencies)
- `.claude/CLAUDE.md`, `.claude/settings.json`, `README.md`, `criteria.md`, `architecture.md`, `team-config.md`, `team-overrides.md`: this repo's own (dogfood) files and the docs

**Risks**:
- Cloud sessions ignore a repository's `extraKnownMarketplaces`. X (and this repo) must add the marketplace in their claude.ai account for cloud use. This goes in the README.
- `"agent": "agentic-dev-team:tl"` names an agent that only exists once the plugin is installed. Before install, a session in X has no TL. Until this branch merges to `main`, the GitHub-sourced marketplace has no manifest, so use `claude --plugin-dir .` here.
- MCP tool names vary by environment. Agents get `mcp__github__*` in `tools`, which fits the server named `github` (as in Claude cloud sessions). Other server names won't match; `gh` is the fallback.

---

## 1. Context

Today users copy `.claude/agents`, `.claude/skills`, `CLAUDE.md`, etc. into each project and hand-fill `{{PLACEHOLDERS}}`. That duplicates the team definition per project, and improvements never flow back. The goal: X references the team as a plugin, the agents stay project-agnostic, and X holds only project data.

Facts verified for this design (docs at code.claude.com/docs/en/plugins/*, CLI 2.1.332):

| Fact | Source |
|---|---|
| Components are namespaced `<plugin>:<name>`. An agent `tl` becomes `agentic-dev-team:tl` and a skill dir `team-init` becomes `/agentic-dev-team:team-init` | components.md, sub-agents.md |
| Default dirs `agents/`, `skills/`, `commands/` at the plugin root. The `agents`/`commands` keys *replace* the default scan; `skills` *adds* to it | manifest-reference.md |
| Plugin agents ignore `permissionMode`, `hooks`, `mcpServers`, `initialPrompt` | components.md |
| `${CLAUDE_PLUGIN_ROOT}` is substituted in skill/agent/command Markdown bodies and in skill `allowed-tools` Bash rules. `${CLAUDE_SKILL_DIR}` and `${CLAUDE_PROJECT_DIR}` are substituted in skill bodies. None of them are set in the Bash tool's environment | manifest-reference.md, skills.md |
| A root `CLAUDE.md` → validate warning "not loaded as project context". A plugin `settings.json` with `agent` → "deprecated … tell people to set `agent` in their own settings" | `claude plugin validate` output, tested locally |
| The `agent` setting accepts scoped plugin agent names and works in any settings file | settings-reference.md, sub-agents.md |
| Commands are the older format. Prefer skills | components.md |
| `version` in plugin.json pins users until it changes. With no version, the git SHA is used | loading.md |
| Third-party marketplace auto-update is off by default; turn it on with `autoUpdate: true` on the `extraKnownMarketplaces` entry | loading.md, settings-reference.md |
| Project-enabled plugins still need a per-clone `claude plugin install … --scope project`. Cloud sessions don't add a repo's `extraKnownMarketplaces`; plugins come from the claude.ai account instead | loading.md, install.md |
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
  BACKLOG.md  SESSION_LOG.md  criteria.md  architecture.md  team-config.md  team-overrides.md
tests/lib.mjs  tests/*.test.mjs  # NEW
package.json                     # NEW
docs/                            # unchanged (GitHub Pages)
.claude/CLAUDE.md                # was ./CLAUDE.md — rewritten as dev notes for this repo
.claude/settings.json            # modified
README.md                        # rewritten
BACKLOG.md SESSION_LOG.md criteria.md architecture.md team-config.md team-overrides.md   # this repo's own project files (dogfood)
```

Remove `.claude/agents/` and `.claude/skills/` (via `git mv`, so they disappear). Remove root `CLAUDE.md` (via `git mv CLAUDE.md .claude/CLAUDE.md`, then rewrite).

**Why the root layout and not `.claude/` plus path fields**: the `agents` key needs one entry per file (directories aren't accepted), so every new agent would need a manifest edit. Keeping the files under `.claude/` would also make Claude Code load them a second time, un-namespaced, as project agents whenever someone works in this repo with the plugin enabled (duplicates). The root layout uses the defaults with zero path config, and criterion 1 names `.claude-plugin/plugin.json` at the root.

**Dogfooding**: this repo's `.claude/settings.json` gets the same snippet as X (§3.3). Local sessions load the released plugin from GitHub. To test working-copy changes, run `claude --plugin-dir .`: a `--plugin-dir` plugin replaces a same-named installed plugin, per loading.md "Name conflicts". Cloud sessions use the claude.ai-account plugin. No agent definition exists twice.

I rejected a self-referencing `.claude/skills/agentic-dev-team -> ../..` symlink (skills-dir plugin). I couldn't verify it loads, it's a symlink to an ancestor, and an installed marketplace copy outranks it anyway.

### 2.2 Where the rules live

| Content (from today's CLAUDE.md) | New home |
|---|---|
| Pipeline, backlog flow, judge system, labels, issue lifecycle, retrospective, session-log rules, deployment/push policy | `agents/tl.md` body (the main-thread system prompt via the `agent` setting) |
| Agent behaviour bullets, GitHub source of truth, how to find repo/config/overrides, no-push | `shared/agent-preamble.md`, embedded verbatim in **every** agent (tl included) |
| Per-role session-log format, TLDR format | stays in each agent (unchanged) |
| Project name/description/concept/structure | dropped. X's own README/CLAUDE.md/architecture.md describe X |
| Dev notes for this repo | `.claude/CLAUDE.md` |

Why verbatim embedding and not a preloaded skill: the agent `skills:` frontmatter doesn't document how plugin skill names resolve, and a missing skill is silently skipped (debug log only). Having agents Read a file under `${CLAUDE_PLUGIN_ROOT}` means reading outside the working dir (possible prompts, and it depends on the model complying). Embedding is deterministic, and the test in §6 keeps all copies identical to `shared/agent-preamble.md`.

### 2.3 Placeholder replacement

| Old placeholder | Replacement |
|---|---|
| `{{WORKING_DIRECTORY}}` | the session cwd (preamble) |
| `{{GITHUB_REPO}}` | `git remote get-url origin` → strip trailing `.git` → last two `/`- or `:`-separated segments = `owner/repo` (works for https, ssh, and proxy URLs such as `http://proxy@127.0.0.1:1234/git/owner/repo`) |
| `{{GITHUB_USERNAME}}` | `team-config.md` → `## Approver` |
| `{{TECH_STACK_CONSTRAINTS}}` | `team-config.md` → `## Tech stack & constraints` |
| `{{DESIGN_PRINCIPLES}}` | `team-config.md` → `## Design principles` |
| `{{APP_URL}}` | `team-config.md` → `## App URL` |
| (hard-coded `DEFAULT_PAGES` in the screenshot script) | `team-config.md` → `## QA pages` (passed as `--pages`; the script default stays as fallback) |
| `{{PROJECT_QUALITY_BAR}}` | stays in X's `criteria.md` (template uses a `TODO:` line) |
| `{{PROJECT_NAME}}`, `{{PROJECT_DESCRIPTION}}`, `{{PROJECT_CONCEPT}}`, `{{PROJECT_STRUCTURE}}` | dropped (were CLAUDE.md-only) |
| `architecture.md` template placeholders | `TODO:` lines in `templates/architecture.md` |
| `{{ options }}` in qa-screenshot | `[options]` |

### 2.4 `shared/agent-preamble.md` (exact content)

```markdown
## Project context (read before any work)

- **Working directory**: the session's current working directory. Every project file named below is relative to it.
- **GitHub repo**: run `git remote get-url origin`, strip a trailing `.git`, and use the last two `/`- or `:`-separated segments as `owner/repo`. Use `gh` when `gh auth status` succeeds; otherwise use the GitHub MCP tools (`mcp__github__*`). If neither can write, say so in your output — never skip GitHub updates silently.
- **`team-config.md`**: per-project settings (approver, tech stack & constraints, design principles, app URL, QA pages). Read it. A section that is empty or starts with `TODO` is unset. If the file is missing, the project has not run `/agentic-dev-team:team-init` — say so in your output and continue with defaults.
- **`team-overrides.md`**: project lessons from past retrospectives. Read it and apply the `## All agents` section and the section for your role. Overrides win over this definition for this project, but can never relax judge gates, mandatory tests, or the rule against `git push`/deploy without user approval.
- **Team rules**: be concise, no AI slop. Apply critical thinking — don't tell the user what they want to hear. Read existing code before modifying it. Work in small chunks. Never bypass a broken step (permissions, tests, builds) — diagnose and fix the root cause. Every implementation includes tests. Never `git push` or deploy without explicit user approval.
- **Plugin files**: do not edit files under `${CLAUDE_PLUGIN_ROOT}` (the installed plugin, replaced on update) unless your assigned task is a change to the agentic-dev-team plugin in its own repository.
```

Each agent embeds this text **byte-for-byte** (after trimming the file's trailing newline), placed directly after the intro paragraph and replacing the `## Working Directory` section.

### 2.5 Per-agent edits

All agents get these changes. (a) Replace `## Working Directory` + `{{WORKING_DIRECTORY}}` with the preamble. (b) Change "GitHub issues on `{{GITHUB_REPO}}`" to "GitHub issues on the project repo (see Project context)". (c) Append `mcp__github__*` to `tools`. Everything else stays as is unless listed:

| File | Additional changes |
|---|---|
| `agents/tl.md` | Body rewritten per §2.6. `tools: Read, Write, Edit, Glob, Grep, Bash, Agent, Skill, mcp__github__*` |
| `agents/architect.md` | `## Key Constraints` body → "Read the `Tech stack & constraints` section of `team-config.md` and treat it as binding." `## Key Files`: replace the `CLAUDE.md` bullet with `team-config.md — project settings` and `team-overrides.md — project lessons`. Add `Skill` to tools (needed for `agentic-dev-team:architecture-review` from design-doc) |
| `agents/ui-designer.md` | `## Design Principles` body → "Use the `Design principles` section of `team-config.md`. If it is unset, ask the TL before designing." |
| `agents/qa.md`, `agents/visual-qa.md` | Screenshot section: "Invoke the `agentic-dev-team:qa-screenshot` skill (user form: `/agentic-dev-team:qa-screenshot [options]`). Pass `--url` from `App URL` and `--pages` from `QA pages` in `team-config.md` when set." Replace every bare `/qa-screenshot` |
| `agents/senior-developer.md` | Add `Skill` to tools. Add a section `## Code Review`: "When assigned a code review, invoke the `agentic-dev-team:code-review` skill and follow it." |
| `agents/developer.md`, `devops.md`, `security.md`, `judge.md` | common changes only |

Frontmatter `name` stays un-namespaced (a `:` is not allowed there). Don't add `permissionMode`/`hooks`/`mcpServers`/`initialPrompt`.

### 2.6 `agents/tl.md` body

Order and content (merge today's tl.md and CLAUDE.md; drop duplicates):

1. Intro paragraph (unchanged), then the preamble (§2.4).
2. `## Your Responsibilities`: today's 10 items.
3. `## Team`: table of every agent as `agentic-dev-team:<name>` with a one-line role. Core: architect, developer, qa, security, judge. Optional (spawn only when the task needs it): senior-developer, ui-designer, visual-qa, devops. Skills: `agentic-dev-team:code-review` (senior-developer, code review step), `agentic-dev-team:design-doc`, `agentic-dev-team:architecture-review`, `agentic-dev-team:qa-screenshot`, `/agentic-dev-team:team-init` (user-run).
4. `## Backlog → Pipeline`: CLAUDE.md's backlog flow and diagram.
5. `## Pipeline Execution`: a single numbered list that reconciles the two current lists. Create issue → architect → judge → developer → code review (spawn `agentic-dev-team:senior-developer` with "invoke the `agentic-dev-team:code-review` skill") → developer fixes "must fix" items (TL never fixes them) → judge → qa → judge → security if relevant → final judge → present to the approver named in `team-config.md`. Spawn agents with `subagent_type` set to the namespaced name.
6. `## Agent Prompts`: unchanged.
7. `## Judge Gates`: today's text, plus: read the judge configuration (`STRICTNESS`, `GATE_MODE`, `MAX_RETRIES`) from the project's `criteria.md`. Never override a judge FAIL without user approval.
8. `## GitHub Issues`: source of truth. Label list (exactly the names in `scripts/labels.json`, with `wontfix` for won't-fix). The issue lifecycle from CLAUDE.md. Create/update via `gh issue create|comment|edit`, or the GitHub MCP issue tools when `gh` can't write.
9. `## Session Logging`: step 1 of today's list ("append TLDR verbatim"). Steps 2–5 move to §10 below.
10. `## Retrospective (MANDATORY — after every agent completes and after every judge PASS)`: exact text:

```markdown
1. Append the agent's TLDR verbatim to `SESSION_LOG.md`.
2. Classify every Improvement Insight (agent's and judge's):
   - **Project lesson** — true only for this project (its stack, conventions, quality bar, recurring mistakes here). Apply it now: append `- [YYYY-MM-DD] (#ISSUE) <lesson>` under the matching role heading in `team-overrides.md` (`## All agents` if it applies to everyone; add the heading if missing). If it changes what the judge checks, edit the project's `criteria.md` instead.
   - **Team lesson** — would improve the team on any project (an agent definition, skill, template, or the pipeline). Do NOT edit plugin files and do NOT copy plugin agents into the project to patch them. Add it to the iteration's team-proposal list.
   - **Rejected** — invalid or not worth the cost. Record why.
3. Log under `### Retrospective — <phase>` in `SESSION_LOG.md`: **Applied** (file + bullet), **Team proposals** (pending), **Rejected** (reason).
4. At the end of the iteration, show the team-proposal list to the user. For each one they approve, open an issue on `UriZ/agentic-dev-team-` titled `Retro: <one-line summary>` with label `enhancement`; body = the lesson, the plugin file(s) it targets (e.g. `agents/developer.md`), and the proposed change. Describe the lesson generically — no private project code, names, or URLs. Use `gh` or the GitHub MCP tools; if neither can write to that repo, list the proposals under `### Pending team proposals` in `SESSION_LOG.md` and tell the user. Log each issue URL.
```

Why the user confirms team proposals: the team repo is public and X may be private, so filing to another repo is an external action. One confirmation per iteration keeps the pipeline moving.

11. `## Deployment & Git Push Policy`: CLAUDE.md's two policies, verbatim.
12. `## Iteration Summary`: today's block, plus a line `Team proposals: N filed (#links), N pending`.

### 2.7 Skills

| File | Change |
|---|---|
| `skills/qa-screenshot/SKILL.md` | Remove all placeholders. Prerequisite: `npm install -D puppeteer` in the project root. Every command becomes `NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" [options]`. That is needed because the script runs from the plugin cache, where `require('puppeteer')` can't find the project's `node_modules`. Default URL: "`--url` from `App URL` in `team-config.md`; if unset the script uses `QA_URL` or `http://localhost:3000`". Default pages: likewise from `QA pages`. Keep `allowed-tools: Bash, Read` |
| `skills/qa-screenshot/scripts/qa-screenshot.js` | Header comment only: replace "Customize APP_URL and DEFAULT_PAGES for your project." with "Defaults: QA_URL env or http://localhost:3000, pages / and /about. Agents pass --url/--pages from team-config.md." No logic change |
| `skills/design-doc/SKILL.md` | Phase 3 call becomes `Agent(subagent_type="agentic-dev-team:architect", prompt="Invoke the agentic-dev-team:architecture-review skill with the Skill tool, then follow its instructions to review architecture.md in the working directory. Skip issue tracking and spec output.")`. Reword the sentence after it accordingly |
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
No `agents`/`skills`/`commands` keys (defaults). No `license`: the repo has none and choosing one is the owner's call (see Insights).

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
description: Scaffold the agentic dev team's project files (BACKLOG.md, SESSION_LOG.md, criteria.md, architecture.md, team-config.md, team-overrides.md) into the current project and create the pipeline's GitHub labels. Never overwrites existing files or labels.
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/team-init.mjs"), Bash(cat "${CLAUDE_PLUGIN_ROOT}/scripts/labels.json"), Bash(git remote get-url origin)
---
```
Body steps (write them exactly in this order):
1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/team-init.mjs"` from the project root. Show its `create`/`skip` lines. Never edit, recreate, or merge a skipped file.
2. Resolve `owner/repo` with the rule from §2.3. If there is no `origin`, skip step 3 and tell the user that labels weren't created.
3. Labels: `cat "${CLAUDE_PLUGIN_ROOT}/scripts/labels.json"`. List the repo's existing label names and create **only the missing ones** (existing labels are left untouched, colour and description included).
   - If `gh auth status` succeeds: `gh label list --repo OWNER/REPO --limit 200 --json name`, then `gh label create "NAME" --repo OWNER/REPO --color COLOR --description "DESC"` per missing label.
   - Otherwise, if GitHub MCP label tools are available (e.g. `mcp__github__list_label` / `mcp__github__label_write` with method `create`), use them.
   - Otherwise, print the `gh label create` commands for the missing labels and state clearly that the labels were **not** created.
4. Report next steps. Fill the `TODO` sections of `team-config.md`. Set the quality bar in `criteria.md`. Make sure `.claude/settings.json` contains `"agent": "agentic-dev-team:tl"` (show the README snippet if it's missing; don't edit settings).

`scripts/team-init.mjs` (ESM, Node ≥ 22 built-ins only):
```js
// export for tests
export function scaffold(targetDir, templatesDir = TEMPLATES_DIR) // → { created: string[], skipped: string[] }
```
- `TEMPLATES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'templates')`.
- Throws `Error('Target is not a directory: <path>')` if `targetDir` doesn't exist or isn't a directory.
- Takes the regular files directly in `templatesDir` (non-recursive), sorted by name. For each one, `fs.copyFileSync(src, join(targetDir, name), fs.constants.COPYFILE_EXCL)` → push to `created`. On `EEXIST` push to `skipped`; any other error is rethrown. The exists check and the write are one atomic call, so there is no race that could overwrite a file.
- CLI (when `import.meta.url === pathToFileURL(process.argv[1]).href`): `targetDir = process.argv[2] ?? process.cwd()`. Prints `create <name>` / `skip   <name> (exists)` per file in template order, then `team-init: N created, M skipped`. Exit 0. On thrown error: print the message to stderr, exit 1.

`scripts/labels.json` (array, order as listed):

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

Shape: `[{ "name": "...", "color": "RRGGBB", "description": "..." }]`. **`wontfix`** replaces `won't fix`: it's GitHub's default label (new repos already have it), and it avoids apostrophe quoting in shell.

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

### 3.4 Templates (exact rules)

- `templates/BACKLOG.md` = current `BACKLOG.md` with the "Package the team as a Claude Code plugin" item removed (empty priority sections, Done section kept).
- `templates/SESSION_LOG.md` = current `SESSION_LOG.md` verbatim.
- `templates/criteria.md` = current `criteria.md` with the `{{PROJECT_QUALITY_BAR}}` line replaced by `TODO: the overall quality standard for this project.` (keep the example comment).
- `templates/architecture.md` = current `architecture.md` structure, with every `{{X}}` replaced by a `TODO:` line that describes what goes there (e.g. `TODO: 2-3 sentences on what the system does.`).
- `templates/team-config.md`:
```markdown
# Team config

Per-project settings read by every agent of the agentic-dev-team plugin. A section that is empty or starts with `TODO` is unset.

## Approver
TODO: GitHub username of the person who gives final approval (pushes, deploys, closing work).

## Tech stack & constraints
TODO: languages, frameworks, hosting, hard constraints.

## Design principles
TODO: visual design principles for UI work. Leave as TODO if the project has no UI.

## App URL
TODO: URL QA uses for screenshots and API checks, e.g. http://localhost:3000

## QA pages
TODO: comma-separated paths QA screenshots by default, e.g. /,/about
```
- `templates/team-overrides.md`:
```markdown
# Team overrides

Project-specific lessons from retrospectives. The TL appends here; every agent reads `## All agents` plus its own role section. Entries override the plugin's agent definitions for this project only and can never relax judge gates, mandatory tests, or the no-push/no-deploy-without-approval rule.

Format: `- [YYYY-MM-DD] (#ISSUE) lesson`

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

### 3.5 This repo's own project files (dogfood)

- Run `node scripts/team-init.mjs` at the repo root. It must report `create team-config.md`, `create team-overrides.md`, and `skip` for the other four. That doubles as a manual idempotency check.
- Fill root `team-config.md`: Approver `UriZ`. Tech stack: "Claude Code plugin: Markdown agents/skills, JSON manifests. Scripts and tests use Node ≥ 22 built-ins only — no npm dependencies. `docs/` is a static GitHub Pages site." Design principles: "Match the existing visual language of `docs/index.html`." App URL and QA pages: `TODO: none — no running app.`
- Root `criteria.md`: replace `{{PROJECT_QUALITY_BAR}}` with three bullets: "`npm test` and `claude plugin validate --strict .` pass"; "Files under agents/, skills/, shared/, scripts/, templates/ contain nothing project-specific"; "No npm dependencies".
- Root `architecture.md`: replace the template with a short (≤ 40 lines) real description of this plugin: layout (§2.1), data flow (X settings → marketplace → plugin cache → TL main agent → specialists reading X's `team-config.md`/`team-overrides.md`), the rules in §2.2, and the release flow in §4.4.
- `.claude/CLAUDE.md` (≤ 40 lines): this repo is the `agentic-dev-team` plugin. It covers the layout, the rule that shipped dirs stay project-agnostic (no double-brace placeholders, no project names), that cross-references use `agentic-dev-team:` names, that the preamble is edited only in `shared/agent-preamble.md` and copied into every agent, running `npm test` + `claude plugin validate --strict .` before a PR, bumping `version` per release, testing the working copy with `claude --plugin-dir .`, and that the root BACKLOG/SESSION_LOG/criteria/architecture/team-config/team-overrides are this repo's own project files while `templates/` is what X gets. Don't repeat pipeline rules (they're in tl.md).

## 4. Implementation notes

1. **Use `git mv`** for every move (history preserved; the repo's deny rule blocks `rm -rf`).
2. **No `"type": "module"` in package.json.** `qa-screenshot.js` is CommonJS (`require`), and the type field would break it. New JS files use `.mjs`.
3. `package.json`:
   ```json
   { "name": "agentic-dev-team", "private": true, "engines": { "node": ">=22" }, "scripts": { "test": "node --test \"tests/*.test.mjs\"" } }
   ```
   The glob is quoted so Node expands it (Node ≥ 21), and `tests/lib.mjs` isn't executed as a test. No lockfile and no deps, so Claude Code skips its dependency install for the cached plugin.
4. `${CLAUDE_PLUGIN_ROOT}` / `${CLAUDE_SKILL_DIR}` work only inside Markdown bodies (and skill `allowed-tools`). They are **not** env vars in Bash. Never write `$CLAUDE_PLUGIN_ROOT` without braces, and never expect it inside scripts. That's why `team-init.mjs` resolves its own path.
5. `docs/` stays as is. It ships inside the plugin cache but nothing loads it. GitHub Pages keeps serving `/docs`. Specs live in top-level `specs/`, outside the Pages root.
6. The plugin cache is read-only by intent: updates replace it. Nothing may be written there at runtime (team-init writes only to the target dir).
7. Updates never touch X's files. New templates added in a later version reach X only when `/agentic-dev-team:team-init` is re-run, which creates only missing files.
8. Add `Skill` to tools only where listed (tl, qa, visual-qa already have it; architect and senior-developer get it). `mcp__github__*` goes to all ten agents.

### 4.4 Release and update flow

- Maintainer: merge to `main` → bump `version` in `.claude-plugin/plugin.json` (semver: patch for wording, minor for new agents/skills/config fields, major for renamed agents/config sections) → `claude plugin tag .` (creates `agentic-dev-team--v<version>`, validates that plugin.json and the marketplace entry agree) → push the tag (with user approval).
- Users of X: with `autoUpdate: true`, Claude Code refreshes after session start and shows "Plugin updated … Run /reload-plugins". Manual path: `claude plugin marketplace update agentic-dev-team && claude plugin update agentic-dev-team@agentic-dev-team`. Commits that don't bump `version` never reach users.

### 4.5 README (rewrite, remove all copy-based instructions)

Sections in order:
1. **What it is.** One paragraph, plus the layout tree from §2.1 (short).
2. **Install into a project.**
   - The §3.3 snippet in `.claude/settings.json`.
   - Trust the folder, then run `claude plugin install agentic-dev-team@agentic-dev-team --scope project` once per clone. One-step alternative in a session: `/plugin install agentic-dev-team --marketplace UriZ/agentic-dev-team-`.
   - Then `/reload-plugins`, and `/agentic-dev-team:team-init`.
   - **Cloud sessions**: add the marketplace `UriZ/agentic-dev-team-` and enable the plugin at claude.ai/customize/plugins, because cloud sessions ignore a repo's `extraKnownMarketplaces`. The `agent` setting still applies.
3. **Per-project files.** Table with columns file / purpose / written by:
   - `BACKLOG.md`: written by the user and the TL
   - `SESSION_LOG.md`: written by all agents
   - `criteria.md`: written by the user, plus retro edits
   - `architecture.md`: written by the architect
   - `team-config.md`: written by the user
   - `team-overrides.md`: written by TL retros
   Plus: permissions belong in X's own `.claude/settings.json`; plugins can't grant them.
4. **Using the team.** Talk to the TL. Optional roles are spawned only when needed. Judge knobs live in `criteria.md`.
5. **Updating.** §4.4, user side.
6. **Changing the team.** Agent definitions are never edited per project. Project lessons go in `team-overrides.md`. Team-wide changes are proposed as issues on this repo.
7. **Migrating from the copy-based template.** Delete the copied `.claude/agents/` and `.claude/skills/` (otherwise you get duplicate un-namespaced agents). Remove the team sections from your CLAUDE.md. Run init. Move the filled placeholder values into `team-config.md`.
8. **Developing this repo.** `npm test`, `claude plugin validate --strict .`, `claude --plugin-dir .`, release = §4.4 maintainer side.
9. **Pipeline.** Keep the existing section (svg + paragraph) and the Key Concepts bullets.

Remove the old "What's Inside", "How to Use" steps 1–6, and the `.claude/`-based Customization bullets. Replace the "Agent models" bullet with: "Agent models are set in the plugin's agent frontmatter; propose changes via an issue."

## 5. Files to create/modify

| Path | Action |
|---|---|
| `.claude-plugin/plugin.json` | create (§3.1) |
| `.claude-plugin/marketplace.json` | create (§3.1) |
| `agents/{tl,architect,developer,senior-developer,qa,visual-qa,security,judge,ui-designer,devops}.md` | `git mv` from `.claude/agents/`, then edit (§2.5, §2.6) |
| `skills/{architecture-review,code-review,design-doc,qa-screenshot}/…` | `git mv` from `.claude/skills/`, then edit (§2.7) |
| `skills/team-init/SKILL.md` | create (§3.2) |
| `shared/agent-preamble.md` | create (§2.4) |
| `scripts/team-init.mjs`, `scripts/labels.json` | create (§3.2) |
| `templates/{BACKLOG,SESSION_LOG,criteria,architecture,team-config,team-overrides}.md` | create (§3.4) |
| `tests/lib.mjs`, `tests/manifest.test.mjs`, `tests/placeholders.test.mjs`, `tests/references.test.mjs`, `tests/team-init.test.mjs` | create (§6) |
| `package.json` | create (§4.3) |
| `CLAUDE.md` → `.claude/CLAUDE.md` | `git mv` + rewrite (§3.5) |
| `.claude/settings.json` | modify (§3.3) |
| `README.md` | rewrite (§4.5) |
| `criteria.md`, `architecture.md` | modify (§3.5) |
| `team-config.md`, `team-overrides.md` | create via `node scripts/team-init.mjs`, then fill team-config (§3.5) |
| `docs/` | unchanged |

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
| 1 | manifest | `plugin.json` parses; `name === 'agentic-dev-team'`; `version` matches `/^\d+\.\d+\.\d+$/`; `repository === 'https://github.com/UriZ/agentic-dev-team-'`; has no `agents`, `skills`, or `commands` key | 1 |
| 2 | manifest | `marketplace.json` parses; `name === 'agentic-dev-team'`; `owner.name` non-empty; exactly one plugin entry with `name` equal to plugin.json `name`, `source === './'`, no `version` | 1 |
| 3 | manifest | No root `CLAUDE.md` and no root `settings.json` exist | 1, 3 |
| 4 | manifest | `claude plugin validate --strict .` exits 0. If `spawnSync('claude', ['--version'])` errors (CLI absent), call `t.skip('claude CLI not installed')` | 1 |
| 5 | placeholders | No file under `agents/`, `skills/`, `shared/`, `scripts/`, `templates/` matches `/\{\{[^}]*\}\}/`. On failure, report file:line | 2 |
| 6 | placeholders | No `.md` file under those dirs contains `WORKING_DIRECTORY`, `GITHUB_REPO`, `GITHUB_USERNAME`, `TECH_STACK_CONSTRAINTS`, `DESIGN_PRINCIPLES`, `APP_URL`, or `PROJECT_QUALITY_BAR` (Markdown only — `qa-screenshot.js` legitimately has an `APP_URL` constant) | 2 |
| 7 | references | Each `agents/*.md` has frontmatter `name` equal to its filename stem and a non-empty `description`, and none of `permissionMode`, `hooks`, `mcpServers`, `initialPrompt` | 6 |
| 8 | references | Every match of `/agentic-dev-team:([a-z][a-z0-9-]*)/g` in `shippedMarkdown()` plus `README.md` names an agent from `agentNames()` or a skill from `skillNames()` | 6 |
| 9 | references | In `shippedMarkdown()`: no `subagent_type="<x>"` whose `x` lacks `:`; no `@agent-<x>` whose `x` lacks `:`; for each skill name `s`, no match of `` new RegExp(`(?<![\\w:./-])/${s}\\b`) `` (bare `/skill` invocation) | 6 |
| 10 | references | Every `agents/*.md` contains the trimmed content of `shared/agent-preamble.md` verbatim | 2, 5 |
| 11 | references | `agents/tl.md` contains `agentic-dev-team:<name>` for every other agent, contains `team-overrides.md`, and contains the plugin.json repository as `owner/repo` (`UriZ/agentic-dev-team-`) | 3, 5, 6 |
| 12 | references | `scripts/labels.json` is an array with unique `name`s; every `color` matches `/^[0-9a-fA-F]{6}$/`; it includes `wontfix`; every label name appears in `agents/tl.md`; the string `won't fix` appears in no shipped markdown and not in `README.md` | 4 |
| 13 | references | `templates/team-overrides.md` has an `## <name>` heading for every agent in `agentNames()` plus `## All agents` | 5 |
| 14 | team-init | `templates/` contains exactly `BACKLOG.md, SESSION_LOG.md, architecture.md, criteria.md, team-config.md, team-overrides.md` | 4 |
| 15 | team-init | `scaffold(emptyTmp)` → `created` = all 6, `skipped` = []; each target's content equals its template | 4 |
| 16 | team-init | Second `scaffold` on the same dir → `created` = [], `skipped` = all 6; content unchanged | 4, 8 |
| 17 | team-init | Pre-create `BACKLOG.md` with `custom`, then run `scaffold` → `BACKLOG.md` skipped and still `custom`; the other 5 created | 4 |
| 18 | team-init | CLI via `spawnSync(process.execPath, [script, tmp])`: exit 0, stdout has 6 `create` lines and a summary line. With a non-existent dir: exit 1, stderr contains `Target is not a directory` | 4 |
| 19 | team-init | `skills/team-init/SKILL.md` frontmatter has `name: team-init` and `disable-model-invocation: true`; its body references `scripts/team-init.mjs` and `scripts/labels.json` | 4 |

Temp dirs: `fs.mkdtempSync(path.join(os.tmpdir(), 'adt-'))`, cleaned with `fs.rmSync(dir, { recursive: true, force: true })` in `after`.

Manual acceptance checks (developer reports results in the TLDR):
- `claude plugin validate .` → "Validation passed". `claude plugin validate --strict .` → exit 0. The `Provides:` list shows 10 agents and 5 skills, all `agentic-dev-team:`-prefixed.
- `node scripts/team-init.mjs` at the repo root → 2 create, 4 skip (§3.5).
- `grep -rn "{{" agents skills shared scripts templates` → no output.
- README contains the §3.3 snippet, the install command, and the cloud note, and has no `cp ` or `.claude/agents` instructions.

AC → design map:
- 1 → §3.1 and tests 1–4
- 2 → §2.3–2.5 and tests 5, 6, 10
- 3 → §2.2, §2.6 and tests 3, 11
- 4 → §3.2, §3.4 and tests 12, 14–19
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
| `shared/agent-preamble.md` | embedded in all 10 `agents/*.md`; test 10 |
| `team-config.md` sections: Approver | preamble; tl.md pipeline step "present to approver" |
| Tech stack & constraints | preamble; architect.md Key Constraints |
| Design principles | ui-designer.md |
| App URL, QA pages | qa.md, visual-qa.md, `skills/qa-screenshot/SKILL.md` (`--url`, `--pages`) |
| `team-overrides.md` | preamble (all agents read); tl.md retro (writes); template; test 13 |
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
