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
const car = { mesh: makeSportsCar(), x: 0, z: 0, a: 0, v: 0 };
vehicleLights(car.mesh); scene.add(car.mesh);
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
  Object.assign(car, { x: r.x, z: r.z, a: r.a }); still();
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
      man.mesh.visible = true; still(); man.deck = car.deck; man.y = car.y;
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

/* ---------- driving: a two-axle car with real units (m, s, kg) ---------- */
const PHYS = { mass: 1400, spin: 2100, axle: 1.4, height: .5, grip: 1.0, power: 165e3, pull: 6.2, brake: 9.2, lock: .6 };
Object.assign(car, { side: 0, turn: 0, steer: 0, acc: 0, latAcc: 0, pitch: 0, roll: 0, pitchV: 0, rollV: 0 }); // side: sliding speed to the left; turn: rad/s
const still = () => { car.v = car.side = car.turn = car.steer = car.acc = car.latAcc = 0; };
const clampTo = (v, m) => Math.max(-m, Math.min(m, v));
/* sideways push of a tyre: grows with the slip angle, peaks near 8 degrees, then fades a little as it slides */
const tyre = slip => Math.sin(1.45 * Math.atan(10 * slip));
function drive(dt, gas, turn, hand, boost) {
  const P = PHYS, G = 9.81, road = onRoad(car.x, car.z, 2.5), grip = P.grip * (road ? 1 : .72);
  // slope along the car, from the ground under both axles
  const front = heightFor({ x: car.x + Math.sin(car.a) * P.axle, z: car.z + Math.cos(car.a) * P.axle, deck: car.deck }), rear = heightFor({ x: car.x - Math.sin(car.a) * P.axle, z: car.z - Math.cos(car.a) * P.axle, deck: car.deck });
  const slope = clampTo((front - rear) / (2 * P.axle), .3), top = boost ? 50 : 32;
  // steering: quick in a car park, gentle at speed, and it always leaves the driver able to catch a slide
  const fast = Math.max(Math.abs(car.v), .1), drift = car.v > 4 ? Math.atan2(car.side + P.axle * car.turn, fast) : 0;
  const most = Math.min(P.lock, Math.atan(2 * P.axle * grip * G * .93 / (fast * fast)) + .035 + (hand ? .12 : 0));
  const want = clampTo(turn * most + clampTo(drift - clampTo(drift, .12), .4), P.lock), rate = (turn ? 2.6 : 3.6) / (1 + fast / 22);
  car.steer += clampTo(want - car.steer, rate * dt);

  const steps = Math.max(1, Math.ceil(dt / .009)), h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const u = car.v, sp = Math.abs(u), dir = Math.sign(u);
    // engine, brakes, rolling and air
    let push = 0, stop = .16 + (road ? 0 : .5) + (gas ? 0 : .75 * Math.min(1, sp / 3)), air = .00042 * u * u;
    if (gas > 0 && u > -.3) push = Math.min(P.pull * (boost ? 1.3 : 1), P.power * (boost ? 1.7 : 1) / P.mass / Math.max(sp, 1)) * Math.max(0, Math.min(1, (top - u) / 4));
    else if (gas < 0 && u < .3) push = -3.5 * Math.max(0, Math.min(1, (9 + u) / 2));
    else if (gas) stop += P.brake * grip;
    if (u > top + 1) stop += 2; // the boost has been let go
    // weight moves to the front when braking and to the back when speeding up
    const shift = clampTo(car.acc * P.height / (2 * P.axle), 2.5), nf = G / 2 - shift, nr = G / 2 + shift;
    if (hand) stop += .75 * grip * nr;
    push = clampTo(push, grip * nr * 1.45); // traction
    let ax = push - dir * (stop + air) - G * slope;
    if (sp < .25 && !push && stop + (hand ? 2 : 0) + 3.2 > Math.abs(G * slope)) { ax = -u / h; } // brakes hold the car on a hill
    else if (!push && dir && sp < stop * h) ax = Math.max(-sp / h, -stop) * dir;
    // sideways grip: what braking or power uses is missing for turning
    const used = k => Math.sqrt(Math.max(.12, 1 - k * k)), back = hand ? .38 : used(Math.min(.9, Math.abs(push) / (grip * nr * 1.6) + (gas * u < 0 ? .45 : 0)));
    const ff = gas * u < 0 ? used(.6) : 1, su = Math.max(sp, 2.5);
    const sf = Math.atan2(car.side + P.axle * car.turn, su) - car.steer * (dir || 1), sr = Math.atan2(car.side - P.axle * car.turn, su);
    const fy = -tyre(sf) * grip * nf * ff, ry = -tyre(sr) * grip * nr * back * 1.12;
    const flow = Math.max(0, Math.min(1, (sp - 2) / 4)); // below walking pace the wheels simply roll where they point
    const turnRoll = u * Math.tan(car.steer) / (2 * P.axle), sideRoll = turnRoll * P.axle;
    let turnTyre = car.turn + ((fy * Math.cos(car.steer) - ry) * P.axle * P.mass / P.spin - car.turn * (hand ? .6 : 1.6)) * h;
    let sideTyre = car.side + (fy * Math.cos(car.steer) + ry - u * car.turn) * h;
    const oldSide = car.side;
    car.turn = turnRoll + (turnTyre - turnRoll) * flow + (hand || Math.abs(car.side) > 1.5 ? (turnTyre - turnRoll) * (1 - flow) * .9 : 0);
    car.side = sideRoll + (sideTyre - sideRoll) * flow + (Math.abs(oldSide) > 1.5 ? (sideTyre - sideRoll) * (1 - flow) * .8 : 0);
    if (flow < 1) { const k = Math.pow(.02, h * (1 - flow)); car.side = sideRoll + (car.side - sideRoll) * k; }
    // stability control: no more turning than the tyres can carry; the handbrake switches it off
    const calm = grip * G * .95 / Math.max(sp, 3);
    if (!hand && flow && Math.abs(car.turn) > calm) car.turn += (Math.sign(car.turn) * calm - car.turn) * Math.min(1, h * 7) * flow;
    car.v = u + (ax + car.turn * car.side - Math.abs(fy * Math.sin(car.steer)) * dir * flow) * h;
    car.acc += ((car.v - u) / h - car.acc) * Math.min(1, h * 9);
    car.latAcc += (u * car.turn - car.latAcc) * Math.min(1, h * 9);
    // move; small steps, so a fast car cannot pass through a wall
    const ox = car.x, oz = car.z, s = Math.sin(car.a), c = Math.cos(car.a), moves = Math.ceil(Math.abs(car.v) * h / .8) || 1;
    car.a += car.turn * h;
    for (let k = 0; k < moves; k++) {
      car.x += (s * car.v + c * car.side) * h / moves; car.z += (c * car.v - s * car.side) * h / moves;
      if (inSea(car.x, car.z)) { car.x = ox; car.z = oz; still(); return; }
      if (hitWalls()) break;
    }
  }
}
/* a blow at a point e metres in front of the middle, along the direction n; returns the speed change of the other side */
function pushCar(nx, nz, e, ox, oz, otherMass) {
  const s = Math.sin(car.a), c = Math.cos(car.a), nu = nx * s + nz * c, nl = nx * c - nz * s; // direction in the car's own axes
  const speed = (car.v - ox * s - oz * c) * nu + (car.side + car.turn * e - ox * c + oz * s) * nl; // closing speed
  if (speed >= 0) return 0;
  const j = -(1 + (speed < -2 ? .18 : 0)) * speed / (1 / PHYS.mass + (e * nl) ** 2 / PHYS.spin + 1 / otherMass);
  car.v += j * nu / PHYS.mass; car.side += j * nl / PHYS.mass; car.turn += j * nl * e / PHYS.spin;
  // scraping along costs speed
  const along = car.v * -nl + car.side * nu, rub = clampTo(along, .3 * j / PHYS.mass);
  car.v += rub * nl; car.side -= rub * nu;
  car.turn = clampTo(car.turn, 3.5);
  return j / otherMass;
}
const corner = { x: 0, z: 0 };
function hitWalls() { // two circles, one over each axle, instead of one around the middle
  let hit = false;
  for (const e of [1.2, -1.2]) {
    const s = Math.sin(car.a) * e, c = Math.cos(car.a) * e;
    corner.x = car.x + s; corner.z = car.z + c;
    if (!collide(corner, 1.05)) continue;
    const dx = corner.x - car.x - s, dz = corner.z - car.z - c, d = Math.hypot(dx, dz);
    car.x += dx; car.z += dz; hit = true;
    if (d > 1e-5) pushCar(dx / d, dz / d, e, 0, 0, 1e9);
  }
  return hit;
}
/* the body leans on its springs: nose down when braking, outwards in a bend */
function leanBody(dt) {
  const n = Math.max(1, Math.ceil(dt / .017)), h = dt / n;
  for (let i = 0; i < n; i++) {
    car.pitchV += ((-clampTo(car.acc, 10) * .0042 - car.pitch) * 90 - car.pitchV * 11) * h; car.pitch += car.pitchV * h;
    car.rollV += ((clampTo(car.latAcc, 10) * .0055 - car.roll) * 90 - car.rollV * 11) * h; car.roll += car.rollV * h;
  }
  const b = car.mesh.userData.body;
  b.rotation.x = car.pitch; b.rotation.z = car.roll;
}

/* ---------- loop ---------- */
function place() {
  car.y = heightFor(car);
  car.mesh.position.set(car.x, car.y + (car.deck ? 0 : car.mesh.userData.lift), car.z); car.mesh.rotation.y = car.a;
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
    drive(dt, gas, turn, !!keys.Space, boost);
  } else {
    man.a += turn * dt * 2.8;
    const v = gas * (boost ? 11 : 5);
    const ox = man.x, oz = man.z;
    man.x += Math.sin(man.a) * v * dt; man.z += Math.cos(man.a) * v * dt;
    if (inSea(man.x, man.z)) { man.x = ox; man.z = oz; }
    collide(man, .5);
    man.bob = v ? Math.abs(Math.sin(performance.now() / 90)) * .12 : 0;
  }
  if (!driving) { car.acc = car.latAcc = 0; }
  leanBody(dt);
  rollWheels(car.mesh, driving ? car.v : 0, driving ? car.steer : 0, dt, driving && keys.Space);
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

/* ---------- speed: posts, fences, benches and the like are sent to the graphics card only where they can be seen ----------
   One mesh holds everything of a kind on a 400 m tile, and used to be drawn whole. Nothing that is on the screen, or throws a shadow on it, is left out. */
const trim = (() => {
  const known = new WeakMap(), frozen = new WeakSet(), wide = new THREE.Matrix4(), view = new THREE.Frustum(), ball = new THREE.Sphere(), mx = new THREE.Matrix4();
  const sx = new THREE.Vector3(), sy = new THREE.Vector3(), eye = new THREE.Vector3(1e9, 0, 0), gaze = new THREE.Quaternion(), spot = new THREE.Vector3(1e9, 0, 0);
  let list = [], timer = 0, fresh = false;
  function learn(m) {
    const n = m.count, all = m.instanceMatrix.array.slice(0, n * 16), balls = new Float32Array(n * 4), g = m.geometry, box = new THREE.Box3();
    if (!g.boundingSphere) g.computeBoundingSphere();
    m.updateWorldMatrix(true, false);
    for (let i = 0; i < n; i++) {
      ball.copy(g.boundingSphere).applyMatrix4(mx.fromArray(all, i * 16).premultiply(m.matrixWorld));
      balls.set([ball.center.x, ball.center.y, ball.center.z, ball.radius], i * 4);
      box.expandByPoint(ball.center.clone().addScalar(ball.radius)).expandByPoint(ball.center.clone().addScalar(-ball.radius));
    }
    m.matrixAutoUpdate = false; // these never move
    return { n, all, balls, whole: box.getBoundingSphere(new THREE.Sphere()), now: new Uint32Array(n).map((_, i) => i), shown: n, shade: true, hid: false, tile: !!m.userData.type };
  }
  // walls first, then the ground, then the sky: what is hidden behind a building is not coloured in first. The picture stays the same.
  const ground = new Set(['asphalt', 'grass', 'soil', 'sidewalk', 'sand', 'water', 'kerb'].map(k => MAT[k]).filter(m => m && !m.transparent));
  skyDome.renderOrder = 3;
  for (const m of scene.children) if (m.isMesh && ground.has(m.material)) m.renderOrder = 2; // the sea and the floor under everything
  function scan() {
    const start = performance.now();
    list = []; timer = .5;
    scene.traverse(m => {
      if (!m.isInstancedMesh) return;
      let s = known.get(m);
      if (s === undefined && performance.now() - start > 3) { timer = 0; return; } // the rest in the next frame, so nothing stutters
      if (s === undefined) known.set(m, s = m.instanceMatrix.usage === THREE.DynamicDrawUsage || m.instanceColor || !m.count ? null : learn(m)); // moving things look after themselves
      if (s) list.push([m, s]);
    });
    for (const t of loaded.values()) if (!frozen.has(t.group)) { frozen.add(t.group); t.group.updateMatrixWorld(true); t.group.traverse(o => { o.matrixAutoUpdate = false; if (ground.has(o.material)) o.renderOrder = 1; }); }
    fresh = true;
  }
  const lit = (x, y, z, r) => { x -= sun.target.position.x; y -= sun.target.position.y; z -= sun.target.position.z; return Math.abs(x * sx.x + y * sx.y + z * sx.z) < 93 + r && Math.abs(x * sy.x + y * sy.y + z * sy.z) < 93 + r; };
  function fit(m, s) {
    const c = s.whole.center, near = m.castShadow && lit(c.x, c.y, c.z, s.whole.radius);
    let k = 0, changed = false, shade = false;
    ball.copy(s.whole); ball.radius += 3;
    if (near || view.intersectsSphere(ball)) for (let i = 0, j = 0; i < s.n; i++, j += 4) {
      const b = s.balls, dark = near && lit(b[j], b[j + 1], b[j + 2], b[j + 3]);
      if (!dark) { ball.center.set(b[j], b[j + 1], b[j + 2]); ball.radius = b[j + 3] + 3; if (!view.intersectsSphere(ball)) continue; }
      shade = shade || dark;
      if (s.now[k] !== i) { s.now[k] = i; changed = true; }
      k++;
    }
    s.shade = shade;
    if (changed) {
      const a = m.instanceMatrix.array;
      for (let i = 0; i < k; i++) { const f = s.now[i] * 16; for (let q = 0; q < 16; q++) a[i * 16 + q] = s.all[f + q]; }
      m.instanceMatrix.updateRange.count = Math.max(k * 16, m.instanceMatrix.updateRange.count); m.instanceMatrix.needsUpdate = true;
    }
    s.shown = m.count = k;
  }
  return dt => {
    if ((timer -= dt) <= 0) scan();
    camera.updateMatrixWorld();
    // a slightly wider view than the real one, so it need not be worked out again for every small movement
    const moved = fresh || eye.distanceToSquared(camera.position) > 4 || spot.distanceToSquared(sun.target.position) > 4 || gaze.angleTo(camera.quaternion) > .02;
    if (moved) {
      fresh = false; eye.copy(camera.position); gaze.copy(camera.quaternion); spot.copy(sun.target.position);
      wide.copy(camera.projectionMatrix); wide.elements[0] *= .92; wide.elements[5] *= .92;
      view.setFromProjectionMatrix(wide.multiply(camera.matrixWorldInverse));
      sx.set(1, 0, 0).applyQuaternion(snapQ); sy.set(0, 1, 0).applyQuaternion(snapQ);
    }
    for (const [m, s] of list) {
      if (s.hid) { s.hid = false; m.visible = true; }
      if (!m.visible || (m.parent && !m.parent.visible)) { s.old = true; continue; }
      if (moved || s.old || s.cast !== m.castShadow) { s.old = false; s.cast = m.castShadow; fit(m, s); }
      if (!s.shown) { m.visible = false; s.hid = !s.tile; } // cullProps switches the ones on tiles back on
      else if (s.tile && !s.shade) m.castShadow = false;
    }
  };
})();

// start next to the city centre
teleport(0, 0);
updateTraffic(0);
newMission();
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min((now - last) / 1000, .05); last = now;
  const ready = worldReady(me()); // after a teleport, wait for the streets and walls
  if (started && !mapOpen && ready) step(dt); else place();
  const gas = axis('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown');
  updateVehicleLights([car], car, driving && (keys.Space || gas * car.v < -1));
  updateCamera(dt); hud(dt); updateWorld(started && !mapOpen ? dt : 0, me(), ready ? 7 : 40); trim(dt);
  renderer.render(scene, camera);
});
window.__game = { setTime, clockText, ready: () => worldReady(me()), stats: () => ({ triangles, calls: renderer.info.render.calls, drawn: renderer.info.render.triangles }), inSea, car, me, keys, step, teleport, action, state: () => ({ driving, mission, save }) };
