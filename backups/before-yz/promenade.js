'use strict';
/* The seafront walk from the Lachish mouth to the "Igulim". Routes: OpenStreetMap; look: photos on Wikimedia Commons and aerial
   views (looked at, nothing copied). The walk is a raised deck you really stand on (see WALK in world.js). */
(() => {
  if (!(M.places || {}).seafront) return;
  const { group, solid, many, label, strut, painter, middle, unit, block2, wall, fan, disc, sign, ringOf, stone, plant, bed, surface } = window.PLACE_KIT;
  const safe = (n, f) => { try { f(); } catch (e) { console.error('promenade.js: ' + n, e); } };
  const sy = surfaceY, GLASS = 0x3c6a78;
  const street = (x, z, margin) => (roadGrid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []).some(s => { // streets for cars only; footpaths may cross the walk
    if (s.w < 5.5) return false; const dx = s.q[0] - s.p[0], dz = s.q[1] - s.p[1], t = Math.max(0, Math.min(1, ((x - s.p[0]) * dx + (z - s.p[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - s.p[0] - dx * t, z - s.p[1] - dz * t) < s.w / 2 + margin;
  });

  /* ---------- the raised walk ---------- */
  const cells = new Map(), HC = 8, reach = 3;
  const put1 = s => { const k = Math.floor(s.x / HC) + ',' + Math.floor(s.z / HC); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); };
  window.WALK = (x, z) => { // deck height here, or -1
    let best = null, bd = 1e9; const cx = Math.floor(x / HC), cz = Math.floor(z / HC);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of cells.get((cx + i) + ',' + (cz + j)) || []) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; best = s; } }
    if (!best) return -1;
    const dx = x - best.x, dz = z - best.z, o = dx * best.nx + dz * best.nz, a = Math.abs(dx * best.nz - dz * best.nx), h = best.w / 2;
    if (a > 1.7) return -1;
    if (Math.abs(o) <= h + .1) return best.y;
    const out = o < 0 ? (-o - h) / reach : best.stairs ? (o - h) / 2.6 : 2;
    return out < 1 ? best.y + (sy(x, z) - best.y) * out : -1;
  };
  const LAMP = merge([[Cy(.07, .12, 7), 0xe4e6e8, 0, 3.5], [B(1.6, .09, .22), 0xe4e6e8, .6, 7], [B(.7, .07, .3), 0xfff3c4, 1.2, 6.94]]);
  const BENCH = merge([[B(2, .1, .5), 0x8a6a48, 0, .5], [B(2, .5, .08), 0x8a6a48, 0, .85, -.25], [B(.1, .5, .45), 0x50565a, -.8, .25], [B(.1, .5, .45), 0x50565a, .8, .25]]);
  const SHADE = merge([[Cy(.06, .08, 2.7), 0xd8d8d4, 0, 1.35], [new THREE.ConeGeometry(1.7, .55, 12), 0xf5f2e8, 0, 2.75], [Cy(.3, .35, .3, 10), 0x9b978e, 0, .15]]);
  const TABLE = merge([[Cy(.7, .25, .75, 10), 0x74787a, 0, .4], [new THREE.CylinderGeometry(.85, .8, .12, 12), 0x85898b, 0, .8], ...[-1, 1].flatMap(s => [[B(.6, .45, .6), 0x7b7f81, s * 1.4, .25], [B(.12, .6, .6), 0x7b7f81, s * 1.7, .7]])]);
  const PILLAR = merge([[B(.75, 3.3, .75), 0xc4a564, 0, 1.65], [B(.95, .25, .95), 0xd6ba7c, 0, 3.4], [B(.3, .4, .5), 0xefe2b0, 0, 2.7, .55]]);
  const STYLES = {
    light: { w: 6, lift: .75, tile: (i, k, n) => i % 5 === 0 ? 0xa3a39d : (k === 0 || k === n - 1) ? 0xb9b5aa : 0xd2cec3, wallHex: 0xcfc8b8, cap: 0xe6e0d1, lamp: 14, bench: 9, palm: 6 },
    check: { w: 7, lift: .8, tile: (i, k) => (i + k) % 2 ? 0x8b8f92 : 0xe8e5dd, wallHex: 0xd9cfb8, cap: 0xece5d3, lamp: 13, bench: 11, palm: 7, shade: 5 },
    brick: { w: 6, lift: .45, tile: (i, k, n) => k >= n - 2 ? 0x8d4038 : (i + k) % 2 ? 0xc9905a : 0xd39c66, wallHex: 0xa8784c, cap: 0xcaa67a, lamp: 15, table: 17, palm: 6, tallWall: .95 },
    sport: { w: 4, lift: .2, tile: (i, k, n) => n > 2 && k === 1 && i % 3 === 0 ? 0xe9e9e2 : 0x5d6164, wallHex: 0xb8a888, cap: 0xcdbf9f, lamp: 16, bench: 27, palm: 8, openSea: true },
    path: { w: 4.6, lift: .35, tile: (i, k) => (i + k) % 2 ? 0xa06a50 : 0xad7759, wallHex: 0xc9b48e, cap: 0xd9c8a4, lamp: 15, bench: 21, palm: 5, openSea: true },
    gil: { w: 7, lift: .7, tile: (i, k) => (Math.floor(i / 3) + k) % 2 ? 0xd9d3c5 : 0xc6bfae, wallHex: 0xbfb7a6, cap: 0xe2dccd, lamp: 11, bench: 8, palm: 6 }
  };
  function walk(route, style, sea = [-1, -.45]) {
    const st = STYLES[style], stn = [];
    for (let i = 1; i < route.length; i++) { const [tx, tz, L] = unit(route[i - 1], route[i]), n = Math.max(1, Math.round(L / 2)); for (let k = i > 1 ? 1 : 0; k <= n; k++) stn.push({ x: route[i - 1][0] + tx * L * k / n, z: route[i - 1][1] + tz * L * k / n }); }
    const N = stn.length, h = st.w / 2, at = (a, i) => a[Math.max(0, Math.min(N - 1, i))]; let last = null;
    stn.forEach((s, i) => {
      const [tx, tz] = unit([at(stn, i - 2).x, at(stn, i - 2).z], [at(stn, i + 2).x, at(stn, i + 2).z]); let nx = -tz, nz = tx;
      if (last ? nx * last[0] + nz * last[1] < 0 : nx * sea[0] + nz * sea[1] < 0) { nx = -nx; nz = -nz; } // keep the same side all along
      last = [nx, nz]; Object.assign(s, { nx, nz, w: st.w, skip: street(s.x, s.z, .5) });
      s.raw = Math.max(...[-h, 0, h].map(o => sy(s.x + nx * o, s.z + nz * o))) + st.lift;
    });
    const top = stn.map((_, i) => { let v = 0; for (let k = -5; k <= 5; k++) v = Math.max(v, at(stn, i + k).raw); return v; });
    stn.forEach((s, i) => { let v = 0; for (let k = -5; k <= 5; k++) v += at(top, i + k); s.y = v / 11; s.stairs = st.openSea || i % 36 > 15 && i % 36 < 20; if (!s.skip) put1(s); });
    const rows = Math.round(st.w / (st.w > 5 ? 1.17 : 1.33)), P = (s, o, y = s.y) => [s.x + s.nx * o, y, s.z + s.nz * o], G = (s, o) => { const p = P(s, o); p[1] = sy(p[0], p[2]) + .05; return p; };
    for (let a = 0; a < N - 1; a += 110) {
      const mid = at(stn, a + 55), g = group(mid.x, mid.z, 1100), m = painter(), props = { lamp: [], bench: [], shade: [], table: [], palm: [] }; let run = null;
      for (let i = a; i < Math.min(N - 1, a + 110); i++) {
        const s = stn[i], e = stn[i + 1]; if (s.skip || e.skip) { if (run) block2(run, [s.x + s.nx * h, s.z + s.nz * h]); run = null; continue; }
        for (let k = 0; k < rows; k++) { const o0 = -h + st.w * k / rows, o1 = -h + st.w * (k + 1) / rows; m.quad(P(s, o0), P(e, o0), P(e, o1), P(s, o1), st.tile(i, k, rows)); }
        m.quad(P(s, -h), P(e, -h), G(e, -h - reach), G(s, -h - reach), 0xbdb09a);                         // slope down to the land side
        if (s.stairs && e.stairs) {
          if (run) { block2(run, [s.x + s.nx * h, s.z + s.nz * h]); run = null; }
          const a0 = P(s, h), b0 = P(e, h), a1 = G(s, h + 2.6), b1 = G(e, h + 2.6), n = st.openSea ? 1 : 5, L = (p, q, t, y) => [p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t];
          if (n === 1) m.quad(a0, b0, b1, a1, 0xc9b996); else for (let k = 0; k < n; k++) { const y0 = a0[1] + (a1[1] - a0[1]) * k / n, y1 = a0[1] + (a1[1] - a0[1]) * (k + 1) / n; m.quad(L(a0, a1, k / n, y0), L(b0, b1, k / n, y0), L(b0, b1, (k + 1) / n, y0), L(a0, a1, (k + 1) / n, y0), 0xded7c6); m.quad(L(a0, a1, (k + 1) / n, y0), L(b0, b1, (k + 1) / n, y0), L(b0, b1, (k + 1) / n, y1), L(a0, a1, (k + 1) / n, y1), 0xb5ad9b); }
        } else {
          if (!run) run = [s.x + s.nx * h, s.z + s.nz * h];
          const t = st.tallWall || .55, foot = (q, o) => P(q, o, sy(q.x + q.nx * o, q.z + q.nz * o) - .8);
          m.quad(P(s, h), P(e, h), P(e, h, e.y + t), P(s, h, s.y + t), st.wallHex); m.quad(foot(s, h + .45), foot(e, h + .45), P(e, h + .45, e.y + t), P(s, h + .45, s.y + t), st.wallHex); m.quad(P(s, h - .06, s.y + t), P(e, h - .06, e.y + t), P(e, h + .52, e.y + t), P(s, h + .52, s.y + t), st.cap);
        }
        const add = (key, o, turn = 0) => { const p = P(s, o); if (!street(p[0], p[2], .8)) props[key].push([p[0], p[2], p[1], Math.atan2(s.nx, s.nz) + turn]); };
        if (i % st.lamp === 3) add('lamp', -h + .4, -Math.PI / 2); if (st.bench && i % st.bench === 5) add('bench', -h + 1.1); if (st.shade && i % st.shade === 2 && !s.stairs) add('shade', h - 1.1); if (st.table && i % st.table === 8) add('table', -h + 1.6, .7);
        if (i % st.palm === 1) { const p = P(s, -h - 2); if (!street(p[0], p[2], .8)) props.palm.push([p[0], p[2], sy(p[0], p[2]), i * 2.1]); }
      }
      if (run) { const e = stn[Math.min(N - 1, a + 110)]; block2(run, [e.x + e.nx * h, e.z + e.nz * h]); }
      m.mesh(g).castShadow = false;
      const place = (geo, l, k = 1) => many(g, geo, l, (d, p, i) => { d.position.y = p[2]; d.rotation.y = p[3]; if (k !== 1) d.scale.setScalar(k + (i % 4) * .07); });
      place(LAMP, props.lamp); place(BENCH, props.bench); place(SHADE, props.shade); place(TABLE, props.table); place(PROTO.palm, props.palm, .8);
    }
  }
  const ROUTES = [
    ['light', [[-775, -1931], [-800, -1909], [-816, -1886], [-843, -1875], [-865, -1858], [-880, -1837], [-913, -1764], [-972, -1633], [-1010, -1542], [-1044, -1463], [-1095, -1354]]],
    ['check', [[-1095, -1354], [-1120, -1305], [-1149, -1245], [-1164, -1214], [-1223, -1088], [-1330, -853]]],
    ['brick', [[-1121, -768], [-1160, -690], [-1254, -526], [-1266, -482], [-1263, -426], [-1246, -364], [-1232, -312]]],
    ['light', [[-1495, -419], [-1537, -382], [-1549, -336], [-1575, -301], [-1596, -255], [-1619, -198], [-1665, -97], [-1718, 5]]],
    ['gil', [[-2158, 536], [-2142, 551], [-2121, 569], [-2095, 591], [-2063, 614], [-2033, 633], [-2014, 642], [-1978, 654]], [-.6, .8]],
    ['sport', [[-1694, 722], [-1887, 872], [-2030, 1046], [-2223, 1533], [-2381, 1952], [-2475, 2344]]],
    ['path', [[-2908, 2733], [-2932, 2745], [-2984, 2724], [-3002, 2701]], [0, -1]],
    ['path', [[-3006, 2715], [-3054, 2754], [-3069, 2767], [-3077, 2793], [-3076, 2811], [-3050, 2837], [-3056, 2863], [-3043, 2874], [-3014, 2891], [-2998, 2908], [-2949, 3062]]]
  ];
  // the sports walk follows the mapped line closely where the map data has it
  ROUTES.forEach(([style, l, sea], i) => safe('walk ' + i, () => walk(l, style, sea)));

  /* ---------- sites under construction ---------- */
  const board = (g, x, z, a, t, sub, w = 6) => { const y = sy(x, z); solid(g, merge([-1, 1].map(s => [B(.15, 4.4, .15), 0x6b6f72, x + Math.cos(a) * s * w * .42, y + 2.2, z - Math.sin(a) * s * w * .42]))); for (const s of [0, Math.PI]) label(g, t, sub, w, w * .4, x + Math.sin(a + s) * .12, y + 3.4, z + Math.cos(a + s) * .12, a + s, '#f4f6f7', '#14507a'); };
  function hoarding(g, ring, hexes) { // painted metal fence with one open gate
    const m = painter(), long = ring.map((p, i) => unit(p, ring[(i + 1) % ring.length])[2]), gate = long.indexOf(Math.max(...long));
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], [tx, tz, L] = unit(p, q), n = Math.max(1, Math.round(L / 2.4)), at = s => [p[0] + tx * L * s / n, p[1] + tz * L * s / n], gap = s => i === gate && Math.abs(s + .5 - n / 2) < 1.6;
      for (let s = 0; s < n; s++) { if (gap(s)) continue; const a = at(s), b = at(s + 1); if (street((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0)) continue; block2(a, b); m.quad([a[0], sy(...a) - .2, a[1]], [b[0], sy(...b) - .2, b[1]], [b[0], sy(...b) + 2.3, b[1]], [a[0], sy(...a) + 2.3, a[1]], hexes[s % hexes.length]); } });
    m.mesh(g);
  }
  function frame(g, ring, floors, fh, base) { // bare concrete: slabs, columns, stair core, rods sticking out of the top
    const m = painter(), o = [], xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), c = middle(ring), [ux, uz] = unit(ring[0], ring[1]), R = 60;
    for (let f = 1; f <= floors; f++) { const y = base + f * fh; fan(m, ring, y, 0xaaa8a1); fan(m, ring, y - .3, 0x8b8983); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; m.quad([p[0], y - .3, p[1]], [q[0], y - .3, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], 0xb8b6ae); }); }
    for (let a = -R; a <= R; a += 6) for (let b = -R; b <= R; b += 6) { const x = c[0] + ux * a - uz * b, z = c[1] + uz * a + ux * b; if (x < Math.min(...xs) || x > Math.max(...xs) || z < Math.min(...zs) || z > Math.max(...zs) || !inPolygon(x, z, ring)) continue; o.push([B(.5, floors * fh, .5), 0xb1afa7, x, base + floors * fh / 2, z]); for (const d of [-.15, .15]) o.push([B(.04, 1.1, .04), 0x8a5a3c, x + d, base + floors * fh + .55, z + d]); block2([x - .3, z], [x + .3, z]); }
    o.push([B(5, floors * fh + 2.6, 5), 0xa19f98, c[0], base + (floors * fh + 2.6) / 2, c[1], -Math.atan2(uz, ux)]); solid(g, merge(o)); m.mesh(g);
    const e = unit(ring[1], ring[2]), sc = []; for (let s = 1; s < e[2]; s += 2.5) { const x = ring[1][0] + e[0] * s, z = ring[1][1] + e[1] * s, n = Math.sign((x - c[0]) * -e[1] + (z - c[1]) * e[0]) * 1.2; sc.push(strut([x - e[1] * n, base, z + e[0] * n], [x - e[1] * n, base + floors * fh + 1, z + e[0] * n], .05, 0xd8a02a)); }
    for (let f = 1; f <= floors; f++) { const p = ring[1], q = ring[2], k = Math.sign((p[0] - c[0]) * -e[1] + (p[1] - c[1]) * e[0]) * 1.2; sc.push(strut([p[0] - e[1] * k, base + f * fh - .4, p[1] + e[0] * k], [q[0] - e[1] * k, base + f * fh - .4, q[1] + e[0] * k], .06, 0x9a7b45)); } solid(g, merge(sc));
  }
  function crane(g, x, z, h, a) {
    const y = sy(x, z), Y = 0xe8b21e, o = [[B(5, 1.2, 5), 0x9d9b95, x, y + .6, z]], c = Math.cos(a), s = Math.sin(a), J = (r, k, up = 0) => [x + c * r - s * k, y + h + up, z + s * r + c * k];
    for (const dx of [-.8, .8]) for (const dz of [-.8, .8]) o.push([B(.18, h, .18), Y, x + dx, y + h / 2, z + dz]);
    for (let k = 2; k < h; k += 2) { const d = k % 4 ? 1 : -1; o.push(strut([x - .8 * d, y + k - 2, z - .8], [x + .8 * d, y + k, z - .8], .05, Y), strut([x - .8 * d, y + k - 2, z + .8], [x + .8 * d, y + k, z + .8], .05, Y)); }
    for (const k of [-.6, .6]) o.push(strut(J(-12, k), J(38, k), .11, Y)); o.push(strut(J(-2, 0, 1.6), J(38, 0, 1.2), .1, Y), strut(J(0, 0, 7), J(28, 0, 1.3), .05, 0x555555), strut(J(0, 0, 7), J(-11, 0), .05, 0x555555), strut(J(0, 0), J(0, 0, 7), .2, Y));
    for (let r = -11; r < 38; r += 2.5) o.push(strut(J(r, -.6), J(r + 1.2, 0, 1.4), .04, Y), strut(J(r + 1.2, 0, 1.4), J(r + 2.5, .6), .04, Y));
    o.push([B(3, 2.4, 1.6), 0x8c8a84, J(-10.5, 0)[0], y + h - 1, J(-10.5, 0)[2], -a], [B(1.5, 1.9, 1.5), 0xf1f1ee, J(1.6, 1.5)[0], y + h - .8, J(1.6, 1.5)[2], -a], strut(J(24, 0), J(24, 0, -h * .5), .03, 0x333333), [B(.6, .8, .6), 0xd03a2a, J(24, 0)[0], y + h * .5, J(24, 0)[2]]);
    solid(g, merge(o)); block2([x - 2.5, z - 2.5], [x + 2.5, z + 2.5]); block2([x - 2.5, z + 2.5], [x + 2.5, z - 2.5]);
  }
  const clutter = (g, l) => solid(g, merge(l.flatMap(([x, z, a]) => { const y = sy(x, z); return [[new THREE.ConeGeometry(4, 2.4, 10), 0xcbb287, x, y + 1.1, z], [B(6, 2.6, 2.4), 0xe9e9e4, x + 8 * Math.cos(a), y + 1.3, z + 8 * Math.sin(a), a], [B(1.2, .9, .05), 0x3a5a70, x + 8 * Math.cos(a), y + 1.6, z + 8 * Math.sin(a) + 1.22, a], ...[0, 1, 2, 3].map(i => [B(5, .12, .12), 0x8a5a3c, x + 2, y + .2 + (i % 2) * .15, z + 6 + i * .3])]; })));
  const shrink = (l, k) => { const c = middle(l); return l.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); };

  safe('hilton', () => { const l = [[-1167, -1204], [-1130, -1189], [-1159, -1120], [-1195, -1135]], c = middle(l), g = group(...c, 2600), base = sy(...c); hoarding(g, l, [0x1d4f91, 0xf0f2f3, 0x1d4f91]); frame(g, shrink(l, .72), 3, 3.6, base); crane(g, -1146, -1128, 38, -2); clutter(g, [[-1148, -1186, .4]]); board(g, -1127, -1160, 1.17, 'כאן נבנה מלון', 'Hilton Garden Inn'); });
  safe('swell', () => { const l = [[-1249, -1020], [-1210, -1003], [-1237, -941], [-1271, -955]], c = middle(l), g = group(...c, 2600), base = sy(...c); hoarding(g, l, [0x127a86, 0xf0f2f3]); frame(g, shrink(l, .76), 4, 3.5, base); crane(g, -1228, -951, 40, 2.4); board(g, -1215, -972, 1.17, 'כאן נבנה מלון', 'SWELL · 84 ROOMS'); });
  safe('san tropez', () => { const l = [[-2363, 1418], [-2341, 1370], [-2263, 1404], [-2254, 1399], [-2234, 1399], [-2228, 1408], [-2241, 1474]], g = group(...middle(l), 2200); hoarding(g, l, [0xf0f2f3, 0xd98b2b]); crane(g, -2256, 1448, 30, 2.8); board(g, -2232, 1440, 1.4, 'מלון י"א', 'בבנייה'); });
  safe('planned', () => { const g = group(-950, -1560, 900); board(g, -905, -1640, 1.1, 'תוכנית: מלון גלישה', 'טרם נבנה'); board(g, -968, -1500, 1.2, 'תוכנית: מלון 4 קומות', 'במקום אולם האירועים'); });
  safe('marina lots', () => { const lots = [[[-1897, 507], [-1915, 582], [-1869, 597], [-1805, 594], [-1810, 547], [-1812, 513], [-1857, 517]], [[-1802, 511], [-1786, 540], [-1792, 547], [-1751, 574], [-1706, 540], [-1673, 501], [-1751, 472], [-1789, 504]], [[-1714, 351], [-1726, 385], [-1727, 427], [-1651, 443], [-1648, 376], [-1660, 327], [-1700, 347]], [[-1947, 462], [-2002, 525], [-1963, 558], [-1949, 561], [-1912, 497], [-1934, 477]]];
    lots.forEach((l, i) => { const c = middle(l), g = group(...c, 1500); hoarding(g, l, [[0x2f6f9f, 0x3a7fb0], [0xe6e6e0, 0x6f9f4f], [0xd8b04a, 0xe6e6e0], [0x2f6f9f, 0xe6e6e0]][i]); clutter(g, [[c[0], c[1], i]]); if (i < 2) crane(g, c[0] - 14, c[1] + 8, 46 - i * 6, i * 2 + .5); }); });

  safe('ship restaurant', () => { // the hull stands in its lot by the Lido walk; tender 14/26 is for finishing the building
    const o = [-1122, -1231], g = group(...o, 1800), base = sy(...o), m = painter(), L = 44, st = [], RUST = 0x8a5638, RIB = 0x6f7478;
    hoarding(g, [[-1059, -1155], [-1027, -1295], [-1095, -1324], [-1144, -1222], [-1105, -1202]].map((p, i) => i === 3 ? [-1149, -1228] : i === 4 ? [-1128, -1202] : p), [0xe8e4d8, 0x2a6f8f, 0xe8e4d8]);
    const half = t => 9 * Math.min(1, Math.pow(Math.max(0, t) / .38, .62)) * (t > .9 ? 1 - (t - .9) * 1.6 : 1), rail = t => 4.6 + 2.6 * (1 - t) ** 2 + (t > .8 ? (t - .8) * 4 : 0), X = t => o[0] - L / 2 + L * t, Q = (t, s, v) => [X(t) - (1 - v) * -2.2 * (1 - t), base + v * rail(t), o[1] + s * half(t) * (.55 + .45 * Math.sqrt(v))], n = 22;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = i / n, b = (i + 1) / n, plated = i < 14 || s > 0; // the last plates on one side are still missing
      for (let k = 0; k < 4; k++) if (plated || k < 2) m.quad(Q(a, s, k / 4), Q(b, s, k / 4), Q(b, s, (k + 1) / 4), Q(a, s, (k + 1) / 4), k === 3 ? 0xe9e3d3 : k === 2 ? RUST : 0x7a4a30); for (let k = 0; k < 4; k++) st.push(strut(Q(a, s, k / 4), Q(a, s, (k + 1) / 4), .09, RIB)); st.push(strut(Q(a, s, 1), Q(b, s, 1), .13, 0xd8c9a0)); const p = Q(a, s, .1), q = Q(b, s, .1); block2([p[0], p[2]], [q[0], q[2]]); }
    for (let i = 1; i < n; i++) { const a = i / n, b = (i + 1) / n, y = base + 3.6; m.quad([X(a), y, o[1] - half(a) * .93], [X(b), y, o[1] - half(b) * .93], [X(b), y, o[1] + half(b) * .93], [X(a), y, o[1] + half(a) * .93], 0xb08a5c); }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) m.quad(Q(1, s, k / 4), [X(1), base + k / 4 * rail(1), o[1]], [X(1), base + (k + 1) / 4 * rail(1), o[1]], Q(1, s, (k + 1) / 4), RUST);
    for (const [y, a, b, w] of [[3.6, .42, .92, 6.4], [6.8, .5, .86, 5]]) { for (let t = a; t <= b + .01; t += (b - a) / 5) for (const s of [-1, 1]) st.push([B(.22, 3.2, .22), RIB, X(t), base + y + 1.6, o[1] + s * w]); m.quad([X(a), base + y + 3.2, o[1] - w], [X(b), base + y + 3.2, o[1] - w], [X(b), base + y + 3.2, o[1] + w], [X(a), base + y + 3.2, o[1] + w], 0xd9d4c6); }
    st.push(strut([X(.3), base + 3.6, o[1]], [X(.3), base + 19, o[1]], .22, 0x8a6a48), strut([X(.3), base + 14, o[1] - 5], [X(.3), base + 14, o[1] + 5], .12, 0x8a6a48), strut([X(.02), base + 7, o[1]], [X(-.14), base + 9.5, o[1]], .16, 0x8a6a48), strut([X(.3), base + 18.6, o[1]], [X(0), base + 7.2, o[1]], .03, 0x333333), strut([X(.3), base + 18.6, o[1]], [X(.95), base + 8, o[1]], .03, 0x333333));
    for (let t = .62; t < 1; t += .06) st.push(strut([X(t), base, o[1] - 11.4], [X(t), base + 8, o[1] - 11.4], .05, 0xd8a02a)); for (const y of [2, 4, 6, 8]) st.push(strut([X(.6), base + y, o[1] - 11.4], [X(1), base + y, o[1] - 11.4], .05, 0xd8a02a));
    solid(g, merge(st)); m.mesh(g); clutter(g, [[-1090, -1262, .4], [-1082, -1200, 1.6]]); board(g, -1131, -1262, -1.2, 'מסעדת האונייה', 'בבנייה', 5);
  });

  /* ---------- buildings with a look of their own ---------- */
  safe('gate building', () => { // two slabs joined by a bridge at the top, leaving a huge square opening
    const N_ = [[-728, -1664], [-758, -1708], [-742, -1719], [-710, -1671]], S_ = [[-738, -1644], [-733, -1627], [-791, -1623], [-792, -1640]], g = group(-750, -1665, 5000), m = painter(), base = Math.min(...N_.concat(S_).map(p => sy(...p))), H = 37, F = 3;
    const slab = (l, hex) => { const c = middle(l); fan(m, l, base + H, 0xc4c1b8); ringOf(l); l.forEach((p, i) => { const q = l[(i + 1) % 4], w = wall(m, p, q, c, base), L = w.L; w.rect(0, L, -1.5, H + 1, 0, hex); if (L < 22) { for (let y = 5.5; y < H - 2; y += F) w.rect(L * .4, L * .6, y, y + 1.3, .05, GLASS); return; } for (let y = 4.6; y < H - 2; y += F) for (let s = 1; s < L - 3; s += 3.6) { w.rect(s, s + 2.7, y + .2, y + 2.4, .05, 0x2f4550); w.rect(s, s + 2.7, y + .1, y + 1, .7, hex === 0xf0efeb ? 0xe2e1dc : 0xc9b48f); } }); };
    slab(N_, 0xf0efeb); slab(S_, 0xd9c6a4);
    const b = [[-738, -1644], [-728, -1664], [-710, -1671], [-733, -1627]], c = middle(b); fan(m, b, base + H, 0xc4c1b8); fan(m, b, base + 28, 0xa9a69d); b.forEach((p, i) => { const w = wall(m, p, b[(i + 1) % 4], c, base); w.rect(0, w.L, 28, H + 1, 0, 0xf0efeb); for (const y of [29, 32.5]) for (let s = 1.5; s < w.L - 3; s += 4.2) { w.rect(s, s + 2.8, y, y + 2, .06, GLASS); w.rect(s - .2, s + 3, y - .2, y + .7, .6, 0xd9c6a4); } });
    const pod = [[-792, -1640], [-738, -1644], [-728, -1664], [-758, -1708]], pc = middle(pod); fan(m, pod, base + 4.4, 0xb9b5aa); ringOf(pod); const sg = ['קפה', 'מסעדה', 'בר', 'גלידה', 'פיצה', 'סושי']; pod.forEach((p, i) => { const w = wall(m, p, pod[(i + 1) % 4], pc, base); w.rect(0, w.L, -1, 4.8, 0, 0xcfcabd); for (let s = 1, k = 0; s < w.L - 6; s += 7, k++) { w.rect(s, s + 6, .2, 2.9, .06, GLASS); if (i === 3 && k < 8) sign(g, w, s + 3, 3.75, .12, 5, .9, sg[k % 6], '', ['#1d3f7a', '#a02c2c', '#20242a', '#e8e2d0'][k % 4], k % 4 === 3 ? '#a02c2c' : '#ffffff'); } });
    m.mesh(g);
  });
  safe('glass tower', () => { // beige tower whose corners and top turn into blue glass
    const l = [[-854, -1576], [-822, -1570], [-837, -1526], [-857, -1538], [-864, -1550]], c = middle(l), g = group(...c, 5000), m = painter(), base = Math.min(...l.map(p => sy(...p))), H = 52, BG = 0xd2b88a, BL = 0x2f5f8f; fan(m, l, base + H, 0x9aa0a4); ringOf(l);
    l.forEach((p, i) => { const w = wall(m, p, l[(i + 1) % l.length], c, base), L = w.L; w.rect(0, L, -1.5, H, 0, BG); w.rect(0, L, 0, 4.2, .06, GLASS); w.rect(0, L, 34, H + 1.5, .08, BL); w.rect(L * .72, L, 8, 34, .08, BL); for (let y = 4.4; y < H; y += 3.1) { w.rect(y < 34 ? L * .72 : 0, L, y - .06, y + .06, .14, 0x9cc0dc); if (y < 33) for (let s = 1.5; s < L * .7 - 2; s += 4) { w.rect(s, s + 2, y + .6, y + 2.2, .05, 0x3b4a52); if ((s | 0) % 3 === 1) w.slab(s - .3, s + 2.5, y + .3, 1.2, 0xc5a878); } } for (let s = 0; s <= L; s += 3) w.rect(s - .05, s + .05, 34, H + 1.5, .15, 0x9cc0dc); });
    solid(g, merge([[new THREE.CylinderGeometry(4, 4, 5, 20), 0x24407a, c[0], base + H + 2.5, c[1]], [new THREE.CylinderGeometry(4.4, 4.4, .5, 20), 0xe8e8e4, c[0], base + H + 5.2, c[1]]])); m.mesh(g);
  });
  safe('banded hall', () => { // white frame, terracotta bands, green glass
    const l = [[-789, -1769], [-765, -1757], [-745, -1769], [-734, -1795], [-769, -1811]], c = middle(l), g = group(...c, 1600), m = painter(), base = Math.min(...l.map(p => sy(...p))), H = 11.4; fan(m, l, base + H, 0xb7b4ac); ringOf(l);
    l.forEach((p, i) => { const w = wall(m, p, l[(i + 1) % l.length], c, base), L = w.L; w.rect(0, L, -1.5, H, 0, 0xe9e7e0); for (const y of [3.4, 7.2]) { w.rect(.4, L - .4, y, y + 1.2, .06, 0xb5604a); w.rect(.4, L - .4, y + 1.3, y + 3.5, .06, 0x3f8f8c); } w.rect(.4, L - .4, .3, 3.2, .06, 0xcfccc4); for (let s = 0; s <= L; s += L / Math.round(L / 5)) w.rect(s - .3, s + .3, 0, H, .16, 0xf4f2ec); });
    const t = shrink(l, .72); fan(m, t, base + H + 3, 0xa6533e); t.forEach((p, i) => { const w = wall(m, p, t[(i + 1) % t.length], c, base + H); w.rect(0, w.L, 0, 3, 0, 0x3f8f8c); w.slab(-.8, w.L + .8, 3, .9, 0xa6533e); }); m.mesh(g);
  });
  safe('event hall', () => { // the "Blue Castle" hall: terracotta walls, pointed windows, domes
    const l = [[-993, -1453], [-980, -1463], [-984, -1465], [-975, -1494], [-969, -1497], [-973, -1513], [-1007, -1524], [-1027, -1464]], c = middle(l), g = group(...c, 1600), m = painter(), base = Math.min(...l.map(p => sy(...p))), H = 8.4, o = []; fan(m, l, base + H, 0xc3b9a8); ringOf(l);
    l.forEach((p, i) => { const w = wall(m, p, l[(i + 1) % l.length], c, base), L = w.L; w.rect(0, L, -1.5, H, 0, 0xb9745c); w.rect(0, L, 4, 4.3, .12, 0xe2d3b8); w.rect(0, L, H, H + .8, .1, 0xe2d3b8); for (let s = 0; s < L - .8; s += 1.6) w.rect(s, s + .9, H + .8, H + 1.5, .1, 0xc98a70); for (let s = 2; s < L - 2.4; s += 3.6) for (const y of [.6, 4.8]) { w.rect(s - .2, s + 2, y - .1, y + 2.1, .06, 0xe2d3b8); w.rect(s, s + 1.8, y, y + 1.8, .1, 0x35506a); m.quad(w.W(s, y + 1.8, .1), w.W(s + 1.8, y + 1.8, .1), w.W(s + .9, y + 2.9, .1), w.W(s + .9, y + 2.9, .1), 0x35506a); } });
    for (const [k, r, hex] of [[0, 3.4, 0x9fa8a4], [3, 2.6, 0x4f8f8c], [5, 3, 0x9fa8a4], [7, 3.4, 0x4f8f8c]]) { const p = [c[0] + (l[k][0] - c[0]) * .82, c[1] + (l[k][1] - c[1]) * .82]; o.push([new THREE.CylinderGeometry(r, r, 1.6, 20), 0xd9b79a, p[0], base + H + .8, p[1]], [new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hex, p[0], base + H + 1.6, p[1]], [Cy(.05, .05, 1.8), 0xd8b44a, p[0], base + H + 2.4 + r, p[1]]); } solid(g, merge(o)); m.mesh(g);
  });

  /* ---------- places along the way ---------- */
  safe('estuary', () => { // round lookout where the stream meets the sea, with painted breakwater blocks
    const c = [-779, -1943], g = group(...c, 900), m = painter(), y = sy(...c) + .3; fan(m, disc(c, 8.5), y, 0xcfcabf); const r = disc(c, 7.8, 16); r.forEach((p, i) => m.quad([c[0], y + .02, c[1]], [p[0], y + .02, p[1]], [r[(i + 1) % 16][0], y + .02, r[(i + 1) % 16][1]], [c[0], y + .02, c[1]], i % 2 ? 0xe5e1d6 : 0xb4aea1)); m.mesh(g);
    const tetra = (x, z, a, k) => { const y0 = sy(x, z) + 1.1, T = (u, v, w) => [x + (u * Math.cos(a) - w * Math.sin(a)) * k, y0 + v * k, z + (u * Math.sin(a) + w * Math.cos(a)) * k]; return [[0, 1.9, 0], [1.75, -.7, 0], [-.9, -.7, 1.5], [-.9, -.7, -1.5]].flatMap(e => [strut(T(0, 0, 0), T(...e), .55 * k, 0x2f86c9), strut(T(...e.map(v => v * .55)), T(...e.map(v => v * .7)), .58 * k, 0xf2f6f8), strut(T(...e.map(v => v * .88)), T(...e.map(v => v * 1.02)), .57 * k, 0xf2f6f8)]); };
    const spots = [[-794, -1922, .4], [-802, -1917, 2.1], [-765, -1934, 1.2]]; solid(g, merge(spots.flatMap(([x, z, a]) => tetra(x, z, a, 1.15)))); spots.forEach(([x, z]) => block2([x - 1.2, z], [x + 1.2, z])); stone(g, 'טיילת הלכיש', 'שפך נחל לכיש', -771, -1937, y, .5);
  });
  safe('pirate park', () => { // round playground under a faceted net roof, red ship, lawns and palm rows
    const c = [-869, -1811], g = group(...c, 1200), m = painter(), y = sy(...c) + .3, o = []; fan(m, [[-851, -1739], [-809, -1826], [-864, -1851], [-890, -1806], [-908, -1767]], y - .06, 0x5b8f3c); fan(m, disc(c, 22), y, 0xd8c79f); fan(m, disc([c[0] + 4, c[1] + 5], 9), y + .04, 0x6b5a9a); fan(m, disc([c[0] - 9, c[1] + 6], 6), y + .04, 0x3f9fb5);
    const n = 14, P = (i, r, h) => { const t = -Math.PI * .95 + i / n * Math.PI * 1.15; return [c[0] + Math.cos(t) * r, y + h, c[1] + Math.sin(t) * r]; };
    for (let i = 0; i < n; i++) for (const [r0, h0, r1, h1] of [[21, 4.2, 15, 7 + (i % 2)], [15, 7 + (i % 2), 9, 5.4]]) { const a = P(i, r0, h0), b = P(i + 1, r0, h0), d = P(i, r1, h1), e = P(i + 1, r1, h1); m.quad(a, b, d, d, i % 2 ? 0xe9e6dc : 0x9ea3a4); m.quad(b, e, d, d, i % 2 ? 0xb9bcbb : 0xf4f1e8); if (r0 === 21 && i % 2 === 0) o.push(strut([a[0], y - .4, a[2]], a, .14, 0x7a5a3a)); o.push(strut(a, d, .06, 0x7a5a3a)); }
    const s = [-846, -1799]; for (let i = 0; i < 9; i++) { const t = i / 8 - .5, w = 2.6 * Math.sqrt(1 - (t * 1.7) ** 2 * .9); o.push([B(w, 2 + Math.abs(t) * 2.4, 2), i % 2 ? 0xb33a2c : 0xc4483a, s[0] + t * 7, y + 1 + Math.abs(t) * 1.2, s[1] - t * 15, .44]); } for (const t of [-.2, .22]) o.push(strut([s[0] + t * 7, y, s[1] - t * 15], [s[0] + t * 7, y + 9, s[1] - t * 15], .14, 0x7a5a3a)); block2([s[0] + 3.5, s[1] - 7.5], [s[0] - 3.5, s[1] + 7.5]);
    for (const [t, k] of [[-.2, 3], [.22, 3.4]]) { const x = s[0] + t * 7, z = s[1] - t * 15; m.quad([x - k * .9, y + 4, z - k * .42], [x + k * .9, y + 4, z + k * .42], [x + k * .7, y + 8, z + k * .33], [x - k * .7, y + 8, z - k * .33], 0xf3efe2); }
    solid(g, merge(o)); m.mesh(g); const row = (a, b, k) => Array.from({ length: k }, (_, i) => [a[0] + (b[0] - a[0]) * i / (k - 1), a[1] + (b[1] - a[1]) * i / (k - 1)]); many(g, PROTO.palm, [...row([-866, -1850], [-812, -1825], 9), ...row([-852, -1742], [-815, -1819], 11), ...row([-905, -1766], [-855, -1743], 8)], (d, p, i) => { d.rotation.y = i * 2.1; d.scale.setScalar(.8 + (i % 3) * .06); }); stone(g, 'פארק הפיראטים', 'חוף מי עמי', -899, -1776, y, -1.1);
  });
  safe('palm garden', () => { // oval lawns between pale paths, opposite the Brown hotel
    const T = (x, y) => [-963 + (x - 605) * .515, -1342 + (y - 454) * .515], g = group(-1052, -1370, 1100), m = painter(), ov = [[445, 318, 28, 17, 1], [500, 325, 18, 13], [475, 365, 21, 31, 1], [533, 347, 15, 12], [405, 380, 13, 16], [512, 392, 16, 27, 1], [434, 375, 11, 12], [459, 418, 24, 21, 1], [407, 418, 17, 13], [415, 448, 18, 13], [502, 420, 15, 14], [505, 474, 14, 17], [455, 462, 20, 12], [468, 502, 23, 23, 1]], palms = [], y = sy(-1052, -1370) + .28;
    const pad = [[395, 292], [560, 292], [500, 535], [340, 465]].map(p => T(...p)); fan(m, pad, y, 0xd9c79f); for (const [a, b, u, v, green] of ov) { const c = T(a, b), e = Array.from({ length: 24 }, (_, i) => [c[0] + Math.cos(i * Math.PI / 12) * u * .515, c[1] + Math.sin(i * Math.PI / 12) * v * .515]); fan(m, e, y + .05, green ? 0x5f9a3f : 0xa8875a); for (let i = 0; i < 24; i += green ? 5 : 8) palms.push(e[i]); }
    m.mesh(g).castShadow = false; many(g, PROTO.palm, palms, (d, p, i) => { d.position.y = y; d.rotation.y = i * 2; d.scale.setScalar(.7 + (i % 4) * .08); }); const sh = []; for (let r = 0; r < 9; r++) for (let k = 0; k < 3; k++) { const p = T(402 - r * 5 + k * 15 - 30, 300 + r * 17); if (inPolygon(p[0], p[1], pad)) sh.push(p); } many(g, SHADE, sh, d => { d.position.y = y; });
  });
  safe('arches', () => { // the long arcade that gives HaKshatot beach its name, and the round plazas in front of it
    const p = [-1466, -417], q = [-1551, -211], [tx, tz, L] = unit(p, q), g = group(-1508, -314, 1800), m = painter(), n = Math.round(L / 6), w = L / n, top = Math.max(sy(...p), sy(...q), sy(-1508, -314)) + 8.2, S0 = 0xd8bf92;
    for (let i = 0; i < n; i++) for (const o of [-.45, .45]) { const P = (s, y) => [p[0] + tx * (i * w + s) - tz * o, y, p[1] + tz * (i * w + s) + tx * o], gy = sy(p[0] + tx * i * w, p[1] + tz * i * w) - .5, r = w / 2 - .7, spr = top - 1 - r; m.quad(P(0, gy), P(.7, gy), P(.7, top), P(0, top), S0); m.quad(P(w - .7, gy), P(w, gy), P(w, top), P(w - .7, top), S0); for (let k = 0; k < 8; k++) { const a = Math.PI * k / 8, b = Math.PI * (k + 1) / 8; m.quad(P(w / 2 - Math.cos(a) * r, spr + Math.sin(a) * r), P(w / 2 - Math.cos(b) * r, spr + Math.sin(b) * r), P(w / 2 - Math.cos(b) * r, top), P(w / 2 - Math.cos(a) * r, top), S0); } }
    const A = (s, o) => [p[0] + tx * s - tz * o, top, p[1] + tz * s + tx * o]; m.quad(A(0, -.6), A(L, -.6), A(L, .6), A(0, .6), 0xe6d3ab); for (let i = 0; i <= n; i++) { const x = p[0] + tx * i * w, z = p[1] + tz * i * w; block2([x - .5, z], [x + .5, z]); }
    for (const [c, a, b, hex] of [[[-1564, -315], 5.5, 11, 0xb07a55], [[-1594, -244], 5.5, 11, 0xb07a55], [[-1574, -277], 7.5, 7.5, 0xa9a59b]]) { const y = Math.max(sy(...c), WALK(...c)) + .1; fan(m, Array.from({ length: 28 }, (_, i) => { const u = Math.cos(i * Math.PI / 14) * a, v = Math.sin(i * Math.PI / 14) * b; return [c[0] + u * tz * -1 + v * tx, c[1] + u * tx + v * tz]; }), y, hex); }
    m.mesh(g); const seat = []; for (const c of [[-1541, -345], [-1585, -196], [-1622, -144]]) for (let i = 0; i < 12; i++) { const t = -1.2 + i * .28; seat.push([c[0] + Math.cos(t) * 7, c[1] + Math.sin(t) * 7, t]); } many(g, merge([[B(.8, .55, 2.05), 0xd9cdb2, 0, .28]]), seat, (d, s) => { d.rotation.y = -s[2]; });
    stone(g, 'טיילת הקשתות', 'חוף הקשתות', -1553, -352, sy(-1553, -352) + .1, -1);
  });
  safe('Gil canopies', () => { // the 2026 shade roofs: curved strips of timber slats on grey columns
    const g = group(-2075, 605, 1300), m = painter(), o = []; for (const [x, z, dx, dz] of [[-2131, 560, .77, .63], [-2098, 588, .77, .64], [-2063, 613, .84, .54], [-2022, 638, .9, .43]]) { const y = Math.max(sy(x, z), WALK(x, z)), nx = dz, nz = -dx, C = (u, v) => [x + dx * u + nx * v, y + 3.5 + 1.5 * Math.sin((v + 4) / 8 * Math.PI * 1.15), z + dz * u + nz * v]; for (let k = 0; k < 24; k++) { const v = -4 + k / 3; m.quad(C(-7, v), C(7, v), C(7, v + .22), C(-7, v + .22), k > 18 ? 0xdedad0 : k % 9 < 4 ? 0xd98a35 : 0xb5652e); } for (let u = -7; u <= 7; u += 3.5) for (let k = 0; k < 8; k++) o.push(strut(C(u, -4 + k), C(u, -3 + k), .08, 0xb9bcbc)); for (const u of [-5, 0, 5]) { const t = C(u, 0); o.push(strut([t[0], y - .3, t[2]], t, .26, 0x9aa0a2)); block2([t[0] - .3, t[2]], [t[0] + .3, t[2]]); } } solid(g, merge(o)); m.mesh(g); stone(g, 'טיילת חוף גיל', '', -2110, 588, WALK(-2106, 584) > 0 ? WALK(-2106, 584) : sy(-2110, 588), 2.4);
  });
  safe('igulim', () => { // terraces and lawn of the tet-vav beach
    const g = group(-3060, 2790, 1100), m = painter(), l = [[-3010, 2724], [-3050, 2758], [-3036, 2790], [-3018, 2775]]; if (l.every(p => !street(p[0], p[1], 0))) { const y = Math.max(...l.map(p => sy(...p))) + .2; fan(m, l, y, 0x5a913d); m.mesh(g).castShadow = false; }
    const k = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const t = 2.1 + i * .23; k.push([-3052 + Math.cos(t) * (17 + r * 4), 2793 + Math.sin(t) * (17 + r * 4), t]); } many(g, SHADE, k.filter((_, i) => i % 2), d => { }); many(g, merge([[B(1.1, .45, 2.6), 0xe6dcc6, 0, .22]]), k, (d, p) => { d.rotation.y = -p[2]; }); stone(g, 'העיגולדים', 'חוף ט"ו', -2996, 2712, sy(-2996, 2712) + .1, -.9);
  });
})();
