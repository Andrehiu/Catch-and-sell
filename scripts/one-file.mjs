// Packs dist/ into one HTML page, for a private playtest build: npm run build && node scripts/one-file.mjs <out.html>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const b64 = (f) => readFileSync(f).toString('base64');
const art = Object.fromEntries(readdirSync('dist/art').map((f) => [f.replace('.webp', ''), `data:image/webp;base64,${b64(`dist/art/${f}`)}`]));
let html = readFileSync('dist/index.html', 'utf8');
const src = html.match(/<script type="module"[^>]*src="\.\/([^"]+)"><\/script>/);
let js = readFileSync(`dist/${src[1]}`, 'utf8');
const path = /`art\/\$\{([^}]+)\}\.webp`/g;
if ((js.match(path) ?? []).length !== 1) throw new Error('the art path is not where this script expects it (src/art/manifest.ts, preloadArt)');
js = js.replace(path, (_, name) => `ART[${name}]`).replaceAll('</script', '<\\/script');
html = html.replace(src[0], '').replace(/\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>/g, '')
  .replace('</title>', () => '</title>\n    <meta name="claude:search" content="Catch &amp; Sell, a cozy phone game: catch fish in six waters and sell them in your own shop. Private playtest build." />')
  .replace('</body>', () => `<script type="module">const ART=${JSON.stringify(art)};\n${js}</script>\n  </body>`);
writeFileSync(process.argv[2], html);
console.log(`${process.argv[2]}: ${Math.round(html.length / 1024)} KB`);
