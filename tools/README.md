# tools/

Shell-first utilities for working with the ai-workflows knowledge base.
All tools have a `.sh` entry point. Python and Node implementations of
heavier logic live in `lib/` and are called by the shell wrappers.

---

## fetch-prompt.sh

Fetch a prompt or skill from this repo and print it to stdout, copy it to
the clipboard, or install a skill into your project.

```sh
# Print a prompt (frontmatter stripped, ready to paste)
./tools/fetch-prompt.sh code/generate-unit-tests

# Print a skill's SKILL.md body
./tools/fetch-prompt.sh --skill coding/implement-feature

# Copy a prompt to clipboard
./tools/fetch-prompt.sh --copy planning/write-feature-spec

# Install a skill into .agents/skills/ in your current project
./tools/fetch-prompt.sh --install-skill coding/implement-feature

# List all available prompts with their context budget
./tools/fetch-prompt.sh --list

# List prompts in a specific category
./tools/fetch-prompt.sh --list code

# List available skills
./tools/fetch-prompt.sh --list --skill

# Fetch from remote (without cloning the repo)
./tools/fetch-prompt.sh --remote https://raw.githubusercontent.com/saboteur-labs/ai-workflows/main \
  code/generate-unit-tests
```

### Options

| Flag                | Description                                               |
| ------------------- | --------------------------------------------------------- |
| `--skill`           | Target the `skills/` directory instead of `prompts/`      |
| `--copy`            | Copy output to clipboard instead of printing              |
| `--install-skill`   | Copy skill directory to `.agents/skills/` in your project |
| `--list [category]` | List available prompts or skills                          |
| `--raw`             | Include frontmatter in output                             |
| `--remote <url>`    | Fetch from a remote base URL                              |
| `--base <path>`     | Override the local repo root path                         |
| `-q, --quiet`       | Suppress informational output                             |

---

## chunk-file.sh

Split a file into context-window-friendly chunks for processing with a
local or small-context model.

```sh
# Chunk a TypeScript file at default size (1500 tokens)
./tools/chunk-file.sh src/utils.ts

# Chunk at a smaller size with overlap
./tools/chunk-file.sh --size 1000 --overlap 100 src/large-module.ts

# Chunk a markdown doc by section headings
./tools/chunk-file.sh --mode sections docs/architecture.md

# Preview chunk plan without writing files
./tools/chunk-file.sh --dry-run src/utils.ts

# Show token estimate for a file
./tools/chunk-file.sh --stats src/utils.ts

# Write chunks to a specific directory
./tools/chunk-file.sh --output-dir /tmp/chunks src/utils.ts
```

Output files are named `<stem>.part-001.ext`, `<stem>.part-002.ext`, etc.

### Chunking modes

| Mode        | Best for                                    | Boundary detection              |
| ----------- | ------------------------------------------- | ------------------------------- |
| `auto`      | Default — detects from file extension       | Delegates to one of the below   |
| `functions` | Code files (TS, JS, Python, Go, Rust, etc.) | Function and class declarations |
| `sections`  | Markdown, docs, specs                       | Heading lines (`#`, `##`, etc.) |
| `lines`     | Any file type                               | Fixed line count                |

### Options

| Flag                     | Description                              | Default             |
| ------------------------ | ---------------------------------------- | ------------------- |
| `-s, --size <tokens>`    | Target chunk size                        | `1500`              |
| `-o, --overlap <tokens>` | Token overlap between chunks             | `100`               |
| `-m, --mode <mode>`      | `auto`, `lines`, `functions`, `sections` | `auto`              |
| `-d, --output-dir <dir>` | Output directory                         | Same as input file  |
| `-p, --prefix <str>`     | Output filename prefix                   | Input filename stem |
| `--dry-run`              | Preview only, no files written           | off                 |
| `--stats`                | Show token estimate and exit             | off                 |
| `-q, --quiet`            | Suppress informational output            | off                 |

### Processing chunks with a prompt

```sh
# Chunk a file, then run each chunk through a code review prompt
./tools/chunk-file.sh src/large-module.ts --output-dir /tmp/chunks

for chunk in /tmp/chunks/large-module.part-*.ts; do
  echo "--- Reviewing: $chunk ---"
  ./tools/fetch-prompt.sh code/code-review \
    | sed "s/{{CODE}}/$(cat "$chunk" | sed 's/[\/&]/\\&/g')/" \
    | your-model-cli
done
```

After reviewing all chunks, use
[`prompts/agent-orchestration/summarize-for-handoff.md`](../prompts/agent-orchestration/summarize-for-handoff.md)
to consolidate the results.

---

## validate.sh

Run all repo validation checks locally before pushing. Mirrors the full
CI check suite so failures are caught before they reach GitHub.

```sh
# Run all checks
./tools/validate.sh

# Run a single check
./tools/validate.sh --check links
./tools/validate.sh --check frontmatter
./tools/validate.sh --check atomicity
./tools/validate.sh --check placeholders
./tools/validate.sh --check outputs
./tools/validate.sh --check ladder
./tools/validate.sh --check freshness

# Only check files changed since last commit (fastest for pre-push)
./tools/validate.sh --changed-only

# Combine flags
./tools/validate.sh --check links --changed-only
```

### Checks and their CI equivalents

| Check          | Blocks merge? | What it verifies                                                      |
| -------------- | ------------- | --------------------------------------------------------------------- |
| `frontmatter`  | Yes           | Required fields, valid `context_budget`, skill name matches directory |
| `atomicity`    | Yes           | CHANGELOG + README index tables updated when content changes; a skill declaring `audience: repo` routes to `CHANGELOG-repo-tools.md` |
| `links`        | Yes           | All internal markdown links resolve to real files                     |
| `placeholders` | Yes           | No `{{PLACEHOLDERS}}` outside code fences, no stray stub markers      |
| `outputs`      | Yes           | The schema engine's tests pass, and each schema in `schemas/` agrees with the format authored in the prompt or skill it governs |
| `freshness`    | No (warns)    | `review-by` dates not expired or expiring within 30 days              |

Exit codes: `0` = all blocking checks passed, `1` = blocking failure,
`2` = warnings only (freshness).

---

## lib/

Implementations called by the shell entry points above. Individual check
scripts can also be run directly:

```sh
bash tools/lib/check_links.sh
bash tools/lib/check_freshness.sh
```

Implementations of heavier logic called by the shell wrappers. You do not
need to call these directly.

| File                        | Language | Purpose                                                         |
| --------------------------- | -------- | --------------------------------------------------------------- |
| `lib/check_frontmatter.sh`  | Shell    | Validates frontmatter fields and values in prompts and skills   |
| `lib/check_atomicity.sh`    | Shell    | Checks dependency-map couplings are satisfied for changed files |
| `lib/check_links.sh`        | Shell    | Verifies all internal markdown links resolve to real files      |
| `lib/check_placeholders.sh` | Shell    | Detects unfilled `{{PLACEHOLDERS}}` and stray stub markers      |
| `lib/check_freshness.sh`    | Shell    | Warns on expired or soon-expiring `review-by` dates             |
| `lib/check_outputs.sh`      | Shell    | Wrapper around the schema engine for `validate.sh` and CI       |
| `lib/check_ladder.sh`       | Shell    | Asserts every in-repo copy of the saboteur-ship ladder agrees   |
| `lib/check-outputs.js`      | Node.js  | Schema engine: drift check, document validation, derived JSON   |
| `lib/next-id.js`            | Node.js  | Next free ID of a kind (FR, US, OQ, D, FU, TD, RM, AMD, ADR), from the tree and git history |
| `lib/validate-rung.js`      | Node.js  | Validates one saboteur-ship rung in one command: the document, the shared records, index coverage |
| `lib/*.test.js`             | Node.js  | Tests for `check-outputs.js`, `next-id.js` and `validate-rung.js`, run by `check_outputs.sh` |
| `lib/chunk_file.py`         | Python   | Token-accurate chunking using tiktoken (stub)                   |
| `lib/fetch_prompt.js`       | Node.js  | Frontmatter parsing and remote fetch (stub)                     |

The check scripts contain real, runnable logic and are called by both
`validate.sh` and the CI workflows. The `chunk_file.py` and
`fetch_prompt.js` files are stubs pending implementation.

### Derived task fields

`check-outputs.js --doc <feature>.tasks.md --schema sab.tasks/2 --json` derives the
task graph that `saboteur-feature-orchestrator` executes from:

| Field                 | Meaning                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| `execution_waves`     | Dependency levels. Tasks in one wave do not depend on each other                                |
| `file_conflicts`      | Same-wave task pairs whose `Files` overlap. A directory entry (`src/`) overlaps every file under it |
| `critical_path`       | The longest dependency chain, as task ids in order. Compare with the declared `Critical path`     |
| `serial_runs`         | Stretches of consecutive single-lane waves (2–4 tasks) the orchestrator gives to one implementor   |
| `directory_entries`   | Tasks whose `Files` names a directory rather than a file                                         |
| `tasks_without_paths` | Tasks whose `Files` names no path at all, so no conflict can be detected for them                |

None of these affect the `--json` exit code: it is 1 on errors and 0
otherwise, warnings included. Without `--json`, a task in `tasks_without_paths`
is also a warning (exit 2), because only backticked paths are read: `src/a.js`
written without backticks counts as no path. The JSON is written in full
whether stdout is a terminal, a file or a pipe.

### Next free ID

The Saboteur document structure numbers requirements, questions and register
entries across the whole product and never reuses a number. Closed register
entries are removed, so the next free number is one above the highest used in
the working tree or in git history:

```sh
node tools/lib/next-id.js FR                      # next free FR number in this repo
node tools/lib/next-id.js D --count 3             # three consecutive free defect numbers
node tools/lib/next-id.js OQ --repo ../getwrite   # another repository
```

It counts tracked and untracked files (not ignored ones), every added or removed
line in `git log --all -p`, and for `AMD` and `ADR` the leading number of file
names in `specs/amendments/` and `specs/adrs/`. A stray match can only leave a
gap, never reuse a number. Measured on GetWrite (4,054 commits, 2026-12-03): 1.4
to 2.6 seconds per kind.

### Validate a rung

A saboteur-ship stage checks its document, the shared records, and the feature
index's coverage. `validate-rung.js` does all of it in one fixed command, run
from the product's repository root:

```sh
node tools/lib/validate-rung.js product-spec
node tools/lib/validate-rung.js requirements --slug capture
node tools/lib/validate-rung.js --list            # document names, schemas, paths
```

The argument is a schema's `doc:` name, and the path is that schema's
`output-path:`, so the schemas stay the only record of where each document
lives. After the named document it checks `planning/questions.md` and
`specs/product.decisions.md` when they exist, and `planning/index.md` coverage
against `specs/product.md` and every requirements and amendment file when the
index exists. Each check is a `check-outputs.js` run, so results match the
checker's; the exit code is the worst of them (0 pass, 1 fail, 2 warnings
only). For the derived task JSON, call `check-outputs.js --json` directly.

---

## Token estimation

`chunk-file.sh` estimates tokens as `character_count / 4`. This is a
conservative approximation. Actual token counts depend on the model's
tokenizer:

| Content type              | Chars/token (approx) |
| ------------------------- | -------------------- |
| English prose             | ~4–5                 |
| Mixed code                | ~3–4                 |
| Dense TypeScript/generics | ~2.5–3               |
| JSON/YAML                 | ~2–3                 |

When in doubt, use a smaller `--size` value. It is better to produce more
smaller chunks than to exceed the context window.

For accurate token counts, install `tiktoken` (OpenAI's tokenizer, works for
most models) and use `lib/chunk_file.py` once it is implemented:

```sh
pip install tiktoken
python3 tools/lib/chunk_file.py --stats src/utils.ts
```
