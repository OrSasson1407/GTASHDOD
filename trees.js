'use strict';
/* Trees and shrubs of the whole town: grown branches, painted leaf cards and barks, all made in code. Loaded right after streets.js.
   FOREST draws every plant by its distance: the full model close by, a light model further away, two crossed pictures of it beyond that.
   All tiles share the same few instanced meshes. PROTO[type] only names the plant; put() and many() hand such plants to FOREST. */
(() => {
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();
  const V = (x, y, z) => new THREE.Vector3(x, y, z), pic = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const C = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
  let mats = 0;
  /* transparent pixels get the average leaf colour, so that small mipmaps have no dark rim */
  const cutout = (c, k) => filled(k.getImageData(0, 0, c.width, c.height).data, c.width, c.height, true);
  function filled(d, w, h, flip) {
    const s = [0, 0, 0]; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { n++; for (let j = 0; j < 3; j++) s[j] += d[i + j]; }
    const o = new Uint8Array(d.length), r = s[0] / n, g = s[1] / n, b = s[2] / n; for (let y = 0; y < h; y++) { let i = y * w * 4, q = (flip ? h - 1 - y : y) * w * 4; for (let x = 0; x < w; x++, i += 4, q += 4) { const a = d[i + 3]; if (a > 60) { o[q] = d[i]; o[q + 1] = d[i + 1]; o[q + 2] = d[i + 2]; } else { o[q] = r; o[q + 1] = g; o[q + 2] = b; } o[q + 3] = a; } }
    const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  function leafMat(t, cut = .42) {
    const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: cut, side: THREE.DoubleSide, vertexColors: true, roughness: .8, metalness: 0, envMap: ENV.day, envMapIntensity: .75 }); MAT['plant' + (mats++)] = m;
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); }; // both faces take the light of the crown
    return m;
  }
  /* a twig full of leaves */
  function twigs(n, len, wide, tone, extra) {
    const [c, k] = pic(512, 512); k.translate(256, 256);
    const leaf = (x, y, a, l, w, col) => { k.save(); k.translate(x, y); k.rotate(a); const g = k.createLinearGradient(0, -w, 0, w); g.addColorStop(0, C(col[0] * 1.18, col[1] * 1.15, col[2] * 1.1)); g.addColorStop(.5, C(...col)); g.addColorStop(1, C(col[0] * .72, col[1] * .75, col[2] * .72)); k.fillStyle = g; k.beginPath(); k.moveTo(0, 0); k.quadraticCurveTo(l * .45, -w, l, 0); k.quadraticCurveTo(l * .45, w, 0, 0); k.fill(); k.strokeStyle = 'rgba(225,240,170,.35)'; k.lineWidth = 1; k.beginPath(); k.moveTo(0, 0); k.lineTo(l * .92, 0); k.stroke(); k.restore(); };
    for (let t = 0; t < 9; t++) { const a = t * .698 + R(-.2, .2), L = R(130, 215); k.strokeStyle = '#5b4a35'; k.lineWidth = 3; k.beginPath(); k.moveTo(0, 0); k.lineTo(Math.cos(a) * L, Math.sin(a) * L); k.stroke(); }
    for (let i = 0; i < n; i++) { const a = R(0, 6.283), r = 222 * Math.sqrt(i / n) ; const d = 1.12 - .5 * (1 - i / n) - R(0, .22); leaf(Math.cos(a) * r * .82, Math.sin(a) * r * .82, a + R(-1.1, 1.1), R(len * .75, len * 1.2) , wide * R(.8, 1.2), tone(d)); }
    if (extra) extra(k); return cutout(c, k);
  }
  function bark(base, dark, rings) {
    const [c, k] = pic(256, 256); k.fillStyle = base; k.fillRect(0, 0, 256, 256);
    if (rings) for (let y = -1; y < 9; y++) for (let x = -1; x < 6; x++) { const X = x * 51.2 + (y & 1) * 25.6, Y = y * 32, g = k.createLinearGradient(0, Y, 0, Y + 34); g.addColorStop(0, '#a98f6c'); g.addColorStop(.55, '#80684b'); g.addColorStop(1, '#3f3122'); k.fillStyle = g; k.beginPath(); k.moveTo(X, Y + 8); k.lineTo(X + 25, Y - 7); k.lineTo(X + 50, Y + 8); k.lineTo(X + 25, Y + 36); k.fill(); }
    else for (let i = 0; i < 900; i++) { k.strokeStyle = rnd() < .5 ? dark : 'rgba(255,245,225,.16)'; k.lineWidth = R(.6, 2.6); const x = R(0, 256), y = R(0, 256), h = R(8, 42); k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + R(-6, 6), y + h / 2, x + R(-3, 3), y + h); k.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return MAT['plant' + (mats++)] = new THREE.MeshStandardMaterial({ map: t, roughness: .95, metalness: 0, envMap: ENV.day, envMapIntensity: .75 });
  }
  const bag = () => ({ p: [], n: [], u: [], c: [] });
  const geo = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); if (b.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); return g; };
  function tube(b, path, radii, sides) { // a bent, tapering limb
    let v = 0, prev = null, N = V(1, 0, .01);
    path.forEach((p, i) => { const d = (path[i + 1] || p).clone().sub(path[i - 1] || p).normalize(), s = N.clone().addScaledVector(d, -N.dot(d)).normalize(), t = d.clone().cross(s); N = s; if (i) v += p.distanceTo(path[i - 1]);
      const ring = []; for (let k = 0; k <= sides; k++) { const a = k / sides * 6.2832, n = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(t, Math.sin(a)); ring.push([p.clone().addScaledVector(n, radii[i]), n, k / sides, v]); }
      if (prev) for (let k = 0; k < sides; k++) for (const q of [prev[k], prev[k + 1], ring[k + 1], prev[k], ring[k + 1], ring[k]]) { b.p.push(...q[0].toArray()); b.n.push(...q[1].toArray()); b.u.push(q[2] * Math.max(1, Math.round(radii[0] * 6)), q[3] * .7); } prev = ring; });
  }
  const build = (wood, wm, leaf, lm) => ({ parts: [[wood.p.length && geo(wood), wm], [geo(leaf), lm]].filter(q => q[0]) });
  /* trunk that forks into limbs, limbs into branches, leaf cards at the ends; the crown is shaded as one round body */
  function broad(o, q) {   // q: 0 full, 1 light
    seed = o.seed; const w = bag(), f = bag(), ends = [], mid = V(0, o.trunk + o.h * .5, 0);
    const limb = (from, dir, len, r, lvl) => { const pts = [from.clone()], rad = [r], n = lvl ? 3 : 4; let p = from.clone(), d = dir.clone(); for (let i = 1; i <= n; i++) { d.add(V(R(-.22, .22) * (lvl ? 1 : .3), lvl ? .1 : 0, R(-.22, .22) * (lvl ? 1 : .3))).normalize(); p = p.clone().addScaledVector(d, len / n); pts.push(p); rad.push(r * (1 - .42 * i / n)); if (lvl === 2 || (lvl === 1 && i > 1)) ends.push(p.clone()); }
      if (!q || lvl < 2) tube(w, pts, rad, q ? [5, 3][lvl] : [8, 5, 3][lvl]); if (lvl < (q ? 1 : 2)) { const m = lvl ? 3 : o.limbs, a0 = R(0, 6); for (let k = 0; k < m; k++) { const a = a0 + k * 6.283 / m + R(-.3, .3), up = lvl ? R(.15, .7) : R(...o.up); limb(p, V(Math.cos(a), up, Math.sin(a)).normalize(), o.spread * (lvl ? .5 : .62) * R(.85, 1.15), r * .5, lvl + 1); } } };
    const root = [V(0, -.2, 0), V(0, .12, 0), V(0, .5, 0)]; tube(w, root, [o.r * 1.75, o.r * 1.35, o.r], q ? 5 : 8); limb(V(0, .45, 0), V(R(-.05, .05), 1, R(-.05, .05)).normalize(), o.trunk - .45, o.r, 0);
    const card = (p, s) => { const out = p.clone().sub(mid); out.y *= 1.3; const n = out.clone().normalize(), a = V(R(-1, 1), R(-1, 1), R(-1, 1)).add(n).normalize(), x = a.clone().cross(V(0, 1, .01)).normalize(), y = x.clone().cross(a), ang = R(0, 6.28), X = x.clone().multiplyScalar(Math.cos(ang)).addScaledVector(y, Math.sin(ang)).multiplyScalar(s), Y = a.clone().cross(X);
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.clone().addScaledVector(X, i).addScaledVector(Y, j)), tint = R(.86, 1.1); for (const k of [0, 1, 2, 0, 2, 3]) { const v = q[k], e = v.clone().sub(mid), nn = V(e.x / o.spread, e.y / o.h * 1.6, e.z / o.spread), deep = Math.min(1, nn.length()); nn.normalize(); nn.y += .25; nn.normalize(); const c = tint * (.5 + .62 * deep) * (.88 + .2 * nn.y); f.p.push(...v.toArray()); f.n.push(...nn.toArray()); f.u.push([0, 1, 1, 0][k], [0, 0, 1, 1][k]); f.c.push(c, c, c * .95); } };
    if (!q) for (const e of ends) for (let i = 0; i < o.cards; i++) card(e.clone().add(V(R(-.6, .6), R(-.35, .5), R(-.6, .6)).multiplyScalar(o.puff)), o.size * R(.8, 1.2));
    // leaves between the branches: an even, slightly lumpy shell
    const N = q ? Math.round(o.fill * .32) : o.fill, big = q ? 1.65 : 1; for (let i = 0; i < N; i++) { const y = 1 - (o.low || 1.72) * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, k = R(.7, .98) * (1 + .1 * Math.sin(a * 3 + y * 5)); card(V(Math.cos(a) * r * k * o.spread, mid.y + y * k * o.h * .5, Math.sin(a) * r * k * o.spread), o.size * big * R(.9, 1.25)); }
    return build(w, o.bark, f, o.leaf);
  }
  function palm(o, q) {
    seed = o.seed; const w = bag(), f = bag(), H = o.h, path = [], rad = []; const K = q ? 4 : 9; for (let i = 0; i <= K; i++) { const t = i / K; path.push(V(Math.sin(t * 1.5) * o.bend, H * t - .1, 0)); rad.push(i ? .27 - .05 * t + (i === K ? .08 : 0) : .4); } tube(w, path, rad, q ? 5 : 9); const top = path[K].clone();
    const frond = (a, up, L, tone, droop) => { const n = q ? 3 : 5, dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a)); let p = top.clone().addScaledVector(dir, .12), e = up; const row = [];
      for (let i = 0; i <= n; i++) { row.push([p.clone(), e]); e -= droop * (q ? 2 : 1.2) * (.5 + i / n); p = p.clone().addScaledVector(dir, Math.cos(e) * L / n).add(V(0, Math.sin(e) * L / n, 0)); }
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const P = (j, o) => { const [q, an] = row[j], wd = o * (q ? .74 : .62), up_ = V(-dir.x * Math.sin(an), Math.cos(an), -dir.z * Math.sin(an)); return [q.clone().addScaledVector(side, s * wd * .86).addScaledVector(up_, wd * .42), up_.clone().addScaledVector(side, -s * .45).normalize(), j / n, .5 + s * o * .5]; }; const A = P(i, 0), B = P(i + 1, 0), C_ = P(i + 1, 1), D = P(i, 1); for (const q of [A, B, C_, A, C_, D]) { f.p.push(...q[0].toArray()); f.n.push(...q[1].toArray()); f.u.push(q[2], q[3]); f.c.push(...tone.map(v => v * (.62 + .45 * q[2]))); } } };
    const Z = q ? 17 : 36; for (let i = 0; i < Z; i++) { const t = i / (Z - 1), b = R(.88, 1.1); frond(i * 2.39996, 1.35 - 1.55 * t, R(2.8, 3.4), [b, b, b], .13 + .05 * t); }
    if (!q) for (let i = 0; i < 7; i++) frond(i * .7 + R(-.2, .2), -.75, R(1.9, 2.5), [1.5, .98, .6], .17);
    const g = build(w, PALMBARK, f, PALMLEAF), dates = bag(); if (o.dates && !q) for (let i = 0; i < 4; i++) { const a = i * 1.26, x = Math.cos(a), z = Math.sin(a); for (let k = 0; k < 5; k++) tube(dates, [top.clone().add(V(x * .2, .1, z * .2)), top.clone().add(V(x * .75 + R(-.1, .1), -.1, z * .75 + R(-.1, .1))), top.clone().add(V(x * .9 + R(-.2, .2), -R(.8, 1.1), z * .9 + R(-.2, .2)))], [.012, .025, .05], 3); }
    if (dates.p.length) g.parts.push([geo(dates), DATES]); return g;
  }
  function feather() { const [c, k] = pic(512, 256); for (const s of [-1, 1]) for (let i = 0; i < 62; i++) { const x = 14 + i * 7.6, l = 122 * Math.min(1, .35 + i / 12) * (1 - .6 * Math.pow(i / 62, 3)), v = R(.8, 1.15); k.fillStyle = C(96 * v, 128 * v, 72 * v); k.beginPath(); k.moveTo(x - 3.4, 128); k.quadraticCurveTo(x + 14, 128 + s * l * .55, x + 38, 128 + s * l); k.quadraticCurveTo(x + 21, 128 + s * l * .5, x + 3.4, 128); k.fill(); } k.fillStyle = '#a9ac6c'; k.beginPath(); k.moveTo(0, 122); k.lineTo(505, 127); k.lineTo(505, 129); k.lineTo(0, 134); k.fill(); return cutout(c, k); }
  const PALMBARK = bark('#7a6247', '', true), PALMLEAF = leafMat(feather(), .35);
  const DATES = MAT['plant' + (mats++)] = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xc9812e).convertSRGBToLinear(), roughness: .6, envMap: ENV.day });
  const lit = (...c) => d => c.map(v => v * d), mix2 = (p, a, b) => d => (rnd() < p ? a : b).map(v => v * d);
  const GREYBARK = bark('#8f877b', 'rgba(60,50,42,.3)'), BROWNBARK = bark('#7d6b58', 'rgba(45,34,26,.4)'), PALEBARK = bark('#b9ad98', 'rgba(120,96,70,.35)');
  const FLEAF = leafMat(twigs(420, 58, 15, lit(92, 138, 58))), JLEAF = leafMat(twigs(330, 40, 10, mix2(.22, [104, 140, 62], [158, 122, 214]))), PLEAF = leafMat(twigs(360, 34, 10, mix2(.8, [236, 52, 26], [84, 142, 48])));
  const OLEAF = leafMat(twigs(380, 46, 7, mix2(.35, [158, 170, 138], [112, 130, 88]))), SLEAF = leafMat(twigs(300, 74, 30, lit(88, 128, 60))), ELEAF = leafMat(twigs(230, 82, 8, mix2(.3, [150, 160, 112], [104, 132, 84])));
  const NLEAF = leafMat(twigs(900, 58, 2.6, lit(92, 124, 66)), .34), CLEAF = leafMat(twigs(800, 40, 6, lit(62, 92, 54))), BLEAF = leafMat(twigs(420, 40, 13, lit(92, 134, 58))), GLEAF = leafMat(twigs(340, 36, 17, mix2(.7, [208, 44, 134], [92, 134, 60]))), DRY = leafMat(twigs(420, 40, 6, mix2(.4, [164, 152, 102], [118, 128, 82]))), VLEAF = leafMat(twigs(230, 62, 32, mix2(.15, [160, 124, 60], [112, 146, 58])));
  /* leaves placed by a rule (cypress, shrubs, hedges, vines); at(t, a) gives the place and the outward direction */
  function heap(o, q) {
    seed = o.seed; const w = bag(), f = bag(), N = q ? Math.round(o.n * .34) : o.n; if (o.wood) o.wood(w, q);
    for (let i = 0; i < N; i++) { const [p, n] = o.at((i + .5) / N, i * 2.39996); n.normalize(); const a = n.clone().add(V(R(-.7, .7), R(-.5, .7), R(-.7, .7))).normalize(), x = a.clone().cross(V(0, 1, .01)).normalize(), y = x.clone().cross(a), g = o.upright ? R(-.35, .35) : R(0, 6.28), s = o.size * (q ? 1.65 : 1) * R(.8, 1.2), X = x.clone().multiplyScalar(Math.cos(g)).addScaledVector(y, Math.sin(g)).multiplyScalar(s), Y = a.clone().cross(X).multiplyScalar(o.tall || 1), tint = R(.84, 1.1), v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.clone().addScaledVector(X, i).addScaledVector(Y, j));
      for (const k of [0, 1, 2, 0, 2, 3]) { if (v[k].y < .02) v[k].y = .02; const c = tint * Math.min(1.08, .62 + .46 * v[k].y / o.h); f.p.push(...v[k].toArray()); f.n.push(n.x, n.y + .25, n.z); f.u.push([0, 1, 1, 0][k], [0, 0, 1, 1][k]); f.c.push(c, c, c); } }
    return build(w, o.bark || BROWNBARK, f, o.leaf);
  }
  const ball = (rx, h, rz = rx) => (t, a) => { const y = 1 - t * 1.05, r = Math.sqrt(Math.max(0, 1 - y * y)), k = R(.72, .98), n = V(Math.cos(a) * r, y + .15, Math.sin(a) * r); return [V(Math.cos(a) * r * rx * k, .12 + Math.max(0, y) * h * k, Math.sin(a) * r * rz * k), n]; };
  const cone = (h, r0) => (t, a) => { const r = r0 * Math.min(1, t * 7) * Math.pow(1 - t, .62) * R(.75, 1); return [V(Math.cos(a) * r, .45 + t * h, Math.sin(a) * r), V(Math.cos(a), .25, Math.sin(a))]; };
  const box = (t, a) => { const s = Math.floor(a * 7) % 5, x = R(-.95, .95); return s < 2 ? [V(x, R(.12, .85), .26), V(0, .2, 1)] : s < 4 ? [V(x, R(.12, .85), -.26), V(0, .2, -1)] : [V(x, .86, R(-.24, .24)), V(0, 1, 0)]; };
  const stem = (h, r) => (w, q) => tube(w, [V(0, -.1, 0), V(0, h, 0)], [r, r * .7], q ? 4 : 7);

  const RGB = h => [h >> 16, h >> 8 & 255, h & 255];
  function flowerCard(tones = [[224, 54, 112], [246, 198, 36], [250, 248, 240], [150, 84, 206]]) { // a small clump: grass-like leaves with open blossoms on top
    const [c, k] = pic(256, 256); for (let i = 0; i < 70; i++) { const x = R(40, 216), v = R(.7, 1.15); k.strokeStyle = C(84 * v, 132 * v, 54 * v); k.lineWidth = R(3, 7); k.beginPath(); k.moveTo(128 + (x - 128) * .55, 256); k.quadraticCurveTo(x, R(150, 200), x + R(-26, 26), R(90, 190)); k.stroke(); }
    for (let i = 0; i < 34; i++) { const x = R(24, 232), y = R(28, 150), s = R(10, 17), col = tones[i % tones.length]; for (let p = 0; p < 5; p++) { const a = p * 1.2566 + i, v = R(.85, 1.05); k.fillStyle = C(col[0] * v, col[1] * v, col[2] * v); k.beginPath(); k.arc(x + Math.cos(a) * s * .55, y + Math.sin(a) * s * .55, s * .5, 0, 7); k.fill(); } k.fillStyle = '#e9b52c'; k.beginPath(); k.arc(x, y, s * .28, 0, 7); k.fill(); }
    return cutout(c, k);
  }
  const FLOWER = leafMat(flowerCard(), .4);
  const cross = (W, H, mat, n = 2, y0 = 0) => { const b = bag(); for (let i = 0; i < n; i++) { const a = i * Math.PI / n, x = Math.cos(a) * W, z = Math.sin(a) * W; for (const k of [0, 1, 2, 0, 2, 3]) { const s = [-1, 1, 1, -1][k], t = [0, 0, 1, 1][k]; b.p.push(x * s, y0 + t * H, z * s); b.n.push(x / W * s * .6, .55 + .35 * t, z / W * s * .6); b.u.push((s + 1) / 2, t); b.c.push(1, 1, 1); } } return { parts: [[geo(b), mat]] }; };

  /* every kind: how it is made, its shapes, and how far the full / light model reaches (metres); small plants go straight to pictures and end */
  const tree = (o, seeds) => ({ make: (i, q) => broad(Object.assign({}, o, { seed: seeds[i] }), q), n: seeds.length, near: 36, mid: 120 }), low = (o, seeds, end = 170) => ({ make: i => heap(Object.assign({}, o, { seed: seeds[i] }), 0), n: seeds.length, near: 26, mid: 26, end });
  const KIND = {
    ficus: tree({ trunk: 2.2, r: .22, h: 3.9, spread: 2.5, limbs: 5, up: [.55, 1.3], cards: 1, fill: 140, size: .74, puff: .8, bark: GREYBARK, leaf: FLEAF }, [5, 71, 913]),
    jacaranda: tree({ trunk: 2.5, r: .17, h: 3.2, spread: 2.9, limbs: 4, up: [.45, 1], cards: 1, fill: 105, size: .68, puff: .8, bark: BROWNBARK, leaf: JLEAF }, [23, 402]),
    poinciana: tree({ trunk: 2.3, r: .22, h: 2.2, spread: 3.3, limbs: 5, up: [.3, .7], cards: 1, fill: 125, size: .72, puff: .8, bark: GREYBARK, leaf: PLEAF }, [31, 640]),
    olive: tree({ trunk: 1.1, r: .24, h: 2.3, spread: 1.6, limbs: 4, up: [.6, 1.3], cards: 1, fill: 85, size: .52, puff: .5, bark: GREYBARK, leaf: OLEAF }, [17, 256]),
    sycamore: tree({ trunk: 2.1, r: .5, h: 4.4, spread: 4, limbs: 6, up: [.3, .9], cards: 1, fill: 190, size: 1, puff: 1, bark: PALEBARK, leaf: SLEAF }, [44, 811]),
    pine: tree({ trunk: 3, r: .2, h: 2.6, spread: 2.4, limbs: 5, up: [.35, .9], cards: 2, fill: 90, size: .62, puff: .7, bark: BROWNBARK, leaf: NLEAF }, [9, 333]),
    eucalypt: tree({ trunk: 4.4, r: .28, h: 5, spread: 2.3, limbs: 5, up: [.9, 1.9], cards: 3, fill: 60, size: .8, puff: 1, bark: PALEBARK, leaf: ELEAF }, [12, 505]),
    palm: { make: (i, q) => palm([{ seed: 11, h: 6.4, bend: .3, dates: 1 }, { seed: 57, h: 7, bend: -.12 }, { seed: 204, h: 5.8, bend: .18, dates: 1 }][i], q), n: 3, near: 36, mid: 120 },
    cypress: { make: (i, q) => heap({ seed: [3, 88][i], n: 130, size: .42, tall: 1.5, upright: 1, h: 5.4, at: cone([5.6, 6.2][i], [.95, .8][i]), wood: stem(5, .13), leaf: CLEAF }, q), n: 2, near: 36, mid: 120 },
    bush: low({ n: 30, size: .36, h: .8, at: ball(.72, .7), leaf: BLEAF }, [2, 45]), bougain: low({ n: 38, size: .38, h: 1.2, at: ball(.85, 1.1), leaf: GLEAF }, [6, 77]), scrub: low({ n: 28, size: .4, h: .7, at: ball(.95, .6), leaf: DRY }, [8, 91]),
    hedge: low({ n: 56, size: .27, h: .95, at: box, wood: w => tube(w, [V(-.98, .42, 0), V(.98, .42, 0)], [.34, .34], 6), bark: MAT['plant' + (mats++)] = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x35502a).convertSRGBToLinear(), roughness: 1, envMap: ENV.day }), leaf: BLEAF }, [14]),
    vine: low({ n: 34, size: .36, h: 1.6, at: (t, a) => { const [p, n] = ball(.55, .8, 1.5)(t, a); p.y += .7; return [p, n]; }, wood: stem(1.1, .06), leaf: VLEAF }, [21]),
    flowers: { make: () => cross(.42, .55, FLOWER, 3), n: 1, near: 95, mid: 95, end: 95, flat: 1 }
  };

  /* pictures of the finished plants for the distance */
  function photograph(model, px) {
    const box3 = new THREE.Box3(), sc = new THREE.Scene(), old = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()).clone(), ca = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled;
    for (const [g, m] of model.parts) { g.computeBoundingBox(); box3.union(g.boundingBox); const b = new THREE.MeshBasicMaterial({ map: m.map, color: m.color, vertexColors: m.vertexColors, alphaTest: m.alphaTest, side: THREE.DoubleSide, toneMapped: false, fog: false }); sc.add(new THREE.Mesh(g, b)); }
    const W = Math.max(-box3.min.x, box3.max.x, .1), y0 = Math.max(0, box3.min.y), H = box3.max.y - y0, cam = new THREE.OrthographicCamera(-W, W, y0 + H, y0, -20, 40), rt = new THREE.WebGLRenderTarget(px, px); rt.texture.encoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sc, cam); const d = new Uint8Array(px * px * 4); renderer.readRenderTargetPixels(rt, 0, 0, px, px, d); renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); renderer.shadowMap.enabled = sh;
    rt.dispose(); sc.children.forEach(m => m.material.dispose()); return cross(W, H, leafMat(filled(d, px, px, false), .3), 2, y0);
  }

  /* ---------- the forest: all plants of the town in a few shared meshes ---------- */
  const sets = new Map(), chunks = new Set();
  const layer = (model, shadow) => ({ n: 0, cap: 0, buf: null, meshes: model.parts.map(([g, m]) => ({ g, m, shadow, mesh: null })) });
  function register(type, k) {
    const v = []; for (let i = 0; i < k.n; i++) { const full = k.make(i, 0), l = [layer(full, !k.flat)]; if (k.mid > k.near) l.push(layer(k.make(i, 1), true)); else l.push(null); l.push(k.flat ? null : layer(photograph(full, k.end ? 128 : 256), false)); v.push(l); }
    sets.set(type, { k, v }); const stub = new THREE.PlaneGeometry(.01, .01); stub.userData.tree = type; return PROTO[type] = stub;
  }
  for (const [type, k] of Object.entries(KIND)) register(type, k);
  function grow(l, need) {
    l.cap = Math.max(32, Math.ceil(need * 1.5)); l.buf = new Float32Array(l.cap * 16);
    for (const q of l.meshes) { if (q.mesh) { scene.remove(q.mesh); q.mesh.dispose(); } const m = q.mesh = new THREE.InstancedMesh(q.g, q.m, l.cap); m.instanceMatrix = new THREE.InstancedBufferAttribute(l.buf, 16); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = q.shadow; m.receiveShadow = q.shadow; m.userData.plant = true;
      if (q.m.alphaTest) m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: q.m.map, alphaTest: q.m.alphaTest, side: THREE.DoubleSide }); scene.add(m); }
  }
  let last = [1e9, 0, 0], sign_ = '', dirty = true;
  window.FOREST = {
    chunks, has: t => sets.has(t),
    bed(hex) { const t = 'bed' + hex.join(); if (sets.has(t)) return PROTO[t]; const m = leafMat(flowerCard(hex.map(RGB)), .4); m.envMap = activeEnv; return register(t, { make: () => cross(.62, .72, m, 3), n: 1, near: 130, mid: 130, end: 130, flat: 1 }); },
    add(root, type, mats_, end) { // root: the tile or group the plants belong to; they show and go with it
      const n = mats_.length, a = new Float32Array(n * 16), v = new Uint8Array(n), s = sets.get(type); let x = 0, z = 0; mats_.forEach((m, i) => { a.set(m.elements, i * 16); x += m.elements[12] / n; z += m.elements[14] / n; v[i] = Math.floor(rnd2(m.elements[12], m.elements[14]) * s.k.n); });
      let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(a[i * 16 + 12] - x, a[i * 16 + 14] - z)); chunks.add({ root, type, s, a, v, n, x, z, r }); dirty = true;
    },
    stats: () => { const o = {}; for (const [t, s] of sets) { const c = [0, 0, 0]; for (const v of s.v) v.forEach((l, i) => { if (l) c[i] += l.n; }); if (c.some(Boolean)) o[t] = c; } return o; },
    update() {
      const c = camera.position; const sg = quality; for (const k of chunks) { if (!k.root.parent) { chunks.delete(k); dirty = true; } else if (k.root.visible !== k.seen) { k.seen = k.root.visible; dirty = true; } }
      if (!dirty && sg === sign_ && Math.hypot(c.x - last[0], c.y - last[1], c.z - last[2]) < 3) return;
      dirty = false; sign_ = sg; last = [c.x, c.y, c.z]; const Q = [.55, 1, 1.35][quality];
      const plan = []; for (const s of sets.values()) for (const v of s.v) for (const l of v) if (l) l.n = 0;
      for (const k of chunks) { if (!k.seen) continue; const kd = k.s.k, end = (kd.end || 1e9) * Q, d0 = Math.hypot(k.x - c.x, k.z - c.z); if (d0 - k.r > end) continue; const lod = k.lod || (k.lod = new Uint8Array(k.n));
        for (let i = 0; i < k.n; i++) { const o = i * 16, d = Math.hypot(k.a[o + 12] - c.x, k.a[o + 13] - c.y, k.a[o + 14] - c.z); let l = d < kd.near * Q ? 0 : d < kd.mid * Q ? 1 : 2; if (d > end || !k.s.v[0][l]) l = 9; lod[i] = l; if (l < 9) k.s.v[k.v[i]][l].n++; } plan.push(k); }
      for (const s of sets.values()) for (const v of s.v) for (const l of v) if (l) { if (l.n > l.cap) grow(l, l.n); l.i = 0; }
      for (const k of plan) for (let i = 0; i < k.n; i++) { if (k.lod[i] > 2) continue; const l = k.s.v[k.v[i]][k.lod[i]], o = i * 16, q = l.i++ * 16; for (let j = 0; j < 16; j++) l.buf[q + j] = k.a[o + j]; }
      for (const s of sets.values()) for (const v of s.v) for (const l of v) if (l) for (const q of l.meshes) if (q.mesh) { q.mesh.count = l.n; q.mesh.visible = l.n > 0; q.mesh.instanceMatrix.updateRange.count = l.n * 16; q.mesh.instanceMatrix.needsUpdate = true; }
    }
  };
  function rnd2(a, b) { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }
})();
