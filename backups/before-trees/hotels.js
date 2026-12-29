'use strict';
/* Leonardo Plaza, Brown Seaside hotel, Beit HaLochem and five squares. Modelled by hand after photos on Wikimedia Commons
   (looked at, nothing copied). Outlines are from OpenStreetMap; heights without a source are estimates from the photos. */
(() => {
  const { S, pts, y0, group, solid, many, label, strut, outline, painter, middle, unit, block2 } = window.PLACE_KIT;
  const safe = (name, fn) => { try { fn(); } catch (e) { console.error('hotels.js: ' + name, e); } }; // one bad model must not stop the game
  const disc = (c, r, n = 48) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * Math.PI * 2) * r, c[1] + Math.sin(i / n * Math.PI * 2) * r]);
  const fan = (m, l, y, hex) => { const v = l.map(p => new THREE.Vector2(p[0], p[1])); for (const f of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, b, c] = f.map(i => [l[i][0], y, l[i][1]]); m.quad(a, b, c, c, hex); } };
  const ringBand = (m, c, r0, r1, y, hex, n = 48) => { const a = disc(c, r0, n), b = disc(c, r1, n); a.forEach((p, i) => { const j = (i + 1) % n; m.quad([p[0], y, p[1]], [a[j][0], y, a[j][1]], [b[j][0], y, b[j][1]], [b[i][0], y, b[i][1]], hex); }); };
  const GLASS = 0x3c6a78, DARK = 0x24343d, RAILG = 0x8fc3c4;
  /* a wall between two ground points: W(s, y, out), s in metres along it; q draws a rectangle on it */
  function wall(m, p, q, c, base) {
    const [tx, tz, L] = unit(p, q); let nx = -tz, nz = tx;
    if ((p[0] + q[0] - 2 * c[0]) * nx + (p[1] + q[1] - 2 * c[1]) * nz < 0) { nx = -nx; nz = -nz; }
    const W = (s, y, o = 0) => [p[0] + tx * s + nx * o, base + y, p[1] + tz * s + nz * o];
    const rect = (s0, s1, a, b, o, hex) => m.quad(W(s0, a, o), W(s1, a, o), W(s1, b, o), W(s0, b, o), hex);
    const slab = (s0, s1, y, d, hex, o0 = 0) => { m.quad(W(s0, y, o0), W(s1, y, o0), W(s1, y, d), W(s0, y, d), hex); rect(s0, s1, y - .28, y, d, hex); m.quad(W(s0, y - .28, o0), W(s0, y - .28, d), W(s0, y, d), W(s0, y, o0), hex); m.quad(W(s1, y - .28, o0), W(s1, y - .28, d), W(s1, y, d), W(s1, y, o0), hex); };
    const balcony = (s0, s1, y, d) => { rect(s0, s1, y + .1, y + 2.7, .05, GLASS); slab(s0, s1, y, d, 0xe6e3da); rect(s0, s1, y + .05, y + 1.05, d, RAILG); for (let s = s0 + 4; s < s1 - 1; s += 4) rect(s - .08, s + .08, y, y + 2.8, .4, 0xdedbd2); };
    return { L, W, rect, slab, balcony, n: [nx, nz], ry: Math.atan2(nx, nz) };
  }
  const sign = (g, w, s, y, o, W, H, text, sub, bg, fg) => { const p = w.W(s, y, o); label(g, text, sub, W, H, p[0], p[1], p[2], w.ry, bg, fg); };
  const ringOf = l => l.forEach((p, i) => block2(p, l[(i + 1) % l.length]));

  /* ============ Leonardo Plaza: 14 floors, 49.9 m (both mapped); brick and cream halves, cream end walls under curved canopies ============ */
  if (S.leonardo) safe('leonardo', () => {
    const l = pts(S.leonardo).slice(0, 4), c = middle(l), g = group(c[0], c[1], 5000), base = Math.min(...l.map(p => y0(...p))), m = painter();
    const N = 13, F0 = 4.6, F = 3.1, H = F0 + N * F, CREAM = 0xdccdb0, BRICK = 0xa8573c;
    fan(m, l, base + H, 0xbab6ac); ringOf(l);
    const ends = [];
    l.forEach((p, i) => {
      const q = l[(i + 1) % 4], long = unit(p, q)[2] > 35;
      if (long) return;
      const w = wall(m, p, q, c, base), L = w.L; ends.push(w);
      // two cream panels with thin joints, a dark slot between them, green glass on the two top floors
      w.rect(0, L, -1.5, H - 2 * F, 0, CREAM); w.rect(L * .5 - .7, L * .5 + .7, 0, H - 2 * F, .06, DARK);
      for (let k = 1; k <= N - 2; k++) w.rect(0, L, F0 + k * F - .12, F0 + k * F, .07, 0xa39273);
      w.rect(0, L, H - 2 * F, H + 1.6, 0, 0x4f8f8c); for (let s = 0; s <= L; s += L / 12) w.rect(s - .07, s + .07, H - 2 * F, H + 1.6, .06, 0xcfd8d6); w.rect(0, L, H - F - .1, H - F + .1, .07, 0xcfd8d6);
      // canopy: rises in a curve from the roof and hangs over the end wall
      const n = 10, at = k => { const t = k / n; return [-15 + 19.5 * t, H + .4 + 3.1 * Math.sin(t * Math.PI / 2)]; };
      for (let k = 0; k < n; k++) { const [o0, h0] = at(k), [o1, h1] = at(k + 1); m.quad(w.W(-1.2, h0, o0), w.W(L + 1.2, h0, o0), w.W(L + 1.2, h1, o1), w.W(-1.2, h1, o1), 0xc9cfcf); for (const s of [-1.2, L + 1.2]) m.quad(w.W(s, h0 - .7, o0), w.W(s, h1 - .7, o1), w.W(s, h1, o1), w.W(s, h0, o0), 0xaab2b3); m.quad(w.W(-1.2, h0 - .7, o0), w.W(L + 1.2, h0 - .7, o0), w.W(L + 1.2, h1 - .7, o1), w.W(-1.2, h1 - .7, o1), 0xaab2b3); }
      w.rect(-1.2, L + 1.2, H + 2.8, H + 3.5, 4.5, 0xdfe3e2);
      solid(g, merge([.12, .42, .58, .88].map(s => strut(w.W(L * s, H - F, .1), w.W(L * s, H + 2.9, 3.6), .13, 0xd5dbda))));
    });
    // both long sides run cream, glass slot, brick, balconies, each starting from its own end (the plan is turned by 180 degrees)
    for (const [p, q] of [[l[0], l[3]], [l[2], l[1]]]) {
      const w = wall(m, p, q, c, base), L = w.L, a = L * .42, b = L * .48, d = L * .85;
      w.rect(0, a, -1.5, H, 0, CREAM); w.rect(a, b, -1.5, H, 0, 0x3f7272); w.rect(b, L, -1.5, H + 1.2, 0, BRICK); w.rect(b, d, H, H + 3.2, .02, BRICK);
      w.rect(1, L - 1, .3, 3.9, .08, GLASS); w.slab(L * .3, L * .7, 4.3, 4.5, 0xd9d6cd);
      for (let k = 0; k < N; k++) {
        const y = F0 + k * F;
        w.rect(0, a, y - .1, y, .06, 0xa39273); w.rect(a, b, y - .1, y + .1, .06, 0xc4d2cf);
        for (let s = 1.2, n = Math.floor((a - 1.6) / 3.4); n > 0; n--, s += 3.4) { w.rect(s, s + 2.2, y + .7, y + 2.6, .06, GLASS); w.rect(s + 1.05, s + 1.15, y + .7, y + 2.6, .1, 0xe8e2d2); }
        for (let s = b + .8, n = Math.floor((d - b - .8) / 3.2); n > 0; n--, s += 3.2) { w.rect(s, s + 2.1, y + .6, y + 2.6, .06, 0x4f7f8c); w.rect(s - .25, s + 2.35, y + .35, y + .6, .1, 0xc98468); }
        if (k < N - 1) w.balcony(d, L - .3, y, 1.7);
      }
      sign(g, w, (b + d) / 2, H + 1.9, .2, (d - b) * .92, 2.2, 'Leonardo', '', '#a8573c', '#ffe9e4');
    }
    const se = ends.sort((p, q) => q.W(0, 0)[2] - p.W(0, 0)[2])[0]; // the south-east end carries the Hebrew name
    sign(g, se, se.L * .24, H - 3.9 * F, .15, 8.4, 4.4, 'לאונרדו', 'פלאזה', '#dccdb0', '#c02a35');
    solid(g, merge([[B(7, 2.6, 5), 0xcac6bb, c[0], base + H + 1.3, c[1], .8], [B(3, 1.6, 3), 0xdadad6, c[0] + 7, base + H + .8, c[1] + 6, .8]]));
    // pool and deck on the square side
    const pc = [-2640, 2962], pool = []; for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2, r = 1 + .22 * Math.cos(2 * t + .5); pool.push([pc[0] + Math.cos(t) * 11 * r * .8 - Math.sin(t) * 5 * .6, pc[1] + Math.sin(t) * 5 * r + Math.cos(t) * 6]); }
    const py = y0(...pc); fan(m, pool.map(p => [pc[0] + (p[0] - pc[0]) * 1.4, pc[1] + (p[1] - pc[1]) * 1.4]), py + .3, 0xdcd0b6); fan(m, pool, py + .38, 0x2f9fc4);
    m.mesh(g);
  });

  /* ============ Brown Seaside (West): long 8-floor slab of grey stone with glass balconies, slate wall by the sea ============ */
  if (S.brown) safe('brown', () => {
    const l = pts(S.brown).slice(0, 4), c = middle(l), g = group(c[0], c[1], 3500), base = Math.min(...l.map(p => y0(...p))), m = painter();
    const F0 = 4.2, F = 3.2, N = 7, H = F0 + N * F, STONE = 0xa9a59b, PALE = 0xd9d5ca; // 26.6 m from the 8 mapped floors
    fan(m, l, base + H, 0xc5c2b9); ringOf(l);
    const west = p => p[0];
    l.forEach((p, i) => {
      let q = l[(i + 1) % 4]; if (west(q) < west(p)) [p, q] = [q, p]; // always measured from the sea
      const long = unit(p, q)[2] > 40, w = wall(m, p, q, c, base), L = w.L;
      if (long) {
        w.rect(0, L, -1.5, H, 0, STONE); w.rect(0, L, H, H + 1.5, .1, PALE); w.rect(L * .92, L, -1.5, H, .05, PALE);
        w.rect(0, L * .115, 0, H, .12, 0x3b4146); w.rect(L * .12, L * .155, 0, H, .1, 0x2f7f80);
        w.rect(L * .02, L * .9, .3, 3.6, .15, GLASS); w.slab(L * .3, L * .6, 4, 3.5, PALE);
        for (let k = 0; k < N; k++) {
          const y = F0 + k * F;
          for (let j = 0; j < 24; j += 2) w.rect(L * .16 + ((j * 7 + k * 3) % 24) / 24 * L * .09, L * .16 + ((j * 7 + k * 3) % 24) / 24 * L * .09 + 1.1, y + (j % 3) * .9, y + (j % 3) * .9 + .5, .04, j % 4 ? 0x9b978d : 0xb7b3a8);
          for (const s of [.195, .685]) w.rect(L * s, L * s + 1.2, y + .9, y + 2.3, .08, DARK);
          w.balcony(L * .255, L * .64, y, 1.5); w.balcony(L * .735, L * .915, y, 1.5);
          w.rect(L * .12, L * .155, y - .08, y + .08, .16, 0xbcc9c8);
        }
        sign(g, w, L * .058, H - 5.4, .22, L * .1, 5, 'BROWN', 'SEASIDE · מלון בראון', '#3b4146', '#f1f1ee');
      } else if (Math.min(p[0], q[0]) < c[0] - 25) { // sea front: glass and white balconies across the whole width
        w.rect(0, L, -1.5, H, 0, PALE); w.rect(.6, L - .6, .3, 3.8, .1, GLASS); w.rect(0, L, H, H + 1.5, .1, PALE);
        for (let k = 0; k < N; k++) w.balcony(.5, L - .5, F0 + k * F, 3);
        w.slab(-1, L + 1, H + .3, 3.4, PALE);
      } else { w.rect(0, L, -1.5, H + 1.5, 0, PALE); w.rect(L * .46, L * .54, 0, H, .06, 0xbdb9ae); }
    });
    solid(g, merge([[B(1, 3.4, 1), 0x9a9c9c, c[0] - 4, base + H + 2.4, c[1]], [B(1, 3.4, 1), 0x9a9c9c, c[0] - 1, base + H + 2.4, c[1]], [B(9, 2.2, 6), 0xcfccc3, c[0] + 12, base + H + 1.1, c[1] + 3, -.29]]));
    m.mesh(g);
  });

  /* ============ Beit HaLochem: low white-panelled wings, louvres and green glass, taller sports hall and pool hall ============ */
  if (S.lochem) safe('lochem', () => {
    const l = pts(S.lochem), c = middle(l), g = group(c[0], c[1], 2200), base = Math.max(...l.map(p => y0(...p))), m = painter(), WHITE = 0xe9e9e6, GREY = 0xb3b8ba;
    const mass = (ring, H, roof, glassy) => {
      fan(m, ring, base + H, roof);
      for (const e of outline(ring)) {
        const P = (s, y, o = 0) => [e.p[0] + e.tx * s + e.nx * o, base + y, e.p[1] + e.tz * s + e.nz * o], R = (a, b, y, t, o, hex) => m.quad(P(a, y, o), P(b, y, o), P(b, t, o), P(a, t, o), hex);
        R(0, e.L, -2, H + .9, 0, WHITE); R(0, e.L, H + .65, H + .9, .06, GREY);
        for (let s = 1.5; s < e.L; s += 1.5) R(s - .03, s + .03, 0, H, .03, 0xc9cbca);
        if (e.L < 7) continue;
        const k = Math.floor(rnd(e.p[0], e.p[1]) * 3), a = e.L * .12, b = e.L * .88;
        if (!glassy) { if (k) for (let s = a; s < b; s += .55) R(s, s + .22, .6, H - .8, .22, 0x9ea4a7); continue; }
        if (k === 0) { R(a, e.L * .5, .4, 3.4, .08, GLASS); for (let s = e.L * .56; s < b; s += .55) R(s, s + .22, .5, H - .6, .22, 0x9ea4a7); R(a, e.L * .5, 4.4, 7, .08, GLASS); }
        else { R(a, b, .4, H - 1, .08, 0x37645f); for (let s = a; s <= b; s += 1.6) R(s - .05, s + .05, .4, H - 1, .14, 0x20282c); R(a, b, 3.8, 4.1, .16, 0xd8d9d6); }
      }
    };
    mass(l, 7.8, 0xcfcfca, true); ringOf(l);
    const px = (X, Y) => [-2734 + (X - 605) * .424, 3073 + (Y - 454) * .424], inset = (ring, k = .93) => { const o = middle(ring); return ring.map(p => [o[0] + (p[0] - o[0]) * k, o[1] + (p[1] - o[1]) * k]); };
    mass(inset([px(480, 392), px(572, 412), px(545, 500), px(452, 480)]), 11.4, 0xd8d8d4, false); // sports hall
    mass(inset([px(452, 500), px(540, 525), px(522, 592), px(435, 572)]), 10.2, 0xf6f6f4, false); // pool hall
    // roof terrace of the east wing, as in the photos: timber deck, planters, white parasols
    const t = middle([px(608, 412), px(640, 425), px(605, 530), px(570, 520)]), ty = base + 7.95, th = .27, T = (a, b) => [t[0] + Math.cos(th) * a - Math.sin(th) * b, t[1] + Math.sin(th) * a + Math.cos(th) * b];
    const deck = [T(-5, -12), T(5, -12), T(5, 12), T(-5, 12)]; if (deck.every(p => inPolygon(p[0], p[1], l))) {
      fan(m, deck, ty, 0x7a5f49); const o = [];
      for (let i = -1; i <= 1; i++) { const p = T(0, i * 7.5); o.push([Cy(.05, .05, 2.6), 0xdedede, p[0], ty + 1.3, p[1]], [new THREE.ConeGeometry(2.1, .7, 8), 0xf4f3ee, p[0], ty + 2.6, p[1]], [B(1.8, .5, .9), 0x24406e, p[0] + 1.8, ty + .35, p[1], th]); const q = T(-3.8, i * 7.5); o.push([B(1.2, .7, 5), 0xa9a69e, q[0], ty + .35, q[1], -th], [B(.9, .5, 4.6), 0x5b7a43, q[0], ty + .9, q[1], -th]); }
      solid(g, merge(o));
    }
    // blue sports courts, lawn and shade sails; their exact spot in the grounds is an estimate
    const site = [[-2708, 3132], [-2832, 3040]], court = (o, a) => { const y = y0(...o), Q = (u, v) => [o[0] + Math.cos(a) * u - Math.sin(a) * v, y + .34, o[1] + Math.sin(a) * u + Math.cos(a) * v], R = (u0, v0, u1, v1, h, hex) => m.quad(...[[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const p = Q(u, v); p[1] += h; return p; }), hex);
      R(-9, -17, 9, 17, 0, 0x2b6a55); R(-5.5, -11.9, 5.5, 11.9, .04, 0x2358b0); for (const u of [-5.5, -4.1, 4.1, 5.5]) R(u - .06, -11.9, u + .06, 11.9, .08, 0xf4f4f4); for (const v of [-11.9, -6.4, 6.4, 11.9]) R(-5.5, v - .06, 5.5, v + .06, .08, 0xf4f4f4);
      const o2 = [strut(Q(-6, 0), Q(-6, 0).map((v, i) => i === 1 ? v + 1.1 : v), .06, 0x333333), strut(Q(6, 0), Q(6, 0).map((v, i) => i === 1 ? v + 1.1 : v), .06, 0x333333)]; for (const h of [.4, .7, 1]) o2.push(strut(Q(-6, 0).map((v, i) => i === 1 ? v + h : v), Q(6, 0).map((v, i) => i === 1 ? v + h : v), .025, 0xf2f2f2));
      for (const u of [-9, 9]) for (let v = -17; v <= 17; v += 4.25) { const p = Q(u, v), q = [p[0], p[1] + 3.6, p[2]]; o2.push(strut(p, q, .05, 0x3a4246)); } for (const u of [-9, 9]) for (const h of [1.8, 3.6]) { const p = Q(u, -17), q = Q(u, 17); p[1] += h; q[1] += h; o2.push(strut(p, q, .035, 0x3a4246)); }
      solid(g, merge(o2)); };
    court(site[0], -.35);
    const lawn = disc(site[1], 9, 24), ly = y0(...site[1]); fan(m, lawn, ly + .3, 0x4c8433);
    for (const [dx, dz] of [[-3, -2], [4, 3]]) { const p = [[-3.5, 3.2, -3], [3.5, 4.4, -3], [3.5, 3.2, 3], [-3.5, 4.4, 3]].map(q => [site[1][0] + dx + q[0], ly + q[1], site[1][1] + dz + q[2]]); m.quad(p[0], p[1], p[2], p[3], 0x24303c); solid(g, merge(p.map(q => strut([q[0], ly, q[2]], q, .09, 0xe2e4e4)))); }
    m.mesh(g);
    const near = outline(l).filter(e => e.L > 12).sort((a, b) => Math.hypot(a.p[0] + 2745, a.p[1] - 3010) - Math.hypot(b.p[0] + 2745, b.p[1] - 3010))[0];
    if (near) { const s = near.L / 2; label(g, 'בית הלוחם אשדוד', 'ארגון נכי צה"ל', 10, 2, near.p[0] + near.tx * s + near.nx * .4, base + 6.4, near.p[1] + near.tz * s + near.nz * .4, Math.atan2(near.nx, near.nz), '#e9e9e6', '#1d3c66'); }
  });

  /* ============ five squares ============ */
  const bed = (...hex) => merge([[Ico(.42), 0x3f6e2f, 0, .2], [Ico(.36), 0x4a7c36, .4, .18, .25], ...Array.from({ length: 9 }, (_, i) => [Ico(.13), hex[i % hex.length], Math.cos(i * 2.4) * (.15 + i * .06), .5 - i * .02, Math.sin(i * 2.4) * (.15 + i * .06)])]);
  const plant = (g, geo, y, list, s = 1) => many(g, geo, list, (d, p, i) => { d.position.y = y; d.rotation.y = i * 1.9; d.scale.setScalar(s * (.9 + (i % 4) * .1)); });
  const inRing = (c, r0, r1, step, keep = () => true) => { const o = []; for (let r = r0; r <= r1; r += step) { const n = Math.round(Math.PI * 2 * r / step); for (let i = 0; i < n; i++) { const t = (i + (r * 7 % 1)) / n * Math.PI * 2, p = [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]; if (keep(p, t, r)) o.push(p); } } return o; };
  const island = (g, m, c, r, y, top) => { // black and white kerb, as on all five photos
    fan(m, disc(c, r), y, top); const n = Math.max(16, Math.round(r * 5 / 2) * 2), list = Array.from({ length: n }, (_, i) => { const t = (i + .5) / n * Math.PI * 2; return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, -t - Math.PI / 2]; });
    for (const k of [0, 1]) many(g, merge([[B(Math.PI * 2 * r / n + .05, .7, .3), k ? 0x2e3032 : 0xf0efeb, 0, 0]]), list.filter((_, i) => i % 2 === k), (d, p) => { d.position.y = y - .28; d.rotation.y = p[2]; });
  };
  const stone = (g, text, sub, x, z, y, a, w = 3.6, hex = 0xd9cfb8) => { solid(g, merge([[B(w, 1.1, .5), hex, x, y + .55, z, a]])); const n = [Math.sin(a), Math.cos(a)]; for (const s of [1, -1]) label(g, text, sub, w * .94, 1, x + n[0] * .28 * s, y + .57, z + n[1] * .28 * s, a + (s < 0 ? Math.PI : 0), '#' + hex.toString(16), '#33291c'); };
  Object.assign(window.PLACE_KIT, { wall, fan, disc, sign, ringOf, stone, plant, bed });
  const [spiral, ramon, workers, masons, artSq] = S.squares || [];
  const start = ([x, z, r], far) => ({ c: [x, z], r, g: group(x, z, far), y: y0(x, z) + .5, m: painter() });

  if (spiral) safe('spiral square', () => { // "Spiral Gesture" by Israel Hadany: a ladder-like ribbon on three tapering legs
    const { c, r, g, y, m } = start(spiral, 1800), GOLD = 0xab9358, o = [];
    island(g, m, c, r, y, 0x9c9a95); m.mesh(g);
    const at = (t, k = 0) => { const a = Math.PI * (.3 + 3.15 * t), R = 6.4 - 4.3 * t + k, u = Math.cos(a) * R, v = Math.sin(a) * R; return [c[0] + u, y + 9.3 + v * .72 - 1.2 * t, c[1] + v * .62]; };
    const n = 72; for (let i = 0; i < n; i++) { for (const k of [-.42, .42]) o.push(strut(at(i / n, k), at((i + 1) / n, k), .13, GOLD)); if (i % 1 === 0) o.push(strut(at(i / n, -.42), at(i / n, .42), .05, 0x8a7543)); }
    for (const [t, dx, dz] of [[.24, -1, 1.6], [.42, 1.2, -2.6], [.98, 2.4, 1.8]]) { const top = at(t), foot = [top[0] + dx, y - .3, top[2] + dz], N = 9; for (let i = 0; i < N; i++) { const p = k => { const s = k / N, bend = Math.sin(s * Math.PI) * .7; return [foot[0] + (top[0] - foot[0]) * s * s + bend * Math.sign(-dx) * .5, foot[1] + (top[1] - foot[1]) * s, foot[2] + (top[2] - foot[2]) * s * s]; }; o.push(strut(p(i), p(i + 1), .72 - .055 * i, GOLD)); } block2([foot[0] - .8, foot[2]], [foot[0] + .8, foot[2]]); }
    solid(g, merge(o));
    plant(g, bed(0xc4304a, 0xf3f0ec, 0xe26d8a), y, inRing(c, 9.2, 12.4, 1.05, (p, t) => Math.sin(t) > -.2));
    solid(g, merge(Array.from({ length: 6 }, (_, i) => { const t = i / 6 * Math.PI * 2 + .3; return [Cy(.05, .06, 5), 0xd9dadb, c[0] + Math.cos(t) * 8.3, y + 2.5, c[1] + Math.sin(t) * 8.3]; })));
    for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2 + .3; for (const s of [0, Math.PI]) label(g, 'אשדוד', 'ASHDOD', 1.1, 2.6, c[0] + Math.cos(t) * 8.3 + .62, y + 3.5, c[1] + Math.sin(t) * 8.3 + (s ? -.03 : .03), s, '#f7f7f5', '#1b4f9c'); }
    stone(g, 'כיכר הספירלה', 'ישראל הדני', c[0], c[1] + 8, y, 0);
  });

  if (ramon) safe('Ilan Ramon square', () => { // raised square with a wide staircase and the 1998 stainless steel spike
    const { c, r, g, y, m } = start(ramon, 5000), H = 3.2, WALL = 0xd9b98f, at = (dx, dz) => [c[0] + dx, c[1] + dz];
    const q = [at(-5, -25), at(25, -6), at(8, 18), at(-22, 6)], P = (p, h) => [p[0], y + h, p[1]], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    island(g, m, c, r, y, 0x5b8f3c); fan(m, q, y + H, 0xd8c7a6); ringOf(q);
    q.forEach((p, i) => { const e = q[(i + 1) % 4]; m.quad(P(p, -.5), P(e, -.5), P(e, H), P(p, H), WALL); if (i !== 2) { m.quad(P(p, H), P(e, H), P(e, H + 1.05), P(p, H + 1.05), 0x9cc4b8); solid(g, merge([strut(P(p, H + 1.08), P(e, H + 1.08), .05, 0xd4d8d8)])); } });
    const s0 = mix(q[2], q[3], .12), s1 = mix(q[2], q[3], .88), [tx, tz] = unit(s0, s1); let nx = -tz, nz = tx; if (nx * (s0[0] - c[0]) + nz * (s0[1] - c[1]) < 0) { nx = -nx; nz = -nz; }
    const st = 18, dep = .52; for (let i = 0; i < st; i++) { const h1 = H * (1 - i / st), h0 = H * (1 - (i + 1) / st), O = (p, d, h) => [p[0] + nx * d * dep, y + h, p[1] + nz * d * dep]; m.quad(O(s0, i, h1), O(s1, i, h1), O(s1, i + 1, h1), O(s0, i + 1, h1), 0xe0c9a2); m.quad(O(s0, i + 1, h0), O(s1, i + 1, h0), O(s1, i + 1, h1), O(s0, i + 1, h1), 0xbda47c); }
    for (const p of [s0, s1]) { const f = [p[0] + nx * st * dep, p[1] + nz * st * dep]; m.quad(P(p, 0), P(f, -.2), P(f, .7), P(p, H + .9), WALL); }
    m.mesh(g);
    const e = at(-6.4, 10.3), spike = merge([[new THREE.CylinderGeometry(.04, 1.25, 28, 28), 0xc3c8cb, e[0], y + H + 14, e[1]], ...[6, 12, 18].map(h => [new THREE.CylinderGeometry(1.25 - h * .0432 + .012, 1.25 - h * .0432 + .014, .06, 28), 0x8d9499, e[0], y + H + h, e[1]]), [Cy(1.7, 1.8, .3, 28), 0xa9a08e, e[0], y + H + .15, e[1]]]);
    solid(g, spike);
    many(g, PROTO.palm, [[-14, -4], [-9, -14], [4, -17], [14, -9], [16, 0]].map(p => at(...p)), (d, p, i) => { d.position.y = y + H; d.rotation.y = i * 2; d.scale.setScalar(.8); });
    many(g, PROTO.palm, [[-23, -12], [18, -21], [22, 13], [-20, 17]].map(p => at(...p)), (d, p, i) => { d.position.y = y; d.rotation.y = i * 2 + 1; d.scale.setScalar(.95); });
    const f = [(s0[0] + s1[0]) / 2 + nx * 11.5, (s0[1] + s1[1]) / 2 + nz * 11.5]; stone(g, 'כיכר אילן רמון', 'השפיץ', f[0] + tx * 13, f[1] + tz * 13, y, Math.atan2(nx, nz));
  });

  if (workers) safe('Workers square', () => { // old olive tree, boulders, black openwork sculpture, hedge
    const { c, r, g, y, m } = start(workers, 1200), o = [];
    island(g, m, c, r, y, 0x77736c); fan(m, disc(c, r - 1.1), y + .12, 0x4f9a37); m.mesh(g);
    plant(g, bed(0x6fa050, 0x8d5fb0), y, inRing(c, r - 1.25, r - 1.2, .8), .95);
    many(g, PROTO.olive, [[c[0] + 1.2, c[1]]], d => { d.position.y = y; d.scale.setScalar(1.6); });
    for (const [a, b, s] of [[-1.6, 1.4, .8], [-.4, 2.3, .6], [2.6, 1.9, .75], [3.4, -1.2, .7], [.2, -2.4, .65]]) o.push([Ico(s, 1), 0xcfa679, c[0] + a, y + s * .45, c[1] + b]);
    const p = [c[0] - 3.1, c[1] + 1.2]; o.push([B(1.1, 1, 1.1), 0xe5e0d3, p[0], y + .5, p[1]]);
    for (const s of [-1, 1]) for (const k of [.35, .7, 1]) { let last = [p[0], y + 1, p[1]]; for (let i = 1; i <= 8; i++) { const t = i / 8, q = [p[0] + s * Math.sin(t * Math.PI) * k * .95, y + 1 + t * 2.7, p[1] + Math.sin(t * 6) * .12]; o.push(strut(last, q, .06, 0x1f2123)); last = q; } }
    solid(g, merge(o)); block2([p[0] - .6, p[1]], [p[0] + .6, p[1]]); block2([c[0] + .7, c[1]], [c[0] + 1.7, c[1]]);
    stone(g, 'כיכר הפועלים', 'ע"ש יהודה בן־הרוש', c[0] + 1.2, c[1] + 4.2, y + .1, 0, 2.8);
  });

  if (masons) safe('Freemasons square', () => { // two olives over pink and white flowers, a white tablet
    const { c, r, g, y, m } = start(masons, 1000);
    island(g, m, c, r, y, 0xa8644c); fan(m, disc(c, r - .8), y + .06, 0x5a4632); m.mesh(g);
    plant(g, bed(0xd92f6f, 0xc2274f), y, inRing(c, .9, r - 1, .75, p => p[1] <= c[1] + .6 || p[0] < c[0]), .8); plant(g, bed(0xf6f4f0, 0xffffff), y, inRing(c, .9, r - 1, .75, p => p[1] > c[1] + .6 && p[0] >= c[0]), .8);
    many(g, PROTO.olive, [[c[0] - 1.7, c[1] - .3], [c[0] + 1.7, c[1] - .3]], (d, p, i) => { d.position.y = y; d.rotation.y = i * 2; d.scale.setScalar(1.05); });
    solid(g, merge([[B(1.1, 1.5, .25), 0xf0eee8, c[0], y + .8, c[1] + 1.1], ...[-1, 1].flatMap(s => [strut([c[0], y + 1.42, c[1] + 1.26], [c[0] + s * .3, y + .9, c[1] + 1.26], .025, 0x2a2a2a), strut([c[0], y + .82, c[1] + 1.26], [c[0] + s * .3, y + 1.08, c[1] + 1.26], .025, 0x2a2a2a)])]));
    label(g, 'הבונים החופשיים', '', 1, .32, c[0], y + .52, c[1] + 1.25, 0, '#f0eee8', '#2a2a2a'); block2([c[0] - 2, c[1]], [c[0] + 2, c[1]]);
  });

  if (artSq) safe('Art square', () => { // white open cylinder among red flowers and pale blue mosaic curves
    const { c, r, g, y, m } = start(artSq, 1500), o = [], W = 0xf4f5f4, k = [c[0] + 1.5, c[1] - 1.5];
    island(g, m, c, r, y, 0xc9b99a); fan(m, disc(c, r - 1.1), y + .08, 0x5a4632);
    const wave = t => .9 + .38 * Math.sin(t * 2 + .6), blue = p => { const dx = p[0] - k[0], dz = p[1] - k[1], d = Math.hypot(dx, dz); return d < 3.7 || Math.abs(d - 4.9 * wave(Math.atan2(dz, dx))) < 1.05; };
    fan(m, disc(k, 3.6), y + .3, 0xa9d8e6); ringBand(m, k, 3.6, 3.95, y + .42, 0xf2efe6);
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, b = (i + 1) / 60 * Math.PI * 2, P = (t, d) => { const R = Math.min(4.9 * wave(t) + d, 7.2); return [k[0] + Math.cos(t) * R, y + .26, k[1] + Math.sin(t) * R]; }; const q = [P(a, -.9), P(b, -.9), P(b, .9), P(a, .9)]; if (q.every(p => Math.hypot(p[0] - c[0], p[2] - c[1]) < r - 1.1)) m.quad(...q, 0xa9d8e6); }
    m.mesh(g);
    plant(g, bed(0xd0202c, 0xe0353a, 0xb81524), y, inRing(c, .6, r - 1.4, .95, p => !blue(p)), 1);
    const R = 2.5, H = 6.4, n = 10, ang = i => i / n * Math.PI * 2, C = (i, h) => [k[0] + Math.cos(ang(i)) * R, y + h, k[1] + Math.sin(ang(i)) * R];
    for (let i = 0; i < n; i++) o.push(strut(C(i, .3), C(i, H), .13, W)); for (let i = 0; i < 40; i++) for (const h of [.4, H]) o.push(strut(C(i / 4, h), C((i + 1) / 4, h), .16, W));
    for (const [i, h] of [[0, 1.8], [1, 3], [2, 4.2], [4, 2.4], [5, 5], [7, 3.6]]) { const p = C(i, h); o.push(strut(p, [k[0] + .4, p[1], k[1]], .08, W)); } o.push(strut([k[0] + .4, y + .3, k[1]], [k[0] + .4, y + 5.2, k[1]], .14, W));
    solid(g, merge(o)); for (let i = 0; i < n; i += 2) { const a = C(i, 0), b = C(i + 2, 0); block2([a[0], a[2]], [b[0], b[2]]); }
    stone(g, 'כיכר האמנות', 'ע"ש אבשלום', c[0] - 3, c[1] + r - 1.9, y, 0, 3);
  });
})();
