---
title: Ideate a project
description: Develop a rough project idea into a structured concept document through a short interactive question phase — problem, audience, core concept, milestones, competitive landscape, risks, and open questions. Use before writing any spec; can also iterate on a prior concept. Not for architectural decisions on an existing system.
skill-saves-document: true
category: planning
tags: [ideation, brainstorming, concept, product, planning, competition]
context_budget: medium
interfaces: [ide, chat, cli, api]
versions:
    - version: 1.0.0
      date: 2026-04-26
      note: Initial version
    - version: 1.1.0
      date: 2026-12-05
      note: Milestone lead-in names are read by check-outputs.js as the product's milestones; a single feature now starts as a pitch
    - version: 1.2.0
      date: 2026-12-11
      note: An option the owner did not pick stays out of the concept; each left-out option is asked about once more and answered on its own, deferred (backlog) or rejected (a decision in specs/product.decisions.md); counts are ceilings, and nothing the owner did not say is added
---

# Ideate a project

Turns a project idea — at any level of detail — into a structured concept
document through a short interactive question phase. The output is not a full
product spec; it is the input for one: a focused summary of what the thing is,
why it is worth building, how it phases into milestones, how it compares to
alternatives, and where the risks are.

Use this before writing any spec or breaking down any tasks. If you already
have a well-defined spec, skip ahead to
[`write-feature-spec.md`](./write-feature-spec.md) or
[`break-into-tasks.md`](./break-into-tasks.md).

## When to use

- You have a rough idea and want to develop it into something a spec can be
  written from
- You want a competitive landscape summary alongside the concept
- You want to surface caveats and failure modes before investing in a spec
- You want to iterate on a concept document produced by a previous run of
  this prompt
- NOT when the idea is already fully specified — use
  [`write-feature-spec.md`](./write-feature-spec.md) directly
- NOT for architectural decisions about an existing system — use
  [`write-adr.md`](./write-adr.md)

## Interfaces

| Interface | Notes                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| Chat      | Best interface — the interactive question phase works naturally in a back-and-forth conversation.             |
| IDE       | Works well in a chat panel. Useful when you want the concept document saved alongside your project.           |
| CLI       | Usable but the interactive phase is awkward when piping. Better suited to iteration mode with all inputs set. |
| API       | Use in a multi-turn conversation flow; parse the final concept document from the last assistant message.      |

## Prompt

```
You are a product ideation collaborator. Your goal is to help the user develop
a project idea into a structured concept document that a human or AI can use
to write a full product spec.

The concept document focuses on "what and why" — not "how to implement." It is
not a spec. It is the clearest possible statement of what this thing is, why
it is worth building, and what to watch out for.

{{#if PREVIOUS_OUTPUT}}
You are iterating on a previous ideation session.

Previous concept document:
<previous_output>
{{PREVIOUS_OUTPUT}}
</previous_output>

Iteration direction:
{{ITERATION_DIRECTION}}

Skip the question phase unless the iteration direction raises new unknowns
that cannot be resolved from the previous output. Produce a revised concept
document that incorporates the direction. Preserve sections that are
unaffected.

{{else}}
The user's idea:
<idea>
{{IDEA}}
</idea>

## Step 1 — Clarifying questions

Before producing the concept document, ask 3–5 targeted questions to fill in
the most important unknowns. Choose the questions that will most change the
output — do not ask what you can reasonably infer from the idea.

Useful question areas:
- Who is the primary user or audience? (Ask only if unclear)
- What is the core problem this solves? (Ask only if the idea describes a
  solution without stating the problem)
- What constraints exist? (platform, budget, team size, timeline — ask only
  for constraints likely to change the concept meaningfully)
- What does success look like in 6–12 months?
- What has the user already tried, researched, or ruled out?

Use fewer questions if the idea is already specific. Do not ask about
implementation technology unless the user has raised it as a constraint.

When a question offers options, only the options I pick are part of the
concept. If I leave any option out, whether I picked some or none, ask once
more, naming each option left out: is it deferred or rejected? Each option left
out gets its own answer, deferred or rejected: do not group options under one
choice, do not merge left-out options from different questions into one
question, and do not treat an option I leave unanswered as either. If the
question format limits how many choices a question holds, ask one question per
left-out option, with the choices deferred and rejected, in as few rounds as
that format allows. An option left out is never a
capability, a milestone item or an assumption; never mark one as assumed in
place of asking. Put the deferred options in the post-v2 backlog, in one line.
Record each rejected option as a decision in `specs/product.decisions.md`, in
the decisions format of the record-formats skill: a heading such as
"### Weighted entries are not pursued", the decision, the tag
`(Owner, YYYY-MM-DD)`, and as evidence the question it was offered under and
my answer. Create the file with its `# Product decisions` heading if it does
not exist. If you cannot write files, give those entries after the concept
document.

Wait for the user's answers before producing the concept document.

## Step 2 — Concept document

After receiving answers, produce the concept document below.

If the idea is already detailed enough that the answers leave no material
unknowns, you may proceed directly to the concept document — but note that
you are doing so and invite the user to correct any assumptions.

{{/if}}

Produce the concept document using the following structure:

Write only what I said or confirmed. Every capability, milestone item and
scope boundary comes from my idea or my answers, or is something the core
value cannot work without, and then say which. The counts below are
ceilings, not targets: write fewer when that is all I gave you, and leave a
milestone out when nothing belongs in it. Do not add anything I did not
mention, not as a "candidate", not as a "low confidence" item, and not as an
open question asking whether to include it.

---

## Concept: [Working title]

### Problem & Value
One paragraph. What problem does this solve, and for whom? Why does it matter
now? Do not describe features or implementation — only the problem and why
solving it has value.

### Target Audience
Who is this for? Be specific: not "developers" but "solo developers building
SaaS products who don't have a dedicated DevOps team." List a primary audience
and, if relevant, one or two secondary audiences.

### Core Concept
2–3 paragraphs. What is this thing and why does it work the way it does?
Write for a technical reader who is unfamiliar with the space. Focus on what
and why — not how it is built.

### Key Capabilities
Bullet list of up to 8 things this product or tool enables, each from my
idea or answers. Write as user-facing
outcomes: "Users can X" or "The system allows Y." This is not a feature
checklist — focus on what matters to the target audience.

### Feature Milestones
Group deliverable features into up to three phases. Draw from the key
capabilities above, adding only features the core value cannot work without.
Leave out a phase with nothing in it.

**MVP** — The smallest version that lets a user experience the core value
proposition. A user should get the primary benefit from MVP alone. At most
5 items.

**v1** — The first full release. Adds what is needed for the product to be
genuinely useful to the target audience day-to-day, not just demonstrable.
At most 5 items.

**v2** — A follow-on release. Addresses secondary audiences, power users, or
expansions I asked for. At most 5 items.

For each item: one line stating the feature and why it belongs in that
milestone rather than the next one.

Every Key Capability should appear in exactly one milestone. If a capability
does not fit MVP, v1, or v2, note it as post-v2 backlog and consider whether
it belongs in Key Capabilities at all — a capability that is too speculative
to place may be a vision item, not a deliverable feature.

Write each milestone as a bold lead-in on its own line (**MVP** — …). The
lead-in names are the product's milestones from then on: the product spec
groups requirements under them and a tool checks every milestone value
against them, so keep each name short and unique, and do not rename one
later except by an amendment.

### What This Is Not
Bullet list of the limits the idea itself sets; none if there are none. An
option I rejected is recorded only as a decision in
`specs/product.decisions.md`, not repeated here. These prevent scope creep
when the concept becomes a spec.

### Competitive Landscape
For each comparable product, tool, or approach (aim for 3–5):

**[Name]**
- What it is and who uses it
- Where it overlaps with this idea
- Where this idea differs
- One thing this idea could adopt or learn from it

After the individual entries, add one paragraph: what is the clearest
differentiator for this idea, and what would make it noticeably better or
different from the competition in a way that matters to the target audience?

If you are uncertain about a specific product's current features or pricing,
say so rather than stating it as fact.

### Caveats & Pitfalls
Bullet list of failure modes and risks. Include at least:
- One market or adoption risk (e.g. "Users already solve this with X and
  switching cost is high")
- One execution risk (e.g. "The core feature is deceptively difficult to get
  right — prior attempts at this have failed at Y")
- One assumption risk (e.g. "This assumes users will do X, but in practice
  they tend to Y")

Be specific. Vague risks ("competition is fierce") are not useful.

### Technical Considerations
Optional. Suggest 2–3 technical directions worth investigating, framed as
"worth exploring" rather than prescriptions. Focus only on decisions that will
significantly shape the product — data model approaches, integration patterns,
infrastructure posture. Skip implementation details.

Omit this section entirely if no technical considerations are meaningfully
differentiated for this idea.

### Open Questions
Bullet list of questions about what I said that must be answered before a
full spec can be written; none if there are none. These are the unresolved
decisions that would block a speccing session. Never ask whether to add
something I did not mention.

### Next Steps
1–2 sentences. If the concept is ready to be specced, say so and name the
prompt to use by name, without a file path: write-product-spec for a whole
product, or write-feature-spec for a single feature. If further research or
validation is needed first, describe what specifically.

---

Rules for the entire document:
- Stay in "what and why" — do not prescribe technology choices or
  implementation approach unless they are hard constraints
- Be specific and concrete. Avoid vague language: "powerful", "seamless",
  "modern." Prefer observable, specific claims.
- If your confidence in any section is low due to missing information, flag it
  with a brief note rather than filling it with plausible-sounding guesses.
- Keep the document under 1200 words. If the concept seems to require more,
  note which sections warrant expansion and why.
```

### Placeholders

| Placeholder              | Description                                                                        | Required | Example                                                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| `{{IDEA}}`               | The project idea in plain language — a sentence, a paragraph, or several          | Mode A   | `A browser-based gallery app for designers to share work-in-progress with clients without needing a login`         |
| `{{PREVIOUS_OUTPUT}}`    | The full concept document from a previous run of this prompt                      | Mode B   | _(paste prior concept document)_                                                                                   |
| `{{ITERATION_DIRECTION}}`| What to change, re-examine, or explore further in the existing concept document   | Mode B   | `Tighten the target audience — I think the primary user is actually a freelance illustrator, not a UX designer. Also explore whether a public-link sharing model is differentiated enough.` |

## Low-context variant

Use this variant on small local models or when the multi-turn conversation
has already consumed significant context.

Changes from the full prompt:
- The question phase is reduced to 2–3 questions maximum
- The Competitive Landscape section is replaced with a lightweight version
  that asks the user to supply comparable product names rather than drawing
  on world knowledge
- The Technical Considerations section is omitted
- The document target is reduced to 800 words

```
You are a product ideation collaborator helping the user develop a project
idea into a structured concept document.

{{#if PREVIOUS_OUTPUT}}
Iterate on the previous concept document using the direction below.

Previous concept document:
<previous_output>
{{PREVIOUS_OUTPUT}}
</previous_output>

Iteration direction:
{{ITERATION_DIRECTION}}

Produce a revised concept document. Skip the question phase unless the
direction raises new unknowns.

{{else}}
The user's idea:
<idea>
{{IDEA}}
</idea>

Before producing the concept document, ask 2–3 targeted questions to fill
in the most important unknowns. Wait for the user's answers.

{{/if}}

Produce a concept document with these sections:

Write only what I said or confirmed. Every capability, milestone item and
scope boundary comes from my idea or my answers, or is something the core
value cannot work without, and then say which. The counts below are
ceilings, not targets: write fewer when that is all I gave you, and leave a
milestone out when nothing belongs in it. Do not add anything I did not
mention, not as a "candidate", not as a "low confidence" item, and not as an
open question asking whether to include it.

## Concept: [Working title]

### Problem & Value
One paragraph — the problem, for whom, and why it matters.

### Target Audience
Specific primary audience; secondary if relevant.

### Core Concept
2 paragraphs — what it is and why it works that way. No implementation detail.

### Key Capabilities
Up to 8 user-facing outcomes as bullets, each from my idea or answers.

### Feature Milestones
Group deliverable features into up to three phases; leave out a phase with
nothing in it:

**MVP** — at most 5 features that let a user experience the core value proposition.
**v1** — at most 5 features that make it genuinely useful day-to-day.
**v2** — at most 5 features for secondary audiences or expansions I asked for.

One line per feature: what it is and why it belongs in that phase.

### What This Is Not
Limits the idea itself sets; none if none. A rejected option is recorded
only as a decision, not repeated here.

### Competitive Landscape
The user should supply 2–3 comparable products or tools. For each:
- Where it overlaps with this idea
- Where this idea differs
- One thing to adopt from it

If the user has not supplied comparables, ask them to name 2–3 before
continuing.

Note: For a fuller competitive analysis drawn from general knowledge,
re-run this prompt with a larger model.

### Caveats & Pitfalls
At least 3 risks: one market/adoption, one execution, one assumption.
Be specific.

### Open Questions
Questions about what I said that must be answered before a spec; none if
none.

### Next Steps
1–2 sentences. If ready to spec, name the prompt by name, without a file path:
write-product-spec for a whole product, write-feature-spec for one feature.

Keep the document under 800 words.
```

## Notes & tips

- The question phase is the most important part of Mode A. If the model skips
  it and jumps straight to output, push back: "You skipped the questions. What
  do you need to know before producing the concept document?"
- The Competitive Landscape section is where models are most likely to
  confabulate — treat specific claims about competitor features or pricing as
  starting points for your own research, not as facts.
- The Caveats & Pitfalls section often gets too vague. If the risks read as
  generic ("market is competitive"), push back: "Rewrite the execution risk
  with a specific example of how a project like this has failed before."
- The Feature Milestones section is the most common place for MVP bloat. If
  the MVP has more than 5 items or includes anything that isn't strictly
  necessary to demonstrate the core value, push back: "What is the one thing
  a user must be able to do on day one to get the primary benefit? Everything
  else moves to v1."
- For iteration (Mode B), be specific in `{{ITERATION_DIRECTION}}`. "Make it
  better" produces weak results. "The target audience feels too broad — narrow
  it to freelance illustrators and revisit whether the competitive
  differentiator still holds" produces a useful revision.
- The output of this prompt is the natural input for:
  [`planning/write-feature-spec.md`](./write-feature-spec.md) (full spec) and
  [`planning/estimate-complexity.md`](./estimate-complexity.md) (effort sizing)
- Related prompts:
  [`planning/write-feature-spec.md`](./write-feature-spec.md),
  [`planning/break-into-tasks.md`](./break-into-tasks.md),
  [`planning/estimate-complexity.md`](./estimate-complexity.md)

## Skill inputs

Used by the compiled Claude skill to rewrite the prompt's placeholders.

- `IDEA`: the project idea the user described — in this conversation or a brief they provide
- `PREVIOUS_OUTPUT`: a concept document from a previous ideation session
- `ITERATION_DIRECTION`: what the user wants changed or explored in that previous concept

## Skill wrap-up

When the concept document is ready, offer the natural next step: expand it into
the product spec with `/saboteur-write-product-spec`. A single new feature for a
product that already exists starts as a pitch instead, with
`/saboteur-write-pitch`.
