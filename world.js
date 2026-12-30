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
renderer.debug.checkShaderErrors = false; // asking the GPU for each shader's log stalls loading for seconds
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
/* sky above, a ring of city buildings around the horizon, pavement below: this is what metal and glass reflect */
function makeEnv(top, horizon, ground, city = 1) {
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
  const walls = [0xf0e8d8, 0xd9c7a4, 0xb9b4a8, 0x6f8ea6, 0xe8e2d4, 0xa58f72, 0x8c949a, 0xcfa582], light = lin(horizon);
  for (let i = 0; i < 46; i++) {
    const h1 = Math.abs(Math.sin(i * 12.99) * 437.5) % 1, h2 = Math.abs(Math.sin(i * 78.2) * 157.3) % 1, a = i / 46 * Math.PI * 2, hh = 7 + h1 * h1 * 26;
    const m = new THREE.Mesh(new THREE.BoxGeometry(6 + h2 * 5, hh, 5), new THREE.MeshBasicMaterial({ color: lin(walls[i % 8]).multiply(light).multiplyScalar(city * (.45 + .4 * h2)) }));
    m.position.set(Math.cos(a) * 72, hh / 2 - 3, Math.sin(a) * 72); m.lookAt(0, hh / 2 - 3, 0); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s).texture;
  pm.dispose();
  return tex;
}
const ENV = { day: makeEnv(0x86abd8, 0xf7f3ea, 0x918c82), night: makeEnv(0x050a1c, 0x1c2a4a, 0x0a0a0c) };
const hemi = new THREE.HemisphereLight(0xe2e8ee, 0x8a7a60, .35);
const sun = new THREE.DirectionalLight(0xffefd5, 2.2);
const SUN_DIR = new THREE.Vector3(-.55, .75, .38).normalize();
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 900 });
sun.shadow.bias = -.0003; sun.shadow.normalBias = .09; sun.shadow.radius = 2.2; // sharp enough for the car, soft at the edge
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
  const d = img.data, k = strength / 255; // runs over millions of pixels at load: no closures or Math.hypot here
  for (let y = 0; y < h; y++) {
    const row = y * w, up = (y ? y - 1 : h - 1) * w, down = (y < h - 1 ? y + 1 : 0) * w;
    for (let x = 0; x < w; x++) {
      const dx = (src[(row + (x ? x - 1 : w - 1)) * 4] - src[(row + (x < w - 1 ? x + 1 : 0)) * 4]) * k, dy = (src[(down + x) * 4] - src[(up + x) * 4]) * k;
      const L = Math.sqrt(dx * dx + dy * dy + 1), i = (row + x) * 4;
      d[i] = (dx / L * .5 + .5) * 255; d[i + 1] = (dy / L * .5 + .5) * 255; d[i + 2] = (1 / L * .5 + .5) * 255; d[i + 3] = 255;
    }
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
    s.rect(x, y, o.ww, o.wh, g, .25, .08, .8);
    s.C.fillStyle = 'rgba(176,200,220,.3)'; s.C.fillRect(x, y, o.ww, o.wh); // lighter glass mirrors more of the sky and city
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
MAT.school = facade({ photo: IMG.plaster, px: 256, tint: 'rgba(255,214,140,.55)', mode: 'multiply', wall: '#e3b873', wallRough: .9, ww: 112, wh: 56, top: 36, frame: '#2f6fb0', glass: ['#7fb0d0', '#1d3346'], sill: '#c4552d' });
MAT.kinder = facade({ photo: IMG.plaster, px: 200, tint: 'rgba(255,255,255,.5)', mode: 'screen', wall: '#f6efe0', wallRough: .9, ww: 70, wh: 58, top: 42, frame: '#e2572b', glass: ['#8cc4dd', '#2a4a60'], sill: '#2e9e6a' });
MAT.mall = facade({ photo: IMG.concrete, px: 256, tint: 'rgba(255,240,225,.6)', mode: 'screen', wall: '#d9d2c6', wallRough: .55, ww: 122, wh: 40, top: 46, frame: '#8a2f3c', glass: ['#9cc3d8', '#27465c'], sill: '#8a2f3c' });
MAT.medical = facade({ photo: IMG.plaster, px: 256, tint: 'rgba(255,255,255,.75)', mode: 'screen', wall: '#f4f6f7', wallRough: .7, ww: 90, wh: 64, top: 32, frame: '#9fb3bf', glass: ['#8ab8d2', '#223a4d'], sill: '#3c8f86' });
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

/* ---------- geometry buckets: one mesh per tile and material ---------- */
const TILE_M = M.tile, STEP = M.step;
let cur = null; // buckets of the tile being built
const bucket = mat => cur[mat] || (cur[mat] = { pos: [], col: [], nor: [], uv: [] });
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
/* solid box standing on (cx, cz), aligned to direction (tx, tz) */
function block(b, cx, cz, tx, tz, len, depth, y0, y1, col) {
  const c = (l, d, y) => [cx + tx * l * len / 2 - tz * d * depth / 2, y, cz + tz * l * len / 2 + tx * d * depth / 2];
  const side = (l0, d0, l1, d1, n) => quad3(b, c(l0, d0, y0), c(l1, d1, y0), c(l1, d1, y1), c(l0, d0, y1), n, 3, col);
  side(-1, 1, 1, 1, [-tz, 0, tx]); side(1, -1, -1, -1, [tz, 0, -tx]); side(1, 1, 1, -1, [tx, 0, tz]); side(-1, -1, -1, 1, [-tx, 0, -tz]);
  quad3(b, c(-1, -1, y1), c(1, -1, y1), c(1, 1, y1), c(-1, 1, y1), [0, 1, 0], 3, col);
}

/* ---------- terrain: a height grid from real elevation data ---------- */
const [BX0, BZ0, BX1, BZ1] = M.bounds;
const NX = (BX1 - BX0) / STEP + 1, NZ = (BZ1 - BZ0) / STEP + 1;
const HEIGHTS = new Int16Array(Uint8Array.from(atob(M.terrain), c => c.charCodeAt(0)).buffer);
const gridH = (i, j) => HEIGHTS[Math.max(0, Math.min(NZ - 1, j)) * NX + Math.max(0, Math.min(NX - 1, i))] / 10;
/* exactly the height of the terrain triangles that are drawn */
function groundY(x, z) {
  const fx = (x - BX0) / STEP, fz = (z - BZ0) / STEP, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = gridH(i, j), d = gridH(i + 1, j + 1);
  return u > v ? a + (gridH(i + 1, j) - a) * u + (d - gridH(i + 1, j)) * v
    : a + (d - gridH(i, j + 1)) * u + (gridH(i, j + 1) - a) * v;
}
const surfaceY = (x, z) => Math.max(.4, groundY(x, z));

function clip(poly, a, b) { // keep the part left of a->b
  const out = [];
  const side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q);
    if (sp >= 0) out.push(p);
    if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
/* lays a flat convex polygon on the terrain by cutting it along the terrain triangles */
function drape(mat, poly, off, sc, col) {
  const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
  const b = bucket(mat);
  for (let i = Math.floor((Math.min(...xs) - BX0) / STEP); i <= Math.floor((Math.max(...xs) - BX0) / STEP); i++)
    for (let j = Math.floor((Math.min(...zs) - BZ0) / STEP); j <= Math.floor((Math.max(...zs) - BZ0) / STEP); j++) {
      const x = BX0 + i * STEP, z = BZ0 + j * STEP;
      const c00 = [x, z], c10 = [x + STEP, z], c11 = [x + STEP, z + STEP], c01 = [x, z + STEP];
      for (const t of [[c00, c10, c11], [c00, c11, c01]]) {
        let p = poly;
        for (let k = 0; k < 3 && p.length; k++) p = clip(p, t[k], t[(k + 1) % 3]);
        if (p.length < 3) continue;
        const v = p.map(q => [q[0], surfaceY(q[0], q[1]) + off, q[1]]), uv = p.map(q => [q[0] / sc, q[1] / sc]);
        for (let k = 1; k + 1 < p.length; k++) tri(b, v[0], v[k], v[k + 1], uv[0], uv[k], uv[k + 1], [0, 1, 0], col);
      }
    }
}
function strip(p, q, w, ext = .3) {
  const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1;
  const nx = -dz / L * w / 2, nz = dx / L * w / 2, ex = dx / L * w * ext, ez = dz / L * w * ext;
  return [[p[0] - ex + nx, p[1] - ez + nz], [q[0] + ex + nx, q[1] + ez + nz], [q[0] + ex - nx, q[1] + ez - nz], [p[0] - ex - nx, p[1] - ez - nz]];
}
const town = (x, z) => (roadGrid.get(key(x, z)) || []).length > 2 && !coast.some(p => Math.abs(p[0] - x) < 130 && Math.abs(p[1] - z) < 130);
function terrainTile(tx, tz) {
  const b = bucket('soil'), n = TILE_M / STEP, i0 = (tx * TILE_M - BX0) / STEP, j0 = (tz * TILE_M - BZ0) / STEP;
  const vert = (i, j) => {
    const x = BX0 + i * STEP, z = BZ0 + j * STEP;
    const nx = gridH(i - 1, j) - gridH(i + 1, j), nz = gridH(i, j - 1) - gridH(i, j + 1), L = Math.hypot(nx, 2 * STEP, nz);
    const c = town(x, z) ? [.74, .76, .56] : [1, 1, 1]; // trodden, partly green ground between buildings, sand outside the town
    return { p: [x, gridH(i, j), z], n: [nx / L, 2 * STEP / L, nz / L], c };
  };
  const push = (...vs) => {
    if (vs.every(v => v.p[1] < 0)) return; // under the sea
    for (const v of vs) { b.pos.push(...v.p); b.nor.push(...v.n); b.uv.push(v.p[0] / 16, v.p[2] / 16); b.col.push(...v.c); }
  };
  for (let i = i0; i < i0 + n; i++) for (let j = j0; j < j0 + n; j++) {
    const a = vert(i, j), c = vert(i + 1, j), d = vert(i + 1, j + 1), e = vert(i, j + 1);
    push(a, d, c); push(a, e, d);
  }
}

/* ---------- spatial hashes ---------- */
const CELL = 40;
const walls = new Map(), roadGrid = new Map();
const key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
function insert(grid, p, q, item, keys) {
  for (let x = Math.floor(Math.min(p[0], q[0]) / CELL); x <= Math.floor(Math.max(p[0], q[0]) / CELL); x++)
    for (let z = Math.floor(Math.min(p[1], q[1]) / CELL); z <= Math.floor(Math.max(p[1], q[1]) / CELL); z++) {
      const k = x + ',' + z;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(item);
      if (keys) keys.push([k, item]);
    }
}

/* ---------- global layers, sorted into tiles once ---------- */
const tileContent = new Map();
const tileKey = (x, z) => Math.floor(x / TILE_M) + '_' + Math.floor(z / TILE_M);
function content(k) {
  if (!tileContent.has(k)) tileContent.set(k, { roads: [], areas: [], bridges: [] });
  return tileContent.get(k);
}
const coast = pairs(M.coast);
/* minimap colour, height above ground, material, metres per texture repeat */
const AREA = {
  industrial: [0xb3a897, .03, 'concrete', 12], plaza: [0xc9c0ae, .05, 'sidewalk', 5], sand: [0xe8d49a, .06, 'sand', 8],
  park: [0x5d9c4a, .08, 'grass', 7], parking: [0x8c8c8c, .10, 'asphalt', 8], pitch: [0x3f8f5f, .11, 'grass', 4],
  water: [0x2b7fb8, .12, 'water', 30], pier: [0x9a9a92, .14, 'concrete', 6]
};
for (const [kind, f, holes] of M.areas) {
  const pts = pairs(f), hs = (holes || []).map(pairs);
  const v = pts.map(p => new THREE.Vector2(p[0], p[1])), hv = hs.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
  const all = v.concat(...hv);
  for (const face of THREE.ShapeUtils.triangulateShape(v, hv)) {
    const t = face.map(i => [all[i].x, all[i].y]);
    const xs = t.map(p => p[0]), zs = t.map(p => p[1]);
    for (let x = Math.floor(Math.min(...xs) / TILE_M); x <= Math.floor(Math.max(...xs) / TILE_M); x++)
      for (let z = Math.floor(Math.min(...zs) / TILE_M); z <= Math.floor(Math.max(...zs) / TILE_M); z++) {
        const x0 = x * TILE_M, z0 = z * TILE_M, x1 = x0 + TILE_M, z1 = z0 + TILE_M;
        let p = clip(t, [x0, z0], [x1, z0]);
        p = clip(p, [x1, z0], [x1, z1]); p = clip(p, [x1, z1], [x0, z1]); p = clip(p, [x0, z1], [x0, z0]);
        if (p.length > 2) content(x + '_' + z).areas.push([kind, p]);
      }
  }
}

/* roads: flags 1 one-way, 2 bridge, 4 tunnel, 8 railway, 16 pier or breakwater */
const driveable = [];
const bridgeParts = [];
for (const [w, name, flags, f] of M.roads) {
  const pts = pairs(f);
  const rail = flags & 8, bridge = flags & 2;
  if (!rail) for (let i = 1; i < pts.length; i++) insert(roadGrid, pts[i - 1], pts[i], { p: pts[i - 1], q: pts[i], name, w });
  if (!rail && !(flags & 16) && w >= 6) driveable.push({ pts, name, w, oneway: !!(flags & 1), flags });
  if (bridge) { bridgeParts.push({ pts: pts.slice(), w, rail }); continue; }
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 100) || 1;
    for (let k = 0; k < n; k++) {
      const a = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], b = [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n];
      content(tileKey((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)).roads.push({ a, b, w, rail, pier: flags & 16, name, oneway: flags & 1, cycle: flags & 64, round: flags & 32 });
    }
  }
}

/* ---------- bridges: join touching pieces, then give each a raised deck ---------- */
const same = (a, b) => Math.abs(a[0] - b[0]) < .2 && Math.abs(a[1] - b[1]) < .2;
for (let joined = true; joined;) {
  joined = false;
  for (let i = 0; i < bridgeParts.length && !joined; i++) for (let j = 0; j < bridgeParts.length; j++) {
    const a = bridgeParts[i], b = bridgeParts[j];
    if (i !== j && a.w === b.w && a.rail === b.rail && same(a.pts[a.pts.length - 1], b.pts[0])) {
      a.pts.push(...b.pts.slice(1)); bridgeParts.splice(j, 1); joined = true; break;
    }
  }
}
const bridges = bridgeParts.map(br => {
  const cum = [0];
  for (let i = 1; i < br.pts.length; i++) cum.push(cum[i - 1] + Math.hypot(br.pts[i][0] - br.pts[i - 1][0], br.pts[i][1] - br.pts[i - 1][1]));
  const len = cum[cum.length - 1], end = br.pts[br.pts.length - 1];
  Object.assign(br, { cum, len, ya: surfaceY(...br.pts[0]), yb: surfaceY(...end), rise: Math.min(5.5, len * .08) });
  const m = br.pts[br.pts.length >> 1];
  content(tileKey(m[0], m[1])).bridges.push(br);
  return br;
});
function deckY(br, s) {
  const t = Math.max(0, Math.min(1, s / br.len));
  const ramp = Math.min(1, t / .3, (1 - t) / .3);
  return br.ya + (br.yb - br.ya) * t + br.rise * ramp * ramp * (3 - 2 * ramp) + .25;
}
function bridgeAt(br, x, z) {
  let best = { d: 1e9, s: 0 };
  for (let i = 1; i < br.pts.length; i++) {
    const p = br.pts[i - 1], q = br.pts[i], dx = q[0] - p[0], dz = q[1] - p[1];
    const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t);
    if (d < best.d) best = { d, s: br.cum[i - 1] + t * (br.cum[i] - br.cum[i - 1]) };
  }
  return best;
}
/* height under a moving object; it stays on a bridge only if it drove on from one of its ends */
function heightFor(o) {
  if (o.deck) {
    const h = bridgeAt(o.deck, o.x, o.z);
    if (h.d < o.deck.w / 2 + 1.5) return deckY(o.deck, h.s);
    o.deck = null;
  }
  for (const br of bridges) {
    if (br.rail) continue;
    for (const e of [br.pts[0], br.pts[br.pts.length - 1]])
      if (Math.abs(o.x - e[0]) < br.w / 2 + 2 && Math.abs(o.z - e[1]) < br.w / 2 + 2) { o.deck = br; return deckY(br, bridgeAt(br, o.x, o.z).s); }
  }
  return Math.max(surfaceY(o.x, o.z) + .12, window.WALK ? WALK(o.x, o.z) + .04 : 0); // the seafront walk is raised, see promenade.js
}
const DARK = lin(0x55585c), STEEL = lin(0x7d848a), BALLAST = lin(0x8a7f70), LEAF = lin(0x3f7a33), BARK = lin(0x6b4a2f);
const RED = lin(0xd02a20), AMBER = lin(0xe8a514), GREEN = lin(0x23a84a), BLUE = lin(0x1f5fbf);
function buildBridge(br) {
  const n = Math.ceil(br.len / 5) || 1;
  const at = s => {
    let i = 1;
    while (i < br.pts.length - 1 && br.cum[i] < s) i++;
    const p = br.pts[i - 1], q = br.pts[i], L = br.cum[i] - br.cum[i - 1] || 1, t = (s - br.cum[i - 1]) / L;
    const nx = -(q[1] - p[1]) / L, nz = (q[0] - p[0]) / L;
    return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, nx, nz, y: deckY(br, s) };
  };
  for (let k = 0; k < n; k++) {
    const a = at(br.len * k / n), b = at(br.len * (k + 1) / n), h = br.w / 2;
    const P = (c, side, dy) => [c.x + c.nx * side, c.y + dy, c.z + c.nz * side];
    if (br.rail) quad3(bucket('white'), P(a, -h, 0), P(b, -h, 0), P(b, h, 0), P(a, h, 0), [0, 1, 0], 6, BALLAST);
    else { const v = [P(a, -h, 0), P(b, -h, 0), P(b, h, 0), P(a, h, 0)], t = v.map(p => [p[0] / 6, p[2] / 6]), k = bucket('asphalt'); tri(k, v[0], v[1], v[2], t[0], t[1], t[2], [0, 1, 0]); tri(k, v[0], v[2], v[3], t[0], t[2], t[3], [0, 1, 0]); }
    quad3(bucket('concrete'), P(a, -h, -.9), P(b, -h, -.9), P(b, h, -.9), P(a, h, -.9), [0, -1, 0], 6);
    for (const side of [-h, h]) {
      const s = Math.sign(side);
      if (!br.rail) { barrier(P, a, b, side, br.len * k / n, br.len * (k + 1) / n); continue; }
      quad3(bucket('concrete'), P(a, side, -.9), P(b, side, -.9), P(b, side, br.rail ? .2 : 1), P(a, side, br.rail ? .2 : 1), [a.nx * s, 0, a.nz * s], 3);
    }
    if (k % 4 === 2 && a.y - surfaceY(a.x, a.z) > 2.5) block(bucket('concrete'), a.x, a.z, a.nz, -a.nx, 1.2, br.w * .7, surfaceY(a.x, a.z) - .5, a.y - .9);
  }
}

/* ---------- one tile ---------- */
const TINTS = [0xffffff, 0xfff6e8, 0xf3e3c8, 0xffffff, 0xf0dccb, 0xe4e8ea, 0xfad9bd, 0xe9dfd0].map(lin);
function hash(n) { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); }

function building([h, f, cat, name, inner], lod, signs, wallKeys) {
  const signedArea = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const pts = pairs(f), holes = (inner || []).map(pairs);
  if (signedArea(pts) > 0) pts.reverse();
  for (const r of holes) if (signedArea(r) < 0) r.reverse();
  let cx = 0, cz = 0, lo = 1e9, hi = -1e9;
  for (const p of pts) { cx += p[0] / pts.length; cz += p[1] / pts.length; const y = surfaceY(p[0], p[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  const area = Math.abs(signedArea(pts)) / 2;
  const n = Math.abs(Math.round(cx * 7 + cz * 13));
  const Q = KIT[cat], styles = FACADES[cat], mat = styles[n % styles.length]; // Q: the look of a quarter, see city.js
  const tint = Q ? Q.tints[(n >> 2) % Q.tints.length] : cat === 3 ? GLASS_TINTS[n % GLASS_TINTS.length] : cat >= 7 ? WHITE : cat === 1 ? HOUSE_TINTS[(n >> 1) % HOUSE_TINTS.length] : TINTS[(n >> 2) % TINTS.length];
  const top = hi + h, base = lo - .4;
  const edges = [];
  for (const r of [pts, ...holes]) r.forEach((p, i) => {
    const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    edges.push({ p, q, L, tx: (q[0] - p[0]) / L, tz: (q[1] - p[1]) / L, nx: -(q[1] - p[1]) / L, nz: (q[0] - p[0]) / L });
  });
  const house = (Q ? !!Q.house && area < 900 : cat === 1 && area < 460) && h < 9 && !holes.length, style = !house ? '' : Q ? quarterRoof(Q, n, h, pts.length, area) : houseStyle(n, h, pts.length);
  const wallTop = style === 'step' || style === 'terrace' ? top - 3 : top;
  let along = (n % 4) / 4;
  const floorShift = house ? 0 : (n >> 2) % 4 / 4;
  for (const e of edges) {
    const { p, q, L } = e, nor = [e.nx, 0, e.nz];
    const b = bucket(mat);
    const bays = Math.max(1, Math.round(L / 3.2)), u0 = along, u1 = along + bays / 4, v1 = (wallTop - base) / TILE_H + floorShift;
    along = u1;
    const a = [p[0], base, p[1]], c = [q[0], base, q[1]], d = [q[0], wallTop, q[1]], g = [p[0], wallTop, p[1]];
    const v0 = floorShift;
    tri(b, a, c, d, [u0, v0], [u1, v0], [u1, v1], nor, tint); tri(b, a, d, g, [u0, v0], [u1, v1], [u0, v1], nor, tint);
    if (!lod) {
      if (!house && L > 2) block(bucket('concrete'), (p[0] + q[0]) / 2 - e.nx * .15, (p[1] + q[1]) / 2 - e.nz * .15, e.tx, e.tz, L, .3, top, top + .9);
      insert(walls, p, q, [p, q], wallKeys);
    }
  }
  if (house && style !== 'hip') houseTop({ style, pts, edges, cx, cz, top, wallTop, area, n, mat, tint, lod });
  else if (house) {
    const over = 1 + Math.min(.06, 1.2 / Math.sqrt(area)), b = bucket('tiles'), peak = [cx, top + Math.min(3, Math.sqrt(area) * .22), cz];
    for (const e of edges) {
      const a = [cx + (e.p[0] - cx) * over, top, cz + (e.p[1] - cz) * over], c = [cx + (e.q[0] - cx) * over, top, cz + (e.q[1] - cz) * over];
      const ux = c[0] - a[0], uz = c[2] - a[2], vx = peak[0] - a[0], vy = peak[1] - top, vz = peak[2] - a[2];
      let N = [-uz * vy, uz * vx - ux * vz, ux * vy];
      const len = Math.hypot(...N) || 1, s = (N[1] < 0 ? -1 : 1) / len;
      N = N.map(v => v * s);
      tri(b, a, c, peak, [0, 0], [e.L / 3, 0], [e.L / 6, Math.hypot(vx, vy, vz) / 3], N, TILE_TINTS[(n >> 1) % TILE_TINTS.length]);
    }
  } else {
    const v = pts.map(p => new THREE.Vector2(p[0], p[1])), hv = holes.map(r => r.map(p => new THREE.Vector2(p[0], p[1])));
    const all = v.concat(...hv), b = bucket('roof');
    for (const face of THREE.ShapeUtils.triangulateShape(v, hv)) {
      const [a, c, d] = face.map(i => [all[i].x, top, all[i].y]);
      tri(b, a, c, d, [a[0] / 6, a[2] / 6], [c[0] / 6, c[2] / 6], [d[0] / 6, d[2] / 6], [0, 1, 0]);
    }
    if (cat === 0 && h > 11 && area > 200 && n % 3 === 0 && !holes.length) shell(pts, cx, cz, .72, top, top + 3, mat, tint, 'roof'); // penthouse floor set back from the edge
    if (!lod && cat !== 4 && cat !== 9 && !(Q && Q.works) && area > 60 && !holes.length) for (let i = 0; i < Math.min(5, area / 90); i++) {
      const e = edges[i % edges.length], k = .25 + hash(n + i) * .5;
      const x = e.p[0] + (cx - e.p[0]) * k, z = e.p[1] + (cz - e.p[1]) * k;
      if (!inPolygon(x, z, pts)) continue;
      block(bucket('solar'), x, z, 1, 0, 1.6, 1.1, top + .35, top + .5);
      block(bucket('white'), x, z - .9, 1, 0, 1.3, .65, top + .5, top + 1.15);
    }
  }
  if (!lod) (Q ? decorateQuarter : decorateBuilding)({ Q, pts, edges, cat, lo, hi, top, h, name, n, cx, cz, area, house, tint });
  if (!lod && name && cat === 0) signs.push({ name, x: cx, z: cz, y: top + 5 });
}

/* mapped street infrastructure */
function nearestIn(roads, x, z) {
  let best = null, bd = 15;
  for (const r of roads) {
    if (r.rail || r.w < 4) continue;
    const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], L = Math.hypot(dx, dz) || 1;
    const t = Math.max(0, Math.min(1, ((x - r.a[0]) * dx + (z - r.a[1]) * dz) / (L * L)));
    const d = Math.hypot(x - r.a[0] - dx * t, z - r.a[1] - dz * t);
    if (d < bd) { bd = d; best = { tx: dx / L, tz: dz / L, w: r.w }; }
  }
  return best;
}
function furniture([kind, x, z], roads) {
  const y = surfaceY(x, z), r = nearestIn(roads, x, z);
  const post = (px, pz, h, c = DARK) => block(bucket('white'), px, pz, 1, 0, .18, .18, surfaceY(px, pz), surfaceY(px, pz) + h, c);
  // things mapped on the road itself are moved to its edge
  const sx = r ? x - r.tz * (r.w / 2 + 1) : x, sz = r ? z + r.tx * (r.w / 2 + 1) : z;
  if (kind === 'crossing' && r) {
    for (let k = -r.w / 2 + .6; k < r.w / 2 - .3; k += 1.1) {
      const cx = x - r.tz * k, cz = z + r.tx * k;
      drape('paint', strip([cx - r.tx * 1.6, cz - r.tz * 1.6], [cx + r.tx * 1.6, cz + r.tz * 1.6], .55, 0), .3 + r.w * .004, 3);
    }
  } else if (kind === 'street_lamp') {
    put('lamp', sx, surfaceY(sx, sz), sz, r ? Math.atan2(r.tx, -r.tz) : 0);
  } else if (kind === 'bus_stop') {
    const g = surfaceY(sx, sz), tx = r ? r.tx : 1, tz = r ? r.tz : 0;
    post(sx + tx * 2.2, sz + tz * 2.2, 2.8);
    block(bucket('white'), sx + tx * 2.2, sz + tz * 2.2, tx, tz, .6, .1, g + 2.2, g + 2.8, BLUE);
    post(sx - tx * 1.4, sz - tz * 1.4, 2.4); post(sx + tx * 1.4, sz + tz * 1.4, 2.4);
    block(bucket('concrete'), sx, sz, tx, tz, 3.4, 1.5, g + 2.4, g + 2.55);
  } else if (kind === 'tree') {
    put('ficus', x, y, z, x, .9);
  }
}

const tileData = {};
window.TILE = (k, d) => { tileData[k] = d; };
const dataKeys = new Set(M.tiles);
function fetchTile(k) {
  tileData[k] = 'loading';
  const s = document.createElement('script');
  s.src = `tiles/t_${k}.js`;
  s.onload = () => s.remove();
  s.onerror = () => { s.remove(); delete tileData[k]; }; // retried on a later frame
  document.body.append(s);
}

const loaded = new Map(); // key -> { lod, group, wallKeys, signs, x, z }
let triangles = 0;
const CASTERS = new Set(['plaster', 'house', 'shop', 'glass', 'metal', 'stone', 'concrete', 'white', 'tiles', 'plasterB', 'brick', 'rail', 'school', 'kinder', 'mall', 'medical', 'barrier', 'towerWhite', 'towerCream', 'mallSand', 'mallSlit', 'officeCream', 'stoneHome']);
function buildTile(k, lod) {
  const [tx, tz] = k.split('_').map(Number), c = tileContent.get(k), d = tileData[k];
  const signs = [], wallKeys = [];
  cur = {}; inst = {}; wallSigns = []; streetSigns = [];
  terrainTile(tx, tz);
  if (c) {
    for (const [kind, poly] of c.areas) {
      const [, off, mat, sc] = AREA[kind];
      drape(mat, poly, off, sc);
    }
    for (const r of c.roads) {
      if (r.rail) {
        drape('white', strip(r.a, r.b, 3.2), .2, 3, BALLAST);
        const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]) || 1, nx = -(r.b[1] - r.a[1]) / L * .72, nz = (r.b[0] - r.a[0]) / L * .72;
        if (!lod) for (const s of [-1, 1]) drape('white', strip([r.a[0] + nx * s, r.a[1] + nz * s], [r.b[0] + nx * s, r.b[1] + nz * s], .12, 0), .34, 3, STEEL);
        continue;
      }
      if (r.pier) { drape('concrete', strip(r.a, r.b, r.w), .2, 4); continue; }
      roadSurface(r, lod);
      continue;
    }
    for (const m of c.medians || []) median(m, lod);
    for (const q of c.rounds || []) roundIsland(q, lod);
    for (const br of c.bridges) buildBridge(br);
  }
  scenery(c, lod);
  if (d) {
    for (const b of d.b) building(b, lod, signs, wallKeys);
    if (!lod) { for (const p of d.p) furniture(p, c ? c.roads : []); townDetails(d); }
  }
  if (!lod && c) for (const [kind, poly] of c.areas) if (kind === 'parking') parkingBays(poly);
  const group = new THREE.Group();
  for (const [name, b] of Object.entries(cur)) {
    if (!b.pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    const m = new THREE.Mesh(g, MAT[name]);
    m.castShadow = !lod && CASTERS.has(name); m.receiveShadow = !lod;
    group.add(m);
  }
  cur = null;
  instances(group, lod);
  for (const s of wallSigns) group.add(wallSign(s));
  if (shopSigns && !lod) group.add(shopSigns);
  shopSigns = null;
  signs.push(...streetSigns);
  unload(k); // the new version replaces the old one in the same frame, so no hole appears
  scene.add(group);
  loaded.set(k, { lod, group, wallKeys, signs, x: (tx + .5) * TILE_M, z: (tz + .5) * TILE_M });
  countTriangles();
}
function parkingBays(poly) {
  const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
  const inPoly = (x, z) => poly.every((a, i) => { const b = poly[(i + 1) % poly.length]; return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; })
    || poly.every((a, i) => { const b = poly[(i + 1) % poly.length]; return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) <= 0; });
  for (let z = Math.ceil(Math.min(...zs) / 11) * 11; z < Math.max(...zs); z += 11)
    for (let x = Math.ceil(Math.min(...xs) / 2.6) * 2.6; x < Math.max(...xs); x += 2.6)
      if (inPoly(x, z - 2.2) && inPoly(x, z + 2.2)) drape('paint', strip([x, z - 2.2], [x, z + 2.2], .12, 0), .13, 3);
}
function unload(k) {
  const t = loaded.get(k);
  if (!t) return;
  scene.remove(t.group);
  for (const m of t.group.children) {
    if (m.isInstancedMesh) { if (m.dispose) m.dispose(); continue; } // prototype geometry is shared
    m.geometry.dispose();
    if (m.material.isMeshBasicMaterial) { m.material.map.dispose(); m.material.dispose(); }
  }
  for (const [cell, item] of t.wallKeys) {
    const list = walls.get(cell), i = list ? list.indexOf(item) : -1;
    if (i >= 0) list.splice(i, 1);
  }
  for (const s of t.signs) if (s.sprite) { dropSign(s.sprite); }
  loaded.delete(k);
}
function countTriangles() {
  triangles = 0;
  for (const t of loaded.values()) for (const m of t.group.children) triangles += m.geometry.attributes.position.count / 3 * (m.isInstancedMesh ? m.count : 1);
}

/* ---------- streaming: decide which tiles exist and at what detail ---------- */
const DETAIL = 450;
function updateStreaming(p, budget = 7) {
  const view = QUALITY[quality].view;
  const want = [];
  const r = Math.ceil((view + TILE_M) / TILE_M), px = Math.floor(p.x / TILE_M), pz = Math.floor(p.z / TILE_M);
  for (let i = px - r; i <= px + r; i++) for (let j = pz - r; j <= pz + r; j++) {
    if (i * TILE_M < BX0 || (i + 1) * TILE_M > BX1 || j * TILE_M < BZ0 || (j + 1) * TILE_M > BZ1) continue;
    const d = Math.hypot((i + .5) * TILE_M - p.x, (j + .5) * TILE_M - p.z);
    if (d > view + TILE_M * .7) continue;
    const k = i + '_' + j, t = loaded.get(k);
    // a little hysteresis, so a tile on the border is not rebuilt over and over
    const lod = d < DETAIL || (t && t.lod === 0 && d < DETAIL + 120) ? 0 : 1;
    if (!t || t.lod !== lod) want.push({ k, lod, d });
  }
  for (const [k, t] of loaded) if (Math.hypot(t.x - p.x, t.z - p.z) > view + TILE_M * 2) unload(k);
  want.sort((a, b) => a.d - b.d);
  const start = performance.now();
  for (const w of want) {
    if (dataKeys.has(w.k)) {
      if (!tileData[w.k]) { fetchTile(w.k); continue; }
      if (tileData[w.k] === 'loading') continue;
    }
    buildTile(w.k, w.lod);
    if (performance.now() - start > budget) break;
  }
  return want.length;
}
/* true when the ground around a point is there, with collision walls */
function worldReady(p) {
  const px = Math.floor(p.x / TILE_M), pz = Math.floor(p.z / TILE_M);
  for (let i = px - 1; i <= px + 1; i++) for (let j = pz - 1; j <= pz + 1; j++) {
    if (i * TILE_M < BX0 || (i + 1) * TILE_M > BX1 || j * TILE_M < BZ0 || (j + 1) * TILE_M > BZ1) continue;
    if (Math.hypot((i + .5) * TILE_M - p.x, (j + .5) * TILE_M - p.z) < DETAIL) {
      const t = loaded.get(i + '_' + j);
      if (!t || t.lod !== 0) return false;
    }
  }
  return true;
}

/* the sea, and a floor far below everything for the horizon */
function flatMesh(geo, mat, y, repeatMetres) {
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv, col = [];
  for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i) / repeatMetres, -p.getZ(i) / repeatMetres); col.push(1, 1, 1); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, mat);
  m.position.y = y; m.receiveShadow = true; scene.add(m);
  return m;
}
flatMesh(new THREE.PlaneGeometry(60000, 60000), MAT.soil, -3, 16);
{
  const sea = coast.concat([[-12000, coast[coast.length - 1][1]], [-12000, coast[0][1]]]);
  flatMesh(new THREE.ShapeGeometry(new THREE.Shape(sea.map(p => new THREE.Vector2(p[0], -p[1])))), MAT.water, 0, 30);
}

/* name signs above named buildings, created only when the player is near */
function makeSign(s) {
  if (s.street) return streetPlate(s);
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

function updateWorld(dt, p, budget) {
  updateLighting(dt, p);
  MAT.water.normalMap.offset.x += dt * .025; MAT.water.normalMap.offset.y += dt * .015;
  updateStreaming(p, budget);
  updateDetails(dt);
  for (const t of loaded.values()) for (const s of t.signs) {
    const near = Math.hypot(s.x - p.x, s.z - p.z) < (s.street ? 90 : 220);
    if (near && !s.sprite) s.sprite = makeSign(s);
    if (s.sprite) s.sprite.visible = near;
  }
}
