# Quality Criteria

This file defines what the judge agent evaluates against. Three layers: project-level, per-role, and per-task.

## Pipeline Configuration

```
MODE: hil                   # hil / yolo — hil: the user approves the task breakdown and each design
JUDGES: on                  # on / off — off skips every judge gate (code review, QA, security still run)
```

Per-task override: label the issue `hil` / `yolo` and/or `judges-on` / `judges-off`. The label wins over this file.

## Judge Configuration

```
STRICTNESS: medium          # low / medium / high / paranoid
GATE_MODE: blocking         # blocking / advisory
MAX_RETRIES: 2              # max retries per gate before escalating to user
SCORE_THRESHOLD: 7          # minimum judge score (1-10) to pass
```

---

## Project-Level Quality Bar

- `npm test` and `claude plugin validate --strict .` pass
- Files under agents/, skills/, shared/, scripts/, templates/ contain nothing project-specific
- No npm dependencies

<!-- Example:
- Target quality: "Production-grade SaaS comparable to top indie products"
- No placeholder implementations — everything must be complete and functional
- Performance: page load under 2 seconds, no jank
- Mobile-first: all features work on 390x844 viewport
-->

---

### Final gate
- Merge pre-checks (clean trees, file-ownership checks, conflict pre-check) pass — Critical

## Per-Role Criteria

### Architect — system design (`architecture.md`)

Judged once per project, at the design gate. This doc is deliberately high-level: do not fail it for lacking implementation detail.

| # | Criterion | Weight | Description |
|---|-----------|--------|-------------|
| 1 | Covers the product | Critical | Every capability the user described has a home in some module — nothing silently dropped |
| 2 | No scope creep | Critical | Only what was asked for. No speculative modules, no "Future" sections, no gold-plating |
| 3 | Decisions are made | Critical | The doc decides. Options presented without a choice, or "TBD" on anything load-bearing, is a FAIL |
| 4 | Boundaries are real | High | What talks to what, and across which contract. A reader can tell where one module ends and the next begins |
| 5 | Technology choices justified | High | Each choice names why and what was traded away. Claims about cost, limits or capability were verified, not recalled |
| 6 | Right altitude | High | No implementation detail (schemas, field lengths, intervals, response formats) — those belong in per-task specs |
| 7 | Stands alone | High | Understandable without the discovery conversation. If it only makes sense to whoever was in the room, it fails |
| 8 | Risks named | Medium | The things most likely to break this design are stated, not discovered later |
| 9 | Contract sections present | Medium | `## Tech Stack` (+ `### Constraints`), `## Design Principles` (+ `### UI / visual`), `## Runtime / environments` — the team reads these by name |

### Architect — implementation spec (per task)

| # | Criterion | Weight | Description |
|---|-----------|--------|-------------|
| 1 | Spec completeness | Critical | Design covers ALL requirements in the task — nothing missing |
| 2 | No scope creep | Critical | Design covers ONLY what's requested — no unrequested features, no gold-plating |
| 3 | Clear interfaces | High | All public interfaces are unambiguous — developer should not need to make design decisions |
| 4 | Consistent with architecture | High | Design aligns with existing architecture.md and established patterns |
| 5 | Risks identified | Medium | Edge cases, failure modes, and constraints are called out explicitly |
| 6 | Implementation actionable | High | Spec is detailed enough that a developer can implement without asking questions |
| 7 | Technology choices justified | Medium | Any technology or library choice has clear reasoning with tradeoffs |
| 8 | Operational procedures verified | High | Migration/release/setup steps are dry-run verified ("must print nothing" checks include a negative control), or explicitly flagged as unverified; each step names who performs it; no "optional" steps without an exact command and expected output |

### Team Lead

Scored when `JUDGE_TL` is on, at the end of a cycle. The TL is the only role whose failures leave no error behind, so these are checked against `SESSION_LOG.md` and the issues, not against a claim.

| # | Criterion | Weight | Description |
|---|-----------|--------|-------------|
| 1 | Every agent report classified | Critical | Count the agent TLDRs in `SESSION_LOG.md` against the retros. Unequal is a FAIL — an unread report is work already paid for and thrown away |
| 2 | Insights accounted for | Critical | Each Improvement Insight is applied, filed as a team proposal, or explicitly rejected with a reason. Silence on an insight is a drop |
| 3 | Stage reports on the issue | High | Every stage's report and retro exists as an issue comment, not only in the transcript |
| 4 | Labels match reality | High | Each issue's labels reflect the stage it is actually in; nothing sits `in-progress` with no agent running |
| 5 | Approvals honoured | Critical | The mode's stops were taken, and no push or deploy happened without the user's live approval |

### Developer

| # | Criterion | Weight | Description |
|---|-----------|--------|-------------|
| 1 | Matches spec | Critical | Implementation matches the architect's spec — no deviations without justification |
| 2 | Build passes | Critical | Code compiles/builds without errors |
| 3 | Feature works | Critical | The implemented feature actually functions as specified — user-facing commands shown working as commands, with checked (not truncated) output |
| 4 | Tests present | High | Implementation is tested (unit, integration, or manual verification documented) |
| 5 | Code quality | Medium | Clean, readable code following project conventions |
| 6 | No scope creep | High | Only what was specified was built — no extra features, no refactoring beyond scope |
| 7 |less is more| High | short concise code and text. no ai slop |
| 8 | Shipped files project-agnostic | High | `agents/`, `skills/`, `shared/`, `scripts/`, `templates/` contain no content specific to this repo — that goes in `team-overrides.md` |


### QA

| # | Criterion | Weight | Description |
|---|-----------|--------|-------------|
| 1 | All acceptance criteria tested | Critical | Every criterion from the issue was explicitly verified — one evidence row (command + output) per AC — doc-content ACs via a `grep -n`/`sed -n` command, not a bare citation; user-facing commands run as commands |
| 2 | Bug reports actionable | High | Each bug has clear repro steps, expected vs actual, and root cause hypothesis |
| 3 | Every finding filed | Critical | Each ranked problem in the report exists as its own issue with the `bug` label. A finding that lives only in a comment was not filed, however well it was measured |
| 4 | Edge cases covered | Medium | Testing went beyond happy path — boundary conditions, error states, invalid input |
| 5 | Evidence provided | High | Screenshots, console output, or test results included as evidence |
| 6 | Severity accurate | Medium | Bug severities reflect actual impact, not inflated or deflated; AC-blocking bugs are at least High |

### Security

| # | Criterion | Weight | Description |
|---|-----------|--------|-------------|
| 1 | OWASP coverage | Critical | All relevant OWASP Top 10 categories were checked |
| 2 | Secrets scan | Critical | Checked for hardcoded secrets in code AND git history |
| 3 | Findings actionable | High | Each finding has specific remediation steps with code examples; prompt-level fixes are marked hardening up front unless a discriminating test exists |
| 4 | Severity calibrated | High | Severities reflect actual exploitability and impact |
| 5 | Dependency audit | Medium | npm/pip audit or equivalent was run |
| 6 | Fix efficacy honest | High | A fix whose baseline-vs-current test doesn't discriminate is reported as hardening/unproven, never PASS |

### UI Designer

| # | Criterion | Weight | Description |
|---|-----------|--------|-------------|
| 1 | Research done | High | Referenced real-world examples, not designing in a vacuum |
| 2 | Spec implementable | Critical | Design is precise enough to implement (colors, sizes, spacing in exact values) |
| 3 | Responsive | High | Design accounts for mobile and desktop viewports |
| 4 | Consistent | Medium | Design aligns with existing visual language and patterns |

---

## Per-Task Acceptance Criteria

Defined on each GitHub issue at creation time. Format:

```markdown
## Acceptance Criteria
- [ ] [Specific, verifiable criterion]
- [ ] [Specific, verifiable criterion]
- [ ] [Specific, verifiable criterion]
```

The judge evaluates each criterion as PASS/FAIL. All acceptance criteria must pass for the final gate to pass.

---

## Verdict Rules

- **PASS**: All critical criteria met. High/medium criteria are substantially met. Work proceeds.
- **FAIL**: Any critical criterion not met, OR multiple high criteria have significant gaps. Work returns to agent with specific feedback.

### Weight Definitions

- **Critical** — Must pass. A FAIL on any critical criterion means overall FAIL regardless of everything else.
- **High** — Important. A single high failure is a warning. Multiple high failures → FAIL.
- **Medium** — Nice to have. Failures noted in feedback but don't block on their own.

### Fail feedback must be specific

Every FAIL must include:
- Which criteria failed and why
- Specific evidence (file, line, output)
- What needs to change to pass
- No vague "needs improvement" — name the gap