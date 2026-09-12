# Backlog

The backlog is the **human inbox**. Drop raw ideas, feature requests, and bugs here.

It is **not a tracker**. The moment the TL picks an item up it becomes a GitHub issue,
and the issue is the only place state lives. Nothing here has a status.

## How it works

1. **User adds items** to this file — features, bugs, ideas, improvements. Give each
   one an ID: `B1`, `B2`, ...
2. **User picks what to start** — e.g. "start working on B5". Nothing happens until
   you say so
3. **TL creates the GitHub issue** for that item, with acceptance criteria
4. **TL removes the item from this file** and appends a one-line reference under
   `## Converted`
5. **Everything after that happens on the issue** — labels, comments, pipeline state

**The TL never converts items on its own.** It may read this file and remind you what
is sitting here, but it does not start backlog work unprompted. Items can sit here
indefinitely — that is fine, that is what an inbox is for.

Do not record progress, status, or completion here. Use `gh issue list`.

## Format

```markdown
## Priority: High / Medium / Low

### B<n> — [Short title]
[What you want. Be specific about the desired outcome.]

**Notes:** [optional context, constraints, references]
```

IDs are `B1`, `B2`, ... — never reused, never renumbered. `B5` is a backlog item;
`#5` is a GitHub issue. Keep them distinct when talking to the TL.

Acceptance criteria are written by the TL onto the GitHub issue — that is the only
copy the judge reads. If you have hard requirements, put them in **Notes** and the TL
will turn them into acceptance criteria.

---

## Priority: High

<!-- Add high-priority items here -->

## Priority: Medium

<!-- Add medium-priority items here -->

## Priority: Low

<!-- Add low-priority items here -->

---

## Converted

<!-- TL appends `- B<n> [title] → #N` here when an item becomes an issue, then
     deletes the item above. Reference only — not a status list. -->
