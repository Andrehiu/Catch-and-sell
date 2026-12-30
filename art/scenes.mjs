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
const hill = (pts, c, o = 1) => `<path d="${pts}" fill="${c}" opacity="${o}"/>`;
const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q 5 -34 16 -62 L 21 -60 Q 11 -30 8 0 Z" fill="#8C6446"/>${[[-34, 4], [-26, -18], [2, -30], [30, -16], [36, 8]].map(([a, b]) => `<path d="M18 -62 Q ${18 + a * 0.6} ${-74 + b * 0.5} ${18 + a} ${-58 + b} Q ${18 + a * 0.4} ${-62 + b * 0.4} 18 -62 Z" fill="#5E8C66"/>`).join('')}</g>`;
const pine = (x, y, s, c = '#4F6F68') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 L 3 0 L 3 -6 L 14 -6 L 5 -20 L 11 -20 L 2 -40 L -7 -20 L -1 -20 L -10 -6 L 0 -6 Z" fill="${c}"/>`;
const sun = (x, y, r, c, halo) => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="${halo}" opacity=".6" filter="url(#soft)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const scene = (seed, defs, body) => svg(W, H, `<rect width="390" height="844" fill="url(#sky)"/><g filter="url(#wc)">${body}</g>${finish}`, defs, seed);

export const SCENES = {
  coral_bay: scene(4, grad('sky', ['#EBC3A4', '#F6DCBB', '#FBEBCB', '#F3D9C0', '#F3D9C0']), `
    ${sun(292, 236, 34, '#FFF6DC', '#FFE9B8')}${cloud(24, 150, 1.2, 0.6)}${cloud(196, 118, 1, 0.5)}${cloud(110, 210, 0.7, 0.4)}
    ${hill('M250 334 Q 300 282 350 296 Q 380 300 410 322 V 340 H 250 Z', '#A9C2A8', 0.9)}
    ${hill('M-20 338 Q 26 262 84 284 Q 122 252 176 338 Z', '#8FAE8E')}${hill('M-20 338 Q 30 296 74 308 Q 108 296 142 338 Z', '#6F9478', 0.75)}
    ${palm(92, 300, 0.7)}${palm(40, 296, 0.9)}<path d="M20 338 Q 90 324 188 338 Z" fill="#F4DFB4"/>
    ${sea(11, ['#8CC4BE', '#6FAFB2', '#5B9CA6', '#4B8998', '#3E7889'], '#FBF6DE')}
    ${[[30, 806, '#E68A6A'], [86, 824, '#EBA6A0'], [320, 812, '#E68A6A'], [364, 796, '#F0C06A'], [260, 834, '#EBA6A0']].map(([x, y, c]) => `<path d="M${x} ${y + 50} q -4 -30 -18 -42 q 12 4 18 18 q 0 -26 6 -36 q 4 14 2 36 q 8 -18 20 -20 q -16 16 -16 44 Z" fill="${c}" opacity=".8"/>`).join('')}`),
  north_atlantic: scene(8, grad('sky', ['#AFC0C9', '#C9D3D4', '#E6E2D4', '#E9DCC8', '#E9DCC8']), `
    ${sun(96, 226, 24, '#FFF7E2', '#FBEBCB')}${cloud(150, 132, 1.7, 0.7)}${cloud(-20, 168, 1.4, 0.6)}${cloud(230, 206, 1.1, 0.5)}
    ${hill('M-20 336 Q 40 306 110 318 Q 150 312 190 336 Z', '#A7B8B4', 0.8)}
    ${hill('M226 340 Q 236 296 276 292 Q 330 276 410 290 V 344 Z', '#7F8C86')}${hill('M240 340 Q 262 310 310 312 Q 360 300 410 318 V 344 Z', '#66756F', 0.8)}
    <path d="M300 296 L 306 200 H 328 L 334 296 Z" fill="#FBF4E6"/><path d="M304.500 224 L 329.500 224 L 331 246 L 303 246 Z M302 264 L 332 264 L 333.500 284 L 300.700 284 Z" fill="#C9604A"/><rect x="302" y="190" width="30" height="7" fill="#4A5A66"/><rect x="308" y="172" width="18" height="18" fill="#F6CF74"/><path d="M304 173 L 317 158 L 330 173 Z" fill="#4A5A66"/><path d="M308 180 L 180 160 L 180 206 Z" fill="#FFF2C0" opacity=".35"/>
    <path d="M344 296 v -26 h 34 v 26 Z" fill="#EFE3CC"/><path d="M340 272 L 361 252 L 382 272 Z" fill="#9A5B48"/>
    ${sea(21, ['#8FAFB8', '#7299A8', '#5C8597', '#4A7287', '#3C6176'], '#F1F4EC')}
    <path d="M150 262 q 7 -8 13 0 q 6 -8 13 0 M196 240 q 6 -7 11 0 q 5 -7 11 0 M122 236 q 5 -6 9 0 q 4 -6 9 0" fill="none" stroke="#5A6670" stroke-width="2.4"/>`),
  amazon_river: scene(14, grad('sky', ['#D9E3B4', '#EDEBC4', '#FBF0CC', '#F3E3B8', '#F3E3B8']), `
    ${sun(200, 214, 28, '#FFF9DE', '#FFF0B4')}
    ${(() => { const r = rand(77); let s = ''; for (let k = 0; k < 3; k++) for (let i = 0; i < 13; i++) { const x = i * 34 - 20 + r() * 20, h = 46 + r() * 36 - k * 12; s += `<ellipse cx="${x}" cy="${338 - h * 0.45 + k * 6}" rx="${24 + r() * 14}" ry="${h * 0.62}" fill="${['#A9C48E', '#86AB74', '#66905F'][k]}" opacity=".88"/>`; } return s; })()}
    ${sea(31, ['#B0B98A', '#96A878', '#7E9669', '#69835C', '#567150'], '#FBF3CF')}
    <path d="M-20 480 Q 22 440 10 380 Q 16 240 -6 90 L 26 90 Q 34 250 36 372 Q 44 440 74 474 Z" fill="#8A6A4C"/><path d="M410 430 Q 372 400 378 340 Q 376 220 392 90 H 410 Z" fill="#7A5C42"/>
    ${[[-10, 96, 1.4], [70, 74, 1.1], [330, 80, 1.4], [260, 60, 1], [150, 48, 0.9]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q 30 -40 76 -20 Q 62 18 20 26 Q 4 20 0 0 Z" fill="#6D9A62"/><path d="M-20 -14 Q 10 -52 50 -40 Q 40 -6 6 10 Z" fill="#87B074"/></g>`).join('')}
    <path d="M58 100 Q 66 190 52 262 M340 100 Q 330 170 344 240" fill="none" stroke="#6F9460" stroke-width="4"/>
    ${[[330, 700, 34], [360, 742, 26], [24, 772, 36], [80, 806, 26], [292, 800, 30]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.36}" fill="#8DB36C"/><path d="M${x} ${y} L ${x + r} ${y - 4} L ${x + r} ${y + 5} Z" fill="#69835C"/>`).join('')}<path d="M24 768 q -10 -12 -4 -20 q 6 4 6 10 q 2 -10 10 -12 q 2 12 -8 22 Z" fill="#F3B9BC"/>`),
  frozen_fjord: scene(19, grad('sky', ['#B7C6E0', '#CFD3E6', '#EBD9DF', '#F8E3D6', '#F8E3D6']), `
    <path d="M-20 130 Q 90 70 190 120 T 410 84 V 122 Q 300 176 190 160 T -20 178 Z" fill="#A8E6CC" opacity=".45" filter="url(#soft2)"/><path d="M-20 176 Q 120 130 220 172 T 410 142 V 160 Q 300 206 200 198 T -20 208 Z" fill="#D6BDEB" opacity=".45" filter="url(#soft2)"/>
    ${hill('M-30 340 L 40 206 L 78 250 L 128 170 L 206 340 Z', '#9FB1CC')}<path d="M128 170 L 100 216 L 118 212 L 130 232 L 142 210 L 154 226 Z M40 206 L 22 242 L 38 238 L 48 250 L 60 232 Z" fill="#FFFDF8"/>
    ${hill('M176 340 L 262 196 L 300 246 L 344 180 L 420 330 V 340 Z', '#8A9FC0')}<path d="M262 196 L 236 240 L 256 236 L 268 254 L 284 226 Z M344 180 L 316 222 L 336 220 L 348 240 L 366 224 Z" fill="#FFFDF8"/>
    ${hill('M-20 342 Q 60 306 150 330 L 190 342 Z', '#E9EEF2')}${pine(26, 326, 0.8)}${pine(48, 324, 1)}${pine(74, 322, 0.75)}${pine(330, 338, 0.9)}${pine(352, 338, 1.2)}${pine(376, 338, 0.9)}
    ${sea(41, ['#A9C6D6', '#8AB0C8', '#6F99B8', '#5A84A6', '#496F92'], '#FFFFFF')}
    ${[[250, 402, 58], [20, 410, 44], [330, 690, 60], [36, 776, 74], [282, 806, 50]].map(([x, y, w]) => `<path d="M${x} ${y} l ${w * 0.3} ${-w * 0.16} l ${w * 0.6} ${w * 0.04} l ${w * 0.3} ${w * 0.14} l ${-w * 0.36} ${w * 0.15} l ${-w * 0.6} 0 Z" fill="#FBFDFD"/><path d="M${x} ${y} l ${w * 0.24} ${w * 0.17} l ${w * 0.6} 0 l ${w * 0.36} ${-w * 0.15} l 0 ${w * 0.1} l ${-w * 0.36} ${w * 0.15} l ${-w * 0.6} 0 Z" fill="#A7C8DA"/>`).join('')}`),
  sakura_coast: scene(23, grad('sky', ['#F3C9C9', '#F9DCD3', '#FDEBDA', '#F9DFD0', '#F9DFD0']), `
    ${sun(86, 214, 30, '#F08E74', '#FBC7AE')}
    ${hill('M120 340 Q 200 300 244 210 L 262 206 L 274 210 L 286 206 Q 330 300 420 340 Z', '#A9AFC8')}<path d="M244 210 L 262 206 L 274 210 L 286 206 Q 298 236 312 256 L 296 248 L 284 262 L 268 246 L 252 262 L 238 246 L 222 256 Q 236 234 244 210 Z" fill="#FFFBF6"/>
    ${cloud(150, 288, 1.4, 0.7)}${cloud(20, 142, 1, 0.55)}${hill('M-20 340 Q 60 304 160 326 Q 210 330 230 340 Z', '#9DB295')}
    <g fill="#CF5A45"><path d="M56 268 Q 92 278 128 268 L 130 277 Q 92 286 54 277 Z"/><rect x="66" y="274" width="8" height="66"/><rect x="110" y="274" width="8" height="66"/><rect x="62" y="292" width="60" height="6"/></g>
    ${sea(51, ['#9CC4C6', '#7FAEB8', '#6A9AAA', '#57869A', '#48728A'], '#FFF3EC')}
    <path d="M410 60 Q 350 78 306 64 Q 270 58 236 80 M350 70 Q 330 104 296 116 M390 66 Q 376 120 384 160" fill="none" stroke="#7A5648" stroke-width="7" stroke-linecap="round"/>
    ${(() => { const r = rand(9); let s = ''; for (const [cx, cy, n, d] of [[250, 78, 16, 34], [306, 84, 20, 42], [360, 84, 22, 48], [384, 148, 14, 34], [292, 118, 12, 28]]) for (let i = 0; i < n; i++) s += `<circle cx="${cx + (r() - 0.5) * d * 2}" cy="${cy + (r() - 0.5) * d * 1.2}" r="${7 + r() * 9}" fill="${['#F6B8C4', '#FAD0D6', '#EE9DB0'][i % 3]}" opacity=".85"/>`; for (let i = 0; i < 34; i++) s += `<ellipse cx="${r() * 390}" cy="${150 + r() * 660}" rx="4.500" ry="2.600" transform="rotate(0)" fill="#F9C6D0" opacity=".9"/>`; return s; })()}`),
  midnight_trench: scene(29, grad('sky', ['#26335C', '#3A4678', '#5F6096', '#8F7FA8', '#8F7FA8']), `
    ${sun(270, 190, 36, '#FFF6DA', '#C9C3E6')}<circle cx="284" cy="182" r="30" fill="#E9E0CC" opacity=".35"/>
    ${(() => { const r = rand(5); let s = ''; for (let i = 0; i < 70; i++) s += `<circle cx="${r() * 390}" cy="${70 + r() * 240}" r="${0.8 + r() * 1.7}" fill="#FFF8E0" opacity="${0.4 + r() * 0.6}"/>`; return s; })()}
    ${cloud(16, 250, 1.6, 0.25, '#D9D0EC')}${cloud(210, 290, 1.4, 0.22, '#D9D0EC')}
    ${sea(61, ['#4C5F8C', '#3B4D7A', '#2D3D68', '#223057', '#192546'], '#BFD4F2')}
    <path d="M236 344 Q 270 338 304 344 Q 270 352 236 344 Z M244 368 Q 270 362 296 368 Q 270 376 244 368 Z M252 396 Q 270 391 290 396 Q 270 403 252 396 Z" fill="#FFF6DA" opacity=".7"/>
    ${(() => { const r = rand(19); let s = ''; for (let i = 0; i < 30; i++) { const x = r() * 390, y = 560 + r() * 270; s += `<circle cx="${x}" cy="${y}" r="7" fill="#7FE3FF" opacity=".22"/><circle cx="${x}" cy="${y}" r="2" fill="#D6FAFF" opacity=".9"/>`; } return s; })()}`),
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
