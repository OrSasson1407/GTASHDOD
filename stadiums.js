'use strict';
/* Kirya arena + Makif 7, Yud-Alef stadium and the new Ashdod stadium. Outlines: OpenStreetMap.
   Look and proportions: modelled by hand after photos (looked at, nothing copied); heights are estimates from those photos. */
(() => {
  const { S, pts, y0, group, solid, many, label, strut, outline } = window.PLACE_KIT;
  const LINE = 0xf2f4ee;
  const middle = l => l.reduce((s, p) => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0]);
  const block2 = (p, q) => insert(walls, p, q, [p, q], []);
  /* collects coloured quads into one mesh */
  function painter() {
    const pos = [], col = [], cache = {};
    const quad = (a, b, c, d, hex) => {
      const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2], uy = b[1] - a[1], vy = c[1] - a[1];
      const ny = uz * vx - ux * vz, nx = uy * vz - uz * vy, nz = ux * vy - uy * vx;
      if (ny < 0 && -ny > .5 * Math.hypot(nx, ny, nz)) [b, d] = [d, b]; // decks and roofs face the sky
      const k = cache[hex] || (cache[hex] = lin(hex));
      pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) col.push(k.r, k.g, k.b);
    };
    const mesh = g => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals(); return solid(g, geo);
    };
    return { quad, mesh };
  }
  /* a frame on the ground: F(a, b, y) = origin + u*a + v*b */
  const frame = (o, u, v, base) => (a, b, y = 0) => [o[0] + u[0] * a + v[0] * b, base + y, o[1] + u[1] * a + v[1] * b];

  /* striped football pitch with real markings; half-sizes of the grass, then of the playing field */
  function pitch(g, o, u, v, base, ga, gb, a, b) {
    const F = frame(o, u, v, base), m = painter(), n = 16;
    for (let i = 0; i < n; i++) { const p = -gb + 2 * gb * i / n, q = -gb + 2 * gb * (i + 1) / n; m.quad(F(-ga, p, .3), F(ga, p, .3), F(ga, q, .3), F(-ga, q, .3), i % 2 ? 0x3f8a34 : 0x4c9a3e); }
    const line = (a0, b0, a1, b1) => {
      const L = Math.hypot(a1 - a0, b1 - b0) || 1, w = .09, na = -(b1 - b0) / L * w, nb = (a1 - a0) / L * w;
      m.quad(F(a0 + na, b0 + nb, .34), F(a1 + na, b1 + nb, .34), F(a1 - na, b1 - nb, .34), F(a0 - na, b0 - nb, .34), LINE);
    };
    const box = (w, d, s) => { line(-w, s * b, -w, s * (b - d)); line(w, s * b, w, s * (b - d)); line(-w, s * (b - d), w, s * (b - d)); };
    line(-a, -b, a, -b); line(-a, b, a, b); line(-a, -b, -a, b); line(a, -b, a, b); line(-a, 0, a, 0);
    for (const s of [-1, 1]) { box(20.15, 16.5, s); box(9.15, 5.5, s); }
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2, k = (i + 1) / 40 * Math.PI * 2; line(Math.cos(t) * 9.15, Math.sin(t) * 9.15, Math.cos(k) * 9.15, Math.sin(k) * 9.15); }
    m.mesh(g).castShadow = false;
    const posts = [];
    for (const s of [-1, 1]) {
      posts.push(strut(F(-3.66, s * b, .3), F(-3.66, s * b, 2.74), .06, 0xffffff), strut(F(3.66, s * b, .3), F(3.66, s * b, 2.74), .06, 0xffffff), strut(F(-3.66, s * b, 2.74), F(3.66, s * b, 2.74), .06, 0xffffff));
      for (const k of [-3.66, 3.66]) posts.push(strut(F(k, s * b, 2.74), F(k, s * (b + 2), .3), .035, 0xd8dadc));
      for (let i = -3; i <= 3; i++) posts.push(strut(F(i, s * b, 2.74), F(i, s * (b + 2), .3), .015, 0xe8e8e8));
    }
    solid(g, merge(posts));
  }
  /* rows of seats rising from the front line p-q outwards along (nx, nz) */
  function stand(m, p, q, out, base, rows, depth, y, rise, colour, depthEnd = depth) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 2)), at = (s, d, h) => {
      const k = d / rows * (depth + (depthEnd - depth) * s); return [p[0] + (q[0] - p[0]) * s + out[0] * k, base + h, p[1] + (q[1] - p[1]) * s + out[1] * k];
    };
    for (let i = 0; i < n; i++) {
      const s0 = i / n, s1 = (i + 1) / n, aisle = i % 9 === 4;
      m.quad(at(s0, 0, 0), at(s1, 0, 0), at(s1, 0, y), at(s0, 0, y), 0xb9b4aa);
      for (let r = 0; r < rows; r++) {
        const h = y + r * rise, c = aisle ? 0xbdb8ac : colour(i, r);
        m.quad(at(s0, r, h), at(s1, r, h), at(s1, r + 1, h), at(s0, r + 1, h), aisle ? 0xaaa599 : c);
        m.quad(at(s0, r + 1, h), at(s1, r + 1, h), at(s1, r + 1, h + rise), at(s0, r + 1, h + rise), aisle ? 0xaaa599 : c);
      }
      m.quad(at(s0, rows, 0), at(s1, rows, 0), at(s1, rows, y + rows * rise), at(s0, rows, y + rows * rise), 0xc7c1b4);
    }
    for (const s of [0, 1]) for (let r = 0; r < rows; r++) m.quad(at(s, r, 0), at(s, r + 1, 0), at(s, r + 1, y + r * rise), at(s, r, y + r * rise), 0xc7c1b4);
    return y + rows * rise;
  }
  const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, L]; };
  const signBoard = (g, text, sub, w, h, p, n, bg, fg) => label(g, text, sub, w, h, p[0], p[1], p[2], Math.atan2(n[0], n[1]), bg, fg);

  Object.assign(window.PLACE_KIT, { painter, frame, middle, unit, block2, signBoard });

  /* ============ Kirya arena: cream block walls, concrete pilasters, grey metal barrel roof ============ */
  if (S.arena) {
    const l = pts(S.arena), c = middle(l), g = group(c[0], c[1], 1800);
    // the long sides carry the straight eaves, the entrance is on the southern one
    let k = l.map((p, i) => i).sort((i, j) => Math.hypot(l[(j + 1) % 4][0] - l[j][0], l[(j + 1) % 4][1] - l[j][1]) - Math.hypot(l[(i + 1) % 4][0] - l[i][0], l[(i + 1) % 4][1] - l[i][1])).slice(0, 2)
      .sort((i, j) => (l[j][1] + l[(j + 1) % 4][1]) - (l[i][1] + l[(i + 1) % 4][1]))[0];
    const A = l[k], D = l[(k + 1) % 4], [ux, uz, L] = unit(A, D);
    let v = [-uz, ux]; const side = l[(k + 2) % 4]; if ((side[0] - D[0]) * v[0] + (side[1] - D[1]) * v[1] > 0) v = [-v[0], -v[1]]; // v points out of the entrance
    const W = Math.abs((side[0] - D[0]) * v[0] + (side[1] - D[1]) * v[1]);
    outline(l);
    const base = Math.max(...l.map(p => y0(...p))), F = frame(A, [ux, uz], v, base), ry = -Math.atan2(uz, ux), EAVE = 8.4, CROWN = 12.6, parts = [], roof = painter();
    const wall = (a0, b0, a1, b1, h, hex, y = -1.5) => { const p = F(a0, b0), q = F(a1, b1), [tx, tz, len] = unit([p[0], p[2]], [q[0], q[2]]); parts.push([B(len, h - y, .5), hex, (p[0] + q[0]) / 2, base + (h + y) / 2, (p[2] + q[2]) / 2, -Math.atan2(tz, tx)]); };
    wall(0, 0, L, 0, EAVE, 0xe6dfcf); wall(0, -W, L, -W, EAVE, 0xe6dfcf); wall(0, 0, 0, -W, EAVE, 0xe6dfcf); wall(L, 0, L, -W, EAVE, 0xe6dfcf);
    // joints of the block courses, pilasters and the clerestory window band
    for (const [b, s] of [[0, 1], [-W, -1]]) {
      for (let y = .9; y < 6; y += .9) parts.push([B(L, .05, .03), 0xc4bcaa, ...F(L / 2, b + s * .27, y), ry]);
      parts.push([B(L - .6, 1.1, .1), 0x3b444a, ...F(L / 2, b + s * .27, 7), ry]);
      for (let a = 0; a <= L + .1; a += L / 8) { const low = !b && Math.abs(a - L / 2) < 8.5 ? 4.8 : -1.4; parts.push([B(.8, EAVE - low, .8), 0xaeb0a2, ...F(a, b + s * .3, (EAVE + low) / 2), ry]); } // none in front of the doors
      parts.push([B(L + 1.6, 2, .5), 0x7e8285, ...F(L / 2, b + s * .8, EAVE + .4), ry]);
      for (let a = 0; a <= L + .4; a += .8) parts.push([B(.1, 2, .1), 0x5f6366, ...F(a, b + s * 1.08, EAVE + .4), ry]);
    }
    for (const a of [0, L]) {
      const s = a ? 1 : -1;
      for (let y = .9; y < EAVE; y += .9) parts.push([B(W, .05, .03), 0xc4bcaa, ...F(a + s * .27, -W / 2, y), ry + Math.PI / 2]);
      for (let b = 0; b <= W + .1; b += W / 6) parts.push([B(.8, EAVE + 1, .8), 0xaeb0a2, ...F(a + s * .3, -b, EAVE / 2 - .5), ry]);
    }
    const arch = t => EAVE + 1.4 + (CROWN - EAVE - 1.4) * (1 - (2 * t - 1) ** 2), n = 28;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, b0 = 1 - t0 * (W + 2), b1 = 1 - t1 * (W + 2);
      for (let j = 0; j < 12; j++) { const a0 = -.8 + (L + 1.6) * j / 12, a1 = -.8 + (L + 1.6) * (j + 1) / 12; roof.quad(F(a0, b0, arch(t0)), F(a1, b0, arch(t0)), F(a1, b1, arch(t1)), F(a0, b1, arch(t1)), j % 3 === 1 ? 0xc3cdd2 : i % 2 ? 0xe4e6e6 : 0xdadddd); }
      for (const a of [-.8, L + .8]) roof.quad(F(a, b0, EAVE - .6), F(a, b1, EAVE - .6), F(a, b1, arch(t1)), F(a, b0, arch(t0)), i % 2 ? 0x777b7e : 0x6c7073); // ribbed metal gable
    }
    roof.mesh(g);
    // entrance: metal canopy, grey doors, ticket windows over a mosaic of coloured tiles
    const m = L / 2;
    parts.push([B(18, 1.1, 3.4), 0x8d9194, ...F(m, 1.9, 4.2), ry], [B(5.6, 3.3, .2), 0x9a9aa2, ...F(m, .35, 1.65), ry], [B(.12, 3.3, .24), 0x55585c, ...F(m, .37, 1.65), ry]);
    for (const s of [-1, 1]) {
      parts.push([B(4.6, 1.4, .2), 0x2f3a42, ...F(m + s * 5.6, .35, 2.5), ry], [B(4.6, .22, .3), 0xc77f5a, ...F(m + s * 5.6, .38, 3.35), ry]);
      for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) parts.push([B(.4, .4, .12), [0xb23a32, 0x2f5f9e, 0xe6e2d6, 0xd9a63a, 0x4a5560][(i * 2 + j * 3) % 5], ...F(m + s * 5.6 - 2.1 + i * .42, .33, .25 + j * .42), ry]);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const p = F(m + s * 5.4, 5 + i * 5), q = F(m + s * 5.4, 7.5 + i * 5), py = y0(p[0], p[2]), qy = y0(q[0], q[2]);
      parts.push([B(1, 3.4, 1), 0xe2dccd, p[0], py + 1.7, p[2], ry], [Cy(.22, .22, .3, 8), 0x33383c, p[0], py + 2.9, p[2]]);
      if (i < 3) { for (const h of [.35, 1.2]) parts.push([B(4, .09, .09), 0x2456a8, q[0], qy + h, q[2], ry + Math.PI / 2]); for (let j = -9; j <= 9; j++) { const r = F(m + s * 5.4, 7.5 + i * 5 + j * .2); parts.push([B(.04, 1, .04), 0x2456a8, r[0], y0(r[0], r[2]) + .75, r[2]]); } }
    }
    solid(g, merge(parts));
    signBoard(g, 'היכל טוטו הקריה', '', 9, 1.2, F(m, 3.65, 4.25), v, '#b9bdc0', '#2f3a45');
    signBoard(g, 'טוטו', '', 1.5, 1.2, F(m + 5.4, 3.66, 4.25), v, '#cf2027', '#ffffff');
    many(g, PROTO.palm, [[-8.5, 7], [8.5, 7], [-8.5, 14], [8.5, 14]].map(([a, b]) => { const p = F(m + a, b); return [p[0], p[2]]; }), (d, p, i) => { d.rotation.y = i; d.scale.setScalar(.75); });
  }
  /* the smaller white hall beside it, with one long curved roof */
  const roofed = (g, l, base, H, hex) => { // roof whose height follows H(x, z)
    const v = l.map(p => new THREE.Vector2(p[0], p[1])), m = painter(), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const cut = (a, b, c, d) => { if (d) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); cut(a, x, z, d - 1); cut(x, b, y, d - 1); cut(z, y, c, d - 1); cut(x, y, z, d - 1); return; } const P = p => [p[0], base + H(p), p[1]]; m.quad(P(a), P(b), P(c), P(c), hex); };
    for (const f of THREE.ShapeUtils.triangulateShape(v, [])) cut(...f.map(i => l[i]), H.flat ? 0 : 3);
    m.mesh(g);
  };
  if (S.arenaHall) {
    const l = pts(S.arenaHall), c = middle(l), g = group(c[0], c[1], 1500), edges = outline(l), base = Math.max(...l.map(p => y0(...p))), m = painter();
    const main = edges.reduce((a, b) => b.L > a.L ? b : a), s = l.map(p => (p[0] - c[0]) * main.tx + (p[1] - c[1]) * main.tz), lo = Math.min(...s), hi = Math.max(...s);
    const H = p => { const t = (((p[0] - c[0]) * main.tx + (p[1] - c[1]) * main.tz) - lo) / (hi - lo); return 7.5 + 4 * Math.sin(Math.PI * Math.min(1, Math.max(0, .12 + t * .62))); };
    for (const e of edges) for (let i = 0, n = Math.max(1, Math.ceil(e.L / 2)); i < n; i++) {
      const P = k => [e.p[0] + e.tx * e.L * k / n, e.p[1] + e.tz * e.L * k / n], a = P(i), b = P(i + 1);
      m.quad([a[0], base - 1.5, a[1]], [b[0], base - 1.5, b[1]], [b[0], base + H(b), b[1]], [a[0], base + H(a), a[1]], 0xecebe6);
      const o = .06; if (e.L > 8) m.quad([a[0] + e.nx * o, base + 4.6, a[1] + e.nz * o], [b[0] + e.nx * o, base + 4.6, b[1] + e.nz * o], [b[0] + e.nx * o, base + 5.6, b[1] + e.nz * o], [a[0] + e.nx * o, base + 5.6, a[1] + e.nz * o], i % 3 ? 0x43525c : 0xecebe6);
    }
    m.mesh(g); roofed(g, l, base, H, 0xb9bec1);
  }

  /* ============ Makif 7: two low storeys, pale walls, bands of windows, sloped parapets, blue fence ============ */
  for (const key of ['makif', 'makifSmall']) if (S[key]) {
    const l = pts(S[key]), c = middle(l), g = group(c[0], c[1], 1300), edges = outline(l), big = key === 'makif', H = big ? 7.8 : 4.8, base = Math.max(...l.map(p => y0(...p))), m = painter(), parts = [];
    const flat = () => H; flat.flat = true; roofed(g, l, base, flat, 0xa9a69d);
    for (const e of edges) {
      const P = (s, y, o) => [e.p[0] + e.tx * s + e.nx * o, base + y, e.p[1] + e.tz * s + e.nz * o], q = (s0, s1, a, oa, b, ob, hex) => m.quad(P(s0, a, oa), P(s1, a, oa), P(s1, b, ob), P(s0, b, ob), hex);
      const ry = -Math.atan2(e.tz, e.tx);
      q(0, e.L, -2, 0, H - .9, 0, 0xe3dfd3); q(0, e.L, H - .9, 0, H - .9, .35, 0xc9c4b6); q(0, e.L, H - .9, .35, H - .1, .35, 0xd5d0c3); q(0, e.L, H - .1, .35, H + .7, -.25, 0xcac5b8); q(0, e.L, H + .7, -.25, H, -.25, 0xb8b3a6);
      q(0, e.L, -2, .04, .7, .04, 0xb9ab92);
      if (e.L < 3.2) continue;
      for (let f = 0; f < (big ? 2 : 1); f++) {
        const n = Math.floor((e.L - 1) / 1.7), off = (e.L - n * 1.7) / 2;
        for (let i = 0; i < n; i++) { const x = off + i * 1.7; q(x + .1, x + 1.6, 1.15 + f * 3.4, .05, 2.75 + f * 3.4, .05, 0x2f6fae); q(x + .2, x + .82, 1.25 + f * 3.4, .08, 2.65 + f * 3.4, .08, 0x5f8296); q(x + .88, x + 1.5, 1.25 + f * 3.4, .08, 2.65 + f * 3.4, .08, 0x4f7186); }
        if (e.L > 6) parts.push([B(e.L - 1.5, .14, .7), 0xcfcabd, ...P(e.L / 2, 2.95 + f * 3.4, .35), ry]);
      }
    }
    m.mesh(g);
    if (big) {
      const hall = [-597, 869], main = edges.reduce((a, b) => b.L > a.L ? b : a), ry = -Math.atan2(main.tz, main.tx); // raised white hall seen from above
      parts.push([B(15, 3.2, 12), 0xf3f2ee, hall[0], base + H + 1.6, hall[1], ry], [B(15.4, .3, 12.4), 0xd8d6cf, hall[0], base + H + 3.2, hall[1], ry]);
      for (const p of [[-575, 850], [-586, 915], [-618, 922], [-641, 835], [-612, 830]]) if (inPolygon(p[0], p[1], l)) parts.push([B(3.6, 2.4, 3), 0xdedacf, p[0], base + H + 1.2, p[1], ry], [B(2, .9, 1.2), 0xe9e9e6, p[0] + 3.4, base + H + .5, p[1], ry]);
      const e = edges.filter(e => e.L > 6 && e.nx < -.3).sort((a, b) => (a.p[0] + a.q[0]) - (b.p[0] + b.q[0]))[0] || main;
      const mid = [(e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2], door = -Math.atan2(e.tz, e.tx);
      parts.push([B(5, .4, 3), 0x2f6fae, mid[0] + e.nx * 1.5, base + 3.2, mid[1] + e.nz * 1.5, door], [B(3, 2.7, .15), 0x24527f, mid[0] + e.nx * .15, base + 1.35, mid[1] + e.nz * .15, door]);
      signBoard(g, "תיכון מקיף ז'", '', Math.min(6.5, e.L - .5), 1.1, [mid[0] + e.nx * .5, base + H - .5, mid[1] + e.nz * .5], [e.nx, e.nz], '#f2efe6', '#1f4f86');
      const oc = [-638, 881], oy = y0(...oc); // octagonal shade roof in the yard
      if (!inPolygon(...oc, l)) { parts.push([new THREE.ConeGeometry(8.5, 2.6, 8), 0x8fa9a8, oc[0], oy + 4.9, oc[1]]); for (let i = 0; i < 8; i++) parts.push([Cy(.14, .14, 3.7), 0x7c868a, oc[0] + Math.cos(i * Math.PI / 4) * 7, oy + 1.85, oc[1] + Math.sin(i * Math.PI / 4) * 7]); }
    }
    if (parts.length) solid(g, merge(parts));
  }
  /* booths and sheds: one low storey, white with a door */
  for (const a of S.sheds || []) {
    const l = pts(a), c = middle(l), g = group(c[0], c[1], 700), base = Math.max(...l.map(p => y0(...p))), m = painter(), H = () => 3; H.flat = true;
    const edges = outline(l), main = edges.reduce((a, b) => b.L > a.L ? b : a);
    for (const e of edges) {
      const P = (s, y, o = 0) => [e.p[0] + e.tx * s + e.nx * o, base + y, e.p[1] + e.tz * s + e.nz * o];
      m.quad(P(0, -1), P(e.L, -1), P(e.L, 3), P(0, 3), 0xe9e7e0); m.quad(P(0, 2.8, .12), P(e.L, 2.8, .12), P(e.L, 3.1, .12), P(0, 3.1, .12), 0xb9bdbf);
      if (e === main && e.L > 2.5) { m.quad(P(e.L / 2 - .5, 0, .05), P(e.L / 2 + .5, 0, .05), P(e.L / 2 + .5, 2.1, .05), P(e.L / 2 - .5, 2.1, .05), 0x2f6fae); }
    }
    m.mesh(g); roofed(g, l, base, H, 0xcfd2d3);
  }
  if (S.makifYard) {
    const l = pts(S.makifYard), c = middle(l), g = group(c[0], c[1], 700), list = [], hedge = [];
    l.forEach((p, i) => { const q = l[(i + 1) % l.length], [tx, tz, L] = unit(p, q); for (let s = 1.5; s < L; s += 3) { const x = p[0] + tx * s, z = p[1] + tz * s; if (onRoad(x, z, .2)) continue; list.push([x, z, -Math.atan2(tz, tx)]); if (rnd(x, z) < .5) hedge.push([x, z, s]); } });
    many(g, merge([[B(3, .7, .3), 0xc3bba9, 0, .3], [B(3, .08, .07), 0x2456a8, 0, 2.5], [B(3, .08, .07), 0x2456a8, 0, .9], ...Array.from({ length: 12 }, (_, i) => [B(.05, 1.9, .05), 0x2456a8, -1.4 + i * .25, 1.65])]), list, (d, p) => { d.rotation.y = p[2]; });
    many(g, PROTO.bougain, hedge, (d, p) => { d.rotation.y = p[2]; d.scale.setScalar(1.5 + rnd(p[1], p[0]) * .6); });
  }

  /* ============ Yud-Alef stadium: open concrete stands with a patchwork of seat colours ============ */
  if (S.yaPitch) {
    const p = pts(S.yaPitch), c = middle(p), g = group(c[0], c[1], 1800), base = y0(...c), [NW, SW, SE, NE] = p;
    const north = unit(SW, NW), east = unit(SW, SE), u = [east[0], east[1]], v = [north[0], north[1]], ga = east[2] / 2, gb = north[2] / 2, F = frame(c, u, v, base), m = painter(), parts = [];
    const P2 = (a, b) => { const q = F(a, b); return [q[0], q[2]]; };
    pitch(g, c, u, v, base, ga - 1.5, gb - 1, Math.min(33, ga - 3), Math.min(51, gb - 4));
    const patch = (i, r) => { const k = rnd(Math.floor(i / 3), Math.floor(r / 3), 5), n = rnd(i, r, 3); return k < .42 || n < .2 ? 0xd3d1c9 : k < .6 ? 0x3f78b5 : k < .74 ? 0xa93a3c : k < .86 ? 0x3d6e50 : k < .93 ? 0x26282c : 0xc98a6a; };
    // west: the big stand, 135 m long as mapped
    if (S.yaWest) {
      const w = pts(S.yaWest), far = w.map(q => (q[0] - c[0]) * u[0] + (q[1] - c[1]) * u[1]), along = w.map(q => (q[0] - c[0]) * v[0] + (q[1] - c[1]) * v[1]);
      const front = -ga - 2.5, back = Math.min(...far), b0 = Math.min(...along), b1 = Math.max(...along), depth = front - back, top = stand(m, P2(front, b0), P2(front, b1), [-u[0], -u[1]], base, 18, depth, 1, .42, patch);
      for (const b of [b0, b1]) block2(P2(front, b), P2(back, b)); block2(P2(back, b0), P2(back, b1)); block2(P2(front, b0), P2(front, b1));
      const len = b1 - b0, mid = (b0 + b1) / 2, r = -Math.atan2(v[1], v[0]);
      parts.push([B(len, 3, .4), 0x8f8c84, ...F(back, mid, top + 1.5), r]);
      for (let b = b0 + 4; b < b1; b += 9) parts.push([B(1.6, 2.4, .5), [0xe0b322, 0xa3352c, 0x77746c][Math.round((b - b0 - 4) / 9) % 3], ...F(back + .2, b, top + 1.2), r]);
      for (const b of [mid - 9, mid, mid + 9]) parts.push([B(5, 2.5, 3), 0xeceae4, ...F(back + 1.8, b, top + 2.6), r], [B(4.4, 1.1, .1), 0x33444f, ...F(back + 3.35, b, top + 2.9), r]); // press boxes
      for (let b = b0; b <= b1; b += 3) parts.push([B(.07, 1.4, .07), 0xe0b322, ...F(front - depth * .45, b, top * .5 + 1.2)]);
      parts.push([B(len, .08, .08), 0xe0b322, ...F(front - depth * .45, mid, top * .5 + 1.9), r]);
    }
    // north: lower terrace that narrows towards the east
    stand(m, P2(-ga + 5, gb + 3), P2(ga - 4, gb + 3), v, base, 12, 17, .8, .42, (i, r) => Math.hypot(i - 5, r - 7) < 2.6 ? 0xb8383a : rnd(i, r, 8) < .16 ? 0x5e9bc4 : r < 3 && rnd(i, r) < .5 ? 0xd4785c : 0xdedbd2, 8);
    { const a = P2(-ga + 5, gb + 3), b = P2(ga - 4, gb + 3), d = P2(ga - 4, gb + 11), e = P2(-ga + 5, gb + 20); block2(a, b); block2(b, d); block2(d, e); block2(e, a); }
    // east and south: small stands under white roofs, on their mapped outlines
    for (const key of ['yaEast1', 'yaEast2', 'yaEast3', 'yaSouth']) if (S[key]) {
      const q = pts(S[key]), a = q.map(t => (t[0] - c[0]) * u[0] + (t[1] - c[1]) * u[1]), b = q.map(t => (t[0] - c[0]) * v[0] + (t[1] - c[1]) * v[1]);
      const a0 = Math.min(...a), a1 = Math.max(...a), b0 = Math.min(...b), b1 = Math.max(...b), south = key === 'yaSouth', d = south ? Math.min(b1 - b0, 7) : a1 - a0;
      const t = south ? stand(m, P2(a0, b1), P2(a1, b1), [-v[0], -v[1]], base, 8, d, .8, .4, patch) : stand(m, P2(a0, b0), P2(a0, b1), u, base, 9, d, .8, .42, (i, r) => rnd(i, r) < .3 ? 0xc8ccd0 : 0x2f5f9e);
      const w = south ? a1 - a0 : d, len = south ? d : b1 - b0, ry = -Math.atan2(u[1], u[0]);
      const ca = south ? (a0 + a1) / 2 : (a0 + a1) / 2, cb = south ? b1 - d / 2 : (b0 + b1) / 2;
      parts.push([B(w + 1.4, .3, len + 1.4), 0xf4f4f1, ...F(ca, cb, t + 3.1), ry]);
      const back = south ? [[a0, b1 - d], [a1, b1 - d], [(a0 + a1) / 2, b1 - d]] : [[a1, b0], [a1, b1], [a1, (b0 + b1) / 2]], frontP = south ? [[a0, b1], [a1, b1]] : [[a0, b0], [a0, b1]];
      for (const k of [...back, ...frontP]) parts.push([Cy(.12, .12, t + 3.1), 0xd0d3d5, ...F(k[0], k[1], (t + 3.1) / 2)]);
      block2(P2(a0, b0), P2(a1, b0)); block2(P2(a1, b0), P2(a1, b1)); block2(P2(a1, b1), P2(a0, b1)); block2(P2(a0, b1), P2(a0, b0));
    }
    m.mesh(g);
    // yellow barriers with red posts around the grass
    const rail = [];
    for (const [a, b, ta, tb, n] of [[-ga, -gb, 0, 1, Math.floor(gb * 2 / 3)], [ga, -gb, 0, 1, Math.floor(gb * 2 / 3)], [-ga, -gb, 1, 0, Math.floor(ga * 2 / 3)], [-ga, gb, 1, 0, Math.floor(ga * 2 / 3)]])
      for (let i = 0; i < n; i++) { if (i === n >> 1) continue; const q = P2(a + ta * (i + .5) * 3, b + tb * (i + .5) * 3); rail.push([q[0], q[1], ta ? -Math.atan2(u[1], u[0]) : -Math.atan2(v[1], v[0])]); }
    many(g, merge([[B(2.7, .07, .06), 0xe3b51f, 0, 1.15], [B(2.7, .07, .06), 0xe3b51f, 0, .2], [B(.12, 1.3, .12), 0xb52f28, -1.4, .65], ...Array.from({ length: 9 }, (_, i) => [B(.035, .95, .035), 0xe3b51f, -1.2 + i * .3, .68])]), rail, (d, q) => { d.position.y = base + .3; d.rotation.y = q[2]; });
    // four floodlight masts, about 32 m
    for (const [a, b] of [[-ga - 3, gb + 4], [ga + 3, gb - 6], [-ga - 3, -gb - 4], [ga + 4, -gb - 3]]) {
      const inward = Math.atan2(-(u[0] * a + v[0] * b), -(u[1] * a + v[1] * b));
      parts.push([Cy(.3, .62, 32, 10), 0x9a9f9c, ...F(a, b, 16)], [B(5, 4.6, .2), 0x767b7c, ...F(a, b, 33.5), inward]);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const q = F(a, b, 32 + j * 1.05); parts.push([B(.75, .7, .35), 0xeef3f5, q[0] + Math.cos(inward) * (i - 2) * .98 + Math.sin(inward) * .25, q[1], q[2] - Math.sin(inward) * (i - 2) * .98 + Math.cos(inward) * .25, inward]); }
    }
    // cream street wall with red pillars along Ha-Histadrut street
    const wallA = ga + 22, gate = -gb + 12;
    for (let b = -gb - 6; b < gb - 18; b += 4) {
      const q = F(wallA, b, 0), gy = y0(q[0], q[2]); if (onRoad(q[0], q[2], .3)) continue;
      const isGate = Math.abs(b - gate) < 4; parts.push([B(.35, 3.2, 4), isGate ? 0xb52f28 : 0xe4d3c0, q[0], gy + 1.6, q[2], -Math.atan2(u[1], u[0])], [B(.5, 3.4, .35), 0xa8433e, q[0], gy + 1.7, q[2], -Math.atan2(u[1], u[0])]);
      block2(P2(wallA, b - 2), P2(wallA, b + 2));
    }
    solid(g, merge(parts));
    const s = F(wallA + .3, gate + 14, 0); signBoard(g, 'אצטדיון הי"א אשדוד', '', 13, 1.7, [s[0], y0(s[0], s[2]) + 4.1, s[2]], u, '#e3b51f', '#a3241d');
  }

  /* ============ The new Ashdod stadium: one continuous bulging metal roof around a rectangular opening ============ */
  if (S.newStadium && S.newStadiumHole) {
    const outer = pts(S.newStadium), hole = pts(S.newStadiumHole), c = middle(hole), g = group(c[0], c[1], 3200), base = y0(...c);
    const e0 = unit(hole[0], hole[1]), e1 = unit(hole[1], hole[2]), [sh, lg] = e0[2] < e1[2] ? [e0, e1] : [e1, e0], u = [sh[0], sh[1]], v = [lg[0], lg[1]], ha = sh[2] / 2, hb = lg[2] / 2;
    const N = 120, IN = [], OUT = [];
    for (let k = 0; k < N; k++) {
      const t = k / N * Math.PI * 2, a = Math.cos(t), b = Math.sin(t), r = Math.pow(Math.pow(Math.abs(a) / ha, 9) + Math.pow(Math.abs(b) / hb, 9), -1 / 9), d = [u[0] * a + v[0] * b, u[1] * a + v[1] * b];
      IN.push([c[0] + d[0] * r, c[1] + d[1] * r]);
      let far = r + 20;
      outer.forEach((p, i) => { const q = outer[(i + 1) % outer.length], ex = q[0] - p[0], ez = q[1] - p[1], den = d[0] * ez - d[1] * ex; if (Math.abs(den) < 1e-6) return; const px = p[0] - c[0], pz = p[1] - c[1], s = (px * ez - pz * ex) / den, w = (px * d[1] - pz * d[0]) / den; if (s > 0 && w >= -.001 && w <= 1.001) far = Math.max(r + 8, s); });
      OUT.push([c[0] + d[0] * far, c[1] + d[1] * far]);
    }
    const at = (k, t, y) => { const i = IN[(k + N) % N], o = OUT[(k + N) % N]; return [i[0] + (o[0] - i[0]) * t, base + y, i[1] + (o[1] - i[1]) * t]; }, flat2 = q => [q[0], q[2]];
    const gate = k => [0, 30, 60, 90].some(q => { const d = (k - q + N) % N; return d < 2 || d >= N - 2; });
    pitch(g, c, u, v, base, ha - 2.5, hb - 2.5, 34, 52.5);
    const m = painter(), rows = 24, T0 = .06, T1 = .74, ROW = .72, seat = (k, r) => { const q = rnd(k, r, 6); return q < .07 ? 0xe2b72b : q < .13 ? 0xb8322f : q < .3 ? 0x55606b : (Math.floor(k / 5) % 2) ? 0x3b4754 : 0x444f5b; };
    for (let k = 0; k < N; k++) {
      const g0 = gate(k), aisle = k % 5 === 2;
      if (!g0) { m.quad(at(k, T0, 0), at(k + 1, T0, 0), at(k + 1, T0, 1), at(k, T0, 1), 0xc9cbcc); block2(flat2(at(k, T0, 0)), flat2(at(k + 1, T0, 0))); block2(flat2(at(k, .84, 0)), flat2(at(k + 1, .84, 0))); }
      else { // tunnel to the pitch: ceiling and lintels
        m.quad(at(k, T0 + .2, 4.4), at(k + 1, T0 + .2, 4.4), at(k + 1, .84, 4.4), at(k, .84, 4.4), 0x9ea1a3);
        if (!gate(k - 1)) { m.quad(at(k, T0, 0), at(k, .84, 0), at(k, .84, 4.6), at(k, T0, 4.6), 0xb9bcbe); block2(flat2(at(k, T0, 0)), flat2(at(k, .84, 0))); }
        if (!gate(k + 1)) { m.quad(at(k + 1, T0, 0), at(k + 1, .84, 0), at(k + 1, .84, 4.6), at(k + 1, T0, 4.6), 0xb9bcbe); block2(flat2(at(k + 1, T0, 0)), flat2(at(k + 1, .84, 0))); }
      }
      for (let r = 0; r < rows; r++) {
        const y = 1 + r * ROW, a = T0 + (T1 - T0) * r / rows, b = T0 + (T1 - T0) * (r + 1) / rows, hex = aisle ? 0x9b9fa2 : seat(k, r);
        if (g0 && y < 4.4) continue;
        m.quad(at(k, a, y), at(k + 1, a, y), at(k + 1, b, y), at(k, b, y), hex); m.quad(at(k, b, y), at(k + 1, b, y), at(k + 1, b, y + ROW), at(k, b, y + ROW), hex);
      }
      // concourse: dark glass ring, deck and its edge
      if (!g0) m.quad(at(k, .84, 0), at(k + 1, .84, 0), at(k + 1, .84, 4.6), at(k, .84, 4.6), 0x8f9294);
      m.quad(at(k, .86, 4.6), at(k + 1, .86, 4.6), at(k + 1, .84, 13), at(k, .84, 13), k % 2 ? 0x2c3a44 : 0x35454f);
      m.quad(at(k, .84, 4.6), at(k + 1, .84, 4.6), at(k + 1, 1.08, 4.6), at(k, 1.08, 4.6), 0xb7b9ba); m.quad(at(k, .84, 4.1), at(k + 1, .84, 4.1), at(k + 1, 1.08, 4.1), at(k, 1.08, 4.1), 0x8d9092);
      m.quad(at(k, 1.08, 4), at(k + 1, 1.08, 4), at(k + 1, 1.08, 5.7), at(k, 1.08, 5.7), 0xe3e5e6);
      m.quad(at(k, T1, 1 + rows * ROW), at(k + 1, T1, 1 + rows * ROW), at(k + 1, .84, 1 + rows * ROW), at(k, .84, 1 + rows * ROW), 0xa9acae);
    }
    m.mesh(g);
    // the shell: distance from the opening (0) to the outer line (1), height
    const curve = new THREE.CatmullRomCurve3([[.99, 8.6], [1.045, 12.5], [1.04, 17], [.97, 21.8], [.83, 25.6], [.62, 27.8], [.35, 28.8], [.1, 29.1]].map(p => new THREE.Vector3(p[0], p[1], 0))), K = 22, prof = curve.getSpacedPoints(K), skin = painter();
    for (let k = 0; k < N; k++) for (let j = 0; j < K; j++) {
      const p = prof[j], q = prof[j + 1], sub = j < 11 ? 2 : 1;
      for (let s = 0; s < sub; s++) {
        const L = (t, y, f) => { const a = at(k, t, y), b = at(k + 1, t, y); return [a[0] + (b[0] - a[0]) * f, a[1], a[2] + (b[2] - a[2]) * f]; }, f0 = s / sub, f1 = (s + 1) / sub, z = rnd(k * 2 + s, j, 9);
        const hex = j < 11 ? 0xa9adb0 : j % 2 ? 0xc3c5c6 : 0xbdbfc1;
        skin.quad(L(p.x, p.y, f0), L(p.x, p.y, f1), L(q.x, q.y, f1), L(q.x, q.y, f0), hex);
      }
    }
    // diamond-shaped panels over the lower half, with scattered red and yellow ones
    const D = 24, dia = curve.getSpacedPoints(48).slice(0, D + 1), S2 = N * 3, dot = (i, j) => {
      const p = dia[Math.max(0, Math.min(D, j))], k = Math.floor(i / 3), f = i / 3 - k, a = at(k, p.x + .004, p.y), b = at(k + 1, p.x + .004, p.y); return [a[0] + (b[0] - a[0]) * f, a[1], a[2] + (b[2] - a[2]) * f];
    };
    for (let j = 0; j < D; j++) for (let i = j % 2; i < S2; i += 2) {
      const z = rnd(i, j, 9), low = .1 * (1 - j / D);
      const hex = z < low * .55 ? 0xc23a34 : z < low * 1.3 ? 0xe0b43a : [0xd3d6d8, 0xc7cacd, 0xbabec1][(i * 7 + j * 3) % 3];
      const w = .9; // a thin joint is left between panels
      const l = dot(i - w, j), r = dot(i + w, j), dn = dot(i, j - 1), upp = dot(i, j + 1); skin.quad(dn, r, upp, l, hex);
    }
    for (let k = 0; k < N; k++) { skin.quad(at(k, .1, 29.1), at(k + 1, .1, 29.1), at(k + 1, .06, 28.2), at(k, .06, 28.2), 0xf1f2f2); skin.quad(at(k, .06, 28.2), at(k + 1, .06, 28.2), at(k + 1, .07, 26.4), at(k, .07, 26.4), 0xf1f2f2); }
    skin.mesh(g);
    // white steel: V columns under the shell, trusses under the roof, columns below the deck, lights on the rim
    const steel = [], lamps = [];
    for (let k = 0; k < N; k += 2) {
      for (const d of [-1, 1]) steel.push(strut(at(k, .93, 4.6), at(k + d, .995, 9), .2, 0xeceeee));
      steel.push(strut(at(k, 1.04, -.5), at(k, 1.04, 4.1), .32, 0xc2c4c4));
      if (k % 4 === 0) { const w = [[.86, 13], [.8, 22.5], [.6, 25.6], [.35, 26.8], [.08, 27]]; for (let i = 1; i < w.length; i++) steel.push(strut(at(k, ...w[i - 1]), at(k, ...w[i]), .16, 0xeceeee)); for (const [a, b] of [[[.8, 22.5], [.72, 26.7]], [[.6, 25.6], [.48, 28.3]], [[.35, 26.8], [.22, 28.9]], [[.6, 25.6], [.72, 26.7]], [[.35, 26.8], [.48, 28.3]]]) steel.push(strut(at(k, ...a), at(k, ...b), .1, 0xeceeee)); }
      const q = at(k, .055, 26.1); if (k % 4 === 0) lamps.push([B(1.6, .5, .6), 0xffffff, q[0], q[1], q[2], Math.atan2(c[0] - q[0], c[1] - q[2])]);
    }
    solid(g, merge(steel));
    const glow = new THREE.Mesh(merge(lamps), new THREE.MeshBasicMaterial({ color: 0xfffbe8 })); g.add(glow);
    // scoreboards at both ends, name over the four gates
    for (const s of [30, 90]) { const p = at(s, .3, 22.6), n = unit([p[0], p[2]], c); solid(g, merge([[B(13, 5, .6), 0x1b1e22, ...p, Math.atan2(n[0], n[1])]])); signBoard(g, 'אשדוד 0 : 0 אורחים', '', 12, 4, [p[0] + n[0] * .4, p[1], p[2] + n[1] * .4], n, '#101418', '#ffd23c'); }
    for (const s of [0, 30, 60, 90]) { const p = at(s, 1.1, 6.6), n = unit(c, [p[0], p[2]]); signBoard(g, 'אצטדיון אשדוד', 'ASHDOD STADIUM', 16, 3, p, n, '#20303c', '#ffffff'); }
  }
})();
