'use strict';

// Tests for next-id.js against throwaway git repositories. Run: node --test tools/lib/

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const { highestUsed, main } = require('./next-id.js');

function git(repo, ...args) {
  execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
    stdio: 'ignore',
  });
}

function write(repo, rel, text) {
  const full = path.join(repo, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
}

function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'next-id-test-'));
  git(dir, 'init', '-q');
  return dir;
}

// A repository whose highest numbers sit in different places: history only,
// untracked, ignored, and file names.
function fixture() {
  const dir = repo();
  write(dir, 'planning/follow-ups.md', '### FU-7: Old work\n');
  write(dir, 'specs/product.md', '1. FR-3: MUST save.\n');
  git(dir, 'add', '.');
  git(dir, 'commit', '-qm', 'first');
  write(dir, 'planning/follow-ups.md', '### FU-2: Newer work\n'); // FU-7 now only in history
  git(dir, 'commit', '-qam', 'close FU-7');
  write(dir, 'planning/questions.md', '### OQ-11: Untracked\n'); // never committed
  write(dir, '.gitignore', 'scratch.md\n');
  write(dir, 'scratch.md', 'OQ-99 FR-99\n'); // ignored
  write(dir, 'planning/tech-debt.md', '### TD-9: Debt\n'); // TD-9 contains no D-9
  write(dir, 'specs/amendments/004-retire-sync.md', '# Retire sync\n');
  return dir;
}

test('a number removed from the tree still counts from history', async () => {
  assert.equal(await highestUsed(fixture(), 'FU'), 7);
});

test('untracked files count; ignored files do not', async () => {
  const dir = fixture();
  assert.equal(await highestUsed(dir, 'OQ'), 11);
  assert.equal(await highestUsed(dir, 'FR'), 3);
});

test('TD-9 is not read as D-9', async () => {
  assert.equal(await highestUsed(fixture(), 'D'), 0);
});

test('amendment numbers come from file names too', async () => {
  assert.equal(await highestUsed(fixture(), 'AMD'), 4);
});

test('a repository with no commits reads the tree only', async () => {
  const dir = repo();
  write(dir, 'planning/defects.md', '### D-5: Bug\n');
  assert.equal(await highestUsed(dir, 'D'), 5);
});

test('the CLI prints --count consecutive numbers and rejects bad input', async (t) => {
  const dir = fixture();
  const lines = [];
  const errors = [];
  t.mock.method(console, 'log', (s) => lines.push(String(s)));
  t.mock.method(console, 'error', (s) => errors.push(String(s)));
  assert.equal(await main(['FU', '--count', '3', '--repo', dir]), 0);
  assert.deepEqual(lines, ['8', '9', '10']);
  assert.equal(await main(['XX', '--repo', dir]), 1);
  assert.equal(await main(['FU', '--count', '0', '--repo', dir]), 1);
  assert.equal(await main(['FU', '--repo', os.tmpdir()]), 1);
  assert.equal(errors.length, 3);
});
