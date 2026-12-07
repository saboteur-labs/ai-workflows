# Dependency map

Every file change in this repo has a set of coupled files that must be
updated in the same PR. This map defines those couplings. Consult it
before writing any change proposal.

A PR that does not satisfy these couplings will fail the
`validate-change-atomicity` CI check and be blocked from merging.

---

## How to read this map

Each entry defines a trigger (what changed) and the required co-changes
(what must also change). "Required" means the PR is blocked without it.
"Recommended" means no check enforces it, but a reviewer will expect it.

`tools/lib/check_atomicity.sh` is what actually blocks, and this map is
written to match it. Where the two disagree, the check wins and this file is
the bug. Note that the check fires on *any* change to a file, not only on
adding or removing one — modifying a prompt requires the same README update
that adding one does.

---

## Prompt changes

### Adding a new prompt file

| File to update      | Required / Recommended | What to change                                                     |
| ------------------- | ---------------------- | ------------------------------------------------------------------ |
| `prompts/README.md` | **Required**           | Add a row to the index table in the correct category section       |
| `CHANGELOG.md`      | **Required**           | Add entry under `[Unreleased]` using `changelog-entry-template.md` |

### Modifying a prompt file

| File to update      | Required / Recommended | What to change                                            |
| ------------------- | ---------------------- | --------------------------------------------------------- |
| `CHANGELOG.md`      | **Required**           | Add entry describing what changed and why                 |
| `prompts/README.md` | **Required**           | The check fires on any prompt change, not just added or removed ones. Update the description column if the purpose changed; otherwise the row still has to be touched |

### Deleting a prompt file

| File to update         | Required / Recommended | What to change                          |
| ---------------------- | ---------------------- | --------------------------------------- |
| `prompts/README.md`    | **Required**           | Remove the row from the index table     |
| `CHANGELOG.md`         | **Required**           | Add entry noting the removal and reason |
| Any file linking to it | **Required**           | Remove or update the broken link        |

---

## Skill changes

### Adding a new skill directory

| File to update                | Required / Recommended                     | What to change                                               |
| ----------------------------- | ------------------------------------------ | ------------------------------------------------------------ |
| `skills/README.md`            | **Required**                               | Add a row to the index table in the correct category section |
| `CHANGELOG.md`                | **Required**                               | Add entry under `[Unreleased]`                               |
| Sibling `-minimal/` directory | **Required** (if `context-budget: medium`) | Create minimal variant                                       |

### Adding or modifying a skill's `references/` files

| File to update | Required / Recommended | What to change                                                 |
| -------------- | ---------------------- | -------------------------------------------------------------- |
| `CHANGELOG.md` | Recommended            | Note the reference file addition if it changes skill behaviour |

### Modifying a `SKILL.md` file

| File to update              | Required / Recommended | What to change                                                 |
| --------------------------- | ---------------------- | -------------------------------------------------------------- |
| A changelog                 | **Required**           | `CHANGELOG-repo-tools.md` if the skill declares `audience: repo`, otherwise `CHANGELOG.md` — see "Which changelog a skill logs to" below |
| `skills/README.md`          | **Required**           | Update the skill's row. Applies at any depth                   |
| Sibling `-minimal/SKILL.md` | Recommended            | Check if the minimal variant needs updating to stay consistent |

### Deleting a skill directory

| File to update                | Required / Recommended | What to change                   |
| ----------------------------- | ---------------------- | -------------------------------- |
| `skills/README.md`            | **Required**           | Remove the row                   |
| `CHANGELOG.md`                | **Required**           | Add entry noting the removal     |
| Any file linking to it        | **Required**           | Remove or update the broken link |
| Sibling `-minimal/` directory | **Required**           | Delete minimal variant too       |

---

## Guide changes

### Adding a new guide file

| File to update                                         | Required / Recommended | What to change                                      |
| ------------------------------------------------------ | ---------------------- | --------------------------------------------------- |
| Parent directory `README.md`                           | **Required**           | Add a row to the status table                       |
| `guides/README.md`                                     | Recommended            | Update the parent directory description if relevant |
| `CHANGELOG.md`                                         | **Required**           | Add entry under `[Unreleased]`                      |
| `skills/repo-maintenance/references/repo-structure.md` | Recommended            | Add the new file to the directory tree              |

### Adding a new guide subdirectory

| File to update                                         | Required / Recommended | What to change                                                   |
| ------------------------------------------------------ | ---------------------- | ---------------------------------------------------------------- |
| `guides/README.md`                                     | **Required**           | Add a row for the new subdirectory                               |
| `CHANGELOG.md`                                         | **Required**           | Add entry                                                        |
| `skills/repo-maintenance/references/repo-structure.md` | **Required**           | Add the new directory                                            |
| New `README.md` in the directory                       | **Required**           | Create using `templates/structures/directory-readme-template.md` |

### Modifying a guide file

| File to update                       | Required / Recommended | What to change                             |
| ------------------------------------ | ---------------------- | ------------------------------------------ |
| `CHANGELOG.md`                       | **Required**           | Add entry                                  |
| Parent directory `README.md`         | **Required**           | Update the file's row — the check fires on any change to a guide, not only on adding one |
| `verified-against` field in the file | Recommended            | Update if external claims were re-verified |

### Completing a stub guide (`🔲 Stub` → `✅ Done`)

| File to update               | Required / Recommended | What to change                    |
| ---------------------------- | ---------------------- | --------------------------------- |
| Parent directory `README.md` | **Required**           | Update status column to `✅ Done` |
| `CHANGELOG.md`               | **Required**           | Add entry                         |

---

## Example changes

### Adding a new example directory

| File to update       | Required / Recommended | What to change               |
| -------------------- | ---------------------- | ---------------------------- |
| `examples/README.md` | **Required**           | Add a row to the index table |
| `CHANGELOG.md`       | **Required**           | Add entry                    |

### Adding or modifying a step file in an existing example

| File to update        | Required / Recommended | What to change                                                        |
| --------------------- | ---------------------- | ---------------------------------------------------------------------- |
| `examples/README.md`  | **Required**           | This is the file the check looks for — any change under `examples/` needs it, not the example's own README |
| Example's `README.md` | Recommended            | Add or update the step in the steps table                             |
| `CHANGELOG.md`        | **Required**           | Add entry                                                             |

---

## Template changes

### Modifying any file in `templates/`

| File to update                    | Required / Recommended | What to change                                                   |
| --------------------------------- | ---------------------- | ---------------------------------------------------------------- |
| `CHANGELOG.md`                    | **Required**           | Add entry — note the template name and what changed              |
| Existing files using the template | Recommended            | Review for consistency; update if the change affects correctness |

Template changes require explicit human approval and may not be made by
agents without instruction.

---

## Pipeline changes

`pipeline/` holds the `saboteur-ship` machinery. These files are installed by
symlink into `~/.claude/`, so a change here is live on the next run with no
build step and no review — treat every edit as a deploy.

### Modifying any file in `pipeline/`

| File to update | Required / Recommended | What to change                              |
| -------------- | ---------------------- | ------------------------------------------- |
| `CHANGELOG.md` | **Required**           | Add entry naming the file and what changed  |

### Changing the ladder

The rung table in `pipeline/skills/saboteur-ship/SKILL.md` is the source of
truth. Every other in-repo copy must be updated in the same change.
`tools/lib/check_ladder.sh` blocks on disagreement, so this is enforced rather
than remembered.

| File to update                                    | Required / Recommended | What to change                            |
| ------------------------------------------------- | ---------------------- | ----------------------------------------- |
| `skills/saboteur-onboard-pipeline/SKILL.md`       | **Required**           | The ladder table, cell for cell           |
| Any file added later with a `## The ladder` table | **Required**           | Same — the check discovers carriers by heading |
| `CHANGELOG.md`                                    | **Required**           | Add entry                                 |
| `~/.claude/testbeds/ship-testbed.md`              | By hand                | Outside this repo; no check can reach it  |

Changing a rung's **path** additionally means checking
`pipeline/hooks/pipeline-gate.sh`: it exempts `specs/` and `planning/` from
the plan gate and denies everything else, so a rung that moves outside them
becomes a denied write mid-run unless the hook moves with it.

### Changing a record format

`skills/planning/record-formats/SKILL.md` holds the formats of the shared
records (open questions, product decisions) and is the source of their
schemas. The drift check compares each schema with the skill, but four
planning prompts also restate the open-question format in their own
`## Prompt` blocks, and those copies are checked against nothing. Change the
format in the skill alone and the check still passes while those prompts keep
asking for the old fields.

| File to update                                         | Required / Recommended | What to change                                     |
| ------------------------------------------------------ | ---------------------- | -------------------------------------------------- |
| `schemas/sab.<record>.v<N>.schema`                     | **Required**           | The schema whose `format-section:` changed; a new id if it tightens |
| `prompts/planning/*.md`                                | **Required**           | The copies of the open-question format in `write-product-spec.md` (full and low-context prompts), `write-pitch.md`, `write-requirements.md` and `write-feature-spec.md` |
| `pipeline/agents/specs-tasks/saboteur-oq-triage.md`    | **Required**           | The entry shape it reads and the fields it writes  |
| `pipeline/agents/specs-tasks/saboteur-spec-manager.md` | Recommended            | Schema ids it validates against                    |
| `CHANGELOG.md`                                         | **Required**           | Add entry                                          |

The rules for emptying the file live in the same places and change together:
an answered question's emptied heading is removed, and a file with no
questions left holds the single line `No open questions.`, which the next
question replaces. They are stated in `record-formats`, triage's Record mode,
spec-manager's Writing step 5, the five planning prompts that raise questions
(`break-into-features.md` included), and the wrap-ups of `write-product-spec.md`
and `write-feature-spec.md`, which answer them outside a run.

### Renaming a pipeline agent

Agent definitions are contracts. `saboteur-ship` delegates by name and expects a
particular report shape back, and nothing validates that pairing.

| File to update                             | Required / Recommended | What to change                          |
| ------------------------------------------ | ---------------------- | --------------------------------------- |
| `pipeline/skills/saboteur-ship/SKILL.md`   | **Required**           | Every delegation naming the old agent   |
| `skills/saboteur-onboard-pipeline/SKILL.md` | **Required**          | Its repair-routing step names the agents |
| `pipeline/README.md`                       | **Required**           | The "What is here" table                |
| `CHANGELOG.md`                             | **Required**           | Add entry                               |

---

## Tool changes

### Modifying or adding a tool in `tools/`

| File to update    | Required / Recommended | What to change             |
| ----------------- | ---------------------- | -------------------------- |
| `tools/README.md` | **Required**           | Update usage documentation |
| `CHANGELOG.md`    | **Required**           | Add entry                  |

### Changing the derived task fields of `check-outputs.js`

`saboteur-feature-orchestrator` consumes `execution_waves`, `file_conflicts`
and `serial_runs` by name, and the saboteur-ship lead names the others at
Gate 6. Nothing validates that pairing.

| File to update                                     | Required / Recommended | What to change                                       |
| -------------------------------------------------- | ---------------------- | ---------------------------------------------------- |
| `pipeline/agents/saboteur-feature-orchestrator.md` | Recommended            | Any field it names that was renamed or redefined     |
| `pipeline/skills/saboteur-ship/SKILL.md`           | Recommended            | Gate 6 names the fields it presents                  |

### Renaming a schema's `doc:` name

`validate-rung.js` takes a schema's `doc:` name as its argument, so the
pipeline names it in text. Nothing validates that pairing.

| File to update                                         | Required / Recommended | What to change                                      |
| ------------------------------------------------------ | ---------------------- | --------------------------------------------------- |
| `pipeline/skills/saboteur-ship/SKILL.md`               | **Required**           | Every `validate-rung.js` call and the list of names |
| `pipeline/agents/specs-tasks/saboteur-spec-manager.md` | **Required**           | Writing step 7                                      |
| `pipeline/agents/specs-tasks/saboteur-oq-triage.md`    | **Required**           | Record step 5                                       |

---

## CI workflow changes

CI workflows may not be modified by agents without explicit human approval.
Any modification requires:

| File to update | Required / Recommended | What to change                             |
| -------------- | ---------------------- | ------------------------------------------ |
| `CHANGELOG.md` | **Required**           | Add entry describing the change and reason |

---

## Root file changes

### Modifying `README.md`

| File to update | Required / Recommended | What to change |
| -------------- | ---------------------- | -------------- |
| `CHANGELOG.md` | **Required**           | Add entry      |

### Modifying `CONTRIBUTING.md`

| File to update | Required / Recommended | What to change |
| -------------- | ---------------------- | -------------- |
| `CHANGELOG.md` | **Required**           | Add entry      |

### Modifying `AGENTS.md`

Requires explicit human approval. Cannot be modified by agents without
instruction. Required co-changes:

| File to update | Required / Recommended | What to change |
| -------------- | ---------------------- | -------------- |
| `CHANGELOG.md` | **Required**           | Add entry      |

---

## Which changelog a skill logs to

A skill whose `SKILL.md` declares `audience: repo` under `metadata:` logs to
`CHANGELOG-repo-tools.md`. Everything else logs to `CHANGELOG.md`. Both owe a
row in `skills/README.md` either way.

```
skills/repo-maintenance/          audience: repo  ->  CHANGELOG-repo-tools.md
skills/repo-maintenance-minimal/  audience: repo  ->  CHANGELOG-repo-tools.md
skills/freshness-check/           audience: repo  ->  CHANGELOG-repo-tools.md
skills/improve-prompt/            audience: repo  ->  CHANGELOG-repo-tools.md
everything else                                   ->  CHANGELOG.md
```

The split keeps the user-facing changelog a record of what changed for someone
consuming this knowledge base. Tuning the machinery that maintains the repo is
worth tracking, but it is not news to a reader who copied `implement-feature`
into their project.

Routing is by the declared field, never by path. `improve-agent/` sits at the
same depth as the repo tools and is not one of them — it tunes the user's own
agents, so it logs to `CHANGELOG.md`. A rule inferred from directory depth
would misfile it.

Adding a repo-tools skill means adding `audience: repo` to its frontmatter. Omit
it and the skill logs to the user-facing changelog, which no check can catch —
the field is the only signal of intent.

The `-minimal` sibling check still matches `skills/<category>/<name>/` only, so
a top-level skill with `context-budget: medium` is not blocked for a missing
minimal variant. `repo-maintenance/` and `repo-maintenance-minimal/` satisfy
that coupling by hand.

---

## Cross-cutting: link changes

When any file is renamed, moved, or deleted, all files that link to it
must be updated in the same PR. The `validate-links` CI check will catch
broken links after the fact, but the dependency map requires proactive
repair — do not submit a PR with known broken links expecting CI to
catch them.

**Finding links to a file:**

```sh
grep -r "filename-to-check" . --include="*.md" -l
```
