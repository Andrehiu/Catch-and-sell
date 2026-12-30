// Bakes the painted art to public/art/*.webp. Run with `npm run art` after changing anything in art/. The game only loads the results.
import { chromium } from '@playwright/test';
import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { FISH_ART, paintFish } from './fish.mjs';
import { SCENES } from './scenes.mjs';
import { SPRITES } from './sprites.mjs';

const OUT = new URL('../public/art/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) rmSync(`${OUT}/${f}`); // keep the folder: a running dev server loses a new one
const browser = await chromium.launch();
const page = await browser.newPage();
let total = 0, count = 0;
async function bake(name, svg, w, h, q) {
  const url = await page.evaluate(async ([s, w, h, q]) => {
    const img = new Image();
    img.src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
    await img.decode();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/webp', q);
  }, [svg.replace(/<svg ([^>]*?)width="[\d.]+" height="[\d.]+"/, `<svg $1width="${w}" height="${h}"`), w, h, q]);
  writeFileSync(`${OUT}${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
  total += statSync(`${OUT}${name}.webp`).size; count++;
}
for (const [id, spec] of Object.entries(FISH_ART)) {
  const s = paintFish(id, spec);
  await bake(`fish_${id}`, s, 640, 360, 0.86);
  await bake(`fish_${id}_s`, s, 224, 126, 0.88);
}
for (const [id, s] of Object.entries(SCENES)) {
  await bake(`scene_${id}`, s, 780, 1688, 0.8);
  await bake(`thumb_${id}`, s, 240, 519, 0.8);
}
for (const [id, s] of Object.entries(SPRITES)) await bake(id, s.svg, s.w * 2.5, s.h * 2.5, 0.88);
// App icons for the home screen
const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#7FB0B2"/><circle cx="380" cy="130" r="58" fill="#FFF3CF"/><path d="M0 300 Q 130 262 256 292 T 512 280 V 512 H 0 Z" fill="#4B8998"/><path d="M0 400 Q 130 372 256 396 T 512 384 V 512 H 0 Z" fill="#3E7889"/><g transform="translate(46 128) scale(1.32)">${paintFish('mangrove_jack', { ...FISH_ART.mangrove_jack }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
await page.setContent('<body style="margin:0">');
for (const [name, size] of [['icon-512', 512], ['icon-192', 192], ['icon-maskable-512', 512], ['apple-touch-icon', 180], ['favicon-32', 32]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><img width="${size}" height="${size}" style="display:block" src="data:image/svg+xml;base64,${Buffer.from(icon).toString('base64')}">`);
  await page.screenshot({ path: new URL(`../public/icons/${name}.png`, import.meta.url).pathname });
}
await browser.close();
console.log(`art: ${count} files, ${(total / 1024).toFixed(0)} KB`);
