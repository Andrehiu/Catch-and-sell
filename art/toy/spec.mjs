// Turns the game's fish drawings into what the 3D builder needs: fish.json plus one see-through picture of each fish's markings.
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const REPO = process.env.REPO, { chromium } = createRequire(`${REPO}/`)('@playwright/test');
writeFileSync('fish-src.mjs', readFileSync(`${REPO}/art/fish.mjs`, 'utf8') + '\nexport { outline, rand, hash };');
const { FISH_ART, outline, rand, hash } = await import(pathToFileURL(`${process.cwd()}/fish-src.mjs`).href);
mkdirSync('marks', { recursive: true });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 320, height: 180 }, deviceScaleFactor: 3 }), out = {};
for (const [id, s] of Object.entries(FISH_ART)) {
  const o = outline(s), r = rand(hash(id)), marks = (s.marks ?? []).map((m) => m({ o, r })).join('');
  await p.setContent(`<body style="margin:0"><svg width="320" height="180" style="display:block"><defs><filter id="s"><feGaussianBlur stdDeviation="5"/></filter></defs>${marks}</svg>`);
  await p.screenshot({ path: `marks/${id}.png`, omitBackground: true });
  const parts = await p.evaluate((h) => {
    document.body.innerHTML = `<svg width="320" height="180">${h}</svg>`; const svg = document.querySelector('svg'), res = [];
    const attr = (e, n) => { for (let x = e; x && x !== svg.parentNode; x = x.parentElement) { const v = x.getAttribute?.(n); if (v) return v; } return null; };
    for (const e of svg.querySelectorAll('path,circle,ellipse')) {
      const m = e.getCTM(), pt = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f], fill = attr(e, 'fill'), stroke = attr(e, 'stroke'), sw = +(attr(e, 'stroke-width') ?? 1);
      if (e.tagName !== 'path') { res.push({ t: 'ball', c: pt(+e.getAttribute('cx'), +e.getAttribute('cy')), r: +(e.getAttribute('r') ?? e.getAttribute('rx')), fill, op: +(e.getAttribute('opacity') ?? 1) }); continue; }
      for (const d of e.getAttribute('d').split(/(?=M)/)) {
        const q = document.createElementNS('http://www.w3.org/2000/svg', 'path'); q.setAttribute('d', d); const l = q.getTotalLength(); if (!l) continue;
        const shape = fill && fill !== 'none', n = shape ? Math.max(10, Math.min(60, Math.round(l / 3))) : Math.max(4, Math.min(24, Math.round(l / 5)));
        res.push({ t: shape ? 'fan' : 'tube', p: Array.from({ length: n + (shape ? 0 : 1) }, (_, i) => { const a = q.getPointAtLength((l * i) / n); return pt(a.x, a.y); }), fill, stroke, w: sw });
      }
    }
    return res;
  }, `<g>${s.behind ?? ''}</g>${s.front ?? ''}${s.top ?? ''}`);
  const { marks: _m, front: _f, top: _t, behind: _b, mouth: _o, ...rest } = s;
  out[id] = { ...rest, parts };
}
writeFileSync('fish.json', JSON.stringify(out)); await b.close(); console.log(Object.keys(out).length, 'fish');
