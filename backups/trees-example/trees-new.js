'use strict';
/* Sample of better trees: grown branches, painted leaf cards and barks. Everything is made in code; no downloads. */
(() => {
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();
  const V = (x, y, z) => new THREE.Vector3(x, y, z), pic = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const C = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
  /* transparent pixels get the average leaf colour, so that small mipmaps have no dark rim */
  function cutout(c, k) {
    const w = c.width, h = c.height, d = k.getImageData(0, 0, w, h).data, s = [0, 0, 0]; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { n++; for (let j = 0; j < 3; j++) s[j] += d[i + j]; }
    const o = new Uint8Array(d.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, q = ((h - 1 - y) * w + x) * 4, a = d[i + 3]; for (let j = 0; j < 3; j++) o[q + j] = a > 60 ? d[i + j] : s[j] / n; o[q + 3] = a; }
    const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  function leafMat(t, cut = .42) {
    const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: cut, side: THREE.DoubleSide, vertexColors: true, roughness: .72, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .07 });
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
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .04, roughness: .95 });
  }
  const bag = () => ({ p: [], n: [], u: [], c: [] });
  const geo = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); if (b.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); return g; };
  function tube(b, path, radii, sides) { // a bent, tapering limb
    let v = 0, prev = null, N = V(1, 0, .01);
    path.forEach((p, i) => { const d = (path[i + 1] || p).clone().sub(path[i - 1] || p).normalize(), s = N.clone().addScaledVector(d, -N.dot(d)).normalize(), t = d.clone().cross(s); N = s; if (i) v += p.distanceTo(path[i - 1]);
      const ring = []; for (let k = 0; k <= sides; k++) { const a = k / sides * 6.2832, n = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(t, Math.sin(a)); ring.push([p.clone().addScaledVector(n, radii[i]), n, k / sides, v]); }
      if (prev) for (let k = 0; k < sides; k++) for (const q of [prev[k], prev[k + 1], ring[k + 1], prev[k], ring[k + 1], ring[k]]) { b.p.push(...q[0].toArray()); b.n.push(...q[1].toArray()); b.u.push(q[2] * Math.max(1, Math.round(radii[0] * 6)), q[3] * .7); } prev = ring; });
  }
  function build(wood, wm, leaf, lm) { const g = new THREE.Group(), a = new THREE.Mesh(geo(wood), wm), l = new THREE.Mesh(geo(leaf), lm); for (const m of [a, l]) { m.castShadow = m.receiveShadow = true; g.add(m); } l.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: lm.map, alphaTest: lm.alphaTest }); return g; }
  /* trunk that forks into limbs, limbs into branches, leaf cards at the ends; the crown is shaded as one round body */
  function broad(o) {
    seed = o.seed; const w = bag(), f = bag(), ends = [], mid = V(0, o.trunk + o.h * .5, 0);
    const limb = (from, dir, len, r, lvl) => { const pts = [from.clone()], rad = [r], n = lvl ? 3 : 4; let p = from.clone(), d = dir.clone(); for (let i = 1; i <= n; i++) { d.add(V(R(-.22, .22) * (lvl ? 1 : .3), lvl ? .1 : 0, R(-.22, .22) * (lvl ? 1 : .3))).normalize(); p = p.clone().addScaledVector(d, len / n); pts.push(p); rad.push(r * (1 - .42 * i / n)); if (lvl === 2 || (lvl === 1 && i > 1)) ends.push(p.clone()); }
      tube(w, pts, rad, [9, 6, 4][lvl]); if (lvl < 2) { const m = lvl ? 3 : o.limbs, a0 = R(0, 6); for (let k = 0; k < m; k++) { const a = a0 + k * 6.283 / m + R(-.3, .3), up = lvl ? R(.15, .7) : R(...o.up); limb(p, V(Math.cos(a), up, Math.sin(a)).normalize(), o.spread * (lvl ? .5 : .62) * R(.85, 1.15), r * .5, lvl + 1); } } };
    const root = [V(0, -.2, 0), V(0, .12, 0), V(0, .5, 0)]; tube(w, root, [o.r * 1.75, o.r * 1.35, o.r], 9); limb(V(0, .45, 0), V(R(-.05, .05), 1, R(-.05, .05)).normalize(), o.trunk - .45, o.r, 0);
    const card = (p, s) => { const out = p.clone().sub(mid); out.y *= 1.3; const n = out.clone().normalize(), a = V(R(-1, 1), R(-1, 1), R(-1, 1)).add(n).normalize(), x = a.clone().cross(V(0, 1, .01)).normalize(), y = x.clone().cross(a), ang = R(0, 6.28), X = x.clone().multiplyScalar(Math.cos(ang)).addScaledVector(y, Math.sin(ang)).multiplyScalar(s), Y = a.clone().cross(X);
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.clone().addScaledVector(X, i).addScaledVector(Y, j)), tint = R(.86, 1.1); for (const k of [0, 1, 2, 0, 2, 3]) { const v = q[k], e = v.clone().sub(mid), nn = V(e.x / o.spread, e.y / o.h * 1.6, e.z / o.spread), deep = Math.min(1, nn.length()); nn.normalize(); nn.y += .25; nn.normalize(); const c = tint * (.5 + .62 * deep) * (.88 + .2 * nn.y); f.p.push(...v.toArray()); f.n.push(...nn.toArray()); f.u.push([0, 1, 1, 0][k], [0, 0, 1, 1][k]); f.c.push(c, c, c * .95); } };
    for (const e of ends) for (let i = 0; i < o.cards; i++) card(e.clone().add(V(R(-.6, .6), R(-.35, .5), R(-.6, .6)).multiplyScalar(o.puff)), o.size * R(.8, 1.2));
    // leaves between the branches: an even, slightly lumpy shell
    for (let i = 0; i < o.fill; i++) { const y = 1 - 1.72 * (i + .5) / o.fill, r = Math.sqrt(1 - y * y), a = i * 2.39996, k = R(.7, .98) * (1 + .1 * Math.sin(a * 3 + y * 5)); card(V(Math.cos(a) * r * k * o.spread, mid.y + y * k * o.h * .5, Math.sin(a) * r * k * o.spread), o.size * R(.9, 1.25)); }
    return build(w, o.bark, f, o.leaf);
  }
  function palm() {
    seed = 11; const w = bag(), f = bag(), H = 7.2, path = [], rad = []; for (let i = 0; i <= 9; i++) { const t = i / 9; path.push(V(Math.sin(t * 1.5) * .35, H * t - .1, 0)); rad.push(i ? .27 - .05 * t + (i === 9 ? .08 : 0) : .4); } tube(w, path, rad, 10); const top = path[9].clone();
    const frond = (a, up, L, tone, droop) => { const n = 6, dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a)); let p = top.clone().addScaledVector(dir, .12), e = up; const row = [];
      for (let i = 0; i <= n; i++) { row.push([p.clone(), e]); e -= droop * (.5 + i / n); p = p.clone().addScaledVector(dir, Math.cos(e) * L / n).add(V(0, Math.sin(e) * L / n, 0)); }
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const P = (j, o) => { const [q, an] = row[j], wd = o * .62, up_ = V(-dir.x * Math.sin(an), Math.cos(an), -dir.z * Math.sin(an)); return [q.clone().addScaledVector(side, s * wd * .86).addScaledVector(up_, wd * .42), up_.clone().addScaledVector(side, -s * .45).normalize(), j / n, .5 + s * o * .5]; }; const A = P(i, 0), B = P(i + 1, 0), C_ = P(i + 1, 1), D = P(i, 1); for (const q of [A, B, C_, A, C_, D]) { f.p.push(...q[0].toArray()); f.n.push(...q[1].toArray()); f.u.push(q[2], q[3]); f.c.push(...tone.map(v => v * (.62 + .45 * q[2]))); } } };
    for (let i = 0; i < 38; i++) { const t = i / 37, b = R(.88, 1.1); frond(i * 2.39996, 1.35 - 1.55 * t, R(3, 3.6), [b, b, b], .13 + .05 * t); }
    for (let i = 0; i < 9; i++) frond(i * .7 + R(-.2, .2), -.75, R(1.9, 2.5), [1.5, .98, .6], .17);
    const g = build(w, PALMBARK, f, PALMLEAF), dates = bag(); for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.cos(a), z = Math.sin(a); for (let k = 0; k < 7; k++) tube(dates, [top.clone().add(V(x * .2, .1, z * .2)), top.clone().add(V(x * .75 + R(-.1, .1), -.1, z * .75 + R(-.1, .1))), top.clone().add(V(x * .9 + R(-.2, .2), -R(.8, 1.1), z * .9 + R(-.2, .2)))], [.012, .025, .05], 3); }
    const d = new THREE.Mesh(geo(dates), new THREE.MeshStandardMaterial({ color: new THREE.Color(0xc9812e).convertSRGBToLinear(), roughness: .6 })); d.castShadow = true; g.add(d); return g;
  }
  function feather() { const [c, k] = pic(512, 256); for (const s of [-1, 1]) for (let i = 0; i < 62; i++) { const x = 14 + i * 7.6, l = 122 * Math.min(1, .35 + i / 12) * (1 - .6 * Math.pow(i / 62, 3)), v = R(.8, 1.15); k.fillStyle = C(96 * v, 128 * v, 72 * v); k.beginPath(); k.moveTo(x - 3.4, 128); k.quadraticCurveTo(x + 14, 128 + s * l * .55, x + 38, 128 + s * l); k.quadraticCurveTo(x + 21, 128 + s * l * .5, x + 3.4, 128); k.fill(); } k.fillStyle = '#a9ac6c'; k.beginPath(); k.moveTo(0, 122); k.lineTo(505, 127); k.lineTo(505, 129); k.lineTo(0, 134); k.fill(); return cutout(c, k); }
  const PALMBARK = bark('#7a6247', '', true), PALMLEAF = leafMat(feather(), .35);
  const FBARK = bark('#8f877b', 'rgba(60,50,42,.3)'), FLEAF = leafMat(twigs(420, 58, 15, d => [92 * d, 138 * d, 58 * d]));
  const JBARK = bark('#7d6b58', 'rgba(45,34,26,.4)'), JLEAF = leafMat(twigs(330, 40, 10, d => rnd() < .22 ? [104 * d, 140 * d, 62 * d] : [158 * d, 122 * d, 214 * d]));
  window.TREES = {
    ficus: () => broad({ seed: 5, trunk: 2.3, r: .24, h: 4.2, spread: 2.9, limbs: 5, up: [.55, 1.3], cards: 1, fill: 150, size: .8, puff: .8, bark: FBARK, leaf: FLEAF }), palm,
    jacaranda: () => broad({ seed: 23, trunk: 2.7, r: .19, h: 3.6, spread: 3.4, limbs: 4, up: [.45, 1], cards: 1, fill: 105, size: .74, puff: .8, bark: JBARK, leaf: JLEAF })
  };
})();
