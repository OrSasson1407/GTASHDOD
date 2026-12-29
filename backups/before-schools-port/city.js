'use strict';
/* The looks of the quarters. Each entry was read by eye from street level views of that quarter;
   nothing is copied from the pictures. tools/city.py gives every building its category (19 and up). */
const F_ = (o, base) => facade(Object.assign({ photo: IMG.plaster, px: 220, mode: 'screen', wallRough: .92, shutter: '#ecebe6' }, base, o));
MAT.blockTan = F_({ tint: 'rgba(222,200,164,.72)', mode: 'source-over', wall: '#d8c29c', ww: 50, wh: 46, top: 42, frame: '#e9e7e0', glass: ['#4f6474', '#1a232b'], sill: '#b9a27c' });
MAT.blockGrey = F_({ tint: 'rgba(206,202,192,.7)', mode: 'source-over', wall: '#cbc7bd', ww: 58, wh: 46, top: 42, frame: '#efeee9', glass: ['#566c7c', '#1b252e'], sill: '#a8a498' });
MAT.blockWhite = F_({ tint: 'rgba(248,247,243,.8)', mode: 'source-over', wall: '#f3f2ee', ww: 40, wh: 46, top: 42, frame: '#8d9296', glass: ['#4d6170', '#182129'], sill: '#d5d4cf' });
MAT.marina = facade({ photo: IMG.stone, px: 128, tint: 'rgba(122,126,130,.78)', mode: 'source-over', wall: '#7d8185', wallRough: .7, ww: 74, wh: 70, top: 30, frame: '#33383c', glass: ['#6b8ba0', '#17222b'], depth: 2 });
MAT.workshop = facade({ photo: IMG.stone, px: 128, tint: 'rgba(214,206,190,.62)', mode: 'source-over', wall: '#d2cabb', wallRough: .7, ww: 116, wh: 84, top: 20, frame: '#3b3530', glass: ['#7d97a5', '#28363f'], depth: 2 });
MAT.hall = facade({ photo: IMG.concrete, px: 256, tint: 'rgba(214,210,200,.45)', mode: 'source-over', wall: '#bdb8ac', wallRough: .9, ww: 88, wh: 24, top: 22, frame: '#6a6f73', glass: ['#7e929e', '#2a363e'], depth: 2 });
for (const m of ['blockTan', 'blockGrey', 'blockWhite', 'marina', 'workshop', 'hall']) CASTERS.add(m);
/* red-and-white kerbs: no stopping near junctions */
MAT.kerb = cutout(64, 16, g => { g.fillStyle = '#e9e6df'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#b8342c'; g.fillRect(0, 0, 32, 16); }, { alphaTest: 0, roughness: .8 });

const T_ = (...a) => a.map(lin), PAVING = T_(0xffffff, 0xe9cbbd, 0xf0dccf, 0xffffff, 0xdcb3a4);
const RAIL = { maroon: 0x8a4038, beige: 0xd9c7a6, white: 0xf4f3ef, green: 0x3f6b57, blue: 0x3f6f9c, aqua: 0x7fc4bb, dark: 0x4a4e52, pink: 0xd6a9a2 };
/* balc: twin stacks beside the stairs, wide band, bow front, stagger, frame between posts, none
   rail: solid parapets or 'open' bars; stair: painted strip or lattice; pil: open pillared ground floor */
const KIT = {
  19: { mats: ['blockTan', 'blockTan', 'blockGrey', 'blockTan'], tints: T_(0xffffff, 0xf7ead6, 0xefe0c8, 0xffffff), pil: 1, balc: 'wide', part: .55, rail: ['maroon', 'beige', 'white', 'beige'], awn: 1, ac: .34, wall: 'stone' },
  20: { mats: ['blockGrey', 'blockWhite'], tints: T_(0xffffff, 0xf3efe6), stair: 'paint', stairs: [0x2f5a48, 0x2f5a48, 0x8a5a44, 0x4d6472], balc: 'twin', rail: ['open'], awn: 1, ac: .2, wall: 'stone' },
  21: { mats: ['blockTan', 'blockWhite', 'blockTan'], tints: T_(0xffffff, 0xfff3e0), pil: 1, balc: 'stagger', rail: ['beige', 'white'], ac: .34, wall: 'stone' },
  22: { mats: ['blockWhite', 'towerWhite', 'blockWhite'], tints: T_(0xffffff, 0xfbfaf6), pil: 1, balc: 'bow', part: .4, rail: ['white', 'open'], ac: .24, crown: 0xf1f0ec, wall: 'hedge' },
  23: { mats: ['blockWhite', 'blockGrey'], tints: T_(0xffffff, 0xf2f0ea), gable: [0x9aa593, 0xb9b3a4, 0xa7b0a4], balc: 'twin', rail: ['white', 'open'], awn: 1, ac: .24, wall: 'sheet' },
  24: { mats: ['stoneHome'], tints: T_(0xffffff, 0xf4efe6, 0xe9e6df), stair: 'lattice', balc: 'frame', rail: ['open', 'dark'], ac: .1, wall: 'lattice' },
  25: { mats: ['towerWhite', 'blockWhite'], tints: T_(0xffffff, 0xf6f4ee), podium: 1, balc: 'wide', part: .4, rail: ['white', 'open'], ac: .2, crown: 0xe9e8e3 },
  26: { mats: ['marina'], tints: T_(0xffffff, 0xe6e8ea), balc: 'stagger', deep: 2, rail: ['white'], crown: 0x5c6165, wall: 'hedge' },
  27: { mats: ['blockWhite', 'blockGrey', 'towerWhite'], tints: T_(0xffffff, 0xf4f2ec), pil: 1, balc: 'wide', part: .7, rail: ['blue', 'white', 'open', 'blue'], ac: .14, wall: 'stone' },
  28: { mats: ['towerCream'], tints: T_(0xffffff, 0xf6efe0), balc: 'frame', rail: ['aqua', 'open', 'aqua'], ac: .08, crown: 0xe2d8c2, wall: 'lattice' },
  29: { house: 1, mats: ['blockWhite'], tints: T_(0xffffff, 0xfbfaf6, 0xf6f3ea), roofs: ['step', 'terrace', 'flat', 'step'], wall: 'sheet', trim: 0xc9682f },
  30: { house: 1, mats: ['stoneHome'], tints: T_(0xffffff, 0xf6f0e4), roofs: ['terrace', 'flat', 'step'], wall: 'gate', trim: 0x9a5230 },
  31: { house: 1, mats: ['house', 'plaster', 'blockWhite'], tints: T_(0xffffff, 0xfdf3e0, 0xf6e6cc, 0xf4f1ea), roofs: ['hip', 'gable', 'hip', 'gable', 'flat'], wall: 'mixed', trim: 0x5f3b2a },
  32: { house: 1, mats: ['blockWhite', 'blockWhite', 'stoneHome'], tints: T_(0xffffff, 0xffffff, 0xf3efe6), roofs: ['terrace', 'flat', 'step', 'flat', 'hip'], wall: 'villa', turret: 1, trim: 0x33383c },
  33: { works: 1, mats: ['workshop'], tints: T_(0xffffff, 0xf0ebe0, 0xe4e2dc), kind: 'workshop' },
  34: { works: 1, mats: ['hall', 'hall', 'metal'], tints: T_(0xffffff, 0xe9e4d8, 0xd9dde0), kind: 'hall' },
  35: { works: 1, mats: ['metal'], tints: T_(0xffffff, 0xd8e2ea, 0xe8d9b8, 0xcfd6d2), kind: 'shed' },
  36: { works: 1, mats: ['stone', 'plaster', 'shop'], tints: T_(0xffffff, 0xf4ecdc), kind: 'centre' },
  37: { mats: ['blockWhite', 'blockGrey'], tints: T_(0xffffff, 0xf7efe4), pil: 1, balc: 'bow', part: .5, rail: ['white', 'pink', 'white'], ac: .26, wall: 'stone' }
};
for (const [k, q] of Object.entries(KIT)) FACADES[k] = q.mats;
function quarterRoof(Q, n, h, corners, area) {
  const s = h < 5 ? 'flat' : Q.roofs[Math.floor(hash(n) * Q.roofs.length)];
  if (area > 380 && (s === 'hip' || s === 'gable')) return corners === 4 ? 'gable' : corners > 8 ? 'step' : s; // one big pyramid over a row of houses looks wrong
  return s === 'gable' && corners !== 4 ? 'hip' : s;
}
/* the looped blue-and-white railings that line the pavements by junctions all over the city */
for (const [k, hex] of [['railW', 0xf1f1ec], ['railB', 0x2c5fae]]) PROTO[k] = merge([[Cy(.045, .045, .95, 5), hex, -.85, .47], [Cy(.045, .045, .6, 5), hex, .85, .3], [Cy(.045, .045, 1.5, 5).rotateZ(Math.PI / 2), hex, -.1, .95], [Cy(.045, .045, 1.5, 5).rotateZ(Math.PI / 2), hex, .1, .6], [Cy(.045, .045, .37, 5), hex, .64, .77]]);
for (const k of ['railW', 'railB']) { SMALL.add(k); NO_SHADOW.add(k); }
function curbPaint(r, L, at) {
  if (r.round || r.w > 14) return;
  if (r.w >= 9) for (let s = 1.2, i = 0; s < L; s += 2.2, i++) {
    const m = at(s, 0), by = (junctions.get(key(m[0], m[1])) || []).some(j => { const d = Math.hypot(j[0] - m[0], j[1] - m[1]); return d > j[2] + 5 && d < j[2] + 20; });
    if (by) for (const side of [-1, 1]) { const q = at(s, side * (r.w / 2 + .75)); if (!onRoad(q[0], q[1], .5)) put(i % 2 ? 'railB' : 'railW', q[0], surfaceY(q[0], q[1]) + .1, q[1], -Math.atan2(r.b[1] - r.a[1], r.b[0] - r.a[0])); }
  }
  const b = bucket('kerb'), y = .2;
  for (let s = 0; s + 4 <= L; s += 4) {
    const m = at(s + 2, 0), near = (junctions.get(key(m[0], m[1])) || []).some(j => { const d = Math.hypot(j[0] - m[0], j[1] - m[1]); return d > j[2] && d < j[2] + 13; });
    if (!near) continue;
    for (const side of [-1, 1]) {
      const o = side * (r.w / 2 + .17), v = [at(s, o - .17), at(s + 4, o - .17), at(s + 4, o + .17), at(s, o + .17)].map(p => [p[0], surfaceY(p[0], p[1]) + y, p[1]]);
      tri(b, v[0], v[1], v[2], [0, 0], [2, 0], [2, 1], [0, 1, 0]); tri(b, v[0], v[2], v[3], [0, 0], [2, 1], [0, 1], [0, 1, 0]);
    }
  }
}
const GAP = lin(0x4b4843), STONE_ = lin(0xd8cdb8), GLASSY = lin(0x2f5f8c), WHITE_ = lin(0xf1f0ec);
/* the low wall between a garden and the street, only where a street really passes */
function frontWall(e, kind, n) {
  const P = (s, d) => [e.p[0] + e.tx * s + e.nx * d, e.p[1] + e.tz * s + e.nz * d], m = e.L / 2;
  if (e.L < 5 || e.L > 60) return;
  let d = 0; for (let k = 3; k <= 9; k += 1.5) { const q = P(m, k); if (onRoad(q[0], q[1], 2.4)) break; d = k; }
  if (!d || d > 8) return; // no street in front
  if (kind === 'mixed') kind = ['stone', 'picket', 'hedge', 'plain'][n % 4];
  if (kind === 'villa') kind = ['plain', 'gate', 'hedge'][n % 3];
  const look = { stone: [1, 0xcdbfa6], picket: [.45, 0xd0c3ab], plain: [1.7, 0xe9e2d3], sheet: [.6, 0xd3ccbd], gate: [1.5, 0xc4a27e], lattice: [.9, 0xd9c8a8], hedge: [.5, 0xcdbfa6] }[kind], c = lin(look[1]);
  const gate = Math.min(1.7, m * .4);
  for (const [a, b] of [[0, m - gate], [m + gate, e.L]]) {
    const w = b - a, o = P((a + b) / 2, d); if (w < 1.2 || onRoad(o[0], o[1], .6)) continue;
    const y = surfaceY(o[0], o[1]);
    block(bucket('concrete'), o[0], o[1], e.tx, e.tz, w, .28, y - .5, y + look[0], c);
    if (kind === 'picket') panel('rail', e, a, b, y + .45, y + 1.35, d, w / 1.6);
    if (kind === 'sheet') panel('white', e, a, b, y + .6, y + 1.9, d, 1, WHITE_);
    if (kind === 'lattice') for (let s = a + .4; s < b; s += 2.6) { const q = P(s, d); block(bucket('concrete'), q[0], q[1], e.tx, e.tz, .4, .36, y, y + 1.6, c); }
    if (kind === 'lattice') panel('rail', e, a, b, y + .9, y + 1.5, d, w / .8, lin(0xb58a62));
    if (kind === 'hedge' || kind === 'stone') for (let s = a + 1; s < b - .5; s += 2.2) { const q = P(s, d - .8); put('hedge', q[0], y, q[1], -Math.atan2(e.tz, e.tx), .85); }
  }
}
function balconies(Q, e, hi, top, n) {
  const slab = (s, w, out, y, col) => block(bucket('concrete'), e.p[0] + e.tx * s + e.nx * out / 2, e.p[1] + e.tz * s + e.nz * out / 2, e.tx, e.tz, w, out, y - .16, y, col);
  const kind = Q.rail[(n >> 3) % Q.rail.length], open = kind === 'open', col = open ? lin(0xffffff) : lin(RAIL[kind]), mat = open ? 'rail' : 'white';
  const one = (s, w, out, y, awn) => { // centre, width, depth
    const a = s - w / 2, b = s + w / 2, hgt = y + (open ? 1.05 : .95);
    slab(s, w, out, y); panel(mat, e, a, b, y, hgt, out, w / 1.6, col);
    for (const [k, sg] of [[a, -1], [b, 1]]) panel(mat, { p: [e.p[0] + e.tx * k, e.p[1] + e.tz * k], tx: e.nx, tz: e.nz, nx: e.tx * sg, nz: e.tz * sg }, 0, out, y, hgt, 0, .7, col);
    panel('white', e, a + .3, b - .3, y, y + 2.35, .07, 1, GAP); // the shaded wall and glass door behind
    if (awn) panel('white', e, a, b, y + 2.15, y + 2.75, out, 1, lin([0xe8e2d2, 0xd9d4c8, 0xcdb98f][awn % 3]));
  };
  const lim = Math.min(top - 2, hi + 96), wide = Math.max(3, e.L * (Q.part || .5));
  for (let y = hi + 3.1, f = 0; y < lim; y += 3.1, f++) {
    const awn = Q.awn && rnd(e.p[0] + f, n) < .4 ? n + f + 1 : 0;
    if (Q.balc === 'twin') { const w = Math.min(4.6, e.L * .3); for (const s of [e.L / 2 - w / 2 - 1.9, e.L / 2 + w / 2 + 1.9]) one(s, w, 1.3, y, awn); }
    else if (Q.balc === 'wide') one(e.L / 2, Math.min(wide, 16), 1.25, y, awn);
    else if (Q.balc === 'frame') { const w = Math.min(4.4, e.L * .27); for (const s of e.L > 13 ? [e.L * .22, e.L * .78] : [e.L * .25]) one(s, w, 1.5, y, 0); }
    else if (Q.balc === 'stagger') { const w = Math.min(Q.deep ? 7 : 4.2, e.L * .36), o = (f % 2 ? 1 : -1) * w * (Q.deep ? .18 : .5); for (const s of e.L > 24 ? [e.L * .27, e.L * .73] : [e.L / 2]) one(s + o, w, Q.deep || 1.4, y, 0); }
    else if (Q.balc === 'bow') { // five short pieces along an arc
      const w = Math.min(wide, 11), P = i => { const t = i / 4 * 2 - 1; return [e.L / 2 + t * w / 2, .25 + 1.6 * (1 - t * t)]; };
      const at = (q, yy) => [e.p[0] + e.tx * q[0] + e.nx * q[1], yy, e.p[1] + e.tz * q[0] + e.nz * q[1]];
      panel('white', e, e.L / 2 - w / 2 + .3, e.L / 2 + w / 2 - .3, y, y + 2.35, .07, 1, GAP);
      for (let i = 0; i < 4; i++) {
        const a = P(i), b = P(i + 1), k = bucket(mat), c = bucket('concrete'), N = [e.nx, 0, e.nz], h1 = y + 1, A = [a[0], 0], B2 = [b[0], 0];
        tri(k, at(a, y), at(b, y), at(b, h1), [0, 0], [1.4, 0], [1.4, 1], N, col); tri(k, at(a, y), at(b, h1), at(a, h1), [0, 0], [1.4, 1], [0, 1], N, col);
        for (const [yy, up_] of [[y, 1], [y - .16, -1]]) { tri(c, at(A, yy), at(B2, yy), at(b, yy), [0, 0], [1, 0], [1, 1], [0, up_, 0]); tri(c, at(A, yy), at(b, yy), at(a, yy), [0, 0], [1, 1], [0, 1], [0, up_, 0]); }
      }
    }
  }
  if (Q.balc === 'frame') { // white posts tie the balconies into a tall frame
    const w = Math.min(4.4, e.L * .27);
    for (const s of e.L > 13 ? [e.L * .22, e.L * .78] : [e.L * .25]) for (const k of [-w / 2, w / 2]) block(bucket('concrete'), e.p[0] + e.tx * (s + k) + e.nx * 1.5, e.p[1] + e.tz * (s + k) + e.nz * 1.5, e.tx, e.tz, .4, .4, hi - .3, top - .6, STONE_);
  }
}
/* lawns, paving and trees around a block of flats, instead of bare sand */
function yard(long, hi, n) {
  for (const [i, e] of long.slice(0, 5).entries()) {
    const P = (s, d) => [e.p[0] + e.tx * s + e.nx * d, e.p[1] + e.tz * s + e.nz * d], m = e.L / 2;
    let d = 0; for (let k = 3; k <= 9; k += 2) { if ([.15, .5, .85].some(t => onRoad(...P(e.L * t, k), .6))) break; d = k; }
    if (d < 3) continue;
    const green = (n + i) % 3 > 0;
    drape(green ? 'grass' : 'sidewalk', [P(0, 0), P(e.L, 0), P(e.L, d), P(0, d)], green ? .07 : .09, green ? 7 : 4, green ? undefined : PAVING[n % PAVING.length]);
    if (green) drape('sidewalk', [P(m - 1.2, 0), P(m + 1.2, 0), P(m + 1.2, d), P(m - 1.2, d)], .1, 4);
    if (d < 5) continue;
    for (let s = 2.5; s < e.L - 1; s += 6.5) { if (Math.abs(s - m) < 2.2) continue; const q = P(s, d - 1.6), k = rnd(q[0], q[1]); if (k < .62) put(k < .16 ? 'ficus' : k < .26 ? 'palm' : k < .36 ? 'olive' : k < .5 ? 'bush' : 'bougain', q[0], surfaceY(q[0], q[1]), q[1], k * 50, k < .36 ? .62 : .9); }
  }
}
function decorateQuarter({ Q, pts, edges, cat, lo, hi, top, h, name, n, cx, cz, area, house, tint }) {
  const long = edges.filter(e => e.L > 5).sort((a, b) => b.L - a.L);
  if (!long.length) return;
  const main = long[0], M2 = main.L / 2, on = (e, s, d) => [e.p[0] + e.tx * s + e.nx * d, e.p[1] + e.tz * s + e.nz * d];
  if (Q.works) return workplace({ Q, pts, long, main, hi, top, h, name, n, cx, cz, area, tint });
  if (Q.house) {
    const street = long.find(e => { const q = on(e, e.L / 2, 9); return onRoad(q[0], q[1], 3); }) || main, s = street.L / 2;
    panel('door', street, s - .6, s + .6, hi - .1, hi + 2.2, .09, .5, lin(Q.trim));
    const o = on(street, s, .7); block(bucket('white'), o[0], o[1], street.tx, street.tz, 2.4, 1.4, hi + 2.45, hi + 2.6, lin(Q.trim));
    if (h > 5.5 && street.L > 8) { // first floor terrace over the garden side
      const b = long[1] || main; panel('rail', b, b.L * .2, b.L * .7, hi + 3.1, hi + 4.1, 1.3, b.L * .3); const q = on(b, b.L * .45, .65);
      block(bucket('concrete'), q[0], q[1], b.tx, b.tz, b.L * .5, 1.3, hi + 2.95, hi + 3.1);
    }
    if (Q.turret && n % 3 === 0) { const q = on(street, street.L * .2, .2), g = 8, k = bucket('white'); // round stair tower
      for (let i = 0; i < g; i++) { const a = i / g * 6.2832, b = (i + 1) / g * 6.2832, A = [q[0] + Math.cos(a) * 1.4, q[1] + Math.sin(a) * 1.4], C = [q[0] + Math.cos(b) * 1.4, q[1] + Math.sin(b) * 1.4], N = [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], t = top + 1.2;
        tri(k, [A[0], hi - .4, A[1]], [C[0], hi - .4, C[1]], [C[0], t, C[1]], [0, 0], [1, 0], [1, 1], N, tint); tri(k, [A[0], hi - .4, A[1]], [C[0], t, C[1]], [A[0], t, A[1]], [0, 0], [1, 1], [0, 1], N, tint); tri(k, [q[0], t, q[1]], [A[0], t, A[1]], [C[0], t, C[1]], [0, 0], [1, 0], [1, 1], [0, 1, 0], tint); } }
    houseGarden(edges, hi, n); frontWall(street, Q.wall, n);
    return;
  }
  let faces = long.filter(e => e.L > 8 && e.L < 70).slice(0, 2);
  if (!faces.length) faces = long.filter((_, i) => i % 3 === 0).slice(0, 8); // rounded blocks: many short walls
  yard(long, hi, n);
  const trade = ((tileData[tileKey(cx, cz)] || {}).s || []).filter(q => Math.abs(q[0] - cx) < 60 && Math.abs(q[1] - cz) < 60 && nearestWall(edges, q[0], q[1], 12)).length;
  if (trade > 1 && !Q.podium) for (const e of long.slice(0, 2)) { // real businesses here: shops on the ground floor
    panel('front', e, .4, e.L - .4, hi - .1, hi + 2.9, .12, Math.max(1, Math.round(e.L / 4.5)));
    const q = on(e, e.L / 2, .7); block(bucket('white'), q[0], q[1], e.tx, e.tz, e.L, 1.4, hi + 2.95, hi + 3.12, TRADE[(n + long.indexOf(e)) % TRADE.length]);
  }
  if (Q.pil && h > 9 && trade < 2) for (const e of long.slice(0, 4)) { // the ground floor stands open on pillars
    panel('white', e, .1, e.L - .1, lo - .3, hi + 2.55, .06, 1, GAP);
    for (let s = .5; s < e.L; s += Math.max(3.4, e.L / 9)) { const q = on(e, s, .1); block(bucket('concrete'), q[0], q[1], e.tx, e.tz, .45, .35, lo - .4, hi + 2.6, STONE_); }
  }
  if (Q.podium) for (const e of long.slice(0, 3)) { // shops below, two floors of blue glass above them
    panel('front', e, .3, e.L - .3, hi - .1, hi + 3.4, .12, Math.max(1, Math.round(e.L / 4.5)));
    const q = on(e, e.L / 2, .35); block(bucket('white'), q[0], q[1], e.tx, e.tz, e.L, .7, hi + 3.5, hi + 9.2, GLASSY); block(bucket('concrete'), q[0], q[1], e.tx, e.tz, e.L + .4, 1, hi + 9.2, hi + 9.7, STONE_);
    for (let s = 1; s < e.L; s += 2.4) { const k = on(e, s, .72); block(bucket('white'), k[0], k[1], e.tx, e.tz, .1, .08, hi + 3.5, hi + 9.2, WHITE_); }
  }
  for (const e of faces) balconies(Q, e, Q.podium ? hi + 9.3 : hi, top, n);
  if (Q.stair) for (const e of faces) { // the staircase shows as an upright strip
    const m = e.L / 2, w = 1.5;
    if (Q.stair === 'paint') { const q = on(e, m, .2); block(bucket('white'), q[0], q[1], e.tx, e.tz, w * 2, .4, hi - .2, top + 1.4, lin(Q.stairs[n % Q.stairs.length])); }
    else { panel('white', e, m - w, m + w, hi + 2.8, top - .2, .06, 1, GAP); panel('rail', e, m - w, m + w, hi + 2.8, top - .2, .12, 2, lin(0xb9a88a)); for (let y = hi + 3.1; y < top; y += 3.1) panel('concrete', e, m - w, m + w, y - .3, y, .15, 1, STONE_); }
  }
  if (Q.gable) for (const e of faces) { // painted pointed parapets
    const c = lin(Q.gable[n % Q.gable.length]), k = bucket('white'), N = [e.nx, 0, e.nz];
    for (const s of [e.L * .28, e.L * .72]) { const P = (d, y) => { const q = on(e, s + d, .08); return [q[0], y, q[1]]; }; const w = Math.min(2.4, e.L * .18); tri(k, P(-w, top - .1), P(w, top - .1), P(0, top + 2.5), [0, 0], [1, 0], [.5, 1], N, c); panel('white', e, s - w, s + w, top - 1.4, top, .08, 1, c); }
  }
  if (Q.crown && inPolygon(cx, cz, pts)) block(bucket('white'), cx, cz, main.tx, main.tz, Math.min(main.L * .45, 11), Math.min(6, Math.sqrt(area) * .32), top, top + 3.1, lin(Q.crown));
  const p = on(main, M2, .6); panel('door', main, M2 - .9, M2 + .9, hi - .1, hi + 2.4, .16); block(bucket('concrete'), p[0], p[1], main.tx, main.tz, 3, 1.4, hi + 2.55, hi + 2.75);
  if (Q.ac) for (const e of long.slice(0, 3)) for (let y = hi + 4; y < Math.min(top - 1, hi + 28); y += 3.1)
    for (let s = 1.6; s < e.L - 1; s += 6.4) if (rnd(s + n, y, e.p[0]) < Q.ac) put('ac', e.p[0] + e.tx * s + e.nx * .18, y, e.p[1] + e.tz * s + e.nz * .18, Math.atan2(e.nx, e.nz));
  if (Q.wall) for (const e of long.slice(0, 3)) frontWall(e, Q.wall, n);
}
/* workshops, halls, sheds and neighbourhood shopping centres */
const TRADE = T_(0xc0392b, 0x1f5f9b, 0x2e7d4f, 0xd98c1f, 0x35393d, 0xe0b020);
function workplace({ Q, pts, long, main, hi, top, h, name, n, cx, cz, area, tint }) {
  const kind = Q.kind, col = TRADE[n % TRADE.length], on = (e, s, d) => [e.p[0] + e.tx * s + e.nx * d, e.p[1] + e.tz * s + e.nz * d];
  if (kind === 'workshop') for (const e of long.slice(0, 2)) for (let s = .6, i = 0; s + 4.4 < e.L && i < 9; s += 5.4, i++) {
    panel((n + i) % 3 ? 'front' : 'roller', e, s, s + 4.4, hi - .1, hi + 3.3, .1);
    panel('white', e, s, s + 4.4, hi + 3.35, hi + 4.1, .12, 1, TRADE[(n + i * 5) % TRADE.length]);
  }
  if (kind === 'hall') {
    for (let s = 2; s + 4.6 < main.L - 1 && s < 60; s += 8.5) { panel('roller', main, s, s + 4.6, hi - .1, hi + Math.min(4.8, h - .8), .1); const q = on(main, s + 2.3, .9); block(bucket('white'), q[0], q[1], main.tx, main.tz, 5.4, 1.8, hi + Math.min(5, h - .6), hi + Math.min(5.15, h - .45), col); }
    for (const e of long.slice(0, 4)) panel('white', e, .1, e.L - .1, top - .9, top - .1, .08, 1, col);
    if (area > 700) for (let i = 0; i < 4; i++) { const e = long[i % long.length], q = on(e, e.L * .5, 0), k = .3 + hash(n + i) * .4; block(bucket('white'), q[0] + (cx - q[0]) * k, q[1] + (cz - q[1]) * k, main.tx, main.tz, 2.4, 1.6, top, top + 1.5, lin(0xb9bdc0)); } // cooling units
  }
  if (kind === 'shed' && h > 3.4 && main.L > 6) panel('roller', main, 1, Math.min(5.6, main.L - 1), hi - .1, hi + Math.min(4, h - .5), .1);
  if (kind !== 'workshop' && kind !== 'centre' && pts.length === 4 && area > 120) { // a low pitched sheet roof
    const i = edgesOf(pts), [a, b, c, d] = i.map(q => [q[0], top + .05, q[1]]), r = Math.min(3, Math.hypot(b[0] - c[0], b[2] - c[2]) * .12), U = Math.hypot(a[0] - b[0], a[2] - b[2]) / 6;
    const r1 = [(b[0] + c[0]) / 2, top + r, (b[2] + c[2]) / 2], r0 = [(a[0] + d[0]) / 2, top + r, (a[2] + d[2]) / 2], k = bucket('metal'), W = 2;
    for (const [p, q, s, t] of [[a, b, r1, r0], [c, d, r0, r1]]) { tri(k, p, q, s, [0, 0], [U, 0], [U, W], up(p, q, s), tint); tri(k, p, s, t, [0, 0], [U, W], [0, W], up(p, s, t), tint); }
    tri(k, b, c, r1, [0, 0], [2, 0], [1, 1], [main.tx, 0, main.tz], tint); tri(k, d, a, r0, [0, 0], [2, 0], [1, 1], [-main.tx, 0, -main.tz], tint);
  }
  if (kind === 'centre') for (const e of long.slice(0, 4)) { // arcade: shop fronts under a roof on posts
    panel('front', e, .2, e.L - .2, hi - .1, hi + 3.2, .1, Math.max(1, Math.round(e.L / 4.5)));
    const q = on(e, e.L / 2, 1.1); if (onRoad(q[0], q[1], 1)) continue;
    block(bucket('white'), q[0], q[1], e.tx, e.tz, e.L, 2.2, hi + 3.3, hi + 3.9, lin([0x9a4a35, 0xd9cdb4, 0x3f6d8a][n % 3]));
    for (let s = .4; s < e.L; s += 4.5) { const k = on(e, s, 2); block(bucket('concrete'), k[0], k[1], e.tx, e.tz, .3, .3, hi - .3, hi + 3.3); }
  }
  if (name && main.L > 7) wallSigns.push({ name, e: main, y: hi + Math.min(kind === 'centre' ? 3.95 : 5.2, h - .8) });
}
/* four corners turned so that the first side is the longest */
function edgesOf(p) { return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) >= Math.hypot(p[1][0] - p[2][0], p[1][1] - p[2][1]) ? p : [p[1], p[2], p[3], p[0]]; }
