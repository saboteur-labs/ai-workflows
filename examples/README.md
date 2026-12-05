# examples/

Worked end-to-end workflow demonstrations. Each example shows how to chain
prompts, skills, and tools together to complete a realistic development task.

| Example                                                        | Description                                                                |
| -------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [`spec-to-implementation/`](./spec-to-implementation/)         | Full feature workflow: spec → task breakdown → scaffold → implement → test |
| [`low-context-chunked-review/`](./low-context-chunked-review/) | Code review on a large file using chunking for small local models          |

## Schema conformance

The documents in `spec-to-implementation/` steps 01 and 02 show the planning
prompts' output as it was before they moved to the Saboteur document
structure. They were written against `sab.feature-spec/1` and `sab.tasks/1`,
which were retired on 2026-12-05 for `sab.feature-spec/2` and `sab.tasks/2`,
so they are kept as a historical example and are no longer validated. The
current shapes are in each prompt's `## Prompt` block and in
[`../schemas/`](../schemas/README.md).

When examples are written against a current schema, write them at the repo's
normal width. Conformance does not depend on where
lines break: the checker joins a list entry or field value that wraps onto
indented continuation lines, so a user story may carry its `so that` clause
and a requirement its `[US-n]` reference on the following line. A blank line
ends an entry, so prose after a list is never absorbed into it.
