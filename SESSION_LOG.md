# Session Log

<!--
Activity log. Every agent appends here. TL captures TLDRs and retro notes.

## Entry formats:

### [YYYY-MM-DD] — agent-role — #issue
**Task**: one-line description
**Result**: COMPLETED / PARTIAL / FAILED
**Key decisions/changes**: bullet points
**Improvement Insights**: suggestions for agent defs, CLAUDE.md, criteria.md

### [YYYY-MM-DD] — judge — #issue (role)
**Gate type**: per-agent (role)
**Verdict**: PASS / FAIL
**Score**: N/10
**Key gaps**: specific shortcomings
**Improvement Insights**: suggestions

### Retrospective — phase description
**Applied**: what was changed and where
**Rejected**: what was suggested and why
-->

---
### [2026-11-27 19:30] — architect — #2
**Task**: Design packaging the team as a Claude Code plugin + marketplace usable from any project without copying agents.
**Result**: COMPLETED
**Key decisions**:
- Plugin root = repo root (default `agents/`, `skills/` dirs, marketplace entry `source: "./"`); repo dev notes move to `.claude/CLAUDE.md` because a root CLAUDE.md triggers a validate warning and is never loaded from a plugin
- TL as main agent via the project's `"agent": "agentic-dev-team:tl"`; plugin-root `settings.json` `agent` is deprecated (CLI 2.1.332 validator)
- Pipeline rules move into `agents/tl.md`; shared "Project context" preamble lives in `shared/agent-preamble.md`, embedded verbatim in every agent, enforced by test
- Per-project `team-config.md` + `team-overrides.md` at X root (not `.claude/` — protected path, retro writes would prompt)
- `/agentic-dev-team:team-init` is a skill + zero-dep `scripts/team-init.mjs` using `COPYFILE_EXCL`; labels from `scripts/labels.json` via gh or GitHub MCP; `wontfix` replaces `won't fix`
- Retro: project lessons → `team-overrides.md`/`criteria.md`; team lessons → user-approved issues on UriZ/agentic-dev-team- (never edit plugin files)
- Pinned semver `version` + `autoUpdate: true`; tests via `node --test "tests/*.test.mjs"` (19 cases)
**Spec posted to**: `specs/2-plugin.md` (moved from `docs/specs/` by TL; posted to issue #2 by TL)
**Improvement Insights**:
- [architect.md]: tell the architect to verify platform behaviour with the locally installed CLI (`claude plugin validate`) in a scratch dir, not only docs — it surfaced the `agent`-setting deprecation and CLAUDE.md warning that the docs don't state
- [workflow]: `docs/` is the GitHub Pages root, so `docs/specs/*.md` gets published; consider a top-level `specs/` dir
- [CLAUDE.md]: the `Bash(rm -rf:*)` deny rule blocks scratch cleanup; note that agents should use fresh dirs or Node `fs.rmSync` in tests
- [criteria.md]: the repo has no LICENSE; the owner should pick one (the plugin directory requires it for submission; not needed for a private marketplace)

#### Architect TLDR (verbatim)
> GitHub issue(s): #2
> I designed the plugin packaging: I read every agent, skill and project doc, checked the official plugin docs, and tested candidate layouts against the local `claude plugin validate` (CLI 2.1.332) in a scratch dir. Spec at `docs/specs/2-plugin.md` (497 lines). Key decisions: (1) plugin root = repo root, `agents/` + `skills/`, marketplace `source: "./"`, id `agentic-dev-team`, dev notes → `.claude/CLAUDE.md`; (2) TL as main agent via project `"agent": "agentic-dev-team:tl"` (plugin-root `agent` setting deprecated); (3) pipeline rules → `agents/tl.md`, shared preamble `shared/agent-preamble.md` verbatim in every agent, test-enforced; (4) `team-config.md` + `team-overrides.md` at X root; (5) `/agentic-dev-team:team-init` skill + zero-dep `scripts/team-init.mjs`, labels from `scripts/labels.json`, `wontfix`; (6) retro: project lessons → overrides/criteria, team lessons → user-approved issues on team repo; (7) semver + `autoUpdate`; (8) 19 tests via `npm test`. Risks: cloud sessions ignore repo `extraKnownMarketplaces`; `agent` setting references a plugin-provided agent; GitHub marketplace has no manifest until merge to main; plugin not load-tested (needs workspace trust).

### Retrospective — after architect (#2)
**Applied**:
- architect.md: verify platform behaviour empirically with installed CLI; write specs to top-level `specs/`
- Moved spec `docs/specs/2-plugin.md` → `specs/2-plugin.md` (docs/ is the public Pages root)
- CLAUDE.md: scratch-work note (`rm -rf` denied → fresh dirs / `fs.rmSync`)
**Rejected / escalated**:
- LICENSE: owner decision — raised to user, not applied
