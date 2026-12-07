---
title: Break a product spec into features
description: Break a reviewed product spec into independently shippable features — each a vertical slice (data, logic, interface) — and write them to planning/index.md, assigning every product requirement and user story to exactly one feature. Use after writing the product spec and before a feature is picked to build.
skill-saves-document: true
category: planning
tags: [features, breakdown, planning, vertical-slice, product, milestones]
context_budget: medium
interfaces: [ide, chat, cli, api]
output-schema: sab.feature-index/1
versions:
    - version: 1.0.0
      date: 2026-06-17
      note: Initial version
    - version: 2.0.0
      date: 2026-12-05
      note: Saboteur document structure — writes planning/index.md entries grouped by area, owning requirements by ID; no value, slice, branch, notes or coverage section
    - version: 2.0.1
      date: 2026-12-07
      note: A planning/questions.md holding only "No open questions." has that line replaced when a question is raised
---

# Break a product spec into features

Takes the product spec produced by
[`write-product-spec.md`](./write-product-spec.md) and divides it into
distinct, independently deliverable features, written to `planning/index.md`.
Each feature is a full vertical slice — everything required to make that
capability work end-to-end, from data to interface — so it can be built,
reviewed, and shipped on its own branch.

The index is the one home of each feature's status and milestone and of which
feature owns which product requirement. Requirements stay where they are
written (`specs/product.md`, a feature's requirements file, or an amendment);
the index cites them by ID and never copies their text. The entry is short on
purpose: what a feature is and why is written later, in its pitch, when the
feature is picked to build.

Use this after `write-product-spec.md`. A feature's pitch, requirements, spec
and task list follow one feature at a time.

## When to use

- You have a reviewed product spec and want to split it into branch-sized
  units of work
- You want each unit to be a vertical slice that delivers end-to-end value,
  not a horizontal layer (e.g. "all the database work")
- New requirements or amendments have landed and the index needs entries for
  what no feature owns yet
- NOT before the product spec is reviewed — slicing a flawed spec propagates
  its errors into every feature
- NOT for one new idea for an existing product — that starts as a pitch with
  a single new index entry

## Interfaces

| Interface | Notes                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| IDE       | Good fit — writes `planning/index.md` in place.                                                      |
| Chat      | Ideal for iterative refinement: "Merge these two features" / "Split this one — it's two slices."    |
| CLI       | Pipe the spec file: `cat specs/product.md \| your-model-cli --prompt break-into-features.md`          |
| API       | Validate with `check-outputs.js --schema sab.feature-index/1 --against` every requirements source.  |

## Prompt

```
Break the following product spec into distinct features and write them to
planning/index.md.

Each feature must be a vertical slice: it includes everything required to
make that capability work end-to-end — data, logic, and interface — so it
can be built, reviewed, and shipped on its own branch and deliver value
without depending on features that have not shipped yet.

Product spec:
<product_spec>
{{PRODUCT_SPEC}}
</product_spec>

Also read, if they exist: planning/index.md (entries already written),
specs/features/*/*.requirements.md and specs/amendments/*.md (requirements
added since the spec), and planning/defects.md, planning/follow-ups.md and
planning/tech-debt.md (open work a feature may take on).

Rules for the feature breakdown:
1. Every product requirement (FR-N) and user story (US-N) — in the product
   spec, a requirements file or an amendment — belongs to exactly one feature.
   A requirement named in a "Supersedes FR-N" line is retired and belongs to
   none. Do not drop requirements and do not duplicate them across features.
2. Each feature must be a vertical slice that delivers observable value on
   its own — not a horizontal layer (e.g. "all the API endpoints" or "the
   database schema" are not features).
3. Prefer features that can ship independently. Where one feature genuinely
   depends on another, state the dependency explicitly and keep it minimal.
4. A feature's milestone is the milestone of the requirements it owns. A
   feature whose requirements span milestones is split, or a question goes to
   planning/questions.md.
5. Cite requirements by ID; never copy or move their text. List IDs one by
   one, never as ranges.
6. If planning/index.md already exists, keep every entry as it is and add
   entries only for requirements no entry owns.
7. Do not invent scope. If a requirement does not fit cleanly into any
   feature, raise a question in planning/questions.md under "## Product"
   rather than inventing a feature for it. If the file holds only "No open questions.", replace that line.

Output format — the whole file:

# Features

## [area-slug]

### [feature-slug]
- Status: planned
- Milestone: [a milestone from the concept, exactly as named, or "chore"]
- Areas: [the area slugs it changes, the first being this heading's, or "none"]
- Summary: [one or two sentences: what the feature is and why. It is what the
  owner chooses from, so it may run longer when two are not enough to choose.
  Name any defect, follow-up or debt entry it takes on by ID.]
- Depends on: [the slugs of features it needs first, or "none"]
- Owns: [every US-N and FR-N it owns, listed one by one]

Rules for the file:
- Area headings are area slugs exactly (## inbox). File each feature once,
  under the first area it changes; the other area headings carry no copy or
  link. A feature that changes no area goes under a final "## No area".
- The feature slug is kebab-case and becomes its folder name,
  specs/features/<slug>/.
- An entry has no value, vertical slice, branch or notes field, and the file
  has no coverage section or build order: a tool checks coverage, and the
  build order follows from "Depends on". No dependency cycles.
- A "- Documents:" line is added later, as the feature's pitch, requirements
  and spec are written; do not add one now.
```

### Placeholders

| Placeholder        | Description                                               | Required | Example                     |
| ------------------ | --------------------------------------------------------- | -------- | --------------------------- |
| `{{PRODUCT_SPEC}}` | The full product spec output from `write-product-spec.md` | Yes      | _(paste `specs/product.md`)_ |

## Low-context variant

Use when the product spec is long or the conversation has already consumed
significant context.

Changes from the full prompt:
- Skips reading the open registers
- Keeps the vertical-slice and one-owner rules — they are the point of this prompt

```
Break this product spec into distinct features in planning/index.md. Each
feature must be a vertical slice that works end-to-end and can ship on its own
branch — not a horizontal layer. Every FR-N and US-N must belong to exactly
one feature; do not invent scope.

Product spec:
<product_spec>
{{PRODUCT_SPEC}}
</product_spec>

Write "# Features", then one "## [area-slug]" heading per area, and under it
one entry per feature filed under its first area:

### [feature-slug]
- Status: planned
- Milestone: [milestone from the concept, or "chore"]
- Areas: [area slugs, or "none"]
- Summary: [one or two sentences: what and why]
- Depends on: [feature slugs, or "none"]
- Owns: [US-N and FR-N IDs, one by one]

Keep existing entries if the file exists. A requirement that fits no feature
becomes a question in planning/questions.md. If the file holds only "No open questions.", replace that line.
```

## Notes & tips

- The defining test of a good feature here is the vertical slice. If a
  "feature" is really a layer — "the data model", "the API", "the UI" — push
  back: "Re-slice these so each feature delivers value end-to-end." Three
  horizontal layers that only deliver value once all three ship are one
  feature, not three.
- Coverage is checked by a tool, not stated in the file. Validate with
  `check-outputs.js --doc planning/index.md --schema sab.feature-index/1
  --against specs/product.md specs/features/*/*.requirements.md
  specs/amendments/*.md`: every live requirement must have exactly one owner,
  and no entry may own a retired one.
- Ownership can move later — a superseded requirement, a split feature — and
  only the index follows it. That is why requirements are cited, never moved:
  an earlier trial that moved requirements into feature documents left dozens
  of references to IDs that no longer lived where they pointed.
- Minimise dependencies. A breakdown where every feature depends on every
  other defeats the purpose (independent branches).
- Common flow: `ideate-project` → `write-product-spec` → `break-into-features`
  (this prompt) → for one feature at a time: `write-pitch` →
  `write-requirements` → `write-feature-spec` → `break-into-tasks`.
- Related prompts:
  [`planning/write-product-spec.md`](./write-product-spec.md),
  [`planning/write-pitch.md`](./write-pitch.md),
  [`planning/write-requirements.md`](./write-requirements.md),
  [`planning/estimate-complexity.md`](./estimate-complexity.md)

## Skill inputs

Used by the compiled Claude skill to rewrite the prompt's placeholders.

- `PRODUCT_SPEC`: the product spec, `specs/product.md`, from this conversation or a file the user references

## Skill wrap-up

After saving the index, offer the next step: pick one feature and write its
pitch with `/saboteur-write-pitch`.
