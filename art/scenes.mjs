// Painted backgrounds (style D), 390×844. Each scene is layered washes; the wet-edge look comes from one shared filter.
const rand = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const W = 390, H = 844, SEA = 330;

export const svg = (w, h, body, defs = '', seed = 4, rough = 9) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>
<filter id="wc" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="3" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${rough}"/><feGaussianBlur stdDeviation=".5"/></filter>
<filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter><filter id="soft2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="bloom" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .014" numOctaves="4" seed="${seed + 3}"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .97 0 0 0 0 .9 0 2.6 0 0 -1.15"/></filter>
<filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .28 0 0 0 0 .2 0 0 0 .12 0"/></filter>
${defs}</defs>${body}</svg>`;

const grad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const finish = `<rect width="390" height="844" filter="url(#bloom)" opacity=".3"/><rect width="390" height="844" filter="url(#paper)"/>`;
export const cloud = (x, y, s, o = 0.6, c = '#fff') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 Q 6 -16 26 -12 Q 38 -30 60 -18 Q 82 -24 88 -8 Q 104 -8 104 2 Q 50 12 0 0 Z" fill="${c}" opacity="${o}"/>`;

function sea(seed, bands, glint, n = 46) {
  const r = rand(seed); let s = '';
  bands.forEach((c, i) => { const y = SEA + i * (H - SEA) / bands.length, a = r() * 14, b = r() * 14; s += `<path d="M-20 ${y + a} Q 90 ${y - 10 + b} 195 ${y + 4} T 410 ${y + a} V 860 H -20 Z" fill="${c}" opacity="${i ? 0.72 : 1}"/>`; });
  for (let i = 0; i < n; i++) { const t = r(), y = SEA + 10 + t * t * 470, w = 8 + (y - SEA) * 0.07 + r() * 22, x = r() * 400 - 10; s += `<path d="M${x} ${y} q ${w / 2} ${-3 - t * 3} ${w} 0 q ${-w / 2} ${2 + t * 2} ${-w} 0 Z" fill="${glint}" opacity="${0.16 + r() * 0.3}"/>`; }
  return s;
}
const scene = (seed, defs, body) => svg(W, H, `<rect width="390" height="844" fill="url(#sky)"/><g filter="url(#wc)">${body}</g>${finish}`, defs, seed);

export const SCENES = {
  shop: scene(33, grad('sky', ['#F6D3A8', '#FBE4BE', '#FDF0D4', '#FBE8C8', '#FBE8C8']), `
    ${cloud(20, 120, 1.1, 0.7)}${cloud(250, 100, 1.2, 0.6)}<path d="M-20 236 Q 60 206 140 226 T 410 214 V 300 H -20 Z" fill="#A9C4B0"/><path d="M-20 262 H 410 V 330 H -20 Z" fill="#8FBDBC"/><path d="M20 280 q 20 -4 40 0 M320 276 q 20 -4 44 0 M300 296 q 24 -4 60 0" stroke="#FBF6DE" stroke-width="3" fill="none" opacity=".7"/>
    <rect x="-20" y="318" width="430" height="540" fill="#C9A07A"/>${Array.from({ length: 9 }, (_, i) => `<path d="M-20 ${344 + i * 58} Q 190 ${336 + i * 58} 410 ${346 + i * 58}" stroke="#9A7151" stroke-width="3" fill="none" opacity=".6"/>`).join('')}
    <rect x="22" y="160" width="10" height="230" fill="#8C6446"/><rect x="238" y="160" width="10" height="230" fill="#8C6446"/><rect x="30" y="176" width="210" height="130" fill="#6E5844"/><rect x="30" y="176" width="210" height="130" fill="#3F5A62" opacity=".5"/>
    <path d="M46 214 H 224" stroke="#C49A72" stroke-width="6"/>${[62, 92, 178, 206].map((x, i) => `<path d="M${x} 216 v 10" stroke="#E9D8C2" stroke-width="2"/><path d="M${x - 7} 244 q 7 -24 14 0 q -3 14 -7 16 q -4 -2 -7 -16 Z" fill="${['#9FBFC6', '#E8A184', '#D9C27A', '#9FBFC6'][i]}"/>`).join('')}
    <rect x="112" y="222" width="46" height="34" rx="3" fill="#EFE3CC"/><path d="M122 240 q 10 -10 20 0 q -10 10 -20 0 Z M142 240 l 8 -5 v 10 Z" fill="#C4704F"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${14 + i * 30.5} 176 L ${20 + i * 29} 126 H ${49 + i * 29} L ${44.5 + i * 30.5} 176 Q ${29 + i * 30.5} 196 ${14 + i * 30.5} 176 Z" fill="${i % 2 ? '#FBF1DC' : '#D2745A'}"/>`).join('')}
    <rect x="10" y="302" width="250" height="16" rx="4" fill="#D9B088"/><path d="M18 318 H 252 V 392 H 18 Z" fill="#A97C58"/>${[50, 90, 130, 170, 210].map((x) => `<path d="M${x} 320 V 390" stroke="#8C6446" stroke-width="3" opacity=".7"/>`).join('')}
    <path d="M40 302 q 14 -16 40 -8 q 26 -8 40 8 Z" fill="#E4EFF0"/><path d="M52 296 q 16 -12 34 -2 l 10 -6 v 12 l -10 -5 q -18 8 -34 1 Z" fill="#7FA6B4"/>
    <g><path d="M300 392 v -26 q 14 -8 30 0 v 26 Z" fill="#B98C66"/><path d="M302 368 q -8 -26 4 -34 q 8 8 6 30 q 4 -28 16 -32 q 6 18 -4 36 Z" fill="#7FA078"/><circle cx="306" cy="336" r="6" fill="#E89A86"/><circle cx="328" cy="332" r="6" fill="#F2C76A"/></g>`),
  aquarium: svg(W, H, `<rect width="390" height="844" fill="url(#sky)"/><g filter="url(#wc)">
    ${[40, 130, 210, 300].map((x, i) => `<path d="M${x} -20 L ${x + 50} -20 L ${x + 20 - i * 24} 700 L ${x - 60 - i * 24} 700 Z" fill="#F6FBE8" opacity=".12"/>`).join('')}
    <path d="M-20 690 Q 70 640 170 676 T 410 660 V 860 H -20 Z" fill="#D9C49A"/><path d="M-20 730 Q 110 690 220 722 T 410 706 V 860 H -20 Z" fill="#C9B083" opacity=".8"/>
    <path d="M232 690 Q 236 610 286 606 Q 300 570 336 596 Q 384 600 392 700 Z" fill="#7F8E8E"/><path d="M286 700 Q 290 650 316 648 Q 342 652 344 700 Z" fill="#35525C"/>
    ${[[34, 700, '#6E9E78', 1.5], [66, 708, '#86B28A', 1.1], [360, 720, '#6E9E78', 1.2], [206, 704, '#86B28A', 0.9]].map(([x, y, c, s]) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"><path d="M0 0 q -16 -40 2 -76 q 14 -30 0 -60"/><path d="M12 4 q 12 -30 0 -58 q -8 -22 4 -40"/></g>`).join('')}
    ${[[120, 716, '#E68A6A'], [158, 730, '#EBA6A0'], [258, 736, '#F0C06A']].map(([x, y, c]) => `<path d="M${x} ${y} q -4 -30 -20 -42 q 14 2 20 18 q 0 -28 7 -40 q 5 16 2 40 q 8 -20 22 -22 q -18 18 -18 46 Z" fill="${c}"/>`).join('')}
    ${[[84, 740, 14], [186, 752, 20], [330, 744, 16]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#A79A86"/>`).join('')}</g>${finish}`, grad('sky', ['#A9D3CC', '#7FB9BC', '#5F9FAC', '#4B8899', '#3F7587']), 37),
};
