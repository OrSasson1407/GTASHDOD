'use strict';
/* School fronts, Ashdod port and the entrances to the town (data: tools/gates.py). Containers, guard rails and school gates are solid (through the same wall grid as
   the buildings); the rest has no collision.
   Looks follow street and air views that were looked at (nothing copied). Read by eye: container rows, car lots, berths. */
(() => {
  const S = M.places || {}; if (!S.port || !window.PLACE_KIT) return;
  const { pts, group, solid, many, strut, painter, middle, fan, block2, ringOf } = window.PLACE_KIT;
  const safe = (n, f) => { try { f(); } catch (e) { console.error('gates.js: ' + n, e); } };
  const y0 = (x, z) => Math.max(0, surfaceY(x, z));
  const cells = (list, size, far, fn) => { const by = new Map(); for (const p of list) { const k = Math.floor(p[0] / size) + ',' + Math.floor(p[1] / size); if (!by.has(k)) by.set(k, []); by.get(k).push(p); } for (const l of by.values()) { const x = l.reduce((a, p) => a + p[0], 0) / l.length, z = l.reduce((a, p) => a + p[1], 0) / l.length; fn(group(x, z, far), l); } };
  const turn = (d, p) => { d.rotation.y = p[2]; }, aim = (d, p) => { d.rotation.y = -p[2]; };

  /* many small signs in a few pictures; the picture is painted by draw(ctx, w, h) */
  const sheets = new Map(), CW = 512, CH = 192;
  function board(g, x, y, z, n, w, h, draw) {
    let s = sheets.get('open'); if (!s || s.n >= 20) { const c = canvas(1024, 2048); s = { c, k: c.getContext('2d'), n: 0, by: new Map() }; sheets.set('open', s); sheets.set(sheets.size, s); }
    const i = s.n++, u = (i % 2) * CW, v = (i >> 1) * CH, k = s.k; k.save(); k.beginPath(); k.rect(u, v, CW, CH); k.clip(); k.translate(u, v); k.textAlign = 'center'; k.textBaseline = 'middle'; draw(k); k.restore();
    const rx = n[1] * w / 2, rz = -n[0] * w / 2, t = s.by.get(g) || s.by.set(g, { pos: [], uv: [] }).get(g), u0 = u / 1024, u1 = (u + CW) / 1024, v1 = 1 - v / 2048, v0 = 1 - (v + CH) / 2048;
    const A = [x - rx, y, z - rz], B_ = [x + rx, y, z + rz], C = [x + rx, y + h, z + rz], D = [x - rx, y + h, z - rz];
    for (const [e, a, b] of [[A, u0, v0], [B_, u1, v0], [C, u1, v1], [A, u0, v0], [C, u1, v1], [D, u0, v1]]) { t.pos.push(...e); t.uv.push(a, b); }
  }
  const flush = () => { for (const s of new Set(sheets.values())) { const mat = new THREE.MeshBasicMaterial({ map: texture(s.c, true) }); for (const [g, t] of s.by) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(t.uv, 2)); g.add(new THREE.Mesh(geo, mat)); } } };
  const plain = (text, sub, bg, fg) => k => { k.fillStyle = bg; k.fillRect(0, 0, CW, CH); k.fillStyle = fg; k.direction = 'rtl'; k.font = `bold ${sub ? 84 : 100}px Segoe UI, Arial`; k.fillText(text, 256, sub ? 72 : 102, 480); if (sub) { k.direction = 'ltr'; k.font = '600 44px Arial'; k.fillText(sub, 256, 150, 480); } };
  const road = ([he, en, ref, town]) => k => { k.fillStyle = '#fff'; k.fillRect(0, 0, CW, CH); k.fillStyle = town ? '#1c4f9c' : '#0c6b3f'; k.fillRect(6, 6, CW - 12, CH - 12); k.fillStyle = '#fff'; const c = ref ? 300 : 256, w = ref ? 390 : 470; k.direction = 'rtl'; k.font = 'bold 72px Segoe UI, Arial'; k.fillText(he, c, 62, w); k.direction = 'ltr'; k.font = '600 40px Arial'; k.fillText(en, c, 118, w);
    k.beginPath(); k.moveTo(c - 26, 146); k.lineTo(c + 26, 146); k.lineTo(c, 176); k.fill(); if (ref) { k.fillStyle = '#c62828'; k.fillRect(22, 56, 76, 76); k.strokeStyle = '#fff'; k.lineWidth = 5; k.strokeRect(22, 56, 76, 76); k.fillStyle = '#fff'; k.font = 'bold 48px Arial'; k.fillText(ref, 60, 97); } };

  const P = S.port, BLUE = 0x2a5fa8, WHITE = 0xeceeec, GREY = 0x9aa0a3;

  /* ---------- what stops a car or a person ---------- */
  safe('collisions', () => {
    const box = (x, z, tx, tz, a, b) => ringOf([[-a, -b], [a, -b], [a, b], [-a, b]].map(([s, d]) => [x + tx * s - tz * d, z + tz * s + tx * d]));
    for (const [x, z, ry] of P.stacks) box(x, z, Math.cos(ry), -Math.sin(ry), 6.1, 3.97);
    // a rail piece that would reach into some lane, or under a bridge deck, stays without collision
    for (const [x, z, ry] of S.entry.rails) { const c = Math.cos(ry) * 2.02, s = -Math.sin(ry) * 2.02, a = [x - c, z - s], b = [x + c, z + s]; if (![a, [x, z], b].some(p => onRoad(p[0], p[1], .5))) block2(a, b); }
    for (const [x, z, nx, nz] of S.school.gates) { box(x, z, nz, -nx, 3, .3); box(x + nz * 4.5 - nx * 1.3, z - nx * 4.5 - nz * 1.3, nz, -nx, 1.15, 1.05); } // pillars with the closed gate, and the guard hut
  });

  /* ---------- quay cranes: the long boom reaches over the water ---------- */
  safe('cranes', () => {
    const sts = (body, tip) => merge([
      ...[-14, 14].flatMap(x => [-9, 9].flatMap(z => [[B(1.7, 41, 1.7), body, x, 20.5, z], [B(4.5, 1.6, 2.4), 0x333a40, x, .8, z]])), ...[-14, 14].map(x => [B(1.4, 1.8, 18), body, x, 13, 0]), ...[-9, 9].map(z => [B(28, 1.8, 1.4), body, 0, 13, z]),
      [B(30, 2, 2), body, 0, 41, -9], [B(30, 2, 2), body, 0, 41, 9], [B(2, 2, 18), body, 14, 41, 0], [B(2, 2, 18), body, -14, 41, 0],
      ...[-3, 3].flatMap(z => [[B(48, 2.3, 1.1), body, -8, 43.5, z], ...[0, 1, 2, 3, 4, 5].map(i => [B(10, 2, 1.1), i % 2 ? tip : WHITE, 21 + i * 10, 43.5, z])]), ...[-30, -10, 20, 45, 70].map(x => [B(.8, .8, 6), body, x, 44.5, 0]),
      strut([14, 42, -8], [12, 67, 0], .7, body), strut([14, 42, 8], [12, 67, 0], .7, body), strut([-13, 42, 0], [12, 67, 0], .5, body), strut([12, 67, 0], [72, 44.5, 0], .3, WHITE), strut([12, 67, 0], [44, 44.5, 0], .3, WHITE), strut([12, 67, 0], [-31, 44.5, 0], .3, WHITE),
      [B(13, 5.5, 8), WHITE, -16, 47.5, 0], [B(3, 3, 2.6), 0x37505c, 24, 40.5, 0], [B(12.2, .8, 2.6), 0xe8c13a, 36, 24, 0], ...[-1, 1].map(z => [B(.12, 18, .12), 0x444a4e, 36, 33.4, z])]);
    const north = P.sts.filter(p => p[1] < -3850), south = P.sts.filter(p => p[1] >= -3850), g = group(-100, -3950, 6000);
    many(g, sts(BLUE, BLUE), north, aim); many(g, sts(0x31518c, 0xc8372d), south, aim);
    many(group(-750, -2920, 5000), merge([[B(9, 2, 9), 0x3a3f44, 0, 1.2, 0], ...[-6, 6].flatMap(x => [-6, 6].map(z => [B(3, .8, 3), 0x3a3f44, x, .4, z])), [B(13, .8, 1), 0x3a3f44, 0, 1.4, 6], [B(13, .8, 1), 0x3a3f44, 0, 1.4, -6], [B(8, 5, 5), 0xe2a52b, -2, 5.6, 0], [B(2.4, 28, 2.4), 0xe2a52b, 1, 18, 0], [B(2.6, 2.6, 2.6), 0x37505c, 3, 17, 1.6],
      strut([3, 9, 1], [38, 45, .4], .45, 0xe2a52b), strut([3, 9, -1], [38, 45, -.4], .45, 0xe2a52b), strut([1, 32, 0], [38, 45, 0], .16, GREY), strut([1, 32, 0], [-5, 7, 0], .3, 0xe2a52b), [B(.14, 26, .14), 0x444a4e, 38, 32, 0], [B(2, 1.6, 2), 0x333a40, 38, 18.5, 0]]), P.mobile, aim);
    many(group(60, -4000, 2600), merge([...[-7, 7].flatMap(x => [-13, 13].flatMap(z => [[B(1, 19, 1), WHITE, x, 10.5, z], [B(3, 1.4, 1), 0x2b2f33, x, .8, z]])), ...[-7, 7].map(x => [B(1.2, 1.8, 28), BLUE, x, 20.6, 0]), ...[-13, 13].map(z => [B(14, 1, 1), WHITE, 0, 5, z]), [B(12, 2, 5), GREY, 0, 21.6, 3], [B(2, 2.2, 2), 0x37505c, 3, 18.2, 7], [B(12.2, .5, 2.4), 0xe8c13a, 0, 15, 3]]), P.yardCranes, () => {});
    many(group(-1915, 189, 1500), merge([...[-3.4, 3.4].flatMap(x => [-4, 4].map(z => [B(.5, 6.5, .5), 0x2f6fb5, x, 3.6, z])), ...[-3.4, 3.4].map(x => [B(.5, .6, 8.6), 0x2f6fb5, x, 7, 0]), [B(7.2, .6, .5), 0x2f6fb5, 0, 7, -4], ...[-2, 2].map(z => [B(6.4, .06, .4), 0xe8c13a, 0, 2.4, z])]), P.lift, () => {});
  });

  /* ---------- containers: blocks three wide, up to four high ---------- */
  safe('containers', () => {
    const C = [0xb0402f, 0x2f5e8c, 0xc9772c, 0x8c3a34, 0xd9d9d4, 0x3f7a4a, 0xa8322a, 0x64707a], types = [0, 1, 2, 3, 4].map(k => merge([0, 1, 2].flatMap(r => { const h = 1 + ((k * 5 + r * 3) % 4), o = []; for (let f = 0; f < h; f++) o.push([B(12.2, 2.52, 2.44), C[(k * 3 + r * 5 + f * 2 + (r * f)) % 8], 0, 1.3 + f * 2.6, (r - 1) * 2.75]); return o; })));
    cells(P.stacks, 420, 2100, (g, l) => types.forEach((geo, k) => many(g, geo, l.filter(p => (Math.abs(Math.round(p[0] * 3 + p[1] * 7)) % 5) === k), turn)));
  });

  /* ---------- lots of new cars ---------- */
  safe('cars', () => {
    const types = [0xe9eaea, 0x33383d, 0x9da2a6, 0x7d2a26, 0x2f4a6e].map(hex => merge([[B(4.3, .75, 1.8), hex, 0, .72], [B(2.3, .6, 1.6), 0x20282d, -.2, 1.38], [B(1.9, .06, 1.5), hex, -.2, 1.7]]));
    const pick = i => i % 10 < 5 ? 0 : i % 10 < 7 ? 1 : i % 10 < 9 ? 2 : 3 + (i / 10 | 0) % 2;
    cells(P.cars, 260, 780, (g, l) => types.forEach((geo, k) => many(g, geo, l.filter((p, i) => pick(i) === k), turn)));
  });

  /* ---------- ships, 100 m long models scaled to their length ---------- */
  safe('ships', () => {
    const slab = (g_, h, y, hex, s = 1) => { const q = [[-50, -6.4], [-47, -7.5], [32, -7.5], [44, -4.6], [51, 0], [44, 4.6], [32, 7.5], [-47, 7.5], [-50, 6.4]].map(p => new THREE.Vector2(p[0], p[1] * s)); g_.push([new THREE.ExtrudeGeometry(new THREE.Shape(q), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), hex, 0, y, 0]); };
    const C = [0xb0402f, 0xa8322a, 0x2f5e8c, 0xc9772c, 0xd9d9d4, 0x3f7a4a], box = [], bulk = [];
    slab(box, 1.6, -.6, 0x8c2f28, 1.01); slab(box, 5.4, 1, 0x1f3348); for (let i = 0; i < 11; i++) if (i !== 2) for (let r = 0; r < 5; r++) { const h = 1 + ((i * 7 + r * 3) % 3), z = (r - 2) * 2.6; for (let f = 0; f < h; f++) box.push([B(6, 1.5, 2.4), C[(i * 5 + r * 3 + f) % 6], -40 + i * 6.9, 7.2 + f * 1.55, z]); }
    box.push([B(5, 15, 13.6), 0xf0f0ea, -26.2, 13.5], [B(5.2, 1.3, 14.4), 0x24323d, -26.1, 19], [B(3, 5, 3.4), 0xc0392b, -33, 14], [B(.5, 8, .5), WHITE, -26, 24], [B(7, .5, 6), GREY, 41, 6.6], [B(.4, 6, .4), WHITE, 43, 9]);
    slab(bulk, 1.6, -.6, 0x7a2a24, 1.01); slab(bulk, 4.6, 1, 0x4a2420); slab(bulk, .15, 5.6, 0x8a4a3a, .97); for (let i = 0; i < 5; i++) { const x = -26 + i * 13.5; bulk.push([B(9.5, 1.3, 8.6), i % 2 ? 0x8f8a7c : 0xa09a8a, x, 6.4]); if (i < 4) bulk.push([B(1.3, 9, 1.3), 0xe4dfc8, x + 6.8, 10], strut([x + 6.8, 13, 0], [x - 2.6, 17, 2.6], .3, 0xe4dfc8)); }
    bulk.push([B(8, 11, 13), 0xf0f0ea, -41, 11.4], [B(8.2, 1.2, 13.8), 0x24323d, -40.8, 15.4], [B(3, 5, 3), 0x2c4d7a, -45, 17.6], [B(.4, 7, .4), WHITE, -40, 20]);
    const g = group(-300, -3400, 5000), put_ = (d, p) => { d.position.y = 0; d.rotation.y = -p[2]; d.scale.setScalar(p[3] / 100); };
    many(g, merge(box), P.ships.filter(p => !p[4]), put_); many(g, merge(bulk), P.ships.filter(p => p[4]), put_);
  });

  /* ---------- gate canopies on columns, booths and raised arms; the lanes stay open ---------- */
  safe('gate', () => {
    const m = painter(), g = group(640, -3400, 1500), parts = [];
    P.roofs.forEach(([flat, col, booth, ry], i) => {
      const l = pts(flat), y = Math.max(...l.map(p => y0(...p))) + 6.2; for (const [h, hex] of [[0, 0xcfd3d4], [1.3, 0xbfc5c7]]) fan(m, l, y + h, hex);
      l.forEach((p, k) => { const q = l[(k + 1) % l.length]; m.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 1.3, q[1]], [p[0], y + 1.3, p[1]], 0x2a5fa8); });
      for (const p of pts(col)) { const b = y0(...p); parts.push([B(.5, y - b + .3, .5), 0xe3e5e4, p[0], (y + b) / 2, p[1]]); }
      for (const p of pts(booth)) { const b = y0(...p); parts.push([B(2, 2.6, 1.5), 0xeceae2, p[0], b + 1.35, p[1], ry], [B(2.04, 1, 1.54), 0x37505c, p[0], b + 1.75, p[1], ry], [B(.3, 1.1, .3), 0xe8c13a, p[0] + Math.cos(ry) * 1.6, b + .55, p[1] - Math.sin(ry) * 1.6], [B(.12, 4, .12), 0xd23a2e, p[0] + Math.cos(ry) * 1.6, b + 3, p[1] - Math.sin(ry) * 1.6]); }
      if (i !== 5 && i !== 3) return;
      const c = middle(l); let best = null; l.forEach((p, k) => { const q = l[(k + 1) % l.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L], a = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], s = (a[0] - c[0]) * n[0] + (a[1] - c[1]) * n[1] < 0 ? -1 : 1; const v = n[0] * s * L; if (!best || v > best.v) best = { v, a, n: [n[0] * s, n[1] * s] }; });
      board(g, best.a[0] + best.n[0] * .3, y - .1, best.a[1] + best.n[1] * .3, best.n, 9, 2.4, plain('נמל אשדוד', 'ASHDOD PORT', '#123f7a', '#ffffff'));
    });
    if (parts.length) solid(g, merge(parts)); m.mesh(g);
    many(group(850, -3370, 1600), PROTO.palm, pts(P.palms), (d, p, i) => { d.scale.setScalar(1.15 + (i % 4) * .12); d.rotation.y = i; });
  });

  /* ---------- raised conveyor gallery and high masts ---------- */
  safe('belt', () => {
    const l = pts(P.belt), g = group(-250, -3500, 3500), o = [], H = 13;
    l.forEach((p, i) => { const q = l[i + 1]; if (!q) return; const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ry = -Math.atan2(q[1] - p[1], q[0] - p[0]); o.push([B(L + 2, 3, 3.4), 0xe4e5e1, (p[0] + q[0]) / 2, H, (p[1] + q[1]) / 2, ry], [B(L + 2, .5, 3.6), 0xb8bcbc, (p[0] + q[0]) / 2, H + 1.6, (p[1] + q[1]) / 2, ry]); if (i) o.push([B(8, 17, 8), 0xd5d6d0, p[0], 8.5, p[1], ry]); });
    for (const p of pts(P.beltLegs)) o.push([B(.7, H, .7), GREY, p[0], H / 2, p[1]]); solid(g, merge(o));
    many(group(100, -3700, 3200), merge([[Cy(.22, .45, 32, 8), 0xaab0b3, 0, 16], [Cy(1.7, 1.7, .5, 10), 0x7c8386, 0, 32], ...[0, 1, 2, 3, 4, 5].map(k => [B(.9, .5, .7), 0xf3efd8, Math.cos(k * 1.047) * 2, 31.8, Math.sin(k * 1.047) * 2, -k * 1.047])]), pts(P.masts), () => {});
  });

  /* ---------- entrances to the town ---------- */
  safe('entrances', () => {
    const E_ = S.entry;
    E_.over.forEach(([x, z, dx, dz, w, both, text]) => {
      const r = [-dz, dx], n = [-dx, -dz], ry = -Math.atan2(r[1], r[0]), o = w / 2 + 1.6, y = y0(x, z), g = group(x, z, 1400), parts = [], a = both ? -o : -w * .3, L = o - a, c = (o + a) / 2, at = s => [x + r[0] * s, z + r[1] * s];
      for (const s of both ? [o, -o] : [o]) { const p = at(s), b = y0(...p); parts.push([B(.45, y + 8.2 - b, .45), GREY, p[0], (y + 8.2 + b) / 2, p[1], ry]); }
      const p = at(c); for (const h of [6.2, 7.9]) parts.push([B(L, .22, .22), GREY, p[0], y + h, p[1], ry]); for (let s = a + .8; s < o; s += 1.6) { const q = at(s); parts.push([B(.12, 1.7, .12), GREY, q[0], y + 7.05, q[1], ry]); } solid(g, merge(parts));
      const W = Math.min(5.8, L / text.length - .3); text.forEach((t, i) => { const q = at(text.length === 1 ? Math.min(o - W / 2 - .5, c) : c + (i - (text.length - 1) / 2) * (W + .3)); board(g, q[0] + n[0] * .3, y + 5.9, q[1] + n[1] * .3, n, W, W * .375, road(t)); });
    });
    E_.hello.forEach(([x, z, dx, dz]) => {
      const n = [-dx, -dz], ry = Math.atan2(n[0], n[1]), g = group(x, z, 900), y = y0(x, z), R = [n[1], -n[0]], at = (s, d) => [x + R[0] * s + n[0] * d, z + R[1] * s + n[1] * d];
      solid(g, merge([[B(9, 2.8, .7), 0xd9c7a0, x, y + 1.2, z, ry], [B(9.5, .3, 1), 0xbca97f, x, y + 2.7, z, ry], [B(10, .7, 2.6), 0xbca97f, ...((q) => [q[0], y - .05, q[1]])(at(0, 1.4)), ry]]));
      const f = at(0, .37); board(g, f[0], y + .55, f[1], n, 5.4, 2.02, plain('ברוכים הבאים לאשדוד', 'Welcome to Ashdod', '#f3ead2', '#1d4f8a'));
      many(g, PROTO.flowers, Array.from({ length: 22 }, (_, i) => at(-4.4 + (i % 11) * .88, .9 + (i > 10 ? 1 : 0))), (d, p, i) => { d.position.y = y + .3; d.rotation.y = i; d.scale.setScalar(1.3); });
      many(g, PROTO.flag, [-6, -7.5, 6, 7.5].map(s => at(s, 0)), d => { d.rotation.y = ry; }); many(g, PROTO.palm, [at(-9.5, -1), at(9.5, -1), at(0, -4)], (d, p, i) => { d.rotation.y = i; });
    });
    cells(E_.rails, 300, 700, (g, l) => many(g, merge([[B(4.05, .32, .06), 0xb9bec0, 0, .62], [B(4.05, .1, .1), 0xa3a9ac, 0, .62], [B(.12, .8, .12), 0x8b9194, 0, .35]]), l, turn));
  });

  /* ---------- school fronts ---------- */
  safe('schools', () => {
    const Q = S.school, BAR = [0x7fa3bd, 0xe9ebea, 0x8d9498], PLINTH = [0xcfc3a8, 0xd8d3c6, 0xbfae8c];
    cells(Q.gates, 500, 700, (g, l) => {
      const parts = []; for (const [x, z, nx, nz, name, i] of l) {
        const ry = Math.atan2(nx, nz), y = y0(x, z), bar = BAR[i % 3], stone = PLINTH[(i >> 1) % 3], at = (s, d) => [x + nz * s + nx * d, z - nx * s + nz * d], add = (geo, hex, s, h, d) => { const p = at(s, d); parts.push([geo, hex, p[0], y + h, p[1], ry]); };
        for (const s of [-2.7, 2.7]) add(B(.6, 3.9, .6), stone, s, 1.65, 0); add(B(6, .3, .5), stone, 0, 3.45, 0);
        for (const h of [.25, 2]) add(B(4.8, .1, .08), bar, 0, h, 0); for (let s = -2.2; s < 2.3; s += .4) add(B(.05, 1.8, .05), bar, s, 1.12, 0);
        add(B(2.3, 2.9, 2.1), 0xe9e4d6, 4.5, 1.15, -1.3); add(B(2.7, .2, 2.5), [0xb8543a, 0x3f6f8a, 0x8d9296][i % 3], 4.5, 2.7, -1.3); add(B(1.3, .9, .06), 0x37505c, 4.5, 1.65, -.22);
        const p = at(0, .3); board(g, p[0], y + 3.62, p[1], [nx, nz], 4.6, 1.72, plain(name || 'בית ספר', '', ['#ffffff', '#1d4f8a', '#f4efe0'][i % 3], ['#1d4f8a', '#ffffff', '#7a3b1e'][i % 3]));
        for (const s of [-2.2, 2.2]) add(B(.1, 1.9, .1), 0x8d9498, s, 4.4, .2);
      } solid(g, merge(parts));
    });
    const hoop = hex => merge([...[-.95, .95].map(x => [Cy(.045, .045, .75, 5), hex, x, .37]), [B(1.7, .08, .08), hex, 0, .84], ...[-1, 1].map(s => [B(.22, .08, .08), hex, s * .9, .79, 0, 0]), [B(1.9, .06, .06), hex, 0, .45]]);
    cells(Q.hoops, 400, 380, (g, l) => [0xf2f3f2, 0x2f62b0].forEach((hex, k) => many(g, hoop(hex), l.filter((p, i) => i % 2 === k), turn)));
    PROTO.eucalypt = merge([[Cy(.2, .36, 6.5), 0xb9ab94, 0, 3.2], [Ico(2, .8), 0x5f7a4a, .4, 7.4], [Ico(1.7, .8), 0x6d8a55, -1.1, 6.4, .6], [Ico(1.5, .9), 0x55703f, 1.3, 6, -.7], [Ico(1.3), 0x6d8a55, 0, 9, .2]]);
    const kinds = [PROTO.ficus, PROTO.eucalypt, PROTO.ficus, PROTO.jacaranda || PROTO.pine];
    cells(pts(Q.trees), 420, 950, (g, l) => kinds.forEach((geo, k) => many(g, geo, l.filter(p => (Math.abs(Math.round(p[0] / 40) + Math.round(p[1] / 40) * 3) % 4) === k), (d, p, i) => { d.scale.setScalar(.85 + (i % 5) * .12); d.rotation.y = i * 1.7; })));
  });
  flush();
})();
