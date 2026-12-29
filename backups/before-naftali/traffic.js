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
  const node = p => nodes.get(vkey(p)) || nodes.set(vkey(p), { x: p[0], z: p[1], out: [], arms: 0, maxW: 0, holder: null, held: 0, near: [] }).get(vkey(p));
  const arcs = [];
  const make = (pts, r, dir) => {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const arc = { pts, cum, len: cum[cum.length - 1], w: r.w, flags: r.flags, round: !!(r.flags & 32), oneway: !!(r.flags & 1), index: r.index, dir,
      from: node(pts[0]), to: node(pts[pts.length - 1]), routes: ((M.bus || {})[r.index] || [[], []])[dir > 0 ? 0 : 1] };
    arc.from.out.push(arc); arcs.push(arc);
    return arc;
  };
  for (const r of list) {
    let start = 0;
    for (let i = 1; i < r.pts.length; i++) if (i === r.pts.length - 1 || uses.get(vkey(r.pts[i])) > 1) {
      const pts = r.pts.slice(start, i + 1); start = i;
      const a = make(pts, r, 1);
      if (!a.len) continue;
      for (const n of [a.from, a.to]) { n.arms++; n.maxW = Math.max(n.maxW, r.w); }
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
function pointOn(a, s) {
  let i = 1;
  while (i < a.pts.length - 1 && a.cum[i] < s) i++;
  const p = a.pts[i - 1], q = a.pts[i], L = a.cum[i] - a.cum[i - 1] || 1, t = (s - a.cum[i - 1]) / L;
  return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, ux: (q[0] - p[0]) / L, uz: (q[1] - p[1]) / L };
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
const signals = [];
for (const s of points(M.signals)) {
  let best = null, bd = 1e9;
  for (const n of roadNet.nodes.values()) {
    const d = Math.hypot(n.x - s[0], n.z - s[1]), score = d + (n.arms >= 3 ? 0 : 25);
    if (d < (n.arms >= 3 ? 35 : 13) && score < bd) { bd = score; best = n; }
  }
  if (best && !best.signal) { best.signal = { offset: Math.abs(best.x * 7 + best.z * 3) % 32, approaches: [] }; signals.push(best); }
}
const heading = (a, end) => { const p = a.pts[end ? a.pts.length - 2 : 0], q = a.pts[end ? a.pts.length - 1 : 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
const stopBack = n => n.maxW / 2 + 2;
for (const a of roadNet.arcs) {
  const n = a.to;
  if (!n.signal) continue;
  const [ux, uz] = heading(a, true);
  if (!n.signal.axis) n.signal.axis = [ux, uz];
  a.phase = Math.abs(ux * n.signal.axis[0] + uz * n.signal.axis[1]) > .707 ? 0 : 1;
  const p = pointOn(a, Math.max(0, a.len - stopBack(n))), off = a.w / 2 + .9;
  n.signal.approaches.push({ x: p.x - uz * off, z: p.z + ux * off, ry: Math.atan2(-ux, -uz), phase: a.phase });
}
let cityTime = 0;
function lightState(n, phase) { // 0 green, 1 yellow, 2 red
  const t = (cityTime + n.signal.offset + (phase ? 16 : 0)) % 32;
  return t < 13 ? 0 : t < 16 ? 1 : 2;
}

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
const TYPES = {
  car: { l: 4.4, w: 1.8, cruise: 13, colours: [W, 0xbfc3c7, 0x333a45, 0x8d1f24, 0x1f4f7a, 0x2a6f5f],
    body: [[B(1.8, .6, 4.4), W, 0, .75], [B(1.7, .08, 2), W, 0, 1.62, -.3]],
    trim: [[B(1.68, .55, 2.3), GLASS, 0, 1.31, -.3], ...wheels(1.8, [-1.4, 1.4], .34)] },
  suv: { l: 4.7, w: 1.95, cruise: 13, colours: [W, 0x222428, 0x6d737a, 0x7a1d22, 0x23395d],
    body: [[B(1.95, .75, 4.7), W, 0, .95], [B(1.86, .1, 2.8), W, 0, 1.97, -.6]],
    trim: [[B(1.84, .65, 2.9), GLASS, 0, 1.6, -.6], ...wheels(1.95, [-1.5, 1.5], .42)] },
  taxi: { l: 4.5, w: 1.8, cruise: 13, colours: [W],
    body: [[B(1.8, .6, 4.5), W, 0, .75], [B(1.7, .08, 2), W, 0, 1.62, -.3]],
    trim: [[B(1.68, .55, 2.3), GLASS, 0, 1.31, -.3], [B(.7, .24, .3), 0xffc400, 0, 1.78, -.3], ...wheels(1.8, [-1.45, 1.45], .34)] },
  van: { l: 5.2, w: 2, cruise: 12, colours: [W, W, 0xbfc3c7, 0x2d4a6b],
    body: [[B(2, 1.55, 4.1), W, 0, 1.3, -.55], [B(2, .8, 1.1), W, 0, .92, 2.05]],
    trim: [[B(1.9, .65, .12), GLASS, 0, 1.7, 1.52], [B(2.03, .55, 1), GLASS, 0, 1.7, .9], ...wheels(2, [-1.7, 1.7], .38)] },
  delivery: { l: 6.4, w: 2.2, cruise: 11, colours: [W, 0xd9a520, 0x2f6b4a, 0xc0392b],
    body: [[B(2.2, 2.1, 4.3), W, 0, 1.85, -1], [B(2.05, 1.2, 1.6), W, 0, 1.2, 2.35]],
    trim: [[B(1.95, .6, 1.2), GLASS, 0, 2, 2.4], [B(1.8, .3, 6.2), 0x2a2c2e, 0, .7], ...wheels(2.2, [-2.2, 2.2], .45)] },
  bus: { l: 12, w: 2.55, cruise: 10, colours: [0x1f9a50, 0x1f9a50, 0x2766b0, 0xe8e8e8],
    body: [[B(2.55, 1.2, 12), W, 0, 1.05], [B(2.55, .35, 12), W, 0, 2.95]],
    trim: [[B(2.5, 1.15, 11.8), GLASS, 0, 2.2], [B(2.57, 1.9, .9), 0x1b242c, 0, 1.4, 4.6], ...wheels(2.55, [-3.8, 3.8], .52)] },
  truck: { l: 9, w: 2.5, cruise: 10, colours: [0xc0392b, 0x2766b0, W, 0xd9a520],
    body: [[B(2.4, 2, 2.1), W, 0, 1.75, 3.4]],
    trim: [[B(2.3, .8, .12), GLASS, 0, 2.2, 4.45], [B(2.5, 2.4, 6.2), 0xd8d8d4, 0, 2.3, -1.1], [B(1.6, .4, 8.6), 0x2a2c2e, 0, .85], ...wheels(2.5, [-3.3, -1.9, 3.4], .55)] },
  moto: { l: 2.1, w: .7, cruise: 14, colours: [0x222428, 0x8d1f24, 0x1f4f7a],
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
const dummy4 = new THREE.Object3D();
dummy4.rotation.order = 'YXZ';
function setAt(mesh, i, x, y, z, ry, rx = 0, sy = 1) {
  dummy4.position.set(x, y, z); dummy4.rotation.set(rx, ry, 0); dummy4.scale.set(1, sy, 1); dummy4.updateMatrix();
  mesh.setMatrixAt(i, dummy4.matrix);
}
function commit(mesh, n) {
  mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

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
  const out = arc.to.out.filter(o => o !== arc.back && o.len > .5);
  if (!out.length) return arc.back || null;
  if (v.route !== null) {
    const same = out.find(o => o.routes.includes(v.route));
    if (same) return same;
    v.route = null;
  }
  // drivers mostly keep to the bigger streets
  const weights = out.map(o => o.w * o.w * (v.type === 'bus' || v.type === 'truck' ? (o.w >= 9 ? 4 : 1) : 1));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return out.find((o, i) => (r -= weights[i]) <= 0) || out[0];
}
const lanes = a => a.oneway ? (a.w >= 9 ? [-a.w / 4, a.w / 4] : [0]) : (a.w >= 11 ? [a.w * .125, a.w * .375] : [a.w * .24]);
const laneOf = (v, a) => { const l = lanes(a); return l[v.type === 'bus' || v.type === 'truck' ? l.length - 1 : Math.min(v.lane, l.length - 1)]; };
function trackPoint(v, s) { // a point on the vehicle's path, s metres along the current arc (may be negative)
  let a = v.arc;
  if (s < 0 && v.prev) { a = v.prev; s += a.len; }
  const p = pointOn(a, Math.max(0, s));
  if (s < 0) { p.x += p.ux * s; p.z += p.uz * s; }
  let off = laneOf(v, a);
  if (v.shift > 0 && a === v.arc) { const l = lanes(a); off += ((l[v.from] ?? off) - off) * Math.min(1, v.shift / 2); }
  p.x -= p.uz * off; p.z += p.ux * off;
  return p;
}
function posture(v) {
  const t = TYPES[v.type], f = trackPoint(v, v.s), r = trackPoint(v, v.s - t.l * .7);
  const dx = f.x - r.x, dz = f.z - r.z, L = Math.hypot(dx, dz) || 1;
  v.ux = L > .2 ? dx / L : f.ux; v.uz = L > .2 ? dz / L : f.uz;
  v.x = f.x - v.ux * t.l * .35; v.z = f.z - v.uz * t.l * .35;
}
function spawnVehicle(v, p, near, anywhere) {
  const spots = around(roadCells, p.x, p.z, 340);
  for (let tries = 0; tries < 30 && spots.length; tries++) {
    const [arc, s] = pick(spots);
    if (Math.random() * 169 > arc.w * arc.w) continue; // wide roads carry more traffic
    const q = pointOn(arc, s), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d > 380 || (anywhere ? d < near : !hidden(q.x, q.z, p, near))) continue;
    if (vehicles.some(o => o !== v && o.on && Math.hypot(o.x - q.x, o.z - q.z) < 24)) continue;
    let type = typeFor(arc, q.x, q.z), route = null;
    const routed = arc.routes.length > 0;
    if (routed && vehicles.filter(o => o.on && o.type === 'bus').length < 6 && Math.random() < .35) { type = 'bus'; route = pick(arc.routes); }
    Object.assign(v, { on: true, arc, s, prev: null, type, route, lane: Math.random() * 2 | 0, from: 0, shift: 0, v: 8, wait: 0, stop: 0, lastStop: null, deck: null, change: rand(4, 14), blink: 0, pace: rand(.85, 1.15) });
    v.tint = pick(TYPES[type].tints);
    v.next = chooseNext(v, arc);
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
function gapAhead(v, reach) {
  const t = TYPES[v.type], fx = v.x + v.ux * t.l / 2, fz = v.z + v.uz * t.l / 2;
  let gap = 1e9, who = null;
  for (let i = Math.floor((fx - reach) / 20); i <= Math.floor((fx + reach) / 20); i++)
    for (let j = Math.floor((fz - reach) / 20); j <= Math.floor((fz + reach) / 20); j++)
      for (const o of obstacles.get(i * 10000 + j) || []) {
        if (o.ref === v) continue;
        if (v.wait > 6 && o.ref.speed && !o.ref.cross) continue;
        if (o.ref.arc && o.ref.ux * v.ux + o.ref.uz * v.uz < -.5) continue; // oncoming cars keep to their own lane
        const dx = o.x - fx, dz = o.z - fz, ahead = dx * v.ux + dz * v.uz, lat = Math.abs(dx * -v.uz + dz * v.ux);
        if (ahead < -1 || ahead > reach || lat > t.w / 2 + o.half + .25) continue;
        if (o.ref.arc && o.ref.ux * v.ux + o.ref.uz * v.uz > .7) {
          const d = (o.ref.x - v.x) * v.ux + (o.ref.z - v.z) * v.uz;
          if (d < .5 && (d < -.5 || o.ref.id > v.id)) continue;
        }
        const g = ahead - o.long;
        if (g < gap) { gap = g; who = o.ref; }
      }
  return [gap, who];
}

function driveVehicle(v, dt) {
  const t = TYPES[v.type], n = v.arc.to, toEnd = v.arc.len - v.s;
  let limit = t.cruise * v.pace * (v.arc.w >= 11 ? 1.2 : v.arc.w < 7 ? .6 : .85);
  if (v.arc.round) limit = Math.min(limit, 7);
  const brakeTo = (dist, speed = 0) => { limit = Math.min(limit, Math.sqrt(speed * speed + 2 * 3.5 * Math.max(0, dist))); };
  const [hx, hz] = v.next ? heading(v.next, false) : [v.ux, v.uz];
  const turn = v.ux * hz - v.uz * hx, straight = v.ux * hx + v.uz * hz;
  if (n.arms >= 3 || straight < .8) brakeTo(toEnd - stopBack(n), straight < .8 ? 4.5 : 9);

  // junction rules: lights, roundabout entry, or one car at a time with priority to the wider road
  const toLine = toEnd - stopBack(n);
  let red = false;
  if (n.signal) {
    const s = lightState(n, v.arc.phase);
    if (s && toLine > -1 && (s === 2 || toLine > v.v * v.v / 8)) { red = true; brakeTo(toLine); }
  } else if (v.next && v.next.round && !v.arc.round) {
    if (v.wait < 10 && toLine > -1 && toLine < 20 && n.near.some(o => o !== v && o.on && o.arc.round && Math.hypot(o.x - n.x, o.z - n.z) < 16)) brakeTo(toLine);
  } else if (n.arms >= 3 && !v.arc.round && toLine < 14 && v.wait < 5) { // after a long wait a driver goes anyway
    if (n.holder && (!n.holder.on || n.holder.node !== n || cityTime - n.held > 5)) n.holder = null;
    const major = v.arc.w < n.maxW && n.near.some(o => o !== v && o.on && o.arc.to === n && o.arc.w > v.arc.w && o.v > 2 && o.arc.len - o.s < 30);
    const free = !n.holder || n.holder === v || n.holder.arc === v.arc || n.holder.arc === v.arc.back;
    if (free && !major) { if (n.holder !== v) { n.holder = v; n.held = cityTime; } v.node = n; }
    else if (toLine > -1) brakeTo(toLine);
  }

  const [gap, who] = gapAhead(v, 8 + v.v * 2);
  const crossed = who && who.on && who.v < .5 && Math.abs(v.ux * who.ux + v.uz * who.uz) < .8; // not simply a queue
  const ignore = v.wait > 6 && crossed && who.id > v.id; // untangle two cars waiting for each other
  if (!ignore) brakeTo(gap - 2);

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

  if (who === car && gap < 8 && v.v < 1 && v.shift <= 0 && lanes(v.arc).length > 1 && v.type !== 'bus') {
    const l = lanes(v.arc), from = Math.min(v.lane, l.length - 1), off = l[1 - from] - laneOf(v, v.arc), x = v.x - v.uz * off, z = v.z + v.ux * off;
    if (!vehicles.some(o => o !== v && o.on && Math.hypot(o.x - x, o.z - z) < 8)) { v.from = from; v.lane = 1 - from; v.shift = 2.5; v.v = 3; }
  }

  v.v = v.v < limit ? Math.min(limit, v.v + 2.5 * dt) : Math.max(limit, v.v - 9 * dt);
  v.braking = limit < v.v - .1 || v.v < .3;
  // queueing behind a red light is not being stuck
  v.held = red || (v.v < .3 && !!who && !!who.held && gap < 6);
  v.wait = v.v < .3 && !v.held && v.stop <= 0 ? v.wait + dt : 0;

  // indicators for turns and lane changes
  v.blink = (toEnd < 35 && Math.abs(turn) > .5 && straight < .8) ? Math.sign(turn) : 0;
  if (v.shift > 0) { v.shift -= dt; const l = lanes(v.arc); v.blink = Math.sign(laneOf(v, v.arc) - (l[v.from] ?? 0)) || v.blink; }
  else if ((v.change -= dt) < 0) {
    v.change = rand(8, 20);
    const l = lanes(v.arc), to = 1 - Math.min(v.lane, l.length - 1);
    if (l.length > 1 && v.type !== 'bus' && v.type !== 'truck' && toEnd > 45 && v.v > 5) {
      const off = l[to] - laneOf(v, v.arc), x = v.x - v.uz * off, z = v.z + v.ux * off;
      if (!vehicles.some(o => o !== v && o.on && Math.hypot(o.x - x, o.z - z) < 14)) { v.from = Math.min(v.lane, l.length - 1); v.lane = to; v.shift = 3; }
    }
  }

  v.s += v.v * dt;
  if (v.s > v.arc.len) {
    if (!v.next) { v.dead = true; return; }
    v.s -= v.arc.len; v.prev = v.arc; v.arc = v.next; v.shift = 0;
    v.next = chooseNext(v, v.arc);
  }
  if (v.node && v.arc.from === v.node && v.s > stopBack(v.node) + t.l) { if (v.node.holder === v) v.node.holder = null; v.node = null; }
  posture(v);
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
const crossingGrid = new Map();
for (const c of points(M.crossings)) (crossingGrid.get(key(...c)) || crossingGrid.set(key(...c), []).get(key(...c))).push(c);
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
        c.wait = vehicles.some(v => v.on && v.v > 1.5 && Math.hypot(v.x - t.x, v.z - t.z) < 22 && (t.x - v.x) * v.ux + (t.z - v.z) * v.uz > 0);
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
          if (Math.random() < .35) q.cross = { to: -q.off, wait: true, patience: 25 };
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
  collide(q, .3);
}

/* ---------- update ---------- */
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
    const gone = v.on && (anywhere || v.dead || d > 480 || (v.wait > 20 && hidden(v.x, v.z, p, 120)) || (v.wait > 40 && d > 60) || (v.wait > 90 && d > 25) || (v.wait > 25 && v.arc.round && d > 35) || (i >= wantCars && hidden(v.x, v.z, p, 150)));
    if (gone) { v.on = false; v.dead = false; }
    if (!v.on && i < wantCars && budget > 0) { budget--; spawnVehicle(v, p, anywhere ? 30 : 110, anywhere); }
  });
  let walkers = anywhere ? 500 : 8;
  peds.forEach((q, i) => {
    if (q.on && (anywhere || Math.hypot(q.x - p.x, q.z - p.z) > 190 || (i >= wantPeds && hidden(q.x, q.z, p, 60)))) q.on = false;
    if (!q.on && i < wantPeds && walkers > 0) { walkers--; spawnPed(q, p, anywhere); }
  });
}
function tick(dt) {
  const p = me();
  cityTime += dt; tickCount++;
  obstacles = new Map();
  for (const n of roadNet.nodes.values()) if (n.near.length) n.near.length = 0;
  for (const v of vehicles) if (v.on) {
    const t = TYPES[v.type], half = t.l / 2 - t.w / 2;
    // a few points along the body, so long vehicles block their whole length
    for (let s = -half; s <= half + .01; s += half ? half / Math.ceil(half / 1.5) : 1) addObstacle({ x: v.x + v.ux * s, z: v.z + v.uz * s, half: t.w / 2, long: t.w / 2, ref: v });
    v.arc.to.near.push(v);
    if (v.s < 16) v.arc.from.near.push(v);
  }
  for (const q of peds) if (q.on) addObstacle({ x: q.x, z: q.z, half: .5, long: .6, ref: q });
  addObstacle({ x: car.x, z: car.z, half: 1.1, long: 2.2, ref: car });
  if (!driving) addObstacle({ x: man.x, z: man.z, half: .6, long: .7, ref: man });
  for (const v of vehicles) if (v.on) {
    const far = Math.hypot(v.x - p.x, v.z - p.z) > 220; // distant traffic is simulated less often
    if (!far) driveVehicle(v, dt);
    else if ((tickCount + v.id) % 3 === 0) driveVehicle(v, dt * 3);
  }
  for (const q of peds) if (q.on) walkPed(q, dt, p);
}
/* the player's car bumps into traffic instead of passing through it */
function bump() {
  if (!driving) return;
  for (const v of vehicles) {
    if (!v.on || Math.abs(v.x - car.x) > 9 || Math.abs(v.z - car.z) > 9) continue;
    const t = TYPES[v.type], half = Math.max(0, t.l / 2 - t.w / 2);
    for (const e of [-1.2, 1.2]) {
      const x = car.x + Math.sin(car.a) * e, z = car.z + Math.cos(car.a) * e;
      const s = Math.max(-half, Math.min(half, (x - v.x) * v.ux + (z - v.z) * v.uz));
      const dx = x - v.x - v.ux * s, dz = z - v.z - v.uz * s, d = Math.hypot(dx, dz), room = t.w / 2 + 1.05;
      if (d < room && d > .01) { car.x += dx / d * (room - d); car.z += dz / d * (room - d); car.v *= .9; v.v *= .8; }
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
    v.y = heightFor(v);
    const ry = Math.atan2(v.ux, v.uz);
    for (const m of Object.values(t.meshes)) setAt(m, i, v.x, v.y, v.z, ry);
    t.meshes.body.setColorAt(i, v.tint);
    t.meshes.head.setColorAt(i, night ? headNight : headDay);
    t.meshes.tail.setColorAt(i, v.braking ? brakeOn : night ? tailDim.clone().multiplyScalar(4) : tailDay);
    if (night) setAt(beams, nl++, v.x + v.ux * (t.l / 2 - 2.2), v.y, v.z + v.uz * (t.l / 2 - 2.2), ry);
    if (v.blink && blinkOn) for (const end of [-1, 1]) { // +1 is the driver's right
      const x = v.x + v.ux * end * t.l / 2 - v.uz * v.blink * (t.w / 2 - .08), z = v.z + v.uz * end * t.l / 2 + v.ux * v.blink * (t.w / 2 - .08);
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

  let poles = 0, lamps = 0;
  for (const node of signals) {
    if (Math.abs(node.x - p.x) > 260 || Math.abs(node.z - p.z) > 260) continue;
    for (const a of node.signal.approaches) {
      if (poles >= 160) break;
      const y = surfaceY(a.x, a.z), state = lightState(node, a.phase);
      setAt(lightPoles, poles++, a.x, y, a.z, a.ry);
      [[2, 4.45], [1, 4.1], [0, 3.75]].forEach(([s, h]) => {
        setAt(lightLamps, lamps, a.x + Math.sin(a.ry) * .2, y + h, a.z + Math.cos(a.ry) * .2, a.ry);
        lightLamps.setColorAt(lamps++, state === s ? LIGHT_ON[s] : LIGHT_OFF[s]);
      });
    }
  }
  commit(lightPoles, poles); commit(lightLamps, lamps);
}
