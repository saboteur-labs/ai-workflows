'use strict';

// Tests for validate-rung.js. Run: node --test tools/lib/validate-rung.test.js

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');

const SCRIPT = path.join(__dirname, 'validate-rung.js');
const { worst } = require('./validate-rung.js');

function write(root, rel, lines) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, lines.join('\n'));
}

// A small product that passes every schema it touches: concept, product spec,
// index, one feature's requirements, the questions and decisions files.
function product() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-rung-test-'));
  write(root, 'specs/concept.md', [
    '## Concept: X', '', '### Feature Milestones', '', '**MVP** — the core.', '', '**v1** — useful.', '',
  ]);
  write(root, 'specs/product.md', [
    '# Product Spec: Inbox', '', '**Status:** Approved', '**Source concept:** [concept](concept.md)',
    '**Decisions:** [decisions](product.decisions.md)', '', '## Overview', '', 'Capture first.', '',
    '## Goals', '', '- A writer can capture.', '- A writer can find.', '- A writer can sort.', '- A writer can trust it.', '',
    '## Non-goals', '', '- Not a notes app.', '', '## Users', '', '**Writer**', 'Writes.', '',
    '## User Stories', '', '### MVP', '', '- US-1: As a writer, I want to capture so that nothing is lost.', '',
    '### v1', '', '- US-2: As a writer, I want to sort so that I find things.', '',
    '## Functional Requirements', '', '### MVP Requirements', '',
    '1. FR-1: The app MUST save a capture. [US-1]', '   Source: concept, Key Capabilities.', '',
    '### v1 Requirements', '', '2. FR-2: The app SHOULD sort captures. [US-2]', '   Source: concept.', '',
    '## Constraints', '', '- Phones first.', '', '## Out of Scope (Deferred)', '', '- Sharing.', '',
  ]);
  write(root, 'specs/features/capture/capture.requirements.md', [
    '# Capture: requirements', '', '**Index entry:** [capture](../../../planning/index.md#capture)',
    '**Pitch:** [pitch](capture.pitch.md)', '', '## User stories', '', 'None added.', '',
    '## Functional requirements', '', '1. FR-3: The capture box MUST keep its text. ', '   Source: pitch.', '',
    '## Decisions', '', '- Text survives a palette opening. (Gate 4, 2026-12-09)', '',
  ]);
  write(root, 'planning/index.md', [
    '# Features', '', '## inbox', '', '### capture', '- Status: in progress', '- Milestone: MVP', '- Areas: inbox',
    '- Summary: One box to capture.', '- Depends on: none', '- Owns: US-1, FR-1, FR-3', '',
    '### sorting', '- Status: planned', '- Milestone: v1', '- Areas: inbox', '- Summary: Sort captures.',
    '- Depends on: capture', '- Owns: US-2, FR-2', '',
  ]);
  write(root, 'planning/questions.md', [
    '# Open questions', '', '## capture', '', '### OQ-7: Images on web?',
    '- Concerns: [requirements](../specs/features/capture/capture.requirements.md)', '- Raised: Gate 4, 2026-12-10',
    '- Impact: decides FR-4', '',
  ]);
  write(root, 'specs/product.decisions.md', [
    '# Product decisions', '', '### Offline queue', '- Decision: Queue on device.', '- Tag: (Gate 1, 2026-11-09)',
    '- Evidence: The concept.', '- Answers: OQ-1', '',
  ]);
  return root;
}

function run(root, ...args) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args, '--repo', root], { encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

function edit(root, rel, from, to) {
  const full = path.join(root, rel);
  fs.writeFileSync(full, fs.readFileSync(full, 'utf8').replace(from, to));
}

test('a valid tree passes every check, with coverage over the requirements file', () => {
  const root = product();
  const r = run(root, 'requirements', '--slug', 'capture');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /pass {2}specs\/features\/capture\/capture\.requirements\.md/);
  assert.match(r.out, /pass {2}planning\/questions\.md/);
  assert.match(r.out, /pass {2}specs\/product\.decisions\.md/);
  assert.match(r.out, /pass {2}planning\/index\.md coverage/);
  assert.match(r.out, /result: pass \(4 checks\)/);
});

test('the index named directly is checked once, with coverage', () => {
  const r = run(product(), 'feature-index');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /planning\/index\.md \(sab\.feature-index\/1, with coverage\)/);
  assert.doesNotMatch(r.out, /index\.md coverage/);
});

test('a document that breaks its schema fails the run and shows the checker output', () => {
  const root = product();
  edit(root, 'specs/product.md', '## Goals', '## Aims');
  const r = run(root, 'product-spec');
  assert.equal(r.code, 1);
  assert.match(r.out, /fail {2}specs\/product\.md/);
  assert.match(r.out, / {6}FAIL/);
});

test('a requirement no feature owns fails coverage, even when the named document passes', () => {
  const root = product();
  edit(root, 'planning/index.md', '- Owns: US-1, FR-1, FR-3', '- Owns: US-1, FR-1');
  const r = run(root, 'product-spec');
  assert.equal(r.code, 1);
  assert.match(r.out, /pass {2}specs\/product\.md/);
  assert.match(r.out, /fail {2}planning\/index\.md coverage/);
  assert.match(r.out, /FR-3/);
});

test('coverage finds requirements files through git when the repo is a checkout', () => {
  const root = product();
  execFileSync('git', ['init', '-q'], { cwd: root });
  edit(root, 'planning/index.md', '- Owns: US-1, FR-1, FR-3', '- Owns: US-1, FR-1');
  const r = run(root, 'feature-index');
  assert.equal(r.code, 1);
  assert.match(r.out, /FR-3/);
});

test('the questions, decisions and coverage checks are skipped when their files are absent', () => {
  const root = product();
  for (const rel of ['planning/questions.md', 'specs/product.decisions.md', 'planning/index.md']) {
    fs.rmSync(path.join(root, rel));
  }
  const r = run(root, 'product-spec');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /result: pass \(1 checks\)/);
});

test('warnings only give exit 2', () => {
  const root = product();
  fs.rmSync(path.join(root, 'specs/concept.md'));
  const r = run(root, 'feature-index');
  assert.equal(r.code, 2, r.out);
  assert.match(r.out, /result: warnings only/);
});

test('bad input exits 1 with one line', () => {
  const root = product();
  for (const args of [['bogus'], ['requirements'], ['pitch', '--slug', 'capture'], ['a', 'b'], ['--nope']]) {
    const r = run(root, ...args);
    assert.equal(r.code, 1, `${args.join(' ')}: ${r.out}`);
    assert.equal(r.out.trim().split('\n').length, 1, `${args.join(' ')}: ${r.out}`);
  }
});

test('--list names every document with its schema and path', () => {
  const r = run(product(), '--list');
  assert.equal(r.code, 0);
  for (const name of ['product-spec', 'feature-index', 'pitch', 'requirements', 'feature-spec', 'task-list']) {
    assert.match(r.out, new RegExp(`^${name} `, 'm'));
  }
});

test('worst ranks a failure over a warning over a pass', () => {
  assert.equal(worst([0, 0]), 0);
  assert.equal(worst([0, 2]), 2);
  assert.equal(worst([2, 1, 0]), 1);
});
