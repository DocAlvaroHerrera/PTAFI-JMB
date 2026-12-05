// La abuela: our presenter, drawn with the style engine (toon.js).
// Always behind the counter, so only the waist up exists. Body is a held drawing; arms solve by 2-bone IK to a target,
// hands are four-finger gloves, eyes behind round glasses, mouth, a grey bun. Faces right (3/4 view).
// Local units: origin = waist centre at the counter top, y up is negative. Head top ≈ -372.
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, reg, path } from './toon.js';

export const AB = {
  skin: '#C98E64', skinD: '#A8704A', hair: '#C4BEB4', hairD: '#8F8880', blouse: '#F7F0E1', blouseD: '#E2D6BD', dots: '#7A5574',
  apron: '#8C9440', apronD: '#6A7030', apronL: '#B9BF78', cheek: '#E0866E', mouth: '#9C3B2C', earring: '#E3B341',
};
export const UA = 100, FA = 94;
export const SHOULDER = { F: [46, -178], B: [-40, -182] };

// 2-bone IK: shoulder → target, bend = +1 elbow down/out, -1 the other way. Returns joints.
export function ik(sh, tg, bend = 1, L1 = UA, L2 = FA) {
  let dx = tg[0] - sh[0], dy = tg[1] - sh[1], d = Math.hypot(dx, dy);
  const dm = Math.min(d, (L1 + L2) * 0.999), a = Math.atan2(dy, dx);
  const c1 = clamp((L1 * L1 + dm * dm - L2 * L2) / (2 * L1 * dm), -1, 1);
  const a1 = a + bend * Math.acos(c1);
  const el = [sh[0] + Math.cos(a1) * L1, sh[1] + Math.sin(a1) * L1];
  const a2 = Math.atan2(tg[1] - el[1], tg[0] - el[0]);
  return { sh, el, ha: [el[0] + Math.cos(a2) * L2, el[1] + Math.sin(a2) * L2], a2 };
}

// four-finger glove: 'open' | 'flat' | 'point' | 'grip' | 'pinch' (holds a thin tool). Along angle a from the wrist.
export function drawHand(ctx, x, y, a, kind = 'open', side = 1, k = 1, skin = AB.skin) {
  const parts = [], seps = [];
  const E = (cx, cy, rx, ry, rot = 0) => parts.push(ellipse(cx, cy, rx, ry, 18, 0, TAU, rot));
  E(12, 0, 15, 13.5);
  if (kind === 'open') { [-0.6, 0, 0.6].forEach(r => E(12 + Math.cos(r) * 25, Math.sin(r) * 25, 12, 5, r)); E(4, -15 * side, 10, 5, -1.35 * side); }
  else if (kind === 'flat') { [-10, 0, 10].forEach((dy, i) => E(34 + (i === 1 ? 3 : 0), dy, 13, 4.8)); E(10, -15 * side, 9, 5, -0.9 * side); seps.push([[24, -5], [40, -5]], [[24, 5], [40, 5]]); }
  else if (kind === 'point') { E(38, -5 * side, 19, 4.8); E(25, 5 * side, 7, 6); E(20, 11 * side, 6, 5.5); E(8, -14 * side, 8.5, 5, -1.0 * side); }
  else if (kind === 'pinch') { E(30, -6 * side, 13, 4.6, 0.2 * side); E(24, 4 * side, 7, 6); E(19, 10 * side, 6, 5.5); E(16, -12 * side, 10, 4.6, -0.5 * side); }
  else { E(26, -8, 6.5, 6.5); E(28, 1, 6.5, 6.5); E(25, 10, 6, 6); E(12, -14 * side, 9, 5.5, -0.4 * side); seps.push([[22, -3.5], [30, -3.5]], [[22, 5.5], [29, 5.5]]); }
  const P = parts.map(p => xform(p, x, y, a, k));
  ctx.save(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6 * k; ctx.lineJoin = 'round';
  for (const p of P) { path(ctx, p); ctx.stroke(); }
  const o = reg(77, 0.6); ctx.fillStyle = skin;
  for (const p of P) { path(ctx, move(p, o[0] * 0.5, o[1] * 0.5)); ctx.fill(); }
  ctx.lineWidth = 2.4 * k; ctx.lineCap = 'round';
  for (const s2 of seps) { const q = xform(s2, x, y, a, k); ctx.beginPath(); ctx.moveTo(...q[0]); ctx.lineTo(...q[1]); ctx.stroke(); }
  ctx.restore();
}

// a sleeve from shoulder to wrist: thick ink ribbon with the blouse ribbon on top
export function sleeve(ctx, J, seed, col = AB.blouse, w = 1) {
  const P = spline([J.sh, J.el, J.ha], false, 8);
  ink(ctx, P, 30 * w, { seed, taper: false, wob: 0.08 });
  const o = reg(seed, 1);
  ink(ctx, move(P, o[0] * 0.6, o[1] * 0.6), 20 * w, { seed: seed + 1, taper: false, wob: 0.05, color: col });
  const a = J.a2, cx = J.ha[0] - Math.cos(a) * 6, cy = J.ha[1] - Math.sin(a) * 6;
  ink(ctx, [[cx + Math.cos(a + 1.57) * 13, cy + Math.sin(a + 1.57) * 13], [cx - Math.cos(a + 1.57) * 13, cy - Math.sin(a + 1.57) * 13]], 3.4, { seed: seed + 2, taper: false, color: AB.apronD });
}

// props held in the hand (drawn in local units at the wrist, along the hand angle)
export function drawTool(ctx, kind, x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  if (kind === 'spoon') {
    ink(ctx, [[18, 0], [96, 0]], 7, { seed: 301, taper: false, color: '#8E6A45' });
    shape(ctx, ellipse(108, 0, 18, 12, 18), { fill: PAL.chrome, line: 3.2, seed: 302, grain: 0.1 });
  } else if (kind === 'ladle') {
    ink(ctx, [[18, 0], [110, 20]], 7, { seed: 303, taper: false, color: '#8E6A45' });
  } else if (kind === 'pencil') {
    shape(ctx, [[10, -5], [70, -5], [86, 0], [70, 5], [10, 5]], { fill: '#E3B341', line: 2.6, seed: 304, grain: 0.1 });
    shape(ctx, [[70, -5], [86, 0], [70, 5]], { fill: '#E8C9A0', line: 2, seed: 305, grain: 0 });
  }
  ctx.restore();
}

function eyeAt(ctx, x, y, face, blink, i, sx, look) {
  const shut = blink > 0.5 || face === 'salty';
  if (face === 'happy' || (face === 'wink' && i === 0)) ink(ctx, [[x - 7 * sx, y + 3], [x, y - 4], [x + 7 * sx, y + 3]], 3.6, { seed: 80 + i, taper: false });
  else if (shut) ink(ctx, face === 'salty' ? [[x - 7 * sx, y - 3], [x + 6 * sx, y + 1], [x - 7 * sx, y + 4]] : [[x - 7 * sx, y], [x + 7 * sx, y]], 3.4, { seed: 82 + i, taper: false });
  else {
    const r = face === 'wow' ? 7 : 5.6;
    shape(ctx, ellipse(x + look[0], y + look[1], r * 0.8 * sx, r * 1.25, 14), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] });
    shape(ctx, ellipse(x + look[0] + 1.4, y + look[1] - 3, 1.8, 2.2, 8), { fill: PAL.white, line: 0, grain: 0, off: [0, 0] });
  }
  // brows
  const by = face === 'wow' ? y - 27 : face === 'focus' || face === 'salty' ? y - 18 : y - 22;
  const tilt = face === 'focus' ? (i ? -3 : 3) : face === 'salty' ? (i ? 4 : -4) : 0;
  ink(ctx, [[x - 9 * sx, by + tilt], [x + 9 * sx, by - tilt - 1]], 3.4, { seed: 90 + i, color: AB.hairD });
}

// pose: { x, y, s, face, blink, look:[dx,dy], armF:{t:[x,y], bend, hand, ha?, tool}, armB:{...}, bob }
export function drawAbuela(ctx, pose, layer = 'all') {
  const s = pose.s ?? 1.2, face = pose.face || 'neutral', look = pose.look || [0, 0];
  ctx.save(); ctx.translate(pose.x, pose.y + (pose.bob || 0)); ctx.scale(s, s);
  const J = w => {
    const a = pose['arm' + w] || {};
    const rest = w === 'F' ? [70, -10] : [-58, -8];
    return { ...ik(SHOULDER[w], a.t || rest, a.bend ?? (w === 'F' ? 1 : -1)), hand: a.hand || 'open', ha_: a.ha, tool: a.tool };
  };
  const arm = (w, seed) => {
    const j = J(w); sleeve(ctx, j, seed);
    const ang = j.ha_ ?? j.a2;
    drawHand(ctx, j.ha[0], j.ha[1], ang, j.hand, w === 'F' ? -1 : 1);
    if (j.tool) drawTool(ctx, j.tool, j.ha[0], j.ha[1], ang);
  };
  if (layer === 'all' || layer === 'body') {
    arm('B', 70);
    // torso: blouse with dots, olive apron bib
    const torso = spline([[-60, -186], [-34, -196], [36, -196], [62, -186], [70, -110], [66, 30], [-64, 30], [-70, -110]], true, 6);
    shape(ctx, torso, { fill: AB.blouse, line: 4.2, seed: 50, grain: 0.3, breaks: 0.18, shade: [{ pts: [[34, -200], [80, -200], [80, 40], [40, 40]], color: AB.blouseD, alpha: 0.8 }] });
    ctx.save(); path(ctx, torso); ctx.clip();
    for (let i = 0; i < 14; i++) { const dx = -50 + (i % 4) * 34 + (Math.floor(i / 4) % 2) * 17, dy = -170 + Math.floor(i / 4) * 44; shape(ctx, ellipse(dx, dy, 5, 5, 10), { fill: AB.dots, line: 0, grain: 0, seed: 55 + i, alpha: 0.85 }); }
    ctx.restore();
    const bib = [[-36, -150], [36, -150], [44, 30], [-44, 30]];
    shape(ctx, bib, { fill: AB.apron, line: 4, seed: 56, grain: 0.35, breaks: 0.2, shade: [{ pts: [[20, -160], [60, -160], [60, 40], [26, 40]], color: AB.apronD, alpha: 0.55 }] });
    shape(ctx, rrect(-18, -92, 36, 30, 5), { fill: AB.apronL, line: 3, seed: 57, grain: 0.2, breaks: 0.3 });
    ink(ctx, [[-36, -150], [-22, -200]], 6, { seed: 58, color: AB.apronD, taper: false });
    ink(ctx, [[36, -150], [24, -200]], 6, { seed: 59, color: AB.apronD, taper: false });
    // neck + collar
    shape(ctx, rect(-15, -222, 30, 30), { fill: AB.skin, line: 3.4, seed: 60, grain: 0.1, breaks: 0.4 });
    shape(ctx, [[-24, -200], [0, -188], [-4, -176], [-28, -192]], { fill: PAL.white, line: 3, seed: 61, grain: 0 });
    shape(ctx, [[24, -200], [0, -188], [4, -176], [28, -192]], { fill: PAL.white, line: 3, seed: 62, grain: 0 });
    // head: one outline from the forehead round the skull to the nose tip (nose part of the face)
    shape(ctx, ellipse(-22, -356, 30, 26, 24), { fill: AB.hair, line: 3.6, seed: 63, grain: 0.35, breaks: 0.3 });              // bun
    ink(ctx, ellipse(-22, -356, 16, 12, 16, 0.4, 3.6), 2.6, { seed: 64, color: AB.hairD });
    const head = spline([[44, -322], [20, -340], [-24, -338], [-58, -312], [-66, -272], [-56, -236], [-26, -212], [4, -206], [34, -214], [48, -232], [52, -252], [80, -266], [56, -290]], true, 6);
    shape(ctx, head, { fill: AB.skin, line: 4, seed: 65, grain: 0.15, breaks: 0.1, shade: [{ pts: ellipse(-62, -270, 26, 60, 18), color: AB.skinD, alpha: 0.45 }] });
    shape(ctx, spline([[50, -312], [26, -338], [-24, -340], [-60, -312], [-68, -270], [-52, -268], [-40, -300], [-8, -316], [22, -318]], true, 6), { fill: AB.hair, line: 3.2, seed: 66, grain: 0.35, breaks: 0.25 });
    ink(ctx, spline([[-44, -306], [-12, -324], [24, -326]], false, 6), 2.4, { seed: 67, color: AB.hairD });
    shape(ctx, ellipse(-34, -248, 5, 5, 10), { fill: AB.earring, line: 2, seed: 68, grain: 0 });
    const blink = pose.blink ?? 0;
    eyeAt(ctx, 34, -284, face, blink, 1, 1, look);
    eyeAt(ctx, 4, -286, face, blink, 0, 0.8, look);
    // round glasses
    ink(ctx, ellipse(34, -284, 16, 15, 28), 3, { closed: true, seed: 70, breaks: 0.08 });
    ink(ctx, ellipse(4, -286, 12, 14, 28), 3, { closed: true, seed: 71, breaks: 0.08 });
    ink(ctx, [[16, -288], [18, -288]], 3, { seed: 72, taper: false });
    ink(ctx, [[-8, -288], [-46, -282]], 2.6, { seed: 73 });
    shape(ctx, ellipse(14, -254, 10, 7, 14), { fill: AB.cheek, line: 0, grain: 0, seed: 74, alpha: 0.7 });
    // mouth
    const mx = 44, my = -232;
    if (face === 'happy') shape(ctx, spline([[mx - 16, my - 5], [mx + 8, my - 7], [mx + 2, my + 9], [mx - 10, my + 7]], true, 6), { fill: AB.mouth, line: 3, seed: 75, grain: 0, breaks: 0 });
    else if (face === 'wow') shape(ctx, ellipse(mx - 2, my + 2, 6, 9, 16), { fill: AB.mouth, line: 3, seed: 76, grain: 0, breaks: 0 });
    else if (face === 'salty') ink(ctx, [[mx - 14, my + 2], [mx - 9, my - 3], [mx - 4, my + 3], [mx + 1, my - 3], [mx + 6, my + 2]], 3, { seed: 77, taper: false });
    else if (face === 'focus') ink(ctx, [[mx - 12, my], [mx + 4, my - 2]], 3.2, { seed: 78 });
    else if (face === 'taste') shape(ctx, ellipse(mx - 2, my, 5, 5, 12), { fill: AB.mouth, line: 2.6, seed: 79, grain: 0, breaks: 0 });
    else ink(ctx, spline([[mx - 13, my - 2], [mx - 2, my + 4], [mx + 7, my - 3]], false, 5), 3.2, { seed: 79 });
  }
  if (layer === 'all' || layer === 'front') arm('F', 60);
  ctx.restore();
}
// local → world for a pose
export const abToWorld = (pose, p) => [pose.x + p[0] * (pose.s ?? 1.2), pose.y + (pose.bob || 0) + p[1] * (pose.s ?? 1.2)];
export const worldToAb = (pose, p) => [(p[0] - pose.x) / (pose.s ?? 1.2), (p[1] - pose.y - (pose.bob || 0)) / (pose.s ?? 1.2)];
