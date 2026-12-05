# Output schemas

Machine contracts for the prompts and skills whose output is consumed by an
agent rather than only read by a human.

The source carries the output format a model reads — a prompt in its `## Prompt`
block, a skill in the section its schema names — and the schema here carries the
same contract in a form a program can check. Neither is generated from the
other; instead `tools/lib/check-outputs.js --prompts` asserts they agree, so the
two halves cannot drift apart unnoticed.

Only sources with an agent downstream get a schema. `write-adr` and
`estimate-complexity` produce documents a person reads, and adding a contract
there would buy nothing.

| Schema | Source | Consumed by |
| --- | --- | --- |
| `sab.product-spec/2` | `write-product-spec` | `break-into-features`; coverage of `sab.feature-index/1` |
| `sab.feature-index/1` | `break-into-features` | the saboteur-ship lead at Gate 2; every later rung updates its entry |
| `sab.pitch/1` | `write-pitch` | `write-requirements`, `write-feature-spec` |
| `sab.requirements/1` | `write-requirements` | `write-feature-spec`; coverage of `sab.feature-index/1` |
| `sab.feature-spec/2` | `write-feature-spec` | `break-into-tasks`, an implementor |
| `sab.tasks/2` | `break-into-tasks` | an automated implementation runner |
| `sab.questions/1` | `record-formats` (skill) | `saboteur-oq-triage`, the lead at every gate |
| `sab.decisions/1` | `record-formats` (skill) | `saboteur-oq-triage` and every writer, as settled answers |
| `sab.follow-up-work/1` | `implement-feature` (skill) | the next implementation session; an orchestrator planning the next wave |

The paths and shapes are those of the Saboteur document structure. The `/1`
schemas of the product spec, feature spec, feature list and task list were
retired on 2026-12-05 when their prompts moved to it; documents written under
them can be checked against an ai-workflows checkout from before that date.

## Using it

```bash
# Do the schemas still match the formats authored in their prompts?
./tools/validate.sh --check outputs

# Does a produced document conform?
node tools/lib/check-outputs.js --doc specs/features/csv-export/csv-export.tasks.md --schema sab.tasks/2

# Does every requirement have exactly one owning feature? (coverage across documents)
node tools/lib/check-outputs.js --doc planning/index.md --schema sab.feature-index/1 \
  --against specs/product.md specs/features/*/*.requirements.md specs/amendments/*.md

# Parsed structure for an agent to consume (ordering, dependencies, done conditions)
node tools/lib/check-outputs.js --doc csv-export.tasks.md --schema sab.tasks/2 --json

# What schemas exist
node tools/lib/check-outputs.js --list
```

The `--json` output is derived on demand from the document, never authored
alongside it, so it cannot disagree with the prose you reviewed. It includes an
`execution_order` array — a dependency-respecting topological sort that an
orchestrator can walk directly.

## Writing a schema

Each file is `schemas/<id>.schema`, line-oriented, `#` for comments. Two-space
indentation marks a member of the construct above it.

### Header

```
schema: sab.tasks/2                        # stable id, referenced by --schema
doc: task-list                             # document kind
prompt: prompts/planning/break-into-tasks.md
output-path: specs/features/{slug}/{slug}.tasks.md
```

The prompt must declare `output-schema: sab.tasks/2` in its frontmatter. The
link is stated on both sides deliberately: a half-finished rename fails loudly
instead of silently disabling validation.

A schema may name a skill instead of a prompt, for output a skill produces
directly:

```
skill: skills/coding/implement-feature/SKILL.md
format-section: ## Deferred work
```

A skill that carries the formats of several documents declares them all,
each schema naming its own section:

```
# in the skill's frontmatter, under metadata:
output-schemas: sab.questions/1, sab.follow-ups/1
```

A source declares `output-schema:` or `output-schemas:`, never both. Each schema
it lists must exist, and each schema naming the source must be in its list.

Declare `prompt:` or `skill:`, never both. A skill has no `## Prompt` block, so
`format-section` names the section whose fenced block holds the authored format
— that block is what the drift check reads. The reciprocal `output-schema:` goes
under the skill's `metadata:` key, where the Agent Skills spec puts frontmatter
it does not define, rather than at the top level as a prompt's does.

`output-path` is where the document belongs, with `{slug}` standing for the
kebab-cased name of the thing it covers and `{n}` for a number
(`specs/amendments/{n}-{slug}.md`). Location is part of the contract —
downstream agents find these documents by convention, so a correct document in
an ad-hoc place still breaks the pipeline. It is required for any prompt marked
`skill-saves-document: true`; without it the compiled skill would have to ask or
guess, which is what this replaced.

`scripts/build-dist.js` turns it into a definite instruction in the compiled
skill. Prompts with no schema get a footer that says *ask* — never infer a
location from whichever folder looks relevant.

Validation reports a document filed somewhere else as a warning rather than an
error, since a repository may legitimately keep specs under its own layout.

### `item` — a repeating entity

```
item Task | min:1
  heading: ### Task {id:int}: {title:text}
  field: Done when | required | text
  field: Depends on | required | refs:Task.id or none
  field: Notes | optional | text
  field: Done | required | checkbox
```

Field order is part of the contract — the drift check enforces that the
authored format lists them in the same order.

Fields are written `**Label:** value` by default. `fields: bullet` switches
an item to `- Label: value` lines, the form the Saboteur document structure
uses for index and register entries; indented lines below a field continue
its value. The drift check then looks for `- Label:` in the authored format.

```
item Feature | min:1
  heading: ### {id:slug}
  fields: bullet
  field: Status | required | enum-prefix:planned,in progress,shipped,dropped
  field: Milestone | required | values-from:milestones,chore
```

A heading capture other than `int` is text, so `{id:slug}` gives an item a
name for its ID, and `acyclic` then reads its dependencies as comma-separated
names rather than numbers.

Field options beyond the type:

- `enum:a,b` — the value is exactly one of the words.
- `enum-prefix:a,b` — the value starts with one of the words, and may go on
  (`dropped`, followed by a link to the decision).
- `values-from:milestones,<literal>…` — the value is one of the product's
  current milestones or a listed literal. The milestones are the bold
  lead-ins (`**MVP** — …`) of `### Feature Milestones` in the nearest
  `specs/concept.md` above the document, then every
  `specs/amendments/<n>-*.md` in numeric order applying its
  `- Adds milestone: X`, `- Renames milestone: X -> Y` and
  `- Drops milestone: X` lines. With no concept above the document, it warns
  once and passes. The same option on a section's `group:` checks each group
  heading: `group: milestone | heading:### {milestone:text} Requirements | values-from:milestones`.

### `section` — a fixed heading, optionally holding a list

```
section Functional requirements | required
  heading: ## Functional requirements
  list: numbered | min:1 | id:FR-{n:int} | match:\b(MUST|SHOULD|MAY)\b | refs:US.id

section Summary | required
  heading: ## Summary
  bullet: Total tasks | required | int | eq:count(Task)
```

List options: `min` / `max` cardinality, `id:PREFIX-{n:int}` for stable IDs,
`match:<regex>` the entry text must satisfy, `empty-literal:<text>` for the
sanctioned "nothing here" phrasing (e.g. `None identified.`).

`|` separates attributes, so a pipe inside one is written `\|`:
`match:\b(MUST\|SHOULD\|MAY)\b`. The retired `/1` schemas wrote that
pattern unescaped, so it parsed as `match:\b(MUST`, an invalid regex, and the
check was skipped. Two conditions on one entry are written as lookaheads:
`match:^(?=.*\bFR-\d+)(?=.*\b(MUST\|SHOULD\|MAY)\b)`.

`match:` applies only to entries with an ID. Two options apply to every entry,
and also to item fields and section bullets:

- `tag:decision` requires the decision tag of the Saboteur document
  structure: `(Gate n, YYYY-MM-DD)`, `(Checkpoint n, YYYY-MM-DD)` or
  `(Owner, YYYY-MM-DD)`. The pattern is named in the engine rather than
  written in each schema, so it has one home. `tag:decision-bare` is the
  same tag without parentheses, as a whole value (`Raised: Gate 3, 2026-11-09`).
- `forbid:MUST,SHOULD,MAY,FR-` rejects each listed word, matched whole and
  case-sensitively. An item ending in `-` is an ID prefix and matches only
  before digits (`FR-` matches `FR-12`, not `FR-mode`).

```
section Decisions | required
  heading: ## Decisions
  list: bullet | min:0 | tag:decision

item Roadmap entry | min:0
  heading: ### RM-{id:int}: {title:text}
  field: Direction | required | text | forbid:MUST,SHOULD,MAY,FR-,US-
```

`forbid:` also works as a member line of a section, where it checks the
section's whole body, prose included:

```
section Core idea | required
  heading: ## Core idea
  forbid: MUST,SHOULD,MAY,FR-,US-
```

Bullet option `eq:count(Item)` asserts a stated total matches what the document
actually contains — this is what catches a summary that says four tasks over a
list of two.

### `graph` — whole-document invariants

```
graph
  unique: Task.id                  # no duplicate IDs
  sequential: Task.id              # IDs run 1..n with no gaps
  acyclic: Task.Depends on         # no dependency cycles
  precedes: Task.Depends on        # a dependency must appear earlier
  partition: Feature.Requirements covered   # each requirement claimed once
  resolves: FR.refs -> US.id       # every [US-N] reference exists
```

`resolves: FR.blocked -> OQ.id` matches `[BLOCKED: OQ-N]` markers instead of
plain references.

### `coverage` — ownership across documents

```
coverage: Feature.Owns       # the item field that claims ownership
coverage-ids: FR,US          # the ID kinds it claims (default: FR)
```

Header lines, beside `schema:`. With them, `--against` takes several files, and
the check runs across all of them:

- **Defined:** every ID of a covered kind in the `--against` files.
- **Retired:** every ID named after `Supersedes` on a line of those files.
- Every defined, unretired ID is owned by exactly one entry. No entry owns a
  retired ID or one no file defines. A range (`FR-1–FR-9`) is an error; IDs
  are listed one by one.

IDs keep their kind, so `US-48` and `FR-48` are different. (`partition`
compares bare numbers, so it cannot check a field that mixes kinds.) A schema
without `coverage:` keeps the one-file check: every `FR` in the spec claimed
through a field named like `Requirements covered`.

## Versioning

The version lives in the schema id (`sab.tasks/2`). Change the contract in a way
that would invalidate existing documents — renaming a field, adding a required
one, tightening a matcher — and cut a new id rather than editing in place, so
documents already produced can still be validated against the schema they were
written under. Loosening a constraint can be done in place.
