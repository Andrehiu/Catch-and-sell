// Painted fish (style D). Every fish is a small spec; paintFish() turns it into a watercolour SVG, 320×180, facing left.
const X0 = 30, X1 = 236, CY = 92;

/** Body outline as points. p: blunt head (small) to pointed (large); q: how early it slims toward the tail. */
function outline(s) {
  const len = (s.x1 ?? X1) - (s.x0 ?? X0), x0 = s.x0 ?? X0;
  const shape = (t) => {
    const peak = s.p / (s.p + s.q);
    const f = (u) => u ** s.p * (1 - u) ** s.q;
    return f(t) / f(peak);
  };
  const stem = s.stem ?? 7;
  const top = [], bot = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48, k = shape(t), tail = stem * Math.min(1, t * 1.6);
    const bend = (s.bend ?? 0) * Math.sin(t * Math.PI * (s.waves ?? 1));
    top.push([x0 + t * len, CY + bend - Math.max(s.ht * k, tail)]);
    bot.push([x0 + t * len, CY + bend + Math.max(s.hb * k, tail)]);
  }
  return { top, bot, x0, len };
}
const P = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
const at = (line, t) => line[Math.round(Math.max(0, Math.min(1, t)) * 48)];

function tailPath(kind, x, y, h, l) {
  const e = x + l;
  switch (kind) {
    case 'fork': return `M${x - 6} ${y - 6} Q ${x + l * 0.4} ${y - h * 0.4} ${e} ${y - h} Q ${x + l * 0.55} ${y - h * 0.2} ${x + l * 0.5} ${y} Q ${x + l * 0.55} ${y + h * 0.2} ${e} ${y + h} Q ${x + l * 0.4} ${y + h * 0.4} ${x - 6} ${y + 6} Z`;
    case 'lunate': return `M${x - 6} ${y - 5} Q ${x + l * 0.5} ${y - h * 0.5} ${e} ${y - h} Q ${x + l * 0.35} ${y - h * 0.3} ${x + l * 0.35} ${y} Q ${x + l * 0.35} ${y + h * 0.3} ${e} ${y + h} Q ${x + l * 0.5} ${y + h * 0.5} ${x - 6} ${y + 5} Z`;
    case 'fan': return `M${x - 6} ${y - 6} Q ${x + l * 0.5} ${y - h} ${e} ${y - h * 0.8} Q ${e + 6} ${y} ${e} ${y + h * 0.8} Q ${x + l * 0.5} ${y + h} ${x - 6} ${y + 6} Z`;
    case 'round': return `M${x - 8} ${y - 7} Q ${x + l * 0.4} ${y - h} ${x + l * 0.75} ${y - h * 0.7} Q ${e + 4} ${y} ${x + l * 0.75} ${y + h * 0.7} Q ${x + l * 0.4} ${y + h} ${x - 8} ${y + 7} Z`;
    case 'veil': return `M${x - 8} ${y - 6} C ${x + l * 0.3} ${y - h * 1.1} ${x + l * 0.8} ${y - h * 1.2} ${e} ${y - h * 0.7} Q ${x + l * 0.7} ${y - h * 0.3} ${x + l * 0.75} ${y} Q ${x + l * 0.8} ${y + h * 0.4} ${e - 4} ${y + h} C ${x + l * 0.6} ${y + h * 1.2} ${x + l * 0.2} ${y + h * 0.8} ${x - 8} ${y + 6} Z`;
    default: return `M${x - 8} ${y - 4} Q ${x + l * 0.5} ${y - 4} ${e} ${y} Q ${x + l * 0.5} ${y + 4} ${x - 8} ${y + 4} Z`;
  }
}

/** Fin along an outline from t0 to t1; h > 0 grows outward. lean pushes the tips toward the tail. */
function finPath(line, [t0, t1, h, kind = 'soft'], dir) {
  const pts = [], n = 14;
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = at(line, t0 + (t1 - t0) * u);
    const k = kind === 'sail' ? Math.sin(Math.PI * u ** 0.75) ** 0.55
      : kind === 'sickle' ? (u < 0.22 ? u / 0.22 : Math.max(0.12, (1 - (u - 0.22) / 0.78) ** 2.4))
      : kind === 'spiny' ? (0.72 + 0.28 * (i % 2)) * Math.sin(Math.PI * u) ** 0.5
      : kind === 'long' ? 0.35 + u * 0.65 * (u < 0.95 ? 1 : 0.6)
      : Math.sin(Math.PI * u) ** 0.6;
    pts.push([x + h * k * (kind === 'sickle' ? 0.45 : 0.22), y + dir * h * k]);
  }
  const base = [];
  for (let i = n; i >= 0; i--) { const [x, y] = at(line, t0 + ((t1 - t0) * i) / n); base.push([x, y - dir * 5]); }
  return `${P(pts)} ${P(base).replace('M', 'L')} Z`;
}

const rand = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;

/** Patterns get { o: outline, r: random } and return SVG drawn inside the body. */
export const pat = {
  bars: (color, ts, w = 9, op = 0.6) => () => ts.map((t) => { const x = X0 + t * 206; return `<path d="M${x} 20 Q ${x + w * 0.7} 90 ${x - 2} 165 L ${x + w} 165 Q ${x + w * 1.7} 90 ${x + w} 20 Z" fill="${color}" opacity="${op}"/>`; }).join(''),
  stripe: (color, dy, w = 6, op = 0.8) => ({ o }) => `<path d="${P(o.top.map(([x], i) => [x, (o.top[i][1] + o.bot[i][1]) / 2 + dy * (1 - (i / 48) * 0.6)]).slice(5))}" fill="none" stroke="${color}" stroke-width="${w}" opacity="${op}" stroke-linecap="round"/>`,
  spots: (color, n, size = 4, op = 0.7, band = [0.05, 0.6]) => ({ o, r }) => Array.from({ length: n }, () => {
    const i = 9 + Math.floor(r() * 36), a = o.top[i], b = o.bot[i], y = a[1] + (b[1] - a[1]) * (band[0] + r() * (band[1] - band[0])), s = size * (0.6 + r() * 0.8);
    return `<ellipse cx="${(a[0] + r() * 5).toFixed(1)}" cy="${y.toFixed(1)}" rx="${s.toFixed(1)}" ry="${(s * 0.8).toFixed(1)}" fill="${color}" opacity="${op}"/>`;
  }).join(''),
  squiggle: (color, n = 16) => ({ o }) => Array.from({ length: n }, (_, k) => { const i = 11 + Math.round((k * 35) / n), [x, y] = o.top[i]; return `<path d="M${x} ${y - 2} q 6 8 0 15 q -5 6 1 ${10 + (k % 3) * 3}" fill="none" stroke="${color}" stroke-width="3.4" opacity=".7"/>`; }).join(''),
  scales: (color, op = 0.35) => ({ o }) => { let d = ''; for (let i = 11; i < 46; i += 3) for (let y = 30; y < 160; y += 11) { const x = o.top[i][0] + ((y / 11) % 2 ? 6 : 0); d += `M${x} ${y} q 6 5.5 0 11 `; } return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" opacity="${op}"/>`; },
  blotch: (color, list, op = 0.85) => () => list.map(([x, y, rx, ry]) => `<path d="M${x - rx} ${y} Q ${x - rx} ${y - ry} ${x} ${y - ry} Q ${x + rx * 1.2} ${y - ry * 0.8} ${x + rx} ${y} Q ${x + rx * 0.8} ${y + ry} ${x} ${y + ry * 0.9} Q ${x - rx * 1.1} ${y + ry} ${x - rx} ${y} Z" fill="${color}" opacity="${op}"/>`).join(''),
  lights: (color, list, r = 3) => () => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="${color}" opacity=".3"/><circle cx="${x}" cy="${y}" r="${r}" fill="#FFFBE0"/>`).join(''),
  raw: (svg) => () => svg,
};

export function paintFish(id, s) {
  const r = rand(hash(id)), o = outline(s), bodyD = `${P(o.top)} ${P([...o.bot].reverse()).replace('M', 'L')} Z`;
  const [tx, ty0] = o.top[48], ty = (ty0 + o.bot[48][1]) / 2;
  const fin = s.fin, ink = s.ink ?? '#4A3B2E';
  const tail = tailPath(s.tail ?? 'fork', tx, ty, s.th ?? 34, s.tl ?? 48);
  const fins = [...(s.dorsal ?? []).map((f) => finPath(o.top, f, -1)), ...(s.anal ?? []).map((f) => finPath(o.bot, f, 1))];
  const rays = (d, i) => `<g clip-path="url(#f${i})"><path d="${Array.from({ length: 34 }, (_, k) => `M${20 + k * 9} 180 L ${38 + k * 9} 0`).join(' ')}" stroke="${ink}" stroke-width="1" opacity=".16"/></g>`;
  const ex = o.x0 + (s.ex ?? 0.115) * o.len, ey = CY + (s.ey ?? -7), er = s.er ?? 6.5;
  const gx = o.x0 + (s.gill ?? 0.25) * o.len, pec = s.pec ?? 26;
  const mouth = s.mouth ?? `M${o.x0 + 2} ${CY + 5} q 10 5 17 1`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
<defs>
<linearGradient id="b" x1="0" y1="${CY - s.ht}" x2="0" y2="${CY + s.hb}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${s.back}"/><stop offset=".45" stop-color="${s.mid}"/><stop offset=".95" stop-color="${s.belly}"/></linearGradient>
<linearGradient id="t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${s.mid}"/><stop offset=".5" stop-color="${fin}"/></linearGradient>
<clipPath id="c"><path d="${bodyD}"/></clipPath>
${fins.concat(tail).map((d, i) => `<clipPath id="f${i}"><path d="${d}"/></clipPath>`).join('')}
<filter id="w" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="${hash(id) % 90}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6"/></filter>
<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03 .05" numOctaves="4" seed="${hash(id) % 70}"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 2.4 0 0 -1"/></filter>
<filter id="s"><feGaussianBlur stdDeviation="5"/></filter><filter id="s2"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
${s.glow ? `<ellipse cx="150" cy="${CY}" rx="125" ry="${Math.max(s.ht, s.hb) + 16}" fill="${s.glow}" opacity=".5" filter="url(#s2)"/>` : ''}
<g filter="url(#w)">
${s.behind ?? ''}
${fins.concat(tail).map((d, i) => `<path d="${d}" fill="${i === fins.length ? 'url(#t)' : fin}" opacity=".93"/>${rays(d, i)}<path d="${d}" fill="none" stroke="${ink}" stroke-width="1.6" opacity=".5"/>`).join('')}
<path d="${bodyD}" fill="url(#b)"/>
<g clip-path="url(#c)">
${(s.marks ?? []).map((m) => m({ o, r })).join('')}
<rect width="320" height="180" filter="url(#g)" opacity=".22"/>
<path d="${bodyD}" fill="none" stroke="${ink}" stroke-width="16" opacity=".2" filter="url(#s)"/>
<path d="${P(o.top.map(([x, y]) => [x, y + 10]).slice(7, 40))}" fill="none" stroke="#fff" stroke-width="7" opacity=".32" filter="url(#s)"/>
</g>
<path d="${bodyD}" fill="none" stroke="${ink}" stroke-width="2.2" opacity=".62" stroke-linejoin="round"/>
<path d="M${gx} ${CY - s.ht * 0.5} q 11 ${s.ht * 0.55} -1 ${(s.ht + s.hb) * 0.5}" fill="none" stroke="${ink}" stroke-width="2" opacity=".42" stroke-linecap="round"/>
${pec ? `<path d="M${gx + 9} ${CY + 7} q ${pec * 0.7} -5 ${pec} ${pec * 0.45} q ${-pec * 0.35} ${pec * 0.32} ${-pec} ${-pec * 0.18} Z" fill="${s.pecFill ?? fin}" stroke="${ink}" stroke-width="1.6" stroke-opacity=".5"/>` : ''}
${s.front ?? ''}
<path d="${mouth}" fill="none" stroke="${ink}" stroke-width="2.4" opacity=".75" stroke-linecap="round"/>
</g>
${s.noCheek ? '' : `<ellipse cx="${ex + 4}" cy="${ey + 14}" rx="7" ry="4" fill="#E8836B" opacity=".28"/>`}
<circle cx="${ex}" cy="${ey}" r="${er}" fill="${s.eye ?? '#FFF8E8'}" stroke="${ink}" stroke-width="1.4" stroke-opacity=".55"/><circle cx="${ex - 0.6}" cy="${ey + 0.3}" r="${er * 0.62}" fill="#2B2119"/><circle cx="${ex - er * 0.35}" cy="${ey - er * 0.3}" r="${er * 0.24}" fill="#fff"/>
${s.top ?? ''}
</svg>`;
}

const slim = { p: 0.75, q: 0.85, stem: 5 };
const bill = (len, thick, c) => `<path d="M${X0 + 14} ${CY - thick - 2} Q ${X0 - 4} ${CY - 3} ${X0 - len} ${CY + 1} Q ${X0} ${CY + 5} ${X0 + 14} ${CY + thick + 3} Z" fill="${c}" stroke="#4A3B2E" stroke-width="1.6" stroke-opacity=".5"/>`;

export const FISH_ART = {
  // Coral Bay
  yellowstripe_scad: { ...slim, ht: 27, hb: 26, back: '#5E93A6', mid: '#CFE0DE', belly: '#F7F3E6', fin: '#E8C75A', tail: 'fork', dorsal: [[0.34, 0.5, 20, 'spiny'], [0.53, 0.94, 12, 'sickle']], anal: [[0.56, 0.94, 11, 'sickle']], marks: [pat.stripe('#EFC23E', -4, 9, 0.95)] },
  indian_mackerel: { ...slim, ht: 30, hb: 29, back: '#3F7F74', mid: '#B9D3C4', belly: '#F6F0DC', fin: '#D9BE72', dorsal: [[0.3, 0.46, 20, 'spiny'], [0.6, 0.76, 11, 'sickle']], anal: [[0.62, 0.78, 10, 'sickle']], marks: [pat.spots('#2B5A54', 11, 3.6, 0.75, [0.06, 0.22]), pat.stripe('#E3B94F', -10, 3), pat.stripe('#E3B94F', 0, 2.5)] },
  mangrove_jack: { p: 0.62, q: 0.7, stem: 10, ht: 38, hb: 33, back: '#8E3F2E', mid: '#C66A4C', belly: '#F0C4A4', fin: '#A24A34', tail: 'fan', th: 30, tl: 42, dorsal: [[0.26, 0.62, 21, 'spiny'], [0.62, 0.86, 21]], anal: [[0.62, 0.84, 20]], marks: [pat.scales('#6E2A1E', 0.4)] },
  giant_trevally: { p: 0.45, q: 0.85, stem: 5, ht: 45, hb: 37, back: '#51626E', mid: '#A9B7BD', belly: '#EDE9DC', fin: '#4C5B66', tail: 'lunate', th: 44, tl: 50, ex: 0.12, ey: -9, dorsal: [[0.42, 0.95, 34, 'sickle']], anal: [[0.48, 0.95, 30, 'sickle']], marks: [pat.spots('#36444E', 16, 2.2, 0.6)] },
  sailfish: { x0: 48, p: 0.6, q: 0.95, stem: 5, ht: 23, hb: 22, back: '#254E7E', mid: '#6FA3BF', belly: '#EEF0E4', fin: '#2F5F9A', tail: 'lunate', th: 48, tl: 44, ex: 0.1, ey: -4, er: 6, dorsal: [[0.14, 0.78, 58, 'sail']], anal: [[0.62, 0.8, 16, 'sickle']], marks: [pat.bars('#CFE4EC', [0.3, 0.4, 0.5, 0.6, 0.7, 0.8], 4, 0.5)], behind: `<g transform="translate(18 0)">${bill(44, 5, '#3B6690')}</g>`, mouth: 'M34 99 q 16 6 28 3', top: '' },
  old_lantern: { p: 0.6, q: 0.6, stem: 12, ht: 36, hb: 34, back: '#C9822B', mid: '#F2BE4B', belly: '#FFEBB0', fin: '#E08A3A', tail: 'veil', th: 46, tl: 60, glow: '#FFD873', dorsal: [[0.3, 0.92, 32]], anal: [[0.5, 0.92, 32]], marks: [pat.scales('#A85E1C', 0.6), pat.lights('#FFF0A0', [[95, 104], [125, 112], [155, 112], [185, 106]], 4)], front: '<path d="M40 100 q -14 16 -6 34 M46 104 q -4 18 6 30" fill="none" stroke="#A85E1C" stroke-width="2.6" stroke-linecap="round"/>' },
  // North Atlantic
  atlantic_mackerel: { ...slim, p: 0.85, ht: 25, hb: 24, back: '#2B6E7E', mid: '#A8CBC9', belly: '#F7F1E2', fin: '#4C7F86', tail: 'fork', dorsal: [[0.3, 0.47, 20, 'spiny'], [0.62, 0.78, 11, 'sickle']], anal: [[0.64, 0.8, 10, 'sickle']], marks: [pat.squiggle('#163F4C')] },
  atlantic_herring: { ...slim, p: 0.8, ht: 24, hb: 28, back: '#3B5F86', mid: '#B9C9D2', belly: '#FBF6EA', fin: '#8FA3AE', tail: 'fork', dorsal: [[0.44, 0.62, 19]], anal: [[0.7, 0.86, 10]], marks: [pat.scales('#7C93A0', 0.45)] },
  atlantic_cod: { p: 0.55, q: 0.8, stem: 7, ht: 32, hb: 33, back: '#7D7440', mid: '#B8A968', belly: '#F4EBCB', fin: '#8E8248', tail: 'fan', th: 25, tl: 38, dorsal: [[0.26, 0.44, 24], [0.46, 0.66, 19], [0.69, 0.88, 16]], anal: [[0.5, 0.68, 17], [0.71, 0.88, 14]], marks: [pat.spots('#5F5628', 34, 4, 0.5), pat.stripe('#F6EFD2', -6, 3, 0.8)], front: '<path d="M46 112 q -2 12 -10 16" fill="none" stroke="#7D7440" stroke-width="3" stroke-linecap="round"/>' },
  atlantic_salmon: { p: 0.75, q: 0.8, stem: 9, ht: 30, hb: 30, back: '#54708A', mid: '#C2C9CB', belly: '#F8E6DA', fin: '#73828E', tail: 'fork', th: 32, tl: 42, dorsal: [[0.42, 0.6, 24], [0.79, 0.86, 9]], anal: [[0.68, 0.82, 17]], marks: [pat.spots('#2F3E4A', 26, 2.6, 0.75, [0.04, 0.42]), pat.stripe('#E79A84', 6, 13, 0.35)] },
  swordfish: { x0: 62, p: 0.5, q: 0.95, stem: 5, ht: 29, hb: 27, back: '#33465F', mid: '#7B92A8', belly: '#E7E6DD', fin: '#3C516B', tail: 'lunate', th: 48, tl: 44, ex: 0.12, ey: -4, er: 8, dorsal: [[0.2, 0.6, 46, 'sickle']], anal: [[0.62, 0.84, 18, 'sickle']], behind: `<g transform="translate(34 0)">${bill(58, 6, '#4A607A')}</g>`, mouth: 'M56 101 q 14 6 24 2' },
  foghorn_cod: { p: 0.42, q: 0.72, stem: 9, ht: 44, hb: 46, back: '#5D6B70', mid: '#9FB0AE', belly: '#EFE9D6', fin: '#6E7F84', tail: 'fan', th: 32, tl: 46, glow: '#CFE3E6', er: 8, dorsal: [[0.26, 0.46, 30], [0.48, 0.68, 24], [0.7, 0.9, 20]], anal: [[0.52, 0.7, 20], [0.72, 0.9, 16]], marks: [pat.spots('#47575C', 30, 5, 0.45), pat.blotch('#8FA98B', [[150, 58, 26, 9], [190, 66, 14, 7]], 0.6)], front: '<path d="M36 112 q -10 24 2 44 M48 118 q -4 24 6 40 M60 122 q 2 20 12 30 M42 116 q -4 24 4 42" fill="none" stroke="#F3EEDC" stroke-width="5" stroke-linecap="round"/><path d="M32 100 q 12 -8 26 2 q -12 12 -26 -2 Z" fill="#5A3A34"/>', mouth: 'M30 100 q 4 -2 6 -1' },
  // Amazon River
  red_bellied_piranha: { p: 0.45, q: 0.6, stem: 7, ht: 48, hb: 44, x1: 224, back: '#5B6B74', mid: '#93A3A2', belly: '#DE5B3C', fin: '#46545C', tail: 'fork', th: 34, tl: 42, er: 8, dorsal: [[0.42, 0.68, 24]], anal: [[0.6, 0.92, 17, 'sickle']], marks: [pat.blotch('#D9523A', [[80, 128, 60, 26]], 0.7), pat.spots('#D9E0D6', 26, 1.8, 0.6)], mouth: 'M32 104 l 5 5 l 4 -5 l 5 6 l 4 -5 l 5 5 l 4 -4', noCheek: true },
  armored_catfish: { p: 0.4, q: 0.85, stem: 8, ht: 32, hb: 18, back: '#5E4A34', mid: '#92754F', belly: '#D9C39A', fin: '#7A5F3E', tail: 'fork', th: 34, tl: 48, ex: 0.16, ey: -14, er: 5, dorsal: [[0.24, 0.52, 48, 'sail']], anal: [[0.62, 0.72, 13]], marks: [pat.scales('#3E2F20', 0.65), pat.spots('#3E2F20', 30, 3.2, 0.55, [0.05, 0.9])], pec: 40, front: '<path d="M36 104 q -10 6 -14 16 M42 107 q -4 8 -4 16" fill="none" stroke="#5E4A34" stroke-width="2.6" stroke-linecap="round"/>' },
  peacock_bass: { p: 0.6, q: 0.7, stem: 11, ht: 38, hb: 33, back: '#5F7A3A', mid: '#D3B348', belly: '#F4DFA0', fin: '#7E9A4E', tail: 'fan', th: 31, tl: 46, dorsal: [[0.26, 0.56, 20, 'spiny'], [0.58, 0.86, 24]], anal: [[0.64, 0.84, 19]], pecFill: '#D9713F', marks: [pat.bars('#3F4A26', [0.32, 0.5, 0.67], 13, 0.62)], front: '<circle cx="256" cy="86" r="9" fill="#F4D75A"/><circle cx="256" cy="86" r="5.5" fill="#2B2B22"/>' },
  silver_arowana: { p: 0.35, q: 0.5, stem: 6, ht: 21, hb: 35, back: '#8E9F9C', mid: '#D6DED4', belly: '#F6EFDD', fin: '#B6BFAE', tail: 'point', tl: 34, th: 12, ex: 0.09, ey: -7, dorsal: [[0.66, 0.99, 17, 'long']], anal: [[0.5, 0.99, 19, 'long']], marks: [pat.scales('#8D9A94', 0.75), pat.stripe('#E9B9A2', 4, 8, 0.35)], pec: 44, mouth: 'M31 88 q 6 14 20 17', front: '<path d="M33 98 q -10 4 -14 12 M36 101 q -6 6 -8 14" fill="none" stroke="#8E9F9C" stroke-width="2.4" stroke-linecap="round"/>' },
  arapaima: { p: 0.62, q: 0.5, stem: 13, ht: 25, hb: 26, back: '#4A5F4C', mid: '#8AA07F', belly: '#D9A187', fin: '#8D4A3A', tail: 'round', th: 25, tl: 34, ex: 0.09, ey: -7, er: 5.5, dorsal: [[0.68, 0.99, 18]], anal: [[0.7, 0.99, 17]], marks: [pat.scales('#C2543B', 0.7), pat.blotch('#C2543B', [[205, 96, 44, 24]], 0.5)] },
  sun_discus: { x0: 52, x1: 222, p: 0.5, q: 0.42, stem: 8, ht: 60, hb: 58, back: '#D9702E', mid: '#F2B33D', belly: '#F6D66E', fin: '#D8552F', tail: 'fan', th: 28, tl: 38, ex: 0.16, ey: -10, er: 8, glow: '#FFE08A', gill: 0.32, dorsal: [[0.24, 0.96, 17]], anal: [[0.32, 0.96, 17]], marks: [pat.raw('<g fill="none" stroke="#3E9BA0" stroke-width="4.5" opacity=".8"><path d="M96 40 q 20 12 40 2 t 40 6 t 40 4"/><path d="M104 62 q 24 12 46 0 t 44 6 t 30 0"/><path d="M112 88 q 24 12 44 0 t 42 6 t 30 -2"/><path d="M108 114 q 24 10 44 0 t 42 4 t 30 -2"/><path d="M100 138 q 20 8 40 -2 t 44 2"/></g>')] },
  // Frozen Fjord
  polar_cod: { ...slim, p: 0.6, ht: 22, hb: 22, back: '#6A7484', mid: '#B4BEC9', belly: '#F4F1E8', fin: '#5E6A7A', tail: 'fork', th: 25, tl: 38, er: 8, dorsal: [[0.3, 0.44, 19], [0.48, 0.62, 16], [0.7, 0.86, 13]], anal: [[0.5, 0.64, 14], [0.7, 0.86, 12]], marks: [pat.spots('#4C5666', 30, 2, 0.6)] },
  capelin: { ...slim, p: 0.9, ht: 17, hb: 18, back: '#5E7E5E', mid: '#C3D0C4', belly: '#FAF4E4', fin: '#A9B79E', tail: 'fork', th: 24, tl: 36, dorsal: [[0.44, 0.58, 17], [0.8, 0.86, 7]], anal: [[0.68, 0.88, 12]], marks: [pat.stripe('#7FA0A8', -3, 5, 0.6)] },
  redfish: { p: 0.48, q: 0.72, stem: 8, ht: 40, hb: 34, back: '#B23B33', mid: '#E4705A', belly: '#F9CDB8', fin: '#C94B3E', tail: 'fan', th: 28, tl: 38, ex: 0.15, ey: -10, er: 11, dorsal: [[0.22, 0.62, 25, 'spiny'], [0.63, 0.84, 21]], anal: [[0.62, 0.8, 20]], marks: [pat.bars('#94302A', [0.36, 0.55, 0.74], 12, 0.3)] },
  arctic_char: { p: 0.72, q: 0.75, stem: 9, ht: 30, hb: 30, back: '#3E5E5C', mid: '#7F9A8C', belly: '#EE8456', fin: '#D9653F', tail: 'fork', th: 30, tl: 40, dorsal: [[0.42, 0.6, 23], [0.79, 0.86, 9]], anal: [[0.66, 0.82, 18]], marks: [pat.spots('#F7D6C2', 30, 3, 0.85, [0.1, 0.62])] },
  greenland_halibut: { p: 0.65, q: 0.62, stem: 9, ht: 47, hb: 45, back: '#4F4B45', mid: '#7A736A', belly: '#9C9284', fin: '#5C564E', tail: 'fork', th: 27, tl: 38, ex: 0.12, ey: -22, er: 6.5, dorsal: [[0.18, 0.95, 16]], anal: [[0.24, 0.95, 16]], marks: [pat.spots('#3A3631', 34, 4, 0.4, [0.05, 0.95]), pat.stripe('#B9AE9D', -2, 2.4, 0.6)], pec: 22, top: '<circle cx="74" cy="74" r="6.5" fill="#FFF8E8" stroke="#4A3B2E" stroke-opacity=".55"/><circle cx="73" cy="74.5" r="4" fill="#2B2119"/><circle cx="71.5" cy="72" r="1.6" fill="#fff"/>', noCheek: true },
  aurora_king: { p: 0.68, q: 0.65, stem: 10, ht: 35, hb: 34, back: '#2C5B7A', mid: '#4FBF9F', belly: '#B79BE0', fin: '#6C7FD0', tail: 'veil', th: 46, tl: 62, glow: '#8FF0CC', dorsal: [[0.3, 0.7, 34, 'sail'], [0.76, 0.88, 14]], anal: [[0.56, 0.86, 28]], marks: [pat.stripe('#A6F5D2', -12, 7, 0.6), pat.stripe('#D9B8F5', 8, 8, 0.55), pat.lights('#E8FFF4', [[105, 74], [132, 104], [158, 80], [184, 100], [205, 84]], 2.6)] },
  // Sakura Coast
  japanese_sardine: { ...slim, ht: 23, hb: 25, back: '#2F6A8C', mid: '#C4D6DC', belly: '#FBF7EC', fin: '#B8C6C4', tail: 'fork', dorsal: [[0.4, 0.58, 18]], anal: [[0.74, 0.88, 9]], marks: [pat.raw('<g fill="#234A66" opacity=".8"><circle cx="92" cy="88" r="3.4"/><circle cx="110" cy="87" r="3.4"/><circle cx="128" cy="86" r="3.4"/><circle cx="146" cy="86" r="3.2"/><circle cx="164" cy="87" r="3"/><circle cx="182" cy="88" r="2.8"/><circle cx="199" cy="89" r="2.4"/></g>')] },
  horse_mackerel: { ...slim, p: 0.65, ht: 30, hb: 28, back: '#6B8250', mid: '#C9CFA8', belly: '#FAF3DF', fin: '#D8B95A', tail: 'fork', dorsal: [[0.3, 0.45, 22, 'spiny'], [0.48, 0.92, 14, 'sickle']], anal: [[0.54, 0.92, 13, 'sickle']], marks: [pat.stripe('#8C9560', -3, 5, 0.7), pat.raw('<path d="M165 86 l 4 7 l 4 -7 l 4 7 l 4 -7 l 4 7 l 4 -6 l 4 6 l 4 -5 l 4 5 l 4 -4 l 4 4" fill="none" stroke="#6B7442" stroke-width="2"/>')] },
  red_sea_bream: { p: 0.45, q: 0.8, stem: 7, ht: 48, hb: 36, back: '#D4543F', mid: '#F0907A', belly: '#FBE0D2', fin: '#DE6A54', tail: 'fork', th: 38, tl: 46, ex: 0.14, ey: -11, er: 8.5, dorsal: [[0.24, 0.86, 23, 'spiny']], anal: [[0.6, 0.84, 17]], marks: [pat.spots('#4FB6D0', 26, 2.4, 0.9, [0.08, 0.5]), pat.scales('#C2503C', 0.28)], pec: 38 },
  yellowtail: { p: 0.8, q: 0.8, stem: 5, ht: 30, hb: 29, back: '#33607C', mid: '#B4C8CC', belly: '#FBF6E8', fin: '#D9B544', tail: 'lunate', th: 42, tl: 48, dorsal: [[0.44, 0.94, 18, 'sickle']], anal: [[0.6, 0.94, 14, 'sickle']], marks: [pat.stripe('#EBC043', -1, 8, 0.95)] },
  tiger_puffer: { p: 0.42, q: 0.68, stem: 8, ht: 41, hb: 52, x1: 222, back: '#4A5145', mid: '#A9A583', belly: '#FFF9EA', fin: '#E9DDB8', tail: 'fan', th: 23, tl: 34, ex: 0.17, ey: -13, er: 9.5, dorsal: [[0.72, 0.86, 26]], anal: [[0.74, 0.88, 22]], marks: [pat.blotch('#23281F', [[118, 74, 18, 14], [165, 78, 9, 8]], 0.95), pat.raw('<g stroke="#6B6552" stroke-width="2" opacity=".6">' + Array.from({ length: 22 }, (_, i) => `<path d="M${70 + (i % 8) * 17} ${112 + Math.floor(i / 8) * 11} l 2 5"/>`).join('') + '</g>')], mouth: 'M29 96 q 5 4 10 0 M29 96 q 5 -5 10 0' },
  blossom_koi: { p: 0.6, q: 0.72, stem: 9, ht: 35, hb: 35, back: '#FFF3EC', mid: '#FFF6EE', belly: '#FBE3DD', fin: '#F6C9CB', tail: 'veil', th: 46, tl: 62, glow: '#FFC9D6', dorsal: [[0.28, 0.74, 25]], anal: [[0.66, 0.84, 22]], marks: [pat.blotch('#E8604C', [[92, 66, 20, 17], [146, 76, 24, 20], [200, 86, 15, 13]], 0.92), pat.scales('#E3A9A0', 0.5), pat.spots('#F4A6BC', 12, 4, 0.8, [0.45, 0.9])], front: '<path d="M38 104 q -8 6 -8 15 M46 107 q -3 7 0 14" fill="none" stroke="#D98B7C" stroke-width="2.6" stroke-linecap="round"/>' },
  // Midnight Trench
  lanternfish: { p: 0.5, q: 0.8, stem: 6, ht: 27, hb: 28, back: '#2C3A5E', mid: '#6C7FA6', belly: '#A9B8CC', fin: '#5A6A92', tail: 'fork', th: 28, tl: 40, ex: 0.15, ey: -6, er: 11, dorsal: [[0.38, 0.6, 20]], anal: [[0.58, 0.8, 15]], marks: [pat.lights('#7FE3FF', [[82, 108], [100, 112], [118, 113], [136, 112], [154, 109], [172, 105], [190, 101], [96, 98], [130, 98], [164, 96]], 2.4)] },
  hatchetfish: { x0: 56, x1: 226, p: 0.42, q: 1.0, stem: 5, ht: 40, hb: 56, back: '#3E4C66', mid: '#A7B7C6', belly: '#DCE6EA', fin: '#7F8FA6', tail: 'fork', th: 24, tl: 34, ex: 0.16, ey: -14, er: 12, gill: 0.36, dorsal: [[0.36, 0.52, 20]], anal: [[0.6, 0.8, 11]], marks: [pat.lights('#8CEBFF', [[84, 132], [96, 137], [108, 138], [120, 136], [132, 131], [146, 123], [160, 115], [176, 107]], 2.6)], mouth: 'M58 98 q 2 10 12 12' },
  viperfish: { p: 0.4, q: 0.55, stem: 4, ht: 20, hb: 22, back: '#1F2F3E', mid: '#43657A', belly: '#6F93A0', fin: '#3D586C', tail: 'fork', th: 22, tl: 34, ex: 0.1, ey: -10, er: 7, dorsal: [[0.2, 0.3, 34, 'sickle']], anal: [[0.8, 0.93, 13]], marks: [pat.lights('#8CEBFF', Array.from({ length: 10 }, (_, i) => [76 + i * 15, 107 - i * 0.8]), 2.1)], front: '<path d="M26 96 Q 40 88 62 100 Q 44 116 28 118 Z" fill="#4A2630"/><path d="M30 95 l 3 17 l 4 -17 M42 95 l 2 13 l 4 -12 M32 118 l 2 -18 l 5 16 M46 113 l 1 -13 l 4 10" fill="#FBF6E4" stroke="#4A3B2E" stroke-width=".8"/><path d="M80 74 Q 76 30 48 34" fill="none" stroke="#43657A" stroke-width="2"/>', mouth: 'M26 96 Q 40 88 62 100', noCheek: true, top: '<circle cx="47" cy="34" r="9" fill="#8CEBFF" opacity=".4"/><circle cx="47" cy="34" r="3.6" fill="#F2FFFF"/>' },
  anglerfish: { p: 0.35, q: 0.62, stem: 9, x1: 220, ht: 50, hb: 54, back: '#3A2F3C', mid: '#6B5462', belly: '#8F7478', fin: '#57434F', tail: 'fan', th: 28, tl: 42, ex: 0.27, ey: -22, er: 6, gill: 0.5, dorsal: [[0.72, 0.92, 22, 'spiny']], anal: [[0.76, 0.93, 18, 'spiny']], marks: [pat.spots('#2B222D', 34, 4, 0.5, [0.05, 0.95])], front: '<path d="M32 78 Q 66 88 96 116 Q 66 140 40 130 Q 26 108 32 78 Z" fill="#3B1D26"/><path d="M34 80 l 5 18 l 6 -14 l 5 17 l 7 -12 l 4 15 l 8 -9 l 4 13 l 8 -5 M42 130 l 2 -17 l 8 17 l 3 -16 l 8 15 l 3 -13 l 7 9 l 3 -10 l 6 5" fill="#FBF6E4" stroke="#4A3B2E" stroke-width=".9"/><path d="M92 46 Q 82 10 42 26" fill="none" stroke="#6B5462" stroke-width="4" stroke-linecap="round"/>', mouth: 'M32 78 Q 66 88 96 116', noCheek: true, top: '<circle cx="38" cy="28" r="22" fill="#FFE99A" opacity=".28"/><circle cx="38" cy="28" r="13" fill="#FFE99A" opacity=".5"/><circle cx="38" cy="28" r="7" fill="#FFFBE0"/>' },
  oarfish: { x0: 26, x1: 290, p: 0.18, q: 0.22, stem: 5, ht: 14, hb: 14, bend: 17, waves: 2.6, back: '#8FA6B8', mid: '#D5DFE2', belly: '#F2F0E6', fin: '#E0523E', tail: 'point', tl: 14, th: 5, ex: 0.05, ey: 1, er: 6, gill: 0.12, pec: 0, dorsal: [[0.05, 0.98, 15]], marks: [pat.spots('#4E6678', 30, 2.6, 0.6, [0.1, 0.9])], front: '<path d="M44 82 Q 40 50 58 34 M50 80 Q 52 52 72 42 M56 80 Q 64 58 84 54" fill="none" stroke="#E0523E" stroke-width="3" stroke-linecap="round"/><circle cx="59" cy="32" r="4.5" fill="#E0523E"/><circle cx="73" cy="41" r="4.5" fill="#E0523E"/><circle cx="86" cy="53" r="4.5" fill="#E0523E"/><path d="M58 112 Q 74 150 104 152" fill="none" stroke="#E0523E" stroke-width="2.6"/><ellipse cx="108" cy="152" rx="7" ry="4" fill="#E0523E"/>', mouth: 'M27 99 q 6 4 11 1' },
  star_swallower: { p: 0.42, q: 0.62, stem: 9, ht: 48, hb: 54, back: '#1B2147', mid: '#3B3F86', belly: '#8B6CC0', fin: '#4C54A8', tail: 'veil', th: 50, tl: 62, x1: 222, glow: '#9FA8FF', ex: 0.14, ey: -12, er: 9, eye: '#FFF2B8', gill: 0.3, dorsal: [[0.3, 0.86, 32, 'sail']], anal: [[0.56, 0.88, 27]], pec: 44, marks: [pat.spots('#E9E4FF', 46, 1.6, 0.95, [0.05, 0.95]), pat.raw('<path d="M96 122 Q 130 88 190 96" fill="none" stroke="#C9A8F0" stroke-width="20" opacity=".35" filter="url(#s)"/>'), pat.lights('#FFF6C0', [[112, 66], [140, 88], [168, 72], [150, 122], [116, 108], [192, 96]], 3.4), pat.raw('<path d="M112 66 L 140 88 L 168 72 L 192 96 M140 88 L 116 108 L 150 122" stroke="#FFF6C0" stroke-width="1.2" opacity=".7" fill="none"/>')] },
};
