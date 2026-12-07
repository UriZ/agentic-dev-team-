---
name: design-doc
description: Create a high-level architecture/design doc for a project through guided discovery, then critical review. Use when starting a new project or feature that needs a design doc before implementation.
argument-hint: "[optional: one-line description of what to build]"
user-invocable: true
---

# Design Doc Skill

Create a concise, implementation-ready architecture document through a structured process: guided questions → draft → critical review → final doc.

## Principles

- **Less is more.** Say less words, fewer diagrams, no ai slop
- **MVP first.** Design what you're building now, not what you might build later.
- **No AI slop.** No "Non-Goals" lists, no "Future Considerations" padding, no vague "consider X" language.
- **High-level only.** Don't design implementation details (polling intervals, field lengths, etc.) in the architecture doc. Those belong in implementation specs.
- **Opinionated.** Make decisions, don't present options. Research costs and tradeoffs, then recommend one path.

## Process

### Phase 1: Discovery (ask questions, don't assume)

Ask the user questions to understand what they're building. Go slow — **one question at a time**, wait for the answer, then let it decide what you ask next. Never front-load.

**Question flow (adapt based on answers):**
1. Start with the core: what does the user do in the product? (one sentence)
2. Then drill into what matters most based on their answer — target user, key interactions, technical constraints, etc.
3. Continue until you have enough to draft. Typically 5-8 questions.

**Rules for questions:**
- **One question per message. Never two.** Not "A? And related: B?" — that is two. Not a question with sub-parts, a numbered list, or an "also" clause. One thing, asked once, then stop and wait.
- Ask the question that most changes the design next. If the answer to your question would change which question comes after it, you are asking in the right order.
- State your own position in a line or two when you have one, so the user has something to push against — then ask the single question.
- Only ask questions that directly change the architecture. If the answer wouldn't change what you design, don't ask it. Examples of bad questions: team size, budget (unless choosing between paid services), timeline, "who is the target user" (when obvious from context).
- If a question is obvious from context, don't ask it — just decide.
- If the user says something is "for later", drop it. Don't design around it.
- When the user picks a technology or API, research the actual pricing and constraints before proceeding. Use WebSearch. Don't guess.
- Let the conversation flow naturally. Don't follow a rigid script — adapt based on what the user tells you.

When you have enough to draft, say so and move to Phase 2. Don't over-ask.

### Phase 2: The architect drafts the doc

**You do not write `architecture.md`.** The architect owns it. Spawn one and give it the discovery material to work from:

```
Agent(subagent_type="agentic-dev-team:architect", prompt="Write architecture.md for this project from the discovery below. <the Phase 1 questions and the user's answers, verbatim — every question asked and every answer given, not a summary>. Follow the structure and the 'What NOT to include' list from the agentic-dev-team:design-doc skill. Research any technology choice before committing to it. Post a summary of the decisions as a comment on the System design issue #N. Do not open new issues and do not write an implementation spec.")
```

Pass the Q&A **verbatim**. A summary loses the qualifications the user attached to their answers, and those are usually the binding constraints.

If the architect reports a question it cannot answer from the discovery, ask the user that one question (one at a time, as in Phase 1) and re-spawn it with the answer added. Do not answer on the user's behalf.

The architect fills `architecture.md` in place when the file already exists (`/agentic-dev-team:team-init` scaffolds it): replace its `TODO` lines, keep every heading it already has, never delete or recreate the file.

`## Design Principles` (with `### UI / visual`) and `## Runtime / environments` are read by the team — the TL reads the principles, QA reads `App URL:` and `QA pages:`. Always keep both, even if a value stays `TODO` because it isn't known yet. Structure:

```markdown
# [Project Name] — Architecture

## Overview
[2-3 sentences. What the product does, who it's for, what matters.]

## System Diagram
[One mermaid diagram showing the major components and data flow. Keep it simple.]

## Modules
[One subsection per major component. For each: what it does, its interfaces, key decisions.]

## Boundaries
[What talks to what. API contracts between components. Data flow across boundaries.]

## Security & Cost Protection
[Only MVP must-haves: cost controls, input validation, API key handling, rate limiting. Skip anything that's not a real risk for MVP.]

## Privacy & Compliance
[Only if the product has specific requirements — e.g., kids as users (COPPA), health data (HIPAA). Skip if not applicable.]

## Tech Stack
[Table: Component | Technology | Why (one phrase)]

### Constraints
[Hard constraints: hosting, budget, compliance, allowed dependencies.]

## Design Principles
[Project-specific principles that guide all decisions. 2-4 bullets, no padding.]

### UI / visual
[Visual design principles for UI work. `TODO` if the project has no UI.]

## Runtime / environments
[Read by QA. Keep both lines; `TODO` means unset.]

App URL: [URL QA uses for screenshots and API checks, e.g. http://localhost:3000]
QA pages: [comma-separated paths QA screenshots by default, e.g. /,/about]
```

**What NOT to include:**
- Non-Goals sections
- Future/Post-MVP sections (if something is post-MVP, mention it inline in one sentence, not a whole section)
- Deployment architecture diagrams
- Database schemas (too detailed for this doc)
- API response format details
- Anything you'd label "nice to have"

### Phase 3: Critical review

Spawn a **second, fresh** architect to review the draft — never reuse the one that wrote it, which would be reviewing its own work:

```
Agent(subagent_type="agentic-dev-team:architect", prompt="Invoke the agentic-dev-team:architecture-review skill with the Skill tool, then follow its instructions to review architecture.md in the working directory. Post your findings as a comment on the System design issue #N and return them as your final message. Do not write an implementation spec.")
```

This uses the architect agent but scoped to the review skill — skipping the irrelevant spec output. Substitute the real issue number for `#N`. If the agent's final message comes back empty, read the findings from the issue comment rather than re-running the review. The reviewer gets the file, not the drafting conversation: if the doc only makes sense to someone who sat through discovery, that is a finding.

### Phase 4: Incorporate feedback

Present the review findings to the user. Categorize into:
- **Fix now** — real gaps that will block or break the build
- **Skip** — valid but not MVP-critical, or adds unnecessary complexity

For each finding, include enough context that the user can make an informed decision without reading the full review. Specifically:
- What's missing or wrong (the problem, not just a label)
- Why it matters — what breaks or gets blocked if you don't fix it
- What the fix would be (1-2 sentences)

Don't compress findings into one-liners. The user needs to understand each issue well enough to say yes or no.

Re-spawn the architect to apply the fixes the user agrees with — it owns the file, so you do not edit it yourself. Don't add complexity the user didn't ask for.

### Phase 5: Judge gate, then user review

When the TL ran this skill, hand the doc back for its judge gate before asking the user to sign off — the gate scores the design against **Architect — system design** in `criteria.md`, and a FAIL returns it to the architect. Skipped when `JUDGES` is off, and not applicable when a user ran the skill standalone.

Ask the user to review the final doc. Apply any final changes. Done.

## Notes

- The user may provide external feedback (from colleagues, other reviews, etc.) at any point. Treat it the same way: categorize, get user approval, apply.
- If the user asks to defer something ("leave X for later"), remove it from the doc or mark it as post-MVP in a single inline sentence. Don't create a section for deferred items.
- Research real costs. Don't write "$X/request" without checking. Use WebSearch to verify pricing.
- When comparing technology options, present a concise table with actual numbers, then recommend one. Don't leave the choice open unless the user explicitly wants to decide later.