# Changelog

All notable changes to this repo are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

When contributing, add your entry under `[Unreleased]`. When you are ready
to tag a version, move the `[Unreleased]` entries to a new dated version
section (e.g. `## [1.1.0] — YYYY-MM-DD`), add the comparison URL at the
bottom, and open a new empty `[Unreleased]` block above it.

---

## [Unreleased]

### Added

- `skills/coding/iterate-cad/` — iterate on a code-CAD model (build123d, or raw
  OCP) one checked change at a time: change, gate, look, fit, plate, and record
  the printed result in a dated hardware record. Ships `scripts/render.py`,
  which draws a project's scenes to a PNG sheet with numpy and Pillow (shared
  scale and scale bar, B-rep edges, section cuts with cut faces in orange), so
  the agent looks at what it changed. Its output is pixel-identical to the
  renderer it was taken from in shintai-os on three test scenes.
  `references/scaffold.md` lays out a new project from that one; its
  baseline regression gate for original designs is marked as not yet built

- `tools/lib/validate-rung.js` — validates one saboteur-ship rung in one fixed
  command: the named document at its schema's `output-path:`, then
  `planning/questions.md`, `specs/product.decisions.md` and the index's
  coverage when they exist. In the testbed-alpha run (2026-12-06) 28 of 116
  Bash calls were hand-composed validation, all compound, and three failed
  because zsh does not split `set -- $a`. Tests in `validate-rung.test.js`,
  run by `check_outputs.sh`

- `tools/lib/check-outputs.js` — a task whose `Files:` names no path in
  backticks is a warning: the task graph reads only backticked paths, so such a
  task is invisible to conflict detection. With `--json`, which the
  orchestrator uses, warnings still exit 0, so it does not stop a run; the lead
  shows the warning at Gate 6. First tests for the task graph's path reading

- `pipeline/skills/saboteur-ship/SKILL.md` — a demo mode, chosen at Gate 0
  beside the approval mode: an orientation for people who use AI only in a
  chat app, a plain "What just happened" before every gate, and a recap with
  counts taken from the run. It changes what the lead says, never what the
  run does. `pipeline/README.md` describes it

- `tools/lib/next-id.js` — prints the next free ID of a kind (`FR`, `US`,
  `OQ`, `D`, `FU`, `TD`, `RM`, `AMD`, `ADR`) for a repository, from its working
  tree and git history, so a writer never guesses one. Measured on GetWrite
  (4,054 commits, 2026-12-03): 1.4 to 2.6 seconds per kind
- `tools/lib/check-outputs.js` — schema options for the Saboteur document
  structure: `output-schemas:` lets one skill source several schemas;
  `tag:decision` checks decision tags; `forbid:` rejects listed words or ID
  prefixes; `coverage:` checks ownership across several `--against`
  documents with typed IDs and `Supersedes` retirement; `\|` escapes a pipe
  inside an attribute. `--against` takes every argument up to the next flag.
  The `/1` schemas validate exactly as before (compared on 24 documents from
  four repositories, including `--json`)
- `tools/lib/check-outputs.test.js`, `tools/lib/next-id.test.js` — `node:test`
  tests for the above
- The saboteur-ship ladder now follows the Saboteur document structure
  (part 1 of 2: the documents up to the plan gate). New schemas
  `sab.product-spec/2` (`specs/product.md`, every milestone, no open
  questions), `sab.feature-index/1` (`planning/index.md`, with coverage across
  the product spec, requirements files and amendments), `sab.pitch/1`,
  `sab.requirements/1`, `sab.feature-spec/2` (`SR-N` naming `FR`s, Areas
  changed, tagged Decisions, Unverified), `sab.tasks/2` (new path),
  `sab.questions/1` and `sab.decisions/1`
- `prompts/planning/write-pitch.md` — writes a feature's pitch with the owner
  through a short question phase; the lead runs it in the main session
- `prompts/planning/write-requirements.md` — writes only the requirements a
  feature adds, with next free IDs, and records them in the feature's index
  entry
- `skills/planning/record-formats/` — the formats of open questions and
  product decisions, and how to take product-wide IDs; the source of
  `sab.questions/1` and `sab.decisions/1`
- `prompts/README.md` — a note that the spec chain writes into the Saboteur
  document structure, pointing standalone use to `skills/planning/spec-writer/`.
  The prompts and `record-formats` name next-id.js by an ai-workflows checkout
  path, not a fixed one, and ask the user for the next free numbers when the
  script cannot run
- `tools/lib/check-outputs.js` — `fields: bullet` for `- Label: value` item
  fields; `enum-prefix:`; `values-from:milestones` (the concept's milestones
  as changed by amendments, on fields and group headings); `forbid:` on a
  section's prose; `tag:decision-bare`; `{n}` in output paths; slug IDs in
  `acyclic`; the drift check accepts a heading with a placeholder mid-line.
  The five `/1` schemas gave identical output, with and without `--json`, on
  385 documents across the repositories under ~/Repositories before they were
  retired (2026-12-05)

### Changed

- `tools/lib/check-outputs.js` and `schemas/sab.product-spec.v2.schema` — a
  product spec with an `Onboarded` header field is fixed as it stands, so its
  requirement wording (`match:`) and its milestone group headings
  (`values-from:`) are reported as warnings, not failures. Duplicate IDs and
  every other check still fail. GetWrite's onboarding run (2026-12-22) found
  its spec, which groups requirements as Shipped, In Progress, Next and Later,
  failing on all four group headings and on FR-230, which has no MUST, SHOULD
  or MAY; the run proposed renaming the headings and mapping all 265
  requirements to milestones, or editing the record's wording. A scratch copy
  with the new field passes with 6 warnings. Tests in `check-outputs.test.js`

- `saboteur-onboard-pipeline` 1.8 — marks an existing product spec
  `Onboarded` when it repairs its form, and never rewrites a requirement or
  renames a group heading to pass validation; each feature's milestone goes in
  `planning/index.md`

- `pipeline/skills/saboteur-ship/SKILL.md` — Stage 0 takes guidance only from
  what the standards repository has merged to its default branch: it fetches,
  then stops if the checkout's `HEAD` is not `origin/HEAD` or tracked files
  have changes, and never switches the checkout itself. `git ls-files` lists
  whatever branch is checked out, and on 2026-12-20 the standards checkout was
  on the unmerged `document-length-limits` branch with uncommitted changes

- `pipeline/skills/saboteur-ship/SKILL.md`,
  `pipeline/agents/specs-tasks/saboteur-spec-manager.md`,
  `pipeline/agents/specs-tasks/saboteur-oq-triage.md` and
  `pipeline/agents/maintenance-upkeep/saboteur-scribe.md` — name the document
  structure as the files in `project-structure/documents/`, not its
  `README.md` alone. Standards PR #5 split that README (9,610 words) into
  files under its own 3,000-word limit: "What each document holds" is now in
  `records.md` and "Agent instruction files" in `docs.md`. The scribe also
  reads the instruction-file length limit in `repository.md`

- `saboteur-onboard-pipeline` 1.7 — the same default-branch check before Step
  6 reads the standards, and Step 6 names the file each section is now in.
  Step 6 also counts the words of every current-truth document and every
  record in `specs/`, and reports each past its limit in "How long a document
  may grow", instruction files first; a record past its limit is reported,
  not split. Step 8 splits a current-truth document still over once its
  content has moved out

- `saboteur-onboard-pipeline` 1.6 — Step 6 also reads every current-truth
  document whole (`docs/`, `planning/`, every `CLAUDE.md` and `AGENTS.md`,
  root Markdown) and reports content its row of "What each document holds"
  says it does not hold, with line counts and where it goes. Stubs and
  duplicates are a group of their own, and nothing is called in place from
  its path or a sample. The getwrite run under 1.5 (2026-12-20) placed files by
  path only: it called `docs/user/` in place although 21 of its 51 files are
  "This page moved" stubs, and proposed only a move for
  `docs/features/home-network-sharing.md`, 62 of whose 269 lines are PR,
  merge-commit, date and verification records. A pattern search for such lines
  hits 84 of 162 current-truth documents (23 of them ADRs, where dates belong)

- `saboteur-onboard-pipeline` 1.5 — a new Step 6 checks every tracked
  document against the Saboteur document structure in the standards repository
  (committed files only) and reports it as in place, a record that stays,
  out of place (with the path the structure gives) or not placed. Moves are
  proposed one by one in a migration order, since the structure's Existing
  apps rules move an app feature by feature. The getwrite onboarding run
  (2026-12-19) reported only rungs 1–3 and plumbing, as the skill then
  required, and so left out 5 SpecKit folders (76 files), 1,474 files of
  per-feature evidence under `specs/features/*/` (experiments, logs, results,
  screenshots, scripts), `specs/concepts/`, six `docs/` subfolders and three
  folders of other agents' instructions

- `saboteur-onboard-pipeline` 1.4 — before the report, the skill runs the
  read-only check that settles each likely cause (a scratch copy re-validated
  outside the repository, the whole file read, the history searched), and
  leaves a finding open only when settling it needs a write or the human's
  knowledge. What ships is decided from the code and commit history, not a
  task list's boxes. An onboarding report on creator-metadata had left four
  checkable findings marked "not yet tested", and asked the owner whether two
  built features shipped because the two task boxes it read were unticked
  (all 23 are; the commits show both features built)

- `saboteur-onboard-pipeline` 1.3 — a question or decision moved out of an
  existing document is tagged `Owner` with the date of the commit that first
  added it, found with `git log -S`, not the date of the onboarding run. An
  onboarding run on creator-metadata had stamped questions first recorded on
  2026-08-21 as raised on 2026-12-14

- `tools/lib/check-outputs.js` — when the concept yields no milestones, a
  milestone value's error says so and names the format the validator reads
  (`**MVP** — …` lead-ins under Feature Milestones; a `### MVP` heading ends the
  section). It had printed "expected one of" with an empty list, and an
  onboarding run on creator-metadata spent a scratch experiment finding the
  cause. Test in `check-outputs.test.js`

- `saboteur-onboard-pipeline` 1.2 — built work keeps the milestone the concept
  gives it and is marked `Status: shipped` in `planning/index.md`; the skill no
  longer asks for a `Shipped` milestone, which stored a status a second time and
  changed the concept's plan. An existing concept or product spec is repaired in
  form only, per the document structure's Existing apps rules, and no
  requirements are written for milestones it left out. The plan-gate exemption
  now lists `planning/`, as the hook does. An onboarding run on creator-metadata
  had offered the `Shipped` milestone and a v1/v2 requirements interview as
  repairs

- `saboteur-ship` — answering triage's questions and approving the artifact
  are two turns: the lead asks only for answers, records them, shows any
  changed text, and then asks for approval in a message of its own. An
  approval sent with the answers counts for the answers only. A testbed-alpha
  Gate 1 had asked for both in one reply

- `saboteur-ship` — Stage 0 asks the ideation questions with AskUserQuestion,
  likely answers as options and own words through "Other", and never merges or
  groups options to fit the tool's limits. Across 15 sessions that ran the
  pipeline or ideation, 262 of 279 tool answers were a picked option, and one
  testbed-alpha intake was asked in plain text

- `saboteur-ship` — a document a gate presents in full is shown word for word
  if it is 3,000 words or fewer, and otherwise only by its word count and path;
  it is never paraphrased, summarised or excerpted. A story prefix shared by
  every story may be stated once above the list. At Gate 1 of a testbed-alpha
  run the lead had reworded the stories and requirements, dropping MUSTs and
  every "so that"

- `saboteur-ship` — the first time a run raises questions, the lead tells the
  owner to wait for them at the gate after triage and not to edit
  `planning/questions.md`; an early answer is kept and shown at the gate beside
  triage's options. `pipeline/README.md` says the same

- `ideate-project` 1.2.0, `write-product-spec` 2.0.2 — an option the owner did
  not pick at intake stays out of the concept. Each left-out option is asked
  about once more and gets its own answer, never grouped with others or
  decided by silence: deferred options go to the post-v2 backlog, rejected ones
  become decisions in `specs/product.decisions.md` tagged `(Owner, …)`. The
  product spec does not turn a capability marked assumed into requirements. In
  the fourth testbed-alpha run an unanswered roadmap question became US-6 to
  US-9 and FR-9 to FR-14
  Counts in the concept are ceilings, not targets: nothing the owner did not
  say or confirm is added, a milestone with nothing in it is left out, and
  open questions are about what the owner said. A testbed-alpha concept had
  filled an empty v2 with two candidates the owner was never offered
  A rejected option is recorded only in the decisions file, not repeated in
  "What This Is Not"

- `saboteur-ship`, `saboteur-oq-triage` — a question for the owner lists its
  options lightest first, each with pros and cons, and the lead recommends the
  lightest unless its cons name a consequence (contradicts an approved record,
  rules out or forces a later requirement, leaves a stated goal unmet). In the
  third testbed-alpha run every gate was answered `recs`, and one heavier
  recommendation (OQ-9) became 14 of the MVP's 40 task points

- saboteur-ship fixes from the second testbed-alpha run (2026-12-07 to
  2026-12-09), which reached Gate 8:
  - Only what the standards repository has committed is guidance, and
    `unsorted/` never is. The lead lists those files at Stage 0 and passes
    the list; triage, spec-manager and the scribe read nothing else there as
    guidance. The run had taken a stack option and `package.json` metadata
    from drafts in `unsorted/`
  - A project with no declared surfaces is offered them at Gate 6, once the
    task list shows what the feature touches. Only confirmed surfaces are
    used and written to `CLAUDE.md`; the scribe never proposes one. The run
    had written an unconfirmed surface the next run would read as declared
  - Triage is told which records are approved, and that the artifact it
    triages never is. The run's triage had called an unapproved
    requirements file approved
  - The task list is told what implementers can run: file and shell tools,
    and whatever the project itself installs. A check needing a browser or
    device the project does not provide goes to a task the lead runs at
    Stage 8.5
  - When Stage 8.5's tools cannot reach a surface, the lead stops and says
    what is missing, rather than searching the machine for another project's
    tooling, writing its own driver or running outside the sandbox
  - The lead ticks the task list's `Done:` boxes at the start of Stage 9,
    from the `Task-Id:` trailers on the feature branch; none were ticked

- saboteur-ship follows the document structure's decisions of 2026-12-06 and
  2026-12-07 (the standards repository's pending items 21–24):
  - Stage 0 also ignores evidence logs, `specs/features/*/evidence/logs/`
  - A repository with no root `CLAUDE.md` and no recorded decline is asked at
    Gate 0 whether to write one, defaulting to `write`, after being told what
    declining loses. A decline is recorded in `specs/product.decisions.md`
    at Gate 0; otherwise `saboteur-scribe` writes the structure's minimum at
    Stage 8, linking the structure by the URL the standard gives, with
    commands read from the project's own configuration
  - A departure from the document structure the owner chooses — a document
    kept somewhere the structure does not place it, or a required one not
    kept — is recorded in `specs/product.decisions.md` before the lead acts on
    it, naming the rule, the path used instead and the feature's slug where
    there is one
  - `planning/questions.md` keeps the single line `No open questions.` when
    its last question is answered, and the next question replaces it:
    `record-formats` 1.2, `saboteur-oq-triage`, `saboteur-spec-manager`, and
    `write-product-spec` 2.0.1, `break-into-features` 2.0.1, `write-pitch`
    1.0.1, `write-requirements` 1.0.1 and `write-feature-spec` 2.0.2. The
    schema already accepted such a file; a test now holds it to that

- `pipeline/skills/saboteur-ship/SKILL.md` — fixes from the testbed-alpha run
  (2026-12-06):
  - Stage 0 locates the ai-workflows and standards repositories (`<ai-workflows>`,
    `<standards>`), asks when it cannot, and passes them to the agents; no path
    on one machine is named
  - Stage 0 adds the pipeline's own `.gitignore` lines (the two markers and
    `.claude/worktrees/`) before the markers exist
  - Gate 0 no longer offers to skip rungs 2 and 3, which every later rung
    depends on; `defaults` accepts both remaining questions. A repo with
    features but no product spec is pointed to `saboteur-onboard-pipeline`
  - placement follows the document structure, and before acting on an answer
    that departs from it the lead says what that costs
  - validation is one `validate-rung.js` call per stage
  - after recording answers that changed an artifact, the lead shows the
    changes before asking for approval
  - Cleanup removes worktrees whose commits landed as patch-identical
    cherry-picks without asking
  - files are created and changed with Write and Edit only (added to
    `allowed-tools`): the plan-gate hook sees only those two tools
- `pipeline/agents/specs-tasks/saboteur-spec-manager.md`,
  `saboteur-oq-triage.md`, `saboteur-feature-orchestrator.md` — take the
  repository paths from the lead; validate with `validate-rung.js` (the
  orchestrator keeps `check-outputs.js --json`); never write files through
  Bash. Triage removes a question heading once it is empty. The orchestrator
  no longer updates `Done:` checkboxes, which it could only do through Bash
- `pipeline/agents/saboteur-task-implementor.md`,
  `maintenance-upkeep/saboteur-scribe.md` — never write files through Bash
- `skills/planning/record-formats/SKILL.md` (1.1) — answering the last
  question under a heading removes the heading
- `skills/saboteur-onboard-pipeline/SKILL.md` (1.1) — finds the ai-workflows
  checkout from its own install, or asks, instead of a fixed path
- `prompts/planning/write-feature-spec.md` (2.0.1) — the evidence file's full
  path, `specs/features/<feature>/research/spec-evidence.md`; the testbed run
  moved it to the repository root's `research/`
- `prompts/planning/break-into-tasks.md` (2.0.1) — `Files:` paths in
  backticks, the only form the task graph reads; the testbed run's first task
  list had no path the graph could see
- `prompts/README.md`, `skills/README.md`, `tools/README.md` — rows and a
  "Validate a rung" section for the above
- `guides/repo-maintenance/dependency-map.md` — "Gate 4" corrected to Gate 6
  (left from the gate renumbering), and a coupling for schema `doc:` names;
  `guides/repo-maintenance/README.md` describes it
- `prompts/planning/write-product-spec.md` 2.0.0, `break-into-features.md`
  2.0.0, `write-feature-spec.md` 2.0.0, `break-into-tasks.md` 2.0.0 — emit the
  document structure's shapes and paths; questions go to
  `planning/questions.md`; IDs come from `next-id.js`.
  `ideate-project.md` 1.1.0 — milestone lead-ins are named as the product's
  milestones
- `pipeline/skills/saboteur-ship/SKILL.md` — the eight-rung ladder; Stage 3
  (the pitch, written by the lead with the owner) and Stage 4 (requirements)
  are new, so gates are renumbered 0–8; triage reads `planning/questions.md`
  and step 4 has triage record the answers; delegated mode merges Gates 4, 5
  and 6; exit 2 (warnings) no longer fails a stage
- `pipeline/agents/specs-tasks/saboteur-oq-triage.md` — a record mode that
  writes each accepted answer's decision, edits unapproved requirements in
  place and removes the question in one change; gains Edit, Write and Bash
- `pipeline/agents/specs-tasks/saboteur-spec-manager.md` — the new artifacts
  and paths, IDs from `next-id.js`, questions to `planning/questions.md`,
  coverage after every index or requirements write, no edits to approved
  records
- `pipeline/agents/saboteur-feature-orchestrator.md` — validates `sab.tasks/2`
- `pipeline/hooks/pipeline-gate.sh` — also exempts `planning/` before the plan
  gate, where rungs 3–5 write the index and questions
- `skills/saboteur-onboard-pipeline/SKILL.md` — the new ladder table, paths
  and schema ids only; the skill's rewrite follows
- `pipeline/README.md`, `schemas/README.md`, `prompts/README.md`,
  `skills/README.md`, `tools/README.md`,
  `guides/repo-maintenance/dependency-map.md` — the above, plus a
  "Changing a record format" coupling that names the four prompts carrying
  an unchecked copy of the open-question format
- `examples/spec-to-implementation/` — marked as a historical example; its
  steps 01 and 02 are no longer validated


- `tools/lib/check_outputs.sh` runs the schema engine's tests before the drift
  check, so CI runs them

- `pipeline/agents/saboteur-feature-orchestrator.md` — the full test/build of
  an integrated wave or a serial run, a serial run's per-commit re-checks, and
  every smoke run in the main checkout, never in an agent worktree. Measured
  in getwrite (2026-11-23, 2026-11-29): `next build` fails in its git
  worktrees with Turbopack's "Symlink [project]/frontend/node_modules is
  invalid, it points out of the filesystem root", with the sandbox on and off,
  while the main checkout builds; its worktrees get `node_modules` only as
  symlinks into the main checkout, and its `pnpm smoke:sharing` smoke runs
  `next build`. The cause of the worktree failure is not established
- `pipeline/agents/saboteur-feature-orchestrator.md` — runs stretches of
  single-lane waves (up to 4 tasks) as one serial run in one implementor,
  instead of one spawn, integration and suite run per task. Never sleeps or
  polls to wait for agents; reports remaining worktrees, with whether each
  landed, for the lead to remove instead of removing them. Lane cap raised from
  3 to 4. Sized from runlog measurements across 103 orchestrator runs
- `pipeline/agents/saboteur-task-implementor.md` — in a serial run, commits each
  task in its own worktree and stops at the first task it cannot get green
- `pipeline/skills/saboteur-ship/SKILL.md` — Gate 4 shows the critical path,
  serial runs, directory entries and tasks without paths; cleanup removes the
  orchestrator's reported worktrees once each is confirmed landed
- `tools/lib/check-outputs.js` — a directory entry in `Files` now overlaps every
  file beneath it, where before only identical strings conflicted, so a task
  declaring `src/` no longer runs beside one declaring `src/main.ts`. Derives
  `critical_path`, `serial_runs`, `directory_entries` and `tasks_without_paths`
  for `sab.tasks/1`; exit codes are unchanged
- `prompts/planning/break-into-tasks.md` (1.1.0) — requires concrete file
  paths and per-task result files instead of a shared log, and asks for short
  dependency chains
- `guides/repo-maintenance/dependency-map.md` — couples the derived task fields
  to the orchestrator and the ship lead
- `pipeline/skills/saboteur-ship/SKILL.md` — a run chooses an approval mode at
  Gate 0. `delegated` accepts high-confidence triage answers without asking,
  presents the feature spec and task list at one gate, and lets approval at
  Gate 6 push the branch and open the PR. In every mode, escalated questions
  carry a recommendation that `recs` accepts. Decisions, halts, the choice of
  feature and the review before merge still stop the run
- `pipeline/skills/saboteur-ship/SKILL.md` — reads a project's `## Surfaces`
  section at Stage 0 and carries it to the task list, the orchestrator and
  Stage 6.5. Stage 6.5 follows the run book of each cited surface and
  exercises every agent-reachable surface before the owner is asked, then
  gives one batched checklist for hardware-only surfaces
- `pipeline/agents/saboteur-feature-orchestrator.md` — runs the smoke commands
  the lead passes once after the last wave or serial run; a red smoke halts
  like a red integration
- `prompts/planning/break-into-tasks.md` (1.2.0) — when a project lists target
  surfaces, done conditions for user-facing tasks name a check through each
  surface where behaviour can differ, not a mock of it
- `prompts/README.md` — break-into-tasks row mentions target surfaces
- `pipeline/README.md` — describes the two approval modes and the
  `## Surfaces` declaration

### Added

- `skills/documentation/write-user-guide/` — write or rewrite user guides in
  plain language for the software's actual users. Every statement is checked
  against the product, and the evidence goes in a separate record rather than
  in the copy
    - `references/copy-examples.md` — before-and-after examples from a real
      handbook
    - `assets/page-template.md` — goal-based page structure
    - `scripts/check-copy.sh` — flags test-report wording, build references, and
      likely jargon. It checks wording only
- `skills/documentation/write-user-guide-minimal/` — low-context variant of
  write-user-guide
- `pipeline/agents/maintenance-upkeep/saboteur-scribe.md` — updated: uses
  `write-user-guide` when editing user-facing guides, and flags those pages
  instead of editing them if the skill is not installed
- `skills/runlog/` — a hook-backed record of what Claude Code agents attempted,
  one JSONL file per session under `~/.claude/runlogs/repos/<repo-key>/`. A
  session is filed under the repo it started in, and every worktree of a repo
  shares one key. Version 0 records facts only — prompts, tool calls, results,
  failures, subagent starts and stops, turn ends — and deliberately interprets
  nothing: deciding which events mean an agent changed direction or had its
  work caught needs real logs to check against first
    - `scripts/runlog-record.sh` — the hook. Always exits 0 and is registered
      async, so it cannot block or slow a tool call. Appends take a `flock`:
      measured with 200 concurrent ~12 KB appends, a plain `>>` left line 23
      corrupt, and the locked version kept all 200 lines intact across three
      runs
    - `scripts/runlog-show.sh` — lists a repo's sessions and prints one as a
      timeline. A tool call with no recorded result is shown as exactly that,
      not as denied or interrupted, because the log cannot tell which
    - `references/install.md` — symlink, `settings.json` registration, and
      measured cost
- `pipeline/` — the `saboteur-ship` machinery, moved in from `~/.claude` where
  it was unversioned: the lead skill, five subagent definitions, and the
  plan-gate hook. 680 lines of load-bearing orchestration with no history, no
  backup, and no review trail. Installed by symlink, so the working copy tracks
  this repo. The deciding argument was drift rather than backup: the ladder rung
  table is restated in more than one document by necessity — an agent mid-run
  cannot follow a link to find out where to write a file — and nothing could
  check the copies agreed while half of them lived outside the repo
- `tools/lib/check_ladder.sh` — asserts every in-repo copy of the ladder agrees
  with `pipeline/skills/saboteur-ship/SKILL.md` cell for cell, and that every
  schema it names is one `check-outputs.js` knows. Column padding is normalised,
  so only cell contents are compared. This is not a documentation nit:
  `pipeline-gate.sh` exempts `specs/` from the plan gate and denies everything
  else, so a rung whose path drifts in one document and not another surfaces as
  a denied write halfway through a run, and a subagent that hits that denial
  loses its entire run rather than retrying. Wired into `tools/validate.sh`;
  no CI workflow yet, since adding one needs human approval per `AGENTS.md`
- `skills/saboteur-onboard-pipeline/` — onboards a repository that predates the
  `saboteur-ship` pipeline. A pre-pipeline repo has no ladder artifacts, and a
  run currently discovers that one gap at a time: a missing product spec at
  Stage 1, a spec that fails `sab.product-spec/1` at its gate, a `docs/`-based
  spec layout that surfaces as a denied write because the plan-gate hook only
  exempts `specs/` and `.claude/`. The skill finds all of it in one read-only
  pass and repairs only what is approved at a gate. It backfills rungs 1–3 and
  not 4–5: a feature spec for code that already shipped documents history, not
  the next run
- `CHANGELOG-repo-tools.md` — a second changelog for the skills that maintain
  this repo, split out from the user-facing one. A reader who copied
  `implement-feature` into their project does not need to know that
  `repo-maintenance` was retuned. Routing is by a declared
  `metadata.audience: repo` field rather than by directory, because the two do
  not correlate: `improve-agent/` sits at the same depth as the repo tools but
  tunes the user's own agents, so it stays in this file
- `tools/lib/check-outputs.js` emits `execution_waves` and `file_conflicts` for
  task lists. `execution_order` is only one legal serialisation of the
  dependency graph and discards the fact that any parallelism was available;
  the waves preserve it. `file_conflicts` then covers what waves alone cannot —
  two tasks can be dependency-independent and still edit the same file, which a
  parallel runner discovers as a merge conflict it cannot resolve
- `skills/improve-prompt/` — tunes a prompt or skill in this repo from evidence
  of how it actually performed, consuming the retrospective log as its input
  queue. Applies the propose-before-act rule rather than editing directly, and
  guards the `dist/` trap: compiled prompts are git-ignored and wiped on every
  build, and `prompts/README.md` invites users to symlink them, so the file
  handed to a tuner is often the compiled twin rather than the source
- `prompts/agent-orchestration/retrospect-session.md` — converts a finished
  session's corrections and missing context into a small set of checkable
  candidate rules, each routed to the artifact that should carry it (project
  instructions, a prompt, a skill, or an agent definition). Closes the capture
  half of the loop whose apply half is `skills/improve-agent/`, and follows
  that skill's append-only log convention so a signal recurring across
  sessions is detected rather than remembered
- `schemas/sab.follow-up-work.v1.schema` — the contract for the follow-up-work
  file `implement-feature` writes. Deferred work is read by the next session
  and by an orchestrator choosing the next wave, which is what earns it a
  schema rather than leaving it as prose. `sequential: Item.id` is what makes
  an append-only log safe to extend across sessions: a second agent appending
  `FU-4` over an existing `FU-4` fails the check instead of silently shadowing
  the earlier entry
- `schemas/` — machine contracts for the four prompts whose output is consumed
  by an agent rather than only read by a human (`sab.product-spec/1`,
  `sab.feature-spec/1`, `sab.features/1`, `sab.tasks/1`). Each declares the
  document's required structure, ID scheme, dependency-graph invariants, and
  conventional save path; `schemas/README.md` documents the DSL
- `tools/lib/check-outputs.js` — schema engine with three jobs: assert each
  schema still agrees with the output format authored in its prompt, validate a
  produced document against its schema (including cross-document requirement
  coverage via `--against`), and emit the parsed document as JSON for agents to
  consume, with a dependency-respecting `execution_order`
- `tools/lib/check_outputs.sh` and `.github/workflows/validate-outputs.yml` —
  the drift check as a blocking local and CI check, wired into
  `tools/validate.sh --check outputs`
- `prompts/code/audit-unused-code.md` — identifies unused imports, exports,
  functions, types, dead code paths, and unused dependencies across a
  codebase; produces a prioritised removal list for human or agent-driven
  cleanup
- `prompts/planning/ideate-project.md` — interactive ideation prompt that
  turns a bare-bones idea into a structured concept document; includes
  competitive landscape, caveats, and iteration support via Mode B
- `prompts/planning/write-product-spec.md` — expands a concept document from
  `ideate-project.md` into a milestone-organized product spec with testable
  requirements, user personas, and constraints derived from the concept's
  caveats
- `prompts/code/audit-codebase-structure.md` — analyses file and folder
  structure for empty directories, dead modules, misplaced files, excess
  depth, test organisation issues, and naming inconsistencies; produces a
  prioritised change list suitable for direct input to a restructuring session
- `prompts/code/extract-reusable-react-components.md` — scans React component
  files for duplicated JSX structure, repeated layout wrappers, shared
  conditional rendering patterns, and tightly coupled fragments; produces a
  prioritised extraction list with suggested component names and props
- `prompts/planning/surface-architecture-decisions.md` — multi-phase
  facilitation prompt that discovers explicit and implicit architectural
  decisions in a codebase, confirms intent with the user, gathers context,
  and hands off to `write-adr` with all required fields pre-filled
- `scripts/build-dist.js` — compiles all prompts into IDE-ready distribution
  formats under `dist/`: Copilot (`.github/prompts/`) and Claude Code
  (`.claude/commands/`); skips files missing `title` frontmatter or a
  `## Prompt` block

### Changed

- `prompts/agent-orchestration/retrospect-session.md` (v1.3.0) — the log
  records one line per rule with a state (`proposed` / `approved` / `landed` /
  `dropped`), the destination, and a ref, replacing the prose `**Promoted:**`
  and `**Applied:**` fields. `**Applied:**` was written at session end but
  described work that finishes later — a PR merges tomorrow — so it was stale
  by construction and needed correcting by hand twice in one session. State
  first, so `grep '^- approved' */log.md` across every project lists the rules
  someone agreed to and nobody confirmed landed. That case is the dangerous
  one: a rule recorded as done that never merged suppresses its own
  re-promotion, because the next retrospective counts the signal as handled.
  Entries stay append-only except `state` and `ref`, which are reconciled
  against reality whenever the logs are read
- `skills/coding/implement-feature/` gives every open follow-up item a
  disposition, not only the ones this implementation resolved. An item can also
  lapse — the feature was cut, the approach changed, the code it described is
  gone — and previously there was nothing to do with one, so it stayed open
  forever. Everything left unticked is a claim that someone should still do it,
  and a list that fails that claim stops being read
- `prompts/agent-orchestration/retrospect-session.md` (v1.2.0) — the routing
  table gains two destinations it was missing, both found by failing to route a
  real rule. `enforcement: a hook or a check` goes first, because a rule with a
  detectable trigger and a checkable condition should be executed rather than
  read: an instruction competes for attention with everything else in the file,
  a check does not. `user-level instructions` covers a rule that holds in every
  repository, which previously had to be misfiled into one project's
  instructions or dropped. Both are exempt from the tunable-artifact
  constraint, since neither is a file in the project being retrospected. The
  Notes section also warns that an enforcement rule needs testing against the
  shapes it will really meet — a matcher written from remembered examples
  misses the fourth and fires on something harmless
- `AGENTS.md` — a "Landing a change" section: do not base a PR on another open
  PR, and confirm a merged PR's content actually reached the base branch before
  deleting its branch. A stacked PR whose base merges into the default branch
  first lands nowhere — green checks, approved review, content silently absent
- `guides/repo-maintenance/dependency-map.md` now matches what
  `check_atomicity.sh` blocks on, rather than what the couplings were intended
  to be. `prompts/README.md` on any prompt change, `skills/README.md` on any
  `SKILL.md` change, and a guide's parent `README.md` were all documented as
  recommended or not at all while CI treated them as blocking, so the map sent
  contributors into failing builds three times in one session. The examples row
  named the wrong README. Also records a real gap: both skill couplings match
  `skills/<category>/<name>/` only, so the five skills that sit a level higher
  are enforced by nothing
- `prompts/agent-orchestration/retrospect-session.md` (v1.1.0) — the
  description now names the phrases that should trigger it and the neighbours
  it is confused with, rather than describing only when it applies; a
  description is what a model reads to decide whether to load the prompt at
  all. It also prints the log entry as it appends it: that log is the one
  thing the prompt writes without asking, so it was the one part the user
  could not check
- `prompts/agent-orchestration/retrospect-session.md` — the recurrence check
  reads every project's log rather than only the current project's. Writes
  stay per-project. Most of what slows a session down is not repo-specific,
  so a project-scoped check saw one cause fire in three repositories and
  discarded it three times as three unrelated one-offs — the second firing is
  what promotes a signal, and it was invisible across a repo boundary. Where a
  signal appears now also carries information: confined to one log it wants
  that project's instructions, spread across several it wants a broader home
- `tools/lib/check-outputs.js` accepts a schema sourced from a skill, not only
  from a prompt. A skill has no `## Prompt` block to check the schema against,
  so its schema names the section holding the authored format with
  `format-section:`, and the reciprocal `output-schema:` sits under the skill's
  `metadata:` key — where the Agent Skills spec puts frontmatter it does not
  define. The both-sides-declared invariant is unchanged, and now runs in the
  skill direction too: a `SKILL.md` claiming a schema no file provides is
  reported the same way a prompt's is
- `tools/README.md` documents the `outputs` check, which was missing from the
  check table, the `validate.sh` flag list, and the `lib/` inventory
- `skills/coding/implement-feature/` records deferred work to a file rather
  than only to the session's implementation summary, which does not outlive
  the session that wrote it. The location resolves from the project's
  `references/conventions.md` first and otherwise defaults to
  `specs/features/{slug}/follow-up-work.md`, beside the task list the work
  came from; where neither resolves the skill asks, rather than inferring a
  location from whichever folder looks relevant. The skill also reads that
  file before starting, so an open item blocking the new work surfaces before
  any code is written, and ticks the `Done` checkbox on the tasks it completes
- `skills/coding/implement-feature/` writes tests before the code they cover
  and checks for existing coverage first. The previous instruction to write
  tests "alongside" the implementation left the ordering unstated, which is
  the part that decides whether a test can fail for the right reason
- `prompts/planning/write-feature-spec.md` and
  `prompts/planning/write-product-spec.md` now emit stable `FR-N`, `US-N`, and
  `OQ-N` identifiers, and require each requirement to reference the user story
  it serves. This is the shared vocabulary that lets a feature breakdown be
  checked against the spec it decomposes
- The four spec/task prompts declare `output-schema:` in frontmatter; their
  output contracts moved out of the prompt bodies into `schemas/`
- `scripts/build-dist.js` gives document-producing skills a definite save path
  taken from their schema's `output-path`, replacing a footer that invited the
  model to infer a location from whichever folder looked relevant. Prompts with
  no schema are now told to ask rather than guess
- `prompts/planning/break-into-tasks.md` — the `{{GRANULARITY}}` placeholder no
  longer sits inside the output template, where compilation substituted the
  input's description into every task's Estimate field
- `prompts/planning/write-adr.md` (v1.1.0) — added interactive file-output
  step: after generating the ADR, prompts the user to write it to a file;
  auto-detects the ADR directory and proposes the next sequential filename;
  added cross-reference to `surface-architecture-decisions.md`

### Fixed

- `tools/lib/check-outputs.js` — piped output was cut off at 64 KiB, so
  `--json` on a large task list (97 KB for a 47-task list) produced invalid
  JSON for whatever read it. The script now lets stdout finish before exiting.
  Exit codes are unchanged
- `.github/workflows/validate-outputs.yml` did not run on `skills/**/SKILL.md`.
  Once a schema could declare `skill:` instead of `prompt:`, a `SKILL.md`
  became the authored format the drift check compares against — but the path
  filter still listed only `schemas/`, `prompts/`, and the two check-outputs
  tool files, so the one file that can break `sab.follow-up-work/1` could not
  trigger the check that guards it. A validation that silently does not run is
  worse than no validation, because the green tick is read as coverage
- `templates/skill-template.md` documents the three `metadata` keys already in
  use that it never listed — `audience`, `full-skill`, and `output-schema`. The
  template is the frontmatter spec for skills, so a key it omits is one the
  next author can only find by reading a checker or copying an existing file.
  Its "prefix custom keys" guidance is also gone: five of the eight keys in use
  ignored it, nothing outside this repo's own tooling reads the block, and a
  rule followed by nobody is worse than no rule
- `tools/lib/check_atomicity.sh` enforced the `skills/README.md` coupling only
  for skills nested under a category, so the five sitting directly under
  `skills/` could drift out of the index with CI silent. The pattern now
  matches at any depth. Leaving them out was a deliberate scope once — the
  index tracked what consumers copy — but the answer is to route repo-internal
  skills to their own changelog, not to leave them unchecked
- `scripts/build-dist.js` — `extractSection` ended a section at the first
  `## ` line even inside a fenced block, so a prompt whose section ends with a
  template containing a heading compiled to a skill that stopped at the
  opening fence. `retrospect-session` shipped this way: its log-entry template
  begins `## <UTC date-time>`, and the compiled skill lost all seven lines of
  it and carried an unterminated fence. Only headings in prose close a section
  now
- The freshness-check skill was referenced as living under
  `skills/repo-maintenance/` in five places across `AGENTS.md`,
  `guides/repo-maintenance/contributing-with-ai.md`, and
  `skills/repo-maintenance/SKILL.md`. It lives at `skills/freshness-check/`,
  so every instruction to run it named a path that does not exist — including
  the two in the file agents are told to read before anything else
- `tools/lib/check-outputs.js` — list entries that wrapped onto indented
  continuation lines were read only as far as their first line, so a user story
  lost its `so that` clause and a requirement lost its `[US-n]` reference. This
  was the remaining half of the field-continuation fix: documents had to be
  authored as single long lines to validate, against the repo's own wrapping
  style. Indentation is required for a continuation and a blank line ends an
  entry, so prose following a list is never absorbed into it
- `examples/spec-to-implementation/01-write-spec.md` — the user stories,
  requirements, and open questions are wrapped at the normal width again, now
  that conformance no longer depends on line breaks
- `tools/lib/check-outputs.js` — field and bullet parsing lost data in two
  ways. A bullet label written with the colon inside the bold
  (`- **Total tasks:** 6`) left the closing `**` stranded at the head of the
  value, failing every typed check; and a field value that wrapped onto the
  following lines was read only as far as its first line. The truncating case
  was the more dangerous of the two — a cut `Done when` still reads as present,
  so nothing downstream could tell the condition had been shortened
- `examples/spec-to-implementation/` — the worked examples did not conform to
  the schemas their own prompts declare. `01-write-spec.md` predated the
  `FR-N`/`US-N`/`OQ-N` identifiers and RFC 2119 keywords, and
  `02-break-into-tasks.md` was missing the required `Done` checkbox on every
  task. Both now validate against `sab.feature-spec/1` and `sab.tasks/1`, and
  the downstream references to spec requirements in `02` and `03` use the
  `FR-N` scheme rather than bare numbers
- `prompts/planning/ideate-project.md` — the Next Steps instruction referenced
  `write-feature-spec.md` as a relative markdown link from inside the prompt
  body. Compilation moves that text into a flat skill directory where the path
  resolves to nothing, and the skill then wrote the dead path into the concept
  documents it produced. Other prompts are now referenced by name, and the
  guidance matches the skill wrap-up (product spec for a whole product, feature
  spec for one feature) instead of contradicting it
- `scripts/build-dist.js` warns when a prompt body contains a relative link,
  which cannot survive compilation — catching the defect at build time rather
  than as a broken link in `dist/`

### Removed

- `schemas/sab.product-spec.v1.schema`, `sab.features.v1.schema`,
  `sab.feature-spec.v1.schema`, `sab.tasks.v1.schema` — replaced by the
  schemas above; their sources now emit the new shapes. The `match:` rule on
  their requirement lists had never applied (an unescaped `|`)

## [1.0.0] — 2026-03-18

Initial release. Complete knowledge base covering context management,
model selection, AI workflow patterns, a full prompt library, agent skills,
worked examples, supporting tooling, and a full repo maintenance and
guardrail system for human and AI contributors.

### Added — Structure and templates

- `README.md` — root repo overview: how to use the repo, directory
  structure, context budget system, supported interfaces, local model
  guidance, and contribution entry points
- `CONTRIBUTING.md` — contribution guide covering prompts, skills, guides,
  and examples; proposal-first requirement; local validation instructions;
  content standards; complete CI check reference
- `AGENTS.md` — rules of engagement for AI agents working in this repo;
  covers propose-before-act rule, atomicity requirement, guardrails
  against hallucination and outdated information, protected files, and
  a quick-reference table for common tasks
- `LICENSE` — MIT license
- `templates/prompt-template.md` — canonical template for all files in
  `prompts/`; complete frontmatter reference with inline documentation,
  all body sections, `review-by` and `verified-against` fields, and a
  pre-commit checklist including change proposal requirement
- `templates/skill-template.md` — Agent Skills spec-compliant template for
  all skill directories; covers directory structure, frontmatter fields,
  body patterns (role/scope, steps, output format, gotchas, validation
  loops, progressive disclosure), `review-by` and `verified-against`
  fields, low-context variant guidance, and skills-vs-prompts reference
- `templates/change-proposal-template.md` — required format for all
  proposed changes; covers file list, before/after diffs, dependency map
  confirmation, sources section, freshness check, and validation checklist
- `templates/structures/` — document structure templates for content types
  not covered by the prompt and skill templates
    - `guide-template.md` — frontmatter with `is_evergreen`, `review-by`,
      and `verified-against` fields; body sections; pre-commit checklist
    - `example-step-template.md` — step file structure with filled-prompt
      section, representative output, and review gate checklist
    - `directory-readme-template.md` — canonical column formats for guide,
      prompt, and example README index tables
    - `changelog-entry-template.md` — entry formats for additions,
      modifications, deletions, and structural changes

### Added — Guides: context

- `guides/context/context-window-basics.md` — what context windows are,
  token estimation, what consumes context in a session, context window
  sizes by model tier, the context budget system, and common failure
  patterns (vanishing instructions, big file problem, compounding history)
- `guides/context/chunking-strategies.md` — when to chunk vs summarise;
  chunking by content type (code, documentation, data files, mixed
  content); overlap strategies; reassembly patterns; shell pipeline
  for processing chunks; common chunking mistakes
- `guides/context/low-memory-workarounds.md` — seven techniques for small
  local models: budget calculation, chunking, `-minimal` skill variants,
  extract-before-sending, session summarisation, one-task-per-session,
  structured output formats, offline pre-processing; LM Studio settings
  for code tasks; quick-reference symptom-to-fix table
- `guides/context/context-budget-guide.md` — step-by-step decision tree
  for choosing the right prompt/skill tier; token estimation by content
  type; quick reference card by model class and session state; guidance
  on improving output when using a lower tier

### Added — Guides: models

- `guides/models/local-vs-remote.md` — five-dimension comparison table;
  when to use local (privacy, offline, high-frequency, experimentation);
  when to use remote (context limits, capability, `high`-budget prompts,
  polish passes); the hybrid approach; decision checklist; environment
  file pattern for switching between endpoints
- `guides/models/model-selection-guide.md` — four capability profiles
  (instruction following, code generation, reasoning, long-context
  coherence); how model size and quantization affect each profile;
  task-to-profile matching table; three-test evaluation process for a
  new model; when to switch to hosted
- `guides/models/lm-studio-setup.md` — model selection criteria (RAM,
  context window, task type); RAM-per-billion-parameters table by
  quantization; server configuration; inference settings for code tasks;
  connection instructions for Cursor, Continue.dev, Aider, and direct
  API (shell, Node, Python); context window checklist; troubleshooting

### Added — Guides: workflows

- `guides/workflows/ide-plugin-workflow.md` — inline chat vs agent mode;
  skill injection for Cursor (`.cursorrules`, chat, `--install-skill`),
  Continue.dev (`config.json`, `.continuerc.json`), and Copilot Chat;
  file reference syntax by plugin; context management in long sessions;
  feature implementation workflow; gotchas
- `guides/workflows/chat-interface-workflow.md` — when chat is the right
  interface; skill injection as first message; prompt pasting and file
  uploads; session discipline; resume pattern using
  `summarize-for-handoff.md`; spec-writing workflow; gotchas
- `guides/workflows/cli-tool-workflow.md` — system prompt flags for Claude
  Code and Aider; stdin piping patterns; scripted/non-interactive mode;
  shell script integration; session management; interface comparison
- `guides/workflows/api-scripted-workflow.md` — LM Studio local endpoint;
  Anthropic and OpenAI API calls; bash, Node.js, and Python script
  patterns; batch processing; response parsing; error handling and rate
  limit patterns

### Added — Guides: agent patterns

- `guides/agent-patterns/single-agent.md` — what makes a good single-agent
  task; the plan-confirm-execute loop; scoping tasks for a single session;
  output validation by type; connecting sessions with clean handoffs;
  common failure modes
- `guides/agent-patterns/multi-agent-orchestration.md` — when multi-agent
  is worth the overhead; the three core roles (Planner, Implementer,
  Reviewer); structured handoff format; reference pipeline from spec to
  tested implementation with human review gates; contradiction resolution;
  common orchestration failures
- `guides/agent-patterns/human-in-the-loop.md` — why review gates matter;
  the three highest-leverage review points; calibrating review depth to
  task risk; efficient review techniques; review gate checklists; when to
  skip a review gate

### Added — Guides: repo maintenance

- `guides/repo-maintenance/how-this-repo-is-structured.md` — authoritative
  reference for what lives where and why; design principles, directory
  purposes, structural invariants, and what-belongs-where decision guide
- `guides/repo-maintenance/dependency-map.md` — defines which files must
  change together for every type of repo modification; enforces atomicity
  for prompts, skills, guides, examples, tools, templates, and CI changes
- `guides/repo-maintenance/contributing-with-ai.md` — how to use the
  repo's own skills to propose additions; step-by-step workflow;
  guardrail descriptions; common pitfalls

### Added — Prompts: code

- `prompts/code/generate-unit-tests.md` — unit test suite generation;
  covers happy paths, edge cases, failure modes; enforces mock discipline
  (external I/O only); test naming convention; low-context variant
- `prompts/code/code-review.md` — structured review across correctness,
  security, maintainability, and conventions; per-finding severity labels;
  summary section; diff review support; low-context variant
- `prompts/code/refactor-for-readability.md` — behaviour-preserving
  refactor focused on naming, function size, nesting, comments, and
  consistency; produces refactored code plus a typed changelog of changes;
  low-context variant
- `prompts/code/scaffold-module.md` — generates module skeleton with typed
  signatures, placeholder bodies, test file scaffold, and barrel file;
  convention-driven; low-context variant
- `prompts/code/explain-codebase.md` — audience- and depth-calibrated
  explanation covering purpose, key components, how it works, dependencies,
  and things to know before modifying; low-context variant

### Added — Prompts: planning

- `prompts/planning/write-feature-spec.md` — structured spec from a rough
  idea; produces overview, goals, non-goals, user stories, functional
  requirements, open questions, and deferred scope; enforces 500-word
  limit and RFC 2119 priority language
- `prompts/planning/break-into-tasks.md` — ordered task list from a
  reviewed spec; each task has a done condition, file list, dependency
  links, and estimate; produces critical path and risk summary
- `prompts/planning/write-adr.md` — Architecture Decision Record with
  context, options considered, decision, consequences (positive, negative,
  neutral), and revisit conditions; enforces non-empty negative consequences
- `prompts/planning/estimate-complexity.md` — structured complexity and
  risk assessment with estimate, confidence level, reasoning, risk factor
  table, assumption list, decomposition recommendation, and escalation flags

### Added — Prompts: testing

- `prompts/testing/generate-test-cases.md` — test case list (no code)
  covering happy paths, boundary values, invalid inputs, error conditions,
  and domain-specific edge cases; coverage gaps section surfaces spec
  ambiguities; supports Given/When/Then and table formats
- `prompts/testing/review-test-coverage.md` — reviews test suite against
  source for missing cases, weak assertions, redundant tests, and quality
  issues; coverage assessment and recommended action; low-context variant
- `prompts/testing/write-e2e-scenario.md` — plain-language or framework
  code e2e scenarios; supports Playwright (TypeScript/Python) and Cypress;
  covers primary happy path, validation/error paths, and state persistence

### Added — Prompts: agent-orchestration

- `prompts/agent-orchestration/decompose-task.md` — breaks a complex task
  into independently executable sub-tasks; each sub-task has a done
  condition, input/output specification, and dependency links; produces
  execution order and assumption list
- `prompts/agent-orchestration/summarize-for-handoff.md` — structured
  session handoff document covering what was produced, decisions made,
  current state, next instruction, and context to carry forward;
  two-level consolidation pattern for chunk processing
- `prompts/agent-orchestration/self-critique-loop.md` — two-step (critique
  then revise) self-review against original requirements; optional focus
  parameter; inline change markers on revised output

### Added — Skills: coding

- `skills/coding/implement-feature/` — feature implementation from a spec;
  plan-confirm-execute loop; surveys codebase before coding; incremental
  implementation; convention adherence; error handling; test generation;
  structured implementation summary output format; constraints and gotchas
    - `references/patterns.md` — per-project stub for code patterns
    - `references/conventions.md` — per-project stub for naming and structure
    - `assets/implementation-summary-template.md` — output format template
- `skills/coding/implement-feature-minimal/` — low-context variant (~400
  tokens); retains role, plan-first rule, output format, and core
  constraints
- `skills/coding/debug-issue/` — systematic root cause diagnosis;
  hypothesis-evidence-isolation-fix-verify workflow; constraints against
  symptom suppression and unrelated changes; async, type coercion, test
  isolation, and stack trace gotchas
    - `references/patterns.md` — per-project stub for debug patterns
    - `references/known-issues.md` — per-project stub for known bugs and
      recurring failure modes
- `skills/coding/debug-issue-minimal/` — low-context variant

### Added — Skills: planning

- `skills/planning/spec-writer/` — iterative spec writing through dialogue;
  ask-before-draft approach with 2–3 targeted questions; prioritised
  question categories (scope, constraints, success); RFC 2119 language
  enforcement; 500-word limit; gotchas for vague acceptance criteria and
  over-broad non-goals
    - `references/domain.md` — per-project stub for domain language and
      business rules
- `skills/planning/spec-writer-minimal/` — low-context variant

### Added — Skills: repo tools

- `skills/repo-maintenance/` — agent skill for maintaining this repo;
  loads `AGENTS.md` rules, applies dependency map, enforces propose-
  before-act, uses templates, checks for contradictions and stale claims
    - `references/repo-structure.md` — complete file tree loaded on demand
    - `references/style-guide.md` — voice, tone, formatting, and language
      patterns to avoid
- `skills/repo-maintenance-minimal/` — low-context variant
- `skills/freshness-check/` — assesses whether a file's external claims
  are likely still accurate; produces a prioritised verification checklist;
  does not verify facts itself
    - `references/external-claims-registry.md` — log of verified external
      claims with source URLs and verification dates

### Added — Examples

- `examples/spec-to-implementation/` — complete four-step worked example
  using a user activity CSV export feature; shows filled-in prompts and
  representative model output; includes human review gate checklists
    - `01-write-spec.md` — spec writing with open question surfacing
    - `02-break-into-tasks.md` — task decomposition with critical path and
      performance risk identification
    - `03-scaffold-module.md` — TypeScript service scaffold with type
      decision rationale
    - `04-generate-tests.md` — Jest test generation with mock patterns and
      coverage gap analysis
- `examples/low-context-chunked-review/` — two-step worked example
  reviewing a 450-line TypeScript service on a local 8k-context model
    - `01-chunk-file.md` — token estimation, chunker invocation, chunk
      verification, 60%-budget-threshold rule
    - `02-review-chunks.md` — per-chunk review pattern, consolidated output
      example, finding triage checklist

### Added — Tools

- `tools/fetch-prompt.sh` — fetches prompts and skills from the repo;
  supports `--copy` (clipboard), `--install-skill` (copies skill directory
  to `.agents/skills/`), `--list` (with context budget display), `--remote`
  (raw GitHub URL fetch), `--raw` (include frontmatter); auto-detects repo
  root from script location; colour output with `NO_COLOR` support
- `tools/chunk-file.sh` — splits files into context-window-friendly chunks;
  three modes (`functions`, `sections`, `lines`; auto-detects from file
  extension); configurable chunk size and overlap; `--dry-run` and
  `--stats` flags; supports 8 language families for function-boundary
  detection; degrades gracefully to `lines` for unknown file types
- `tools/validate.sh` — runs all repo validation checks locally before
  pushing; supports `--check <name>` to run a single check,
  `--changed-only` to scan only modified files, and named check aliases
  matching the CI workflows
- `tools/lib/check_frontmatter.sh` — validates required frontmatter
  fields, `context_budget` values, skill name/directory match, and
  description length; blocks merge on failure
- `tools/lib/check_atomicity.sh` — verifies all dependency-map couplings
  are satisfied for changed files (CHANGELOG, README index tables,
  minimal skill variants); blocks merge on failure
- `tools/lib/check_links.sh` — verifies all internal markdown links
  resolve to existing files; skips links inside code fences and known
  placeholder patterns; blocks merge on failure
- `tools/lib/check_placeholders.sh` — detects unfilled `{{PLACEHOLDER}}`
  tokens outside code fences and inline backtick spans; handles nested
  fence types including VSCode-converted quadruple backtick fences;
  blocks merge on failure
- `tools/lib/check_freshness.sh` — warns on files whose `review-by` date
  has passed or expires within 30 days; non-blocking; runs on PR and
  weekly schedule
- `tools/lib/chunk_file.py` — stub; token-accurate chunker using tiktoken
- `tools/lib/fetch_prompt.js` — stub; Node.js programmatic API for
  `fetch-prompt.sh`

### Added — GitHub configuration

- `.github/ISSUE_TEMPLATE/new-prompt.md` — structured issue template for
  proposing or contributing a new prompt
- `.github/ISSUE_TEMPLATE/new-skill.md` — structured issue template for
  proposing or contributing a new skill
- `.github/pull_request_template.md` — PR checklist covering prompts,
  skills, and general changes
- `.github/workflows/validate-frontmatter.yml` — thin CI wrapper calling
  `tools/lib/check_frontmatter.sh`; blocks merge
- `.github/workflows/validate-change-atomicity.yml` — thin CI wrapper
  calling `tools/lib/check_atomicity.sh`; blocks merge
- `.github/workflows/validate-links.yml` — thin CI wrapper calling
  `tools/lib/check_links.sh`; blocks merge
- `.github/workflows/validate-placeholders.yml` — thin CI wrapper calling
  `tools/lib/check_placeholders.sh`; blocks merge
- `.github/workflows/validate-freshness.yml` — thin CI wrapper calling
  `tools/lib/check_freshness.sh`; warns only; runs on PR and weekly cron

### Design decisions

- **Model-agnostic throughout** — no model names, vendor-specific syntax,
  or pricing in any prompt, skill, or guide; content uses capability tiers
  and interface types instead
- **Context budget as first-class field** — every prompt and skill declares
  `context_budget` / `context-budget` to make local model viability
  immediately visible without reading the content
- **Agent Skills specification compliance** — skills use directory-per-skill
  structure with spec-defined frontmatter; custom metadata (context budget,
  interfaces) goes in the `metadata` map to avoid field conflicts; validated
  by `skills-ref validate` and the CI workflow
- **Outer tilde / quadruple backtick fences for nested code blocks** —
  prompt files that contain code blocks within the prompt text use `~~~`
  (or ` ` ```` after VSCode conversion) for the outer fence and
  triple backticks for inner language-tagged blocks, preventing markdown
  parser failures; the placeholder checker handles any run of 3+ fence
  characters of the same type
- **Copy-not-link distribution** — the repo is used by reading and copying
  into projects, not as a git submodule or dependency; `tools/fetch-prompt.sh`
  and `--install-skill` support this workflow without submodule overhead
- **Per-project reference stubs** — skills include `references/` files
  that are intentionally incomplete stubs; filling them in with
  project-specific patterns and conventions is how skills are adapted for
  a new codebase
- **Propose-before-act for all contributors** — human and AI contributors
  must submit a change proposal (`templates/change-proposal-template.md`)
  before creating or modifying files; `AGENTS.md` encodes this as a hard
  rule for AI agents; CI enforces atomicity automatically
- **Validation scripts run locally and in CI** — all CI checks are
  implemented as shell scripts in `tools/lib/` so developers can run the
  same checks locally before pushing; CI workflows are thin wrappers
- **macOS / bash 3.2 compatibility** — all shell scripts avoid bash 4+
  features (`mapfile`, `grep -P`, `match()` with alternation) to work
  without Homebrew bash on macOS

[1.0.0]: https://github.com/your-org/ai-workflows/releases/tag/v1.0.0
