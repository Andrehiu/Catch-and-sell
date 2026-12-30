// Contact sheet of all fish, for looking at the art: node art/sheet.mjs <out.png>
import { chromium } from '@playwright/test';
import { FISH_ART, paintFish } from './fish.mjs';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1290, height: 1120 } });
const uri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
await p.setContent(`<body style="margin:4px;background:#F1DCC6;font:13px sans-serif">${Object.entries(FISH_ART).map(([id, s]) => `<div style="display:inline-block;width:210px;text-align:center"><img width=205 src="${uri(paintFish(id, s))}"><br>${id}</div>`).join('')}`);
await p.waitForTimeout(500); await p.screenshot({ path: process.argv[2] }); await b.close();
