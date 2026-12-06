---
title: Break a spec into tasks
description: Break a reviewed feature spec, product spec, or single feature into a prioritised, estimated implementation task list — each task executable in one focused session with a clear done condition. Use after a spec is written or after break-into-features, and before implementation begins.
skill-saves-document: true
category: planning
tags: [tasks, breakdown, planning, estimation, sprint, kanban]
context_budget: low
interfaces: [ide, chat, cli, api]
output-schema: sab.tasks/2
versions:
    - version: 1.0.0
      date: 2026-03-17
      note: Initial version
    - version: 1.1.0
      date: 2026-11-10
      note: Require concrete file paths and per-task result files; keep dependency chains short
    - version: 1.2.0
      date: 2026-11-20
      note: Done conditions for user-facing tasks name the project's target surfaces
    - version: 2.0.0
      date: 2026-12-05
      note: Saboteur document structure — the task list is <feature>.tasks.md beside its spec, scoped to the spec's SR-N requirements, with per-task results in research/experiments/
    - version: 2.0.1
      date: 2026-12-06
      note: Files paths in backticks, the only form the task graph reads
---

# Break a spec into tasks

Takes a spec — a feature spec, a product spec, or a single feature from
[`break-into-features.md`](./break-into-features.md) — and produces a
prioritised, estimated task list where each task is independently executable
in a single AI session or developer work block. The output is the input for
sequential `implement-feature` skill sessions.

Use this once the spec is reviewed and before any implementation begins,
whether the input is a whole spec or one sliced-out feature. A well-decomposed
task list is what makes a multi-session implementation pipeline reliable —
each task has a clear input, output, and done condition.

## When to use

- You have a reviewed spec or feature and are ready to plan implementation
- You want to estimate effort before committing to a feature
- You're setting up a multi-session implementation pipeline
- NOT before the spec is reviewed — decomposing a flawed spec produces a
  flawed task list that propagates errors into implementation
- NOT for tasks so small they don't need decomposition (a single function
  change doesn't need a task list)

## Interfaces

| Interface | Notes                                                                                        |
| --------- | -------------------------------------------------------------------------------------------- |
| IDE       | Good fit — paste the spec and get a task list you can track in a project file.               |
| Chat      | Ideal for iterative refinement: "Make task 3 more specific" / "Split task 5 into two tasks." |
| CLI       | Pipe the spec file: `cat spec.md \| your-model-cli --prompt break-into-tasks.md`             |
| API       | Use for automated pipeline setup. Parse the task list for downstream session orchestration.  |

## Prompt

```
Break the following feature spec into an implementation task list.

Spec:
{{SPEC}}

Granularity: {{GRANULARITY}}

Rules for each task:
1. Each task must be executable in a single focused session — one concern,
   one area of the codebase, one logical unit of work.
2. Each task must have a clear done condition: a specific, verifiable state
   that is unambiguously true or false.
3. Tasks must be ordered by dependency — a task that depends on another
   comes after it.
4. Do not create tasks for things outside the spec's requirements (its SR-N
   list, or a product spec's FR-N list). Non-goals stay non-goals.
5. List concrete file paths under Files, never a bare directory. A directory
   entry overlaps every file beneath it, so every task touching that directory
   is forced to run one at a time. Write each path in backticks: the task
   graph reads only backticked paths, so an unquoted one is invisible to
   conflict detection.
6. Do not list one shared log or notebook file (an experiments log, a
   verification record) in the Files of tasks that do not depend on each other.
   Have each task record its results in its own file instead, e.g.
   `research/experiments/task-7.md` in the feature's folder. Two tasks editing one file cannot run at the same
   time, even when the file only collects results.
7. Depend only on what a task actually needs. If task B needs only the types or
   signatures task A defines, split out a small interface task both depend on,
   so A and B can run in parallel. Keep the critical path short.
8. If the project lists target surfaces (environments such as phone width,
   dark mode, an insecure origin, a hosted deployment or a packaged app), the
   done condition of every task that changes what a user sees or does, or
   the path a surface depends on, names each listed surface where its
   behaviour can differ, by the name the project gives it, and how that is
   checked through the real thing: real layout in a browser at that size, the
   real editor component, the real origin, the real services. A unit test
   against a mock of that environment does not satisfy it. Where a surface
   can only be checked on hardware, say so in the done condition so the check
   is planned, not skipped.

Output format — one entry per task:

### Task N: [short title]
**What:** [one sentence — what this task produces]
**Files:** [each path in backticks, e.g. `src/a.js`, `test/a.test.js`; or "TBD if unknown"]
**Done when:** [specific, verifiable condition]
**Depends on:** [task numbers this task requires, or "none"]
**Estimate:** [your estimate for this task, in the granularity unit given above]
**Notes:** [assumptions, risks, or implementation hints. Omit if none.]
**Done:** [ ] — check off when the task is complete

After the task list, add:

## Summary
- Total tasks: N
- Total estimated effort: [sum]
- Critical path: [the sequence of dependent tasks that determines minimum
  elapsed time, e.g. "Tasks 1 → 3 → 5 → 6"]
- Risks: [any tasks with high uncertainty or dependency risk]

{{#if OUTPUT_PATH}}
When the task list is complete, write it to: {{OUTPUT_PATH}}
{{else}}
When the task list is complete, do not save it to a default or assumed
location. First ask me where to write it — the directory and filename — and
wait for my answer before writing the file.
{{/if}}
```

### Placeholders

| Placeholder       | Description                           | Example                                                                                      |
| ----------------- | ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `{{SPEC}}`        | The feature spec to decompose         | _(paste spec contents)_                                                                      |
| `{{GRANULARITY}}` | Desired task size and estimation unit | `half-day tasks, estimated in hours`, `story points (1/2/3/5/8)`, `T-shirt sizes (S/M/L/XL)` |
| `{{OUTPUT_PATH}}` | Optional. Where to write the task list. Omit to be asked before the file is saved. | `docs/planning/export-csv.tasks.md`                          |


## Low-context variant

This prompt is already `context_budget: low`. If the spec is very long
(over ~600 words), summarise it first:

```
Summarise this spec as a bullet list of functional requirements only,
maximum 15 bullets:

{{SPEC}}
```

Then use the summary as `{{SPEC}}` in the main prompt.

## Notes & tips

- Set `{{OUTPUT_PATH}}` when you know where the task list should be saved.
  Leave it unset and the model will ask before writing, so the document never
  lands in an unexpected directory. In a pure CLI/API run with no interaction,
  always set it explicitly.
- The "Done when" condition is the most important field. If the model
  produces vague done conditions ("the feature works correctly"), push back:
  "Rewrite the done condition for task 3 as a specific, verifiable state."
- For tasks that touch shared infrastructure (database schema, auth
  middleware), list them first — they are usually on the critical path.
- If the task list has more than ~10 tasks, the feature may be too large
  for one implementation cycle. Consider splitting the spec into a
  smaller first iteration and a deferred iteration.
- The task list is the natural input for a `human-in-the-loop` review gate
  before implementation begins. Reorder or split tasks at this point — it's
  cheaper than discovering the wrong order mid-implementation.
- The input here is usually one feature's spec,
  `specs/features/<feature>/<feature>.spec.md`; the task list is saved beside
  it as `<feature>.tasks.md`. Running it per feature gives you one task list
  (and one branch) per feature.
- Related prompts:
  [`planning/write-feature-spec.md`](./write-feature-spec.md),
  [`planning/break-into-features.md`](./break-into-features.md),
  [`planning/estimate-complexity.md`](./estimate-complexity.md),
  [`agent-orchestration/decompose-task.md`](../agent-orchestration/decompose-task.md)
- Related skills:
  [`skills/coding/implement-feature/`](../../skills/coding/implement-feature/)

## Skill inputs

Used by the compiled Claude skill to rewrite the prompt's placeholders.

- `SPEC`: the spec or single feature to decompose — from this conversation or a file the user references
- `GRANULARITY`: the task size and estimation unit the user wants (default: story points — 1/2/3/5/8)

## Skill wrap-up

After presenting the task list and saving it, offer the natural next step: ask
whether to begin implementing the first task — handing each task to an
implementation skill or agent — or to revise the breakdown first. Do not start
implementing until the user confirms.
