'use strict';
/* City-wide upgrade: roundabout islands, planted medians, street trees and varied houses. Loaded after detail.js. */
PROTO.jacaranda = merge([[Cy(.13, .2, 2.8), 0x6b5a48, 0, 1.4], [Ico(1.7, .75), 0x8468b8, 0, 3.8], [Ico(1.2, .8), 0x9a80cc, 1.1, 3.4, .5], [Ico(1.1, .8), 0x6f8f4a, -.9, 3.3, -.6]]);
PROTO.poinciana = merge([[Cy(.15, .24, 2.6), 0x74604a, 0, 1.3], [Ico(2.3, .4), 0x4d7f34, 0, 3.3], [Ico(1.6, .4), 0xc8402a, .5, 3.8, .3], [Ico(1.1, .4), 0xd85a30, -1.2, 3.6, -.6]]);
PROTO.olive = merge([[Cy(.2, .32, 1.6), 0x7a6a55, 0, .8], [Ico(1.3, .85), 0x7d8f6a, 0, 2.4], [Ico(.9), 0x8f9f7c, .8, 2.1, .4], [Ico(.8), 0x6f8060, -.7, 2.2, -.4]]);
PROTO.sycamore = merge([[Cy(.4, .6, 2.4), 0x9a8468, 0, 1.2], [Ico(3.2, .65), 0x3f7030, 0, 4.4], [Ico(2.2, .7), 0x4d8038, 2, 3.8, .8], [Ico(2.1, .7), 0x386428, -1.8, 3.9, -1]]);
PROTO.bougain = merge([[Ico(.7, .9), 0x4a7a34, 0, .5], [Ico(.6, .8), 0xc2287a, .25, .85, .15], [Ico(.4, .8), 0xd84a94, -.4, .7, -.2]]);
PROTO.hedge = merge([[B(2, .9, .6), 0x46702f, 0, .45], [B(1.9, .12, .5), 0x588a3c, 0, .95]]);
const CYCLE = lin(0xb5604a), KERB = [lin(0xc42a22), lin(0xf2f0ea)];
/* palms were seen along Moshe Dayan, a dense tree row along Rabin (Mapillary); other streets get a fixed kind by name */
const AVENUE = /משה דיין|יצחק רבין/;
function streetTree(name, seaside) {
  if (/משה דיין/.test(name)) return 'palm';
  if (/יצחק רבין/.test(name)) return 'ficus';
  if (seaside) return 'palm';
  let h = 7;
  for (const ch of name || '') h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return ['ficus', 'jacaranda', 'ficus', 'olive', 'poinciana', 'pine', 'ficus', 'palm'][h % 8];
}
function laneArrow([x, z], tx, tz, y) {
  drape('paint', strip([x - tx * 1.6, z - tz * 1.6], [x + tx * .6, z + tz * .6], .16, 0), y, 2);
  drape('paint', [[x + tx * 1.9, z + tz * 1.9], [x + tx * .6 - tz * .42, z + tz * .6 + tx * .42], [x + tx * .6 + tz * .42, z + tz * .6 - tx * .42]], y, 2);
}

/* ---------- data into tiles ---------- */
for (const m of M.medians || []) { const c = content(tileKey((m[0] + m[2]) / 2, (m[1] + m[3]) / 2)); (c.medians || (c.medians = [])).push(m); }
for (const q of M.rounds || []) { const c = content(tileKey(q[0], q[1])); (c.rounds || (c.rounds = [])).push(q); }
for (const [k, c] of tileContent) c.key = k;

const circle = (x, z, r, n) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z + Math.sin(i / n * Math.PI * 2) * r]);

function median([ax, az, bx, bz, w, name], lod) {
  const a = [ax, az], b = [bx, bz], L = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / L, tz = (bz - az) / L;
  drape('concrete', strip(a, b, w, 0), .34, 2);
  if (w > 1.8) drape('grass', strip(a, b, w - .5, 0), .38, 7);
  const x = (ax + bx) / 2, z = (az + bz) / 2, k = rnd(ax, bz), y = surfaceY(x, z) + .3;
  if (w > 1.8 && k < .8) put(/משה דיין/.test(name) || /בגין/.test(name) ? 'palm' : streetTree(name, false), x, y, z, k * 20, .6 + k * .3);
  if (!lod && w > 1.8) for (const s of [-L * .3, L * .3]) put(rnd(s, ax) < .3 ? 'flowers' : 'bush', x + tx * s, y, z + tz * s, s, .7);
}

/* a real island: red and white kerb, lawn, flower ring and a centrepiece that depends on its size */
function roundIsland([x, z, r, name], lod) {
  if (((M.places || {}).squares || []).some(q => Math.hypot(q[0] - x, q[1] - z) < 4)) return; // modelled by hand in hotels.js
  const n = Math.max(12, Math.min(48, Math.round(r * 5 / 2) * 2)), y = surfaceY(x, z);
  drape('concrete', circle(x, z, r, n), .36, 3);
  if (r > 1.4) drape('grass', circle(x, z, r - .35, n), .42, 7);
  if (!lod) for (let i = 0; i < n; i++) {
    const t = (i + .5) / n * Math.PI * 2, px = x + Math.cos(t) * r, pz = z + Math.sin(t) * r, g = surfaceY(px, pz);
    block(bucket('white'), px, pz, -Math.sin(t), Math.cos(t), Math.PI * 2 * r / n + .04, .28, g, g + .5, KERB[i % 2]);
  }
  const sq = (M.places || {}).mifrasiyot;
  if (sq && Math.hypot(sq[0] - x, sq[1] - z) < 60) return; // the sails square has its own model, see beach.js
  if ((((M.places || {}).centers || {}).islands || []).some(q => Math.hypot(q[0] - x, q[1] - z) < 4)) return; // planted by hand in centers.js
  const style = Math.floor(rnd(x, z) * 4), ring = (type, rad, count, s) => {
    for (let i = 0; i < count; i++) { const t = i / count * Math.PI * 2 + .3, px = x + Math.cos(t) * rad, pz = z + Math.sin(t) * rad; put(type, px, surfaceY(px, pz) + .38, pz, t * 3, s); }
  };
  if (r < 2.5) { if (!lod) ring('flowers', r * .5, 4, 1.6); return; }
  if (!lod) { ring('flowers', r * .82, Math.min(30, Math.round(r * 4)), 1.7); ring(style % 2 ? 'bush' : 'bougain', r * .6, Math.min(16, Math.round(r * 1.6)), .7); }
  if (r < 6) { put(['palm', 'olive', 'poinciana', 'sycamore'][style], x, y + .38, z, 1, style === 3 ? .7 : 1); return; }
  ring(style === 1 ? 'olive' : 'palm', r * .7, Math.min(10, Math.round(r * .7)), .8);
  if (style === 0) { // fountain
    drape('concrete', circle(x, z, r * .34, 20), .7, 3); drape('water', circle(x, z, r * .31, 20), .78, 6);
    block(bucket('concrete'), x, z, 1, 0, .8, .8, y, y + 2.2); block(bucket('white'), x, z, .7071, .7071, 1.8, 1.8, y + 1.5, y + 1.7);
  } else if (style === 2) { // stone sails, a seaside sculpture
    [0, 1, 2].forEach(i => block(bucket('white'), x + (i - 1) * 1.1, z + (i - 1) * .5, .8, .6, .9, .25, y, y + 3 + i * 1.6, lin([0xf4f1e8, 0x3b86b8, 0xe0a030][i])));
  } else put('sycamore', x, y + .38, z, 2, style === 1 ? .9 : 1.1);
}

/* where a street meets a roundabout: zebra crossing, and give-way teeth on the way in */
function approach([px, pz, tx, tz, w, entering]) {
  const h = w / 2 - .4;
  const at = (back, off) => [px - tx * back - tz * off, pz - tz * back + tx * off], y = .27 + w * .004;
  const mapped = M.crossings;
  let near = false;
  const c = at(12.5, 0);
  for (let i = 0; i < mapped.length; i += 2) if (Math.abs(mapped[i] - c[0]) < 12 && Math.abs(mapped[i + 1] - c[1]) < 12) { near = true; break; }
  if (!near && onRoad(c[0], c[1], -w / 2 + .5)) for (let k = -h; k <= h; k += 1.1) drape('paint', strip(at(14, k), at(11, k), .55, 0), y + .02, 3);
  if (entering) for (let k = -h; k <= h; k += .9) drape('paint', [at(8.2, k - .3), at(8.2, k + .3), at(7.4, k)], y + .02, 3);
}

/* ---------- houses: five roof and volume types ---------- */
const HOUSE_TINTS = [0xffffff, 0xfdf3e0, 0xf6e2c4, 0xf2d5bd, 0xe9e4da, 0xfff9ee, 0xe3d3ba, 0xdfe5e6, 0xf7dfd0].map(lin);
const TILE_TINTS = [0xffffff, 0xd8a890, 0xc98a70, 0xf2c8a8, 0x9a8a84].map(lin);
function houseStyle(n, h, corners) {
  const k = Math.floor(hash(n) * 10);
  if (h < 5) return k < 5 ? 'hip' : 'flat';
  return k < 3 ? 'hip' : k < 5 ? (corners === 4 ? 'gable' : 'hip') : k < 7 ? 'flat' : k < 9 ? 'step' : 'terrace';
}
/* a smaller storey standing on a building: its outline shrunk towards the middle */
function shell(pts, cx, cz, k, y0, y1, mat, tint, roof) {
  const p = pts.map(q => [cx + (q[0] - cx) * k, cz + (q[1] - cz) * k]), b = bucket(mat);
  p.forEach((a, i) => {
    const c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nor = [-(c[1] - a[1]) / L, 0, (c[0] - a[0]) / L];
    const u = Math.max(1, Math.round(L / 3.2)) / 4, v = (y1 - y0) / TILE_H;
    const A = [a[0], y0, a[1]], C = [c[0], y0, c[1]], D = [c[0], y1, c[1]], G = [a[0], y1, a[1]];
    tri(b, A, C, D, [0, 0], [u, 0], [u, v], nor, tint); tri(b, A, D, G, [0, 0], [u, v], [0, v], nor, tint);
  });
  if (roof) lid(p, y1, roof);
  return p;
}
function lid(p, y, mat) {
  const v = p.map(q => new THREE.Vector2(q[0], q[1])), b = bucket(mat);
  for (const f of THREE.ShapeUtils.triangulateShape(v, [])) {
    const [a, c, d] = f.map(i => [p[i][0], y, p[i][1]]);
    tri(b, a, c, d, [a[0] / 6, a[2] / 6], [c[0] / 6, c[2] / 6], [d[0] / 6, d[2] / 6], [0, 1, 0]);
  }
}
const up = (a, c, d) => { // upward normal of a sloping triangle
  const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = (Math.hypot(...N) || 1) * (N[1] < 0 ? -1 : 1);
  return N.map(k => k / L);
};
function houseTop({ style, pts, edges, cx, cz, top, wallTop, area, n, mat, tint, lod }) {
  const red = TILE_TINTS[(n >> 1) % TILE_TINTS.length], main = edges.reduce((a, b) => b.L > a.L ? b : a);
  const parapet = y => { if (!lod) for (const e of edges) if (e.L > 1) block(bucket('white'), e.p[0] + e.tx * e.L / 2 - e.nx * .12, e.p[1] + e.tz * e.L / 2 - e.nz * .12, e.tx, e.tz, e.L, .24, y, y + .8, tint); };
  if (style === 'gable') {
    const out = 1 + Math.min(.05, .7 / main.L);
    const i = edges.indexOf(main), P = k => edges[(i + k) % 4].p, r = Math.min(2.6, edges[(i + 1) % 4].L * .28);
    const [a, b, c, d] = [P(0), P(1), P(2), P(3)].map(q => [cx + (q[0] - cx) * out, top, cz + (q[1] - cz) * out]);
    const r1 = [(b[0] + c[0]) / 2, top + r, (b[2] + c[2]) / 2], r0 = [(a[0] + d[0]) / 2, top + r, (a[2] + d[2]) / 2], k = bucket('tiles'), U = main.L / 3;
    for (const [p, q, s, t] of [[a, b, r1, r0], [c, d, r0, r1]]) { tri(k, p, q, s, [0, 0], [U, 0], [U, 1], up(p, q, s), red); tri(k, p, s, t, [0, 0], [U, 1], [0, 1], up(p, s, t), red); }
    tri(bucket('white'), b, c, r1, [0, 0], [1, 0], [.5, 1], [main.tx, 0, main.tz], tint); tri(bucket('white'), d, a, r0, [0, 0], [1, 0], [.5, 1], [-main.tx, 0, -main.tz], tint);
    return;
  }
  lid(pts, wallTop, 'roof'); parapet(wallTop);
  if (style === 'step' || style === 'terrace') {
    const k = style === 'step' ? .74 : .55, p = shell(pts, cx, cz, k, wallTop, top, mat, tint, style === 'step' && n % 2 ? null : 'roof');
    if (style === 'step' && n % 2) { // tiled cap on the upper storey
      const peak = [cx, top + Math.min(2.4, Math.sqrt(area) * .15), cz];
      p.forEach((q, i) => { const s = p[(i + 1) % p.length], a = [q[0], top, q[1]], c = [s[0], top, s[1]]; tri(bucket('tiles'), a, c, peak, [0, 0], [2, 0], [1, 1.5], up(a, c, peak), red); });
    }
  } else if (!lod) block(bucket('white'), cx, cz, main.tx, main.tz, 3, 2.6, wallTop, wallTop + 2.3, tint); // stair room
  if (lod) return;
  const wood = lin(0x7a5638), ox = main.p[0] + main.tx * main.L * .28 - main.nx * 1.6, oz = main.p[1] + main.tz * main.L * .28 - main.nz * 1.6;
  if (n % 3 && main.L > 7) { // roof pergola
    for (const i of [-1.4, 1.4]) block(bucket('white'), ox + main.tx * i, oz + main.tz * i, main.tx, main.tz, .14, .14, wallTop, wallTop + 2.3, wood);
    for (let i = -1.6; i <= 1.6; i += .5) block(bucket('white'), ox + main.tx * i, oz + main.tz * i, main.tx, main.tz, .1, 2.6, wallTop + 2.3, wallTop + 2.42, wood);
  }
}
/* a garden along the street side of a house */
function houseGarden(edges, hi, n) {
  for (const e of edges) {
    if (e.L < 5) continue;
    const P = (s, d) => [e.p[0] + e.tx * s + e.nx * d, e.p[1] + e.tz * s + e.nz * d];
    if (!onRoad(...P(e.L / 2, 2), .5)) drape('grass', [P(0, 0), P(e.L, 0), P(e.L, 3.8), P(0, 3.8)], .07, 7);
    for (let s = 1.2; s < e.L - 1; s += 2.1) {
      if (Math.abs(s - e.L / 2) < 1.6) continue;
      const x = e.p[0] + e.tx * s + e.nx * 3.2, z = e.p[1] + e.tz * s + e.nz * 3.2, k = rnd(x, z);
      if (k > .5 || onRoad(x, z, 1.2)) continue;
      put(k < .22 ? 'hedge' : k < .36 ? 'bougain' : k < .46 ? 'flowers' : 'olive', x, surfaceY(x, z), z, -Math.atan2(e.tz, e.tx), k >= .46 ? .55 : .8);
    }
  }
}
