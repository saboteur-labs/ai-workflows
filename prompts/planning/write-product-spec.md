---
title: Write a product spec from a concept document
description: Expand a structured concept document into the product spec, specs/product.md — every milestone's user stories and functional requirements with product-wide IDs, user personas and constraints, with open questions raised in planning/questions.md. Use after ideate-project and before breaking the product into features. For a single feature, use write-feature-spec instead.
skill-saves-document: true
category: planning
tags: [spec, planning, requirements, product, milestones, design-doc]
context_budget: medium
interfaces: [ide, chat, cli, api]
output-schema: sab.product-spec/2
versions:
    - version: 1.0.0
      date: 2026-04-26
      note: Initial version
    - version: 2.0.0
      date: 2026-12-05
      note: Saboteur document structure — specs/product.md covering every milestone, no milestone scope, questions in planning/questions.md, product-wide IDs, one provenance line per requirement
    - version: 2.0.1
      date: 2026-12-07
      note: Empty questions file — raising a question replaces "No open questions."; answering the last one leaves it, and removes an emptied heading
    - version: 2.0.2
      date: 2026-12-11
      note: A concept capability marked assumed or not confirmed goes to Out of Scope (Deferred), not into requirements
---

# Write a product spec from a concept document

Expands a concept document produced by
[`ideate-project.md`](./ideate-project.md) into the product spec,
`specs/product.md`: user stories and functional requirements for every
milestone the concept sets, user personas, and constraints derived from the
concept's caveats. Questions the spec raises go to `planning/questions.md`,
not into the spec.

The concept document has already defined the "what and why." This prompt
derives the "what specifically" from it: testable requirements grouped by
milestone, with non-goals and deferred work made explicit. The product spec is
fixed once approved, so it carries no open questions or ownership, as the
Saboteur document structure sets out.

Use this immediately after `ideate-project.md` and before
[`break-into-features.md`](./break-into-features.md). If you only need to
spec a single feature rather than a full product, use
[`write-feature-spec.md`](./write-feature-spec.md) instead.

## When to use

- You have a concept document from `ideate-project.md` and are ready to write
  a formal spec
- You want requirements organized by milestone (MVP / v1 / v2) rather than a
  flat list
- NOT before the concept document is reviewed — speccing an unreviewed concept
  propagates its assumptions into requirements
- NOT for a single feature with no milestone structure — use
  [`write-feature-spec.md`](./write-feature-spec.md)
- NOT when the concept's Open Questions are still unresolved in a way that
  would block core requirements — resolve them first or the spec will be
  riddled with blockers

## Interfaces

| Interface | Notes                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------ |
| IDE       | Good fit — produce the spec file directly in the project and link it from the concept document.                    |
| Chat      | Works well for iterative refinement of individual sections after the initial draft.                                |
| CLI       | Pipe the concept document via stdin: `cat concept.md \| your-model-cli --prompt write-product-spec.md`            |
| API       | Pass the concept document as a variable; validate the result with `check-outputs.js --schema sab.product-spec/2`.  |

## Prompt

```
You are a product spec writer. Your input is a structured concept document
produced by the ideate-project prompt. Your goal is to expand it into the
product spec, specs/product.md — the record of what the product was approved
to be, which a team designs, estimates, and builds from.

The concept document has already defined the "what and why." Your job is to
derive specific, testable functional requirements from it and group them by
milestone. Do not add capabilities that were not in the concept document — if
something seems missing, raise it as a question (see "Questions" below).

Concept document:
<concept_document>
{{CONCEPT_DOCUMENT}}
</concept_document>

Cover every milestone the concept sets (its Feature Milestones lead-ins, as
changed by any approved amendments in specs/amendments/). Never scope the
spec to some of them: narrowing work to one milestone happens later, when the
product is broken into features.

Produce the spec using the following structure:

---

# Product Spec: [Title from concept document]

**Status:** Draft
**Source concept:** [link to specs/concept.md]
**Decisions:** [link to specs/product.decisions.md]

## Overview
One paragraph. What is this product and what problem does it solve?
Synthesise the concept document's Problem & Value and Core Concept sections.
Do not add new information.

## Goals
Bullet list of 4–6 outcomes. Each goal must be verifiable, not a task.
Frame as "A [user type] can [do X]" or "The product achieves [Y]."
Derive from the concept's Key Capabilities and value proposition.

## Non-goals
Bullet list of explicit exclusions. Draw from the concept's "What This Is
Not" section.

## Users
For each user type from the concept's Target Audience:

**[User type]**
[One sentence: who they are and their relationship to the product]
**Key need:** [The problem this product solves for them]
**Success looks like:** [How they know the product is working]

## User Stories

Group by milestone, under a heading per milestone, using the concept's
milestone names exactly:

### [Milestone name]
Derive 1–2 stories per Key Capability. Prefix each with a product-wide ID:

- US-1: As a [user type], I want to [action] so that [outcome].

## Functional Requirements

### [Milestone name] Requirements
Numbered list of specific, testable requirements, each prefixed with a
product-wide ID, one group per milestone.
- Each requirement must be independently verifiable.
- Use MUST, SHOULD, or MAY (RFC 2119).
- Map each requirement to a user story: e.g., "FR-4: Users MUST be able to X. [US-3]"
- Do not include implementation details.
- Follow each requirement with one indented line saying where it came from,
  without restating evidence: "   Source: concept, Key Capabilities." or
  "   Source: owner, Gate 1, 2026-11-09."

## Constraints
Bullet list of hard constraints the implementation must respect. Derive from:
- Caveats & Pitfalls in the concept (adoption risks that constrain the
  product's behaviour or defaults)
- Technical Considerations in the concept (as constraints, not prescriptions)
- Any platform, accessibility, or integration constraints stated in user
  stories

## Out of Scope (Deferred)
Bullet list of capabilities from the concept document that no milestone
covers, each with one line on why. A capability the concept marks as assumed
or not confirmed is not a requirement: list it here, not under a milestone.

---

IDs:
- US-N and FR-N are product IDs, numbered across the whole product and never
  reused. In a new product, number each from 1. If the repository already has
  numbered requirements or stories (in git history too), take the next free
  numbers from the next-id script in an ai-workflows checkout
  (`node <ai-workflows>/tools/lib/next-id.js FR --count N --repo .`) rather
  than counting yourself. If you cannot run it (no shell, or no ai-workflows checkout), ask me
  for the next free numbers; never count them yourself.

Questions:
- The spec holds no open questions. Raise each in planning/questions.md
  under "## Product" (if the file holds only "No open questions.", replace
  that line), in this form, taking OQ numbers the same way:

  ### OQ-N: [Question]
  - Concerns: [link to specs/product.md]
  - Raised: [where and when, e.g. Gate 1, 2026-11-09]
  - Impact: [which requirement(s) or section this decides]

- Carry over the concept's unresolved Open Questions there too.
- If a question would make a requirement unwritable, write the requirement as
  far as it can be written and name the question in its Source line.

Rules for the entire spec:
- Every functional requirement must be testable. "The system should be
  responsive" is not a requirement. "The dashboard MUST load within 2 seconds
  on a 10 Mbps connection" is.
- Derive everything from the concept document. If a requirement is not
  supported by the concept, raise a question instead of inventing scope.
- Keep provenance to one line per requirement; evidence belongs in
  specs/research/.
```

### Placeholders

| Placeholder            | Description                                                                | Required | Example                                                    |
| ---------------------- | -------------------------------------------------------------------------- | -------- | ---------------------------------------------------------- |
| `{{CONCEPT_DOCUMENT}}` | The full concept document output from `ideate-project.md`                 | Yes      | _(paste full concept document)_                            |


## Low-context variant

Use when the concept document is long or the conversation has already
consumed significant context.

Changes from the full prompt:
- The Users section is reduced to one line per user type
- Requirement-to-story mapping is omitted

```
You are a product spec writer. Expand the following concept document into
specs/product.md, with testable requirements for every milestone the concept
sets. Do not add capabilities that are not in the concept document.

Concept document:
<concept_document>
{{CONCEPT_DOCUMENT}}
</concept_document>

Produce the spec with these sections:

# Product Spec: [Title]

**Status:** Draft
**Source concept:** [link]
**Decisions:** [link to specs/product.decisions.md]

## Overview
One paragraph — what it is and what problem it solves.

## Goals
4–6 verifiable outcomes, not tasks.

## Non-goals
From "What This Is Not" in the concept.

## Users
One line per user type: who they are and their key need.

## User Stories
One "### [Milestone]" heading per milestone, then
"- US-N: As a [user], I want to [action] so that [outcome]."

## Functional Requirements
One "### [Milestone] Requirements" heading per milestone, then numbered,
testable "FR-N:" requirements using MUST / SHOULD / MAY, each followed by an
indented one-line "Source:".

## Constraints
Hard constraints derived from the concept's Caveats & Pitfalls and
Technical Considerations.

## Out of Scope (Deferred)
Capabilities no milestone covers. A capability the concept marks as assumed
or not confirmed is not a requirement: list it here, not under a milestone.

Raise questions in planning/questions.md under "## Product" as
"### OQ-N: [Question]" with "- Concerns:", "- Raised:" and "- Impact:"
lines, never in the spec. If the file holds only "No open questions.", replace that line. Take FR, US and OQ numbers from next-id.js when the
repository already has some (or ask me for them if you cannot run it);
otherwise start at 1.
```

## Notes & tips

- If the concept document has open questions that block core requirements,
  resolve them before running this prompt. Unresolved ones land in
  `planning/questions.md`, and each answer is recorded in
  `specs/product.decisions.md` before the spec is approved.
- The Constraints section is frequently skipped in specs written from scratch.
  Since the concept document's Caveats & Pitfalls feed directly into it,
  review that section when reviewing the spec: each caveat should appear
  either as a constraint, a non-goal, or an open question.
- The spec always covers every milestone. Narrowing to one milestone is done
  at breakdown, where each feature takes the milestone of the requirements it
  owns. Requirements found later never go into `product.md`: they go in a
  feature's requirements file, or an amendment.
- The word limit is a forcing function, not a formatting rule. If the spec
  runs long, it usually means either the scope is too large or requirements
  are being written at the wrong level of detail (too much implementation
  detail, or conversely too abstract to be testable).
- The output of this prompt is the input for
  [`planning/break-into-features.md`](./break-into-features.md), which writes
  `planning/index.md` and assigns every requirement to one feature.
- Related prompts:
  [`planning/ideate-project.md`](./ideate-project.md),
  [`planning/write-feature-spec.md`](./write-feature-spec.md),
  [`planning/break-into-features.md`](./break-into-features.md),
  [`planning/break-into-tasks.md`](./break-into-tasks.md),
  [`planning/estimate-complexity.md`](./estimate-complexity.md)

## Skill inputs

Used by the compiled Claude skill to rewrite the prompt's placeholders.

- `CONCEPT_DOCUMENT`: the concept document from this conversation or a file the user references

## Skill wrap-up

1. If the spec raised questions that block core requirements, offer to resolve
   them interactively before saving: for each, present 3–5 options with brief
   pros and cons, and wait for the user to choose (they may defer any). For
   each answer, edit the affected requirements in place, record the decision in
   `specs/product.decisions.md` tagged `(Owner, YYYY-MM-DD)`, point each
   requirement's Source line at it, and remove the question from
   `planning/questions.md`, with its heading if it was the last under it; if
   none remain, leave the single line `No open questions.`
2. After the spec is saved, offer the next step: break the product into
   features with `/saboteur-break-into-features`.
