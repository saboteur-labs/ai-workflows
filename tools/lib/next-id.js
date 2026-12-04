#!/usr/bin/env node
/**
 * next-id.js — the next free ID of a kind in a repository.
 *
 * The Saboteur document structure numbers requirements, questions and register
 * entries across the whole product, and never reuses a number. IDs are written
 * in several files, and closed register entries are removed, so the next free
 * number is one above the highest used anywhere: in the working tree or in git
 * history. A writer never guesses it; it runs this.
 *
 * Usage:
 *   node tools/lib/next-id.js <KIND> [--count N] [--repo <path>]
 *
 *   KIND     FR, US, OQ, D, FU, TD, RM, AMD or ADR
 *   --count  print N consecutive free numbers, one per line (default 1)
 *   --repo   the repository to search (default: the current directory)
 *
 * Where it looks:
 *   - every file `git ls-files -co --exclude-standard` lists (tracked and
 *     untracked, minus ignored), and each file's path, for `KIND-<n>`;
 *   - every added or removed line in `git log --all -p`, so a removed entry
 *     still holds its number;
 *   - for AMD and ADR, the leading number of file names in specs/amendments/
 *     and specs/adrs/ (`004-retire-sync.md`).
 *
 * A stray match (an unrelated "D-3" somewhere) can only push the number higher
 * and leave a gap; it can never hand out a number already used. Nothing is
 * reserved: the structure has one writer take IDs at a time.
 *
 * Exit codes: 0 = printed, 1 = bad arguments or not a git repository.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execFileSync, spawn } = require('child_process');

const KINDS = ['FR', 'US', 'OQ', 'D', 'FU', 'TD', 'RM', 'AMD', 'ADR'];
const NUMBERED_DIRS = { AMD: 'specs/amendments/', ADR: 'specs/adrs/' };

function maxIn(text, re) {
  let max = 0;
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(text)) !== null) max = Math.max(max, Number(m[1]));
  return max;
}

function gitTop(repo) {
  return execFileSync('git', ['-C', repo, 'rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}

function maxInTree(top, kind) {
  const re = new RegExp(`\\b${kind}-(\\d+)\\b`, 'g');
  const listed = execFileSync('git', ['-C', top, 'ls-files', '-co', '--exclude-standard', '-z'], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  let max = 0;
  for (const rel of listed.split('\0').filter(Boolean)) {
    max = Math.max(max, maxIn(rel, re));
    const dir = NUMBERED_DIRS[kind];
    if (dir && rel.startsWith(dir)) {
      const fm = path.basename(rel).match(/^(\d+)-/);
      if (fm) max = Math.max(max, Number(fm[1]));
    }
    let text;
    try {
      text = fs.readFileSync(path.join(top, rel), 'utf8');
    } catch {
      continue; // deleted but still listed, a directory, unreadable
    }
    max = Math.max(max, maxIn(text, re));
  }
  return max;
}

// Streams the log rather than buffering it: on a large repository the full
// patch history does not fit in a default buffer. `-G` is only a prefilter (git
// regexes have no portable \b); the JS pattern decides.
function maxInHistory(top, kind) {
  const re = new RegExp(`\\b${kind}-(\\d+)\\b`, 'g');
  return new Promise((resolve, reject) => {
    const git = spawn(
      'git',
      ['-C', top, 'log', '--all', '-p', '-U0', '--no-color', '--no-ext-diff', '--format=', `-G${kind}-[0-9]`],
      { stdio: ['ignore', 'pipe', 'ignore'] }
    );
    let max = 0;
    const rl = readline.createInterface({ input: git.stdout, crlfDelay: Infinity });
    rl.on('line', (line) => {
      if (!/^[+-]/.test(line) || /^(\+\+\+|---) /.test(line)) return;
      max = Math.max(max, maxIn(line, re));
    });
    git.on('error', reject);
    git.on('close', (code) => {
      // Any failure is an error: a half-read history could under-count and
      // hand out a used number.
      if (code !== 0) reject(new Error(`git log exited ${code}`));
      else resolve(max);
    });
  });
}

function hasCommits(top) {
  const refs = execFileSync('git', ['-C', top, 'for-each-ref', '--count=1', '--format=x'], { encoding: 'utf8' });
  return refs.trim() !== '';
}

async function highestUsed(repo, kind) {
  const top = gitTop(repo);
  const tree = maxInTree(top, kind);
  // A repository with no commits has no history to read.
  return hasCommits(top) ? Math.max(tree, await maxInHistory(top, kind)) : tree;
}

function parseArgs(argv) {
  const args = { count: 1, repo: process.cwd() };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--count') args.count = Number(argv[++i]);
    else if (a === '--repo') args.repo = argv[++i];
    else if (a === '--help' || a === '-h') args.help = true;
    else if (!args.kind) args.kind = a;
    else args.extra = a;
  }
  return args;
}

async function main(argv) {
  const args = parseArgs(argv);
  if (args.help) {
    const header = fs.readFileSync(__filename, 'utf8').split('*/')[0];
    console.log(header.replace(/^#!.*\n/, '').replace(/^\/\*\*?/, '').replace(/^ \* ?/gm, ''));
    return 0;
  }
  if (!KINDS.includes(args.kind) || args.extra) {
    console.error(`Usage: next-id.js <KIND> [--count N] [--repo <path>]; KIND is one of ${KINDS.join(', ')}`);
    return 1;
  }
  if (!Number.isInteger(args.count) || args.count < 1) {
    console.error('--count takes a whole number of at least 1');
    return 1;
  }
  let max;
  try {
    max = await highestUsed(path.resolve(args.repo), args.kind);
  } catch (e) {
    console.error(`${args.repo}: not a git repository, or git failed (${e.message.split('\n')[0]})`);
    return 1;
  }
  for (let n = 1; n <= args.count; n++) console.log(max + n);
  return 0;
}

if (require.main === module) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; });
}

module.exports = { KINDS, highestUsed, parseArgs, main };
