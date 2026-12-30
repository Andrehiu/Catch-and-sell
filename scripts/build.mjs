// Builds a site that needs no bundler: copies the sources in security.json to dist/. With a bundler, use "<your build> && node scripts/build.mjs --stamp".
// Both write the commit to dist/version.json, which the live-page check reads. Fields your own build put there are kept.
// A build id for "update available" must come from `git rev-parse HEAD`, not GITHUB_SHA: on a rollback GITHUB_SHA names the newest commit.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return {}; } };
if (!process.argv.includes('--stamp')) {
  rmSync('dist', { recursive: true, force: true });
  for (const s of read('security.json').sources ?? ['src', 'public', 'index.html']) if (existsSync(s)) cpSync(s, `dist/${s}`, { recursive: true });
}
mkdirSync('dist', { recursive: true });
const commit = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout?.trim() ?? '';
writeFileSync('dist/version.json', `${JSON.stringify({ version: read('package.json').version ?? '0.0.0', ...read('dist/version.json'), commit })}\n`);
console.log(`build: dist/ ready${existsSync('dist/index.html') ? '' : ' (no index.html yet)'}`);
