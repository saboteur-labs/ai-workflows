# pipeline/

The `saboteur-ship` pipeline: the skill that leads a run, the subagents it
delegates each stage to, and the hook that enforces the plan gate.

Unlike the rest of this repo, these files are **Claude Code-specific** and are
not model- or interface-agnostic. They are machinery, not reference content —
you install them once and invoke them, rather than copying them into a project.
The scoping is the same as `dist/claude/` (built by
[`../scripts/build-dist.js`](../scripts/build-dist.js)): a subtree that targets
one interface, inside a repo whose content is otherwise portable.

---

## What is here

| File                                        | Role                                                             |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `skills/saboteur-ship/SKILL.md`             | The pipeline lead. Runs in the main session and holds every gate  |
| `agents/saboteur-feature-orchestrator.md`   | Drives implementation, delegating tasks and committing each one   |
| `agents/saboteur-task-implementor.md`       | Implements a single task toward a feature                         |
| `agents/specs-tasks/saboteur-spec-manager.md` | Writes and edits every spec artifact except the pitch            |
| `agents/specs-tasks/saboteur-oq-triage.md`  | Triages an artifact's questions in `planning/questions.md`, then records the answers |
| `agents/maintenance-upkeep/saboteur-scribe.md` | Reconciles documentation against what shipped                  |
| `hooks/pipeline-gate.sh`                    | `PreToolUse` hook: denies writes until the plan gate clears       |

The onboarding skill for repositories that predate the pipeline is *not* here —
it is a normal skill at
[`../skills/saboteur-onboard-pipeline/`](../skills/saboteur-onboard-pipeline/),
because it is invoked on demand rather than being part of a run.

A run follows the Saboteur document structure: concept, `specs/product.md`,
`planning/index.md`, then for one feature at a time its pitch, requirements,
spec and task list, with every open question in `planning/questions.md`. The
lead writes the concept and the pitch itself, with you, because both are
written through a question phase only the main session can hold.

Leave open questions to the run. When a document raises questions, triage
checks them against the records and the lead brings the rest to you at that
document's gate, with options and a recommendation. Answering earlier skips
that check, and editing `planning/questions.md` by hand removes a question
without recording its decision or changing the requirements it affects.

A run chooses its approval mode at Gate 0. `standard` stops at every gate.
`delegated` accepts evidence-backed triage answers at high confidence, merges
the requirements, feature-spec and task-list gates (4, 5 and 6), and lets
approval at Gate 8 push the branch and open the PR. In both modes, decisions,
halts, the choice of feature, the pitch and the review before merge stop the
run.

A run can also be a demo. Demo mode, chosen at Gate 0, is for showing the
pipeline to people who use AI only in a chat app: the lead opens with a short
orientation, explains in plain words what happened before every gate, and ends
with a recap counted from the run. It changes what the lead says, not what the
run does.

When the repository has no root `CLAUDE.md` and no recorded decision
declining one, Gate 0 also asks whether to write one, as the document
structure requires from a repository's first pull request. The default is to
write it: the scribe writes the structure's minimum at Stage 8, once the code
and its commands exist. A decline is recorded in `specs/product.decisions.md`.

---

## Declaring surfaces

A project lists the environments a user-facing change must work in under a
`## Surfaces` heading in its root `CLAUDE.md` (or `AGENTS.md`). One line per
surface: its name, how to reach it, and `agent` if an agent can exercise it
or `hardware` if only a person with the device can. A surface may add an
indented `Smoke:` line in one of two forms:

- a command in backticks, runnable as given from the repository root on the
  feature branch, prerequisites included, that exits non-zero on failure;
- `run book <path>`, a file of steps for checks that start services or a
  background server.

```markdown
## Surfaces
- Desktop browser, 1280×800 — `pnpm dev`, Playwright — agent
- Phone width, 412×915 — Playwright viewport — agent
- Dark colour scheme — Playwright dark mode — agent
- Home-network sharing over plain HTTP — standalone server on the LAN address — agent
  Smoke: `pnpm smoke:sharing`
- Hosted (Postgres, SMTP, production build) — Docker Compose — agent
  Smoke: run book `scripts/hosted-smoke/README.md`
- Packaged desktop app — `pnpm electron:build` — agent
- Android native on a device — `pnpm build:native`, install on the Pixel — hardware
```

A smoke runs only when the feature's task list cites its surface. The
orchestrator runs command smokes after the last wave. The lead follows run
books at Stage 8.5. A project with no `## Surfaces` section is offered
surfaces at Gate 6, once the task list shows what the feature touches. Only the
surfaces you confirm are used and written to `CLAUDE.md`; with none confirmed,
the run goes ahead without them.

---

## Installing

Symlink each file to where Claude Code looks for it, so the installed copy
tracks this repo:

```sh
ln -s "$PWD/pipeline/skills/saboteur-ship"                 ~/.claude/skills/saboteur-ship
ln -s "$PWD/pipeline/agents/saboteur-feature-orchestrator.md" ~/.claude/agents/saboteur-feature-orchestrator.md
ln -s "$PWD/pipeline/agents/saboteur-task-implementor.md"  ~/.claude/agents/saboteur-task-implementor.md
ln -s "$PWD/pipeline/agents/specs-tasks/saboteur-spec-manager.md" ~/.claude/agents/specs-tasks/saboteur-spec-manager.md
ln -s "$PWD/pipeline/agents/specs-tasks/saboteur-oq-triage.md" ~/.claude/agents/specs-tasks/saboteur-oq-triage.md
ln -s "$PWD/pipeline/agents/maintenance-upkeep/saboteur-scribe.md" ~/.claude/agents/maintenance-upkeep/saboteur-scribe.md
ln -s "$PWD/pipeline/hooks/pipeline-gate.sh"               ~/.claude/hooks/pipeline-gate.sh
ln -s "$PWD/skills/documentation/write-user-guide"         ~/.claude/skills/write-user-guide
ln -s "$PWD/skills/planning/record-formats"                ~/.claude/skills/record-formats
```

The spec skills the agents run (`saboteur-write-product-spec`,
`saboteur-write-pitch`, `saboteur-write-requirements` and the rest) are built
from `prompts/` into `dist/claude/skills/` by `node scripts/build-dist.js`;
link each one the same way, and re-run the build after pulling.

Agents are linked file by file rather than by directory. `specs-tasks/` and
`maintenance-upkeep/` are groupings in `~/.claude/agents/` that may later hold
agents unrelated to the pipeline, and a directory symlink would silently pull
those into this repo.

`hooks/pipeline-gate.sh` is registered in `~/.claude/settings.json` by absolute
path. `bash` follows the symlink, so no settings change is needed — but the hook
runs on **every** `Write` and `Edit` in **every** repo, so a syntax error here
is not contained to pipeline runs. It is written to fail open at every step;
keep it that way.

**The symlink follows whatever branch this repo is checked out on.** Checking
out a branch without `pipeline/` removes the pipeline from your tooling until
you switch back.

---

## The ladder is checked

`skills/saboteur-ship/SKILL.md` **owns** the ladder — the rung table naming each
artifact, its path, and its schema. Other documents restate it, because an agent
mid-run cannot be expected to follow a link to find out where to write a file.

[`../tools/lib/check_ladder.sh`](../tools/lib/check_ladder.sh) asserts every
in-repo copy agrees with it cell for cell, and that every schema it names is one
`check-outputs.js` knows. It runs as part of `./tools/validate.sh`.

This matters more than a documentation nit: `hooks/pipeline-gate.sh` exempts
`specs/` and `planning/` from the plan gate and denies everything else, so a rung whose path
drifts in one document and not another surfaces as a denied write halfway
through someone's run — and a subagent that hits that denial loses its entire
run rather than retrying.

**One copy is not covered.** `~/.claude/testbeds/ship-testbed.md` carries a
fourth ladder and lives outside this repo deliberately — it is an answer key for
pipeline runs, and a testbed that ships its answers inside the repo under test
measures whether an agent can follow a document rather than whether the pipeline
drives itself. Nothing here can reach it. Update it by hand when the ladder
changes.

---

## Changing anything here

The propose-before-act rule in [`../AGENTS.md`](../AGENTS.md) applies. Two
additional cautions specific to this directory:

- **The hook is global.** It runs on every write in every repository on this
  machine. Test a change to it against a repository you do not mind breaking.
- **Agent definitions are contracts.** `saboteur-ship` delegates by agent name
  and expects a particular report shape back. Renaming an agent or changing what
  it returns breaks the lead silently — the run continues and produces something
  wrong rather than failing.
