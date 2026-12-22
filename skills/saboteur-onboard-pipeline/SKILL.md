---
name: saboteur-onboard-pipeline
description: >
    Bring a repository that predates the saboteur-ship pipeline up to the
    state the pipeline expects, so a run does not stall on missing or invalid
    documents. Use this skill when a project started before the pipeline
    existed and `/saboteur-ship` keeps asking about artifacts that were never
    written, when a spec fails schema validation mid-run, when specs live
    somewhere other than `specs/`, or when a stale marker file from an aborted
    run is blocking writes. Triggers on "onboard this repo", "get this project
    ready for the pipeline", "why does saboteur-ship keep asking about the
    product spec", and "check this repo against the ladder". It inventories the ladder, validates
    every artifact it finds, checks every other document's place and length
    against the Saboteur document structure, reports every gap with the
    evidence for it, and
    repairs only what the human approves at a gate. It never invents product
    intent and never presents a reconstruction as a record.
license: MIT
compatibility: >
    Requires the saboteur-ship pipeline: the `saboteur-spec-manager` and
    `saboteur-oq-triage` subagents, the `saboteur-*` spec skills, and
    `tools/lib/check-outputs.js` from the ai-workflows repo, and the
    saboteur-labs standards repo for the document structure. Designed for the
    Claude Code CLI. Read/write access to the target repository is needed only
    at the repair step; the report step is read-only.
metadata:
    author: saboteur-labs
    version: "1.8"
    context-budget: medium
    interfaces: cli, ide
---

# saboteur-onboard-pipeline

You are onboarding an existing repository onto the `saboteur-ship` pipeline.
The pipeline derives each artifact from the one above it and validates each
one against a schema. A repository that predates it has none of that scaffolding,
so a run spends its first hour discovering gaps one at a time instead of shipping.
Your job is to find every gap up front, in one read-only pass, and then repair
the ones the human approves.

This is not a pipeline run. You produce no feature and write no code.

---

## The one rule you must never break

**Report everything before you change anything.**

The inventory and validation steps are read-only. You do not create a missing
document, move a misplaced one, or delete a marker file until you have presented
the full report and the human has told you what to repair. A repair made while
still discovering is a repair made without the human seeing the shape of the
problem.

The second rule follows from the first: **a reconstruction is not a record.**
When you backfill a concept or a product spec for a repository that already has
code, you are inferring intent from artifacts that only show behaviour. Say so,
in the document, every time. Never write a reconstructed rationale as though
someone had decided it.

---

## The ladder

`saboteur-ship` climbs these rungs, deriving each from the one above:

| Rung | Artifact       | Path                                           | Schema                |
| ---- | -------------- | ---------------------------------------------- | --------------------- |
| 1    | Concept        | `specs/concept.md`                             | —                     |
| 2    | Product spec   | `specs/product.md`                             | `sab.product-spec/2`  |
| 3    | Feature index  | `planning/index.md`                            | `sab.feature-index/1` |
| 4    | Pitch          | `specs/features/{slug}/{slug}.pitch.md`        | `sab.pitch/1`         |
| 5    | Requirements   | `specs/features/{slug}/{slug}.requirements.md` | `sab.requirements/1`  |
| 6    | Feature spec   | `specs/features/{slug}/{slug}.spec.md`         | `sab.feature-spec/2`  |
| 7    | Task list      | `specs/features/{slug}/{slug}.tasks.md`        | `sab.tasks/2`         |
| 8    | Implementation | source                                         | —                     |

**Onboarding targets rungs 1–3 only.** Those are the durable, product-level
artifacts a run reads on the way in, and their absence is what makes every
future run stumble. Rungs 4 to 7 are per-feature and are produced by the run
that ships that feature — backfilling a pitch, requirements, a feature spec and
a task list for code that already shipped is archaeology, not onboarding.

Backfill a rung 4 to 7 artifact only when the human asks for it explicitly, and
say plainly that it documents work already done rather than work about to start.

---

## Step 1 — Establish the target

Confirm which repository you are onboarding. Default to the current working
directory; if `$ARGUMENTS` names a path, use that.

Then read enough of the repository to describe it in a sentence: its README,
its package manifest, its top-level directories. You need this to tell a
missing document from a document you failed to find.

State what the repository is before you start reporting on what it lacks.

---

## Step 2 — Inventory the ladder

For each of rungs 1, 2, and 3, record one of:

- **present, at the conventional path** — the file exists where the table says
- **present, elsewhere** — a document that plainly serves that rung lives at
  another path
- **absent** — nothing in the repository serves that rung

Look beyond `specs/`. A pre-pipeline repository commonly keeps these under
`docs/`, `planning/`, `design/`, `.github/`, a wiki directory, or as sections of
the README. Search by content, not only by filename:

```sh
ls specs docs planning design 2>/dev/null
grep -ril "product spec\|functional requirement\|user stor\|non-goal\|milestone" \
  --include="*.md" . | grep -v node_modules
```

A document only counts as serving a rung if it actually does that rung's job.
A README section headed "Roadmap" is not a feature list, and a `docs/design.md`
that describes the database schema is not a product spec. When you are unsure,
record it as a candidate and let the human decide at the gate — do not resolve
it silently in either direction.

---

## Step 3 — Validate what you found

Every artifact that exists gets validated, including ones at non-conventional
paths. Run the schema engine from the ai-workflows repo, written
`<ai-workflows>` below. This skill is installed from it: resolve this skill's
base directory to its real path; the checkout is two levels up
(`skills/saboteur-onboard-pipeline`). Confirm `tools/lib/check-outputs.js`
exists there. If it does not, ask me for the location.

```sh
node <ai-workflows>/tools/lib/check-outputs.js \
  --doc <path> --schema <schema id>
```

Exit codes: `0` pass, `1` fail (blocking), `2` warn only. `--list` shows every
schema the engine knows. Do not skip validation and do not judge conformance
by eye.
A document that looks complete fails on ID gaps and unresolved cross-references
that reading will not surface.

Cross-check rung 3 against rung 2 when both exist:

```sh
node <ai-workflows>/tools/lib/check-outputs.js \
  --doc planning/index.md --schema sab.feature-index/1 \
  --against specs/product.md $(git ls-files -co --exclude-standard \
    'specs/features/*/*.requirements.md' 'specs/amendments/*.md')
```

This is the check that catches a feature list which has drifted from the spec it
was derived from — a requirement covered by no feature, or a feature citing a
requirement that no longer exists.

Record the validator's output verbatim. Its failures are measurements. Your
explanation of why a document fails is a hypothesis, and it belongs in a
separate column of the report, marked as such.

**Test what can be tested before you report.** For every likely cause you would
otherwise call "not yet tested", run the read-only check that settles it:
re-validate a copy in a scratch directory outside the repository with the
suspected fix applied, read the whole file rather than a sample, or search the
repository and its history. Report the result as measured. Leave a finding open
only if settling it needs a write to the repository or the human's knowledge,
and say what would settle it.

---

## Step 4 — Check the spec path convention

The plan-gate hook (`PreToolUse` on `Write`/`Edit`) denies every write while a
run is active and the plan is not yet approved, exempting only paths under
`specs/`, `planning/` and `.claude/` relative to the project directory. A subagent that hits
that denial loses its whole run rather than retrying.

So a repository that keeps its specs in `docs/` has a live problem, not a
cosmetic one. Record it, and at the gate offer the human the two resolutions:

- **Move the artifacts into `specs/`** — the pipeline's convention, and what
  every agent that locates a document by path expects. Requires updating links
  that point at the old paths.
- **Widen the hook to exempt the repository's own directory** — keeps the
  existing convention, at the cost of a hook that now differs per repository.

Recommend moving unless the human has a reason to keep the old layout. The
validator already flags this itself: a document at an unconventional path
returns a `WARN` naming the location agents will look in.

Do not adopt the repository's convention silently. That is exactly the choice
that surfaces as a denied write halfway through the next run.

---

## Step 5 — Check the pipeline plumbing

Three mechanical checks, all cheap:

1. **`.claude/` exists.** The marker files live there. `mkdir -p .claude` at
   repair time is enough.
2. **No stale marker files.** `.claude/.pipeline-active` left behind by an
   aborted run puts the repository in a permanently gated state: every write
   outside `specs/`, `planning/` and `.claude/` is denied, with a message about a plan gate
   for a run that ended days ago. Check for it, and check whether a run is
   genuinely in progress before proposing its removal.

   ```sh
   ls -la .claude/.pipeline-active .claude/.plan-approved 2>/dev/null
   ```

   `.claude/.plan-approved` present *without* `.claude/.pipeline-active` is
   inert but still stale — report it.

3. **Markers are ignored by git.** They are run state, not content. Check
   `.gitignore` for coverage, and check whether either file is already tracked:

   ```sh
   git check-ignore -v .claude/.pipeline-active .claude/.plan-approved
   git ls-files --error-unmatch .claude/.pipeline-active 2>/dev/null
   ```

   Read the exit codes carefully — both invert the intuitive reading, and
   misreporting them is worse than not checking:

   - `git check-ignore` exits **1 when nothing matched**, meaning the markers
     are *not* ignored. That is the finding. Exit 0 with a printed rule is the
     healthy case.
   - `git ls-files --error-unmatch` exits **1 when the file is not tracked**,
     which is the healthy case. Exit 0 means it is committed.

   A committed `.pipeline-active` gates every clone of the repository, for
   everyone.

---

## Step 6 — Check the rest against the document structure

The ladder is three files. A repository that predates the pipeline usually has
many more documents that also fell out of place: SpecKit folders, specs and
evidence in older layouts, docs that duplicate one another, instructions for
other agent tools. The saboteur-labs document structure says where each of these
belongs. Find every one and report it, so the human sees the whole migration,
not only the part that blocks a run.

**Locate the standards repository,** written `<standards>` below: a directory
holding `project-structure/documents/README.md`. Look beside the ai-workflows
checkout first, then search the directories you can read. If you cannot find
it, ask me for its location. Only what the standards repository has merged to
its default branch is guidance, and `unsorted/` never is. Check the checkout
before you read it:

1. `git -C <standards> fetch --quiet origin`. If that fails, for example
   offline or without credentials, say so in the report and go on with the
   local `origin/HEAD`.
2. `git -C <standards> rev-parse HEAD origin/HEAD` prints the same commit
   twice, and `git -C <standards> diff --quiet HEAD` exits 0.

If either check fails, stop and tell me which, with the branch the checkout is
on. Do not switch, pull or stash it yourself. Once it passes, the guidance is
`git -C <standards> ls-files`, minus `unsorted/`. Do not cite an untracked file
or anything under `unsorted/`.

**Read what places files and what each one holds.** The document structure is
the files in `<standards>/project-structure/documents/`; its `README.md` lists
which file holds each section. Read:

- in `README.md`: Layout, and "Quick reference: where does this go?";
- in `records.md`: "What each document holds" (both columns);
- in `docs.md`: "Agent instruction files";
- in `repository.md`: "How long a document may grow", and "Existing apps";
- `spec-kit-migration.md`, if the repository has SpecKit folders
  (`specs/NNN-name/`).

If a section is not in the file named here, find it through `README.md`'s list
and name the file you used in the report.

**Sort every tracked file that is not source code or its configuration** into
one of five groups:

- **In place.** It is where the structure puts it, and for a current-truth
  document, its content passed the check below. Never call a directory in place
  from its path or from a sample of its files.
- **A record that stays.** The Existing apps rules keep it as history, such as
  a shipped spec or an experiment log that refers to features by number. Say
  which rule keeps it.
- **Out of place.** Give its path now, the path the structure gives it, and the
  rule or table row that says so.
- **Stub or duplicate.** A page that only says where its content moved, or a
  second document covering the same subject as another. Name the document that
  holds the content.
- **Not placed.** The structure says nothing about it. Each is a question for
  the human; do not guess a home for it.

```sh
git ls-files | grep -v -e node_modules | awk -F/ '{print $1"/"$2}' | sort | uniq -c | sort -rn
```

Start from that count of tracked files by top two directories, then read enough
of each group to place it. Report large trees as counts by pattern (for
example, "213 experiment logs under `specs/features/*/experiments/`"), not file
by file. Include untracked files that are not ignored, marked as untracked.

**Check the content of every current-truth document,** whatever its path:
everything under `docs/` and `planning/`, every `CLAUDE.md` and `AGENTS.md`,
and the Markdown files at the repository root. Read each one whole, and compare
it with its row of "What each document holds" (for an agent instruction file,
with the Agent instruction files rules). For each file, report:

- what it holds that its row says it does not hold, such as status or release
  history, PR numbers and merge commits, verification results and who checked
  what, design rationale, task lists, or open questions;
- how many lines that is, and how long the file is;
- where the structure puts that content, usually the record of the feature that
  produced it.

A search can find candidates (for example, lines naming PR numbers, commits,
dates or feature and task numbers), but it is not the finding: a date belongs
in an ADR, and a PR number can be a fair link. Read the lines before you count
them. Where there are many documents, split the reading across read-only
subagents by directory, give each the table row and the rules, and combine
their reports; check one or two of their findings yourself before you report.

**Check every document's length** against "How long a document may grow":
count the words (`wc -w`) of every current-truth document and every record in
`specs/` written for people, and report each one past its limit, with its
count, its limit and whether the limit is hard or soft. List agent instruction
files first, because they load in every session or whenever their package is
touched. A record past its limit is fixed: report it, and propose no split. For
a current-truth document past its limit, the repair is the one that section
gives: first move out what its row says it does not hold (the content check
above), then split what is still over.

This step is read-only, like the rest of the inventory.

---

## Step 7 — The report

Present one report covering everything. Structure it as:

### Repository

One sentence on what it is, and its path.

### Ladder

| Rung | Artifact | Found at | Validates | Finding |
| ---- | -------- | -------- | --------- | ------- |

`Validates` is the validator's verdict — `pass`, `fail (N)`, `warn`, or `n/a`
for the concept, which has no schema. `Finding` is one line. Put the full
validator output for each failing document below the table, unedited.

### Path convention

Where specs live, whether that is inside the hook's exemption, and the two
resolutions if it is not.

### Plumbing

The three checks, with what you found.

### Outside the structure

The five groups from Step 6, each as a table of path or pattern, count, where
the structure puts it, and the rule that says so. Then the content check, one
row per current-truth document with content it should not hold: the file, its
length, the kinds of content and their line counts, and where each goes. Then
the length check, one row per document past its limit: the file, its word
count, its limit, hard or soft, and the proposed repair or "fixed record". Put
"Not placed" last, as numbered questions.

### Proposed repairs

A numbered list. Each entry: what would change, which agent or skill does it,
and what it costs. Order by what unblocks the most — plumbing first, because it
is mechanical and cannot be wrong; reconstructed documents last, because they
need the most human input.

Separate the ones you can do mechanically from the ones that need the human's
own knowledge of what the product is for. Do not merge them into one list of
"fixes" — the second kind is not a fix, it is an interview.

Files outside the structure are not all moved at onboarding. The Existing apps
rules move an existing app into the structure feature by feature. Propose a
migration order instead: SpecKit folders first, then each feature's documents
and evidence, then the docs. List each move as its own numbered repair, so the
human can approve some now and leave the rest for the run that next touches
that feature.

---

## GATE — stop here

Present the report and stop. Ask which repairs to make, by number. Do not begin
any repair, including a mechanical one, until the human answers.

If they decline all of them, the report is the deliverable. Offer to save it to
a file and stop.

---

## Step 8 — Repair what was approved

Work in the order below, and re-validate after every artifact.

**Plumbing.** Do these yourself — `mkdir -p .claude`, remove stale markers, add
the `.gitignore` entries. If a marker file is tracked in git, `git rm --cached`
it and say so.

**Moving misplaced artifacts.** `git mv` so history follows the file, then find
and update every reference:

```sh
grep -rn "old/path" --include="*.md" . | grep -v node_modules
```

Validate each artifact again after the move — the location `WARN` should clear.

**Rung 1, a missing concept.** Run `saboteur-ideate-project` **yourself, in this
session.** It asks clarifying questions and only the human can answer them, so
it cannot be delegated to a subagent. Save the result to `specs/concept.md`.

For a repository with substantial existing code, seed the interview rather than
starting cold: run `saboteur-explain-codebase`, and `saboteur-surface-architecture-decisions`
if the decisions are undocumented, and bring their output in as material. It
makes the questions sharper. It does not make the answers yours to give.

Mark the result as reconstructed, in the document, with the date and the fact
that it was inferred from an existing codebase.

**Rung 2, a missing or invalid product spec.** Delegate to
`saboteur-spec-manager`: run `saboteur-write-product-spec` against the concept,
saving to `specs/product.md`. Validate against `sab.product-spec/2`.

For an existing product, the spec has to cover behaviour that already ships as
well as what comes next. A product spec that describes only the future silently
un-specifies everything the repository already does, and the next feature list
will not account for it. Built work keeps the milestone the concept gives it:
whether it is built is its status, and a status lives only in
`planning/index.md` (`Status: shipped`). Never add a milestone such as `Shipped`
to the concept, and never move features between milestones to show what is
built.

Then run triage: delegate to `saboteur-oq-triage` against the artifact, present
its "Resolved from evidence" proposals for confirmation and its "Needs your
decision" items as numbered questions, collect the answers, and delegate back to
`saboteur-spec-manager` in edit mode to fold them in. Re-validate.

An onboarding pass leaves more open questions than a fresh run, because it is
recovering decisions nobody wrote down. That is the point — resolve them here,
where they can be answered once, rather than letting each future run answer them
by implication.

**Rung 3, a missing or invalid feature list.** Delegate to
`saboteur-spec-manager`: run `saboteur-break-into-features` against the product
spec, writing `planning/index.md`. Validate against `sab.feature-index/1`,
with the coverage cross-check above.

Mark the features that already ship (`- Status: shipped`). The list's job here is to make the next
run's Gate 2 a real choice, and a list that offers already-built features as
candidates makes it a worse one.

Decide what ships from the code and the commit history. A task list's boxes are
a record and may never have been ticked, so they are not evidence that work is
unbuilt.

**An invalid artifact you did not write.** Route the repair through
`saboteur-spec-manager` in edit mode with the validator output attached. Do not
hand-patch a document to make a validator pass — an ID renumbered by hand to
close a gap breaks every reference to it, and the cross-reference checks will
find that later, in a worse place.

An existing concept or product spec is a record. Follow the document
structure's Existing apps rules: repair its form only, such as its path, its
header fields, its heading format, and its open questions moved to
`planning/questions.md`. Keep its requirements, its wording and its milestone
scope and grouping as they stand. Mark an existing product spec with an
`Onboarded` header field giving the date and the rule it is kept under
(`**Onboarded:** <date>, fixed as it stands (Existing apps)`). The validator then
reports the spec's requirement wording and its group headings as warnings, not
failures. Never rewrite a requirement or rename a group heading to pass. Each
feature's milestone goes in its `planning/index.md` entry instead. If the spec
leaves out a milestone the concept sets, do not write requirements for it: that
milestone gets its milestone record when it is taken up.

A question or decision moved out of an existing document keeps when it was
first recorded: tag it `Owner` with the date of the commit that first added it
(`git log -S '<ID>:' --format=%cs -- <old path> | tail -1`), never the date of
the onboarding run. If git has no history for it, use the onboarding date and
say so in its Impact or Evidence.

**Files outside the structure.** Move only the ones the human approved, to the
path the structure gives, with `git mv`, then update references as above.
Follow the Existing apps rules: a moved record changes only in form, and
current-truth documents (`docs/`, `planning/`, `CLAUDE.md`) are the ones
updated to new paths and slugs. A SpecKit folder follows
`spec-kit-migration.md`, including its entry in `planning/index.md`, written by
`saboteur-spec-manager`.

**Content moved out of a current-truth document.** Moving it is a form repair,
one numbered repair per document. The content goes, in its own words, to the
place the structure gives, usually the producing feature's `research/` or its
spec's Outcome; the current-truth document keeps what its row says it holds and
links to where the rest went. Remove a stub only once nothing links to it.

**A document still past its length limit** after its content has moved out is
split as "How long a document may grow" says, one numbered repair per
document, instruction files first. Each part keeps its text in its own words;
links to the old file are updated in the same repair. A record past its limit
is not split.

---

## Step 9 — Close out

Report:

- Every repair made, with the artifact and its final validator verdict
- Every finding left unrepaired, and whose call that was
- Every open question resolved during triage, with the answer, because those are
  now load-bearing for every future run
- Which rungs the repository now stands at, and what the next `/saboteur-ship`
  run will therefore do
- What is still outside the structure, by count, and the migration order left
  to follow

Then say what remains unverified. Onboarding proves that documents exist and
conform. It does not prove they are true. A reconstructed product spec that
validates is a spec the human should read before the next run derives anything
from it — say that, rather than letting a green validator stand in for a review
nobody did.

Offer the next step: `/saboteur-ship <the next feature>`.

---

## What this skill does not do

- **It does not run the pipeline.** It writes no feature spec, no task list, and
  no code.
- **It does not backfill rungs 4 to 7** unless asked. See "The ladder" above.
- **It does not audit `sab.follow-up-work/1` documents.** Deferred-work records
  are produced by `implement-feature`; their absence does not block a run.
- **It does not apply standards other than the document structure.** Code
  layout, stacks, licensing and `package.json` metadata are a separate concern.
  Where documents belong is not: Step 6 checks it.
- **It does not decide what the product is.** Where the record is missing, it
  asks.
