'use strict';

/* ---------- entities ---------- */
function box(w, h, d, c, x = 0, y = 0, z = 0) {
  const glass = c === 0x22333f, tyre = c === 0x111111;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({
    color: lin(c), envMap: ENV.day, roughness: glass ? .05 : tyre ? .95 : .32, metalness: glass ? .8 : tyre ? 0 : .45
  }));
  envMaterials.add(m.material);
  if (c === 0xfff6b0 || c === 0xcc2222) { m.material.emissive = lin(c); m.material.emissiveIntensity = 0; }
  m.castShadow = true; m.position.set(x, y, z); return m;
}
function makeCar(c) {
  const g = new THREE.Group();
  g.add(box(2.1, .8, 4.4, c, 0, .85, 0), box(1.9, .7, 2.2, 0x22333f, 0, 1.6, -.3), box(1.95, .12, 2, c, 0, 2, -.3));
  for (const x of [-1, 1]) for (const z of [-1.45, 1.45]) g.add(box(.4, .8, .8, 0x111111, x, .42, z));
  for (const x of [-.65, .65]) g.add(box(.4, .2, .1, 0xfff6b0, x, .9, 2.21), box(.4, .2, .1, 0xcc2222, x, .9, -2.21));
  const lamps = hex => g.children.filter(m => m.material.color.equals(lin(hex))).map(m => m.material);
  g.userData = { head: lamps(0xfff6b0), tail: lamps(0xcc2222) };
  vehicleLights(g);
  scene.add(g); return g;
}
const car = { mesh: makeCar(0xe63946), x: 0, z: 0, a: 0, v: 0 };
const man = { mesh: new THREE.Group(), x: 0, z: 0, a: 0 };
man.mesh.add(box(.6, .8, .35, 0x1d6fd1, 0, 1.15, 0), box(.4, .4, .4, 0xf2c099, 0, 1.8, 0), box(.22, .75, .25, 0x222222, -.17, .38, 0), box(.22, .75, .25, 0x222222, .17, .38, 0));
man.mesh.visible = false; scene.add(man.mesh);
let driving = true;
const me = () => driving ? car : man;

const mainRoads = driveable.filter(r => r.w >= 7);
function nearestRoad(x, z, minW = 6) {
  let best = null, bd = 1e18;
  for (const r of driveable) {
    if (r.w < minW) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const p = r.pts[i - 1], q = r.pts[i];
      const s = segPoint(x, z, p, q), d = (s[0] - x) ** 2 + (s[1] - z) ** 2;
      if (d < bd) { bd = d; best = { x: s[0], z: s[1], a: Math.atan2(q[0] - p[0], q[1] - p[1]), d: Math.sqrt(d) }; }
    }
  }
  return best;
}
function segPoint(x, z, p, q) {
  const dx = q[0] - p[0], dz = q[1] - p[1];
  const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1)));
  return [p[0] + dx * t, p[1] + dz * t];
}
function teleport(x, z) {
  const r = nearestRoad(x, z);
  Object.assign(car, { x: r.x, z: r.z, a: r.a, v: 0 });
  driving = true; man.mesh.visible = false;
  car.deck = man.deck = null; car.y = heightFor(car);
  camPos = null;
}

function collide(o, radius) {
  let hit = false;
  const cx = Math.floor(o.x / CELL), cz = Math.floor(o.z / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
    for (const [p, q] of walls.get((cx + i) + ',' + (cz + j)) || []) {
      const s = segPoint(o.x, o.z, p, q), dx = o.x - s[0], dz = o.z - s[1], d = Math.hypot(dx, dz);
      if (d < radius && d > 1e-4) { o.x += dx / d * (radius - d); o.z += dz / d * (radius - d); hit = true; }
    }
  return hit;
}

/* the sea is solid, except where a road or breakwater runs over it */
const seaPoly = coast.concat([[-12000, coast[coast.length - 1][1]], [-12000, coast[0][1]]]);
function inSea(x, z) {
  let inside = false;
  for (let i = 0, j = seaPoly.length - 1; i < seaPoly.length; j = i++) {
    const a = seaPoly[i], b = seaPoly[j];
    if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) inside = !inside;
  }
  if (!inside) return false;
  return !(roadGrid.get(key(x, z)) || []).some(s => {
    const q = segPoint(x, z, s.p, s.q);
    return Math.hypot(q[0] - x, q[1] - z) < s.w / 2 + 1;
  });
}

/* traffic */
const traffic = [];
function spawnTraffic(t) {
  const p = me();
  let r, i, tries = 0;
  do { r = pick(mainRoads); i = Math.random() * (r.pts.length - 1) | 0; }
  while (++tries < 300 && (Math.abs(Math.hypot(r.pts[i][0] - p.x, r.pts[i][1] - p.z) - 250) > 180));
  const dir = r.oneway || i === 0 || Math.random() < .5 ? 1 : -1;
  Object.assign(t, { r, i: dir === 1 ? i : Math.max(1, i), dir, d: 0, v: rand(8, 14), deck: null });
}
for (let i = 0; i < 30; i++) traffic.push({ mesh: makeCar(pick([0xffffff, 0x333a45, 0x2a9d8f, 0xf4a261, 0x457b9d, 0xbfc3c7])) });
function updateTraffic(dt) {
  const p = me();
  for (const t of traffic) {
    const a = t.r.pts[t.i], b = t.r.pts[t.i + t.dir];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || .01;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    const lane = t.r.oneway ? 0 : t.r.w * .22;
    const x = a[0] + ux * t.d - uz * lane, z = a[1] + uz * t.d + ux * lane;
    const ahead = (p.x - x) * ux + (p.z - z) * uz, side = Math.abs((p.x - x) * -uz + (p.z - z) * ux);
    if (!(ahead > 0 && ahead < 9 && side < 2.5)) t.d += t.v * dt;
    while (t.d > L) {
      t.d -= L; t.i += t.dir;
      if (t.i + t.dir < 0 || t.i + t.dir >= t.r.pts.length) {
        if (t.r.oneway) spawnTraffic(t); else t.dir *= -1;
        t.d = 0; break;
      }
    }
    t.x = x; t.z = z;
    t.mesh.position.set(x, heightFor(t), z); t.mesh.rotation.y = Math.atan2(ux, uz);
    if (driving) {
      const dx = car.x - x, dz = car.z - z, d = Math.hypot(dx, dz);
      if (d < 3 && d > .01) { car.x += dx / d * (3 - d); car.z += dz / d * (3 - d); car.v *= .6; }
    }
    if (Math.hypot(x - p.x, z - p.z) > 600) spawnTraffic(t);
  }
}

/* coins */
const coins = [];
const coinGeo = new THREE.CylinderGeometry(1.1, 1.1, .25, 18).rotateX(Math.PI / 2);
const coinMat = new THREE.MeshStandardMaterial({ color: lin(0xffc400), emissive: lin(0x664400), metalness: .9, roughness: .25, envMap: ENV.day });
for (let i = 0; i < 350; i++) {
  const r = pick(driveable.filter(d => !(d.flags & 6))), p = pick(r.pts);
  const m = new THREE.Mesh(coinGeo, coinMat); m.position.set(p[0], surfaceY(p[0], p[1]) + 1.4, p[1]); scene.add(m); coins.push(m);
}

/* ---------- missions & places ---------- */
let save = { money: 0, done: 0, found: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem('ashdod-save'))); } catch (e) { /* no saved game */ }
const found = new Set(save.found);
const persist = () => { save.found = [...found]; try { localStorage.setItem('ashdod-save', JSON.stringify(save)); } catch (e) { /* storage blocked */ } };
const places = M.pois.map(([name, x, z]) => ({ name, x, z }));
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 160, 20, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x39ff88, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false, fog: false }));
scene.add(beacon);
let mission;
function newMission() {
  const p = me();
  const near = places.filter(q => { const d = Math.hypot(q.x - p.x, q.z - p.z); return d > 300 && d < 2500; });
  const t = pick(near.length ? near : places), r = nearestRoad(t.x, t.z);
  const dist = Math.hypot(r.x - p.x, r.z - p.z);
  mission = { name: t.name, x: r.x, z: r.z, time: 30 + dist / 8, reward: 50 + Math.round(dist / 10) };
  beacon.position.set(r.x, surfaceY(r.x, r.z) + 80, r.z);
}
let toastTimer;
function toast(s) {
  $('toast').textContent = s; $('toast').style.opacity = 1;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').style.opacity = 0, 2200);
}

/* ---------- input ---------- */
const keys = {};
let camMode = 0, mapOpen = false, started = false, camPos = null;
function action(code) {
  if (!started) return;
  if (code === 'KeyM') toggleMap();
  if (mapOpen) return;
  if (code === 'KeyF' || code === 'KeyE') {
    if (driving && Math.abs(car.v) < 3) {
      driving = false; man.x = car.x + Math.cos(car.a) * 2.4; man.z = car.z - Math.sin(car.a) * 2.4; man.a = car.a;
      man.mesh.visible = true; car.v = 0; man.deck = car.deck; man.y = car.y;
    } else if (!driving) {
      if (Math.hypot(man.x - car.x, man.z - car.z) < 6) { driving = true; man.mesh.visible = false; }
      else toast('התקרבו לרכב כדי להיכנס');
    }
  }
  if (code === 'KeyC') camMode = (camMode + 1) % 3;
  if (code === 'KeyN') {
    setNight(!isNight);
  }
  if (code === 'KeyT') toast('קצב הזמן: ' + nextSpeed());
  if (code === 'KeyG') { setQuality((quality + 1) % QUALITY.length); toast('איכות גרפיקה: ' + QUALITY[quality].name); }
  if (code === 'KeyR') { teleport(me().x, me().z); }
}
addEventListener('keydown', e => {
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  keys[e.code] = true; if (!e.repeat) action(e.code);
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
for (const b of document.querySelectorAll('#touch button')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = true; action(k); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => keys[k] = false);
}
$('go').onclick = () => { $('start').style.display = 'none'; $('go').blur(); started = true; };

/* ---------- maps ---------- */
const edge = M.boundary.flatMap(pairs); // the map frames the municipal boundary
const bounds = { x0: Math.min(...edge.map(p => p[0])) - 200, z0: Math.min(...edge.map(p => p[1])) - 200, x1: Math.max(...edge.map(p => p[0])) + 200, z1: Math.max(...edge.map(p => p[1])) + 200 };
const SCALE = .22; // px per metre in the pre-rendered map
const base = document.createElement('canvas');
base.width = (bounds.x1 - bounds.x0) * SCALE; base.height = (bounds.z1 - bounds.z0) * SCALE;
{
  const g = base.getContext('2d');
  g.fillStyle = '#d8c9a3'; g.fillRect(0, 0, base.width, base.height);
  g.setTransform(SCALE, 0, 0, SCALE, -bounds.x0 * SCALE, -bounds.z0 * SCALE);
  const path = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
  path(coast.concat([[-12000, coast[coast.length - 1][1]], [-12000, coast[0][1]]])); g.fillStyle = '#2b7fb8'; g.fill();
  for (const [k, f] of M.areas) { path(pairs(f)); g.fillStyle = '#' + AREA[k][0].toString(16).padStart(6, '0'); g.fill(); }
  for (const [w, , f, p] of M.roads) {
    path(pairs(p)); g.strokeStyle = f & 8 ? '#5a3d8a' : w >= 11 ? '#fff' : w <= 3 ? '#a89c84' : '#6b6f78';
    g.lineWidth = w <= 3 ? 2 : w * 1.6; g.stroke();
  }
  g.strokeStyle = '#d6336c'; g.lineWidth = 14; g.setLineDash([60, 40]);
  for (const ring of M.boundary) { path(pairs(ring)); g.stroke(); }
  g.setLineDash([]);
}
const toMap = (x, z) => [(x - bounds.x0) * SCALE, (z - bounds.z0) * SCALE];
const mini = $('mini').getContext('2d');
function drawMini() {
  const p = me(), [px, py] = toMap(p.x, p.z), zoom = 1.6;
  mini.save(); mini.clearRect(0, 0, 220, 220);
  mini.beginPath(); mini.arc(110, 110, 110, 0, 7); mini.clip();
  mini.fillStyle = '#d8c9a3'; mini.fillRect(0, 0, 220, 220);
  mini.translate(110, 110); mini.scale(zoom, zoom); mini.drawImage(base, -px, -py);
  const [mx, my] = toMap(mission.x, mission.z);
  let dx = mx - px, dy = my - py; const d = Math.hypot(dx, dy), max = 62;
  if (d > max) { dx *= max / d; dy *= max / d; }
  mini.fillStyle = '#0c6'; mini.beginPath(); mini.arc(dx, dy, 5, 0, 7); mini.fill();
  arrow(mini, 0, 0, p.a, 6);
  mini.restore();
}
function arrow(g, x, y, a, s) {
  g.save(); g.translate(x, y); g.rotate(Math.PI - a);
  g.fillStyle = '#e63946'; g.strokeStyle = '#fff'; g.lineWidth = s / 5;
  g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .7, s); g.lineTo(0, s * .5); g.lineTo(-s * .7, s); g.closePath(); g.fill(); g.stroke(); g.restore();
}
const big = document.querySelector('#bigmap canvas');
let view;
function toggleMap() {
  mapOpen = !mapOpen; $('bigmap').style.display = mapOpen ? 'block' : 'none';
  if (!mapOpen) return;
  big.width = innerWidth; big.height = innerHeight;
  const s = Math.min(big.width / base.width, big.height / base.height);
  view = { s, ox: (big.width - base.width * s) / 2, oy: (big.height - base.height * s) / 2 };
  const g = big.getContext('2d');
  g.drawImage(base, view.ox, view.oy, base.width * s, base.height * s);
  const at = (x, z) => { const [a, b] = toMap(x, z); return [view.ox + a * s, view.oy + b * s]; };
  g.font = 'bold 13px Segoe UI, Arial'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#fff';
  const placed = []; // names that would cover each other are nudged up or down
  for (const [name, x, z] of M.hoods) {
    let [a, b] = at(x, z);
    const w = g.measureText(name).width + 6;
    const hit = y => placed.some(p => Math.abs(p[0] - a) < (p[2] + w) / 2 && Math.abs(p[1] - y) < 14);
    for (let k = 1; hit(b) && k < 9; k++) b += (k % 2 ? 1 : -1) * k * 14;
    placed.push([a, b, w]);
    g.strokeText(name, a, b); g.fillStyle = '#14202e'; g.fillText(name, a, b);
  }
  g.fillStyle = '#7b2ff7';
  for (const q of places) if (found.has(q.name)) { const [a, b] = at(q.x, q.z); g.fillRect(a - 2, b - 2, 5, 5); }
  g.fillStyle = '#0c6'; g.beginPath(); g.arc(...at(mission.x, mission.z), 8, 0, 7); g.fill();
  arrow(g, ...at(me().x, me().z), me().a, 10);
}
big.addEventListener('pointerdown', e => {
  const x = (e.clientX - view.ox) / view.s / SCALE + bounds.x0, z = (e.clientY - view.oy) / view.s / SCALE + bounds.z0;
  toggleMap(); teleport(x, z);
});
$('mini').onclick = () => action('KeyM');

/* ---------- loop ---------- */
function place() {
  car.y = heightFor(car);
  car.mesh.position.set(car.x, car.y, car.z); car.mesh.rotation.y = car.a;
  const ahead = heightFor({ x: car.x + Math.sin(car.a) * 2, z: car.z + Math.cos(car.a) * 2, deck: car.deck });
  car.mesh.rotation.order = 'YXZ'; car.mesh.rotation.x = -Math.atan((ahead - car.y) / 2);
  if (!driving) man.y = heightFor(man);
  man.mesh.position.set(man.x, (man.y || car.y) + (man.bob || 0), man.z); man.mesh.rotation.y = man.a;
}
const axis = (a, b, c, d) => (keys[a] || keys[b] ? 1 : 0) - (keys[c] || keys[d] ? 1 : 0);
function step(dt) {
  const gas = axis('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown');
  const turn = axis('KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight');
  const boost = keys.ShiftLeft || keys.ShiftRight;
  if (driving) {
    const max = boost ? 50 : 32;
    car.v += gas * (gas * car.v < 0 ? 40 : 16) * dt;
    car.v *= Math.pow(keys.Space ? .1 : gas ? .85 : .55, dt);
    car.v = Math.max(-10, Math.min(max, car.v));
    car.a += turn * dt * 2.2 * Math.max(-1, Math.min(1, car.v / 9)) * (keys.Space ? 1.5 : 1);
    // sub-steps so a fast car cannot tunnel through a wall
    const n = Math.ceil(Math.abs(car.v) * dt / .8) || 1;
    for (let i = 0; i < n; i++) {
      const ox = car.x, oz = car.z;
      car.x += Math.sin(car.a) * car.v * dt / n; car.z += Math.cos(car.a) * car.v * dt / n;
      if (inSea(car.x, car.z)) { car.x = ox; car.z = oz; car.v = 0; break; }
      if (collide(car, 1.7)) car.v *= .9;
    }
  } else {
    man.a += turn * dt * 2.8;
    const v = gas * (boost ? 11 : 5);
    const ox = man.x, oz = man.z;
    man.x += Math.sin(man.a) * v * dt; man.z += Math.cos(man.a) * v * dt;
    if (inSea(man.x, man.z)) { man.x = ox; man.z = oz; }
    collide(man, .5);
    man.bob = v ? Math.abs(Math.sin(performance.now() / 90)) * .12 : 0;
  }
  place(dt);
  updateTraffic(dt);

  const p = me();
  for (const c of coins) {
    c.rotation.y += dt * 3;
    if (c.visible && Math.hypot(c.position.x - p.x, c.position.z - p.z) < 3) { c.visible = false; save.money += 10; persist(); toast('+10 ₪'); }
  }
  for (const q of places) if (!found.has(q.name) && Math.hypot(q.x - p.x, q.z - p.z) < 35) {
    found.add(q.name); save.money += 25; persist(); toast('גילית: ' + q.name);
  }
  mission.time -= dt;
  if (Math.hypot(mission.x - p.x, mission.z - p.z) < 8) {
    save.money += mission.reward; save.done++; persist(); toast(`המשלוח הגיע! +${mission.reward} ₪`); newMission();
  } else if (mission.time <= 0) { toast('נגמר הזמן — משלוח חדש'); newMission(); }
}

function updateCamera(dt) {
  const p = me();
  const [back, up] = (driving ? [[11, 5], [24, 14], [.1, 140]] : [[6, 3.5], [14, 9], [.1, 60]])[camMode];
  const y = p.y || 0;
  const want = new THREE.Vector3(p.x - Math.sin(p.a) * back, y + up, p.z - Math.cos(p.a) * back);
  want.y = Math.max(want.y, surfaceY(want.x, want.z) + 2);
  if (!camPos) camPos = want.clone();
  camPos.lerp(want, 1 - Math.pow(.002, dt));
  camera.position.copy(camPos);
  camera.lookAt(p.x, y + 1.8, p.z);
}

let hudTimer = 0;
function hud(dt) {
  if ((hudTimer -= dt) > 0) return;
  hudTimer = .1;
  const p = me(), d = Math.hypot(mission.x - p.x, mission.z - p.z);
  $('stats').innerHTML = `🕒 ${clockText()}<br>💰 ${save.money} ₪<br>📦 משלוחים: ${save.done}<br>📍 מקומות: ${found.size}/${places.length}`;
  $('mission').textContent = `📦 משלוח אל ${mission.name} · ${Math.round(d)} מ' · ⏱ ${Math.ceil(mission.time)} · ${mission.reward} ₪`;
  $('speed').textContent = driving ? Math.round(Math.abs(car.v) * 3.6) + ' km/h' : '🚶';
  let name = '', best = 25;
  for (const s of roadGrid.get(key(p.x, p.z)) || []) {
    if (!s.name) continue;
    const q = segPoint(p.x, p.z, s.p, s.q), dist = Math.hypot(q[0] - p.x, q[1] - p.z);
    if (dist < best) { best = dist; name = s.name; }
  }
  $('street').textContent = name || 'אשדוד';
  drawMini();
}

// start next to the city centre
teleport(0, 0);
traffic.forEach(spawnTraffic);
newMission();
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min((now - last) / 1000, .05); last = now;
  const ready = worldReady(me()); // after a teleport, wait for the streets and walls
  if (started && !mapOpen && ready) step(dt); else place();
  const gas = axis('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown');
  updateVehicleLights([car, ...traffic], car, driving && (keys.Space || gas * car.v < -1));
  updateCamera(dt); hud(dt); updateWorld(started && !mapOpen ? dt : 0, me());
  renderer.render(scene, camera);
});
window.__game = { setTime, clockText, ready: () => worldReady(me()), stats: () => ({ triangles, calls: renderer.info.render.calls, drawn: renderer.info.render.triangles }), inSea, car, me, keys, step, teleport, action, state: () => ({ driving, mission, save }) };
