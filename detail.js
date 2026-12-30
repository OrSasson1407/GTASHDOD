'use strict';
/* Stage 2: facade details, road wear, coastline, vegetation and street furniture. */

/* ---------- extra materials ---------- */
function cutout(w, h, paint, opts) {
  const c = canvas(w, h), g = c.getContext('2d');
  paint(g);
  return new THREE.MeshStandardMaterial(Object.assign({ map: texture(c, true), vertexColors: true, alphaTest: .45, envMap: ENV.day, roughness: .7, metalness: 0 }, opts));
}
/* worn road paint: flakes are missing */
MAT.paint = cutout(128, 128, g => {
  g.fillStyle = '#dedac8'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) g.clearRect(Math.random() * 128, Math.random() * 128, rand(1, 4), rand(1, 4));
});
MAT.crack = cutout(128, 128, g => {
  g.strokeStyle = '#17181a'; g.lineWidth = 2;
  for (let k = 0; k < 5; k++) {
    let x = rand(20, 108), y = rand(20, 108);
    g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 7; i++) { x += rand(-12, 12); y += rand(-4, 14); g.lineTo(x, y); }
    g.stroke();
  }
});
MAT.rail = cutout(128, 64, g => {
  g.fillStyle = '#e8e8e4'; g.fillRect(0, 0, 128, 7); g.fillRect(0, 56, 128, 8);
  for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 5, 64);
}, { side: THREE.DoubleSide, roughness: .45, metalness: .3 });
/* one shopfront bay: awning, display window, door */
MAT.front = cutout(256, 256, g => {
  g.fillStyle = '#5c5f63'; g.fillRect(0, 0, 256, 256);
  const w = g.createLinearGradient(0, 40, 256, 256); w.addColorStop(0, '#cfe4ee'); w.addColorStop(1, '#5b7688');
  g.fillStyle = w; g.fillRect(8, 62, 152, 170); g.fillRect(172, 62, 76, 194);
  g.fillStyle = '#c9ccce'; for (const x of [82, 208]) g.fillRect(x, 62, 4, x > 100 ? 194 : 170);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = (x / 32) % 2 ? '#f2efe6' : '#ffffff'; g.fillRect(x, 14, 32, 40); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 46, 32, 8); }
}, { roughness: .25, metalness: .1 });
MAT.door = cutout(64, 128, g => {
  g.fillStyle = '#8b8e90'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#3b4650'; g.fillRect(6, 8, 24, 120); g.fillRect(34, 8, 24, 120);
  g.fillStyle = '#c9ccce'; g.fillRect(26, 66, 3, 16); g.fillRect(36, 66, 3, 16);
}, { roughness: .3, metalness: .5 });
MAT.roller = cutout(128, 128, g => {
  g.fillStyle = '#9aa1a6'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 10) { g.fillStyle = '#6d7378'; g.fillRect(0, y, 128, 3); g.fillStyle = '#c3c8cc'; g.fillRect(0, y + 3, 128, 2); }
}, { roughness: .5, metalness: .6 });
/* fine beach sand: the photo is of dry crusted ground, so only a hint of its relief is kept */
{
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d'); g.fillStyle = '#c8aa78'; g.fillRect(0, 0, 512, 512);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) { // soft hollows, wrapped at the edges so tiles do not show
    const x = r() * 512, y = r() * 512, w = 8 + r() * 26, d = r() < .5;
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { if (x + ox < -40 || x + ox > 552 || y + oy < -40 || y + oy > 552) continue; g.fillStyle = d ? 'rgba(150,124,84,.055)' : 'rgba(255,246,222,.07)'; g.beginPath(); g.ellipse(x + ox, y + oy, w, w * .5, .5, 0, 7); g.fill(); }
  }
  const im = g.getImageData(0, 0, 512, 512); for (let i = 0; i < im.data.length; i += 4) { const n = (r() - .5) * 20; for (let k = 0; k < 3; k++) im.data[i + k] += n; } g.putImageData(im, 0, 0);
  const rep = MAT.sand.map.repeat.x; MAT.sand.map = texture(cv, true); MAT.sand.map.repeat.set(rep, rep); MAT.sand.normalScale = new THREE.Vector2(.25, .25);
}
MAT.wet = photoMat(IMG.sand, 2.5, '#d2b48a', 'multiply');
MAT.wet.roughness = .7; MAT.wet.metalness = 0;
MAT.foam = cutout(256, 64, g => {
  for (let i = 0; i < 1100; i++) {
    const y = Math.abs(rand(-1, 1) * rand(0, 1)) * 30 + (i % 3 === 0 ? 30 : 6);
    g.fillStyle = 'rgba(255,255,255,' + rand(.5, 1) + ')';
    g.beginPath(); g.arc(Math.random() * 256, y, rand(.7, 2.8), 0, 7); g.fill();
  }
}, { roughness: .9 });
/* two more residential styles, so neighbouring blocks differ */
MAT.plasterB = facade({ photo: IMG.plaster, px: 200, tint: 'rgba(240,244,255,.5)', mode: 'screen', wall: '#dfe2e4', wallRough: .9, ww: 90, wh: 56, top: 40, frame: '#5f6266', glass: ['#6b8ca8', '#1a2a38'], shutter: '#a9a49a', sill: '#8f9296' });
MAT.brick = facade({ photo: IMG.stone, px: 64, tint: 'rgba(255,214,170,.6)', mode: 'soft-light', wall: '#c9a882', wallRough: .85, ww: 52, wh: 70, top: 28, frame: '#efe9dc', glass: ['#55738d', '#141f2b'], shutter: '#e4ddcb', sill: '#efe9dc' });
// towers and newer blocks as photographed in Ashdod: white or cream walls with narrow upright windows
MAT.towerWhite = facade({ photo: IMG.plaster, px: 256, tint: 'rgba(255,255,255,.72)', mode: 'screen', wall: '#f1f0ec', wallRough: .85, ww: 46, wh: 86, top: 22, frame: '#4a5560', glass: ['#566f86', '#17222e'], sill: '#c9c8c2' });
MAT.towerCream = facade({ photo: IMG.plaster, px: 220, tint: 'rgba(255,238,205,.62)', mode: 'screen', wall: '#eadfc8', wallRough: .88, ww: 58, wh: 68, top: 30, frame: '#6b665c', glass: ['#5a748a', '#1a2732'], shutter: '#d9d2c2', sill: '#cabfa6' });
// city-centre commercial fronts
MAT.mallSand = facade({ photo: IMG.stone, px: 128, tint: 'rgba(255,226,180,.55)', mode: 'soft-light', wall: '#cbb08a', wallRough: .8, ww: 14, wh: 34, top: 40, frame: '#9a8262', glass: ['#3f5564', '#131c24'], sill: '#b99c74' });
MAT.mallSlit = facade({ photo: IMG.stone, px: 160, tint: 'rgba(255,255,255,.45)', mode: 'screen', wall: '#d3cdc0', wallRough: .75, ww: 62, wh: 114, top: 7, frame: '#2a2d30', glass: ['#2b3a44', '#0c1116'], depth: 3 });
MAT.officeCream = facade({ photo: IMG.stone, px: 160, tint: 'rgba(255,244,222,.55)', mode: 'screen', wall: '#ded3bc', wallRough: .8, ww: 66, wh: 62, top: 34, frame: '#7d776a', glass: ['#4f6d82', '#16232d'], sill: '#c3b79e' });
MAT.stoneHome = facade({ photo: IMG.stone, px: 110, tint: 'rgba(236,219,188,.74)', mode: 'source-over', wall: '#e6d3ad', wallRough: .85, ww: 46, wh: 54, top: 40, frame: '#e9e4d8', glass: ['#3b4248', '#171b1f'], sill: '#bfae8e' });
const FACADES = [['plaster', 'towerCream', 'plasterB', 'plaster', 'towerWhite', 'stone'], ['house', 'house', 'plasterB', 'stoneHome', 'towerWhite'], ['shop'], ['glass'], ['metal'], ['stone'], ['stone'],
  ['school'], ['kinder'], ['stone', 'plasterB'], ['mall'], ['medical'], ['stone', 'glass'], ['mall'], ['towerWhite', 'towerCream', 'towerWhite'], ['mallSand'], ['mallSlit'], ['officeCream'], ['stoneHome']];
const GLASS_TINTS = [0xffffff, 0x9fd8ff, 0xbfe8d0, 0xd8c4a0, 0xb9c2d8].map(lin);

/* ---------- instanced props ---------- */
const PROP = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .05, envMap: ENV.day, side: THREE.DoubleSide });
MAT.prop = PROP; // follows the day/night environment
function merge(parts) {
  const made = parts.map(([geo, hex, x = 0, y = 0, z = 0, ry = 0, rx = 0]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z);
    return [g.attributes, lin(hex)];
  });
  const size = made.reduce((n, [a]) => n + a.position.array.length, 0);
  const pos = new Float32Array(size), nor = new Float32Array(size), col = new Float32Array(size);
  let at = 0;
  for (const [a, c] of made) {
    pos.set(a.position.array, at); nor.set(a.normal.array, at);
    for (const end = at + a.position.array.length; at < end; at += 3) { col[at] = c.r; col[at + 1] = c.g; col[at + 2] = c.b; }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Cy = (a, b, h, n = 6) => new THREE.CylinderGeometry(a, b, h, n, 1, true);
const Ico = (r, sy = 1) => new THREE.IcosahedronGeometry(r, 0).scale(1, sy, 1);
const frond = () => { // a drooping palm leaf
  const g = new THREE.BufferGeometry();
  const p = [0, 0, 0, 1.4, .35, -.45, 1.4, .35, .45, 1.4, .35, -.45, 3, -.7, 0, 1.4, .35, .45];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
};
const PROTO = {
  palm: merge([[Cy(.16, .28, 6), 0x8a7050, 0, 3], ...[0, 1, 2, 3, 4, 5, 6].map(i => [frond(), i % 2 ? 0x3f7a2e : 0x56913a, 0, 6, 0, i * .9])]),
  ficus: merge([[Cy(.18, .25, 2.6), 0x6b4a2f, 0, 1.3], [Ico(1.8), 0x35692c, 0, 3.6], [Ico(1.3), 0x447a33, 1.1, 3.1, .5], [Ico(1.2), 0x2f5e28, -.9, 3.2, -.7]]),
  cypress: merge([[Cy(.12, .15, 1), 0x6b4a2f, 0, .5], [new THREE.ConeGeometry(.95, 5.4, 7), 0x2c5231, 0, 3.6]]),
  pine: merge([[Cy(.14, .24, 3.4), 0x74543a, 0, 1.7], [Ico(2.1, .55), 0x4c6b35, 0, 4], [Ico(1.4, .55), 0x5b7a3c, .5, 4.8, .3]]),
  bush: merge([[Ico(.6, .8), 0x4a7a34, 0, .4], [Ico(.42, .8), 0x5c8c3c, .45, .3, .2]]),
  flowers: merge([0, 1, 2, 3, 4, 5, 6].map(i => [new THREE.TetrahedronGeometry(.14), [0xd9306a, 0xf2c012, 0xffffff, 0x8e4ec6][i % 4], Math.cos(i * 2.4) * .12 * i, .16, Math.sin(i * 2.4) * .12 * i])),
  rock: merge([[Ico(1, .65), 0x8d877c, 0, .2], [Ico(.6, .7), 0x777168, .8, .1, .4, 1]]),
  bench: merge([[B(1.8, .1, .5), 0x8a5a32, 0, .5], [B(1.8, .45, .08), 0x8a5a32, 0, .85, -.24], [B(.1, .5, .45), 0x333333, -.75, .25], [B(.1, .5, .45), 0x333333, .75, .25]]),
  bin: merge([[Cy(.3, .24, .9, 8), 0x2f6b4a, 0, .45], [Cy(.33, .33, .08, 8), 0x22303a, 0, .95]]),
  lamp: merge([[Cy(.08, .14, 7), 0x5a6066, 0, 3.5], [B(1.5, .1, .1), 0x5a6066, .7, 7], [B(.6, .16, .3), 0xf3e7b4, 1.45, 6.95]]),
  pole: merge([[Cy(.14, .18, 9), 0x6e5a45, 0, 4.5], [B(2, .12, .12), 0x5a4a39, 0, 8.6], [B(1.4, .1, .1), 0x5a4a39, 0, 8]]),
  fence: merge([[B(3, .08, .06), 0x6d7378, 0, 1.6], [B(3, .08, .06), 0x6d7378, 0, .5], ...[-1.4, -.7, 0, .7, 1.4].map(x => [B(.06, 1.7, .06), 0x6d7378, x, .85])]),
  ac: merge([[B(.85, .55, .32), 0xdfe0dc, 0, 0], [B(.4, .4, .02), 0x3a3f44, -.15, 0, .17]]),
  drain: merge([[B(.7, .02, .45), 0x2a2c2e, 0, 0], [B(.55, .02, .05), 0x66696c, 0, .012, -.1], [B(.55, .02, .05), 0x66696c, 0, .012, .1]]),
  roundabout: merge([[Cy(.05, .05, 2.4), 0x8a9096, 0, 1.2], [new THREE.CircleGeometry(.45, 16), 0x1d5fbf, 0, 2.5, .02], [new THREE.RingGeometry(.18, .28, 3), 0xffffff, 0, 2.5, .04]]),
  streetpost: merge([[Cy(.05, .05, 3), 0x8a9096, 0, 1.5]])
};
const SMALL = new Set(['bougain', 'hedge', 'bush', 'flowers', 'drain', 'ac', 'bin', 'bench', 'fence', 'wall', 'schoolfence']); // skipped on low quality
const NO_SHADOW = new Set(['drain', 'flowers', 'bush', 'bougain', 'hedge']);
const FAR = new Set(['palm', 'ficus', 'cypress', 'pine', 'lamp', 'jacaranda', 'poinciana', 'olive', 'sycamore']); // kept on distant tiles
let inst = null;
const dummy = new THREE.Object3D();
function put(type, x, y, z, ry = 0, s = 1) {
  dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
  (inst[type] || (inst[type] = [])).push(dummy.matrix.clone());
}
function instances(group, lod) {
  for (const [type, list] of Object.entries(inst)) {
    if ((lod && !FAR.has(type)) || (quality === 0 && SMALL.has(type))) continue;
    if (window.FOREST && FOREST.has(type)) { FOREST.add(group, type, list); continue; }   // plants, see trees.js
    const m = new THREE.InstancedMesh(PROTO[type], SIGN_TYPES.has(type) ? MAT.sign : PROP, list.length);
    list.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.castShadow = !lod && type !== 'drain'; m.receiveShadow = !lod;
    m.frustumCulled = false; // culled per tile instead, see cullProps
    m.userData.type = type;
    group.add(m);
    if (type === 'lamp') lampLights(group, list, lod);
  }
  inst = null;
}
const frustum = new THREE.Frustum(), viewProj = new THREE.Matrix4(), sphere = new THREE.Sphere();
function cullProps() {
  if (window.FOREST) FOREST.update();
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const t of loaded.values()) {
    sphere.center.set(t.x, 30, t.z); sphere.radius = TILE_M * .9;
    const seen = frustum.intersectsSphere(sphere);
    const d = Math.hypot(t.x - camera.position.x, t.z - camera.position.z);
    for (const m of t.group.children) if (m.isInstancedMesh && !m.userData.light) {
      // little things only nearby; prop shadows only where they can be seen
      m.visible = seen && (!SMALL.has(m.userData.type) || d < TILE_M * .8);
      m.castShadow = !t.lod && d < TILE_M * .75 && !NO_SHADOW.has(m.userData.type);
    }
  }
}

/* ---------- helpers ---------- */
const rnd = (a, b, k = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
function onRoad(x, z, margin) {
  for (const s of roadGrid.get(key(x, z)) || []) {
    const dx = s.q[0] - s.p[0], dz = s.q[1] - s.p[1];
    const t = Math.max(0, Math.min(1, ((x - s.p[0]) * dx + (z - s.p[1]) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - s.p[0] - dx * t, z - s.p[1] - dz * t) < s.w / 2 + margin) return true;
  }
  return false;
}
function inPolygon(x, z, p) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > z) !== (p[j][1] > z) && x < p[i][0] + (z - p[i][1]) / (p[j][1] - p[i][1]) * (p[j][0] - p[i][0])) r = !r;
  return r;
}
const PUBLIC_FP = {}; // outlines drawn by public.js, by tile, so that trees and benches keep out of them
{ const S = M.places || {}, add = a => { const xs = a.filter((_, i) => i % 2 === 0), zs = a.filter((_, i) => i % 2), f = k => Math.floor(k / TILE_M);
  for (let i = f(Math.min(...xs)); i <= f(Math.max(...xs)); i++) for (let j = f(Math.min(...zs)); j <= f(Math.max(...zs)); j++) (PUBLIC_FP[i + '_' + j] || (PUBLIC_FP[i + '_' + j] = [])).push([0, a]); };
  Object.values(S.pub || {}).forEach(add); Object.values((S.centers || {}).b || {}).forEach(add); (S.gen || []).forEach(q => add(q[3])); ((S.big || {}).b || []).forEach(q => q[0] && add(q[1])); (S.noTrees || []).forEach(([x, z, r]) => add([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r])); }
function footprints(d, k) {
  return (d ? d.b : []).concat(PUBLIC_FP[k] || []).map(b => {
    const p = pairs(b[1]), xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    return { p, x0: Math.min(...xs) - 2, x1: Math.max(...xs) + 2, z0: Math.min(...zs) - 2, z1: Math.max(...zs) + 2 };
  });
}
const inBuilding = (x, z, fps) => fps.some(f => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && (inPolygon(x, z, f.p) || inPolygon(x + 2, z, f.p) || inPolygon(x - 2, z, f.p) || inPolygon(x, z + 2, f.p) || inPolygon(x, z - 2, f.p)));
function panel(mat, e, a, b, y0, y1, out, u1 = 1, col) { // a flat piece on a wall, from a to b metres along it
  const P = (s, y) => [e.p[0] + e.tx * s + e.nx * out, y, e.p[1] + e.tz * s + e.nz * out], k = bucket(mat), n = [e.nx, 0, e.nz];
  tri(k, P(a, y0), P(b, y0), P(b, y1), [0, 0], [u1, 0], [u1, 1], n, col); tri(k, P(a, y0), P(b, y1), P(a, y1), [0, 0], [u1, 1], [0, 1], n, col);
}

/* ---------- building details (near tiles only) ---------- */
const dome = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
PROTO.dome = merge([[dome, 0xd8d2c4], [Cy(.04, .04, .5), 0xc9a53a, 0, 1.2]]);
PROTO.flag = merge([[Cy(.05, .06, 6), 0xbfc3c7, 0, 3], [B(1.3, .9, .04), 0xf4f4f4, .68, 5.4], [B(1.3, .12, .05), 0x2455a4, .68, 5.75], [B(1.3, .12, .05), 0x2455a4, .68, 5.05]]);
function publicDetails({ cat, main, hi, top, cx, cz, area }) {
  const band = (hex, y0, y1) => panel('white', main, .1, main.L - .1, y0, y1, .12, 1, lin(hex));
  const at = out => [main.p[0] + main.tx * main.L * .25 + main.nx * out, main.p[1] + main.tz * main.L * .25 + main.nz * out];
  if (cat === 7) { band(0xc4552d, top - .9, top - .3); put('flag', at(2)[0], hi, at(2)[1], Math.atan2(main.nx, main.nz)); }
  if (cat === 8) [0xe2572b, 0xf2c012, 0x2e9e6a].forEach((c, i) => panel('white', main, main.L * i / 3, main.L * (i + 1) / 3, top - .7, top - .15, .12, 1, lin(c)));
  if (cat === 9 || cat === 6) put('dome', cx, top, cz, 0, Math.max(1.6, Math.min(5, Math.sqrt(area) * .22)));
  if (cat === 15) { // City mall: stone pylon, glazed canopy on red columns over the entrance
    const F = (s, out) => [main.p[0] + main.tx * s + main.nx * out, main.p[1] + main.tz * s + main.nz * out], m = main.L / 2;
    band(0xa88e68, top - 1.2, top);
    let q = F(m - 6, 1); block(bucket('white'), q[0], q[1], main.tx, main.tz, 3.2, 2.4, hi - .2, top + 5, lin(0xc9bda6));
    q = F(m + 2, 3.5); block(bucket('white'), q[0], q[1], main.tx, main.tz, 13, 7, top - 4, top - 3.6, lin(0x55636d));
    for (const k of [-3, 1, 5, 9]) { q = F(m + k - 1, 6.4); block(bucket('white'), q[0], q[1], main.tx, main.tz, .5, .5, hi - .2, top - 4, lin(0xa8362c)); }
    panel('front', main, m - 5, m + 9, hi - .1, hi + 5, .12, 3);
  }
  if (cat === 16) { band(0x23262a, top - 3.4, top - .8); panel('front', main, 1, main.L - 1, hi - .1, hi + 3.3, .12, Math.max(1, Math.round(main.L / 4.5))); }
  if (cat === 17) { band(0x9a927f, top - .5, top); panel('front', main, .6, main.L - .6, hi - .1, hi + 3.3, .1, Math.max(1, Math.round(main.L / 4.5))); }
  if (cat === 13) { band(0x6d7378, top - 1.4, top + .2); panel('front', main, .4, main.L - .4, hi - .1, hi + 3.3, .1, Math.max(1, Math.round(main.L / 4.5))); }
  if (cat === 10) { band(0x8a2f3c, hi + 3.4, hi + 4.1); panel('front', main, .4, main.L - .4, hi - .1, hi + 3.3, .1, Math.max(1, Math.round(main.L / 4.5))); }
  if (cat === 11 && main.L > 4) { // a green cross above the entrance side
    const m = main.L / 2, green = lin(0x1f9a50);
    panel('white', main, m - .35, m + .35, top - 2.6, top - .4, .14, 1, green); panel('white', main, m - 1.1, m + 1.1, top - 1.85, top - 1.15, .15, 1, green);
  }
  if (cat === 12) { band(0x8c8a84, top - .5, top); for (const k of [-1.6, 0, 1.6]) put('flag', at(3)[0] + main.tx * k, hi, at(3)[1] + main.tz * k, Math.atan2(main.nx, main.nz)); }
}

/* house numbers, shop signs and fences mapped in this tile */
const digits = (() => {
  const c = canvas(1024, 64), g = c.getContext('2d');
  g.fillStyle = '#1d3f73'; g.fillRect(0, 0, 1024, 64);
  g.fillStyle = '#fff'; g.font = 'bold 50px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  '0123456789'.split('').forEach((d, i) => g.fillText(d, i * 64 + 32, 35));
  return new THREE.MeshBasicMaterial({ map: texture(c, true) });
})();
MAT.digits = digits;
const SIGN_COLOURS = ['#a83228', '#14406e', '#1d6b45', '#6d3a78', '#23282e'];
function nearestWall(walls_, x, z, reach) {
  let best = null, bd = reach;
  for (const w of walls_) {
    const dx = x - w.p[0], dz = z - w.p[1], s = Math.max(0, Math.min(w.L, dx * w.tx + dz * w.tz));
    const d = Math.hypot(dx - w.tx * s, dz - w.tz * s);
    if (d < bd) { bd = d; best = { w, s }; }
  }
  return best;
}
let shopSigns = null;
function townDetails(d) {
  for (const [x, z, ry, kind] of d.f || []) if (!onRoad(x, z, .3)) put(kind === 2 ? 'schoolfence' : kind ? 'wall' : 'fence', x, surfaceY(x, z), z, ry);
  shopSigns = null;
  if (!d.s && !d.n) return;
  const edges = [];
  for (const b of d.b) {
    const p = pairs(b[1]);
    let area = 0;
    p.forEach((a, i) => { const c = p[(i + 1) % p.length]; area += a[0] * c[1] - c[0] * a[1]; });
    if (area > 0) p.reverse();
    p.forEach((a, i) => {
      const c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L > 2.5) edges.push({ p: a, L, tx: (c[0] - a[0]) / L, tz: (c[1] - a[1]) / L, nx: -(c[1] - a[1]) / L, nz: (c[0] - a[0]) / L, used: [] });
    });
  }
  for (const [x, z, num] of d.n || []) {
    // the wall facing the closest street, near the address point
    const hit = nearestWall(edges.filter(e => onRoad(e.p[0] + e.tx * e.L / 2 + e.nx * 9, e.p[1] + e.tz * e.L / 2 + e.nz * 9, 5)), x, z, 30) || nearestWall(edges, x, z, 25);
    if (!hit) continue;
    const e = hit.w, text = String(num).replace(/\D/g, '').slice(0, 3), y = surfaceY(e.p[0], e.p[1]) + 2.5;
    [...text].forEach((ch, i) => {
      const s = e.L / 2 + 1.5 + i * .38, k = bucket('digits'), u = +ch / 16;
      const P = (s_, y_) => [e.p[0] + e.tx * s_ + e.nx * .14, y_, e.p[1] + e.tz * s_ + e.nz * .14], N = [e.nx, 0, e.nz];
      // walls run right-to-left as seen from outside, so the digits are laid from the far end
      const a = e.L - s - .38, b_ = e.L - s;
      tri(k, P(a, y), P(b_, y), P(b_, y + .55), [u, 0], [u + 1 / 16, 0], [u + 1 / 16, 1], N); tri(k, P(a, y), P(b_, y + .55), P(a, y + .55), [u, 0], [u + 1 / 16, 1], [u, 1], N);
    });
  }
  const placed = [];
  for (const [x, z, name, group] of d.s || []) {
    if (placed.length >= 32) break;
    const hit = nearestWall(edges, x, z, 22);
    if (!hit) continue;
    const e = hit.w, width = Math.min(4.2, e.L - .4);
    // slide along the wall until the sign does not cover another one
    let s = Math.max(width / 2 + .2, Math.min(e.L - width / 2 - .2, hit.s)), tries = 0;
    while (e.used.some(u => Math.abs(u - s) < width + .2) && tries < 8) s = width / 2 + .2 + (tries++) * (width + .25);
    if (s > e.L - width / 2) continue;
    e.used.push(s);
    placed.push({ e, s, width, name, group });
  }
  if (!placed.length) return;
  const c = canvas(1024, 1024), g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  const pos = [], uv = [];
  placed.forEach(({ e, s, width, name, group }, i) => {
    const col = i % 2, row = i >> 1;
    g.fillStyle = SIGN_COLOURS[group]; g.fillRect(col * 512, row * 64, 512, 64);
    g.fillStyle = '#fff'; g.font = 'bold 40px Segoe UI, Arial'; g.fillText(name, col * 512 + 256, row * 64 + 34, 490);
    const y = surfaceY(e.p[0] + e.tx * s, e.p[1] + e.tz * s) + 3.25, h = .7;
    const P = (s_, y_) => [e.p[0] + e.tx * s_ + e.nx * .22, y_, e.p[1] + e.tz * s_ + e.nz * .22];
    const u0 = col / 2, u1 = u0 + .5, v1 = 1 - row / 16, v0 = v1 - 1 / 16;
    const quad = [[s - width / 2, y, u0, v0], [s + width / 2, y, u1, v0], [s + width / 2, y + h, u1, v1], [s - width / 2, y, u0, v0], [s + width / 2, y + h, u1, v1], [s - width / 2, y + h, u0, v1]];
    for (const [s_, y_, u, v] of quad) { pos.push(...P(s_, y_)); uv.push(u, v); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  shopSigns = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texture(c, true), side: THREE.DoubleSide }));
}
PROTO.schoolfence = merge([[B(3.02, .75, .24), 0xcfc4aa, 0, .22], [B(3, .07, .06), 0xb9c6cd, 0, 1.95], [B(3, .07, .06), 0xb9c6cd, 0, .72], ...[-1.3, -.85, -.4, .05, .5, .95, 1.4].map(x => [B(.05, 1.4, .05), 0xb9c6cd, x, 1.32])]); // low wall with bars, as in the street photos
PROTO.wall = merge([[B(3.02, 1.9, .25), 0xcfc6b4, 0, .95], [B(3.02, .12, .34), 0xa89f8d, 0, 1.95]]);

function decorateBuilding({ edges, cat, hi, top, h, name, n, cx, cz, area }) {
  const long = edges.filter(e => e.L > 5).sort((a, b) => b.L - a.L);
  if (!long.length) return;
  const main = long[0];
  if (cat === 0 || cat === 1 || cat === 14) {
    panel('door', main, main.L / 2 - .9, main.L / 2 + .9, hi - .1, hi + 2.4, .09);
    block(bucket('concrete'), main.p[0] + main.tx * main.L / 2 + main.nx * .6, main.p[1] + main.tz * main.L / 2 + main.nz * .6, main.tx, main.tz, 2.6, 1.3, hi + 2.55, hi + 2.7);
  }
  if (cat === 1 && area < 460) houseGarden(edges, hi, n);
  if (cat === 18) { // Shevet Naftali: a stack of deep balconies between square stone pillars, pergola on the roof
    const stone = lin(0xdccbaa);
    for (const e of long.filter(e => e.L > 9).slice(0, 2)) {
      const w = Math.min(8.5, e.L * .55), a = (e.L - w) / 2, mx = e.p[0] + e.tx * e.L / 2, mz = e.p[1] + e.tz * e.L / 2;
      for (const s of [a, a + w]) block(bucket('white'), e.p[0] + e.tx * s + e.nx * 1.35, e.p[1] + e.tz * s + e.nz * 1.35, e.tx, e.tz, .5, .5, hi - .1, top - 3, stone);
      for (let y = hi + 3.1; y < top - 2.5; y += 3.1) {
        block(bucket('white'), mx + e.nx * .8, mz + e.nz * .8, e.tx, e.tz, w + .5, 1.6, y - .25, y, stone);
        panel('rail', e, a, a + w, y, y + 1.05, 1.55, w / 1.6, lin(0x8f8a80));
      }
      for (let s = a; s <= a + w + .1; s += w / 4) block(bucket('white'), e.p[0] + e.tx * s + e.nx * .2, e.p[1] + e.tz * s + e.nz * .2, e.tx, e.tz, .18, 3, top + 2.3, top + 2.5, stone);
      for (const s of [a, a + w]) block(bucket('white'), e.p[0] + e.tx * s - e.nx * 1, e.p[1] + e.tz * s - e.nz * 1, e.tx, e.tz, .3, .3, top, top + 2.3, stone);
    }
  }
  if (cat === 14) { // the crown that hides the lift machinery, often painted
    const crown = lin([0x2c4f8f, 0xd9d4c6, 0x8f969c, 0xb65f3e][n % 4]);
    block(bucket('white'), cx, cz, main.tx, main.tz, Math.min(main.L * .5, 12), Math.min(6, Math.sqrt(area) * .35), top, top + 3.2, crown);
  }
  if ((cat === 0 || cat === 14) && h > 8) {
    const awn = [0xffffff, 0xe9d9c0, 0xcfe0e8, 0xe8c9b8].map(lin)[n % 4];
    for (const e of long.filter(e => e.L > 8 && e.L < 45).slice(0, 2)) {
      const w = Math.min(4.2, e.L * .4), a = (e.L - w) / 2, mx = e.p[0] + e.tx * e.L / 2, mz = e.p[1] + e.tz * e.L / 2;
      for (let y = hi + 3.1; y < Math.min(top - 2, hi + (cat === 14 ? 80 : 38)); y += 3.1) {
        block(bucket('concrete'), mx + e.nx * .55, mz + e.nz * .55, e.tx, e.tz, w, 1.1, y - .15, y);
        panel('rail', e, a, a + w, y, y + 1, 1.08, w / 1.6, awn);
        const side = { p: [e.p[0] + e.tx * a, e.p[1] + e.tz * a], tx: e.nx, tz: e.nz, nx: -e.tx, nz: -e.tz };
        panel('rail', side, 0, 1.08, y, y + 1, 0, .7, awn);
        const other = { p: [side.p[0] + e.tx * w, side.p[1] + e.tz * w], tx: e.nx, tz: e.nz, nx: e.tx, nz: e.tz };
        panel('rail', other, 0, 1.08, y, y + 1, 0, .7, awn);
      }
    }
    // air conditioners between the windows
    for (const e of long.slice(0, 3)) for (let y = hi + 4; y < Math.min(top - 1, hi + 30); y += 3.1)
      for (let s = 3.2; s < e.L - 2; s += 6.4) if (rnd(s + n, y, e.p[0]) < .28) put('ac', e.p[0] + e.tx * s + e.nx * .18, y, e.p[1] + e.tz * s + e.nz * .18, Math.atan2(e.nx, e.nz));
  }
  if (cat === 2 || cat === 3) {
    const hue = [0xc0392b, 0x1f6f8b, 0x2e7d4f, 0xd98c1f, 0x6c4a8e].map(lin);
    for (const [i, e] of long.slice(0, 3).entries()) {
      panel('front', e, .2, e.L - .2, hi - .1, hi + 3.6, .1, Math.max(1, Math.round(e.L / 4.5)));
      block(bucket('white'), e.p[0] + e.tx * e.L / 2 + e.nx * .55, e.p[1] + e.tz * e.L / 2 + e.nz * .55, e.tx, e.tz, e.L - .4, 1.1, hi + 2.9, hi + 3.15, hue[(n + i) % hue.length]);
    }
  }
  if (cat === 4 && h > 4 && main.L > 9) {
    for (let s = 2; s + 4.5 < main.L - 1 && s < 40; s += 9) panel('roller', main, s, s + 4.5, hi - .1, hi + Math.min(4.6, h - .6), .1);
  }
  if ((cat >= 5 && cat !== 10 && cat !== 13 && cat < 14) && main.L > 4) panel('door', main, main.L / 2 - 1.6, main.L / 2 + 1.6, hi - .1, hi + 3, .1, 2);
  if (cat >= 6) publicDetails({ cat, main, hi, top, cx, cz, area });
  const title = name || { 7: 'בית ספר', 8: 'גן ילדים', 9: 'בית כנסת', 11: 'מרפאה' }[cat]; // unnamed public buildings still say what they are
  if (title && cat !== 0 && cat !== 14 && main.L > 7) wallSigns.push({ name: title, e: main, y: cat === 15 || cat === 16 ? top - 2.1 : hi + Math.min(4.4, h - .8) });
}
let wallSigns = [];

/* ---------- roads: markings, curbs, patches, cracks, drains, street lights ---------- */
const ROAD_TINT = [lin(0xffffff), lin(0xf2f2f2), lin(0xe8e8e8)];
const PAVERS = lin(0xc9aa9c), YZ_LAND = [[-2547, 2921], [-2060, 3225], [-1593, 3500], [-1590, 3640], [-2060, 3640], [-2790, 3440], [-2790, 3120], [-2650, 2985]];
const YZ_PAVED = r => { const x = (r.a[0] + r.b[0]) / 2, z = (r.a[1] + r.b[1]) / 2; return z > 2900 && x < -1590 && !/אבני החושן|ספיר|ברקת|תל חי|בני ברית/.test(r.name || '') && inPolygon(x, z, YZ_LAND); };
function roadSurface(r, lod) {
  const y = .19 + r.w * .004;
  if (r.cycle) { // mapped bicycle path: red surface with a dashed centre line
    if (lod) return;
    drape('sidewalk', strip(r.a, r.b, 2.2), .18, 4, CYCLE);
    const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], L = Math.hypot(dx, dz) || 1, P = s => [r.a[0] + dx * s / L, r.a[1] + dz * s / L];
    for (let s = 1; s + 1 < L; s += 4) drape('paint', strip(P(s), P(s + 1), .1, 0), .22, 2);
    return;
  }
  if (r.w <= 3) { if (!lod) drape(r.w === 3 ? 'soil' : 'sidewalk', strip(r.a, r.b, r.w), .17, 4); return; }
  if (r.w === 5) { drape('sidewalk', strip(r.a, r.b, r.w), y, 4); return; } // pedestrian street
  if (r.w <= 7 && YZ_PAVED(r)) { drape('sidewalk', strip(r.a, r.b, r.w), y, 3, PAVERS); return; } // the small streets of quarter 17 are paved with blocks
  drape('asphalt', strip(r.a, r.b, r.w), y, 6, ROAD_TINT[r.w >= 11 ? 2 : r.w >= 9 ? 1 : 0]);
  if (lod) return;
  const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], L = Math.hypot(dx, dz);
  if (!L) return;
  const tx = dx / L, tz = dz / L, nx = -tz, nz = tx;
  const at = (s, off) => [r.a[0] + tx * s + nx * off, r.a[1] + tz * s + nz * off];
  // markings stop before junctions
  const line = (s0, s1, off, width) => {
    const n = Math.ceil((s1 - s0) / 3) || 1, step = (s1 - s0) / n;
    for (let i = 0; i < n; i++) {
      const a = s0 + i * step, m = at(a + step / 2, 0);
      if (!nearJunction(m[0], m[1])) drape('paint', strip(at(a, off), at(a + step, off), width, 0), y + .03, 2);
    }
  };
  if (r.w >= 7) {
    drape('sidewalk', strip(r.a, r.b, r.w + 4.4), .15, 4, PAVING[Math.floor(hash((r.name || '').length + (r.name || 'x').charCodeAt(0)) * PAVING.length)]);
    for (const side of [-1, 1]) drape('concrete', strip(at(0, side * (r.w / 2 + .17)), at(L, side * (r.w / 2 + .17)), .34, 0), .18, 2);
    curbPaint(r, L, at);
    if (!r.oneway && r.w >= 9) line(0, L, 0, .16); // solid centre line on main streets
    else for (let s = 1; s < L - 2; s += 7) line(s, Math.min(L, s + 3), 0, .16);
    if (r.oneway && !r.round && L > 40) for (let s = 20; s < L - 12; s += 60) for (const side of [-1, 1]) laneArrow(at(s, side * r.w / 4), tx, tz, y + .035);
    if (r.w >= 9 && !r.round) for (const side of [-1, 1]) line(0, L, side * (r.w / 2 - .5), .14);
    if (r.w >= 11 && !r.oneway) for (const side of [-1, 1]) for (let s = 2; s < L - 2; s += 9) line(s, s + 3, side * r.w / 4, .13);
    for (let s = 6; s < L; s += 28) {
      const p = at(s, (rnd(r.a[0], s) < .5 ? -1 : 1) * (r.w / 2 - .35));
      put('drain', p[0], surfaceY(...p) + y + .03, p[1], Math.atan2(tx, tz) + Math.PI / 2);
    }
  }
  tyreMarks(r, y, L, at);
  // repairs and cracks, placed the same way every time the tile is rebuilt
  for (let s = 8; s < L; s += 17) {
    const k = rnd(r.a[0] + s, r.a[1]);
    const off = (rnd(s, r.a[0], 2) - .5) * (r.w - 2.4);
    if (k < .24) { // a repair: darker or lighter asphalt inside a black sealed edge
      const e = Math.min(L, s + 2 + k * 14), w = 1 + k * 6, tone = 150 + (rnd(s, k, 3) * 95 | 0);
      drape('asphalt', strip(at(s - .06, off), at(e + .06, off), w + .12, 0), y + .008, 6, lin(0x4c4c4c));
      drape('asphalt', strip(at(s, off), at(e, off), w, 0), y + .016, 6, lin(tone * 0x10101));
    } else if (k < .4) {
      const q = strip(at(s, off), at(s + 4, off), 2.4, 0), b = bucket('crack'), v = q.map(p => [p[0], surfaceY(...p) + y + .024, p[1]]);
      tri(b, v[0], v[1], v[2], [0, 0], [0, 1], [1, 1], [0, 1, 0]); tri(b, v[0], v[2], v[3], [0, 0], [1, 1], [1, 0], [0, 1, 0]);
    }
  }
}

/* ---------- tile scenery ---------- */
const coastDist = (x, z) => coast.reduce((d, p) => Math.min(d, Math.hypot(p[0] - x, p[1] - z)), 1e9);
function ground(x, z) { return surfaceY(x, z); }
function coastline(c, fps) {
  for (const [a, b] of c.shore || []) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!L) continue;
    const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; // towards land
    const P = (p, d, y) => [p[0] + nx * d, y, p[1] + nz * d];
    const band = (mat, d0, y0, d1, y1, u, col) => {
      const k = bucket(mat), v = [P(a, d0, y0), P(b, d0, y0), P(b, d1, y1), P(a, d1, y1)];
      tri(k, v[0], v[1], v[2], [0, 0], [u, 0], [u, 1], [0, 1, 0], col); tri(k, v[0], v[2], v[3], [0, 0], [u, 1], [0, 1], [0, 1, 0], col);
    };
    band('wet', -3, -.15, 6, .42, L / 8);
    band('foam', -7, .07, -.5, .09, L / 18);
    if (fps.length) for (let s = 10; s < L; s += 32) { // lit promenade where the city meets the beach
      const x = a[0] + (b[0] - a[0]) * s / L + nx * 30, z = a[1] + (b[1] - a[1]) * s / L + nz * 30;
      if (!onRoad(x, z, 1) && !inBuilding(x, z, fps)) put('lamp', x, ground(x, z), z, Math.atan2(nz, -nx), .8);
    }
    drape('sand', [[a[0] + nx * 5, a[1] + nz * 5], [b[0] + nx * 5, b[1] + nz * 5], [b[0] + nx * 46, b[1] + nz * 46], [a[0] + nx * 46, a[1] + nz * 46]], .05, 8);
    for (let s = 0; s < L; s += 6) {
      const k = rnd(a[0] + s, a[1]);
      if (k < .1) { const p = P([a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L], rnd(s, k) * 6 - 2, 0); put('rock', p[0], 0, p[2], k * 60, .5 + k * 8); }
    }
  }
}
function scatter(poly, step, fn) {
  const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
  for (let x = Math.ceil(Math.min(...xs) / step) * step; x < Math.max(...xs); x += step)
    for (let z = Math.ceil(Math.min(...zs) / step) * step; z < Math.max(...zs); z += step) {
      const px = x + (rnd(x, z) - .5) * step * .8, pz = z + (rnd(z, x, 1) - .5) * step * .8;
      if (inPolygon(px, pz, poly)) fn(px, pz, rnd(x, z, 2), rnd(x, z, 3));
    }
}
function scenery(c, lod) {
  if (!c) return;
  const fps = footprints(tileData[c.key], c.key);
  const free = (x, z, m) => !onRoad(x, z, m) && !inBuilding(x, z, fps);
  coastline(c, fps);
  const seaside = c.areas.some(([k]) => k === 'sand') || (c.shore || []).length > 0;
  for (const [kind, poly] of c.areas) {
    if (kind === 'park') scatter(poly, lod ? 20 : 10, (x, z, k, j) => {
      if (!free(x, z, 1.5)) return;
      const y = ground(x, z);
      if (k < .34) put(seaside ? 'palm' : ['ficus', 'ficus', 'pine', 'cypress', 'palm'][j * 5 | 0], x, y, z, j * 6, .75 + j * .5);
      else if (!lod && k < .58) put('bush', x, y, z, j * 6, .7 + j * .7);
      else if (!lod && k < .72) put('flowers', x, y + .08, z, j * 6, 1 + j);
      else if (!lod && k < .75) put('bench', x, y, z, j * 6);
      else if (!lod && k < .77) put('bin', x, y, z);
      else if (!lod && k < .79) put('lamp', x, y, z, j * 6, .6);
    });
    if (lod) continue;
    if (kind === 'pitch') for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      // tile borders cut polygons apart; do not fence along the cut
      const cut = [0, 1].some(k => Math.abs(p[k] - q[k]) < .1 && Math.abs(p[k] / TILE_M - Math.round(p[k] / TILE_M)) < .001);
      for (let s = 1.5; !cut && s < L; s += 3) { const x = p[0] + (q[0] - p[0]) * s / L, z = p[1] + (q[1] - p[1]) * s / L; put('fence', x, ground(x, z), z, -Math.atan2(q[1] - p[1], q[0] - p[0])); }
    }
  }
  for (const r of c.roads) {
    const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], L = Math.hypot(dx, dz);
    if (r.pier && !lod) for (let s = 0; s < L; s += 3.5) for (const side of [-1, 1]) {
      const x = r.a[0] + dx * s / L - dz / L * side * (r.w / 2 + .8), z = r.a[1] + dz * s / L + dx / L * side * (r.w / 2 + .8);
      if (inSea(x, z)) put('rock', x, 0, z, s, .7 + rnd(x, z));
    }
    if (r.pier && !lod) for (let s = 8; s < L; s += 28) put('lamp', r.a[0] + dx * s / L, ground(r.a[0] + dx * s / L, r.a[1] + dz * s / L), r.a[1] + dz * s / L, Math.atan2(-dx, -dz), .6);
    if (r.rail || r.pier || r.w < 7 || !L) continue;
    const industrial = c.areas.some(([k, p]) => k === 'industrial' && inPolygon(r.a[0], r.a[1], p));
    // lights alternate sides, their arm reaching over the road
    for (let s = 12; s < L; s += 34) {
      const side = (Math.round((r.a[0] + r.a[1] + s) / 34) % 2) ? 1 : -1, off = side * (r.w / 2 + 1.1);
      const x = r.a[0] + dx * s / L - dz / L * off, z = r.a[1] + dz * s / L + dx / L * off;
      if (free(x, z, .2)) put(industrial && side > 0 ? 'pole' : 'lamp', x, ground(x, z), z, Math.atan2(dz / L * side, -dx / L * side), industrial ? 1.35 : 1);
    }
    // residential streets are green too, each street with its own kind of tree
    const kind = streetTree(r.name, seaside);
    if (!industrial && r.w >= 6 && r.w < 9 && !r.round) for (let s = 7; s < L; s += 17) for (const side of [-1, 1]) {
      const off = side * (r.w / 2 + 1.7), x = r.a[0] + dx * s / L - dz / L * off, z = r.a[1] + dz * s / L + dx / L * off, k = rnd(x, z);
      if (k < .34 && free(x, z, .4)) put(kind, x, ground(x, z), z, k * 18, .5 + rnd(x, z, 4) * .25);
      else if (!lod && k > .9 && free(x, z, .4)) put('bougain', x, ground(x, z), z, k * 60, .8 + rnd(x, z, 4) * .5);
    }
    // street trees on the bigger streets
    if (!industrial && !r.round && r.w >= 9 && r.w <= 13) for (let s = 4; s < L; s += 14) for (const side of [-1, 1]) {
      const off = side * (r.w / 2 + 1.9), x = r.a[0] + dx * s / L - dz / L * off, z = r.a[1] + dz * s / L + dx / L * off;
      if (rnd(x, z) < (AVENUE.test(r.name) ? .95 : .55) && free(x, z, .5)) put(kind, x, ground(x, z), z, rnd(z, x) * 6, .5 + rnd(x, z, 4) * .3);
    }
  }
  if (lod) return;
  for (const [x, z, names] of c.corners || []) {
    const px = x + 6, pz = z + 6;
    if (!free(px, pz, .2)) continue;
    const y = ground(px, pz);
    put('streetpost', px, y, pz);
    names.slice(0, 2).forEach((name, i) => streetSigns.push({ name, x: px, z: pz, y: y + 3.3 + i * .8, street: true }));
  }
  for (const q of c.zebras || []) approach(q);
  for (const [x, z, tx, tz] of c.entries || []) {
    const px = x - tz * 5, pz = z + tx * 5;
    if (free(px, pz, .2)) put('roundabout', px, ground(px, pz), pz, Math.atan2(-tx, -tz));
  }
  for (const p of (tileData[c.key] || { p: [] }).p) if (p[0] === 'bus_stop') {
    const [, x, z] = p;
    for (const [type, ox, oz] of [['bench', 5, 3], ['bin', 7, 3]]) if (free(x + ox, z + oz, .2)) put(type, x + ox, ground(x + ox, z + oz), z + oz);
  }
}
let streetSigns = [];

const junctions = new Map();
const nearJunction = (x, z) => (junctions.get(key(x, z)) || []).some(j => Math.hypot(j[0] - x, j[1] - z) < j[2]);
{
  const arms = new Map();
  for (const [w, , flags, f] of M.roads) {
    if (flags & 24 || w < 4) continue;
    const pts = pairs(f);
    pts.forEach((p, i) => {
      const k = p[0] + ',' + p[1], a = arms.get(k) || arms.set(k, { p, n: 0, w: 0 }).get(k);
      a.n += i === 0 || i === pts.length - 1 ? 1 : 2; a.w = Math.max(a.w, w);
    });
  }
  for (const { p, n, w } of arms.values()) if (n >= 3) {
    const r = w / 2 + 2.5;
    insert(junctions, [p[0] - r, p[1] - r], [p[0] + r, p[1] + r], [p[0], p[1], r]);
  }
}

/* ---------- data prepared once: shoreline, street corners, roundabout entries ---------- */
for (let i = 1; i < coast.length; i++) {
  const p = coast[i - 1], q = coast[i], c = content(tileKey((p[0] + q[0]) / 2, (p[1] + q[1]) / 2));
  (c.shore || (c.shore = [])).push([p, q]);
}
{
  const nodes = new Map(), round = new Set(), ends = [];
  for (const [w, name, flags, f] of M.roads) {
    if (flags & 24 || w < 6) continue;
    const pts = pairs(f);
    pts.forEach((p, i) => {
      const k = p[0] + ',' + p[1];
      if (flags & 32) round.add(k);
      if (name) { if (!nodes.has(k)) nodes.set(k, new Set()); nodes.get(k).add(name); }
      if ((i === 0 || i === pts.length - 1) && !(flags & 32)) {
        const q = pts[i ? i - 1 : 1], L = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
        ends.push([k, p, (p[0] - q[0]) / L, (p[1] - q[1]) / L, !(flags & 1) || i > 0, w]);
      }
    });
  }
  const used = [];
  for (const [k, names] of nodes) {
    if (names.size < 2) continue;
    const [x, z] = k.split(',').map(Number);
    if (used.some(u => Math.abs(u[0] - x) < 40 && Math.abs(u[1] - z) < 40)) continue;
    used.push([x, z]);
    const c = content(tileKey(x, z));
    (c.corners || (c.corners = [])).push([x, z, [...names]]);
  }
  for (const [k, p, tx, tz, entering, w] of ends) if (round.has(k)) {
    const zc = content(tileKey(p[0] - tx * 12, p[1] - tz * 12));
    (zc.zebras || (zc.zebras = [])).push([p[0], p[1], tx, tz, w, entering]);
    if (!entering) continue;
    const x = p[0] - tx * 7, z = p[1] - tz * 7, c = content(tileKey(x, z));
    (c.entries || (c.entries = [])).push([x, z, tx, tz]);
  }
  for (const [k, c] of tileContent) c.key = k;
}
/* lettering fixed to a wall */
function wallSign({ name, e, y }) {
  const c = canvas(512, 96), g = c.getContext('2d');
  g.fillStyle = '#16324a'; g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#fff'; g.font = 'bold 50px Segoe UI, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  g.fillText(name, 256, 50, 480);
  const w = Math.min(7, e.L - 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 96 / 512), new THREE.MeshBasicMaterial({ map: texture(c, true) }));
  m.position.set(e.p[0] + e.tx * e.L / 2 + e.nx * .16, y, e.p[1] + e.tz * e.L / 2 + e.nz * .16);
  m.rotation.y = Math.atan2(e.nx, e.nz);
  return m;
}
function updateDetails(dt) {
  MAT.foam.map.offset.x += dt * .02;
  MAT.foam.map.offset.y = Math.sin(performance.now() / 1400) * .08;
  cullProps();
}
