'use strict';
/* Sails square, Sun square and the beach strip. Modelled by hand after photos on Wikimedia Commons (looked at, nothing copied). */
(() => {
  const { S, pts, y0, group, solid, many, label, strut, outline, painter, frame, middle, unit, block2, signBoard } = window.PLACE_KIT;
  const seaEdge = coast.concat([[-12000, coast[coast.length - 1][1]], [-12000, coast[0][1]]]), sea2 = (x, z) => inPolygon(x, z, seaEdge); // game.js, with its own test, loads later
  const fan = (m, l, y, hex) => { const v = l.map(p => new THREE.Vector2(p[0], p[1])); for (const f of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, b, c] = f.map(i => [l[i][0], y, l[i][1]]); m.quad(a, b, c, c, hex); } };
  const disc = (c, r, n = 48) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * Math.PI * 2) * r, c[1] + Math.sin(i / n * Math.PI * 2) * r]);
  const ringBand = (m, c, r0, r1, y, hex, n = 64) => { const a = disc(c, r0, n), b = disc(c, r1, n); a.forEach((p, i) => { const j = (i + 1) % n; m.quad([p[0], y, p[1]], [a[j][0], y, a[j][1]], [b[j][0], y, b[j][1]], [b[i][0], y, b[i][1]], hex); }); };
  const along = (l, step, inset, c, fn) => l.forEach((p, i) => { const q = l[(i + 1) % l.length], [tx, tz, L] = unit(p, q); for (let s = step / 2; s < L; s += step) { const x = p[0] + tx * s, z = p[1] + tz * s, d = Math.hypot(c[0] - x, c[1] - z); fn(x + (c[0] - x) / d * inset, z + (c[1] - z) / d * inset, -Math.atan2(tz, tx), s); } });
  const kerb = (g, l, c, y) => { const list = []; along(l, 1.2, 0, c, (x, z, r) => list.push([x, z, r])); for (const k of [0, 1]) many(g, merge([[B(1.22, .5, .3), k ? 0x3b3d40 : 0xf0efeb, 0, .2]]), list.filter((_, i) => i % 2 === k), (d, p) => { d.position.y = y; d.rotation.y = p[2]; }); };
  const beds = (g, l, c, y, from, rows) => { const list = []; for (let r = 0; r < rows; r++) along(l, 1.7, from + r * 1.3, c, (x, z) => list.push([x, z])); many(g, PROTO.flowers, list, (d, p, i) => { d.position.y = y; d.rotation.y = i * 1.7; d.scale.setScalar(1.7 + (i % 4) * .2); }); };
  const stone = (g, text, sub, x, z, y, n) => { solid(g, merge([[B(6.4, 1.9, .6), 0xd8cdb4, x, y + .95, z, Math.atan2(n[0], n[1])]])); for (const s of [1, -1]) label(g, text, sub, 6, 1.6, x + n[0] * .32 * s, y + 1, z + n[1] * .32 * s, Math.atan2(n[0] * s, n[1] * s), '#d8cdb4', '#3a3226'); };

  /* ============ Kikar HaMifrasiyot: six perforated steel sails (five bronze, one blue) on a dark round floor ============ */
  if (S.mifrasiyot) {
    const l = pts(S.mifrasiyot), c = middle(l), g = group(c[0], c[1], 2200), y = y0(...c) + .45, m = painter();
    ringBand(m, c, 32.5, 35.2, y + .02, 0xcdbf9f); fan(m, disc(c, 16.3), y + .1, 0x77797b); ringBand(m, c, 16.3, 16.9, y + .12, 0x4a4c4e);
    // [towards the north, towards the sea, width, height, colour]
    for (const [a0, b0, w, h, hex] of [[-11.4, 0, 4.4, 11, 0x8d7d60], [-5.3, 4, 4.9, 11.4, 0x86765a], [-2.6, -2, 5, 13, 0x8d7d60], [2, 7, 4.5, 11.2, 0x6c9cb6], [4.7, -2.6, 4.4, 14.8, 0x857659], [7.6, 1.2, 4.4, 13.2, 0x8a7a5d]]) {
      const F = frame(c, [0, -1], [-1, 0], y), rib = new THREE.Color(hex).offsetHSL(0, 0, -.1).getHex(), left = v => 1.15 * w * Math.pow(v, 1.35), right = v => w + .15 * w * v;
      const P = (u, v, o) => F(a0 + left(v) + (right(v) - left(v)) * u, b0 + o, v * h), nu = 10, nv = 48;
      const open = (u, v) => ((u > .28 && u < .6 && v > .3 && v < .78) || (u > .68 && u < .92 && v > .2 && v < .55)) && Math.floor(v * nv) % 3 !== 0;
      for (const o of [-.17, .17]) {
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) if (!open((i + .5) / nu, (j + .5) / nv)) m.quad(P(i / nu, j / nv, o), P((i + 1) / nu, j / nv, o), P((i + 1) / nu, (j + 1) / nv, o), P(i / nu, (j + 1) / nv, o), hex);
        for (const u of [.2, .62]) for (let j = 0; j < 36; j++) m.quad(P(u, j / nv, o * 1.6), P(u + .035, j / nv, o * 1.6), P(u + .035, (j + 1) / nv, o * 1.6), P(u, (j + 1) / nv, o * 1.6), rib);
      }
      for (const u of [0, 1]) for (let j = 0; j < nv; j++) m.quad(P(u, j / nv, -.17), P(u, j / nv, .17), P(u, (j + 1) / nv, .17), P(u, (j + 1) / nv, -.17), rib);
      const a = F(a0, b0), b = F(a0 + w, b0); block2([a[0], a[2]], [b[0], b[2]]);
    }
    m.mesh(g);
    beds(g, disc(c, 41.5, 60), c, y - .05, 0, 3);
    stone(g, 'כיכר המפרשיות', 'על שם יהודי סלוניקי', c[0] + 24, c[1] - 9, y, [1, 0]);
  }

  /* ============ Kikar HaShemesh: "The Eye of the Sun" by Motti Mizrachi, a giant lens, yellow to the east and silver to the sea ============ */
  if (S.shemesh) {
    const l = pts(S.shemesh), c = middle(l), g = group(c[0], c[1], 2600), base = y0(...c), y = base + .45, m = painter();
    fan(m, l, y, 0x3d6a2a); l.forEach((p, i) => { const q = l[(i + 1) % l.length]; m.quad([p[0], base - .5, p[1]], [q[0], base - .5, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], 0xb9b4a8); });
    const pc = [-2601, 2883]; fan(m, disc(pc, 27), y + .12, 0xb9b3ac); ringBand(m, pc, 27, 27.5, y + .16, 0x8f8a83); for (let r = 4; r < 27; r += 4) ringBand(m, pc, r, r + .12, y + .15, 0x99938c);
    const e = [-2611.5, 2883], R = 9.4, cy = y + 7.6, T = 4.4, n = 48; // top at 17 m
    const rings = [0, .12, .24, .36, .385, .55, .69, .705, .85, 1], at = (r, k, s) => { const a = k / n * Math.PI * 2; return [e[0] + s * T * (1 - r * r) + (r < .37 ? s * .5 * (1 - r * r / .137) : 0), cy + Math.sin(a) * r * R, e[1] + Math.cos(a) * r * R]; };
    for (const s of [1, -1]) for (let k = 0; k < n; k++) for (let i = 0; i < rings.length - 1; i++) {
      const r = rings[i], hex = r < .36 ? (i % 2 ? 0x2c3b46 : 0x22303a) : i === 3 ? 0x8f9aa0 : i === 6 ? 0x2d2c26 : s > 0 ? 0xe6b400 : 0xb4b9bd;
      m.quad(at(r, k, s), at(r, k + 1, s), at(rings[i + 1], k + 1, s), at(rings[i + 1], k, s), hex);
    }
    const seams = []; for (const s of [1, -1]) for (let k = 0; k < 8; k++) for (let r = .4; r < .95; r += .2) seams.push(strut(at(r, k * 6 + 3, s), at(Math.min(1, r + .2), k * 6 + 3, s), .035, 0x3a382e));
    solid(g, merge(seams)); m.mesh(g);
    block2([e[0], e[1] - 6], [e[0], e[1] + 6]);
    solid(g, merge([[B(1.2, 1.1, 1.2), 0x9a958d, e[0] + 14, y + .6, e[1] - 4], [B(1.2, 1.1, 1.2), 0x9a958d, e[0] + 14, y + .6, e[1] + 9]]));
    kerb(g, l, c, base); beds(g, l, c, y - .05, 1.6, 4);
    stone(g, 'כיכר השמש', 'עין השמש · מוטי מזרחי', c[0] + 32, c[1], y, [1, 0]);
  }

  /* ============ lifeguard stations with everything around them ============ */
  const TEAL = 0x2f9c9a, WOOD = 0x6b4d38;
  const rail = (a, b, y, hex) => { const o = [], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.1)); for (const h of [.5, 1]) o.push(strut([a[0], y + h, a[1]], [b[0], y + h, b[1]], .05, hex)); for (let i = 0; i <= n; i++) o.push([B(.1, 1.05, .1), hex, a[0] + (b[0] - a[0]) * i / n, y + .52, a[1] + (b[1] - a[1]) * i / n]); return o; };
  function station(red) { // local axes: +z to the sea
    const o = [], F = 3.3, H = 2.9;
    for (const x of [-2.4, 0, 2.4]) for (const z of [-2, 2]) o.push([B(.32, F + .6, .32), TEAL, x, F / 2 - .3, z]);
    for (const z of [-2, 2]) o.push(strut([-2.4, .2, z], [2.4, F - .1, z], .09, TEAL), strut([2.4, .2, z], [-2.4, F - .1, z], .09, TEAL));
    o.push([B(3, 2.7, 2.6), 0xf1f0ec, .9, 1.5, -.4], [B(6, .25, 6.6), TEAL, 0, F, .8]);
    o.push([B(5.2, H, 4.2), 0xf6f5f1, 0, F + .12 + H / 2, -.2]); for (let y = .35; y < H; y += .35) o.push([B(5.24, .03, 4.24), 0xd3d2cd, 0, F + .12 + y, -.2]);
    o.push([B(4.4, 1.15, .1), 0x2b3e4a, 0, F + 1.8, 1.93], [B(.1, 1, 1.6), 0x2b3e4a, 2.62, F + 1.8, .6], [B(.1, 1, 1.6), 0x2b3e4a, -2.62, F + 1.8, .6], [B(.9, .7, .4), 0xd9dadb, -1.4, F + .7, -2.5]);
    if (red) { const r = new THREE.ConeGeometry(4.6, 1.2, 4).rotateY(Math.PI / 4).scale(1, 1, .84); o.push([r, 0x7d3429, 0, F + H + .75, -.2]); }
    else { const r = B(6.2, .2, 5.4).rotateX(-.12); o.push([r, 0xe9e8e4, 0, F + H + .35, -.1]); }
    o.push(...rail([-3, 4], [3, 4], F, TEAL), ...rail([-3, 2], [-3, 4], F, TEAL), ...rail([3, 2], [3, 4], F, TEAL), [B(6.2, .14, 2.6), TEAL, 0, F + 2.75, 3.1]);
    for (const x of [-2.9, 2.9]) o.push([B(.16, 2.7, .16), TEAL, x, F + 1.4, 4], strut([x, F, 3.9], [x, 1.7, 2], .1, TEAL));
    for (let i = 0; i < 11; i++) o.push([B(.34, .08, 1.1), TEAL, 3.4 + i * .38, F - .1 - i * .31, 2.9]); // stairs down the side
    o.push(strut([3.2, F + .9, 2.35], [7.4, -.1 + .9, 2.35], .06, TEAL), strut([3.2, F + .9, 3.45], [7.4, .8, 3.45], .06, TEAL), strut([3.2, F - .15, 2.35], [7.4, -.4, 2.35], .1, TEAL), strut([3.2, F - .15, 3.45], [7.4, -.4, 3.45], .1, TEAL));
    const cloth = new THREE.PlaneGeometry(9, 5, 1, 1).rotateX(-Math.PI / 2 + .22); o.push([cloth, 0xb99a6a, -.5, 2.7, -4.9]); for (const x of [-4.8, 3.8]) o.push(strut([x, -.3, -7.2], [x, 2.3, -7.2], .06, WOOD));
    o.push([Cy(.04, .05, 4.4), 0xc9ccce, 2.2, F + H + 2, -1.8], [Cy(.05, .05, 1.2), 0x9a9da0, -2, F + H + .9, -1.6]); for (const x of [-2.3, -1.7]) o.push([B(.45, .3, .2), 0xeef2f4, x, F + H + 1.6, -1.6]);
    const W = 8.4, D0 = -7.6, D1 = 6; // wooden yard fence
    for (const [a, b] of [[[-W, D0], [W, D0]], [[-W, D0], [-W, D1]], [[W, D0], [W, D1]], [[-W, D1], [-1.5, D1]], [[1.5, D1], [W, D1]]]) o.push(...rail(a, b, .05, red ? 0xf0efe9 : WOOD));
    return merge(o);
  }
  // cream gable shelters, as in the photo of Mei Ami beach
  const shelter = merge([...[-1, 1].map(s => [B(3.15, .14, 5).rotateZ(-s * .33), 0xe0d6b6, s * 1.45, 2.95, 0]), ...[-2.8, 0, 2.8].flatMap(x => [-2.3, 2.3].map(z => [B(.18, x ? 2.6 : 3.4, .18), 0xcfc4a0, x, x ? 1.2 : 1.6, z])), ...[-2.3, 2.3].flatMap(z => [-1, 1].map(s => strut([s * 2.8, 2.45, z], [0, 3.4, z], .09, 0xcfc4a0)))]);
  const umbrella = hex => merge([[Cy(.04, .04, 2.4), 0xe8e8e8, 0, 1.1], [new THREE.ConeGeometry(1.4, .5, 8), hex, 0, 2.35], ...[-1, 1].flatMap(s => [[B(.65, .12, 1.5), 0xf2f2f0, s * .95, .35, .2], [B(.65, .1, .7).rotateX(.7), 0xf2f2f0, s * .95, .58, -.75]])]);
  const net = merge([[Cy(.09, .09, 2.9), 0x2b4f8c, -4.5, 1.3], [Cy(.09, .09, 2.9), 0xc0392b, 4.5, 1.3], [B(9, .06, .05), 0xf4f4f4, 0, 2.45], [B(9, .06, .05), 0xf4f4f4, 0, 1.5], ...Array.from({ length: 19 }, (_, i) => [B(.03, .95, .03), 0xdadada, -4.5 + i * .5, 1.97])]);
  const shower = merge([[Cy(.1, .12, 2.5), 0xb7bcc0, 0, 1.2], [B(1.3, .08, .08), 0xb7bcc0, 0, 2.4], [Cy(.12, .12, .08), 0x8d9296, .6, 2.32], [Cy(.12, .12, .08), 0x8d9296, -.6, 2.32], [Cy(1.3, 1.3, .15, 12), 0xc9c2b4, 0, .05]]);
  const flagGeo = hex => merge([[Cy(.05, .06, 3.6), 0xe6e6e6, 0, 1.7], [B(1.2, .75, .04), hex, .62, 3.1]]);
  const stands = [station(false), station(true)];
  (S.guards || []).forEach(([x, z, nx, nz, sea, name], i) => {
    const g = group(x, z, 1100), ry = Math.atan2(nx, nz), ux = nz, uz = -nx, L = (a, b) => [x + ux * a + nx * b, z + uz * a + nz * b], y = y0(x, z), turn = d => { d.rotation.y = ry; };
    many(g, stands[i === 0 ? 1 : 0], [[x, z]], turn); g.children[0].castShadow = true;
    const cut = (S.beachFence || []).flatMap(f => { const l = pts(f); return l.slice(1).map((q, k) => [l[k], q]); });
    const cross = (p, q, a, b) => { const o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return o(p, q, a) * o(p, q, b) < 0 && o(a, b, p) * o(a, b, q) < 0; };
    const far = p => { const d = Math.hypot(p[0] - x, p[1] - z) || 1; return [p[0] + (p[0] - x) / d * 6, p[1] + (p[1] - z) / d * 6]; };
    const dry = p => !cut.some(([a, b]) => cross([x, z], far(p), a, b)) && !sea2(p[0], p[1]) && !onRoad(p[0], p[1], 1);
    const rows = []; for (const s of [-1, 1]) for (const d of [17, 26, 35, 48, 57, 66]) rows.push(L(s * d, -11));
    many(g, shelter, rows.filter(dry), turn);
    [0xe8483b, 0x2f7fc1, 0xf2c230, 0xf4f4f2].forEach((hex, k) => { const list = []; for (let j = 0; j < 9; j++) list.push(L((j - 4) * 15 + k * 3.6 + (Math.abs(j - 4) < 1 ? 14 : 0), Math.min(sea - 13, 9) - k * 4.5 - rnd(j, k, i) * 4)); many(g, umbrella(hex), list.filter(p => dry(p) && Math.hypot(p[0] - x, p[1] - z) > 12), (d, p, j) => { d.rotation.y = ry + rnd(j, k) - .5; }); });
    many(g, net, [L(-40, -30), L(44, -30)].filter(dry), turn); many(g, shower, [L(-12, -24), L(13, -24)].filter(dry), turn);
    many(g, flagGeo(0xe8e8e8), [L(-30, sea - 6), L(30, sea - 6)], turn); many(g, flagGeo(0xd22f27), [L(-75, sea - 6), L(75, sea - 6)], turn);
    many(g, PROTO.bin || shower, [-60, -30, 30, 60].map(a => L(a, -17)).filter(dry), turn);
    many(g, merge([[Ico(.35, 1), 0xf07a24, 0, .1]]), Array.from({ length: 21 }, (_, j) => L((j - 10) * 8, sea + 45)), d => { d.position.y = 0; });
    const sg = (text, sub, w, h, a, b, yy, face, bg, fg) => { const p = L(a, b); label(g, text, sub, w, h, p[0], y + yy, p[1], ry + (face < 0 ? Math.PI : 0), bg, fg); };
    sg('0' + (i + 1), '', 1.3, 1, -1.5, -2.36, 5.5, -1, '#f6f5f1', '#b8322b'); sg(name, 'תחנת הצלה', 2.6, .95, 1, -2.36, 5.5, -1, '#1f4f9c', '#ffffff');
    sg(name, 'תחנה מס׳ ' + (i + 1), 2.4, 1.3, -4, -7.75, 1.5, -1, '#1f4f9c', '#ffffff');
    for (const [a, b] of [[[-8.4, -7.6], [8.4, -7.6]], [[-8.4, -7.6], [-8.4, 6]], [[8.4, -7.6], [8.4, 6]]]) block2(L(...a), L(...b));
  });

  /* blue star-shaped shade tents */
  if (S.tents) for (const [x, z] of pts(S.tents)) {
    const g = group(x, z, 1000), y = y0(x, z), m = painter(), star = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2, r = i % 2 ? 5 : 8; return [x + Math.cos(a) * r, y + (i % 2 ? 3.3 : 2.6), z + Math.sin(a) * r]; }), top = [x, y + 5.6, z];
    star.forEach((p, i) => { const q = star[(i + 1) % 16], u = [(p[0] + x) / 2, y + 3.7, (p[2] + z) / 2], v = [(q[0] + x) / 2, y + 3.7, (q[2] + z) / 2], hex = i % 4 < 2 ? 0x34589c : 0x3f68b0; m.quad(p, q, v, u, hex); m.quad(u, v, top, top, hex); });
    m.mesh(g); solid(g, merge([[Cy(.12, .14, 5.6), 0xd5d8da, x, y + 2.7, z], ...star.filter((_, i) => i % 2 === 0).map(p => [Cy(.07, .08, 2.8), 0xd5d8da, p[0], y + 1.3, p[2]])]));
  }

  /* low beach huts, kiosks and seafront restaurants where the satellite only saw "a building" */
  for (const [H, a] of S.kiosks || []) {
    const l = pts(a), c = middle(l), g = group(c[0], c[1], 1000), base = Math.max(...l.map(p => y0(...p))), m = painter(), edges = outline(l);
    const awn = [0x2f7f86, 0xc9583f, 0xe3c14a, 0xf1efe8][Math.floor(rnd(c[0], c[1]) * 4)];
    fan(m, l, base + H, 0xd5d3cb);
    l.forEach((p, i) => block2(p, l[(i + 1) % l.length]));
    for (const e of edges) {
      const P = (s, y, o = 0) => [e.p[0] + e.tx * s + e.nx * o, base + y, e.p[1] + e.tz * s + e.nz * o];
      m.quad(P(0, -1.5), P(e.L, -1.5), P(e.L, H + .35), P(0, H + .35), 0xefece3); m.quad(P(0, H - .1, .1), P(e.L, H - .1, .1), P(e.L, H + .4, .1), P(0, H + .4, .1), 0xa98f6c);
      if (e.L < 3.4) continue;
      for (let s = .5, n = Math.floor((e.L - .8) / 1.9); n > 0; n--, s += 1.9) { m.quad(P(s, .3, .05), P(s + 1.7, .3, .05), P(s + 1.7, 2.4, .05), P(s, 2.4, .05), 0x3f6474); m.quad(P(s + .8, .3, .07), P(s + .9, .3, .07), P(s + .9, 2.4, .07), P(s + .8, 2.4, .07), 0xe9e6dd); }
      m.quad(P(.3, 2.75, .06), P(e.L - .3, 2.75, .06), P(e.L - .3, 2.4, 1.5), P(.3, 2.4, 1.5), awn);
    }
    m.mesh(g);
  }

  /* fence of the separate beach, running into the water */
  if (S.beachFence) {
    const list = []; for (const f of S.beachFence) { const l = pts(f); for (let i = 1; i < l.length; i++) { const [tx, tz, L] = unit(l[i - 1], l[i]); block2(l[i - 1], l[i]); for (let s = 1; s < L; s += 2) list.push([l[i - 1][0] + tx * s, l[i - 1][1] + tz * s, -Math.atan2(tz, tx)]); } }
    many(group(-2130, 790, 900), merge([[B(2.02, 2, .06), 0xa8874f, 0, 1.2], [B(.12, 2.7, .12), 0x6e5531, -1, 1.1], [B(2, .1, .12), 0x7d6239, 0, 2.2]]), list, (d, p) => { d.rotation.y = p[2]; });
  }

  /* chequered promenade with a low wall on the sand side, benches, lamps and palms */
  for (const f of S.promenade || []) {
    const l = pts(f), c = middle(l), g = group(c[0], c[1], 1300), m = painter(), W = 6, palms = [], seats = [], lamps = [];
    for (let i = 1; i < l.length; i++) {
      const [tx, tz, L] = unit(l[i - 1], l[i]), n = Math.round(L / 2), P = (s, o) => { const x = l[i - 1][0] + tx * s * L / n - tz * o, z = l[i - 1][1] + tz * s * L / n + tx * o; return [x, y0(x, z) + .32, z]; };
      const side = sea2(...(([a, , b]) => [a, b])(P(n / 2, 110))) ? 1 : -1; // sea is on +o or -o
      for (let s = 0; s < n; s++) {
        const mid = P(s + .5, 0); if (onRoad(mid[0], mid[2], 1)) continue;
        for (let k = 0; k < 3; k++) m.quad(P(s, k * 2 - 3), P(s + 1, k * 2 - 3), P(s + 1, k * 2 - 1), P(s, k * 2 - 1), (s + k) % 2 ? 0x8b8f92 : 0xe8e5dd);
        const a = P(s, side * 3.1), b = P(s + 1, side * 3.1), up = p => [p[0], p[1] + .6, p[2]], dn = p => [p[0], p[1] - 1, p[2]], a2 = P(s, side * 3.5), b2 = P(s + 1, side * 3.5);
        if (s % 24 > 2) { m.quad(dn(a), dn(b), up(b), up(a), 0xd9cfb8); m.quad(dn(a2), dn(b2), up(b2), up(a2), 0xd9cfb8); m.quad(up(a), up(b), up(b2), up(a2), 0xece5d3); }
        const land = -side; if (s % 7 === 3) { const p = P(s, land * 4.6); palms.push([p[0], p[2]]); } if (s % 14 === 6) { const p = P(s, land * 2.3); seats.push([p[0], p[2], Math.atan2(-tz * side, tx * side)]); } if (s % 14 === 13) { const p = P(s, land * 3.2); lamps.push([p[0], p[2]]); }
      }
    }
    m.mesh(g);
    many(g, PROTO.palm, palms.filter(p => !onRoad(p[0], p[1], 1)), (d, p, i) => { d.rotation.y = i * 2.1; d.scale.setScalar(.8 + (i % 4) * .07); });
    many(g, merge([[B(2, .1, .5), 0x8a6a48, 0, .5], [B(2, .5, .08).rotateX(-.15), 0x8a6a48, 0, .85, -.25], [B(.1, .5, .45), 0x50565a, -.8, .25], [B(.1, .5, .45), 0x50565a, .8, .25]]), seats, (d, p) => { d.position.y += .32; d.rotation.y = p[2]; });
    many(g, merge([[Cy(.07, .11, 6), 0xdfe2e4, 0, 3], [B(1.4, .1, .3), 0xdfe2e4, 0, 6], [B(.5, .08, .26), 0xfff3c4, .5, 5.93], [B(.5, .08, .26), 0xfff3c4, -.5, 5.93]]), lamps);
  }

  /* Ashdod-Yam fortress: broken kurkar walls, corner towers, a gate to the sea and one to the land */
  if (S.fort) {
    const l = pts(S.fort), c = middle(l), g = group(c[0], c[1], 1600), base = y0(...c), o = [], K = [0xc6ab7c, 0xb99c6c, 0xd0b78a];
    l.forEach((p, i) => {
      const q = l[(i + 1) % 4], [tx, tz, L] = unit(p, q), ry = -Math.atan2(tz, tx), gate = i % 2; // gates in the long land and sea sides
      const h0 = 3.2 + rnd(p[0], p[1]) * 3.2; o.push([Cy(2.7, 3.2, h0 + 2, 12), K[i % 3], p[0], base + h0 / 2 - 1, p[1]]);
      for (let s = 1.2; s < L; s += 2.4) {
        const x = p[0] + tx * s, z = p[1] + tz * s, mid = Math.abs(s - L / 2);
        if (gate && mid < 2.6) continue;
        const h = gate && mid < 6.5 ? 7.5 - rnd(s, i) : 1.6 + rnd(x, z) * 3.4 + 1.2 * Math.sin(s * .4 + i);
        o.push([B(2.46, h + 1, gate && mid < 6.5 ? 3 : 1.7), K[Math.floor(rnd(z, x) * 3)], x, base + h / 2 - .5, z, ry]);
      }
      if (gate) { block2(p, [p[0] + tx * (L / 2 - 2.6), p[1] + tz * (L / 2 - 2.6)]); block2([p[0] + tx * (L / 2 + 2.6), p[1] + tz * (L / 2 + 2.6)], q); } else block2(p, q);
    });
    const [ux, uz] = unit(l[0], l[1]), [vx, vz] = unit(l[1], l[2]);
    for (let i = -3; i <= 3; i++) if (i) for (const s of [-1, 1]) { const a = s * 15, b = i * 6.2, x = c[0] + ux * a + vx * b, z = c[1] + uz * a + vz * b, h = .8 + rnd(i, s) * 1.6; o.push([B(6, h + .6, .8), K[(i + 4) % 3], x, base + h / 2 - .3, z, -Math.atan2(uz, ux)]); if (i < 3 && i !== -1) o.push([B(.8, h * .7 + .6, 5.4), K[(i + 5) % 3], x + ux * s * 3 * -1 + vx * 3.1, base + h * .35 - .3, z - uz * s * 3 + vz * 3.1, -Math.atan2(uz, ux)]); }
    for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3], [0, 8]]) o.push([Cy(.4, .45, 1.5 + rnd(a, b)), 0xd9d2c4, c[0] + ux * a + vx * b, base + .7, c[1] + uz * a + vz * b]);
    solid(g, merge(o));
    const e = [(l[1][0] + l[2][0]) / 2, (l[1][1] + l[2][1]) / 2], n = unit(c, e); stone(g, 'מצודת אשדוד ים', 'ASHDOD-YAM FORTRESS', e[0] + n[0] * 5 + vx * 9, e[1] + n[1] * 5 + vz * 9, y0(...e), n);
  }
})();
