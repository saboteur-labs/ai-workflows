---
title: Write a feature's requirements file
description: Write a feature's requirements file, <feature>.requirements.md, from its approved pitch — only the user stories and functional requirements the feature adds, with new product-wide IDs and one provenance line each, plus the decisions settled before approval, and record the new IDs in the feature's planning/index.md entry. Use right after the pitch is approved and before the feature spec.
skill-saves-document: true
category: planning
tags: [requirements, feature, planning, spec]
context_budget: low
interfaces: [ide, chat, cli, api]
output-schema: sab.requirements/1
versions:
    - version: 1.0.0
      date: 2026-12-05
      note: Initial version
    - version: 1.0.1
      date: 2026-12-07
      note: A planning/questions.md holding only "No open questions." has that line replaced when a question is raised
---

# Write a feature's requirements file

Writes `specs/features/<feature>/<feature>.requirements.md` from the feature's
approved pitch. The file holds only what the feature **adds** to the
product's requirements: new user stories and functional requirements, each
with a new product-wide ID and one line saying where it came from, plus the
decisions settled before the file is approved.

It never copies a product requirement and never lists what the feature owns.
Ownership has one home, the feature's entry in `planning/index.md`; this
prompt adds the new IDs to that entry's **Owns** line, and the file links to
the entry. Requirements already in `specs/product.md` stay there.

The requirements file is fixed once approved. A requirement found after
approval becomes a spec requirement, a follow-up, or (when an owned
requirement proves wrong) an amendment.

## When to use

- A feature's pitch is approved and its requirements need writing before the
  spec
- NOT for requirements of the whole product at once — those are in
  `specs/product.md`, from [`write-product-spec.md`](./write-product-spec.md)
- NOT to change an approved requirements file — that is an amendment

## Interfaces

| Interface | Notes                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| IDE       | Good fit — writes the file into the feature's folder and edits its `planning/index.md` entry.               |
| Chat      | Works, but the next free IDs must come from the repository, so a tool that can run the script is needed.   |
| CLI       | Pass the pitch and the feature's index entry as context.                                                    |
| API       | Validate with `check-outputs.js --schema sab.requirements/1`, then the index with its `--against` list.     |

## Prompt

```
Write the requirements file for the feature {{FEATURE}}.

Approved pitch:
<pitch>
{{PITCH}}
</pitch>

The feature's planning/index.md entry, and the text of every product
requirement and user story its "Owns" line lists:
<owned>
{{OWNED_REQUIREMENTS}}
</owned>

{{#if DECISIONS}}
Decisions settled so far for this feature:
{{DECISIONS}}
{{/if}}

Work out what the pitch needs that the owned requirements do not already
state. Only that goes in this file.

# [Feature title]: requirements

**Index entry:** [link to the feature's entry in planning/index.md]
**Pitch:** [link to <feature>.pitch.md]

## User stories
- US-N: As a [user type], I want to [action] so that [outcome].
  Source: [where it came from, e.g. pitch, Key capabilities]

"None added." if the owned stories already cover the pitch.

## Functional requirements
1. FR-N: [specific, testable requirement using MUST, SHOULD or MAY]
   Source: [where it came from, e.g. pitch; owner, Gate 4, 2026-12-09]

"None added." if the owned requirements already cover the pitch.

## Decisions
- [Each answer settled before approval that shaped a requirement, naming the
  requirements it shaped without restating them, ending in its tag]
  (Gate 4, 2026-12-09)

"None." if there are none.

Rules:
- IDs are product-wide and never reused. Take the next free numbers from the
  next-id script in an ai-workflows checkout,
  `node <ai-workflows>/tools/lib/next-id.js FR --count N --repo .` and the
  same with US. If you cannot run it (no shell, or no ai-workflows checkout), ask me
  for the next free numbers; never count them yourself.
- Never copy the text of a product requirement into this file.
- A new requirement that replaces one owned by a feature whose requirements
  are not yet approved names it on its Source line: "Supersedes FR-12".
  Never supersede a requirement of a feature whose requirements are approved.
- Keep each Source line to one line; evidence belongs in research/.
- In the same change, add every new US and FR ID to the feature's
  "- Owns:" line in planning/index.md, one by one, and add this file's link to
  its "- Documents:" line.
- No open questions in this file. Raise each in planning/questions.md under
  "## {{FEATURE}}" (if the file holds only "No open questions.", replace
  that line), as "### OQ-N: [Question]" with "- Concerns:",
  "- Raised:" and "- Impact:" lines, taking the number from next-id.js.
```

### Placeholders

| Placeholder              | Description                                                                         | Required | Example                                       |
| ------------------------ | ----------------------------------------------------------------------------------- | -------- | --------------------------------------------- |
| `{{FEATURE}}`            | The feature's slug, as in `planning/index.md`                                       | Yes      | `inbox-quick-capture`                         |
| `{{PITCH}}`              | The approved `<feature>.pitch.md`                                                   | Yes      | _(paste the pitch)_                           |
| `{{OWNED_REQUIREMENTS}}` | The feature's index entry and the text of each FR and US its **Owns** line lists    | Yes      | _(paste the entry and the owned text)_        |
| `{{DECISIONS}}`          | Optional. Answers already settled for this feature, with their tags                 | No       | `Capture works offline. (Gate 3, 2026-12-08)` |

## Low-context variant

This prompt is already `context_budget: low`. No low-context variant is needed.

## Notes & tips

- A short file is the common case. Most of a feature's scope was assigned to
  it from `product.md` at breakdown; the file holds only what the pitch adds.
- Validate the index afterwards, not just this file: the new IDs must be owned
  by exactly one entry. `check-outputs.js --doc planning/index.md --schema
  sab.feature-index/1 --against specs/product.md
  specs/features/*/*.requirements.md specs/amendments/*.md`.
- Related prompts:
  [`planning/write-pitch.md`](./write-pitch.md),
  [`planning/write-feature-spec.md`](./write-feature-spec.md),
  [`planning/break-into-features.md`](./break-into-features.md)

## Skill inputs

Used by the compiled Claude skill to rewrite the prompt's placeholders.

- `FEATURE`: the feature's slug from `planning/index.md`
- `PITCH`: the feature's approved pitch, `specs/features/<feature>/<feature>.pitch.md`
- `OWNED_REQUIREMENTS`: the feature's `planning/index.md` entry and the text of each requirement and user story it owns, read from `specs/product.md`, other requirements files and amendments
- `DECISIONS`: decisions already settled for this feature

## Skill wrap-up

After the file is saved and the index updated, ask the user to approve the
requirements as written; they are fixed once approved. Then offer the next
step: write the feature spec with `/saboteur-write-feature-spec`.
