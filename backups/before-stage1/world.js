'use strict';
/* Renderer, procedural PBR materials and the static city. */
const $ = id => document.getElementById(id);
const M = window.MAP;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const pairs = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .82;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 1, 4000);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ---------- sky, sun, reflections ---------- */
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
function makeEnv(top, horizon, ground) {
  const s = new THREE.Scene();
  const g = new THREE.SphereGeometry(100, 32, 24);
  const col = [], p = g.attributes.position, c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 100;
    if (y >= 0) c.copy(lin(horizon)).lerp(lin(top), Math.pow(y, .5)); else c.copy(lin(horizon)).lerp(lin(ground), Math.min(1, -y * 5));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s).texture;
  pm.dispose();
  return tex;
}
const ENV = { day: makeEnv(0x3f7fd0, 0xcfe3f5, 0x8d7f66), night: makeEnv(0x050a1c, 0x1c2a4a, 0x0a0a0c) };
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x8a7a60, .35);
const sun = new THREE.DirectionalLight(0xffefd5, 2.2);
const SUN_DIR = new THREE.Vector3(-.55, .75, .38).normalize();
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 900 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .6;
scene.add(hemi, sun, sun.target);
scene.fog = new THREE.Fog(0xcfe3f5, 600, 1900);

/* ---------- procedural textures: colour, height -> normal, roughness/metalness ---------- */
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texture(c, srgb) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  if (srgb) t.encoding = THREE.sRGBEncoding;
  return t;
}
function normalFrom(height, strength) {
  const w = height.width, h = height.height;
  const src = height.getContext('2d').getImageData(0, 0, w, h).data;
  const out = canvas(w, h), g = out.getContext('2d'), img = g.createImageData(w, h);
  const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const L = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    img.data[i] = (dx / L * .5 + .5) * 255; img.data[i + 1] = (dy / L * .5 + .5) * 255; img.data[i + 2] = (1 / L * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return out;
}
/* photographed CC0 textures from polyhaven.com, decoded before this script runs */
const IMG = window.IMG;
function tiled(ctx, img, size, px) {
  for (let x = 0; x < size; x += px) for (let y = 0; y < size; y += px) ctx.drawImage(img, x, y, px, px);
}
function graded(img, tint, mode) {
  const c = canvas(img.width, img.height), g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  if (tint) { g.globalCompositeOperation = mode || 'soft-light'; g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height); }
  return c;
}
/* A surface paints into three layers at once. orm: green = roughness, blue = metalness. */
function surface(size, base, height, rough, metal = 0, scale = 1) {
  const c = canvas(size * scale), h = canvas(size * scale), r = canvas(size * scale), e = canvas(size * scale);
  const C = c.getContext('2d'), H = h.getContext('2d'), R = r.getContext('2d'), E = e.getContext('2d');
  for (const g of [C, H, R, E]) g.scale(scale, scale);
  const orm = (ro, me) => `rgb(0,${ro * 255 | 0},${me * 255 | 0})`;
  const grey = v => `rgb(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0})`;
  const rect = (x, y, w, hh, col, ht, ro, me = metal) => {
    if (col) { C.fillStyle = col; C.fillRect(x, y, w, hh); }
    if (ht !== null) { H.fillStyle = grey(ht); H.fillRect(x, y, w, hh); }
    if (ro !== null) { R.fillStyle = orm(ro, me); R.fillRect(x, y, w, hh); }
  };
  rect(0, 0, size, size, base, height, rough);
  E.fillStyle = '#000'; E.fillRect(0, 0, size, size);
  let wallPhoto = null;
  const holes = [];
  /* cover the wall with a photo; px = size of one repeat */
  const photo = (p, px, tint, mode) => {
    wallPhoto = { p, px };
    tiled(C, graded(p.d, tint, mode), size, px);
    tiled(R, p.r, size, px);
    R.save(); R.globalCompositeOperation = 'multiply'; R.fillStyle = '#0f0'; R.fillRect(0, 0, size, size); R.restore();
  };
  const noise = (amount, bumps, n = size * size / 6) => {
    for (let i = 0; i < n; i++) {
      const x = Math.random() * size, y = Math.random() * size, s = rand(1, 3);
      C.fillStyle = Math.random() < .5 ? `rgba(0,0,0,${Math.random() * amount})` : `rgba(255,255,255,${Math.random() * amount})`;
      C.fillRect(x, y, s, s);
      if (bumps) { H.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * bumps})`; H.fillRect(x, y, s, s); }
    }
  };
  const done = (strength, opts = {}) => {
    const normal = normalFrom(h, strength * scale);
    if (wallPhoto) {
      // photo normals everywhere except over the windows
      const N = normal.getContext('2d');
      N.save(); N.scale(scale, scale); N.beginPath(); N.rect(0, 0, size, size);
      for (const q of holes) N.rect(...q);
      N.clip('evenodd'); tiled(N, wallPhoto.p.n, size, wallPhoto.px); N.restore();
    }
    const map = texture(r);
    return new THREE.MeshStandardMaterial(Object.assign({
      map: texture(c, true), normalMap: texture(normal), roughnessMap: map, metalnessMap: map,
      roughness: 1, metalness: 1, vertexColors: true, envMap: ENV.day
    }, opts));
  };
  return { C, H, E, e, rect, noise, photo, holes, done };
}
/* a plain photo material; repeat = photo tiles per UV unit */
function photoMat(p, repeat, tint, mode, metal = 0) {
  const map = texture(graded(p.d, tint, mode), true);
  map.repeat.set(repeat, repeat);
  return new THREE.MeshStandardMaterial({
    map, normalMap: texture(p.n), roughnessMap: texture(p.r), roughness: 1, metalness: metal,
    vertexColors: true, envMap: ENV.day
  });
}

/* One facade tile is 4 bays x 4 floors = 12.8 m x 12.4 m. */
const TILE_W = 12.8, TILE_H = 12.4;
const windowMats = [];
function facade(o) {
  const s = surface(512, o.wall, .6, o.wallRough);
  s.photo(o.photo, o.px, o.tint, o.mode);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const x = col * 128 + (128 - o.ww) / 2, y = row * 128 + o.top;
    s.holes.push([x - 5, y - 5, o.ww + 10, o.wh + 10]);
    s.rect(x - 5, y - 5, o.ww + 10, o.wh + 10, o.frame, .75, .5);
    const g = s.C.createLinearGradient(x, y, x + o.ww, y + o.wh);
    g.addColorStop(0, o.glass[0]); g.addColorStop(1, o.glass[1]);
    s.rect(x, y, o.ww, o.wh, g, .25, .08, .65);
    s.rect(x + o.ww / 2 - 2, y, 4, o.wh, o.frame, .5, .4);
    if (o.shutter && Math.random() < .55) {
      const sh = o.wh * rand(.25, .8);
      for (let yy = 0; yy < sh; yy += 6) s.rect(x, y + yy, o.ww, 4, o.shutter, .55, .6, 0);
    }
    if (o.sill) s.rect(x - 8, y + o.wh + 5, o.ww + 16, 7, o.sill, 1, .7);
    if (Math.random() < .4) { s.E.fillStyle = pick(['#ffd58a', '#ffe9bd', '#cfe4ff', '#ffc56b']); s.E.fillRect(x, y, o.ww, o.wh); }
  }
  const m = s.done(o.depth || 3, { emissiveMap: texture(s.e, true), emissive: 0xffffff, emissiveIntensity: 0 });
  windowMats.push(m);
  return m;
}
const MAT = {};
MAT.plaster = facade({ photo: IMG.plaster, px: 256, tint: 'rgba(255,250,238,.55)', mode: 'screen', wall: '#e9e2d3', wallRough: .92, ww: 58, wh: 60, top: 34, frame: '#d8d8d4', glass: ['#5d7f9c', '#1d2c3a'], shutter: '#c9c6bd', sill: '#bdb6a8' });
MAT.house = facade({ photo: IMG.plaster, px: 170, tint: 'rgba(255,226,180,.5)', mode: 'screen', wall: '#efe6d4', wallRough: .95, ww: 48, wh: 54, top: 38, frame: '#7a5a3c', glass: ['#54728a', '#16222d'], shutter: '#8d6a47', sill: '#cfc3ad' });
MAT.stone = facade({ photo: IMG.stone, px: 128, wall: '#b9ab8e', wallRough: .85, ww: 56, wh: 68, top: 30, frame: '#8c8a84', glass: ['#4d6c86', '#141f2b'], sill: '#d6cbb0', depth: 4 });
MAT.shop = facade({ photo: IMG.concrete, px: 256, tint: 'rgba(255,255,255,.25)', mode: 'screen', wall: '#cfcbc4', wallRough: .6, ww: 108, wh: 82, top: 24, frame: '#2f3438', glass: ['#7fa6bd', '#1b3140'], sill: '#8b8f93' });
MAT.glass = facade({ photo: IMG.concrete, px: 256, wall: '#8d979f', wallRough: .35, ww: 118, wh: 106, top: 11, frame: '#c4cbd1', glass: ['#8fb4d0', '#24445e'], depth: 2 });
MAT.metal = photoMat(IMG.metal, 4, null, null, .5);
function plain(base, rough, grain, bumps, strength, extra, paint, metal = 0) {
  const s = surface(256, base, .5, rough, metal);
  if (paint) paint(s);
  s.noise(grain, bumps, 14000);
  return s.done(strength, extra);
}
MAT.asphalt = photoMat(IMG.asphalt, 1.5, 'rgba(120,120,125,1)', 'multiply');
MAT.asphalt.color.setScalar(1.25);
MAT.paint = plain('#d9d5c0', .6, .15, .1, 1);
MAT.sidewalk = photoMat(IMG.sidewalk, 2, 'rgba(255,240,215,.3)', 'screen');
MAT.sand = photoMat(IMG.sand, 2.5);
MAT.soil = photoMat(IMG.soil, 4, 'rgba(215,200,170,.45)', 'source-over');
MAT.grass = photoMat(IMG.grass, 2, 'rgba(70,150,40,.5)', 'soft-light');
MAT.concrete = photoMat(IMG.concrete, 2);
MAT.roof = photoMat(IMG.roof, 2);
MAT.tiles = photoMat(IMG.tiles, 1, 'rgba(210,90,50,.5)', 'soft-light');
MAT.solar = plain('#1d2b4a', .15, .05, 0, 1, null, s => { for (let x = 0; x < 256; x += 32) s.rect(x, 0, 2, 256, '#8892a6', .7, .4); }, .6);
MAT.white = plain('#e8e8e4', .4, .05, .05, 1);
MAT.water = (() => {
  const s = surface(256, '#1f6f95', .5, .12);
  for (let i = 0; i < 500; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, rr = rand(6, 22);
    const g = s.H.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.35)`); g.addColorStop(1, 'rgba(128,128,128,0)');
    s.H.fillStyle = g; s.H.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  return s.done(2.5, { metalness: .35, roughness: .9 });
})();

/* ---------- geometry buckets: one mesh per chunk and material ---------- */
const CHUNK = 400;
const chunks = new Map();
function bucket(x, z, mat) {
  const k = Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK);
  if (!chunks.has(k)) chunks.set(k, {});
  const c = chunks.get(k);
  return c[mat] || (c[mat] = { pos: [], col: [], nor: [], uv: [] });
}
const WHITE = new THREE.Color(1, 1, 1);
/* Adds a triangle and winds it so that it faces along n. */
function tri(b, a, c, d, ua, uc, ud, n, col = WHITE) {
  const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { [c, d] = [d, c]; [uc, ud] = [ud, uc]; }
  b.pos.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
  b.uv.push(ua[0], ua[1], uc[0], uc[1], ud[0], ud[1]);
  for (let i = 0; i < 3; i++) { b.nor.push(n[0], n[1], n[2]); b.col.push(col.r, col.g, col.b); }
}
function quad3(b, p, q, r, s, n, sc, col) {
  const u = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / sc, v = Math.hypot(s[0] - p[0], s[1] - p[1], s[2] - p[2]) / sc;
  tri(b, p, q, r, [0, 0], [u, 0], [u, v], n, col); tri(b, p, r, s, [0, 0], [u, v], [0, v], n, col);
}
/* flat horizontal polygon with world-space UVs, sc = metres per texture repeat */
function polygon(mat, pts, y, sc, col) {
  const v = pts.map(p => new THREE.Vector2(p[0], p[1]));
  const b = bucket(pts[0][0], pts[0][1], mat);
  for (const f of THREE.ShapeUtils.triangulateShape(v, [])) {
    const [a, c, d] = f.map(i => [v[i].x, y, v[i].y]);
    tri(b, a, c, d, [a[0] / sc, a[2] / sc], [c[0] / sc, c[2] / sc], [d[0] / sc, d[2] / sc], [0, 1, 0], col);
  }
}
function ribbon(mat, p, q, w, y, sc) {
  const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
  if (!L) return;
  const nx = -dz / L * w / 2, nz = dx / L * w / 2, ex = dx / L * w * .3, ez = dz / L * w * .3;
  const pts = [[p[0] - ex + nx, p[1] - ez + nz], [q[0] + ex + nx, q[1] + ez + nz], [q[0] + ex - nx, q[1] + ez - nz], [p[0] - ex - nx, p[1] - ez - nz]];
  const b = bucket(p[0], p[1], mat), v = pts.map(a => [a[0], y, a[1]]), u = pts.map(a => [a[0] / sc, a[1] / sc]);
  tri(b, v[0], v[1], v[2], u[0], u[1], u[2], [0, 1, 0]); tri(b, v[0], v[2], v[3], u[0], u[2], u[3], [0, 1, 0]);
}
/* solid box standing on (cx, cz), aligned to direction (tx, tz) */
function block(b, cx, cz, tx, tz, len, depth, y0, y1, col) {
  const c = (l, d, y) => [cx + tx * l * len / 2 - tz * d * depth / 2, y, cz + tz * l * len / 2 + tx * d * depth / 2];
  const side = (l0, d0, l1, d1, n) => quad3(b, c(l0, d0, y0), c(l1, d1, y0), c(l1, d1, y1), c(l0, d0, y1), n, 3, col);
  side(-1, 1, 1, 1, [-tz, 0, tx]); side(1, -1, -1, -1, [tz, 0, -tx]); side(1, 1, 1, -1, [tx, 0, tz]); side(-1, -1, -1, 1, [-tx, 0, -tz]);
  quad3(b, c(-1, -1, y1), c(1, -1, y1), c(1, 1, y1), c(-1, 1, y1), [0, 1, 0], 3, col);
  quad3(b, c(-1, -1, y0), c(1, -1, y0), c(1, 1, y0), c(-1, 1, y0), [0, -1, 0], 3, col);
}

/* ---------- spatial hashes ---------- */
const CELL = 40;
const walls = new Map(), roadGrid = new Map();
const key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
function insert(grid, p, q, item) {
  for (let x = Math.floor(Math.min(p[0], q[0]) / CELL); x <= Math.floor(Math.max(p[0], q[0]) / CELL); x++)
    for (let z = Math.floor(Math.min(p[1], q[1]) / CELL); z <= Math.floor(Math.max(p[1], q[1]) / CELL); z++) {
      const k = x + ',' + z;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(item);
    }
}

/* ---------- ground, sea, areas, roads ---------- */
function flatMesh(geo, mat, y, repeatMetres) {
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv, col = [];
  for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i) / repeatMetres, -p.getZ(i) / repeatMetres); col.push(1, 1, 1); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, mat);
  m.position.y = y; m.receiveShadow = true; scene.add(m);
  return m;
}
flatMesh(new THREE.PlaneGeometry(30000, 30000), MAT.soil, -.3, 16);
const coast = pairs(M.coast);
{
  const sea = coast.concat([[-12000, coast[coast.length - 1][1]], [-12000, coast[0][1]]]);
  const shape = new THREE.Shape(sea.map(p => new THREE.Vector2(p[0], -p[1])));
  flatMesh(new THREE.ShapeGeometry(shape), MAT.water, .02, 30);
  for (let i = 1; i < coast.length; i++) ribbon('sand', coast[i - 1], coast[i], 40, .01, 8);
}
/* minimap colour, height, material, texture size */
const AREA = { water: [0x2b7fb8, .05, 'water', 30], sand: [0xe8d49a, .03, 'sand', 8], park: [0x5d9c4a, .06, 'grass', 7], pitch: [0x3f8f5f, .08, 'grass', 4], pier: [0x9a9a92, .09, 'concrete', 6], industrial: [0xb3a897, .025, 'concrete', 12] };
for (const [kind, f] of M.areas) {
  const [, y, mat, sc] = AREA[kind];
  polygon(mat, pairs(f), y, sc);
}
const driveable = [];
for (const [w, name, f] of M.roads) {
  const pts = pairs(f);
  const small = w <= 2, y = small ? .12 : .14 + w * .004;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i];
    ribbon(small ? 'sidewalk' : 'asphalt', p, q, w, y, small ? 4 : 6);
    if (w >= 7) ribbon('sidewalk', p, q, w + 4, .11, 4);
    if (w >= 9) ribbon('paint', p, q, .3, y + .02, 3);
    insert(roadGrid, p, q, { p, q, name, w });
  }
  if (w >= 6) driveable.push({ pts, name, w });
}

/* ---------- buildings (footprints, heights and use from OSM) ---------- */
/* 0 apartments, 1 house, 2 shop, 3 tower, 4 industrial, 5 public, 6 worship */
const WALL_MAT = ['plaster', 'house', 'shop', 'glass', 'metal', 'stone', 'stone'];
const TINTS = [0xffffff, 0xfff0da, 0xf3e3cf, 0xffffff, 0xf6e9dd, 0xe6edf0, 0xfbe0cf].map(lin);
function hash(n) { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); }
const signs = [];
M.buildings.forEach(([h, f, cat, name], n) => {
  const pts = pairs(f);
  let area = 0, cx = 0, cz = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; cx += p[0] / pts.length; cz += p[1] / pts.length; }
  if (area > 0) pts.reverse();
  area = Math.abs(area) / 2;
  const mat = WALL_MAT[cat], tint = TINTS[n % TINTS.length];
  const edges = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return { p, q, L, tx: (q[0] - p[0]) / L, tz: (q[1] - p[1]) / L, nx: -(q[1] - p[1]) / L, nz: (q[0] - p[0]) / L };
  });
  const house = cat === 1 && area < 260 && h < 9;
  let along = 0;
  for (const e of edges) {
    const { p, q, L } = e, nor = [e.nx, 0, e.nz];
    const b = bucket(cx, cz, mat);
    // fit a whole number of window bays on every wall
    const bays = Math.max(1, Math.round(L / 3.2)), u0 = along, u1 = along + bays / 4, v1 = h / TILE_H;
    along = u1;
    const a = [p[0], 0, p[1]], c = [q[0], 0, q[1]], d = [q[0], h, q[1]], g = [p[0], h, p[1]];
    tri(b, a, c, d, [u0, 0], [u1, 0], [u1, v1], nor, tint); tri(b, a, d, g, [u0, 0], [u1, v1], [u0, v1], nor, tint);
    if (!house && L > 2) block(bucket(cx, cz, 'concrete'), (p[0] + q[0]) / 2 - e.nx * .15, (p[1] + q[1]) / 2 - e.nz * .15, e.tx, e.tz, L, .3, h, h + .9);
    insert(walls, p, q, [p, q]);
  }
  // balconies on the two longest walls of apartment blocks
  if (cat === 0 && h > 8) for (const e of edges.filter(e => e.L > 8 && e.L < 45).sort((a, b) => b.L - a.L).slice(0, 2)) {
    const x = (e.p[0] + e.q[0]) / 2 + e.nx * .55, z = (e.p[1] + e.q[1]) / 2 + e.nz * .55;
    const w = Math.min(4.2, e.L * .4), top = Math.min(h - 2, 38);
    for (let y = 3.1; y < top; y += 3.1) {
      block(bucket(cx, cz, 'concrete'), x, z, e.tx, e.tz, w, 1.1, y - .15, y);
      block(bucket(cx, cz, 'white'), x + e.nx * .5, z + e.nz * .5, e.tx, e.tz, w, .08, y, y + .95);
    }
  }
  if (house) {
    const b = bucket(cx, cz, 'tiles'), peak = [cx, h + Math.min(3, Math.sqrt(area) * .22), cz];
    for (const e of edges) {
      const a = [e.p[0] + e.nx * .4, h, e.p[1] + e.nz * .4], c = [e.q[0] + e.nx * .4, h, e.q[1] + e.nz * .4];
      const ux = c[0] - a[0], uz = c[2] - a[2], vx = peak[0] - a[0], vy = peak[1] - h, vz = peak[2] - a[2];
      let N = [-uz * vy, uz * vx - ux * vz, ux * vy];
      const len = Math.hypot(...N) || 1, s = (N[1] < 0 ? -1 : 1) / len;
      N = N.map(v => v * s);
      tri(b, a, c, peak, [0, 0], [e.L / 3, 0], [e.L / 6, Math.hypot(vx, vy, vz) / 3], N);
    }
  } else {
    polygon('roof', pts, h, 6);
    // Israeli roof clutter: solar collectors and water tanks
    if (cat !== 4 && area > 60) for (let i = 0; i < Math.min(5, area / 90); i++) {
      const e = edges[i % edges.length], k = .25 + hash(n + i) * .5;
      const x = e.p[0] + (cx - e.p[0]) * k, z = e.p[1] + (cz - e.p[1]) * k;
      block(bucket(cx, cz, 'solar'), x, z, 1, 0, 1.6, 1.1, h + .35, h + .5);
      block(bucket(cx, cz, 'white'), x, z - .9, 1, 0, 1.3, .65, h + .5, h + 1.15);
    }
  }
  if (name) signs.push({ name, x: cx, z: cz, y: h + 5 });
});

const chunkMeshes = [];
let triangles = 0;
const CASTERS = new Set(['plaster', 'house', 'shop', 'glass', 'metal', 'stone', 'concrete', 'white', 'tiles']);
for (const [k, mats] of chunks) {
  const [cx, cz] = k.split(',').map(Number);
  const group = new THREE.Group();
  for (const [name, b] of Object.entries(mats)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    triangles += b.pos.length / 9;
    const m = new THREE.Mesh(g, MAT[name]);
    m.castShadow = CASTERS.has(name); m.receiveShadow = true;
    group.add(m);
  }
  scene.add(group);
  chunkMeshes.push({ mesh: group, x: (cx + .5) * CHUNK, z: (cz + .5) * CHUNK });
}
chunks.clear();

/* name signs above named buildings, created only when the player is near */
function makeSign(s) {
  const c = canvas(512, 96), g = c.getContext('2d');
  g.fillStyle = 'rgba(11,22,34,.82)'; g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#fff'; g.font = 'bold 44px Segoe UI, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  g.fillText(s.name, 256, 50, 490);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(c, true), toneMapped: false }));
  sp.scale.set(16, 3, 1); sp.position.set(s.x, s.y, s.z); scene.add(sp);
  return sp;
}

/* graphics levels: low has no shadows, high draws further and sharper */
const QUALITY = [
  { name: 'נמוכה', ratio: .75, shadows: false, view: 900 },
  { name: 'בינונית', ratio: 1, shadows: true, view: 1200 },
  { name: 'גבוהה', ratio: 1.5, shadows: true, view: 2000 }
];
let quality = 1;
try { const q = Number(localStorage.getItem('ashdod-quality') ?? 1); if (QUALITY[q]) quality = q; } catch (e) { /* storage blocked */ }
function setQuality(q) {
  quality = q;
  const o = QUALITY[q];
  renderer.setPixelRatio(Math.min(devicePixelRatio, o.ratio));
  renderer.setSize(innerWidth, innerHeight);
  sun.castShadow = o.shadows;
  scene.fog.near = o.view * .35; scene.fog.far = o.view;
  camera.far = o.view + 900; camera.updateProjectionMatrix();
  try { localStorage.setItem('ashdod-quality', q); } catch (e) { /* storage blocked */ }
}
setQuality(quality);

let isNight = false;
function setNight(night) {
  isNight = night;
  const env = night ? ENV.night : ENV.day;
  for (const m of Object.values(MAT)) m.envMap = env;
  for (const m of windowMats) m.emissiveIntensity = night ? .9 : 0;
  scene.background = lin(night ? 0x0b1430 : 0x9cc6ee);
  scene.fog.color.copy(lin(night ? 0x0b1430 : 0xcfe3f5));
  hemi.intensity = night ? .18 : .35; sun.intensity = night ? .25 : 2.2;
  sun.color.setHex(night ? 0x9db4ff : 0xffefd5);
}
setNight(false);
function updateWorld(dt, p) {
  sun.position.set(p.x, 0, p.z).addScaledVector(SUN_DIR, 400);
  sun.target.position.set(p.x, 0, p.z);
  MAT.water.normalMap.offset.x += dt * .025; MAT.water.normalMap.offset.y += dt * .015;
  for (const s of signs) {
    const near = Math.hypot(s.x - p.x, s.z - p.z) < 220;
    if (near && !s.sprite) s.sprite = makeSign(s);
    if (s.sprite) s.sprite.visible = near;
  }
}
