/**
 * Draws the act pictures of the Campaign screen (renderer/public/art/act-<n>.svg and epilogue.svg): original
 * dusk landscapes made of layered silhouettes, one theme per Path of Exile 1 act. No game art is used.
 *
 * Usage: node dataParser/make-act-art.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const W = 1600;
const H = 900;
const outDir = path.resolve('renderer/public/art');

/** Small seeded random generator: the same picture every run. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;

/** Rolling ridge from x=0 to x=W at height `base`, `amp` tall, closed at the bottom. */
function ridge(rand, base, amp, step = 40, rough = 0.5) {
  let y = base;
  const pts = [];
  for (let x = -step; x <= W + step; x += step) {
    y += (rand() - 0.5) * amp * rough;
    y = Math.max(base - amp, Math.min(base + amp * 0.4, y));
    pts.push([x, y]);
  }
  let d = `M${pts[0][0]},${H} L${pts[0][0]},${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += ` Q${f(x0)},${f(y0)} ${f((x0 + x1) / 2)},${f((y0 + y1) / 2)}`;
  }
  return d + ` L${W + step},${H} Z`;
}

/** Jagged mountain range. */
function peaks(rand, base, amp, count) {
  let d = `M0,${H} L0,${base}`;
  const stepX = W / count;
  for (let i = 0; i < count; i++) {
    const x = i * stepX;
    const top = base - amp * (0.4 + rand() * 0.6);
    d += ` L${f(x + stepX * (0.3 + rand() * 0.4))},${f(top)} L${f(x + stepX)},${f(base - rand() * amp * 0.25)}`;
  }
  return d + ` L${W},${H} Z`;
}

/** Pine tree silhouette. */
function pine(x, y, h) {
  const w = h * 0.28;
  let d = `M${f(x - 2)},${f(y)} L${f(x - 2)},${f(y - h * 0.15)} `;
  for (let i = 0; i < 4; i++) {
    const ty = y - h * (0.15 + i * 0.2);
    const tw = w * (1 - i * 0.2);
    d += `L${f(x - tw)},${f(ty)} L${f(x - tw * 0.4)},${f(ty - h * 0.12)} `;
  }
  d += `L${f(x)},${f(y - h)} `;
  for (let i = 3; i >= 0; i--) {
    const ty = y - h * (0.15 + i * 0.2);
    const tw = w * (1 - i * 0.2);
    d += `L${f(x + tw * 0.4)},${f(ty - h * 0.12)} L${f(x + tw)},${f(ty)} `;
  }
  return d + `L${f(x + 2)},${f(y - h * 0.15)} L${f(x + 2)},${f(y)} Z`;
}

/** Bare tree: trunk and a few crooked branches. */
function bareTree(rand, x, y, h) {
  const parts = [`M${f(x)},${f(y)} L${f(x + (rand() - 0.5) * 20)},${f(y - h)}`];
  for (let i = 0; i < 6; i++) {
    const by = y - h * (0.35 + rand() * 0.55);
    const dir = rand() < 0.5 ? -1 : 1;
    parts.push(`M${f(x)},${f(by)} q${f(dir * h * 0.15)},${f(-h * 0.1)} ${f(dir * h * (0.2 + rand() * 0.15))},${f(-h * (0.15 + rand() * 0.1))}`);
  }
  return parts.join(' ');
}

/** City skyline: blocks, domes and spires. */
function skyline(rand, base, maxH, { domes = 0.3, spires = 0.25 } = {}) {
  let d = '';
  let x = -20;
  while (x < W + 20) {
    const w = 30 + rand() * 70;
    const h = maxH * (0.25 + rand() * 0.75);
    d += `M${f(x)},${H} L${f(x)},${f(base - h)} L${f(x + w)},${f(base - h)} L${f(x + w)},${H} Z `;
    const r = rand();
    if (r < domes) d += `M${f(x)},${f(base - h)} A${f(w / 2)},${f(w / 2.2)} 0 0 1 ${f(x + w)},${f(base - h)} Z `;
    else if (r < domes + spires) d += `M${f(x + w * 0.3)},${f(base - h)} L${f(x + w / 2)},${f(base - h - w * 1.6)} L${f(x + w * 0.7)},${f(base - h)} Z `;
    x += w + rand() * 12;
  }
  return d;
}

/** Gothic cathedral facade centred at x. */
function cathedral(x, base, s) {
  const p = (dx, dy) => `${f(x + dx * s)},${f(base - dy * s)}`;
  return [
    `M${p(-170, -10)} L${p(-170, 220)} L${p(-120, 300)} L${p(-70, 220)} L${p(-70, 330)} L${p(0, 470)} L${p(70, 330)} L${p(70, 220)} L${p(120, 300)} L${p(170, 220)} L${p(170, -10)} Z`,
    `M${p(-150, 300)} L${p(-135, 420)} L${p(-120, 300)} Z M${p(120, 300)} L${p(135, 420)} L${p(150, 300)} Z`,
  ].join(' ');
}

/** Small ship hull with masts. */
function ship(x, y, s, broken = false) {
  const p = (dx, dy) => `${f(x + dx * s)},${f(y - dy * s)}`;
  let d = `M${p(-120, 0)} Q${p(-100, -30)} ${p(0, -32)} Q${p(110, -30)} ${p(130, 10)} L${p(90, 18)} L${p(-100, 18)} Z `;
  d += `M${p(-8, 18)} L${p(-4, broken ? 150 : 210)} L${p(4, broken ? 140 : 210)} L${p(8, 18)} Z `;
  d += `M${p(52, 18)} L${p(56, broken ? 90 : 160)} L${p(62, broken ? 70 : 160)} L${p(66, 18)} Z `;
  if (!broken) d += `M${p(-4, 200)} L${p(-70, 90)} L${p(-4, 70)} Z M${p(56, 150)} L${p(10, 70)} L${p(56, 55)} Z`;
  return d;
}

/** Lighthouse on a rock. */
function lighthouse(x, base, s) {
  const p = (dx, dy) => `${f(x + dx * s)},${f(base - dy * s)}`;
  return `M${p(-60, 0)} L${p(-35, 40)} L${p(-22, 260)} L${p(-30, 270)} L${p(-10, 300)} L${p(10, 300)} L${p(30, 270)} L${p(22, 260)} L${p(35, 40)} L${p(60, 0)} Z`;
}

/** Aqueduct: arches on a long bridge. */
function aqueduct(x0, x1, top, bottom) {
  let d = `M${f(x0)},${f(bottom)} L${f(x0)},${f(top)} L${f(x1)},${f(top)} L${f(x1)},${f(bottom)} Z `;
  const span = 90;
  for (let x = x0 + 20; x + span < x1; x += span + 20) {
    d += `M${f(x)},${f(bottom)} L${f(x)},${f(top + 50)} A${span / 2},${span / 2} 0 0 1 ${f(x + span)},${f(top + 50)} L${f(x + span)},${f(bottom)} Z `;
  }
  return d;
}

/** Dunes. */
function dunes(rand, base, amp) {
  let d = `M0,${H} L0,${base}`;
  let x = 0;
  while (x < W) {
    const w = 250 + rand() * 300;
    d += ` Q${f(x + w * 0.35)},${f(base - amp * (0.5 + rand() * 0.5))} ${f(x + w)},${f(base + (rand() - 0.5) * amp * 0.3)}`;
    x += w;
  }
  return d + ` L${W},${H} Z`;
}

/** Common frame: sky, glow, layers, fog, grain and vignette. */
function scene({ seed, sky, glow, glowAt = [0.7, 0.42], glowR = 0.45, layers, extra = '', fog = 'rgba(255,220,180,0.06)', haze = null }) {
  const [gx, gy] = glowAt;
  const defs = `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${sky.map((c, i) => `<stop offset="${f((i / (sky.length - 1)) * 100)}%" stop-color="${c}"/>`).join('')}</linearGradient>
  <radialGradient id="glow" cx="${gx}" cy="${gy}" r="${glowR}"><stop offset="0%" stop-color="${glow}" stop-opacity="0.9"/><stop offset="35%" stop-color="${glow}" stop-opacity="0.35"/><stop offset="100%" stop-color="${glow}" stop-opacity="0"/></radialGradient>
  <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${fog}" stop-opacity="0"/><stop offset="100%" stop-color="${fog}"/></linearGradient>
  <radialGradient id="vig" cx="0.5" cy="0.45" r="0.75"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.75"/></radialGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${seed}"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0.07 0"/></filter>
  <filter id="soft"><feGaussianBlur stdDeviation="2.5"/></filter>`;
  const body = layers
    .map((l) => `<path d="${l.d}" fill="${l.fill}"${l.opacity ? ` opacity="${l.opacity}"` : ''}${l.blur ? ' filter="url(#soft)"' : ''}${l.evenodd ? ' fill-rule="evenodd"' : ''}${l.stroke ? ` stroke="${l.stroke}" stroke-width="${l.sw ?? 3}" stroke-linecap="round"` : ''}/>`)
    .join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
  <defs>${defs}</defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  ${haze ?? ''}
  ${body}
  ${extra}
  <rect y="${H * 0.45}" width="${W}" height="${H * 0.55}" fill="url(#fog)" opacity="0.5"/>
  <rect width="${W}" height="${H}" filter="url(#grain)"/>
  <rect width="${W}" height="${H}" fill="url(#vig)"/>
</svg>
`;
}

const scenes = {
  // Act 1: Twilight Strand, a shipwreck on a stormy beach.
  1: () => {
    const r = rng(11);
    const sea = `<rect y="560" width="${W}" height="340" fill="#2a2420" opacity="0.9"/><path d="M0,600 Q400,585 800,600 T1600,595" stroke="#c98b52" stroke-opacity="0.35" stroke-width="3" fill="none"/>`;
    return scene({
      seed: 1, sky: ['#120f0e', '#3b2a20', '#8a5a34'], glow: '#e39a55', glowAt: [0.72, 0.6],
      haze: sea,
      layers: [
        { d: peaks(r, 560, 160, 7), fill: '#2d2420', opacity: 0.85, blur: true },
        { d: ship(1080, 640, 1.3, true), fill: '#120e0c' },
        { d: ridge(r, 720, 40, 60), fill: '#18130f' },
        { d: ridge(r, 820, 30, 50), fill: '#0b0908' },
      ],
    });
  },
  // Act 2: the forest around the encampment.
  2: () => {
    const r = rng(22);
    const trees = (y, hMin, hMax, n) => Array.from({ length: n }, () => pine(r() * W, y + r() * 30, hMin + r() * (hMax - hMin))).join(' ');
    return scene({
      seed: 2, sky: ['#0e100d', '#25291f', '#6d6236'], glow: '#d9b46a', glowAt: [0.35, 0.5],
      fog: 'rgba(200,210,170,0.12)',
      layers: [
        { d: ridge(r, 560, 60), fill: '#2b2e24', opacity: 0.8, blur: true },
        { d: trees(600, 120, 220, 45), fill: '#20231b', opacity: 0.85 },
        { d: ridge(r, 690, 40), fill: '#161812' },
        { d: trees(760, 220, 380, 22), fill: '#0f110c' },
        { d: ridge(r, 840, 20), fill: '#080906' },
      ],
    });
  },
  // Act 3: the domes and towers of Sarn at sunset.
  3: () => {
    const r = rng(33);
    return scene({
      seed: 3, sky: ['#140d0a', '#4a2a16', '#c27a35'], glow: '#f2b15c', glowAt: [0.5, 0.55], glowR: 0.5,
      layers: [
        { d: skyline(r, 600, 220, { domes: 0.4, spires: 0.2 }), fill: '#3a2618', opacity: 0.75, blur: true },
        { d: `M760,${H} L760,250 L800,120 L840,250 L840,${H} Z`, fill: '#24170f' },
        { d: skyline(r, 720, 170, { domes: 0.3, spires: 0.3 }), fill: '#1c130d' },
        { d: ridge(r, 830, 25), fill: '#0a0705' },
      ],
    });
  },
  // Act 4: Highgate in the mountains and the aqueduct.
  4: () => {
    const r = rng(44);
    return scene({
      seed: 4, sky: ['#0d0e10', '#2a2c33', '#7e6a55'], glow: '#d8a873', glowAt: [0.25, 0.45],
      fog: 'rgba(220,210,200,0.1)',
      layers: [
        { d: peaks(r, 520, 300, 5), fill: '#34343a', opacity: 0.8, blur: true },
        { d: peaks(r, 600, 220, 7), fill: '#232329' },
        { d: aqueduct(-20, 1620, 560, 760), fill: '#17171b', evenodd: true },
        { d: ridge(r, 800, 30), fill: '#0b0b0d' },
      ],
    });
  },
  // Act 5: Oriath, the cathedral of the Templars.
  5: () => {
    const r = rng(55);
    return scene({
      seed: 5, sky: ['#0b0e13', '#1f2a38', '#6b7a88'], glow: '#c9d6e0', glowAt: [0.5, 0.3], glowR: 0.4,
      fog: 'rgba(200,215,230,0.1)',
      layers: [
        { d: skyline(r, 640, 200, { domes: 0.15, spires: 0.45 }), fill: '#26303b', opacity: 0.8, blur: true },
        { d: cathedral(800, 700, 1.05), fill: '#151b22' },
        { d: skyline(r, 760, 110, { domes: 0.1, spires: 0.35 }), fill: '#0e1217' },
        { d: ridge(r, 850, 15), fill: '#07090b' },
      ],
    });
  },
  // Act 6: the Karui coast and the beacon.
  6: () => {
    const r = rng(66);
    const sea = `<rect y="600" width="${W}" height="300" fill="#1d2326" opacity="0.92"/><path d="M0,630 Q500,620 1000,632 T1600,626" stroke="#e7a65f" stroke-opacity="0.3" stroke-width="3" fill="none"/>`;
    return scene({
      seed: 6, sky: ['#0f1112', '#2b3233', '#a26a3c'], glow: '#ffb867', glowAt: [0.3, 0.58],
      haze: sea,
      layers: [
        { d: peaks(r, 600, 120, 6), fill: '#2a2d2c', opacity: 0.8, blur: true },
        { d: lighthouse(1150, 640, 1), fill: '#121416' },
        { d: `M1137,345 L1163,345 L1170,370 L1130,370 Z`, fill: '#ffcf86', opacity: 0.9 },
        { d: ridge(r, 760, 50), fill: '#111314' },
        { d: ridge(r, 850, 25), fill: '#080909' },
      ],
    });
  },
  // Act 7: a broken bridge in a dark, cursed forest.
  7: () => {
    const r = rng(77);
    const bare = Array.from({ length: 14 }, () => bareTree(r, r() * W, 820, 220 + r() * 220)).join(' ');
    return scene({
      seed: 7, sky: ['#0d0a10', '#2a1d33', '#6e4c6b'], glow: '#c48ab9', glowAt: [0.55, 0.42],
      fog: 'rgba(190,160,200,0.1)',
      layers: [
        { d: ridge(r, 560, 70), fill: '#2a2030', opacity: 0.8, blur: true },
        { d: `M0,640 L600,620 L640,650 L610,700 L0,700 Z M760,660 L1600,630 L1600,690 L790,705 Z`, fill: '#16101a' },
        { d: ridge(r, 780, 40), fill: '#0f0b12' },
        { d: bare, fill: 'none', stroke: '#0a070c', sw: 7 },
        { d: ridge(r, 860, 18), fill: '#060408' },
      ],
    });
  },
  // Act 8: Sarn in ruins under a poisonous haze, sun and moon together.
  8: () => {
    const r = rng(88);
    const twin = `<circle cx="560" cy="300" r="70" fill="#f4d58a" opacity="0.55"/><circle cx="1040" cy="270" r="55" fill="#bfe0c8" opacity="0.45"/>`;
    return scene({
      seed: 8, sky: ['#0c100c', '#26331f', '#6f7a3e'], glow: '#c6d27a', glowAt: [0.5, 0.38],
      fog: 'rgba(170,200,120,0.14)', haze: twin,
      layers: [
        { d: skyline(r, 640, 210, { domes: 0.3, spires: 0.15 }), fill: '#2b3523', opacity: 0.8, blur: true },
        { d: skyline(r, 740, 150, { domes: 0.2, spires: 0.1 }), fill: '#161c12' },
        { d: ridge(r, 840, 30), fill: '#090c07' },
      ],
    });
  },
  // Act 9: the Vastiri desert under a huge sun.
  9: () => {
    const r = rng(99);
    const sun = `<circle cx="1100" cy="420" r="150" fill="#ffcc80" opacity="0.6"/>`;
    return scene({
      seed: 9, sky: ['#170f08', '#5a3416', '#d48a3a'], glow: '#ffb35c', glowAt: [0.69, 0.47], glowR: 0.55,
      fog: 'rgba(240,190,130,0.1)', haze: sun,
      layers: [
        { d: peaks(r, 590, 110, 4), fill: '#5a3a22', opacity: 0.7, blur: true },
        { d: dunes(r, 650, 90), fill: '#3a2414' },
        { d: dunes(r, 760, 80), fill: '#22150b' },
        { d: dunes(r, 860, 50), fill: '#0f0905' },
      ],
    });
  },
  // Act 10: Oriath burning under Kitava.
  10: () => {
    const r = rng(1010);
    const embers = Array.from({ length: 70 }, () => `<circle cx="${f(r() * W)}" cy="${f(200 + r() * 600)}" r="${f(1 + r() * 2.5)}" fill="#ff9a4a" opacity="${f(0.3 + r() * 0.6)}"/>`).join('');
    return scene({
      seed: 10, sky: ['#120606', '#4a120c', '#c2421d'], glow: '#ff7a33', glowAt: [0.5, 0.62], glowR: 0.55,
      fog: 'rgba(255,120,60,0.12)',
      layers: [
        { d: skyline(r, 660, 200, { domes: 0.15, spires: 0.45 }), fill: '#3a130d', opacity: 0.8, blur: true },
        { d: cathedral(800, 720, 1), fill: '#1c0907' },
        { d: skyline(r, 770, 120, { domes: 0.1, spires: 0.3 }), fill: '#120605' },
        { d: ridge(r, 850, 18), fill: '#070302' },
      ],
      extra: embers,
    });
  },
  // Epilogue: Karui Shores at dawn, boats on calm water.
  epilogue: () => {
    const r = rng(1111);
    const sea = `<rect y="590" width="${W}" height="310" fill="#26292b" opacity="0.9"/><path d="M0,620 Q450,612 900,622 T1600,616" stroke="#f0c48a" stroke-opacity="0.4" stroke-width="3" fill="none"/>`;
    const palms = Array.from({ length: 5 }, (_, i) => {
      const x = 80 + i * 70 + r() * 30;
      return `M${f(x)},800 q20,-160 60,-300 M${f(x + 60)},500 q-60,-10 -110,30 M${f(x + 60)},500 q60,-20 110,10 M${f(x + 60)},500 q-20,-50 -70,-60 M${f(x + 60)},500 q30,-50 80,-50`;
    }).join(' ');
    return scene({
      seed: 11, sky: ['#121418', '#3a3a40', '#c89a6a'], glow: '#ffd7a0', glowAt: [0.6, 0.6],
      haze: sea,
      layers: [
        { d: peaks(r, 590, 90, 6), fill: '#33353a', opacity: 0.75, blur: true },
        { d: ship(1000, 640, 0.6) + ' ' + ship(1280, 650, 0.45), fill: '#16181b' },
        { d: ridge(r, 790, 35), fill: '#111214' },
        { d: palms, fill: 'none', stroke: '#0a0b0c', sw: 9 },
        { d: ridge(r, 860, 15), fill: '#070708' },
      ],
    });
  },
};

for (const [key, draw] of Object.entries(scenes)) {
  const name = key === 'epilogue' ? 'epilogue.svg' : `act-${key}.svg`;
  fs.writeFileSync(path.join(outDir, name), draw());
}
console.log(`artes dos atos: ${Object.keys(scenes).length} imagens em ${path.relative(process.cwd(), outDir)}`);
