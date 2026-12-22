// Copies the Times projects into this repository from local checkouts.
//   npm run import -- portfolio-times=/path ai-telesuite=/path times-health=/path
// Only committed files are copied, each source commit is recorded, and the whole
// import stops before writing anything if a file contains a credential.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, matchesGlob } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanText } from './secret-scan.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'projects.manifest.json'), 'utf8'));
const lockPath = join(root, 'projects.lock.json');
const paths = Object.fromEntries(process.argv.slice(2).map((arg) => arg.split(/=(.*)/s).slice(0, 2)));

export const matches = (file, rule) =>
  rule === '*' || (rule.endsWith('/') ? file.startsWith(rule) : matchesGlob(file, rule));

function plan(source, checkout) {
  const git = (...args) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const commit = git('rev-parse', 'HEAD').trim();
  const files = git('ls-tree', '-r', '-z', '--name-only', 'HEAD').split('\0').filter(Boolean)
    .filter((f) => source.include.some((rule) => matches(f, rule)))
    .filter((f) => !source.exclude.some((rule) => matches(f, rule)));
  if (git('status', '--porcelain', '--untracked-files=no').trim()) throw new Error(`${source.id}: checkout has uncommitted changes`);
  const leaks = files.flatMap((f) => scanText(readFileSync(join(checkout, f), 'latin1')).map((kind) => `${source.id}: ${f} (${kind})`));
  return { source, checkout, commit, files, leaks };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chosen = manifest.sources.filter((s) => paths[s.id]);
  if (!chosen.length) throw new Error(`Pass at least one of: ${manifest.sources.map((s) => `${s.id}=/path`).join(' ')}`);
  const plans = chosen.map((s) => plan(s, paths[s.id]));
  const leaks = plans.flatMap((p) => p.leaks);
  if (leaks.length) {
    console.error(`Import stopped, credentials found:\n  ${leaks.join('\n  ')}`);
    process.exit(1);
  }
  let lock = {};
  try { lock = JSON.parse(readFileSync(lockPath, 'utf8')); } catch { /* first import */ }
  for (const { source, checkout, commit, files } of plans) {
    rmSync(join(root, source.dest), { recursive: true, force: true });
    for (const file of files) {
      const to = join(root, source.dest, file);
      mkdirSync(dirname(to), { recursive: true });
      cpSync(join(checkout, file), to);
    }
    lock[source.id] = { repo: source.repo, commit, files: files.length };
    console.log(`${source.id}: ${files.length} files at ${commit.slice(0, 7)} -> ${source.dest}/`);
  }
  writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
}
