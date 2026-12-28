// Privacy scan: files (tracked and new), commit messages and commit authors. Prints the location only, never the match. Exit 1 on a hit.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const EMAIL = /[\w.+-]+@(?!\d+x\.)[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}/g; // not icon@2x.png, not package@1.2.3
const SECRET = new RegExp('(?<![A-Za-z0-9+/_-])(?:' + [
  'gh[pousr]_[A-Za-z0-9]{30,}', 'github_pat_[A-Za-z0-9_]{20,}', 'npm_[A-Za-z0-9]{36}', 'sk-[A-Za-z0-9_-]{20,}', '[sr]k_live_[A-Za-z0-9]{16,}',
  'AKIA[0-9A-Z]{16}', 'AIza[A-Za-z0-9_-]{35}', 'GOCSPX-[A-Za-z0-9_-]{20,}', 'xox[abprs]-[A-Za-z0-9-]{10,}',
].join('|') + ')|-----BEGIN [A-Z ]*PRIVATE KEY');

export const terms = () => [process.env.QA_PRIVATE_TERMS, existsSync('.qa-private-terms') && readFileSync('.qa-private-terms', 'utf8')]
  .filter(Boolean).join('\n').split('\n').map((t) => t.trim().toLowerCase()).filter(Boolean);

/** What is wrong with a line: 'email', 'secret', 'private term' or null. */
export function problem(line, list = []) {
  if (SECRET.test(line)) return 'secret';
  if ([...line.matchAll(EMAIL)].some((m) => !/noreply/i.test(m[0]))) return 'email';
  const low = line.toLowerCase();
  return list.some((t) => low.includes(t)) ? 'private term' : null;
}

function main() {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
  const list = terms(), hits = [];
  const scan = (label, text, skip) => text.split('\n').forEach((line, i) => {
    const p = problem(line, list);
    if (p && p !== skip) hits.push(`${label}:${i + 1} ${p}`);
  });

  for (const f of new Set(git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean))) {
    if (f === '.qa-private-terms' || !existsSync(f) || !statSync(f).isFile()) continue;
    const buf = readFileSync(f);
    if (buf.includes(0)) continue; // binary
    scan(f, buf.toString('utf8'), /(^|\/)package-lock\.json$/.test(f) ? 'email' : null); // lock files list package authors
  }
  const hasCommits = spawnSync('git', ['rev-parse', '-q', '--verify', 'HEAD']).status === 0;
  if (hasCommits) {
    for (const c of git('log', '--all', '--format=%x00%H%n%B').split('\0').filter(Boolean)) {
      const [sha, ...body] = c.split('\n');
      scan(`commit ${sha.slice(0, 10)} message`, body.join('\n'));
    }
    // Commits already public before this check: put the last one's full SHA in .privacy-baseline and only newer authors are checked.
    const base = existsSync('.privacy-baseline') ? readFileSync('.privacy-baseline', 'utf8').trim() : '';
    const known = base && spawnSync('git', ['cat-file', '-e', `${base}^{commit}`]).status === 0;
    for (const l of git('log', '--all', '--format=%H %ae %ce', ...(known ? ['--not', base] : [])).split('\n').filter(Boolean)) {
      if (problem(l.slice(41))) hits.push(`commit ${l.slice(0, 10)} author or committer email`);
    }
  }
  if (hits.length) {
    console.error(`privacy: ${hits.length} hit(s) (matched text hidden):\n${hits.join('\n')}`);
    if (hits.some((h) => h.endsWith('committer email'))) console.error('Fix: use your GitHub noreply address in git, and turn on "Keep my email addresses private" at github.com/settings/emails, which also covers merges made on GitHub.');
    process.exit(1);
  }
  console.log(`privacy: clean${list.length ? '' : ' (term scan skipped: no terms set)'}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
