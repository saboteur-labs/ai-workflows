---
name: record-formats
description: >
    The formats of the Saboteur document structure's shared records — open
    questions in planning/questions.md and product decisions in
    specs/product.decisions.md — and how to take their IDs. Use this skill
    whenever you raise, answer or remove an open question, record a decision,
    or need the next free ID for a requirement, story, question or register
    entry, inside a saboteur-ship run or outside one.
license: MIT
compatibility: >
    Taking IDs needs Node.js, git and a checkout of the ai-workflows
    repository, to run its tools/lib/next-id.js against the product's
    repository. Without them, ask the user for the next free numbers.
metadata:
    author: saboteur-labs
    version: "1.2"
    context-budget: low
    interfaces: ide, chat, cli, api
    output-schemas: sab.questions/1, sab.decisions/1
---

# record-formats

The Saboteur document structure keeps some records outside any one feature's
documents: every open question, product-wide, in `planning/questions.md`, and
product-level decisions in `specs/product.decisions.md`. Several writers add
to them, so each has one format, given here, and a schema that checks it.

Write entries exactly in these formats. A field left out, renamed or written
as `**Label:**` instead of `- Label:` fails validation.

## Taking IDs

`FR`, `US` and `OQ` (and the register IDs `D`, `FU`, `TD`, `RM`) are numbered
across the whole product and never reused. Closed entries leave their files,
so the next free number is one above the highest used anywhere in the
repository, including git history. Never count it yourself; run the next-id
script from your ai-workflows checkout, in the product's repository:

```sh
node <ai-workflows>/tools/lib/next-id.js OQ --count 3 --repo .
```

It prints that many free numbers, one per line. If you cannot run it (no
shell, or no ai-workflows checkout), ask the user for the next free numbers. Take all the IDs a change
needs in one call, while no other writer is taking IDs: two writers running at
once would be handed the same number.

## Questions format

`planning/questions.md` holds every open question, under `## Product` or
under a heading for the feature that raised it (its slug). A resolved
question is removed in the same change that records its answer (see
[Answering a question](#answering-a-question)).

When the last open question leaves, the file keeps one line,
`No open questions.`, so it stays at its path and says so. Whoever raises the
next question replaces that line with the `# Open questions` heading, the
question's heading and its entry.

```markdown
# Open questions

## Product

### OQ-12: Does capture work offline?
- Concerns: [product.md](../specs/product.md)
- Raised: Gate 1, 2026-11-09
- Impact: decides whether FR-14 needs a local queue

## inbox-quick-capture

### OQ-188: Should Capture accept images on web?
- Concerns: [inbox-quick-capture.spec.md](../specs/features/inbox-quick-capture/inbox-quick-capture.spec.md)
- Raised: Gate 5, 2026-11-09
- Impact: decides whether SR-4 includes a file picker
```

- **Concerns** links the document the question is about.
- **Raised** is where and when, in the decision tag form without
  parentheses: `Gate n, YYYY-MM-DD`, `Checkpoint n, YYYY-MM-DD`, or
  `Owner, YYYY-MM-DD` outside any gate.
- **Impact** names what the answer decides, by ID where there is one.
- The question's text is its heading. Nothing else goes in the entry.

Validate: `check-outputs.js --doc planning/questions.md --schema sab.questions/1`.

## Decisions format

`specs/product.decisions.md` holds product-level decisions that do not shape
the architecture. A decision that shapes the architecture is an ADR; one
settled by a feature goes in that feature's spec (or its requirements file,
before the spec exists).

```markdown
# Product decisions

### Capture works offline
- Decision: Captures are queued on the device and sent when a connection returns.
- Tag: (Gate 1, 2026-11-09)
- Evidence: The concept's Target Audience writes on trains (concept.md, Target Audience); no server-side alternative was proposed.
- Answers: OQ-12

### Cancelling a stuck capture is not pursued
- Decision: A capture that never settles is left to the retry queue; no cancel control is added.
- Tag: (Gate 2, 2026-11-20)
- Evidence: No stuck captures were reported in the four weeks since android-share-capture shipped (defects.md history).
- Closes: FU-3
```

- **Decision** is the resolution, in one or two sentences.
- **Tag** is where and when it was settled: `(Gate n, YYYY-MM-DD)`,
  `(Checkpoint n, YYYY-MM-DD)` or `(Owner, YYYY-MM-DD)`.
- **Evidence** is what it rests on, in full: this file holds its own evidence.
- **Answers** (optional) names the question it answered.
- **Closes** (optional) names a register entry closed without work, or a
  feature dropped, by its ID or slug: `- Closes: FU-3`.

Validate: `check-outputs.js --doc specs/product.decisions.md --schema sab.decisions/1`.

## Answering a question

In one change:

1. Write the decision where it belongs: `specs/product.decisions.md` for a
   product-level answer, the feature spec's Decisions (or its requirements
   file's, before the spec exists) for a feature answer, or an ADR for an
   architectural one.
2. If the answer changes a requirement whose record is not yet approved, edit
   the requirement in place and point its Source line at the decision. If it
   adds a requirement, add it with the next free ID. A record that is already
   approved is never edited; the change becomes an amendment.
3. Remove the question's entry from `planning/questions.md`. If it was the
   last question under its heading — `## Product` or a feature's — remove the
   heading too: the answers now live in their decisions. Whoever next raises a
   question there adds the heading back. If it was the last question in the
   file, leave the single line `No open questions.`

During a saboteur-ship run only triage removes questions. Outside a run,
whoever records the answer does.
