'use strict';
/* Stage 4: city traffic, traffic lights, buses and pedestrians. Right-hand traffic. */

const xy = f => { const out = []; for (let i = 0; i < f.length; i += 2) out.push([f[i], f[i + 1]]); return out; };
const vkey = p => p[0] + ',' + p[1];
const points = f => xy(f || []);

/* ---------- graphs: roads cut into arcs between junctions ---------- */
function buildGraph(filter, directed) {
  const list = [], uses = new Map(), nodes = new Map();
  M.roads.forEach(([w, name, flags, f], index) => { if (filter(w, flags)) list.push({ w, flags, index, pts: xy(f) }); });
  for (const r of list) for (const p of r.pts) uses.set(vkey(p), (uses.get(vkey(p)) || 0) + 1);
  if (directed) { // traffic lights mapped in the middle of a street become nodes too
    const grid = new Map();
    for (const r of list) for (const p of r.pts) (grid.get(key(...p)) || grid.set(key(...p), []).get(key(...p))).push(p);
    for (const s of points(M.signals)) {
      let best = null, bd = 12;
      for (const p of grid.get(key(...s)) || []) { const d = Math.hypot(p[0] - s[0], p[1] - s[1]); if (d < bd) { bd = d; best = p; } }
      if (best) uses.set(vkey(best), Math.max(2, uses.get(vkey(best))));
    }
  }
  const node = p => nodes.get(vkey(p)) || nodes.set(vkey(p), { x: p[0], z: p[1], out: [], in: [], arms: 0, maxW: 0, minW: 99, near: [], claims: [] }).get(vkey(p));
  const arcs = [];
  const make = (pts, r, dir) => {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    // sideways direction (to the right) at every point, so that lanes stay parallel through bends
    const side = [];
    pts.forEach((p, i) => {
      const n = [[i - 1, i], [i, i + 1]].filter(([a, b]) => a >= 0 && b < pts.length && cum[b] > cum[a]).map(([a, b]) => [-(pts[b][1] - pts[a][1]) / (cum[b] - cum[a]), (pts[b][0] - pts[a][0]) / (cum[b] - cum[a])]);
      const a = n[0] || [0, 0], b = n[1] || a, k = Math.max(.6, 1 + a[0] * b[0] + a[1] * b[1]);
      side.push((a[0] + b[0]) / k, (a[1] + b[1]) / k);
    });
    const arc = { id: arcs.length, side, conn: new Map(), cars: [], crossings: [], bends: [], line: 0, pts, cum, len: cum[cum.length - 1], w: r.w, flags: r.flags, round: !!(r.flags & 32), oneway: !!(r.flags & 1), index: r.index, dir,
      from: node(pts[0]), to: node(pts[pts.length - 1]), routes: ((M.bus || {})[r.index] || [[], []])[dir > 0 ? 0 : 1] };
    arc.from.out.push(arc); arc.to.in.push(arc); arcs.push(arc);
    return arc;
  };
  for (const r of list) {
    let start = 0;
    for (let i = 1; i < r.pts.length; i++) if (i === r.pts.length - 1 || uses.get(vkey(r.pts[i])) > 1) {
      const pts = r.pts.slice(start, i + 1); start = i;
      const a = make(pts, r, 1);
      if (!a.len) continue;
      for (const n of [a.from, a.to]) { n.arms++; n.maxW = Math.max(n.maxW, r.w); n.minW = Math.min(n.minW, r.w); }
      if (!directed || !(r.flags & 33)) { const b = make(pts.slice().reverse(), r, -1); a.back = b; b.back = a; }
    }
  }
  return { arcs: arcs.filter(a => a.len > .5), nodes };
}
const roadNet = buildGraph((w, f) => !(f & 24) && w >= 6, true);
const walkNet = buildGraph((w, f) => !(f & 28) && w < 14, false);
const arcGrid = arcs => { // arcs by 200 m cell, for spawning near the player
  const g = new Map();
  for (const a of arcs) for (let s = 0; s <= a.len; s += 40) {
    const p = pointOn(a, s), k = Math.floor(p.x / 200) + ',' + Math.floor(p.z / 200);
    (g.get(k) || g.set(k, []).get(k)).push([a, s]);
  }
  return g;
};
function pointOn(a, s, off = 0) { // off: metres to the right of the middle
  let i = 1;
  while (i < a.pts.length - 1 && a.cum[i] < s) i++;
  const p = a.pts[i - 1], q = a.pts[i], L = a.cum[i] - a.cum[i - 1] || 1, t = (s - a.cum[i - 1]) / L, m = Math.max(0, Math.min(1, t)), n = a.side, k = i * 2;
  return { x: p[0] + (q[0] - p[0]) * t + off * (n[k - 2] + (n[k] - n[k - 2]) * m), z: p[1] + (q[1] - p[1]) * t + off * (n[k - 1] + (n[k + 1] - n[k - 1]) * m), ux: (q[0] - p[0]) / L, uz: (q[1] - p[1]) / L };
}
const roadCells = arcGrid(roadNet.arcs), walkCells = arcGrid(walkNet.arcs);
const aroundCache = new Map();
function around(cells, x, z, r) { // spawn spots near a place; reused while the player stays in the same area
  const id = (cells === roadCells ? 'r' : 'w') + Math.floor(x / 100) + ',' + Math.floor(z / 100) + ',' + r;
  if (aroundCache.has(id)) return aroundCache.get(id);
  if (aroundCache.size > 40) aroundCache.clear();
  const out = [];
  aroundCache.set(id, out);
  for (let i = Math.floor((x - r) / 200); i <= Math.floor((x + r) / 200); i++)
    for (let j = Math.floor((z - r) / 200); j <= Math.floor((z + r) / 200); j++) out.push(...(cells.get(i + ',' + j) || []));
  return out;
}

/* ---------- traffic lights ---------- */
/* a crossing of two dual carriageways is four nodes on the map but one junction: they share one set of lights */
const heading = (a, end) => { const p = a.pts[end ? a.pts.length - 2 : 0], q = a.pts[end ? a.pts.length - 1 : 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
const stopBack = n => n.maxW / 2 + 2;
const signals = [];
{
  const lit = new Set();
  for (const s of points(M.signals)) {
    let best = null, bd = 1e9;
    for (const n of roadNet.nodes.values()) {
      const d = Math.hypot(n.x - s[0], n.z - s[1]), score = d + (n.arms >= 3 ? 0 : 25);
      if (d < (n.arms >= 3 ? 35 : 13) && score < bd) { bd = score; best = n; }
    }
    if (best) lit.add(best);
  }
  for (const seed of [...lit].sort((a, b) => (b.arms >= 3) - (a.arms >= 3) || b.maxW - a.maxW)) {
    if (seed.signal) continue;
    // a light mapped on the way into a junction is that junction's light
    if (seed.arms < 3 && signals.some(c => c.nodes.some(n => Math.hypot(n.x - seed.x, n.z - seed.z) < 45))) continue;
    const c = { nodes: [seed], approaches: [], walk: seed.arms < 3 };
    seed.signal = c;
    if (!c.walk) for (const n of c.nodes) for (const a of [...n.out, ...n.in]) {
      const m = a.to === n ? a.from : a.to;
      if (!m.signal && m.arms >= 3 && a.len < 34 && !a.round && m.maxW >= seed.maxW * .65 && !m.out.some(o => o.round) && Math.hypot(m.x - seed.x, m.z - seed.z) < 48) { m.signal = c; c.nodes.push(m); }
    }
    c.x = c.nodes.reduce((s, n) => s + n.x, 0) / c.nodes.length; c.z = c.nodes.reduce((s, n) => s + n.z, 0) / c.nodes.length;
    c.offset = Math.abs(seed.x * 7 + seed.z * 3) % 40;
    signals.push(c);
  }
}
const inside1 = a => !!a.from.signal && a.from.signal === a.to.signal && a.len < 34;
const phaseOf = (c, [ux, uz]) => Math.abs(ux * c.axis[0] + uz * c.axis[1]) > .707 ? 0 : 1;
for (const c of signals) {
  const ways = c.nodes.flatMap(n => n.in).filter(a => !inside1(a)).sort((a, b) => b.w - a.w);
  c.axis = ways.length ? heading(ways[0], true) : [1, 0];
}
/* pedestrian crossings along every street */
const crossingGrid = new Map();
for (const c of points(M.crossings)) { Object.assign(c, { walkers: 0, waiting: 0, sig: null, phase: 0 }); (crossingGrid.get(key(...c)) || crossingGrid.set(key(...c), []).get(key(...c))).push(c); }
for (const a of roadNet.arcs) {
  const seen = new Map();
  for (let i = 1; i < a.pts.length; i++) {
    const p = a.pts[i - 1], q = a.pts[i], L = a.cum[i] - a.cum[i - 1];
    if (!L) continue;
    for (let gx = Math.floor((Math.min(p[0], q[0]) - 3) / CELL); gx <= Math.floor((Math.max(p[0], q[0]) + 3) / CELL); gx++)
      for (let gz = Math.floor((Math.min(p[1], q[1]) - 3) / CELL); gz <= Math.floor((Math.max(p[1], q[1]) + 3) / CELL); gz++)
        for (const c of crossingGrid.get(gx + ',' + gz) || []) {
          const t = ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / (L * L), d = Math.hypot(p[0] + (q[0] - p[0]) * t - c[0], p[1] + (q[1] - p[1]) * t - c[1]);
          if (t >= -.02 && t <= 1.02 && d < 3) seen.set(c, a.cum[i - 1] + t * L);
        }
  }
  a.crossings = [...seen].map(([c, s]) => [s, c]).sort((p, q) => p[0] - q[0]);
  const n = a.to, m = a.from, round = n.out.some(o => o.round);
  a.internal = inside1(a);
  if (n.signal) a.phase = phaseOf(n.signal, heading(a, true));
  for (const [s, c] of a.crossings) { // people wait for the lights too
    if (n.signal && a.len - s < 26) { c.sig = n; c.phase = a.phase; } else if (m.signal && s < 26 && !c.sig) { c.sig = m; c.phase = phaseOf(m.signal, heading(a, false)); }
  }
  // the stop line: behind the zebra when there is one, at the give-way teeth of a roundabout
  a.line = a.internal ? Math.min(n.maxW / 2 + .8, a.len * .5) : round && !a.round ? Math.max(8.8, stopBack(n)) : a.round ? Math.min(4.5, a.len * .4) : n.arms >= 3 ? stopBack(n) : 3;
  if (!a.internal && !a.round) for (const [s] of a.crossings) { const back = a.len - s; if (back < (n.signal ? 24 : a.line + 4)) a.line = Math.max(a.line, back + 2.9); }
  a.line = Math.min(a.line, a.len - .3);
  // no speed limits in the map data: the usual limit for each kind of street, in m/s
  a.limit = (a.round ? 30 : a.w >= 15 ? 90 : a.w >= 13.5 ? 70 : a.w >= 9 ? (a.oneway ? 60 : 50) : a.w > 7 ? 50 : a.w === 7 ? 40 : 30) / 3.6;
  for (let i = 1; i < a.pts.length - 1; i++) {
    const p = a.pts[i - 1], q = a.pts[i], r = a.pts[i + 1], bend = Math.abs(Math.atan2((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]), (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1])));
    const speed = Math.max(3.5, Math.sqrt(2.6 * Math.max(5, Math.min(a.cum[i] - a.cum[i - 1], a.cum[i + 1] - a.cum[i])) / Math.max(bend, .01)));
    if (speed < a.limit) a.bends.push([a.cum[i], speed]);
  }
  if (!n.signal || a.internal) continue;
  const at = a.len - a.line, p = pointOn(a, at, a.w / 2 + .9), bar = [], from = a.oneway ? -a.w / 2 + .4 : .25, to = a.w / 2 - .4, parts = Math.max(1, Math.round((to - from) / 1.5));
  for (let i = 0; i < parts; i++) { const q = pointOn(a, at + .1, from + (to - from) * (i + .5) / parts); bar.push([q.x, surfaceY(q.x, q.z) + .32 + a.w * .004, q.z, (to - from) / parts / 1.5]); }
  n.signal.approaches.push({ x: p.x, z: p.z, ry: Math.atan2(-p.ux, -p.uz), phase: a.phase, node: n, bar });
}
for (const a of roadNet.arcs) a.stub = a.len < 45 && a.to.out.every(o => o === a.back || o.len <= .5); // a short dead end
/* roundabouts: pieces of one ring know how many vehicles still fit */
for (const a of roadNet.arcs) if (a.round && !a.ring) {
  const ring = { len: 0, count: 0, room: 1, inside: 0, movedAt: -9, long: null, tight: false, hold: null, heldAt: -9 }, todo = [a];
  a.ring = ring;
  for (const b of todo) { ring.len += b.len; for (const o of [...b.to.out, ...b.from.in]) if (o.round && !o.ring) { o.ring = ring; todo.push(o); } }
  ring.room = Math.max(1, Math.floor(ring.len / 11));
  ring.tight = ring.len < 110; // a bus or a truck needs the whole width of such a small one
}
let cityTime = 0;
/* 0 green, 1 amber, 2 red, 3 red with amber just before green. 40 s: each direction 15 green, 3 amber, then 2 with everybody on red */
const lightClock = (n, phase) => (cityTime + n.signal.offset + (phase ? 20 : 0)) % 40;
function lightState(n, phase) {
  const t = lightClock(n, phase), green = n.signal.walk ? 24 : 15; // a light for people only, in the middle of a street, stays green longer
  return t < green ? 0 : t < green + 3 ? 1 : t < 38.5 ? 2 : 3;
}
const redLeft = (n, phase) => lightState(n, phase) === 2 ? 38.5 - lightClock(n, phase) : 0;

/* ---------- instanced models ---------- */
const layer = (geo, mat, max, shadow) => {
  const m = new THREE.InstancedMesh(geo, mat, max);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false; m.castShadow = !!shadow; scene.add(m);
  // every layer gets a colour per instance: three r128 cannot share a material between layers with and without one
  const white = new THREE.Color(1, 1, 1);
  for (let i = 0; i < max; i++) m.setColorAt(i, white); // count is still max here, which sizes the buffer
  m.count = 0;
  return m;
};
const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .35, envMap: ENV.day });
const trimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .2, envMap: ENV.day });
const clothMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMap: ENV.day });
envMaterials.add(bodyMat); envMaterials.add(trimMat); envMaterials.add(clothMat);
const lampBasic = new THREE.MeshBasicMaterial({ vertexColors: true });

const GLASS = 0x26404f, TYRE = 0x151515, W = 0xffffff;
const wheel = r => new THREE.CylinderGeometry(r, r, .28, 10).rotateZ(Math.PI / 2);
const wheels = (width, zs, r) => zs.flatMap(z => [-1, 1].map(s => [wheel(r), TYRE, s * (width / 2 - .1), r, z]));
/* real-world size (m): length, width; body takes the vehicle colour, trim keeps its own */
// cruise: the most this kind of vehicle does, m/s; pull: its acceleration, m/s2
const TYPES = {
  car: { l: 4.4, w: 1.8, cruise: 25, pull: 2.6, colours: [W, 0xbfc3c7, 0x333a45, 0x8d1f24, 0x1f4f7a, 0x2a6f5f],
    body: [[B(1.8, .6, 4.4), W, 0, .75], [B(1.7, .08, 2), W, 0, 1.62, -.3]],
    trim: [[B(1.68, .55, 2.3), GLASS, 0, 1.31, -.3], ...wheels(1.8, [-1.4, 1.4], .34)] },
  suv: { l: 4.7, w: 1.95, cruise: 25, pull: 2.4, colours: [W, 0x222428, 0x6d737a, 0x7a1d22, 0x23395d],
    body: [[B(1.95, .75, 4.7), W, 0, .95], [B(1.86, .1, 2.8), W, 0, 1.97, -.6]],
    trim: [[B(1.84, .65, 2.9), GLASS, 0, 1.6, -.6], ...wheels(1.95, [-1.5, 1.5], .42)] },
  taxi: { l: 4.5, w: 1.8, cruise: 25, pull: 2.6, colours: [W],
    body: [[B(1.8, .6, 4.5), W, 0, .75], [B(1.7, .08, 2), W, 0, 1.62, -.3]],
    trim: [[B(1.68, .55, 2.3), GLASS, 0, 1.31, -.3], [B(.7, .24, .3), 0xffc400, 0, 1.78, -.3], ...wheels(1.8, [-1.45, 1.45], .34)] },
  van: { l: 5.2, w: 2, cruise: 23, pull: 2, colours: [W, W, 0xbfc3c7, 0x2d4a6b],
    body: [[B(2, 1.55, 4.1), W, 0, 1.3, -.55], [B(2, .8, 1.1), W, 0, .92, 2.05]],
    trim: [[B(1.9, .65, .12), GLASS, 0, 1.7, 1.52], [B(2.03, .55, 1), GLASS, 0, 1.7, .9], ...wheels(2, [-1.7, 1.7], .38)] },
  delivery: { l: 6.4, w: 2.2, cruise: 22, pull: 1.6, colours: [W, 0xd9a520, 0x2f6b4a, 0xc0392b],
    body: [[B(2.2, 2.1, 4.3), W, 0, 1.85, -1], [B(2.05, 1.2, 1.6), W, 0, 1.2, 2.35]],
    trim: [[B(1.95, .6, 1.2), GLASS, 0, 2, 2.4], [B(1.8, .3, 6.2), 0x2a2c2e, 0, .7], ...wheels(2.2, [-2.2, 2.2], .45)] },
  bus: { l: 12, w: 2.55, cruise: 20, pull: 1.2, colours: [0x1f9a50, 0x1f9a50, 0x2766b0, 0xe8e8e8],
    body: [[B(2.55, 1.2, 12), W, 0, 1.05], [B(2.55, .35, 12), W, 0, 2.95]],
    trim: [[B(2.5, 1.15, 11.8), GLASS, 0, 2.2], [B(2.57, 1.9, .9), 0x1b242c, 0, 1.4, 4.6], ...wheels(2.55, [-3.8, 3.8], .52)] },
  truck: { l: 9, w: 2.5, cruise: 20, pull: 1.1, colours: [0xc0392b, 0x2766b0, W, 0xd9a520],
    body: [[B(2.4, 2, 2.1), W, 0, 1.75, 3.4]],
    trim: [[B(2.3, .8, .12), GLASS, 0, 2.2, 4.45], [B(2.5, 2.4, 6.2), 0xd8d8d4, 0, 2.3, -1.1], [B(1.6, .4, 8.6), 0x2a2c2e, 0, .85], ...wheels(2.5, [-3.3, -1.9, 3.4], .55)] },
  moto: { l: 2.1, w: .7, cruise: 25, pull: 3.2, colours: [0x222428, 0x8d1f24, 0x1f4f7a],
    body: [[B(.34, .4, 1.3), W, 0, .75]],
    trim: [[wheel(.34).scale(.5, 1, 1), TYRE, 0, .34, -.75], [wheel(.34).scale(.5, 1, 1), TYRE, 0, .34, .75], [B(.45, .65, .3), 0x2c3e50, 0, 1.35, -.15], [B(.32, .32, .32), 0xd9d9d9, 0, 1.85, -.05], [B(.4, .2, .6), 0x222222, 0, .9, -.2]] }
};
const POOL = 90;
const lampPair = (t, z, y) => merge(t.w < 1 ? [[B(.14, .12, .06), W, 0, y, z]] : [[B(.34, .16, .06), W, -(t.w / 2 - .34), y, z], [B(.34, .16, .06), W, t.w / 2 - .34, y, z]]);
for (const t of Object.values(TYPES)) {
  t.meshes = {
    body: layer(merge(t.body), bodyMat, POOL, true), trim: layer(merge(t.trim), trimMat, POOL, true),
    head: layer(lampPair(t, t.l / 2 + .02, .85), lampBasic, POOL), tail: layer(lampPair(t, -t.l / 2 - .02, .95), lampBasic, POOL)
  };
  t.tints = t.colours.map(lin);
}
const blinkers = layer(merge([[B(.22, .18, .22), 0xffa200]]), lampBasic, POOL * 2);
const beams = layer(beamGeo, beamMat, POOL);
const lightPoles = layer(merge([[Cy(.09, .11, 3.6), 0x4a4f55, 0, 1.8], [B(.42, 1.15, .36), 0x1d2023, 0, 4.1]]), trimMat, 160);
const lightLamps = layer(merge([[B(.22, .22, .06), W]]), lampBasic, 480);
const stopBars = layer(merge([[B(1.5, .03, .4), 0xe8e4d6]]), clothMat, 900);
const dummy4 = new THREE.Object3D();
dummy4.rotation.order = 'YXZ';
function setAt(mesh, i, x, y, z, ry, rx = 0, sy = 1) {
  dummy4.position.set(x, y, z); dummy4.rotation.set(rx, ry, 0); dummy4.scale.set(1, sy, 1); dummy4.updateMatrix();
  mesh.setMatrixAt(i, dummy4.matrix);
}
function commit(mesh, n) {
  mesh.count = n;
  if (n) for (const b of [mesh.instanceMatrix, mesh.instanceColor]) if (b) { b.updateRange.count = n * b.itemSize; b.needsUpdate = true; } // send only the part in use
}

/* ---------- the way ahead: arcs joined by smooth curves ---------- */
const lanes = a => a.lanes || (a.lanes = a.round ? [0] : a.oneway ? (a.w >= 7 ? [-a.w / 4, a.w / 4] : [0]) : (a.w >= 11 ? [a.w * .125, a.w * .375] : [a.w * .24]));
const laneIndex = (v, a) => { const n = lanes(a).length - 1; return v.type === 'bus' || v.type === 'truck' ? n : Math.min(v.lane, n); }; // the last lane is the right-hand one
const controlled = n => n.arms >= 3 || !!n.signal;
/* the curve that carries a vehicle from one arc into the next: shape, true length, safe speed */
function connector(a, la, b, lb) {
  const id = b.id * 4 + la * 2 + lb, old = a.conn.get(id);
  if (old) return old;
  const [hx, hz] = heading(a, true), [gx, gz] = heading(b, false), dot = hx * gx + hz * gz, angle = Math.atan2(hx * gz - hz * gx, dot); // + is a right turn
  const z = a.to.arms >= 3 ? stopBack(a.to) : dot > .9 ? 2.5 : 7, ta = Math.min(z, a.len * .45), tb = Math.min(z, b.len * .45);
  const p = pointOn(a, a.len - ta, lanes(a)[la]), q = pointOn(b, tb, lanes(b)[lb]), d = Math.hypot(q.x - p.x, q.z - p.z), h = d * (dot > 0 ? .36 : dot > -.7 ? .42 : .8);
  const c = { id: connectors++, ta, tb, angle, p, q, ax: p.x + p.ux * h, az: p.z + p.uz * h, bx: q.x - q.ux * h, bz: q.z - q.uz * h, poly: [], len: 0, clash: new Map() };
  for (let i = 0; i <= 8; i++) {
    const s = onCurve(c, i / 8);
    if (i) c.len += Math.hypot(s.x - c.poly[i - 1].x, s.z - c.poly[i - 1].z);
    c.poly.push(s);
  }
  c.rate = Math.max(.6, Math.min(1.7, (ta + tb) / (c.len || 1)));
  c.speed = Math.abs(angle) < .2 ? 99 : Math.max(3.6, Math.sqrt(2.8 * c.len / Math.abs(angle)));
  a.conn.set(id, c);
  return c;
}
let connectors = 0;
function onCurve(c, t) {
  const u = 1 - t, k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
  const dx = u * u * (c.ax - c.p.x) + 2 * u * t * (c.bx - c.ax) + t * t * (c.q.x - c.bx), dz = u * u * (c.az - c.p.z) + 2 * u * t * (c.bz - c.az) + t * t * (c.q.z - c.bz), L = Math.hypot(dx, dz) || 1;
  return { x: k0 * c.p.x + k1 * c.ax + k2 * c.bx + k3 * c.q.x, z: k0 * c.p.z + k1 * c.az + k2 * c.bz + k3 * c.q.z, ux: dx / L, uz: dz / L };
}
/* do two ways through a junction touch? worked out once for each pair */
function clash(c, o) {
  if (c === o) return false;
  if (c.clash.has(o.id)) return c.clash.get(o.id);
  let hit = false;
  for (let i = 0; i < 8 && !hit; i++) for (let j = 0; j <= 8; j++) {
    const a = c.poly[i], b = c.poly[i + 1];
    for (const q of [o.poly[j], o.poly[Math.min(8, j + 1)]]) {
      const s = segPoint((q.x + o.poly[j].x) / 2, (q.z + o.poly[j].z) / 2, [a.x, a.z], [b.x, b.z]);
      if (Math.hypot(s[0] - (q.x + o.poly[j].x) / 2, s[1] - (q.z + o.poly[j].z) / 2) < 2.7) { hit = true; break; }
    }
    if (hit) break;
  }
  c.clash.set(o.id, hit); o.clash.set(c.id, hit);
  return hit;
}
const link = (v, i) => v.links[i] || (v.links[i] = connector(v.path[i], laneIndex(v, v.path[i]), v.path[i + 1], laneIndex(v, v.path[i + 1]))); // remembered until the lane changes

/* ---------- vehicles ---------- */
const vehicles = [];
const COUNTS = [{ cars: 28, peds: 40 }, { cars: 48, peds: 80 }, { cars: 70, peds: 130 }];
const industry = M.areas.filter(a => a[0] === 'industrial').map(a => xy(a[1]));
const population = () => clock < 5 ? .3 : clock < 7 ? .65 : clock > 22 ? .5 : 1;
const forward = new THREE.Vector3();
function hidden(x, z, p, near) { // never appear right in front of the player
  const d = Math.hypot(x - p.x, z - p.z);
  if (d < near) return false;
  camera.getWorldDirection(forward);
  return d > 330 || ((x - camera.position.x) * forward.x + (z - camera.position.z) * forward.z) / (Math.hypot(x - camera.position.x, z - camera.position.z) || 1) < .35;
}
function typeFor(arc, x, z) {
  if (industry.some(poly => inPolygon(x, z, poly))) return pick(['truck', 'truck', 'delivery', 'delivery', 'van', 'car']);
  const list = ['car', 'car', 'car', 'car', 'car', 'suv', 'suv', 'suv', 'taxi', 'van', 'delivery', 'moto'];
  if (arc.w >= 9) list.push('truck', 'moto');
  return pick(list);
}
function chooseNext(v, arc) {
  let out = arc.to.out.filter(o => o !== arc.back && o.len > .5);
  if (isLong(v)) { const wide = out.filter(o => !o.stub); if (wide.length) out = wide; } // no room to turn a bus around there
  if (!out.length) return arc.back || null;
  if (v.route !== null) {
    const same = out.find(o => o.routes.includes(v.route));
    if (same) return same;
    v.route = null;
  }
  // drivers mostly keep to the bigger streets, and hardly ever turn right round
  const [hx, hz] = heading(arc, true);
  const weights = out.map(o => { const [gx, gz] = heading(o, false); return o.w * o.w * (v.type === 'bus' || v.type === 'truck' ? (o.w >= 9 ? 4 : 1) : 1) * (hx * gx + hz * gz < -.7 ? .03 : 1) * (arc.internal && o.internal && hx * gx + hz * gz < .5 ? .1 : 1); }); // nor circle inside a junction
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return out.find((o, i) => (r -= weights[i]) <= 0) || out[0];
}
/* a point on the vehicle's way, d metres from its front axle; negative is behind */
function pathPoint(v, d) {
  const P = v.path;
  let i = v.at, s = v.s + d;
  while (s > P[i].len && P[i + 1]) s -= P[i++].len;
  while (s < 0 && i > 0) s += P[--i].len;
  const a = P[i];
  let c = null, t = 0, p;
  if (P[i + 1] && (c = link(v, i)) && s > a.len - c.ta) t = (s - a.len + c.ta) / (c.ta + c.tb);
  else if (i > 0 && (c = link(v, i - 1)) && s < c.tb) t = (s + c.ta) / (c.ta + c.tb);
  else c = null;
  p = c ? onCurve(c, Math.max(0, Math.min(1, t))) : pointOn(a, s, lanes(a)[laneIndex(v, a)]);
  // sideways shift while changing lanes; the rear axle trails behind the front one
  const lat = d < 0 ? v.latR : d > 0 ? v.side + (v.lat - v.side) * Math.exp(-d / 5) : v.lat;
  if (lat) { p.x -= p.uz * lat; p.z += p.ux * lat; }
  return p;
}
function posture(v) {
  const t = TYPES[v.type], f = pathPoint(v, 0), r = pathPoint(v, -t.l * .7);
  const dx = f.x - r.x, dz = f.z - r.z, L = Math.hypot(dx, dz) || 1;
  v.ux = L > .2 ? dx / L : f.ux; v.uz = L > .2 ? dz / L : f.uz;
  v.x = f.x - v.ux * t.l * .35; v.z = f.z - v.uz * t.l * .35;
}
function lookAhead(v, dist) { // plan the route far enough to brake for whatever is there
  let have = -v.s;
  for (let i = v.at; i < v.path.length; i++) have += v.path[i].len;
  while (have < dist && v.path.length - v.at < 10) {
    const n = chooseNext(v, v.path[v.path.length - 1]);
    if (!n) break;
    v.path.push(n); have += n.len;
  }
}
function leave(v) { // give back every junction this vehicle holds
  for (const k of v.claims || []) { const i = k.n.claims.indexOf(k); if (i >= 0) k.n.claims.splice(i, 1); }
  v.claims = [];
}
function spawnVehicle(v, p, near, anywhere) {
  const spots = around(roadCells, p.x, p.z, 340);
  for (let tries = 0; tries < 30 && spots.length; tries++) {
    const [arc, s] = pick(spots);
    if (Math.random() * 169 > arc.w * arc.w) continue; // wide roads carry more traffic
    if (arc.round || arc.internal || s < 14 || arc.len - s < arc.line + 12) continue; // not in the middle of a junction
    const q = pointOn(arc, s), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d > 380 || (anywhere ? d < near : !hidden(q.x, q.z, p, near))) continue;
    if (vehicles.some(o => o !== v && o.on && Math.hypot(o.x - q.x, o.z - q.z) < 24)) continue;
    let type = typeFor(arc, q.x, q.z), route = null;
    const routed = arc.routes.length > 0;
    if (routed && vehicles.filter(o => o.on && o.type === 'bus').length < 6 && Math.random() < .35) { type = 'bus'; route = pick(arc.routes); }
    leave(v);
    Object.assign(v, { on: true, arc, path: [arc], links: [], at: 0, s, odo: 0, type, route, lane: 1, lat: 0, latR: 0, side: 0, v: Math.min(8, arc.limit * .7), wait: 0, queue: 0, held: false, full: false, stop: 0, stun: 0, lastStop: null, deck: null, change: rand(1, 5), blink: 0, pace: rand(.85, 1.03), delay: rand(.3, .9), start: 0 });
    v.tint = pick(TYPES[type].tints);
    lookAhead(v, 60);
    posture(v);
    return true;
  }
  v.on = false;
  return false;
}

/* obstacles: vehicles, pedestrians and the player, in 20 m cells */
let obstacles = new Map();
const hkey = (x, z) => (Math.floor(x / 20)) * 10000 + Math.floor(z / 20);
function addObstacle(o) { const k = hkey(o.x, o.z); (obstacles.get(k) || obstacles.set(k, []).get(k)).push(o); }
function gapAhead(v, reach) { // the first thing standing on the vehicle's own way, following its curves
  const t = TYPES[v.type], fx = v.x + v.ux * t.l / 2, fz = v.z + v.uz * t.l / 2;
  let gap = 1e9, who = null, way = null;
  for (let i = Math.floor((fx - reach) / 20); i <= Math.floor((fx + reach) / 20); i++)
    for (let j = Math.floor((fz - reach) / 20); j <= Math.floor((fz + reach) / 20); j++)
      for (const o of obstacles.get(i * 10000 + j) || []) {
        const r = o.ref;
        if (r === v) continue;
        const front = (o.x - fx) * v.ux + (o.z - fz) * v.uz;
        if (front < -1.5 || Math.abs((o.x - fx) * -v.uz + (o.z - fz) * v.ux) > 4.5 + Math.max(0, front) * 1.2) continue;
        if (v.wait > 2.5 && r.speed && !(r.cross && !r.cross.wait)) continue; // someone standing at the kerb, not crossing
        const along = r.path ? r.ux * v.ux + r.uz * v.uz : 0;
        if (along < -.5) continue; // oncoming cars keep to their own lane
        if (o.unless && o.unless(v)) continue;
        if (r.path && r.arc === v.arc && laneIndex(r, r.arc) !== laneIndex(v, v.arc) && Math.abs(v.lat) + Math.abs(r.lat) < 1 && r.s < r.arc.len - r.arc.line - 1) continue; // side by side in two lanes, until they meet at a junction
        if (along > .7) { // side by side: the one in front, or the lower number, goes first
          const d = (r.x - v.x) * v.ux + (r.z - v.z) * v.uz;
          if (d < .5 && (d < -.5 || r.id > v.id)) continue;
        }
        if (!way) { way = []; const n = reach > 14 ? 5 : 3; for (let k = 0; k <= n; k++) way.push(pathPoint(v, t.l * .15 + reach * k / n + .001)); }
        for (let k = 1, done = 0; k < way.length; k++) {
          const a = way[k - 1], b = way[k], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
          const ahead = (o.x - a.x) * ux + (o.z - a.z) * uz, lat = Math.abs((o.x - a.x) * -uz + (o.z - a.z) * ux);
          if (ahead > (k > 1 ? 0 : -1) && ahead <= L && lat < t.w / 2 + o.half + .25) { const g = done + ahead - o.long; if (g < gap) { gap = g; who = r; } break; }
          done += L;
        }
      }
  return [gap, who];
}
/* two lanes that become one: the drivers fall in behind each other, like a zip */
const zip = (o, v) => { const b = v.path[v.at + 1]; return !!b && o.path[o.at + 1] === b && laneIndex(o, b) === laneIndex(v, b); };
/* the vehicle in front on the same lane, across junctions too */
function leader(v, sight) {
  const lane = v.type, nose = TYPES[lane].l * .15;
  let base = -v.s - nose;
  for (let i = v.at; i < v.path.length && base < sight; i++) {
    const a = v.path[i], mine = laneIndex(v, a);
    let best = null, bd = sight;
    for (const o of a.cars) {
      if (o === v || o.arc !== a) continue;
      if (laneIndex(o, a) !== mine && Math.abs(o.lat) < 1.4 && !(i === v.at && a.len - v.s < 40 && zip(o, v))) continue;
      if (i === v.at && (o.s < v.s || (o.s === v.s && o.id > v.id))) continue;
      const d = base + o.s - TYPES[o.type].l * .85;
      if (d < bd) { bd = d; best = o; }
    }
    if (best) return [bd, best];
    base += a.len;
  }
  return [1e9, null];
}
/* is there room to leave the junction on the far side? nobody waits in the middle of one */
function roomBeyond(v, i, c) {
  const need = c.tb + TYPES[v.type].l + 1.5;
  let base = 0;
  for (; i < v.path.length && base < need; i++) {
    const a = v.path[i], mine = laneIndex(v, a);
    for (const o of a.cars) if (o !== v && o.arc === a && laneIndex(o, a) === mine && o.v < 2.5 && base + o.s - TYPES[o.type].l * .85 < need) return false;
    base += a.len;
  }
  return true;
}
/* who goes first when two ways cross: o before v? */
function goesFirst(n, o, a, c) {
  if (n.signal) {
    const his = lightState(n, o.a.phase) === 0, mine = lightState(n, a.phase) === 0;
    if (his !== mine) return his;
  } else {
    if (o.a.round !== a.round) return o.a.round; // traffic on the roundabout
    if (Math.abs(o.a.w - a.w) > 1.4) return o.a.w > a.w; // the main road
  }
  const facing = c.p.ux * o.c.p.ux + c.p.uz * o.c.p.uz, left = c.angle < -.5, his = o.c.angle < -.5;
  if (facing < -.5 || n.signal) return left && !his; // a left turn waits for oncoming traffic
  return o.c.p.ux * -c.p.uz + o.c.p.uz * c.p.ux < -.5; // otherwise the one coming from the right
}
/* small roundabouts: a long vehicle goes in alone, and nobody goes in beside it. Once it waits at the line, the others let it have the next turn */
const isLong = v => TYPES[v.type].l > 7;
function ringFree(v, ring) {
  if (!ring.tight || (v.queue > 25 && cityTime - ring.movedAt > 5)) return true; // after a long wait, but only when nothing on it has moved for a while
  if (ring.long && ring.long !== v) return false;
  const held = ring.hold && ring.hold !== v && cityTime - ring.heldAt < .3;
  if (held) return false;
  if (!isLong(v) || !ring.inside) return true;
  if (v.queue > 1) { ring.hold = v; ring.heldAt = cityTime; }
  return false;
}
const wayClear = (v, c) => { const need = c.ta + c.tb + TYPES[v.type].l + 2; return gapAhead(v, need)[0] > need; };
function mayEnter(v, i, c, chain) { // chain collects the junctions that have to be taken together
  const a = v.path[i], b = v.path[i + 1], n = a.to, t = TYPES[v.type];
  const bold = v.queue > (a.internal || a.round ? 10 : 30) && wayClear(v, c); // breaks a ring of cars that all wait for each other; the gap checks still apply
  v.full = !bold && !roomBeyond(v, i + 1, c);
  if (v.full) return false;
  for (const k of n.claims) if (k.v !== v && clash(c, k.c) && !(k.v.wait > 3 && v.queue > 3 && wayClear(v, c))) return false; // unless he is stuck himself and out of our way
  if (b.round && !a.round && (b.ring.count >= b.ring.room || !ringFree(v, b.ring))) return false;
  const pd = Math.hypot(car.x - n.x, car.z - n.z), pv = Math.abs(car.v), across = Math.abs(Math.sin(car.a) * c.p.ux + Math.cos(car.a) * c.p.uz) < .8;
  if (driving && across && pv > 1 && v.queue < 8 && (pd < stopBack(n) || (pv > 3 && pd < pv * 2 && ((n.x - car.x) * Math.sin(car.a) + (n.z - car.z) * Math.cos(car.a)) * car.v > 0))) return false;
  if (v.queue < 10) for (const o of n.near) { // after a long wait a driver takes the first gap
    if (o.v === v || o.a === a || !o.v.on || o.line < -1 || !clash(c, o.c)) continue;
    if (n.signal && !o.a.internal && lightState(n, o.a.phase)) continue; // he has a red light
    if (o.v.full || o.v.stop > 0 || (o.v.v < .5 && v.queue > 2 + v.id % 5 * .5)) continue;
    if (o.line / Math.max(o.v.v, 3) > 3 + t.l / 6) continue;
    if (goesFirst(n, o, a, c)) return false;
  }
  // too short to wait between two halves of one junction: both must be free
  const d = v.path[i + 2];
  if (!bold && d && controlled(b.to) && !b.round && b.len - b.line - c.tb * .7 < t.l && i - v.at < 5) {
    const e = link(v, i + 1);
    if (!v.claims.some(k => k.c === e) && !mayEnter(v, i + 1, e, chain)) return false;
  }
  chain.push([i, c]);
  return true;
}
function claim(v, n, c, line, a, b) {
  const k = { v, n, c, stop: v.odo + line, end: v.odo + line + a.line + c.tb * .7, idle: 0 };
  n.claims.push(k); v.claims.push(k);
  if (b.round && !a.round) { b.ring.count++; b.ring.inside++; b.ring.movedAt = cityTime; busyRings.push(b.ring); k.ring = b.ring; if (isLong(v)) b.ring.long = v; }
}

const B_SOFT = 3; // comfortable braking, m/s2
function driveVehicle(v, dt) {
  const t = TYPES[v.type], nose = t.l * .15, top = a => Math.min(t.cruise, a.limit * v.pace);
  let limit = top(v.arc);
  const brakeTo = (dist, speed = 0) => { limit = Math.min(limit, Math.sqrt(speed * speed + 2 * B_SOFT * Math.max(0, dist))); };
  const sight = 14 + v.v * 1.2 + v.v * v.v / (2 * B_SOFT);
  lookAhead(v, sight + 40);
  if (v.at > 0) { const c = link(v, v.at - 1); if (v.s < c.tb) limit = Math.min(limit, c.speed); }

  // walk along the way ahead: speed limits, bends, crossings and junctions
  let red = false, first = false, base = -v.s - nose, turn = 0, turnAt = 1e9;
  for (let i = v.at; i < v.path.length && base < Math.max(sight, 90); i++) {
    const a = v.path[i], b = v.path[i + 1], end = base + a.len, seen = base < sight;
    if (seen && !first && !red) {
      if (i > v.at) brakeTo(base, top(a));
      for (const [s, speed] of a.bends) if (base + s > -3) brakeTo(base + s - 3, speed);
      for (const [s, c] of a.crossings) {
        const d = base + s - 2.8; // stop in front of the zebra
        if (d < -.8) continue;
        if (c.walkers ? d > v.v * v.v / 15 - .6 : c.waiting && !c.sig && v.wait < 6 && d < 30 && d > v.v * v.v / (2 * B_SOFT) - .3) brakeTo(d);
      }
    }
    if (!b) { if (seen) brakeTo(end - 1); break; }
    const c = link(v, i), n = a.to, line = end - a.line;
    if (Math.abs(c.angle) > .6 && !turn) { turn = Math.sign(c.angle); turnAt = end; }
    if (seen && !first && !red) {
      brakeTo(end - c.ta, c.speed);
      if (controlled(n)) {
        const held = v.claims.find(k => k.c === c && k.n === n), light = n.signal && !a.internal && line > -1 ? lightState(n, a.phase) : 0;
        if (light && (light > 1 || line > v.v * v.v / 9)) { // red, or amber with enough room to stop
          red = true; brakeTo(line - .3);
          if (held) { v.claims.splice(v.claims.indexOf(held), 1); n.claims.splice(n.claims.indexOf(held), 1); }
        } else if (!held && line > -a.line) {
          const main = n.signal || a.round || a.w > n.minW + 1.4;
          if (!main) brakeTo(line, 7);
          if (line < 4 + v.v * .3 + v.v * v.v / (2 * B_SOFT)) {
            const chain = [];
            if (mayEnter(v, i, c, chain)) {
              let from = end;
              for (const [j, e] of chain.reverse()) { if (j > i) from += v.path[j].len; claim(v, v.path[j].to, e, from - v.path[j].line, v.path[j], v.path[j + 1]); }
            }
            else { first = true; brakeTo(line - .3); if (line < 4 && v.v < .5) v.queue += dt; }
          }
        }
      }
    }
    base = end;
  }
  if (!first) { v.queue = 0; v.full = false; }

  // keep a safe distance: about one second and two metres
  const follow = (d, speed) => { const spare = d - 2 - v.v * 1.1; limit = Math.min(limit, d < .8 ? 0 : spare > 0 ? Math.sqrt(speed * speed + 2 * B_SOFT * spare) : Math.max(0, speed + spare * .7)); };
  const [ld, lead] = leader(v, sight);
  if (lead) follow(ld, lead.v);
  const [gap, who] = gapAhead(v, 8 + v.v * 2);
  const crossed = who && who.on && who.v < .5 && Math.abs(v.ux * who.ux + v.uz * who.uz) < .8; // not simply a queue
  const parked = who === car && Math.abs(car.v) < .5;
  if (who && !(v.wait > 6 && crossed && who.id > v.id)) { // the exception untangles two cars waiting for each other
    if (who.path) { if (who !== lead) follow(gap, Math.max(0, who.v * (v.ux * who.ux + v.uz * who.uz))); }
    else if (who === car && !parked) follow(gap, Math.max(0, car.v * (Math.sin(car.a) * v.ux + Math.cos(car.a) * v.uz)));
    else brakeTo(gap - (!parked ? 1.8 : v.side ? .6 : 5.5));
  }

  if (v.type === 'bus') { // stop at mapped bus stops on the right-hand side
    if (v.stop > 0) { v.stop -= dt; limit = 0; }
    else for (const s of stopGrid.get(key(v.x, v.z)) || []) {
      const dx = s[0] - v.x, dz = s[1] - v.z, ahead = dx * v.ux + dz * v.uz, side = dx * -v.uz + dz * v.ux;
      if (s !== v.lastStop && side > 0 && side < v.arc.w && ahead > 1 && ahead < 25) {
        brakeTo(ahead - 2);
        if (ahead < 4) { v.stop = 6; v.lastStop = s; }
      }
    }
  }
  if (v.stun > 0) { v.stun -= dt; limit = 0; } // just been hit

  // speed: engines pull less as they go faster; drivers need a moment to set off
  if (v.v < .1 && limit > .3) { if ((v.start += dt) < v.delay) limit = 0; } else if (v.v >= .1) v.start = 0;
  v.braking = limit < v.v - .1 || v.v < .3;
  v.v = v.v < limit ? Math.min(limit, v.v + t.pull * (1 - .6 * v.v / t.cruise) * dt) : Math.max(limit, v.v - 8.5 * dt);
  if (v.v < .02 && limit < .05) v.v = 0;
  // queueing behind a red light is not being stuck
  const atLight = v.arc.to.signal && !v.arc.internal && v.arc.len - v.s < 80 && lightState(v.arc.to, v.arc.phase) > 0;
  v.held = red || (v.v < .3 && ((lead && lead.held && ld < 6) || (who && who.held && gap < 6) || (parked && atLight)));
  v.wait = v.v < .3 && !v.held && v.stop <= 0 ? v.wait + dt : 0;

  // lanes: keep right, except to turn left or to pass someone slower
  const l = lanes(v.arc), last = l.length - 1, now = laneIndex(v, v.arc), toEnd = v.arc.len - v.s;
  v.change -= dt;
  if (last > 0 && v.change < 0 && !v.side && Math.abs(v.lat) < .1 && v.v > 1.5 && v.type !== 'bus' && v.type !== 'truck' && toEnd > 14 && v.s > t.l + stopBack(v.arc.from)) {
    const slow = (lead && ld < 24 && lead.v < limitOf(v) * .7) || (who === car && gap < 24 && Math.abs(car.v) < limitOf(v) * .7);
    const want = turnAt < 90 ? (turn < 0 ? 0 : last) : now === last ? (slow && toEnd > 30 ? 0 : last) : slow ? now : last;
    if (want !== now && laneFree(v, want)) { v.lat = l[now] - l[want]; v.latR = v.lat; v.lane = want; v.links.length = 0; v.change = 4; }
    else if (want !== now) v.change = .4;
  }
  // the player's car stands in the way: go round it on the side with more room, when nobody is coming
  if (parked && !v.side && v.wait > 3 && !atLight && (last === 0 || v.wait > 8)) {
    let near = null, nd = 1e9; // where on our own way he stands, also on a bend
    for (let k = 1; k <= 14; k++) { const q = pathPoint(v, k), e = Math.hypot(q.x - car.x, q.z - car.z); if (e < nd) { nd = e; near = q; } }
    const pr = (car.x - near.x) * -near.uz + (car.z - near.z) * near.ux, room = t.w / 2 + 1.55 + 1.15 * Math.abs(Math.sin(car.a) * -near.uz + Math.cos(car.a) * near.ux), edge = v.arc.w / 2 + (v.wait > 25 ? 2.5 : v.wait > 12 ? 1.2 : 0) - t.w / 2;
    const ways = [pr - room, pr + room].filter(s => Math.abs(l[now] + s) < edge).sort((a, b) => Math.abs(a) - Math.abs(b));
    const coming = (v.arc.back || { cars: [] }).cars.some(o => v.arc.len - o.s > v.s - 8 && v.arc.len - o.s < v.s + 60 && o.v > .5);
    const aim = ways.find(s => l[now] + s > 0 || v.arc.oneway || !coming);
    if (aim !== undefined) { v.side = aim || .01; v.sideAt = v.odo; }
  }
  if (v.side) {
    v.v = Math.min(v.v, 3);
    const d = (car.x - v.x) * v.ux + (car.z - v.z) * v.uz;
    if (d < -t.l / 2 - 3 || v.odo - v.sideAt > 30 || (v.wait > 10 && v.v < .1 && Math.abs(v.lat - v.side) < .1) || (d > 0 && Math.abs(car.v) > 2)) v.side = 0;
  }
  const slide = Math.min(1.5, v.side ? Math.max(v.v, v.wait > 4 ? .4 : 0) : v.v * .6) * dt;
  v.lat += Math.max(-slide, Math.min(slide, v.side - v.lat));
  v.latR += (v.lat - v.latR) * Math.min(1, v.v * dt / (t.l * .5));

  // indicators
  v.blink = turnAt < 40 ? turn : 0;
  if (Math.abs(v.lat - v.side) > .4) v.blink = Math.sign(v.side - v.lat);

  // move
  let rate = 1;
  const c0 = v.path[v.at + 1] && link(v, v.at), c1 = v.at > 0 && link(v, v.at - 1);
  if (c0 && toEnd < c0.ta) rate = c0.rate; else if (c1 && v.s < c1.tb) rate = c1.rate;
  v.s += v.v * dt * rate; v.odo += v.v * dt * rate;
  while (v.s > v.arc.len) {
    if (!v.path[v.at + 1]) { v.dead = true; return; }
    v.s -= v.arc.len; v.arc = v.path[++v.at];
    if (v.at > 6) { v.path.shift(); v.links.shift(); v.at--; }
  }
  for (let i = v.claims.length - 1; i >= 0; i--) { // the junction is free again once the tail is out, or if we never got going
    const k = v.claims[i];
    k.idle = v.v < .2 && v.odo < k.stop + .3 ? k.idle + dt : 0;
    if (v.odo - t.l * .85 > k.end || k.idle > 2) { v.claims.splice(i, 1); k.n.claims.splice(k.n.claims.indexOf(k), 1); }
  }
  posture(v);
}
const limitOf = v => Math.min(TYPES[v.type].cruise, v.arc.limit * v.pace);
function laneFree(v, to) {
  const off = lanes(v.arc)[to] - lanes(v.arc)[laneIndex(v, v.arc)], t = TYPES[v.type];
  if (Math.hypot(car.x - v.x + v.uz * off, car.z - v.z - v.ux * off) < 9) return false;
  return !v.arc.cars.some(o => {
    if (o === v || o.arc !== v.arc || (laneIndex(o, v.arc) !== to && Math.abs(o.lat) < 1.4)) return false;
    const d = o.s - v.s; // bigger gap for someone catching up, or for someone slow in front
    return d > 0 ? d < TYPES[o.type].l * .85 + t.l * .15 + 3 + Math.max(0, v.v - o.v) * 2 : -d < t.l + 4 + Math.max(0, o.v - v.v) * 3;
  });
}

/* ---------- pedestrians ---------- */
const peds = [];
const SKIN = [0xf2c099, 0xd9a066, 0xa8703f, 0x7a4a2a].map(lin), HAIR = [0x1b1410, 0x3b2416, 0x8a5a2b, 0x9a9a9a, 0xc9a45c].map(lin);
const SHIRT = [0xd9363e, 0x1d6fd1, 0x2a9d5f, 0xf2c012, 0xffffff, 0x8e4ec6, 0x333a45, 0xf08a5d, 0x4ecdc4, 0xe56b9f].map(lin);
const TROUSERS = [0x23272e, 0x3b4a63, 0x6b5b45, 0x777c84, 0x1f3a5f].map(lin);
const PED_MAX = 140;
const pedLayers = {
  torso: layer(merge([[B(.44, .62, .26), W, 0, 1.13], [B(.12, .58, .14), W, -.29, 1.12], [B(.12, .58, .14), W, .29, 1.12]]), clothMat, PED_MAX, true),
  legL: layer(merge([[B(.17, .82, .2), W, 0, -.41]]), clothMat, PED_MAX, true), legR: layer(merge([[B(.17, .82, .2), W, 0, -.41]]), clothMat, PED_MAX, true),
  head: layer(merge([[B(.27, .29, .27), W, 0, 1.6]]), clothMat, PED_MAX), hair: layer(merge([[B(.3, .1, .3), W, 0, 1.78], [B(.3, .2, .08), W, 0, 1.66, -.13]]), clothMat, PED_MAX)
};
const stopGrid = new Map();
for (const s of points(M.stops)) (stopGrid.get(key(...s)) || stopGrid.set(key(...s), []).get(key(...s))).push(s);
const gathering = M.areas.filter(a => a[0] === 'park' || a[0] === 'plaza' || a[0] === 'sand').map(a => {
  const p = xy(a[1]);
  return { p, kind: a[0], x: p.reduce((s, q) => s + q[0], 0) / p.length, z: p.reduce((s, q) => s + q[1], 0) / p.length };
});
const walkOffset = a => a.w >= 6 ? a.w / 2 + 1.3 : a.w >= 4 ? a.w / 2 - .4 : rand(0, .7);
function pedTarget(q) { const p = pointOn(q.arc, q.s); return { x: p.x - p.uz * q.off, z: p.z + p.ux * q.off, ux: p.ux, uz: p.uz }; }
function inside(area) {
  for (let i = 0; i < 12; i++) {
    const a = pick(area.p), t = Math.random(), x = a[0] + (area.x - a[0]) * t, z = a[1] + (area.z - a[1]) * t;
    if (inPolygon(x, z, area.p)) return [x, z];
  }
  return null;
}
function spawnPed(q, p, anywhere) {
  const ok = (x, z) => Math.hypot(x - p.x, z - p.z) < 160 && (anywhere ? Math.hypot(x - p.x, z - p.z) > 4 : hidden(x, z, p, 45)) && !inSea(x, z);
  Object.assign(q, { on: false, area: null, cross: null, last: null, speed: rand(.8, 1.8), phase: rand(0, 6), height: rand(.85, 1.08), still: 0, deck: null,
    shirt: pick(SHIRT), trousers: pick(TROUSERS), skin: pick(SKIN), hairTint: pick(HAIR) });
  if (q.id % 4 === 0) { // some gather in parks, squares and on the beach
    const near = gathering.filter(a => Math.hypot(a.x - p.x, a.z - p.z) < 170 && (a.kind !== 'sand' || clock > 7 && clock < 19));
    for (let i = 0; i < 6 && near.length; i++) {
      const area = pick(near), at = inside(area);
      if (!at || !ok(...at)) continue;
      // join someone already standing there, to make little groups
      const friend = peds.find(o => o.on && o.area === area && o.still > 0 && Math.random() < .5);
      const [x, z] = friend ? [friend.x + rand(-1, 1), friend.z + rand(-1, 1)] : at;
      Object.assign(q, { on: true, area, x, z, tx: x, tz: z, a: rand(0, 6), still: rand(2, 30) });
      return;
    }
  }
  const spots = around(walkCells, p.x, p.z, 160);
  for (let i = 0; i < 25 && spots.length; i++) {
    const [arc, s] = pick(spots);
    Object.assign(q, { arc, s, off: walkOffset(arc) * (Math.random() < .5 ? 1 : -1) });
    const t = pedTarget(q);
    if (!ok(t.x, t.z)) continue;
    Object.assign(q, { on: true, x: t.x, z: t.z, a: Math.atan2(t.ux, t.uz) });
    return;
  }
}
function walkPed(q, dt, p) {
  let tx, tz, speed = q.speed;
  if (q.area) {
    if (q.still > 0) { q.still -= dt; speed = 0; }
    else if (Math.hypot(q.tx - q.x, q.tz - q.z) < .5) {
      q.still = rand(0, 1) < .5 ? rand(3, 20) : 0;
      const at = inside(q.area);
      if (at) { q.tx = at[0]; q.tz = at[1]; }
    }
    tx = q.tx; tz = q.tz;
  } else {
    if (q.cross) { // walking straight over a mapped crossing
      const c = q.cross;
      if (c.wait) {
        speed = 0;
        const t = pointOn(q.arc, q.s);
        const wide = Math.abs(c.to - q.off) / q.speed, z = q.last;
        c.wait = z.sig ? redLeft(z.sig, z.phase) < wide * .85 : vehicles.some(v => v.on && v.v > 1.5 && Math.hypot(v.x - t.x, v.z - t.z) < 22 && (t.x - v.x) * v.ux + (t.z - v.z) * v.uz > 0 && Math.abs((t.x - v.x) * -v.uz + (t.z - v.z) * v.ux) < q.arc.w / 2 + 2);
        if ((c.patience -= dt) < 0) q.cross = null;
      } else {
        q.off += Math.sign(c.to - q.off) * q.speed * dt;
        if (Math.abs(c.to - q.off) < .15) { q.off = c.to; q.cross = null; }
      }
    } else {
      q.s += q.speed * dt;
      if (q.arc.w >= 6) for (const c of crossingGrid.get(key(q.x, q.z)) || []) {
        if (c !== q.last && Math.hypot(c[0] - q.x, c[1] - q.z) < walkOffset(q.arc) + 1.2) {
          q.last = c;
          if (Math.random() < .35) q.cross = { to: -q.off, wait: true, patience: 45 };
        }
      }
    }
    if (q.s > q.arc.len) {
      const out = q.arc.to.out.filter(o => o !== q.arc.back && o.len > .5), old = pedTarget({ arc: q.arc, s: q.arc.len, off: q.off });
      q.arc = out.length ? pick(out) : q.arc.back || q.arc; q.s = 0;
      const off = walkOffset(q.arc), side = [off, -off].map(o => { const t = pedTarget({ arc: q.arc, s: 0, off: o }); return [Math.hypot(t.x - old.x, t.z - old.z), o]; }).sort((a, b) => a[0] - b[0]);
      q.off = side[0][1]; q.cross = null;
    }
    const t = pedTarget(q);
    tx = t.x; tz = t.z;
  }
  const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz);
  if (d > .02 && (speed || q.cross)) {
    const step = Math.min(d, (speed || q.speed) * 1.6 * dt);
    if (speed) { q.x += dx / d * step; q.z += dz / d * step; }
    const want = Math.atan2(dx, dz);
    q.a += Math.atan2(Math.sin(want - q.a), Math.cos(want - q.a)) * Math.min(1, dt * 6);
  }
  // step out of the player's way
  const px = q.x - p.x, pz = q.z - p.z, pd = Math.hypot(px, pz), room = driving ? (Math.abs(car.v) > 1 ? 4.5 : 2.4) : .9;
  if (pd < room && pd > .01) { q.x += px / pd * (room - pd) * Math.min(1, dt * 8); q.z += pz / pd * (room - pd) * Math.min(1, dt * 8); speed = 2.5; }
  q.moving = speed;
  if (speed) q.phase += dt * speed * 4.2;
  if ((tickCount + q.id) % 2) collide(q, .3);
}

/* ---------- update ---------- */
let stuckCount = 0; // vehicles taken away because they could not move, for testing
let accumulator = 0, lastPlayer = null, tickCount = 0;
const STEP_DT = 1 / 30;
function manage(p, anywhere) {
  const c = COUNTS[quality], f = population();
  const wantCars = Math.round(c.cars * f), wantPeds = Math.round(c.peds * f);
  while (vehicles.length < wantCars) vehicles.push({ on: false, id: vehicles.length });
  while (peds.length < wantPeds) peds.push({ on: false, id: peds.length });
  let budget = anywhere ? 500 : 6;
  vehicles.forEach((v, i) => {
    const d = v.on ? Math.hypot(v.x - p.x, v.z - p.z) : 0;
    const stuck = v.on && !v.dead && ((v.wait > 30 && hidden(v.x, v.z, p, 120)) || (v.wait > 70 && d > 90) || (v.wait > 120 && d > 40));
    const gone = v.on && (anywhere || v.dead || d > 480 || stuck || (i >= wantCars && hidden(v.x, v.z, p, 150)));
    if (stuck && !anywhere) stuckCount++;
    if (gone) { v.on = false; v.dead = false; leave(v); }
    if (!v.on && i < wantCars && budget > 0) { budget--; spawnVehicle(v, p, anywhere ? 30 : 110, anywhere); }
  });
  let walkers = anywhere ? 500 : 8;
  peds.forEach((q, i) => {
    if (q.on && (anywhere || Math.hypot(q.x - p.x, q.z - p.z) > 190 || (i >= wantPeds && hidden(q.x, q.z, p, 60)))) q.on = false;
    if (!q.on && i < wantPeds && walkers > 0) { walkers--; spawnPed(q, p, anywhere); }
  });
}
const busyNodes = [], busyArcs = [], busyRings = [], busyCrossings = [];
function tick(dt) {
  const p = me();
  cityTime += dt; tickCount++;
  obstacles = new Map();
  for (const n of busyNodes) n.near.length = 0;
  for (const a of busyArcs) a.cars.length = 0;
  for (const r of busyRings) { r.count = r.inside = 0; r.long = null; }
  busyRings.length = 0;
  busyNodes.length = busyArcs.length = 0;
  for (const c of busyCrossings) c.walkers = c.waiting = 0;
  busyCrossings.length = 0;
  for (const v of vehicles) if (v.on) {
    const t = TYPES[v.type], half = t.l / 2 - t.w / 2;
    // a few points along the body, so long vehicles block their whole length
    for (let s = -half; s <= half + .01; s += half ? half / Math.ceil(half / 1.5) : 1) addObstacle({ x: v.x + v.ux * s, z: v.z + v.uz * s, half: t.w / 2, long: t.w / 2, ref: v });
    v.arc.cars.push(v); busyArcs.push(v.arc);
    let ring = v.arc.ring; // also on its way in, or with its tail not yet well out
    for (const k of v.claims) ring = ring || k.ring;
    if (ring) ring.count++;
    for (let i = v.at - 1, back = v.s; !ring && i >= 0 && back < t.l * .85 + 5; back += v.path[i--].len) ring = v.path[i].ring;
    if (ring) { ring.inside++; if (v.v > .5) ring.movedAt = cityTime; if (isLong(v)) ring.long = v; busyRings.push(ring); }
    // tell the junctions ahead who is coming, and which way
    for (let i = v.at, base = -v.s - t.l * .15; i + 1 < v.path.length && base < 20 + v.v * 4; i++) {
      const a = v.path[i], n = a.to;
      base += a.len;
      if (controlled(n)) { if (!n.near.length) busyNodes.push(n); n.near.push({ v, a, c: link(v, i), line: base - a.line }); }
    }
  }
  for (const q of peds) if (q.on && q.cross && q.last) { q.last[q.cross.wait ? 'waiting' : 'walkers']++; busyCrossings.push(q.last); }
  for (const q of peds) if (q.on) addObstacle({ x: q.x, z: q.z, half: .5, long: .6, ref: q });
  addObstacle({ x: car.x, z: car.z, half: 1.05, long: 1.1, ref: car });
  for (const e of [-1.15, 1.15]) addObstacle({ x: car.x + Math.sin(car.a) * e, z: car.z + Math.cos(car.a) * e, half: 1.05, long: 1.1, ref: car });
  // where the player will be in a moment, for drivers whose way he is about to cross
  if (driving && Math.abs(car.v) > 3) for (const s of [.4, .8]) addObstacle({ x: car.x + Math.sin(car.a) * car.v * s, z: car.z + Math.cos(car.a) * car.v * s, half: 1.05, long: 1.3, ref: car, unless: sameWay });
  if (!driving) addObstacle({ x: man.x, z: man.z, half: .6, long: .7, ref: man });
  for (const v of vehicles) if (v.on) {
    const d = Math.hypot(v.x - p.x, v.z - p.z), every = d > 170 ? 3 : d > 100 ? 2 : 1; // distant traffic is simulated less often
    if ((tickCount + v.id) % every === 0) driveVehicle(v, dt * every);
  }
  for (const q of peds) if (q.on) walkPed(q, dt, p);
}
const sameWay = v => Math.abs(Math.sin(car.a) * v.ux + Math.cos(car.a) * v.uz) > .7;
/* the player's car bumps into traffic instead of passing through it */
function bump() {
  if (!driving) return;
  for (const v of vehicles) {
    if (!v.on || Math.abs(v.x - car.x) > 9 || Math.abs(v.z - car.z) > 9) continue;
    const t = TYPES[v.type], half = Math.max(0, t.l / 2 - t.w / 2), mass = t.l * t.w * 170;
    for (const e of [-1.2, 1.2]) {
      const x = car.x + Math.sin(car.a) * e, z = car.z + Math.cos(car.a) * e;
      const s = Math.max(-half, Math.min(half, (x - v.x) * v.ux + (z - v.z) * v.uz));
      const dx = x - v.x - v.ux * s, dz = z - v.z - v.uz * s, d = Math.hypot(dx, dz), room = t.w / 2 + 1.05;
      if (d >= room || d < .01) continue;
      const nx = dx / d, nz = dz / d;
      car.x += nx * (room - d); car.z += nz * (room - d);
      const hit = pushCar(nx, nz, e, v.ux * v.v, v.uz * v.v, mass); // m/s the blow gave to the other vehicle
      if (!hit) continue;
      v.v = Math.max(0, Math.min(25, v.v - hit * (nx * v.ux + nz * v.uz)));
      v.lat = Math.max(-.6, Math.min(.6, v.lat - hit * .12 * (nx * -v.uz + nz * v.ux)));
      if (hit > 1.2) v.stun = Math.max(v.stun, Math.min(6, 1.5 + hit * .5));
    }
  }
}
function updateTraffic(dt) {
  const p = me();
  const jumped = !lastPlayer || Math.hypot(p.x - lastPlayer.x, p.z - lastPlayer.z) > 150;
  lastPlayer = { x: p.x, z: p.z };
  manage(p, jumped);
  accumulator = Math.min(accumulator + dt, .2);
  while (accumulator >= STEP_DT) { accumulator -= STEP_DT; tick(STEP_DT); }
  bump();
  draw(p);
}

/* ---------- drawing ---------- */
const lampTint = new THREE.Color(), brakeOn = lin(0xff2a1a), tailDim = lin(0x6a0d08), tailDay = lin(0x8a1a14), headDay = lin(0xc9c9bd), headNight = lin(0xfff6c8);
const LIGHT_ON = [lin(0x2dff6a), lin(0xffb400), lin(0xff2a1a)], LIGHT_OFF = [lin(0x0b2a14), lin(0x2e2204), lin(0x2e0806)];
function draw(p) {
  const counts = {};
  let nb = 0, nl = 0;
  const night = darkness > .3, blinkOn = cityTime % .7 < .35;
  for (const v of vehicles) if (v.on) {
    const t = TYPES[v.type], i = counts[v.type] || 0; counts[v.type] = i + 1;
    v.y = heightFor(v) + (v.deck ? 0 : .11); // the asphalt lies a little above the ground
    const ry = Math.atan2(v.ux, v.uz);
    for (const m of Object.values(t.meshes)) setAt(m, i, v.x, v.y, v.z, ry);
    t.meshes.body.setColorAt(i, v.tint);
    t.meshes.head.setColorAt(i, night ? headNight : headDay);
    t.meshes.tail.setColorAt(i, v.braking ? brakeOn : night ? tailDim.clone().multiplyScalar(4) : tailDay);
    if (night) setAt(beams, nl++, v.x + v.ux * (t.l / 2 - 2.2), v.y, v.z + v.uz * (t.l / 2 - 2.2), ry);
    if (blinkOn && (v.blink || v.stun > 0)) for (const side of v.stun > 0 ? [-1, 1] : [v.blink]) for (const end of [-1, 1]) { // +1 is the driver's right
      const x = v.x + v.ux * end * t.l / 2 - v.uz * side * (t.w / 2 - .08), z = v.z + v.uz * end * t.l / 2 + v.ux * side * (t.w / 2 - .08);
      setAt(blinkers, nb++, x, v.y + .95, z, ry);
    }
  }
  for (const [name, t] of Object.entries(TYPES)) for (const m of Object.values(t.meshes)) commit(m, counts[name] || 0);
  commit(blinkers, nb); commit(beams, nl);

  let n = 0;
  for (const q of peds) if (q.on) {
    const y = heightFor(q), swing = q.moving ? Math.sin(q.phase) * .55 : 0, h = q.height;
    const rx = Math.cos(q.a), rz = -Math.sin(q.a);
    for (const m of ['torso', 'head', 'hair']) setAt(pedLayers[m], n, q.x, y, q.z, q.a, 0, h);
    setAt(pedLayers.legL, n, q.x - rx * .11, y + .82 * h, q.z - rz * .11, q.a, swing, h);
    setAt(pedLayers.legR, n, q.x + rx * .11, y + .82 * h, q.z + rz * .11, q.a, -swing, h);
    pedLayers.torso.setColorAt(n, q.shirt); pedLayers.head.setColorAt(n, q.skin); pedLayers.hair.setColorAt(n, q.hairTint);
    pedLayers.legL.setColorAt(n, q.trousers); pedLayers.legR.setColorAt(n, q.trousers);
    n++;
  }
  for (const m of Object.values(pedLayers)) commit(m, n);

  let poles = 0, lamps = 0, bars = 0;
  for (const node of signals) {
    if (Math.abs(node.x - p.x) > 260 || Math.abs(node.z - p.z) > 260) continue;
    for (const a of node.approaches) {
      if (poles >= 160) break;
      const y = surfaceY(a.x, a.z), state = lightState(a.node, a.phase);
      for (const [x, by, z, wide] of a.bar) if (bars < 900) { dummy4.position.set(x, by, z); dummy4.rotation.set(0, a.ry, 0); dummy4.scale.set(wide, 1, 1); dummy4.updateMatrix(); stopBars.setMatrixAt(bars++, dummy4.matrix); }
      setAt(lightPoles, poles++, a.x, y, a.z, a.ry);
      [[2, 4.45], [1, 4.1], [0, 3.75]].forEach(([s, h]) => {
        setAt(lightLamps, lamps, a.x + Math.sin(a.ry) * .2, y + h, a.z + Math.cos(a.ry) * .2, a.ry);
        lightLamps.setColorAt(lamps++, state === s || (state === 3 && s) ? LIGHT_ON[s] : LIGHT_OFF[s]);
      });
    }
  }
  commit(stopBars, bars); commit(lightPoles, poles); commit(lightLamps, lamps);
}
