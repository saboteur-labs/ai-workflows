---
title: Write a feature pitch
description: Write a feature's pitch, <feature>.pitch.md, with the owner through a short interactive question phase — the problem and its value, who it is for, the core idea, its key capabilities, and what it is not, with no requirements. Use when a feature is picked to build, or to start a new idea for an existing product, before its requirements are written.
skill-saves-document: true
category: planning
tags: [pitch, feature, planning, concept, product]
context_budget: low
interfaces: [ide, chat, cli, api]
output-schema: sab.pitch/1
versions:
    - version: 1.0.0
      date: 2026-12-05
      note: Initial version
    - version: 1.0.1
      date: 2026-12-07
      note: A planning/questions.md holding only "No open questions." has that line replaced when a question is raised
---

# Write a feature pitch

Writes a feature's pitch, `specs/features/<feature>/<feature>.pitch.md`, with
the owner. A pitch is a small concept for one feature: the problem and its
value, who it is for, the core idea, its key capabilities, and what it is
not. It holds no requirements and no implementation design. It is what the
owner reads to decide whether the feature is worth building, so it is written
with the owner rather than generated, through a short question phase like
[`ideate-project.md`](./ideate-project.md)'s.

A feature's pitch and requirements mirror the product's concept and product
spec: the pitch says what and why, and
[`write-requirements.md`](./write-requirements.md) then states what must be
true. The pitch is fixed once approved.

## When to use

- A feature has been picked from `planning/index.md` to build next
- You have a new idea for a product that already has a concept and product
  spec — the idea starts as a pitch and a new index entry
- NOT for a whole new product — use [`ideate-project.md`](./ideate-project.md)
- NOT to change an approved pitch — a change is a new decision or a new
  feature, never an edit

## Interfaces

| Interface | Notes                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------- |
| IDE       | Good fit — the question phase happens in chat and the pitch is saved into the feature's folder. |
| Chat      | Cleanest interface; the question phase needs the owner's answers.                               |
| CLI       | Works only interactively: the prompt stops for answers before it writes.                        |
| API       | Supply the owner's answers in `{{OWNER_NOTES}}` to skip the question phase.                     |

## Prompt

```
You are writing a feature pitch with the product's owner. A pitch is a small
concept for one feature: what it is and why it is worth building. It is not
a spec and holds no requirements.

The feature:
<feature>
{{FEATURE}}
</feature>

Product context — the concept, the product spec, and the feature's entry in
planning/index.md if it has one:
<context>
{{PRODUCT_CONTEXT}}
</context>

{{#if OWNER_NOTES}}
The owner's answers so far:
<owner_notes>
{{OWNER_NOTES}}
</owner_notes>
{{/if}}

## Step 1 — Questions for the owner

Ask 2–4 targeted questions that would most change the pitch. Do not ask what
the index entry, concept or product spec already answers. Useful areas: the
problem as the owner sees it, who it is for if that is narrower than the
product's users, what would make it not worth building, and what it must
not become. Wait for the answers. If the owner's answers already leave no
material unknowns, say so and go to Step 2.

## Step 2 — The pitch

# [Feature title]: pitch

**Index entry:** [link to the feature's entry in planning/index.md]

## Problem and value
Two to four sentences: the problem this feature solves and why solving it is
worth the work now.

## Who it is for
Which users, from the product spec's Users, and what changes for them.

## Core idea
One paragraph: what the feature is, in the owner's terms.

## Key capabilities
Bullet list of what a user will be able to do, one line each, at most seven.

## What it is not
Bullet list of at least one thing a reader might assume is included but is
not.

Rules for the pitch:
- No requirements: never write MUST, SHOULD or MAY, and never cite FR-N or
  US-N IDs. What must be true belongs in the requirements file that follows.
- No implementation design.
- Keep it under 400 words.
- If the feature has no planning/index.md entry yet (a new idea), add one in
  the same change, under the area it changes, with "- Status: planned", its
  milestone, areas, a one- or two-sentence summary, "- Depends on:" and
  "- Owns: none yet".
- Add the pitch's link to the entry's "- Documents:" line, and set its
  "- Status:" to "in progress": a pitch is written when the feature is picked
  to build.
- Raise questions you could not settle in planning/questions.md under
  "## [feature-slug]" (if the file holds only "No open questions.", replace
  that line), as "### OQ-N: [Question]" with "- Concerns:",
  "- Raised:" and "- Impact:" lines, taking the number from the next-id
  script in an ai-workflows checkout
  (`node <ai-workflows>/tools/lib/next-id.js OQ --repo .`). If you cannot run it (no shell, or no ai-workflows checkout), ask me
  for the next free numbers; never count them yourself.
```

### Placeholders

| Placeholder           | Description                                                                         | Required | Example                                          |
| --------------------- | ----------------------------------------------------------------------------------- | -------- | ------------------------------------------------ |
| `{{FEATURE}}`         | The feature's slug and index entry, or the new idea in plain language                | Yes      | `inbox-quick-capture`                            |
| `{{PRODUCT_CONTEXT}}` | `specs/concept.md`, `specs/product.md`, and the feature's `planning/index.md` entry | Yes      | _(paste or reference the files)_                 |
| `{{OWNER_NOTES}}`     | Optional. The owner's answers, to skip the question phase                            | No       | `For writers who capture on their phone first.`  |

## Low-context variant

This prompt is already `context_budget: low`. No low-context variant is needed.
If the product spec is long, pass only its Overview, Users and the
requirements the feature owns as `{{PRODUCT_CONTEXT}}`.

## Notes & tips

- The question phase is the point. A pitch the owner did not shape is a
  generated summary, and the owner reads it as one.
- If the owner's answers start stating requirements ("it must sync within a
  second"), keep them: they go into the requirements file next, not the pitch.
- The pitch's "What it is not" is the feature's scope fence; the spec's
  Non-goals later grow from it.
- Related prompts:
  [`planning/break-into-features.md`](./break-into-features.md),
  [`planning/write-requirements.md`](./write-requirements.md),
  [`planning/ideate-project.md`](./ideate-project.md)

## Skill inputs

Used by the compiled Claude skill to rewrite the prompt's placeholders.

- `FEATURE`: the feature picked from `planning/index.md`, or the new idea the user described
- `PRODUCT_CONTEXT`: `specs/concept.md`, `specs/product.md` and the feature's `planning/index.md` entry, read from the repository
- `OWNER_NOTES`: answers the user has already given about this feature

## Skill wrap-up

After the pitch is saved, ask the user to approve it as written; it is fixed
once approved. Then offer the next step: write the feature's requirements file
with `/saboteur-write-requirements`.
