// Contact sheet of all fish as the game shows them, for looking at the art: node art/sheet.mjs <out.png>
import { chromium } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
const OUT = new URL('../public/art/', import.meta.url).pathname, ids = readdirSync(OUT).filter((f) => /^fish_.*_s\.webp$/.test(f));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1290, height: 920 } });
await p.setContent(`<body style="margin:4px;background:#8AD3D6;font:13px sans-serif">${ids.map((f) => `<div style="display:inline-block;width:210px;text-align:center"><img width=205 src="data:image/webp;base64,${readFileSync(OUT + f).toString('base64')}"><br>${f.slice(5, -7)}</div>`).join('')}`);
await p.waitForTimeout(500); await p.screenshot({ path: process.argv[2] }); await b.close();
