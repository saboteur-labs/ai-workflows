---
title: Write a feature spec
description: Write a feature's spec, <feature>.spec.md, from its approved pitch and requirements — overview, goals, non-goals, spec requirements (SR-N) naming the product requirements they implement, the area pages it changes, tagged decisions and what is unverified. Questions go to planning/questions.md. Use after the requirements file is approved and before task breakdown. For a whole product, use write-product-spec instead.
skill-saves-document: true
category: planning
tags: [spec, planning, requirements, feature, design-doc]
context_budget: low
interfaces: [ide, chat, cli, api]
output-schema: sab.feature-spec/2
versions:
    - version: 1.0.0
      date: 2026-03-17
      note: Initial version
    - version: 2.0.0
      date: 2026-12-05
      note: Saboteur document structure — built from the pitch and requirements; SR-N requirements naming FRs, Areas changed, tagged Decisions, Unverified; no user stories or open questions in the spec
    - version: 2.0.1
      date: 2026-12-06
      note: The evidence file's full path, specs/features/<feature>/research/spec-evidence.md, so it is not read as the repository root's research/
    - version: 2.0.2
      date: 2026-12-07
      note: Empty questions file — raising a question replaces "No open questions."; answering the last one leaves it, and removes an emptied heading
---

# Write a feature spec

Writes a feature's specification, `specs/features/<feature>/<feature>.spec.md`,
from its approved pitch and requirements. The spec is what the pipeline builds
from: what must be true when the feature is done (its own requirements,
`SR-N`, each naming the product requirements it implements), which area pages
it changes, the decisions that constrain the build, and what nobody has
established yet.

The pitch said what and why; the requirements file said what must be true
for the product. The spec says what this build delivers, without restating
either. Its evidence goes in the feature's own research folder,
`specs/features/<feature>/research/spec-evidence.md`, and its open questions
in `planning/questions.md`. The resulting spec becomes the input
for [`break-into-tasks.md`](./break-into-tasks.md) and the
[`skills/coding/implement-feature/`](../../skills/coding/implement-feature/)
skill.

## When to use

- A feature's pitch and requirements file are approved and the build needs a
  spec
- You want to sanity-check scope before committing to implementation
- NOT before the requirements file is approved — the spec implements the
  requirements, it does not set them
- NOT for a rough idea with no pitch or requirements behind it — use
  [`skills/planning/spec-writer/`](../../skills/planning/spec-writer/) for a
  standalone spec
- NOT for architectural decisions that require evaluating alternatives —
  use [`write-adr.md`](./write-adr.md) instead

## Interfaces

| Interface | Notes                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| IDE       | Good fit — writes the spec into the feature's folder beside its pitch and requirements.                      |
| Chat      | Conversational back-and-forth to refine the spec works well.                                                  |
| CLI       | Pass the pitch and requirements files as context.                                                             |
| API       | Pass the documents programmatically; validate with `check-outputs.js --schema sab.feature-spec/2`.           |

## Prompt

```
Write the feature spec for the feature {{FEATURE}}.

Pitch:
<pitch>
{{PITCH}}
</pitch>

Requirements file, and the product requirements it owns (from its
planning/index.md entry's "Owns" line, read from specs/product.md, its
requirements file, or an amendment):
<requirements>
{{REQUIREMENTS}}
</requirements>

{{#if EXISTING_CONTEXT}}
Additional context:
{{EXISTING_CONTEXT}}
{{/if}}

Produce the spec with these sections, in this order:

# [Feature title]

**Requirements:** [link to <feature>.requirements.md]
**Evidence:** [link to research/spec-evidence.md]

## Overview
One paragraph. What does this build deliver, and for whom? Do not restate the
pitch; link to it where the reader needs the why.

## Goals
Bullet list. What should be true when this feature is complete?
Frame as outcomes, not tasks. Maximum 5 goals.

## Non-goals
Bullet list. What is explicitly out of scope for this feature?
Include at least one item — if nothing is out of scope, the feature
is probably under-specified.

## Spec requirements
Numbered list of specific, testable requirements, numbered from 1 with no
gaps. Each names the product requirements it implements, in brackets:
"SR-1: The Capture box MUST keep its text when the palette opens. [FR-12, FR-14]"
- Use MUST, SHOULD, or MAY (RFC 2119).
- Every product requirement the feature owns is implemented by at least one SR.
- An SR may add detail to an FR, never overrule it. If an owned FR looks
  wrong, raise a question; it is changed only by an amendment.

## Areas changed
Bullet list of the docs/areas/<area>.md pages this feature will change, each
with one line on what changes. "None." if it changes none.

## Out of scope
Bullet list of related work intentionally left out of this feature.

## Decisions
Every settled answer that constrains the build, one bullet each, ending in
its tag and a link to its evidence in research/spec-evidence.md:
"- Capture saves on every keystroke, not on blur. (Gate 5, 2026-12-10) Evidence: research/spec-evidence.md#autosave"
The tag is (Gate n, YYYY-MM-DD), (Checkpoint n, YYYY-MM-DD) or
(Owner, YYYY-MM-DD). "None." if there are none yet.

## Unverified
Short bullet list of what you did not establish — the unknowns an
implementor most needs to see. "None." if there are none.

Rules for the entire document:
- No user stories (link to the requirements file instead), no open
  questions, and no restated pitch or requirements text.
- Raise each open question in planning/questions.md under "## {{FEATURE}}"
  (if the file holds only "No open questions.", replace that line), in this
  form, taking the OQ number from the next-id script in an
  ai-workflows checkout (`node <ai-workflows>/tools/lib/next-id.js OQ --repo .`).
  If you cannot run it (no shell, or no ai-workflows checkout), ask me
  for the next free numbers; never count them yourself.:

  ### OQ-N: [Question]
  - Concerns: [link to the spec]
  - Raised: [where and when, e.g. Gate 5, 2026-12-10]
  - Impact: [which SR this decides]

- Write what you read to reach the spec — files, symbols, prior decisions,
  and what you could not find — in
  `specs/features/<feature>/research/spec-evidence.md`, not here.
- Add the spec's link to the feature's "- Documents:" line in
  planning/index.md.
- Be specific and concrete. Avoid vague language like "improve",
  "enhance", or "better".
- Do not describe implementation details or technology choices unless
  they are constraints given in the pitch, requirements or a decision.
```

### Placeholders

| Placeholder            | Description                                                                                       | Example                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `{{FEATURE}}`          | The feature's slug, as in `planning/index.md`                                                     | `inbox-quick-capture`                           |
| `{{PITCH}}`            | The approved `<feature>.pitch.md`                                                                 | _(paste the pitch)_                             |
| `{{REQUIREMENTS}}`     | The approved `<feature>.requirements.md` plus the text of every product requirement it owns       | _(paste the requirements and owned FR/US text)_ |
| `{{EXISTING_CONTEXT}}` | Optional. Existing behaviour, constraints, or prior decisions. Remove the block if not needed.    | `Capture writes go through the storage queue.`  |

## Low-context variant

This prompt is already `context_budget: low`. No low-context variant is needed
— it is safe for small local models.

If `{{EXISTING_CONTEXT}}` is very large, trim it to the most relevant 2–3
paragraphs before sending, or use a summarization pass first:

```
Summarize the following document in 3 bullet points, focusing on
constraints and decisions relevant to a new feature:

{{LONG_CONTEXT_DOCUMENT}}
```

Then paste the summary as `{{EXISTING_CONTEXT}}`.

## Notes & tips

- The most common failure mode is a spec that is too vague in its
  requirements. If the output says things like "the system should handle
  errors gracefully", push back: "Make SR-4 specific and testable. What exact
  error conditions? What is the expected behavior?"
- The "Non-goals" section is the most valuable section for preventing scope
  creep during implementation.
- A spec is a working document until its feature ships: a requirement that
  changes is edited in place and the decision recorded with its tag. Once the
  feature ships the spec is never amended.
- The output of this prompt is the input for
  [`break-into-tasks.md`](./break-into-tasks.md) (task breakdown) and
  [`skills/coding/implement-feature/`](../../skills/coding/implement-feature/)
  (implementation).
- Related prompts:
  [`planning/write-requirements.md`](./write-requirements.md),
  [`planning/break-into-tasks.md`](./break-into-tasks.md),
  [`planning/write-adr.md`](./write-adr.md)

## Skill inputs

Used by the compiled Claude skill to rewrite the prompt's placeholders.

- `FEATURE`: the feature's slug from `planning/index.md`
- `PITCH`: the feature's approved pitch, `specs/features/<feature>/<feature>.pitch.md`
- `REQUIREMENTS`: the feature's approved requirements file, plus the text of every product requirement its index entry owns
- `EXISTING_CONTEXT`: additional context such as existing behaviour, constraints, or prior decisions

## Skill wrap-up

1. If the spec raised questions, offer to resolve them interactively before
   saving: for each, present 3–5 options with brief pros and cons, and wait for
   the user to choose (they may defer any). For each answer, edit the affected
   SRs in place, add the decision to the spec's Decisions tagged
   `(Owner, YYYY-MM-DD)`, and remove the question from `planning/questions.md`,
   with its heading if it was the last under it; if none remain, leave the
   single line `No open questions.`
2. After the spec is saved, offer the next step: break it into implementation
   tasks with `/saboteur-break-into-tasks`.
