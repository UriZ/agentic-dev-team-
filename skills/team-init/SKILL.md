---
name: team-init
description: Scaffold the agentic dev team's project files (BACKLOG.md, SESSION_LOG.md, criteria.md, architecture.md, team-overrides.md) into the current project and create the pipeline's GitHub labels. Never overwrites existing files or labels.
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/team-init.mjs"), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/team-init.mjs" --labels), Bash(git remote get-url origin), Bash(gh auth status), Bash(gh label list:*), Bash(gh label create:*), Skill
---

# Team init

Set up the current project for the agentic dev team. Run each command separately — never chain with `;`, `&&` or pipes, which do not match `allowed-tools`.

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/team-init.mjs"` from the project root. Show its `create`/`skip` lines. Never edit, recreate, or merge a skipped file.
2. Resolve `owner/repo`: run `git remote get-url origin`, strip a trailing `.git`, and take the last two `/`- or `:`-separated segments. Both must match `^[A-Za-z0-9_.-]+$`; otherwise stop and report. If there is no `origin`, skip step 3 and tell the user that no labels were created.
3. Labels: `node "${CLAUDE_PLUGIN_ROOT}/scripts/team-init.mjs" --labels` (prints the label JSON). List the repo's existing label names and create **only the missing ones** (existing labels are left untouched, colour and description included).
   - If `gh auth status` succeeds: `gh label list --repo OWNER/REPO --limit 200 --json name`, then `gh label create 'NAME' --repo OWNER/REPO --color 'COLOR' --description 'DESC'` for each missing label (write a literal `'` in a value as `'\''`).
   - Otherwise, if GitHub MCP label tools are available (e.g. `mcp__github__list_label` / `mcp__github__label_write` with method `create`), use them.
   - Otherwise, print the `gh label create` commands for the missing labels and state clearly that the labels were **not** created.
4. Report what was created, then ask one question and stop: **"What do you want to build?"** Keep it to that — don't list the remaining setup yet.

5. When the user answers, take the high level first, before any task breakdown or issue:
   - Step 1 reported `create architecture.md` (a new project, so the file is the template and still all `TODO`): recommend `/agentic-dev-team:design-doc` and say what it does — a few rounds of questions, then a reviewed high-level design written into `architecture.md`. Invoke it with the Skill tool once they agree. If they'd rather skip it, say that the design stays unset and the TL will settle the stack with them when work starts.
   - Step 1 reported `skip architecture.md (exists)`: the project already has a design. Summarise the request against it in a few lines and confirm the high level with the user.
   Only once the high level is agreed, propose starting the pipeline (`MODE: hil` stops for the breakdown and each design anyway).

6. Remaining setup, reported once: set the quality bar in `criteria.md`; fill `App URL:` and `QA pages:` in `## Runtime / environments` of `architecture.md` when they exist. If the approver is not the repo owner (`OWNER` from step 2), add `Approver: <github-username>` under `## All agents` in `team-overrides.md`. Make sure `.claude/settings.json` contains `"agent": "agentic-dev-team:tl"` (show the README snippet if it is missing; don't edit settings).
