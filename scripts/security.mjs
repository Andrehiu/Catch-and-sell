// Security check: does the project still match the level and the risks written down for it? Exit 1 on a mismatch.
// It reads text, so it can't see an address built at run time. It backs up the review; it doesn't replace it.
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const LEVELS = ['offline', 'connected', 'accounts'];
const bad = [];
const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
const done = () => {
  if (bad.length) { console.error(`security: ${bad.length} problem(s)\n${bad.join('\n')}`); process.exit(1); }
  console.log(`security: ok (level: ${conf.level})`);
};
let conf = {};
try { conf = JSON.parse(read('security.json')); } catch { /* reported below */ }
const level = LEVELS.indexOf(conf.level);
if (level < 0) { bad.push(`security.json: "level" must be one of ${LEVELS.join(', ')}`); done(); }

const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\0').filter((f) => f && existsSync(f));
const inSource = (f) => (conf.sources ?? ['src', 'public', 'index.html']).some((s) => f === s || f.startsWith(`${s}/`));
const hosts = conf.hosts ?? [];
const notes = read('docs/security.md');
const accepted = (notes.split(/^## Accepted risks/m)[1] ?? '').split(/^## /m)[0];
const IGNORE = /^(www\.w3\.org|localhost|127\.0\.0\.1|\[::1\])$/;

for (const f of files) {
  if (inSource(f) && /\.(m?[jt]sx?|cjs|html?|css|vue|svelte)$/.test(f) && !/\.(test|spec)\./.test(f)) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      const at = `${f}:${i + 1}`;
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      for (const m of line.matchAll(/(?:https?|wss?):\/\/([\w.-]+|\[::1\])|(?:src|href)=["']\/\/([\w.-]+)/g)) {
        const host = (m[1] ?? m[2]).toLowerCase();
        if (!IGNORE.test(host) && !hosts.includes(host)) bad.push(`${at} uses ${host}, which is not in security.json "hosts". Warn the owner first (docs/security.md).`);
      }
      if (level === 0 && /\b(new\s+(WebSocket|EventSource|RTCPeerConnection|XMLHttpRequest)\b|sendBeacon\s*\()/.test(line)) bad.push(`${at} opens a connection, but the level is offline.`);
      if (/\b(eval\s*\(|new\s+Function\s*\(|document\.write\s*\()/.test(line)) bad.push(`${at} runs text as code (eval, new Function or document.write).`);
    });
  }
  if (/^\.github\/workflows\/.+\.ya?ml$/.test(f)) {
    const text = readFileSync(f, 'utf8');
    if (!/^permissions:/m.test(text)) bad.push(`${f} has no top-level "permissions:" (start with contents: read).`);
    if (/pull_request_target/.test(text)) bad.push(`${f} uses pull_request_target, which can give strangers' code your secrets.`);
    text.split('\n').forEach((line, i) => {
      const m = /^\s*(?:-\s*)?uses:\s*["']?([^\s"'#]+)/.exec(line);
      if (m && !m[1].startsWith('./') && !/@[0-9a-f]{40}$/.test(m[1])) bad.push(`${f}:${i + 1} ${m[1]} is not pinned to a full commit SHA.`);
    });
  }
}
if (level === 0 && hosts.length) bad.push('security.json lists hosts, so the level is at least "connected".');
for (const h of hosts) if (!accepted.includes(h)) bad.push(`${h} is allowed but has no row in docs/security.md "Accepted risks".`);
if (level === 2) {
  const threat = (notes.split(/^## Threat note/m)[1] ?? '').split(/^## /m)[0];
  if (threat.trim().length < 80 || /<[^>\n]+>/.test(threat)) bad.push('The level is "accounts", but docs/security.md "Threat note" is not filled in.');
}
if (existsSync('package.json') && !existsSync('package-lock.json')) {
  const p = JSON.parse(read('package.json'));
  if (Object.keys({ ...p.dependencies, ...p.devDependencies }).length) bad.push('package.json has packages but there is no package-lock.json.');
}
done();
