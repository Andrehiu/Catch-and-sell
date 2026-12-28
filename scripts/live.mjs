// Live-page check: is the page up, and is it the commit we shipped? "Live" may be said only after this passes.
// Usage: npm run live -- [url] [commit]. Defaults: "liveUrl" in security.json, and HEAD. Waits up to 3 minutes, because hosts cache.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

let url = process.argv[2];
try { url ||= JSON.parse(readFileSync('security.json', 'utf8')).liveUrl; } catch { /* reported below */ }
if (!url) { console.error('live: no address. Set "liveUrl" in security.json.'); process.exit(1); }
if (!url.endsWith('/')) url += '/';
const want = process.argv[3] || spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
const tries = Number(process.env.LIVE_TRIES ?? 18), wait = Number(process.env.LIVE_WAIT_MS ?? 10000);

let why = '';
for (let i = 0; i < tries; i++) {
  if (i) await new Promise((r) => setTimeout(r, wait));
  try {
    const get = async (path) => {
      const r = await fetch(`${url}${path}?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`${path || 'the page'} answered ${r.status}`);
      return r.text();
    };
    if (!/<html|<!doctype/i.test(await get(''))) throw new Error('the page is not HTML');
    const { commit } = JSON.parse(await get('version.json'));
    if (typeof commit !== 'string' || commit.length < 7 || !(want.startsWith(commit) || commit.startsWith(want))) throw new Error(`it still serves ${String(commit).slice(0, 7)}, not ${want.slice(0, 7)}`);
    console.log(`live: ok, ${url} serves ${want.slice(0, 7)}`);
    process.exit(0);
  } catch (e) { why = e.cause?.code ?? e.message; }
}
console.error(`live: NOT live. ${why}. Look at the deploy run first; if the page is broken, follow "Roll back" in CLAUDE.md or docs/planner.md.`);
process.exit(1);
