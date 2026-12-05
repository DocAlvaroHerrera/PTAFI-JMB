// «Cómo crear un recetario con IA» — a mid-century "follow along" film on one continuous kitchen counter.
// One world, one camera: E0 the recipe tin (x≈700), E1 the tablet (x≈3000), E2 the stove (x≈5000), E3 the book (x≈7000).
// Every time below sits on the 120 BPM half-beat grid (0.5 s) unless it is a voice start.
import { PAL, setClock, shape, plane, ink, rays, ellipse, rect, rrect, spline, move, xform, star, sparkle, text, fit, measure, arrow, dashed,
  paperFinish, kidney, boomerang, subpath, clamp, lerp, seg, ss, eo, eio, back, twos, TAU, hash, starPts } from './engine/toon.js';
import { drawAbuela, drawHand, drawTool, abToWorld, worldToAb, AB, SHOULDER } from './engine/abuela.js';

const W = 1920, H = 1080;
export const BPM = 120, BEAT = 0.5, DUR = 63.0;
export const C = {
  paper: '#F1E6CF', ink: '#2B2420', tomato: '#D9533B', tomatoD: '#A63A28', tomatoL: '#EE8A72', olive: '#8C9440', oliveD: '#6A7030',
  blue: '#9DBBD0', mustard: '#E3B341', teal: '#7FC4B8', lilac: '#B9A3C9', sand: '#E6C99A', oat: '#EBDDC0',
  top: '#EFE3C9', front: '#D2B88C', frontD: '#B39A6E', kraft: '#C9955D', kraftD: '#A2713F', scrap: '#F4ECD8', scrapD: '#DCCDAA', screen: '#FAF6EC',
};
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mixc = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const tint = (c, k) => mixc(c, '#FFFFFF', k), shade = (c, k) => mixc(c, '#2B2420', k);

// ------------------------------------------------------------------ timeline (seconds)
export const VO = { a: 0.3, b: 4.65, c: 11.8, d: 15.4, e: 20.6, f: 24.2, g: 28.6, h: 34.8, i: 39.3, j: 49.5, k: 57.0 };
export const K = {
  pops: [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0], wind: 2.5, swat: 3.0, blow: 4.5,
  kicker: 5.5, title: 6.0, meds: [7.0, 7.5, 8.0],
  truck1: [10.5, 12.0], s1: 12.0, push1: [13.0, 14.0], call1: 13.5, taps: [14.0, 14.5, 15.0], bubble: 15.5, tags1: [16.0, 17.5, 18.5],
  lift: 19.5, sil1: [19.5, 20.0], send: 20.0, reply: 20.5,
  s2: 24.0, card: 25.0, rows: [28.5, 29.5, 30.5, 31.0],
  truck2: [33.5, 35.0], s3: 35.0, stir: [36.0, 37.0], spoonUp: 37.0, taste: 37.5, salty: 38.0, call3: 38.5, cross: [39.5, 40.0], write: [40.0, 41.0],
  taste2: 41.5, happy: 42.5, sil2: [43.5, 44.0], stamp: 44.0, tag3: 44.5,
  truck3: [48.5, 49.5], lands: [50.0, 50.5, 51.0, 51.5, 52.0, 52.5], close: 53.0,
  end: 54.0, ticks: [54.5, 55.0, 55.5], final: 60.0,
};
const ST = { E0: 700, E1: 3000, E2: 5000, E3: 7000 };
const CY = 700;     // counter top line (world y)

let LINES = [], DURS = {}, EVS = [], TX = [];
export function setup(lines, durs) { LINES = lines; DURS = durs || {}; buildEvents(); }
export const events = () => EVS;
export const texts = () => TX;
const ev = (t, type, o = {}) => EVS.push({ t: +t.toFixed(4), type, ...o });

// subtitles: hold ≥ max(1.8 s, speech + 0.6 s, letters/15 + 1.5 s), cut by the next line
export function srtCues() {
  const ids = Object.keys(VO).sort((a, b) => VO[a] - VO[b]);
  return ids.map((id, n) => {
    const L = LINES.find(l => l.id === id) || { text: id }, txt = L.sub || L.text, d = DURS[id] ?? 2.5;
    const letters = txt.replace(/\s/g, '').length, want = Math.max(1.8, d + 0.6, letters / 15 + 1.5);
    const next = n + 1 < ids.length ? VO[ids[n + 1]] - 0.04 : DUR;
    return { t0: VO[id], t1: Math.min(VO[id] + want, next), text: txt };
  });
}

// ------------------------------------------------------------------ text registry for readcheck (screen boxes)
function reg(ctx, id, str, x0, y0, x1, y1, pass = false) {
  const m = ctx.getTransform(), P = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  TX.push({ id, text: str, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), ...(pass ? { pass: true } : {}) });
}
function label(ctx, id, str, x, y, o = {}) {           // text() + registry; returns width
  const font = o.font || '500 36px Jost', px = parseFloat(font.match(/(\d+)px/)[1]);
  const w = Math.min(measure(ctx, str, font, o.track || 0), o.maxW || 1e9), al = o.align || 'left';
  const x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x;
  text(ctx, str, x, y, o);
  if (id) reg(ctx, id, str, x0, y - px * 0.8, x0 + w, y + px * 0.25, o.pass);
  return w;
}

// ------------------------------------------------------------------ camera
function camAt(t) {
  const key = [
    [0, { cx: 780, cy: 560, z: 1.14 }], [4.5, { cx: 790, cy: 560, z: 1.17 }], [6.0, { cx: 960, cy: 540, z: 1.0 }], [10.5, { cx: 960, cy: 540, z: 1.0 }],
    [12.0, { cx: 3050, cy: 540, z: 1.0 }], [13.0, { cx: 3050, cy: 540, z: 1.0 }], [14.0, { cx: 3100, cy: 560, z: 1.12 }], [23.5, { cx: 3100, cy: 560, z: 1.12 }],
    [24.5, { cx: 3080, cy: 540, z: 1.0 }], [33.5, { cx: 3080, cy: 540, z: 1.0 }], [35.0, { cx: 5000, cy: 540, z: 1.0 }], [48.5, { cx: 5000, cy: 540, z: 1.0 }],
    [49.5, { cx: 7060, cy: 560, z: 1.0 }], [54.0, { cx: 7110, cy: 600, z: 1.12 }],
  ];
  let i = 0; while (i < key.length - 1 && t >= key[i + 1][0]) i++;
  if (i >= key.length - 1) return { ...key[key.length - 1][1] };
  const [t0, a] = key[i], [t1, b] = key[i + 1], k = eio(seg(t, t0, t1));
  const slow = (a.cx === b.cx && a.cy === b.cy && a.z === b.z);
  return slow ? { ...a } : { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), z: lerp(a.z, b.z, k) };
}
const applyCam = (ctx, c) => { ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.cx, -c.cy); };
const w2s = (x, y, c) => [W / 2 + (x - c.cx) * c.z, H / 2 + (y - c.cy) * c.z];

// ------------------------------------------------------------------ presenter placement and pose
function abX(t) {
  const P = [[0, 560], [10.5, 560], [12.0, 2830], [33.5, 2830], [35.0, 4880], [48.5, 4880], [49.5, 6720]];
  let i = 0; while (i < P.length - 1 && t >= P[i + 1][0]) i++;
  if (i >= P.length - 1) return P[P.length - 1][1];
  const [t0, a] = P[i], [t1, b] = P[i + 1]; return lerp(a, b, eio(seg(twos(t), t0, t1)));
}
const gliding = t => [K.truck1, K.truck2, K.truck3].some(([a, b]) => t > a && t < b);
const blinks = [1.7, 6.9, 9.6, 13.2, 17.0, 22.4, 26.6, 30.2, 33.0, 40.6, 46.2, 51.3];
const blinkAt = t => blinks.some(b => t > b && t < b + 0.13) ? 1 : 0;
const pop = (t, t0, d = 0.28) => back(seg(t, t0, t0 + d), 1.9);
// blend two arm targets with ease (pose to pose with one in-between feel, on twos)
const mixArm = (a, b, k) => ({ ...(k < 0.5 ? a : b), t: [lerp(a.t[0], b.t[0], k), lerp(a.t[1], b.t[1], k)] });
function keyArm(t, keys) {           // keys: [[time, arm], ...] eased on twos
  const u = twos(t); let i = 0; while (i < keys.length - 1 && u >= keys[i + 1][0]) i++;
  if (i >= keys.length - 1) return keys[keys.length - 1][1];
  const [t0, a] = keys[i], [t1, b] = keys[i + 1]; return mixArm(a, b, eio(seg(u, t0, t1)));
}

function posePresenter(t) {
  const x = abX(t), u = twos(t);
  const p = { x, y: CY + 8, s: 1.2, face: 'neutral', blink: blinkAt(t), look: [0, 0], bob: gliding(t) ? -Math.abs(Math.sin(u * Math.PI * 4)) * 10 : 0 };
  const restF = { t: [92, -6], hand: 'flat', bend: -1 }, restB = { t: [-62, -6], hand: 'flat', bend: 1 };
  p.armF = restF; p.armB = restB;
  if (t < K.title) {                                  // HOOK: eyes follow the scraps, wind-up, swat, miss
    p.look = [3 + Math.sin(u * 5) * 3, -3 - 2 * Math.sin(u * 3)];
    p.armF = keyArm(t, [[0, restF], [K.wind, { t: [40, -40], hand: 'open', bend: -1, ha: 2.6 }], [K.swat - 0.1, { t: [30, -30], hand: 'open', bend: -1, ha: 2.8 }],
      [K.swat + 0.08, { t: [150, -260], hand: 'grip', bend: 1 }], [K.swat + 0.4, { t: [140, -240], hand: 'grip', bend: 1 }], [4.6, restF]]);
    if (t > K.swat + 0.1 && t < 4.6) p.face = 'wow';
    if (t > 4.6) p.face = 'happy';
  } else if (t < K.truck1[0]) {                       // TITLE: presents the sign
    p.face = t < 9.5 ? 'happy' : 'neutral'; p.look = [2, -4];
    p.armF = keyArm(t, [[K.title, restF], [6.6, { t: [150, -280], hand: 'open', bend: 1, ha: -0.9 }], [9.6, { t: [150, -280], hand: 'open', bend: 1, ha: -0.9 }], [10.4, restF]]);
  } else if (t < K.s2) {                              // STEP 1: hand on the tablet, taps, lift, send
    const tab = worldToAb(p, [3075, 600]);
    const tap = { t: tab, hand: 'point', bend: 1 }, up = { t: [tab[0] - 10, tab[1] - 50], hand: 'point', bend: 1 };
    p.armF = keyArm(t, [[12.0, restF], [13.5, tap], [K.lift - 0.01, tap], [K.lift + 0.25, up], [K.send - 0.08, up], [K.send, tap], [K.send + 0.3, { ...up, t: [tab[0] - 6, tab[1] - 22] }], [22.5, tap]]);
    p.look = [4, 2];
    if (t > K.reply && t < 23) p.face = 'happy';
    if (t > K.lift && t < K.send) p.face = 'focus';
  } else if (t < K.truck2[0]) {                       // STEP 2: points along the card rows
    const tab = worldToAb(p, [3075, 600]);
    p.armF = { t: tab, hand: 'point', bend: 1 };
    p.look = [4, 1]; p.face = t > K.rows[3] ? 'happy' : 'neutral';
  } else if (t < K.truck3[0]) {                       // STEP 3: stir, taste, salty, write, taste again, stamp
    const pot = worldToAb(p, [5085, 640]), mouth = [46, -226];
    const stirA = k => ({ t: [pot[0] + Math.cos(k) * 22, pot[1] + Math.sin(k) * 8], hand: 'grip', bend: 1, tool: 'ladle', ha: 1.1 });
    let arm = restF;
    if (t >= K.stir[0] && t < K.stir[1]) arm = stirA(twos(t) * TAU * 2);
    else if (t >= K.stir[1] - 0.01 && t < 39.5) arm = keyArm(t, [[K.stir[1], { t: [pot[0], pot[1] - 6], hand: 'grip', bend: 1, tool: 'spoon', ha: -0.4 }],
      [K.spoonUp + 0.2, { t: [80, -140], hand: 'grip', bend: 1, tool: 'spoon', ha: -2.2 }], [K.taste, { t: [mouth[0] + 70, mouth[1] + 40], hand: 'grip', bend: 1, tool: 'spoon', ha: -2.75 }],
      [K.salty + 0.2, { t: [mouth[0] + 74, mouth[1] + 44], hand: 'grip', bend: 1, tool: 'spoon', ha: -2.75 }], [39.4, { t: [90, -60], hand: 'grip', bend: 1, tool: 'spoon', ha: -1.2 }]]);
    else if (t >= 39.5 && t < K.taste2) arm = { t: [90, -60], hand: 'grip', bend: 1, tool: 'spoon', ha: -1.2 };
    else if (t >= K.taste2 && t < 43.5) arm = keyArm(t, [[K.taste2, { t: [90, -60], hand: 'grip', bend: 1, tool: 'spoon', ha: -1.2 }], [42.0, { t: [mouth[0] + 70, mouth[1] + 40], hand: 'grip', bend: 1, tool: 'spoon', ha: -2.75 }], [43.0, { t: [80, -40], hand: 'grip', bend: 1, tool: 'spoon', ha: -0.8 }]]);
    else if (t >= 43.5) arm = keyArm(t, [[43.5, { t: [80, -40], hand: 'grip', bend: 1, tool: 'spoon', ha: -0.8 }], [44.5, { t: [150, -200], hand: 'open', bend: 1, ha: -1.0 }], [47.5, { t: [150, -200], hand: 'open', bend: 1, ha: -1.0 }], [48.4, restF]]);
    p.armF = arm;
    p.look = t < K.spoonUp ? [4, 4] : t < K.taste ? [2, 0] : [3, -2];
    if (t >= K.taste && t < K.salty) p.face = 'taste';
    if (t >= K.salty && t < 39.6) p.face = 'salty';
    if (t >= 42.0 && t < 42.3) p.face = 'taste';
    if (t >= K.happy) p.face = 'happy';
    if (t >= 39.6 && t < K.taste2) { p.face = 'focus'; p.look = [5, -5]; }
  } else {                                            // PAYOFF: watches the cards, then presents the book
    p.look = [2 + Math.sin(u * 4) * 2, -3]; p.face = t > K.close ? 'happy' : 'neutral';
    p.armF = keyArm(t, [[49.5, restF], [K.close - 0.2, restF], [K.close + 0.3, { t: worldToAb(p, [6990, 660]), hand: 'flat', bend: 1, ha: 0.1 }]]);
  }
  return p;
}

// ------------------------------------------------------------------ the set: walls, counter
function wallColour(x, t, c) {
  if (x < 1980) return C.blue;
  if (x < 4050) {                                      // E1: mustard, wiped to teal at step 2 (left → right in screen)
    const edge = lerp(-20, W + 40, eio(seg(t, K.s2, K.s2 + 0.32)));
    return w2s(x, 0, c)[0] < edge ? C.teal : C.mustard;
  }
  if (x < 6000) return C.lilac;
  return C.sand;
}
function drawSet(ctx, t, c) {
  // wall planes (one ground per station), clipped per x-range; E1 split at the wipe edge
  const ranges = [[-3000, 1980, C.blue], [1980, 4050, null], [4050, 6000, C.lilac], [6000, 11000, C.sand]];
  for (const [a, b, col] of ranges) {
    if (col) { plane(ctx, rect(a, -1200, b - a, CY + 1200), tint(col, 0.22)); continue; }
    const edgeS = lerp(-20, W + 40, eio(seg(t, K.s2, K.s2 + 0.32))), edgeW = c.cx + (edgeS - W / 2) / c.z;
    const e = clamp(edgeW, a, b);
    plane(ctx, rect(a, -1200, e - a, CY + 1200), tint(C.teal, 0.22));
    plane(ctx, rect(e, -1200, b - e, CY + 1200), tint(C.mustard, 0.22));
    if (t > K.s2 && t < K.s2 + 0.34) ink(ctx, [[edgeW, -1200], [edgeW, CY]], 6 / c.z, { seed: 960 });
  }
  // wall ornaments: sparkles, a kidney decal, a clock at E0, a hanging shelf line
  const orn = (x, y, s, k) => sparkle(ctx, x, y, s, { fill: PAL.white, rot: k, alpha: 0.85 });
  [[180, 120, 24], [1820, 520, 20], [2300, 160, 22], [3820, 140, 18], [4300, 520, 22], [5800, 120, 24], [6400, 180, 20], [7700, 140, 22]].forEach(([x, y, s], i) => orn(x, y, s, i));
  shape(ctx, kidney(2280, 470, 70, 0.2), { fill: tint(C.mustard, 0.45), line: 0, grain: 0.2, off: [0, 0] });
  shape(ctx, kidney(5650, 470, 64, -0.3), { fill: tint(C.lilac, 0.45), line: 0, grain: 0.2, off: [0, 0] });
  shape(ctx, boomerang(7650, 420, 80, 0.4), { fill: tint(C.sand, 0.4), line: 0, grain: 0.2, off: [0, 0] });
  // E0 starburst clock (mantel-clock tick in the mix)
  const ck = [220, 330];
  star(ctx, ck[0], ck[1], 92, { n: 12, inner: 0.72, fill: C.mustard, line: 3, seed: 40 });
  shape(ctx, ellipse(ck[0], ck[1], 52, 52, 40), { fill: PAL.white, line: 3.6, seed: 41, grain: 0.2 });
  const ha = twos(t) * 0.5, ma = twos(t) * 3;
  ink(ctx, [[ck[0], ck[1]], [ck[0] + Math.cos(ha - 1.6) * 26, ck[1] + Math.sin(ha - 1.6) * 26]], 5, { seed: 42 });
  ink(ctx, [[ck[0], ck[1]], [ck[0] + Math.cos(ma - 1.6) * 40, ck[1] + Math.sin(ma - 1.6) * 40]], 3.5, { seed: 43 });
}
function drawCounter(ctx, c) {
  const x0 = c.cx - W / c.z, x1 = c.cx + W / c.z;
  // horizon with gaps (the back edge of the counter top)
  plane(ctx, rect(x0, CY, x1 - x0, 42), C.top);
  for (let x = Math.floor(x0 / 600) * 600; x < x1; x += 600) ink(ctx, [[x, CY], [x + 520, CY]], 4.5, { seed: 500 + x % 97, breaks: 0.15 });
  plane(ctx, rect(x0, CY + 42, x1 - x0, 800), C.front);
  for (let x = Math.floor(x0 / 600) * 600; x < x1; x += 600) ink(ctx, [[x + 10, CY + 42], [x + 560, CY + 42]], 5, { seed: 520 + x % 89, breaks: 0.12 });
  // cupboard doors: seams + knobs + a boomerang print
  for (let x = Math.floor(x0 / 300) * 300; x < x1; x += 300) {
    ink(ctx, [[x, CY + 70], [x, CY + 500]], 3, { seed: 540 + x % 83, color: C.frontD, breaks: 0.2 });
    shape(ctx, ellipse(x - 26, CY + 120, 8, 8, 12), { fill: C.frontD, line: 2.4, seed: 541 + x % 7, grain: 0 });
    if ((x / 300) % 2 === 0) shape(ctx, boomerang(x + 150, CY + 200, 40, 0.3), { fill: shade(C.front, 0.08), line: 0, grain: 0.2, off: [0, 0] });
  }
}

// ------------------------------------------------------------------ props
function drawTin(ctx, t, x, y) {
  const jig = K.pops.some(p => t > p - 0.12 && t < p + 0.06) ? -10 : 0;
  shape(ctx, [[x - 92, y - 170], [x + 92, y - 170], [x + 96, y], [x - 96, y]], { fill: C.kraft, line: 4, seed: 200, grain: 0.35, shade: [{ pts: [[x + 40, y - 180], [x + 110, y - 180], [x + 110, y], [x + 50, y]], color: C.kraftD, alpha: 0.6 }] });
  shape(ctx, rrect(x - 74, y - 128, 148, 64, 8), { fill: C.scrap, line: 3, seed: 201, grain: 0.15 });
  label(ctx, 'tin', 'RECETAS', x, y - 84, { font: '28px Slab', fill: C.ink, align: 'center', maxW: 124, pass: true });
  // lid, popping on the beat
  ctx.save(); ctx.translate(x, y - 170 + jig); ctx.rotate(jig ? -0.12 : 0);
  shape(ctx, ellipse(0, 0, 102, 22, 30), { fill: C.kraftD, line: 4, seed: 202, grain: 0.3 });
  shape(ctx, ellipse(0, -14, 24, 12, 16), { fill: C.kraft, line: 3, seed: 203, grain: 0.2 });
  ctx.restore();
}
// a loose recipe scrap: paper with scribbles; k = 0 scrap … 1 clean recipe card (tomato border)
function drawScrap(ctx, x, y, rot, s, seed, k = 0, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * flip, s);
  const w = 110, h = 76;
  if (k < 0.5) {
    const pts = [[-w / 2, -h / 2 + 4], [w / 2 - 6, -h / 2], [w / 2, h / 2 - 8], [w / 2 - 20, h / 2], [-w / 2 + 6, h / 2 - 2]];
    shape(ctx, pts, { fill: seed % 2 ? C.scrap : C.scrapD, line: 3, seed, grain: 0.2, breaks: 0.2 });
    for (let i = 0; i < 3; i++) ink(ctx, Array.from({ length: 6 }, (_, j) => [-38 + j * 14, -18 + i * 16 + Math.sin(j * 2 + seed + i) * 4]), 2.2, { seed: seed + i, color: '#6B5E50', taper: true });
  } else {
    shape(ctx, rrect(-w / 2, -h / 2, w, h, 6), { fill: PAL.white, line: 3, seed, grain: 0.1 });
    shape(ctx, rect(-w / 2, -h / 2, w, 16), { fill: C.tomato, line: 0, seed: seed + 1, grain: 0.2 });
    for (let i = 0; i < 3; i++) ink(ctx, [[-40, -2 + i * 14], [30 - i * 8, -2 + i * 14]], 2.4, { seed: seed + 2 + i, color: C.ink, taper: false });
  }
  ctx.restore();
}
const SCRAPS = Array.from({ length: 8 }, (_, i) => ({ seed: 210 + i, dx: (hash(i, 1) - 0.5) * 520, peak: 220 + hash(i, 2) * 220, rot: (hash(i, 3) - 0.5) * 1.4, land: 0.55 + hash(i, 4) * 0.25 }));
function drawScraps(ctx, t, tx, ty) {
  SCRAPS.forEach((S, i) => {
    const t0 = K.pops[i]; if (t < t0) return;
    const u = t - t0, fl = Math.min(u, 1.3), x0 = tx, y0 = ty - 170;
    let x = x0 + S.dx * eo(fl / 1.3), y = y0 - S.peak * Math.sin(Math.PI * Math.min(1, fl / 1.3) * 0.85) + (fl > 1.1 ? 0 : 0);
    let r = S.rot * fl + Math.sin(twos(t) * 6 + i) * 0.25;
    if (i === 5) { x += Math.sin(twos(t) * 9) * 18; }            // the one she swats at dodges
    if (t > K.blow) { const b = eo(seg(t, K.blow + i * 0.05, K.blow + 1.1 + i * 0.05)); y -= b * 900; x += b * (160 + i * 40); r += b * 2; }
    drawScrap(ctx, x, y, r, 0.9, S.seed);
  });
}
function drawTablet(ctx, t, x, y) {
  // stand + body + a tiny echo of the chat on its screen (the call-out shows it at native scale)
  shape(ctx, [[x - 20, y + 120], [x + 20, y + 120], [x + 44, CY + 4], [x - 44, CY + 4]], { fill: PAL.chromeD, line: 3.5, seed: 230, grain: 0.1 });
  shape(ctx, rrect(x - 150, y - 110, 300, 230, 22), { fill: C.ink, line: 0, seed: 231, grain: 0.1, off: [0, 0] });
  shape(ctx, rrect(x - 134, y - 96, 268, 202, 8), { fill: C.screen, line: 0, seed: 232, grain: 0 });
  if (t > K.bubble) shape(ctx, rrect(x - 10, y - 70, 130, 40, 10), { fill: C.scrapD, line: 0, seed: 233, grain: 0, off: [0, 0] });
  if (t > K.reply) shape(ctx, rrect(x - 120, y - 16, 150, 46, 10), { fill: tint(C.teal, 0.3), line: 0, seed: 234, grain: 0, off: [0, 0] });
  shape(ctx, rrect(x - 120, y + 64, 240, 28, 14), { fill: PAL.paperD, line: 0, seed: 235, grain: 0, off: [0, 0] });
}
function drawStove(ctx, t, x) {
  shape(ctx, rrect(x - 170, CY - 10, 340, 34, 8), { fill: PAL.white, line: 3.6, seed: 240, grain: 0.2 });
  [[x - 80, '#2B2420'], [x + 90, '#2B2420']].forEach(([kx], i) => shape(ctx, ellipse(kx, CY + 60, 16, 16, 16), { fill: PAL.chrome, line: 3, seed: 241 + i, grain: 0 }));
  // pot
  const px = x - 30, py = CY - 10;
  shape(ctx, [[px - 92, py - 120], [px + 92, py - 120], [px + 84, py], [px - 84, py]], { fill: C.teal, line: 4.2, seed: 243, grain: 0.3, shade: [{ pts: [[px + 30, py - 130], [px + 100, py - 130], [px + 100, py], [px + 40, py]], color: shade(C.teal, 0.25), alpha: 0.7 }] });
  shape(ctx, ellipse(px, py - 120, 96, 18, 30), { fill: PAL.white, line: 4, seed: 244, grain: 0.2 });
  shape(ctx, ellipse(px, py - 118, 82, 12, 30), { fill: '#F3E9C9', line: 0, seed: 245, grain: 0.3 });
  ink(ctx, [[px - 92, py - 90], [px - 130, py - 96]], 8, { seed: 246, taper: false });
  ink(ctx, [[px + 92, py - 90], [px + 130, py - 96]], 8, { seed: 247, taper: false });
  // steam on twos
  const u = twos(t);
  for (let i = 0; i < 3; i++) { const ph = (u * 0.8 + i / 3) % 1, sx = px - 40 + i * 40;
    ink(ctx, spline([[sx, py - 140 - ph * 60], [sx + 12, py - 170 - ph * 60], [sx - 8, py - 200 - ph * 60], [sx + 6, py - 230 - ph * 60]], false, 5), 4, { seed: 248 + i, color: PAL.white, alpha: 1 - ph }); }
}
function drawWallCard(ctx, t, x, y) {             // the recipe card taped on the lilac wall at E2
  shape(ctx, rrect(x - 90, y - 64, 180, 128, 6), { fill: PAL.white, line: 3.4, seed: 250, grain: 0.1 });
  shape(ctx, rect(x - 90, y - 64, 180, 24), { fill: C.tomato, line: 0, seed: 251, grain: 0.2 });
  for (let i = 0; i < 4; i++) ink(ctx, [[x - 70, y - 20 + i * 20], [x + 60 - (i % 2) * 30, y - 20 + i * 20]], 2.6, { seed: 252 + i, taper: false });
  [[x - 70, y - 70], [x + 70, y - 70]].forEach(([a, b], i) => shape(ctx, rect(a - 18, b - 6, 36, 14), { fill: tint(C.mustard, 0.35), line: 0, seed: 256 + i, grain: 0.2, alpha: 0.9 }));
  if (t > K.stamp) shape(ctx, ellipse(x + 40, y + 30, 26, 20, 20), { fill: C.tomatoD, line: 0, seed: 258, grain: 0.4, alpha: 0.75, off: [0, 0] });
}
// the recipe book (product, tomato) lying open on the counter, seen from the front and a little above.
// filed = cards already in it (tabs on the right edge); closeK 0 open … 1 closed (left half turns over the spine)
const BOOK = { x: 7150, y: CY + 46, w: 330, d: 150 };
function drawBook(ctx, t, filed, closeK) {
  const { x, y, w, d } = BOOK, sl = 26;                   // sl: the far edge leans back
  const stack = 10 + filed * 7;
  ctx.save(); ctx.translate(x, y);
  const lx = -w * Math.max(0, Math.cos(closeK * Math.PI)) - 14;
  shape(ctx, [[lx, 6], [w + 14, 6], [w + sl + 10, -d - 6], [lx + sl, -d - 6]], { fill: C.tomatoD, line: 4.2, seed: 260, grain: 0.3 });
  // right page stack + tabs
  shape(ctx, [[0, -2], [w, -2], [w + sl, -d - stack * 0.4], [sl * 0.5, -d - stack * 0.4]], { fill: PAL.white, line: 3.4, seed: 261, grain: 0.1 });
  ink(ctx, [[w, -2], [w, -2 + 0]], 1, { seed: 262 });
  for (let i = 0; i < 4; i++) ink(ctx, [[30, -40 - i * 26], [w - 40 - (i % 2) * 60, -40 - i * 26]], 2.4, { seed: 263 + i, color: '#9A8C78', taper: false });
  for (let i = 0; i < filed; i++) shape(ctx, rect(w - 2 + (i % 2) * 4, -30 - i * 22, 26, 18), { fill: [C.mustard, C.teal, C.lilac, C.blue, C.olive, C.sand][i % 6], line: 2.6, seed: 270 + i, grain: 0.1 });
  // left half: open page, or turning, or closed cover on top
  const a = closeK * Math.PI, sx = Math.cos(a);
  if (sx > 0.02) {
    shape(ctx, [[0, -2], [-w * sx, -2], [(-w + sl) * sx, -d], [sl * 0.5, -d]], { fill: PAL.white, line: 3.4, seed: 280, grain: 0.1 });
    if (sx > 0.5) for (let i = 0; i < 4; i++) ink(ctx, [[-30 * sx, -40 - i * 26], [(-w + 50 + (i % 2) * 60) * sx, -40 - i * 26]], 2.4, { seed: 281 + i, color: '#9A8C78', taper: false });
  } else {
    const lift = -stack * 0.4 - Math.sin(a) * 40;
    const cov = [[-2, 4], [-w * sx + 12, 4], [(-w + sl) * sx + 12, -d + lift], [sl * 0.5, -d + lift]];
    shape(ctx, cov, { fill: C.tomato, line: 4.2, seed: 285, grain: 0.35, shade: [{ pts: [[-6, 10], [24, 10], [24 + sl * 0.5, -d - 60], [-6 + sl * 0.5, -d - 60]], color: C.tomatoD, alpha: 0.8 }] });
    if (sx < -0.7) {
      shape(ctx, rrect(w * 0.28, -d * 0.66, w * 0.5, 52, 8), { fill: C.paper, line: 3, seed: 286, grain: 0.15 });
      label(ctx, 'bookcover', 'Recetario', w * 0.53, -d * 0.66 + 38, { font: '700 32px Oleo', fill: C.tomatoD, align: 'center', pass: true });
      [[w * 0.14, -d * 0.3, C.mustard], [w * 0.9, -d * 0.82, C.teal], [w * 0.88, -d * 0.2, C.lilac]].forEach(([px, py, col], i) => star(ctx, px, py, 20, { n: 4, inner: 0.24, fill: col, seed: 287 + i }));
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------------ UI pieces (screen space)
function subtitle(ctx, t) {
  const cue = srtCues().find(s => t >= s.t0 && t < s.t1); if (!cue) return;
  const a = Math.min(ss(seg(t, cue.t0, cue.t0 + 0.16)), 1 - ss(seg(t, cue.t1 - 0.16, cue.t1)));
  const f = fit(ctx, cue.text, '500 {px}px Jost', 42, 1400, 1, 30);
  const w = measure(ctx, f.lines[0], f.font) + 120, h = 78, x = W / 2 - w / 2, y = H - 56 - h;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 10);
  shape(ctx, rrect(x, y, w, h, 12), { fill: C.paper, line: 3.2, seed: 901, grain: 0.15, breaks: 0.08, off: [5, 5] });
  star(ctx, x + 30, y + h / 2, 14, { n: 8, inner: 0.4, fill: C.olive, off: [0, 0], rot: t * 0.8 });
  star(ctx, x + w - 30, y + h / 2, 14, { n: 8, inner: 0.4, fill: C.olive, off: [0, 0], rot: -t * 0.8 });
  text(ctx, f.lines[0], W / 2, y + h / 2 + f.px * 0.34, { font: f.font, fill: C.ink, align: 'center' });
  ctx.restore();
}
function stepHeader(ctx, t, t0, t1, num, title) {
  const k = eo(seg(twos(t), t0 + 0.05, t0 + 0.4)) * (1 - eo(seg(twos(t), t1 - 0.4, t1 - 0.05)));
  if (k <= 0) return;
  ctx.save(); ctx.translate(-(1 - k) * 760, 0);
  const sk = pop(t, t0, 0.24);
  ctx.save(); ctx.translate(128, 128); ctx.scale(sk, sk); ctx.rotate((1 - clamp(sk)) * 0.5);
  star(ctx, 0, 0, 70, { n: 16, inner: 0.84, fill: PAL.white, off: [0, 0], rot: num * 0.2 });
  shape(ctx, ellipse(0, 0, 54, 54, 40), { fill: C.ink, line: 0, seed: 700, grain: 0.1, off: [0, 0] });
  text(ctx, String(num), 0, 23, { font: '62px Slab', fill: C.paper, align: 'center' });
  ctx.restore();
  label(ctx, 'hdrsmall' + num, `PASO ${num} DE 3`, 206, 100, { font: '600 22px Jost', fill: C.ink, track: 6 });
  label(ctx, 'hdr' + num, title, 204, 166, { font: '60px Slab', fill: C.ink, plate: PAL.white, off: [4, 4] });
  ctx.restore();
}
function tag(ctx, t, t0, id, str, x, y, o = {}) {
  const k = pop(t, t0); if (k <= 0) return;
  const font = `500 ${o.px || 34}px Jost`, px = o.px || 34;
  const w = measure(ctx, str, font) + 92, h = 30 + px * 1.2;
  const X = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  ctx.save(); ctx.translate(X + w / 2, y + h / 2); ctx.scale(k, k); ctx.translate(-(X + w / 2), -(y + h / 2));
  shape(ctx, rrect(X, y, w, h, 14), { fill: C.paper, line: 3.6, seed: 710, grain: 0.15, off: [6, 5] });
  star(ctx, X + 36, y + h / 2, 16, { n: 8, inner: 0.42, fill: C.olive, off: [0, 0], rot: t * 0.6 });
  label(ctx, id, str, X + 62, y + 15 + px * 0.92, { font, fill: C.ink });
  ctx.restore();
}
function callout(ctx, t, t0, t1, cx, cy, r, inner, bgc, leader) {
  const k = back(seg(t, t0, t0 + 0.32), 1.5) * (1 - eio(seg(t, t1 - 0.25, t1))); if (k <= 0.01) return;
  const R = r * k;
  if (leader) { const a = Math.atan2(leader[1] - cy, leader[0] - cx); dashed(ctx, [[cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14)], leader], 4, 14, 10, -t * 40, C.ink, clamp(k)); shape(ctx, ellipse(leader[0], leader[1], 9, 9, 12), { fill: C.ink, line: 0, off: [0, 0], grain: 0 }); }
  shape(ctx, ellipse(cx, cy, R + 16, R + 16, 72), { fill: C.paper, line: 4.5, seed: 720, grain: 0.15, breaks: 0.05 });
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  ctx.fillStyle = bgc; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.translate(cx, cy); ctx.scale(k, k); inner(ctx, k); ctx.restore();
  ink(ctx, ellipse(cx, cy, R, R, 72), 4, { closed: true, seed: 721, breaks: 0.1 });
}
function medallion(ctx, t, tStamp, x, y, n, r, col) {
  const k = pop(t, tStamp, 0.24); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate((1 - k) * 0.4);
  star(ctx, 0, 0, r * 1.22, { n: 16, inner: 0.84, fill: PAL.white, off: [0, 0], rot: n * 0.2 });
  shape(ctx, ellipse(0, 0, r, r, 64), { fill: col, line: 5, seed: 730 + n, grain: 0.3 });
  text(ctx, String(n), 0, r * 0.38, { font: `${Math.round(r * 1.1)}px Slab`, fill: C.ink, plate: PAL.white, off: [5, 5], align: 'center' });
  ctx.restore();
}
// chat bubble (call-out local coords); returns its height
function bubble(ctx, id, str, x, y, maxW, side, fill, k = 1, avatar = false) {
  const f = fit(ctx, str, '500 {px}px Jost', 30, maxW, 4, 24), lh = f.px * 1.22;
  const w = Math.max(...f.lines.map(l => measure(ctx, l, f.font))) + 40, h = f.lines.length * lh + 26;
  const X = side > 0 ? x - w : x;
  ctx.save(); ctx.translate(X + w / 2, y + h / 2); ctx.scale(k, k); ctx.translate(-(X + w / 2), -(y + h / 2));
  shape(ctx, rrect(X, y, w, h, 18), { fill, line: 3.2, seed: 740 + (side > 0 ? 1 : 2), grain: 0.12, off: [4, 4] });
  f.lines.forEach((l, i) => label(ctx, null, l, X + 20, y + 13 + f.px * 0.95 + i * lh, { font: f.font, fill: C.ink }));
  if (id && k > 0.98) reg(ctx, id, str, X, y, X + w, y + h);
  if (avatar) { star(ctx, X - 34, y + 24, 22, { n: 4, inner: 0.22, fill: C.teal, line: 3, seed: 745 }); }
  ctx.restore();
  return h;
}

// ------------------------------------------------------------------ call-out contents
function chatInner(ctx, t) {                       // step 1: the assistant's chat, at native scale
  ctx.fillStyle = C.screen; ctx.fillRect(-400, -400, 800, 800);
  shape(ctx, rect(-330, -330, 660, 92), { fill: tint(C.teal, 0.45), line: 0, seed: 750, grain: 0.2, off: [0, 0] });
  star(ctx, -150, -268, 22, { n: 4, inner: 0.22, fill: PAL.white, line: 3, seed: 751 });
  label(ctx, 'chathead', 'Asistente', -116, -256, { font: '600 30px Jost', fill: C.ink, pass: true });
  // typing dots → user bubble
  if (t >= K.taps[0] && t < K.bubble) { [0, 1, 2].forEach(i => shape(ctx, ellipse(150 + i * 26, -150 - (Math.floor(twos(t) * 6 + i) % 3 === 0 ? 8 : 0), 8, 8, 12), { fill: C.inkSoft || '#4A3F38', line: 0, grain: 0, off: [0, 0] })); }
  let y = -200;
  if (t >= K.bubble) y += 14 + bubble(ctx, 'u1', 'Tengo arroz, huevos y maduro. Somos 4. Tenemos 30 minutos.', 250, y, 380, 1, C.scrap, pop(t, K.bubble));
  if (t >= K.reply) bubble(ctx, 'ai1', 'Arroz con huevo y maduro, para 4.', -170, y + 6, 380, -1, tint(C.teal, 0.55), pop(t, K.reply), true);
  // input bar + send button
  shape(ctx, rrect(-240, 160, 360, 60, 30), { fill: PAL.white, line: 3, seed: 752, grain: 0.1 });
  const pressed = t >= K.send && t < K.send + 0.2;
  shape(ctx, ellipse(170, 190, pressed ? 30 : 34, pressed ? 30 : 34, 24), { fill: C.olive, line: 3.4, seed: 753, grain: 0.2 });
  shape(ctx, [[156, 176], [190, 190], [156, 204], [162, 190]], { fill: PAL.white, line: 0, seed: 754, grain: 0, off: [0, 0] });
  // the finger: taps keys, lifts in the silence, presses send
  let fx = -100 + (K.taps.findIndex(p => t < p + 0.5) % 3) * 60, fy = 230;
  const tapping = t >= K.taps[0] && t < K.bubble, down = tapping && (t % 0.5) < 0.14;
  if (t >= K.bubble) { fx = 170; fy = 250; }
  const lift = eo(seg(t, K.lift, K.lift + 0.3)) * (1 - ss(seg(t, K.send - 0.1, K.send)));
  const after = t > K.send ? eo(seg(t, K.send + 0.1, K.send + 0.5)) : 0;
  fy += (down ? -20 : 0) - lift * 70 + after * 60 - (t >= K.bubble && t < K.lift ? 20 : 0);
  if (t >= K.send && t < K.send + 0.12) fy -= 22;
  drawHand(ctx, fx - 20, fy + 70, -1.5, 'point', -1, 1.6);
  ink(ctx, [[fx - 34, fy + 200], [fx - 22, fy + 96]], 40, { taper: false, seed: 755 });
  ink(ctx, [[fx - 34, fy + 200], [fx - 22, fy + 96]], 28, { taper: false, seed: 756, color: AB.blouse });
}
const CARD_ROWS = [['TÍTULO', 'Arroz con huevo y maduro'], ['INGREDIENTES', 'Arroz, 4 huevos, 2 maduros, sal'], ['PASOS', '1. Arroz  2. Maduro  3. Huevo'], ['TIEMPO', '30 minutos · 4 porciones']];
function cardInner(ctx, t) {                       // step 2: the template card the assistant always fills the same way
  ctx.fillStyle = tint(C.teal, 0.5); ctx.fillRect(-400, -400, 800, 800);
  const scroll = -lerp(0, 60, eio(seg(t, K.rows[1], K.rows[3])));
  ctx.save(); ctx.translate(0, scroll);
  shape(ctx, rrect(-250, -250, 500, 520, 14), { fill: PAL.white, line: 4, seed: 760, grain: 0.1 });
  shape(ctx, rect(-250, -250, 500, 40), { fill: C.tomato, line: 0, seed: 761, grain: 0.25 });
  label(ctx, 'cardtop', 'RECETA', 0, -220, { font: '26px Slab', fill: PAL.white, align: 'center', track: 6, pass: true });
  CARD_ROWS.forEach(([lab, val], i) => {
    const y = -170 + i * 108, k = pop(t, K.rows[i]);
    ink(ctx, [[-220, y - 14], [220, y - 14]], 2.4, { seed: 762 + i, color: PAL.paperDD, taper: false });
    label(ctx, 'rowl' + i, lab, -220, y + 22, { font: '600 22px Jost', fill: C.tomatoD, track: 4 });
    if (k > 0) { ctx.save(); ctx.globalAlpha = clamp(k); label(ctx, k > 0.98 ? 'rowv' + i : null, val, -220, y + 64, { font: '500 31px Jost', fill: C.ink, maxW: 440 }); ctx.restore(); }
  });
  ctx.restore();
  // the pointing finger walks down the rows (on twos)
  const ri = Math.max(0, K.rows.findLastIndex ? K.rows.findLastIndex(r => t >= r - 0.25) : 0);
  const fy = -170 + ri * 108 + 40 + scroll + (t >= K.rows[0] - 0.25 ? 0 : 60);
  drawHand(ctx, 332, fy, Math.PI, 'point', 1, 1.5);
  ink(ctx, [[470, fy + 10], [368, fy]], 38, { taper: false, seed: 765 });
  ink(ctx, [[470, fy + 10], [368, fy]], 26, { taper: false, seed: 766, color: AB.blouse });
}
function fixInner(ctx, t) {                        // step 3: the card on the wall, corrected and stamped
  ctx.fillStyle = tint(C.lilac, 0.45); ctx.fillRect(-400, -400, 800, 800);
  shape(ctx, rrect(-230, -190, 460, 380, 12), { fill: PAL.white, line: 4, seed: 770, grain: 0.1 });
  shape(ctx, rect(-230, -190, 460, 44), { fill: C.tomato, line: 0, seed: 771, grain: 0.25 });
  label(ctx, 'fixtitle', 'Arroz con huevo y maduro', 0, -156, { font: '600 26px Jost', fill: PAL.white, align: 'center' });
  const rows = ['2 tazas de arroz', '4 huevos · 2 maduros'];
  rows.forEach((r, i) => label(ctx, 'fixr' + i, r, -190, -90 + i * 56, { font: '500 32px Jost', fill: C.ink }));
  const salY = 22;
  const wSal = label(ctx, 'sal', 'Sal: 1 cda', -190, salY, { font: '500 32px Jost', fill: C.ink });
  const cr = seg(t, K.cross[0], K.cross[1]);
  if (cr > 0) ink(ctx, [[-196, salY - 10], [-190 + wSal + 8, salY - 14]], 6, { color: C.tomatoD, upto: eo(cr), seed: 772 });
  const wr = seg(t, K.write[0], K.write[1]);
  if (wr > 0) {
    ctx.save(); const wW = measure(ctx, '½ cdta', '700 44px Oleo'); ctx.beginPath(); ctx.rect(-190 + wSal + 26, salY - 60, wW * eo(wr) + 4, 90); ctx.clip();
    label(ctx, wr >= 1 ? 'fix' : null, '½ cdta', -190 + wSal + 28, salY + 6, { font: '700 44px Oleo', fill: C.oliveD });
    ctx.restore();
  }
  // pencil (in a glove) while crossing and writing
  if (t > K.cross[0] - 0.4 && t < K.write[1] + 0.5) {
    const px = t < K.cross[1] ? lerp(-196, -190 + wSal + 8, eo(cr)) : -190 + wSal + 28 + measure(ctx, '½ cdta', '700 44px Oleo') * eo(wr);
    const py = salY - 12 + Math.sin(twos(t) * 40) * 4;
    drawTool(ctx, 'pencil', px + 70, py + 56, Math.PI + 0.9);
    drawHand(ctx, px + 92, py + 92, -2.3, 'pinch', 1, 1.4);
  }
  // stamp «¡PROBADA!»
  const lift = seg(t, K.sil2[0], K.stamp), hit = t >= K.stamp;
  if (lift > 0 && !hit) { const yy = -340 + 80 * ss(lift); shape(ctx, rrect(-90, yy, 180, 70, 10), { fill: C.kraftD, line: 4, seed: 773, grain: 0.3 }); shape(ctx, rrect(-26, yy - 80, 52, 84, 14), { fill: C.kraft, line: 4, seed: 774, grain: 0.3 }); }
  if (hit) {
    const k = back(seg(t, K.stamp, K.stamp + 0.18), 2.2);
    ctx.save(); ctx.translate(60, 110); ctx.rotate(-0.16); ctx.scale(1.25 - 0.25 * clamp(k), 1.25 - 0.25 * clamp(k));
    ink(ctx, rrect(-150, -42, 300, 84, 12), 6, { closed: true, color: C.tomatoD, seed: 775, breaks: 0.22 });
    label(ctx, 'probada', '¡PROBADA!', 0, 18, { font: '50px Slab', fill: C.tomatoD, align: 'center' });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ scenes
function drawWorld(ctx, t) {
  const c = camAt(t), p = posePresenter(t);
  ctx.save(); applyCam(ctx, c);
  ctx.fillStyle = tint(C.blue, 0.22); ctx.fillRect(c.cx - 2000, -1300, 4000, 3000);
  drawSet(ctx, t, c);
  // title sign on the E0 wall
  drawTitle(ctx, t);
  drawWallCard(ctx, t, 5180, 270);
  drawAbuela(ctx, p, 'body');
  drawCounter(ctx, c);
  drawTin(ctx, t, 930, CY + 6);
  drawTablet(ctx, t, 3150, 470);
  drawStove(ctx, t, 5130);
  drawBook(ctx, t, K.lands.filter(l => t >= l + 0.12).length, eio(seg(t, K.close - 0.4, K.close)));
  drawAbuela(ctx, p, 'front');
  if (t < 6.5) drawScraps(ctx, t, 930, CY + 6);
  // station medallions stamped on the wall (letreros)
  ctx.restore();
  return { c, p };
}
function drawTitle(ctx, t) {
  if (t < K.kicker) return;
  const cx = 1240;
  rays(ctx, cx, 300, 30, 900, PAL.white, { rot: twos(t) * 0.06, alpha: 0.4 * ss(seg(t, K.title, K.title + 0.5)) });
  const kk = seg(t, K.kicker, K.kicker + 0.9);
  ctx.save(); const kw = measure(ctx, 'Cómo crear', '700 76px Oleo'); ctx.beginPath(); ctx.rect(cx - kw / 2 - 10, 60, (kw + 30) * eo(kk), 140); ctx.clip();
  label(ctx, kk >= 1 ? 'kicker' : null, 'Cómo crear', cx, 158, { font: '700 76px Oleo', fill: C.tomato, plate: PAL.white, align: 'center', off: [4, 4] });
  ctx.restore();
  const k = pop(t, K.title, 0.32);
  if (k > 0) { ctx.save(); ctx.translate(cx, 270); ctx.scale(k, k);
    label(ctx, k > 0.99 ? 'title' : null, 'TU RECETARIO CON IA', 0, 0, { font: '92px Slab', fill: C.ink, plate: C.mustard, align: 'center', off: [7, 6] }); ctx.restore(); }
  if (t > K.meds[0]) label(ctx, 'en3', 'EN 3 PASOS', cx - 300, 400, { font: '600 30px Jost', fill: C.ink, track: 8 });
  K.meds.forEach((m, i) => medallion(ctx, t, m, cx + 20 + i * 120, 390, i + 1, 44, [C.mustard, tint(C.teal, 0.1), C.lilac][i]));
}
function overlays(ctx, t, c) {
  // step 1: chat call-out + tags
  const s = (x, y) => w2s(x, y, c);
  if (t >= K.call1 && t < K.s2 + 0.3) callout(ctx, t, K.call1, K.s2 + 0.3, 1470, 430, 330, k => chatInner(ctx, t), C.screen, s(3150, 470));
  if (t < K.s2) { tag(ctx, t, K.tags1[0], 't1', 'ingredientes', 980, 800, { px: 30 }); tag(ctx, t, K.tags1[1], 't2', 'personas', 1272, 800, { px: 30 }); tag(ctx, t, K.tags1[2], 't3', 'tiempo', 1514, 800, { px: 30 }); }
  // step 2: template card
  if (t >= K.s2 && t < K.truck2[0] + 0.7) callout(ctx, t, K.s2 + 0.2, K.truck2[0] + 0.7, 1440, 450, 340, k => cardInner(ctx, t), C.screen, s(3150, 470));
  // step 3: the correction on the wall card
  if (t >= K.call3 && t < K.truck3[0] + 0.2) callout(ctx, t, K.call3, K.truck3[0] + 0.2, 1500, 450, 300, k => fixInner(ctx, t), C.screen, s(5180, 270));
  if (t < K.truck3[0]) tag(ctx, t, K.tag3, 't4', 'Revisa cantidades y alergias', 1500, 790, { px: 32, align: 'center' });
  // headers
  stepHeader(ctx, t, K.s1, K.s2, 1, 'Cuéntale qué tienes');
  stepHeader(ctx, t, K.s2, K.truck2[0], 2, 'Pide siempre el mismo formato');
  stepHeader(ctx, t, K.s3, K.truck3[0], 3, 'Cocina, prueba y corrige');
}
// flying scraps that become cards and file into the book (screen space over the world)
function payoffCards(ctx, t, c) {
  const book = w2s(BOOK.x + 170, BOOK.y - 90, c);
  K.lands.forEach((land, i) => {
    const t0 = land - 1.0; if (t < t0 || t > land + 0.12) return;
    const u = seg(t, t0, land), start = [-120 + i * 30, 160 + (i % 3) * 120], mid = [W * 0.35 + i * 40, 120 + (i % 2) * 80];
    const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u;
    const x = a * start[0] + b * mid[0] + d * book[0], y = a * start[1] + b * mid[1] + d * book[1];
    const turn = seg(u, 0.35, 0.65), flip = Math.cos(turn * Math.PI);
    drawScrap(ctx, x, y, (1 - u) * (hash(i, 9) - 0.5) * 2, lerp(1.5, 0.9, u), 210 + i, turn > 0.5 ? 1 : 0, Math.abs(flip) < 0.08 ? 0.08 : Math.abs(flip));
    if (turn > 0.45 && turn < 0.75) sparkle(ctx, x + 40, y - 40, 26 * Math.sin((turn - 0.45) / 0.3 * Math.PI), { fill: PAL.white });
  });
}
function endScene(ctx, t) {
  ctx.fillStyle = tint(C.oat, 0.1); ctx.fillRect(0, 0, W, H);
  const z = lerp(1, 1.03, ss(seg(t, K.final, DUR)));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  const TY = 600, bx = 430, by = 768;
  ctx.save(); ctx.beginPath(); ctx.rect(-50, -50, W + 100, TY + 50); ctx.clip();
  rays(ctx, bx, TY - 60, 30, 760, PAL.white, { rot: twos(t) * 0.04, alpha: 0.4 }); ctx.restore();
  // the kitchen table the book lies on (the rays stay on the wall behind it)
  plane(ctx, rect(-50, TY, W + 100, H - TY + 60), C.front);
  plane(ctx, rect(-50, TY, W + 100, 34), C.top, { grain: 0.15 });
  ink(ctx, [[-20, TY], [W + 20, TY]], 5, { seed: 800, breaks: 0.12 }); ink(ctx, [[-20, TY + 34], [W + 20, TY + 34]], 4, { seed: 801, breaks: 0.2 });
  // the closed book, lying flat on the table and a little turned: cover with the atomic pattern made of the cards' section colours
  ctx.save(); ctx.translate(bx + 10, by + 16); ctx.transform(1.2, 0, -0.3, 0.74, 0, 0);
  shape(ctx, rrect(-260, -200, 520, 400, 18), { fill: 'rgba(60,40,20,0.22)', line: 0, grain: 0, off: [0, 0] });
  ctx.restore();
  ctx.save(); ctx.translate(bx, by); ctx.transform(1.2, 0, -0.3, 0.74, 0, 0);
  shape(ctx, rrect(-260, -170, 520, 400, 18), { fill: PAL.white, line: 4, seed: 802, grain: 0.1 });
  shape(ctx, rrect(-260, -200, 520, 400, 18), { fill: C.tomato, line: 4.5, seed: 803, grain: 0.35, shade: [{ pts: rect(-260, -200, 46, 400), color: C.tomatoD, alpha: 0.8 }] });
  [[-130, -110, C.mustard], [150, -120, C.teal], [-150, 120, C.lilac], [160, 110, C.blue]].forEach(([x, y, col], i) => star(ctx, x, y, 30, { n: 4, inner: 0.24, fill: col, line: 0, seed: 804 + i }));
  shape(ctx, rrect(-200, -70, 400, 140, 12), { fill: C.paper, line: 3.6, seed: 808, grain: 0.15 });
  label(ctx, 'booksmall', 'Recetario', 0, -14, { font: '700 48px Oleo', fill: C.tomatoD, align: 'center' });
  label(ctx, 'booktitle', 'DE LA CASA', 0, 46, { font: '44px Slab', fill: C.ink, plate: C.mustard, align: 'center', off: [4, 4] });
  sparkle(ctx, 210, -170, 40 * (0.7 + 0.3 * Math.sin(twos(t) * 3)), { fill: PAL.white, rot: 0.1 });
  ctx.restore();
  // the hands at rest on the book's near edge (forearms come in from below, as if they were ours)
  ink(ctx, [[180, 1120], [252, 926]], 40, { taper: false, seed: 810 }); ink(ctx, [[180, 1120], [252, 926]], 28, { taper: false, seed: 811, color: AB.blouse });
  ink(ctx, [[630, 1120], [530, 926]], 40, { taper: false, seed: 812 }); ink(ctx, [[630, 1120], [530, 926]], 28, { taper: false, seed: 813, color: AB.blouse });
  drawHand(ctx, 256, 914, -1.2, 'flat', 1, 1.6); drawHand(ctx, 526, 914, -1.95, 'flat', -1, 1.6);
  // the checklist ticks itself
  const items = ['Cuéntale qué tienes', 'Pide siempre el mismo formato', 'Cocina, prueba y corrige'];
  label(ctx, 'endhead', 'Tu recetario, paso a paso', 1000, 200, { font: '700 54px Oleo', fill: C.tomato, plate: PAL.white, off: [3, 3] });
  items.forEach((s, i) => {
    const y = 310 + i * 110, tk = K.ticks[i];
    shape(ctx, rrect(1000, y - 34, 64, 64, 10), { fill: PAL.white, line: 4, seed: 820 + i, grain: 0.1 });
    label(ctx, 'item' + i, s, 1094, y + 14, { font: '500 44px Jost', fill: C.ink });
    const u = seg(t, tk, tk + 0.25);
    if (u > 0) ink(ctx, [[1012, y - 4], [1030, y + 16], [1074, y - 46]], 9, { color: C.olive, upto: eo(u), seed: 824 + i, taper: false });
  });
  ctx.restore();
}

// ------------------------------------------------------------------ render
export function renderFilm(ctx, t, Q) {
  TX = []; setClock(t);
  ctx.save();
  if (t < K.end) {
    const { c } = drawWorld(ctx, t);
    overlays(ctx, t, c);
    if (t >= K.truck3[0]) payoffCards(ctx, t, c);
  } else {
    const k = eio(seg(t, K.end, K.end + 0.32));
    if (k < 1) { const { c } = drawWorld(ctx, K.end - 1e-3); TX = []; }
    ctx.save(); ctx.beginPath(); ctx.rect(W * (1 - k), 0, W, H); ctx.clip(); endScene(ctx, t); ctx.restore();
    if (k < 1) ink(ctx, [[W * (1 - k), -10], [W * (1 - k), H + 10]], 6, { seed: 962 });
  }
  ctx.restore();
  paperFinish(ctx, W, H, 1);
  if (!(Q && Q.has && Q.has('nosubs'))) subtitle(ctx, t);
}

// ------------------------------------------------------------------ sound events (the same times drive the pictures)
function buildEvents() {
  EVS = [];
  Object.entries(VO).forEach(([id, t]) => ev(t, 'vo', { id }));
  K.pops.forEach((p, i) => { ev(p, 'scrap_pop', { n: i }); ev(p - 0.04, 'lid', { n: i }); });
  ev(K.wind, 'swish_small', {}); ev(K.swat, 'swat', {}); ev(K.blow, 'flutter', { dur: 1.2 });
  ev(K.kicker, 'pen_write', { dur: 0.9 }); ev(K.title, 'pop', {}); K.meds.forEach(m => ev(m, 'stamp', { gain: 0.7 }));
  [K.truck1, K.truck2, K.truck3].forEach(([a, b]) => { ev(a, 'whoosh', { dur: b - a }); ev(a + 0.25, 'step', {}); ev(a + 0.75, 'step', {}); });
  ev(K.s1, 'stamp', {}); ev(K.s1 + 0.05, 'slide', {});
  ev(K.call1, 'pop', { gain: 0.6 }); K.taps.forEach(p => ev(p, 'tap', {})); ev(K.bubble, 'bubble', {});
  K.tags1.forEach(p => ev(p, 'pop', { gain: 0.5 }));
  ev(K.sil1[0], 'silence', { dur: K.sil1[1] - K.sil1[0] }); ev(K.send, 'send', {}); ev(K.reply, 'chime', {});
  ev(K.s2, 'paper_swish', {}); ev(K.s2, 'stamp', {}); ev(K.s2 + 0.2, 'pop', { gain: 0.6 });
  K.rows.forEach((r, i) => ev(r, 'row', { n: i }));
  ev(K.s3, 'stamp', {}); ev(K.s3 + 0.05, 'slide', {}); ev(K.s3, 'sizzle', { dur: K.truck3[0] - K.s3 });
  ev(K.stir[0], 'stir', { dur: K.stir[1] - K.stir[0] }); ev(K.taste, 'sip', {}); ev(K.salty, 'boing', {});
  ev(K.call3, 'pop', { gain: 0.6 }); ev(K.cross[0], 'pencil', { dur: 0.5 }); ev(K.write[0], 'pencil', { dur: 1.0 });
  ev(42.0, 'sip', { gain: 0.7 }); ev(K.happy, 'ding', { gain: 0.5 });
  ev(K.sil2[0], 'silence', { dur: K.sil2[1] - K.sil2[0] }); ev(K.stamp, 'stamp_big', {}); ev(K.tag3, 'pop', { gain: 0.5 });
  K.lands.forEach((l, i) => { ev(l - 1.0, 'flutter', { dur: 0.6, gain: 0.5 }); ev(l - 0.5, 'flip', {}); ev(l, 'file', { n: i }); });
  ev(K.close, 'book', {});
  ev(K.end, 'paper_swish', {}); K.ticks.forEach((tk, i) => ev(tk, 'tick', { n: i }));
  ev(K.final, 'final', {});
  ['hook:0', 'title:4.5', 'truck1:10.5', 'step1:12', 'step2:24', 'truck2:33.5', 'step3:35', 'truck3:48.5', 'payoff:49.5', 'end:54'].forEach(s => { const [n, tt] = s.split(':'); ev(+tt, 'section', { name: n }); });
  EVS.sort((a, b) => a.t - b.t);
}
