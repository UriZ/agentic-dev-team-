# Team overrides

Project-specific lessons from retrospectives. The TL appends here; every agent reads `## All agents` plus its own role section. Entries override the plugin's agent definitions for this project only and can never relax judge gates, mandatory tests, the ban on push/deploy without live user approval, the approver rule, or the confirmation required before filing issues on external repos.

Format: `- [YYYY-MM-DD] (#ISSUE) lesson`

The approver defaults to the owner in `git remote get-url origin`. To use someone else, add a line that is exactly `Approver: <github-username>` (no `@`) under `## All agents`.

## All agents

## tl

## architect
- [2026-11-27] (#2) `docs/` is the public GitHub Pages root — never put specs there
- [2026-11-27] (#2) If a design moves/renames agent or skill files, include a "Migration of the in-flight pipeline" section: how the current issue's remaining gates keep their agents
- [2026-11-27] (#2) Claude Code won't load CLAUDE.md under the session scratchpad — CLAUDE.md/skill-loading experiments need a mock in `mktemp -d /tmp/…`, cleaned up afterwards

## developer
- [2026-11-27] (#2) Skills must not `cat`/Read files under `${CLAUDE_PLUGIN_ROOT}` — the working-dir check blocks it despite allowed-tools; emit plugin data via an allowed `node` script instead
- [2026-11-27] (#2) Retro lessons that only apply to this repo go here, never into shipped `agents/`, `skills/`, `shared/`, `scripts/`, `templates/`

## senior-developer

## qa
- [2026-11-27] (#2) Expected skill lists: `user-invocable: false` skills are absent from `system/init` skills and the `/` menu; `disable-model-invocation: true` skills are absent from the model's Skill list

## visual-qa

## security

## judge

## ui-designer

## devops
