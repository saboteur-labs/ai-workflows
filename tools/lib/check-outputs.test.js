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
      if (!m || !m[1].includes('|')) continue;
      assert.ok(!m[1].includes('\\|'), `${file} already uses \\|`);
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
