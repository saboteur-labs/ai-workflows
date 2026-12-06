#!/usr/bin/env node
/**
 * validate-rung.js — validate one saboteur-ship rung in one command.
 *
 * Before this, every stage composed its own check-outputs.js commands: the
 * document, then the questions file, then the index's coverage with a
 * git ls-files expansion. Agents chained them with `;`, `cd` and loops, and a
 * loop that splits "doc schema" pairs with `set -- $a` breaks under zsh, which
 * does not split unquoted variables. This script is the one fixed shape.
 *
 * Usage:
 *   node tools/lib/validate-rung.js <document> [--slug <feature>] [--repo <dir>]
 *   node tools/lib/validate-rung.js --list
 *
 *   <document>  a schema's `doc:` name: product-spec, feature-index, pitch,
 *               requirements, feature-spec, task-list (also questions,
 *               product-decisions). --list prints them.
 *   --slug      the feature, for documents whose path has {slug}
 *   --repo      the repository to check (default: the current directory)
 *
 * The document's path is its schema's `output-path:`, so no copy of the ladder
 * lives here: the schemas are the source of truth for paths. Then, in order:
 *
 *   1. the document against its schema;
 *   2. planning/questions.md against sab.questions/1, if it exists;
 *   3. specs/product.decisions.md against sab.decisions/1, if it exists;
 *   4. planning/index.md coverage against specs/product.md and every
 *      requirements and amendment file, if the index and product spec exist.
 *
 * Each runs as a check-outputs.js child process, so its result is exactly the
 * checker's. The derived JSON (--json) is not offered: callers that need it
 * call check-outputs.js directly.
 *
 * Exit codes: 0 = pass, 1 = fail (blocking) or bad arguments, 2 = warn only —
 * the worst result of the checks that ran.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { loadSchemas } = require('./check-outputs.js');

const CHECKER = path.join(__dirname, 'check-outputs.js');
const QUESTIONS = 'planning/questions.md';
const DECISIONS = 'specs/product.decisions.md';
const INDEX = 'planning/index.md';
const PRODUCT = 'specs/product.md';
const COVERAGE_GLOBS = ['specs/features/*/*.requirements.md', 'specs/amendments/*.md'];

function parseArgs(argv) {
  const args = { repo: '.' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list') args.list = true;
    else if (a === '--slug') args.slug = argv[++i];
    else if (a === '--repo') args.repo = argv[++i];
    else if (a === '-h' || a === '--help') args.help = true;
    else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else if (args.doc) throw new Error(`one document at a time; got "${args.doc}" and "${a}"`);
    else args.doc = a;
  }
  if (args.slug === undefined && argv.includes('--slug')) throw new Error('--slug needs a value');
  if (args.repo === undefined) throw new Error('--repo needs a value');
  return args;
}

// Documents a rung can name: every schema with both a doc name and a path.
function documents() {
  const out = new Map();
  for (const { schema } of loadSchemas().entries) {
    if (schema.doc && schema.outputPath) out.set(schema.doc, schema);
  }
  return out;
}

// The requirements and amendment files coverage is checked against. Tracked
// and untracked, minus ignored, as the pipeline always listed them; a plain
// directory walk when the repository is not a git checkout.
function coverageFiles(repo) {
  try {
    const listed = execFileSync('git', ['-C', repo, 'ls-files', '-co', '--exclude-standard', '--', ...COVERAGE_GLOBS], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return listed.split('\n').filter(Boolean).sort();
  } catch {
    const found = [];
    const features = path.join(repo, 'specs/features');
    if (fs.existsSync(features)) {
      for (const slug of fs.readdirSync(features).sort()) {
        const rel = `specs/features/${slug}/${slug}.requirements.md`;
        if (fs.existsSync(path.join(repo, rel))) found.push(rel);
      }
    }
    const amendments = path.join(repo, 'specs/amendments');
    if (fs.existsSync(amendments)) {
      for (const f of fs.readdirSync(amendments).sort()) if (f.endsWith('.md')) found.push(`specs/amendments/${f}`);
    }
    return found;
  }
}

function runCheck(repo, label, checkerArgs) {
  const r = spawnSync(process.execPath, [CHECKER, ...checkerArgs], { cwd: repo, encoding: 'utf8' });
  const code = r.status === null ? 1 : r.status;
  const result = code === 0 ? 'pass' : code === 2 ? 'warn' : 'fail';
  console.log(`${result.padEnd(4)}  ${label}`);
  if (code !== 0) {
    const detail = `${r.stdout || ''}${r.stderr || ''}`.trimEnd();
    if (detail) console.log(detail.replace(/^/gm, '      '));
  }
  return code;
}

// Worst of the exit codes: a failure outranks a warning, a warning a pass.
function worst(codes) {
  if (codes.some((c) => c !== 0 && c !== 2)) return 1;
  return codes.includes(2) ? 2 : 0;
}

function main(argv) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    console.error(`validate-rung: ${e.message}`);
    return 1;
  }
  const docs = documents();

  if (args.help || (!args.list && !args.doc)) {
    console.log('Usage: validate-rung.js <document> [--slug <feature>] [--repo <dir>]');
    console.log(`Documents: ${[...docs.keys()].join(', ')}`);
    return args.help ? 0 : 1;
  }
  if (args.list) {
    for (const [name, schema] of docs) console.log(`${name.padEnd(18)} ${schema.id.padEnd(22)} ${schema.outputPath}`);
    return 0;
  }

  const schema = docs.get(args.doc);
  if (!schema) {
    console.error(`validate-rung: unknown document "${args.doc}". Known: ${[...docs.keys()].join(', ')}`);
    return 1;
  }
  let rel = schema.outputPath;
  if (rel.includes('{slug}')) {
    if (!args.slug) {
      console.error(`validate-rung: ${args.doc} lives at ${rel}; pass --slug <feature>`);
      return 1;
    }
    rel = rel.replace(/\{slug\}/g, args.slug);
  }
  const repo = path.resolve(args.repo);
  const exists = (p) => fs.existsSync(path.join(repo, p));
  if (!exists(rel)) {
    console.error(`validate-rung: ${rel} not found in ${repo}`);
    return 1;
  }

  const codes = [];
  const coverage = exists(INDEX) && exists(PRODUCT);
  const against = coverage ? [PRODUCT, ...coverageFiles(repo)] : [];

  // The index is checked once, with coverage, when it is the document named.
  if (rel === INDEX && coverage) {
    codes.push(runCheck(repo, `${rel} (${schema.id}, with coverage)`, ['--doc', rel, '--schema', schema.id, '--against', ...against]));
  } else {
    codes.push(runCheck(repo, `${rel} (${schema.id})`, ['--doc', rel, '--schema', schema.id]));
  }
  if (rel !== QUESTIONS && exists(QUESTIONS)) {
    codes.push(runCheck(repo, `${QUESTIONS} (sab.questions/1)`, ['--doc', QUESTIONS, '--schema', 'sab.questions/1']));
  }
  if (rel !== DECISIONS && exists(DECISIONS)) {
    codes.push(runCheck(repo, `${DECISIONS} (sab.decisions/1)`, ['--doc', DECISIONS, '--schema', 'sab.decisions/1']));
  }
  if (rel !== INDEX && coverage) {
    codes.push(runCheck(repo, `${INDEX} coverage (sab.feature-index/1)`, ['--doc', INDEX, '--schema', 'sab.feature-index/1', '--against', ...against]));
  }

  const code = worst(codes);
  console.log(`result: ${code === 0 ? 'pass' : code === 2 ? 'warnings only' : 'fail'} (${codes.length} checks)`);
  return code;
}

if (require.main === module) {
  // Not process.exit(): stdout to a pipe is asynchronous on POSIX, and exiting
  // early can cut it off.
  process.exitCode = main(process.argv.slice(2));
}

module.exports = { main, parseArgs, worst, coverageFiles };
