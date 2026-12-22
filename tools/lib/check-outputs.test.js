'use strict';

// Tests for the schema-DSL options added for the Saboteur document structure:
// escaped pipes, several schemas from one source, decision tags, forbidden
// words and multi-document coverage. Run: node --test tools/lib/

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const co = require('./check-outputs.js');

const REPO_ROOT = path.join(__dirname, '..', '..');

function validate(schemaText, docText, opts = {}) {
  const schema = co.parseSchema(schemaText);
  return co.validateDocument(co.parseDocument(docText, schema), schema, opts);
}

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'check-outputs-test-'));
}

function write(root, rel, text) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
  return full;
}

// ── Escaped pipes ────────────────────────────────────────────────────────────

test('an attribute line without \\| splits exactly as before', () => {
  // Every attribute line in the real schemas, split the old way and the new.
  for (const file of fs.readdirSync(path.join(REPO_ROOT, 'schemas'))) {
    if (!file.endsWith('.schema')) continue;
    const text = fs.readFileSync(path.join(REPO_ROOT, 'schemas', file), 'utf8');
    for (const line of text.split('\n')) {
      const m = line.trim().match(/^(?:item|section|field|bullet|list|group):?\s+(.+)$/);
      // Lines that use \| on purpose are covered by the next test.
      if (!m || !m[1].includes('|') || m[1].includes('\\|')) continue;
      const naive = m[1].split('|').map((s) => s.trim()).filter(Boolean);
      assert.equal(co.parseAttrs(m[1]).label, naive[0], `${file}: ${line}`);
    }
  }
});

test('\\| keeps a pipe inside a match pattern', () => {
  const a = co.parseAttrs('numbered | min:1 | id:FR-{n:int} | match:\\b(MUST\\|SHOULD\\|MAY)\\b | refs:US.id');
  assert.equal(a.opts.match, '\\b(MUST|SHOULD|MAY)\\b');
  assert.equal(a.opts.refs, 'US.id');
  assert.equal(a.opts.min, '1');
});

test('an escaped match pattern is applied to list entries', () => {
  const schema = [
    'schema: t/1',
    'section Requirements | required',
    '  heading: ## Requirements',
    '  list: numbered | min:1 | id:FR-{n:int} | match:\\b(MUST\\|SHOULD\\|MAY)\\b',
  ].join('\n');
  const ok = validate(schema, '## Requirements\n\n1. FR-1: The app MUST save.\n');
  assert.deepEqual(ok.errors, []);
  const bad = validate(schema, '## Requirements\n\n1. FR-1: The app saves.\n');
  assert.equal(bad.errors.length, 1);
  assert.match(bad.errors[0], /FR-1 does not match/);
});

// ── Several schemas from one source ──────────────────────────────────────────

function skillRepo(frontmatter) {
  const root = tmpdir();
  write(root, 'prompts/.keep', '');
  write(
    root,
    'skills/registers/SKILL.md',
    [
      '---',
      'name: registers',
      'metadata:',
      `  ${frontmatter}`,
      '---',
      '',
      '## Questions format',
      '',
      '```markdown',
      '### OQ-1: Question',
      '**Concerns:** doc',
      '```',
      '',
      '## Follow-ups format',
      '',
      '```markdown',
      '### FU-1: Follow-up',
      '**What:** work',
      '```',
      '',
    ].join('\n')
  );
  write(
    root,
    'schemas/t.questions.v1.schema',
    [
      'schema: t.questions/1',
      'skill: skills/registers/SKILL.md',
      'format-section: ## Questions format',
      'item Question | min:0',
      '  heading: ### OQ-{id:int}: {title:text}',
      '  field: Concerns | required | text',
    ].join('\n')
  );
  write(
    root,
    'schemas/t.follow-ups.v1.schema',
    [
      'schema: t.follow-ups/1',
      'skill: skills/registers/SKILL.md',
      'format-section: ## Follow-ups format',
      'item Follow-up | min:0',
      '  heading: ### FU-{id:int}: {title:text}',
      '  field: What | required | text',
    ].join('\n')
  );
  return root;
}

test('output-schemas lets one skill source several schemas', () => {
  const { entries, linkErrors } = co.loadSchemas(skillRepo('output-schemas: t.questions/1, t.follow-ups/1'));
  assert.deepEqual(linkErrors, []);
  assert.deepEqual(entries.map((e) => e.schema.id).sort(), ['t.follow-ups/1', 't.questions/1']);
  const questions = entries.find((e) => e.schema.id === 't.questions/1');
  assert.match(questions.sourceBody, /OQ-1/);
  assert.doesNotMatch(questions.sourceBody, /FU-1/);
});

test('a schema missing from a source\'s output-schemas list is a link error', () => {
  const { linkErrors } = co.loadSchemas(skillRepo('output-schemas: t.questions/1'));
  assert.equal(linkErrors.length, 1);
  assert.match(linkErrors[0], /declares "t.questions\/1" but .* claims "t.follow-ups\/1"/);
});

test('a source listing a schema no file provides is a link error', () => {
  const { linkErrors } = co.loadSchemas(
    skillRepo('output-schemas: t.questions/1, t.follow-ups/1, t.defects/1')
  );
  assert.equal(linkErrors.length, 1);
  assert.match(linkErrors[0], /"t.defects\/1" but no schemas/);
});

test('declaring both output-schema and output-schemas is a link error', () => {
  const root = skillRepo('output-schemas: t.questions/1, t.follow-ups/1');
  const skill = path.join(root, 'skills/registers/SKILL.md');
  fs.writeFileSync(skill, fs.readFileSync(skill, 'utf8').replace('metadata:\n', 'metadata:\n  output-schema: t.questions/1\n'));
  const { linkErrors } = co.loadSchemas(root);
  assert.ok(linkErrors.some((e) => /both "output-schema:" and "output-schemas:"/.test(e)));
});

test('the real repository still loads with no link errors', () => {
  assert.deepEqual(co.loadSchemas().linkErrors, []);
});

// ── Decision tags ────────────────────────────────────────────────────────────

const DECISIONS_SCHEMA = [
  'schema: t/1',
  'section Decisions | required',
  '  heading: ## Decisions',
  '  list: bullet | min:0 | tag:decision',
].join('\n');

test('tag:decision accepts the three forms on entries without IDs', () => {
  const doc = [
    '## Decisions',
    '',
    '- Capture refuses in a locked project. (Gate 1, 2026-11-09)',
    '- The fallback view is Edit. (Checkpoint 2, 2026-11-14)',
    '- Images wait for v2. (Owner, 2026-12-02)',
    '',
  ].join('\n');
  assert.deepEqual(validate(DECISIONS_SCHEMA, doc).errors, []);
});

test('tag:decision rejects a missing or malformed tag', () => {
  const doc = [
    '## Decisions',
    '',
    '- No tag at all.',
    '- Wrong date. (Gate 1, 9 Nov 2026)',
    '- Wrong form. (Gate C1, 2026-11-09)',
    '',
  ].join('\n');
  const { errors } = validate(DECISIONS_SCHEMA, doc);
  assert.equal(errors.length, 3);
  for (const e of errors) assert.match(e, /no decision tag; expected \(Gate n, YYYY-MM-DD\)/);
});

test('tag:decision on an item field', () => {
  const schema = [
    'schema: t/1',
    'item Amendment | min:1',
    '  heading: # AMD-{id:int}: {title:text}',
    '  field: Approved | required | text | tag:decision',
  ].join('\n');
  assert.deepEqual(validate(schema, '# AMD-1: Add v3\n**Approved:** (Owner, 2026-12-03)\n').errors, []);
  const { errors } = validate(schema, '# AMD-1: Add v3\n**Approved:** yes\n');
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Amendment 1: field "Approved": no decision tag/);
});

test('an unknown tag name is reported', () => {
  const schema = DECISIONS_SCHEMA.replace('tag:decision', 'tag:verdict');
  const { errors } = validate(schema, '## Decisions\n\n- Something. (Owner, 2026-12-03)\n');
  assert.match(errors[0], /unknown tag "verdict"/);
});

// ── Forbidden words ──────────────────────────────────────────────────────────

const ROADMAP_SCHEMA = [
  'schema: t/1',
  'item Roadmap entry | min:0',
  '  heading: ### RM-{id:int}: {title:text}',
  '  field: Direction | required | text | forbid:MUST,SHOULD,MAY,FR-,US-',
].join('\n');

test('forbid: passes clean text and reports each forbidden word', () => {
  const ok = '### RM-4: Menu bar\n**Direction:** Capture a thought from the macOS menu bar.\n';
  assert.deepEqual(validate(ROADMAP_SCHEMA, ok).errors, []);
  const bad = '### RM-4: Menu bar\n**Direction:** Users MUST capture from the menu bar, per FR-12.\n';
  const { errors } = validate(ROADMAP_SCHEMA, bad);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /contains "MUST"/);
  assert.match(errors[1], /contains "FR-12"/);
});

test('forbid: matches whole words, case-sensitively, and ID prefixes only before digits', () => {
  const doc = '### RM-4: Words\n**Direction:** Mayday must be MUSTARD-free in FR-mode.\n';
  assert.deepEqual(validate(ROADMAP_SCHEMA, doc).errors, []);
});

test('forbid: applies to section bullets and list entries', () => {
  const schema = [
    'schema: t/1',
    'section Summary | required',
    '  heading: ## Summary',
    '  bullet: Why | required | text | forbid:SHOULD',
    'section Notes | required',
    '  heading: ## Notes',
    '  list: bullet | min:0 | forbid:MAY',
  ].join('\n');
  const doc = '## Summary\n\n- Why: It SHOULD help.\n\n## Notes\n\n- It MAY wait.\n';
  const { errors } = validate(schema, doc);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /bullet "Why": contains "SHOULD"/);
  assert.match(errors[1], /section "Notes": entry .*contains "MAY"/);
});

// ── Coverage across documents ────────────────────────────────────────────────

const INDEX_SCHEMA = [
  'schema: t.index/1',
  'coverage: Feature.Owns',
  'coverage-ids: FR,US',
  'item Feature | min:1',
  '  heading: ### {slug:text}',
  '  field: Owns | required | text',
].join('\n');

function coverageFiles() {
  const root = tmpdir();
  return [
    write(root, 'specs/product.md', '- US-1: As a writer…\n1. FR-1: MUST save.\n2. FR-2: MUST sync.\n3. FR-3: MUST export.\n'),
    write(root, 'specs/features/sync/sync.requirements.md', '1. FR-4: MUST sync offline.\n   Supersedes FR-2. (Gate 1, 2026-11-09)\n'),
    write(root, 'specs/amendments/1-retire-export.md', '# AMD-1\n\n- Supersedes FR-3\n- FR-5: MUST export as Markdown.\n'),
  ];
}

const index = (...entries) => entries.map(([slug, owns]) => `### ${slug}\n**Owns:** ${owns}\n`).join('\n');

test('coverage passes when every live ID has one owner and retired IDs have none', () => {
  const doc = index(['editor', 'US-1, FR-1'], ['sync', 'FR-4'], ['export', 'FR-5']);
  assert.deepEqual(validate(INDEX_SCHEMA, doc, { against: coverageFiles() }).errors, []);
});

test('coverage tells US-1 and FR-1 apart', () => {
  const doc = index(['editor', 'US-1'], ['other', 'FR-1'], ['sync', 'FR-4'], ['export', 'FR-5']);
  assert.deepEqual(validate(INDEX_SCHEMA, doc, { against: coverageFiles() }).errors, []);
});

test('coverage reports unowned, doubly owned, retired and undefined IDs', () => {
  const doc = index(['editor', 'US-1, FR-1, FR-2'], ['sync', 'FR-4, FR-1'], ['ghost', 'FR-99']);
  const { errors } = validate(INDEX_SCHEMA, doc, { against: coverageFiles() });
  assert.ok(errors.some((e) => /Feature editor owns FR-2, which a Supersedes line retires/.test(e)), errors.join('\n'));
  assert.ok(errors.some((e) => /FR-1 is owned by both Feature editor and Feature sync/.test(e)));
  assert.ok(errors.some((e) => /Feature ghost owns FR-99, which no --against file defines/.test(e)));
  assert.ok(errors.some((e) => /not owned by any Feature: FR-5$/.test(e)));
});

test('coverage reports a range instead of expanding it', () => {
  const doc = index(['editor', 'US-1, FR-1–FR-4'], ['export', 'FR-5']);
  const { errors } = validate(INDEX_SCHEMA, doc, { against: coverageFiles() });
  assert.ok(errors.some((e) => /lists a range \(FR-1–FR-4\)/.test(e)), errors.join('\n'));
});

test('a schema without coverage: refuses a second --against file', () => {
  const schema = INDEX_SCHEMA.split('\n').filter((l) => !l.startsWith('coverage')).join('\n');
  const { errors } = validate(schema, index(['editor', 'FR-1']), { against: coverageFiles() });
  assert.match(errors[0], /declares no "coverage:", so it takes one --against file, not 3/);
});

test('parseTypedRefs keeps kinds and finds ranges', () => {
  assert.deepEqual(co.parseTypedRefs('US-48, FR-48, FR-151', ['FR', 'US']), {
    ids: ['US-48', 'FR-48', 'FR-151'],
    ranges: [],
  });
  assert.deepEqual(co.parseTypedRefs('FR-1..9', ['FR']).ranges, ['FR-1..9']);
  assert.deepEqual(co.parseTypedRefs('FR-1 to FR-9', ['FR']).ranges, ['FR-1 to FR-9']);
});

// ── Arguments ────────────────────────────────────────────────────────────────

test('--against takes every argument up to the next flag', () => {
  const args = co.parseArgs(['--doc', 'i.md', '--against', 'a.md', 'b.md', 'c.md', '--schema', 'x/1', '--json']);
  assert.deepEqual(args.against, ['a.md', 'b.md', 'c.md']);
  assert.equal(args.schemaId, 'x/1');
  assert.equal(args.json, true);
  assert.deepEqual(co.parseArgs(['--doc', 'f.md', '--against', 'p.md']).against, ['p.md']);
});

// ── Bullet fields ────────────────────────────────────────────────────────────

const BULLET_SCHEMA = [
  'schema: t/1',
  'item Entry | min:1',
  '  heading: ### FU-{id:int}: {title:text}',
  '  fields: bullet',
  '  field: Feature | required | text',
  '  field: What | required | text',
  '  field: Status | optional | enum-prefix:planned,in progress,shipped,dropped',
].join('\n');

test('fields: bullet reads `- Label: value` lines, with indented continuations', () => {
  const schema = co.parseSchema(BULLET_SCHEMA);
  const doc = co.parseDocument(
    '### FU-3: Cancel\n- Feature: android-share-capture\n- What: Cancel a capture\n  that never settles.\n',
    schema
  );
  assert.deepEqual(doc.items.Entry[0]._fields, {
    Feature: 'android-share-capture',
    What: 'Cancel a capture that never settles.',
  });
  assert.deepEqual(co.validateDocument(doc, schema).errors, []);
});

test('a bold-field entry under fields: bullet is missing its fields, not passed', () => {
  const r = validate(BULLET_SCHEMA, '### FU-3: Cancel\n**Feature:** x\n**What:** y\n');
  assert.equal(r.errors.length, 2);
  assert.match(r.errors[0], /missing required field "Feature"/);
});

test('the drift check looks for `- Label:` in a bullet-field format', () => {
  const root = tmpdir();
  write(root, 'schemas/t.v1.schema', [
    'schema: t/1', 'skill: skills/s/SKILL.md', 'format-section: ## Format', '',
    BULLET_SCHEMA.split('\n').slice(1).join('\n'),
  ].join('\n'));
  write(root, 'skills/s/SKILL.md', [
    '---', 'name: s', 'metadata:', '  output-schemas: t/1', '---', '', '## Format', '',
    '```markdown', '### FU-N: title', '- Feature: x', '- What: y', '- Status: planned', '```', '',
  ].join('\n'));
  const { entries, linkErrors } = co.loadSchemas(root);
  assert.deepEqual(linkErrors, []);
  assert.deepEqual(co.checkFormatDrift(entries[0]), []);
});

test('enum-prefix accepts a trailing link and rejects other words', () => {
  const ok = validate(BULLET_SCHEMA, '### FU-1: a\n- Feature: x\n- What: y\n- Status: dropped ([decision](d.md#x))\n');
  assert.deepEqual(ok.errors, []);
  const bad = validate(BULLET_SCHEMA, '### FU-1: a\n- Feature: x\n- What: y\n- Status: droppedish\n');
  assert.match(bad.errors[0], /expected it to start with one of planned, in progress, shipped, dropped/);
});

// ── Milestones ───────────────────────────────────────────────────────────────

const MILESTONE_SCHEMA = [
  'schema: t/1',
  'item Feature | min:1',
  '  heading: ### {id:slug}',
  '  fields: bullet',
  '  field: Milestone | required | values-from:milestones,chore',
  '  field: Depends on | required | text',
  'graph',
  '  acyclic: Feature.Depends on',
].join('\n');

function productRepo() {
  const root = tmpdir();
  write(root, 'specs/concept.md', [
    '## Concept: X', '', '### Feature Milestones', '',
    '**MVP** — the core.', '', '**v1** — useful.', '', '**v2** — more.', '',
    '### What This Is Not', '', '**Not a** — bold outside the section is ignored.',
  ].join('\n'));
  return root;
}

function validateAt(root, rel, schemaText, docText) {
  const full = write(root, rel, docText);
  return validate(schemaText, docText, { docPath: full });
}

test('values-from:milestones reads the concept and the listed literals', () => {
  const root = productRepo();
  const ok = validateAt(root, 'planning/index.md', MILESTONE_SCHEMA,
    '### a\n- Milestone: v1\n- Depends on: none\n\n### b\n- Milestone: chore\n- Depends on: a\n');
  assert.deepEqual(ok.errors, []);
  const bad = validateAt(root, 'planning/index.md', MILESTONE_SCHEMA, '### a\n- Milestone: Not a\n- Depends on: none\n');
  assert.match(bad.errors[0], /"Not a" is not a current milestone; expected one of MVP, v1, v2, chore/);
});

test('amendments add, rename and drop milestones in numeric order', () => {
  const root = productRepo();
  write(root, 'specs/amendments/2-rename.md', '# AMD-2\n- Renames milestone: v3 -> v3-desktop\n');
  write(root, 'specs/amendments/1-add.md', '# AMD-1\n- Adds milestone: v3\n- Drops milestone: v2\n');
  write(root, 'specs/amendments/10-later.md', '# AMD-10\n- Adds milestone: v4\n');
  assert.deepEqual(co.currentMilestones(path.join(root, 'planning/index.md')), ['MVP', 'v1', 'v3-desktop', 'v4']);
});

test('without a concept, milestone values warn once instead of failing', () => {
  const root = tmpdir();
  const r = validateAt(root, 'planning/index.md', MILESTONE_SCHEMA,
    '### a\n- Milestone: anything\n- Depends on: none\n\n### b\n- Milestone: else\n- Depends on: none\n');
  assert.deepEqual(r.errors, []);
  assert.equal(r.warnings.length, 1);
});

test('a group heading can draw its value from the milestones', () => {
  const schema = [
    'schema: t/1',
    'section Functional Requirements | required',
    '  heading: ## Functional Requirements',
    '  list: numbered | min:1 | id:FR-{n:int}',
    '  group: milestone | heading:### {milestone:text} Requirements | values-from:milestones',
  ].join('\n');
  const root = productRepo();
  const ok = validateAt(root, 'specs/product.md', schema,
    '## Functional Requirements\n\n### MVP Requirements\n\n1. FR-1: a\n\n### v1 Requirements\n\n2. FR-2: b\n');
  assert.deepEqual(ok.errors, []);
  const bad = validateAt(root, 'specs/product.md', schema,
    '## Functional Requirements\n\n### Beta Requirements\n\n1. FR-1: a\n');
  assert.match(bad.errors[0], /"Beta" is not a current milestone/);
});

test('a concept with milestones as headings reports that none were read', () => {
  const root = tmpdir();
  write(root, 'specs/concept.md', [
    '## Concept: X', '', '## Feature Milestones', '',
    '### MVP — the core', '', 'Text.', '', '### v1 — more', '',
  ].join('\n'));
  const r = validateAt(root, 'planning/index.md', MILESTONE_SCHEMA, '### a\n- Milestone: MVP\n- Depends on: none\n');
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /"MVP" is not a current milestone: specs\/concept\.md has none/);
  assert.match(r.errors[0], /\*\*MVP\*\* — …/);
  assert.match(r.errors[0], /Other allowed values: chore/);
});

test('slug IDs are referenced by name in acyclic checks', () => {
  const r = validate(MILESTONE_SCHEMA,
    '### a\n- Milestone: v1\n- Depends on: b\n\n### b\n- Milestone: v1\n- Depends on: `a`\n');
  assert.match(r.errors.join('\n'), /dependency cycle in Feature: a → b → a/);
});

// ── Section prose, bare tags, numbered paths ─────────────────────────────────

test('forbid: on a section checks its prose', () => {
  const schema = 'schema: t/1\nsection Core idea | required\n  heading: ## Core idea\n  forbid: MUST,FR-\n';
  assert.deepEqual(validate(schema, '## Core idea\n\nCapture a thought fast.\n').errors, []);
  const r = validate(schema, '## Core idea\n\nThe app MUST capture, per FR-12.\n');
  assert.equal(r.errors.length, 2);
});

test('tag:decision-bare takes the tag without parentheses', () => {
  const schema = [
    'schema: t/1', 'item Q | min:1', '  heading: ### OQ-{id:int}: {title:text}', '  fields: bullet',
    '  field: Raised | required | tag:decision-bare',
  ].join('\n');
  assert.deepEqual(validate(schema, '### OQ-1: a\n- Raised: Gate 3, 2026-11-09\n').errors, []);
  assert.deepEqual(validate(schema, '### OQ-1: a\n- Raised: Owner, 2026-12-02\n').errors, []);
  assert.equal(validate(schema, '### OQ-1: a\n- Raised: at gate 3\n').errors.length, 1);
});

test('{n} in an output path matches a number', () => {
  const schema = 'schema: t/1\noutput-path: specs/amendments/{n}-{slug}.md\nsection A | required\n  heading: # A\n';
  assert.deepEqual(validate(schema, '# A\n', { docPath: 'specs/amendments/4-retire-sync.md' }).warnings, []);
  assert.equal(validate(schema, '# A\n', { docPath: 'specs/amendments/retire-sync.md' }).warnings.length, 1);
});

// ── A worked product against the real schemas ────────────────────────────────

function realSchema(id) {
  const entry = co.loadSchemas(REPO_ROOT).entries.find((e) => e.schema.id === id);
  assert.ok(entry, `no schema ${id}`);
  return entry.schema;
}

function workedProduct() {
  const root = productRepo();
  const files = {
    'specs/product.md': [
      '# Product Spec: Inbox', '', '**Status:** Approved', '**Source concept:** [concept](concept.md)',
      '**Decisions:** [decisions](product.decisions.md)', '', '## Overview', '', 'Capture first.', '',
      '## Goals', '', '- A writer can capture.', '- A writer can find.', '- A writer can sort.', '- A writer can trust it.', '',
      '## Non-goals', '', '- Not a notes app.', '', '## Users', '', '**Writer**', 'Writes.', '',
      '## User Stories', '', '### MVP', '', '- US-1: As a writer, I want to capture so that nothing is lost.', '',
      '### v1', '', '- US-2: As a writer, I want to sort so that I find things.', '',
      '## Functional Requirements', '', '### MVP Requirements', '',
      '1. FR-1: The app MUST save a capture. [US-1]', '   Source: concept, Key Capabilities.',
      '2. FR-2: The app MUST work offline. [US-1]', '   Source: concept, Key Capabilities.', '',
      '### v1 Requirements', '', '3. FR-3: The app SHOULD sort captures. [US-2]', '   Source: concept.', '',
      '## Constraints', '', '- Phones first.', '', '## Out of Scope (Deferred)', '', '- Sharing.', '',
    ],
    'specs/amendments/1-replace-offline.md': [
      '# AMD-1: Replace offline', '', '- Supersedes FR-2', '', '4. FR-4: The app MUST queue captures offline. [US-1]', '',
    ],
    'specs/features/capture/capture.requirements.md': [
      '# Capture: requirements', '', '**Index entry:** [capture](../../../planning/index.md#capture)',
      '**Pitch:** [pitch](capture.pitch.md)', '', '## User stories', '', 'None added.', '',
      '## Functional requirements', '', '1. FR-5: The capture box MUST keep its text. ', '   Source: pitch.', '',
      '## Decisions', '', '- Text survives a palette opening. (Gate 4, 2026-12-09)', '',
    ],
    'specs/features/capture/capture.pitch.md': [
      '# Capture: pitch', '', '**Index entry:** [capture](../../../planning/index.md#capture)', '',
      '## Problem and value', '', 'Thoughts are lost before they are written.', '',
      '## Who it is for', '', 'Writers on phones.', '', '## Core idea', '', 'One box, always there.', '',
      '## Key capabilities', '', '- Capture in one tap.', '', '## What it is not', '', '- A notes app.', '',
    ],
    'specs/features/capture/capture.spec.md': [
      '# Capture', '', '**Requirements:** [requirements](capture.requirements.md)',
      '**Evidence:** [evidence](research/spec-evidence.md)', '', '## Overview', '', 'One box.', '',
      '## Goals', '', '- Captures are never lost.', '', '## Non-goals', '', '- Sync.', '',
      '## Spec requirements', '', '1. SR-1: The box MUST save on every keystroke. [FR-1, FR-5]',
      '2. SR-2: The box MUST queue while offline. [FR-4]', '', '## Areas changed', '', '- docs/areas/inbox.md: the box.', '',
      '## Out of scope', '', '- Images.', '', '## Decisions', '', 'None.', '', '## Unverified', '', '- Battery cost.', '',
    ],
    'planning/index.md': [
      '# Features', '', '## inbox', '', '### capture', '- Status: in progress', '- Milestone: MVP', '- Areas: inbox',
      '- Summary: One box to capture.', '- Depends on: none', '- Owns: US-1, FR-1, FR-4, FR-5',
      '- Documents: [pitch](../specs/features/capture/capture.pitch.md)', '', '### sorting',
      '- Status: planned', '- Milestone: v1', '- Areas: inbox', '- Summary: Sort captures.', '- Depends on: capture',
      '- Owns: US-2, FR-3', '',
    ],
    'planning/questions.md': [
      '# Open questions', '', '## capture', '', '### OQ-7: Images on web?',
      '- Concerns: [spec](../specs/features/capture/capture.spec.md)', '- Raised: Gate 5, 2026-12-10',
      '- Impact: decides SR-3', '',
    ],
    'specs/product.decisions.md': [
      '# Product decisions', '', '### Offline queue', '- Decision: Queue on device.', '- Tag: (Gate 1, 2026-11-09)',
      '- Evidence: The concept.', '- Answers: OQ-1', '',
    ],
  };
  for (const [rel, lines] of Object.entries(files)) write(root, rel, lines.join('\n'));
  return root;
}

const WORKED = {
  'specs/product.md': 'sab.product-spec/2',
  'planning/index.md': 'sab.feature-index/1',
  'specs/features/capture/capture.pitch.md': 'sab.pitch/1',
  'specs/features/capture/capture.requirements.md': 'sab.requirements/1',
  'specs/features/capture/capture.spec.md': 'sab.feature-spec/2',
  'planning/questions.md': 'sab.questions/1',
  'specs/product.decisions.md': 'sab.decisions/1',
};

function validateWorked(root, rel, id, against) {
  const schema = realSchema(id);
  const full = path.join(root, rel);
  const doc = co.parseDocument(fs.readFileSync(full, 'utf8'), schema);
  return co.validateDocument(doc, schema, { docPath: full, against });
}

const AGAINST = (root) => [
  'specs/product.md', 'specs/features/capture/capture.requirements.md', 'specs/amendments/1-replace-offline.md',
].map((r) => path.join(root, r));

test('a worked product validates against every new document schema', () => {
  const root = workedProduct();
  for (const [rel, id] of Object.entries(WORKED)) {
    const r = validateWorked(root, rel, id, rel === 'planning/index.md' ? AGAINST(root) : undefined);
    assert.deepEqual(r.errors, [], `${rel} (${id})`);
    assert.deepEqual(r.warnings, [], `${rel} (${id})`);
  }
});

test('the worked index fails coverage when an owned ID is dropped or a retired one owned', () => {
  const root = workedProduct();
  const idx = path.join(root, 'planning/index.md');
  fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace('FR-4, FR-5', 'FR-2, FR-5'));
  const msgs = validateWorked(root, 'planning/index.md', 'sab.feature-index/1', AGAINST(root)).errors.join('\n');
  assert.match(msgs, /FR-2/);
  assert.match(msgs, /FR-4/);
});

test('a pitch stating a requirement, and a spec requirement naming no FR, fail', () => {
  const root = workedProduct();
  const pitch = path.join(root, 'specs/features/capture/capture.pitch.md');
  fs.writeFileSync(pitch, fs.readFileSync(pitch, 'utf8').replace('One box, always there.', 'The box MUST be there (FR-1).'));
  assert.equal(validateWorked(root, 'specs/features/capture/capture.pitch.md', 'sab.pitch/1').errors.length, 2);
  const spec = path.join(root, 'specs/features/capture/capture.spec.md');
  fs.writeFileSync(spec, fs.readFileSync(spec, 'utf8').replace(' [FR-4]', ''));
  assert.match(validateWorked(root, 'specs/features/capture/capture.spec.md', 'sab.feature-spec/2').errors[0], /SR-2/);
});

test('a questions file holding only "No open questions." passes', () => {
  const root = workedProduct();
  write(root, 'planning/questions.md', 'No open questions.\n');
  const r = validateWorked(root, 'planning/questions.md', 'sab.questions/1');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
});

test('the drift check accepts a heading with a placeholder mid-line', () => {
  const root = tmpdir();
  write(root, 'schemas/t.v1.schema', 'schema: t/1\nskill: skills/s/SKILL.md\nformat-section: ## Format\nsection H | required\n  heading: # {title:text}: pitch\n');
  write(root, 'skills/s/SKILL.md', '---\nname: s\nmetadata:\n  output-schema: t/1\n---\n\n## Format\n\n```\n# [Feature title]: pitch\n```\n');
  const { entries } = co.loadSchemas(root);
  assert.deepEqual(co.checkFormatDrift(entries[0]), []);
  write(root, 'skills/s/SKILL.md', '---\nname: s\nmetadata:\n  output-schema: t/1\n---\n\n## Format\n\n```\n# [Feature title]: concept\n```\n');
  assert.equal(co.checkFormatDrift(co.loadSchemas(root).entries[0]).length, 1);
});

// ── Task lists: Files paths ──────────────────────────────────────────────────

function taskList(files) {
  const lines = ['# Capture: tasks', ''];
  files.forEach((f, i) => {
    lines.push(
      `### Task ${i + 1}: Step ${i + 1}`, `**What:** Step ${i + 1}.`, `**Files:** ${f}`,
      '**Done when:** It passes.', `**Depends on:** ${i ? i : 'none'}`, '**Estimate:** S', '**Done:** [ ]', '',
    );
  });
  lines.push(
    '## Summary', `- Total tasks: ${files.length}`, '- Total estimated effort: S',
    `- Critical path: ${files.map((_, i) => `Task ${i + 1}`).join(' → ')}`, '- Risks: none', '',
  );
  return lines.join('\n');
}

test('a task whose Files has no backticked path warns, naming the task', () => {
  const schema = realSchema('sab.tasks/2');
  const doc = co.parseDocument(taskList(['`src/a.js`, `test/a.test.js`', 'src/b.js', 'TBD']), schema);
  const { errors, warnings } = co.validateDocument(doc, schema);
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 2, warnings.join('\n'));
  assert.match(warnings[0], /^Task 2: Files names no path in backticks.*: src\/b\.js$/);
  assert.match(warnings[1], /^Task 3: .*: TBD$/);
});

test('the no-path warning gives exit 2, while --json still exits 0 and lists the tasks', () => {
  const root = tmpdir();
  const doc = write(root, 'capture.tasks.md', taskList(['`src/a.js`', 'src/b.js']));
  const cli = path.join(__dirname, 'check-outputs.js');
  const { spawnSync } = require('child_process');
  const plain = spawnSync(process.execPath, [cli, '--doc', doc, '--schema', 'sab.tasks/2'], { encoding: 'utf8' });
  assert.equal(plain.status, 2, plain.stdout);
  assert.match(plain.stdout, /WARN {2}Task 2: Files names no path/);
  const json = spawnSync(process.execPath, [cli, '--doc', doc, '--schema', 'sab.tasks/2', '--json'], { encoding: 'utf8' });
  assert.equal(json.status, 0, json.stderr);
  assert.deepEqual(JSON.parse(json.stdout).tasks_without_paths, [2]);
});

// ── Onboarded records ────────────────────────────────────────────────────────

const ONBOARDED_SCHEMA = [
  'schema: t/1',
  'section Header | required',
  '  heading: # Product Spec: {title:text}',
  '  field: Status | required | text',
  '  field: Onboarded | optional | text',
  'section Functional Requirements | required',
  '  heading: ## Functional Requirements',
  '  list: numbered | min:1 | id:FR-{n:int} | match:\\b(MUST\\|SHOULD\\|MAY)\\b',
  '  group: milestone | heading:### {milestone:text} Requirements | values-from:milestones',
].join('\n');

const OLD_SPEC = (header) => [
  '# Product Spec: X', '', '**Status:** Approved', header, '',
  '## Functional Requirements', '', '### Shipped Requirements', '',
  '1. FR-1: The app saves files.', '',
].join('\n');

test('an onboarded record\'s wording and grouping warn instead of failing', () => {
  const root = productRepo();
  const plain = validateAt(root, 'specs/product.md', ONBOARDED_SCHEMA, OLD_SPEC(''));
  assert.equal(plain.errors.length, 2);
  assert.match(plain.errors.join('\n'), /"Shipped" is not a current milestone/);
  assert.match(plain.errors.join('\n'), /FR-1 does not match required pattern/);

  const onboarded = validateAt(root, 'specs/product.md', ONBOARDED_SCHEMA,
    OLD_SPEC('**Onboarded:** 2026-12-22, fixed as it stands (Existing apps)'));
  assert.deepEqual(onboarded.errors, []);
  assert.equal(onboarded.warnings.filter((w) => /fixed as it stands/.test(w)).length, 2);
});

test('an empty Onboarded field relaxes nothing', () => {
  const root = productRepo();
  const r = validateAt(root, 'specs/product.md', ONBOARDED_SCHEMA, OLD_SPEC('**Onboarded:**'));
  assert.equal(r.errors.length, 2);
});

test('a schema that does not declare Onboarded ignores the field', () => {
  const root = productRepo();
  const schema = ONBOARDED_SCHEMA.replace('  field: Onboarded | optional | text\n', '');
  const r = validateAt(root, 'specs/product.md', schema, OLD_SPEC('**Onboarded:** 2026-12-22'));
  assert.equal(r.errors.length, 2);
});

test('onboarding still fails on duplicate IDs', () => {
  const root = productRepo();
  const schema = ONBOARDED_SCHEMA + '\n\ngraph\n  unique: FR.id';
  const doc = OLD_SPEC('**Onboarded:** 2026-12-22') + '2. FR-1: The app MUST save twice.\n';
  const r = validateAt(root, 'specs/product.md', schema, doc);
  assert.ok(r.errors.some((e) => /FR-1|duplicate|unique/i.test(e)), r.errors.join('\n'));
});
