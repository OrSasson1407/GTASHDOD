'use strict';
/* Quarter 17 (Rova Yud-Zayin): stone towers along Tel Hai, flat-roofed villas, terraces, Shirat HaYam school, Makif 11, Nitzanim centre,
   kindergartens, synagogues and the central park. Outlines: OpenStreetMap and open footprints. The look follows street and air views
   (looked at, nothing copied); the side of Makif 11 and the back walls have no view and are estimates. */
(() => {
  const Q = (M.places || {}).yz; if (!Q || !window.PLACE_KIT) return;
  const { pts, group, solid, many, label, strut, painter, middle, unit, block2, wall, fan, disc, ringOf } = window.PLACE_KIT;
  const safe = (n, f) => { try { f(); } catch (e) { console.error('yz.js: ' + n, e); } };
  const sy = surfaceY, GL = 0x3d5661, DARK = 0x353c3e, FRAME = 0xf0eee6, RAIL = 0x9cc3bb;
  const area = l => l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const car = (x, z) => (roadGrid.get(key(x, z)) || []).some(s => { if (s.w < 4) return false; const dx = s.q[0] - s.p[0], dz = s.q[1] - s.p[1], t = Math.max(0, Math.min(1, ((x - s.p[0]) * dx + (z - s.p[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s.p[0] - dx * t, z - s.p[1] - dz * t) < s.w / 2; });
  const reach = (w, max = 45) => { const c = w.W(w.L / 2, 0); for (let k = 1; k < max; k++) if (car(c[0] + w.n[0] * k, c[2] + w.n[1] * k)) return k; return 0; };
  const front = ws => { let best = ws[0], bs = -1e9; for (const w of ws) { if (w.L < 4) continue; const s = Math.min(w.L, 30) - (reach(w) || 50) * .9; if (s > bs) { bs = s; best = w; } } return best; };
  const big = ws => ws.reduce((a, b) => b.L > a.L ? b : a);

  /* walls, roof and a foot down to the lowest ground; paint: false leaves the walls to the caller */
  function shell(m, l, H, hex, roof = 0xd6d3ca, o = {}) {
    const hs = l.map(p => sy(...p)), base = o.base ?? Math.max(...hs) - .1, low = Math.min(...hs) - base - .8, sg = area(l) > 0 ? 1 : -1, up = o.up ?? .5;
    if (!o.free) ringOf(l); fan(m, l, base + H, roof);
    const ws = l.map((p, i) => { const q = l[(i + 1) % l.length], [tx, tz] = unit(p, q), w = wall(m, p, q, [(p[0] + q[0]) / 2 - tz * sg, (p[1] + q[1]) / 2 + tx * sg], base); if (hex !== null) { w.rect(0, w.L, low, .25, .03, o.foot ?? 0xa39c8e); w.rect(0, w.L, 0, H + up, 0, hex); } return w; });
    ws.base = base; ws.low = low; return ws;
  }
  const box = (m, x, z, tx, tz, w, d, y0, y1, hex, top = hex) => { const P = (a, b, y) => [x + tx * a - tz * b, y, z + tz * a + tx * b], c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]; c.forEach((p, i) => { const q = c[(i + 1) % 4]; m.quad(P(...p, y0), P(...q, y0), P(...q, y1), P(...p, y1), hex); }); m.quad(P(...c[0], y1), P(...c[1], y1), P(...c[2], y1), P(...c[3], y1), top); };
  const pane = (w, s0, s1, y0, y1, hex = GL, fr = FRAME) => { w.rect(s0 - .1, s1 + .1, y0 - .1, y1 + .1, .03, fr); w.rect(s0, s1, y0, y1, .06, hex); if (s1 - s0 > 1.3) w.rect((s0 + s1) / 2 - .04, (s0 + s1) / 2 + .04, y0, y1, .08, fr); };
  const fin = (m, w, s, y0, y1, d, hex, o0 = 0) => m.quad(w.W(s, y0, o0), w.W(s, y0, d), w.W(s, y1, d), w.W(s, y1, o0), hex);
  const rails = (w, s0, s1, y, o, hex = 0x5b6266) => { for (const h of [.35, .65, .95]) w.rect(s0, s1, y + h, y + h + .05, o, hex); for (let s = s0; s <= s1; s += 1.6) w.rect(s, s + .06, y, y + 1, o, hex); };
  const solar = (m, x, z, y) => { m.quad([x - .9, y + .2, z + .9], [x + .9, y + .2, z + .9], [x + .9, y + 1.2, z - .5], [x - .9, y + 1.2, z - .5], 0x27384a); box(m, x, z - .8, 1, 0, 1.3, .55, y + 1, y + 1.55, 0xf2f2ef); };
  const roofSpots = (l, step, r) => { const c = middle(l), [tx, tz] = unit(l[0], l[1]), o = []; for (let a = -40; a <= 40; a += step) for (let b = -40; b <= 40; b += step) { const x = c[0] + tx * a - tz * b, z = c[1] + tz * a + tx * b; if ([[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]].every(e => inPolygon(x + e[0], z + e[1], l))) o.push([x, z]); } return o; };
  const board = (g, w, s, y, o, W, H, text, bg, fg) => { const p = w.W(s, y, o); label(g, text, '', W, H, p[0], p[1], p[2], w.ry, bg, fg); };

  const all = Q.b.map(([kind, H, flat, n, name]) => ({ kind, H, l: pts(flat), n, name }));
  const inHouse = (x, z) => all.some(b => { const p = b.l[0]; return Math.abs(p[0] - x) < 90 && Math.abs(p[1] - z) < 90 && inPolygon(x, z, b.l); });

  const green = { hedge: [], bougain: [], bush: [], palm: [], olive: [], ficus: [] };
  const open = (x, z, r = 1) => !onRoad(x, z, r) && !inHouse(x, z) && !inHouse(x + r, z) && !inHouse(x - r, z) && !inHouse(x, z + r) && !inHouse(x, z - r);
  const garden = (ws, e, n) => { // low plants along the walls, a tree in a corner
    const ry = w => -Math.atan2(-w.n[0], w.n[1]); ws.forEach((w, i) => { if (w.L < 5) return; for (let s = 1.5; s < w.L - 1; s += 2.6) { const k = rnd(n + s, i), p = w.W(s, 0, 1.3); if (k > .55 || w === e && k > .25 || !open(p[0], p[2], .7)) continue; green[k < .2 ? 'hedge' : k < .3 ? 'bougain' : 'bush'].push([p[0], p[2], ry(w)]); } });
    const w = ws[n % ws.length], p = w.W(w.L * .15, 0, 3); if (n % 5 < 4 && open(p[0], p[2], 1.4)) green[['palm', 'olive', 'ficus', 'olive'][n % 4]].push([p[0], p[2], n]); };
  const make = {
    /* two-storey stone cube: glass balcony, dark gate, vertical glass, a room and a railing on the flat roof */
    villa(g, m, l, H, n) {
      const hex = [0xe9e2d0, 0xf0eee7, 0xddd0b4, 0xe2dccd, 0xe6d8bd, 0xf3f1ea, 0xd8cdb8][n % 7], trim = [0x6b4a35, 0x3b4044, 0x8a6d4c, 0x4a4f52][(n >> 2) % 4], ws = shell(m, l, H, hex, 0xe2e0d8, { foot: [0xd3cab4, 0xd5d1c5, 0xc8ba9d, 0xccc4b2, 0xcfc0a4, 0xd8d5cb, 0xc2b69f][n % 7] }), e = front(ws), F = 3.25, c = middle(l);
      ws.forEach((w, i) => { if (w.L < 2.4) return; w.rect(0, w.L, F - .08, F, .02, 0xbdb29b);
        if (w === e) return; const k = Math.max(1, Math.floor(w.L / 4)), a = w.L / k; for (let j = 0; j < k; j++) { const s = (j + .5) * a, r = rnd(n + i, j); if (r < .22) pane(w, s - .4, s + .4, .9, 5.7, DARK); else { const W = r < .6 ? .55 : .95; pane(w, s - W, s + W, 1, 2.4); if (r > .3) pane(w, s - W, s + W, F + 1, F + 2.4); else pane(w, s - .9, s + .9, F + 1.8, F + 2.3); } } });
      const L = e.L, flip = n % 2, X = s => flip ? L - s : s, R = (a, b, y0, y1, o, h) => e.rect(Math.min(X(a), X(b)), Math.max(X(a), X(b)), y0, y1, o, h), split = L * .6;
      R(.5, split - .3, .1, 2.6, .05, GL); for (let s = .5; s < split; s += 1.5) R(s, s + .07, .1, 2.6, .08, trim); if (L > 7) { R(split + .3, Math.min(L - .3, split + 2.9), 0, 2.4, .06, trim); for (let y = .5; y < 2.4; y += .5) R(split + .3, Math.min(L - .3, split + 2.9), y, y + .05, .08, 0xb9b3a6); }
      const d = 1.5, A = Math.min(X(.2), X(split)), Z = Math.max(X(.2), X(split)); e.rect(A + .2, Z - .2, F + .1, F + 2.6, .05, DARK); e.slab(A, Z, F, d, hex); if (n % 3) e.rect(A, Z, F + .05, F + 1, d, n % 3 === 1 ? RAIL : 0xd5dcd8); else e.rect(A, Z, F, F + 1, d, hex);
      if (n % 4 < 2) { e.slab(A, Z, H + .3, d + .1, hex); for (const s of [A, Z]) fin(m, e, s, F, H + .3, d + .1, hex); } // the stone frame around the balcony
      if (L - split > 2) { const s = X((split + L) / 2); pane(e, s - .6, s + .6, F + .7, F + 2.4); if (n % 5 === 0) R(split + .1, L - .1, F + .1, H + .4, .02, trim); }
      const [tx, tz] = unit(l[0], l[1]), top = ws.base + H, wide = Math.sqrt(Math.abs(area(l))); if (n % 3 !== 1 && inPolygon(c[0], c[1], l)) { const W = wide * .5; box(m, c[0] - e.n[0] * wide * .12, c[1] - e.n[1] * wide * .12, tx, tz, W, W * .8, top, top + 2.7, hex, 0xe8e6df); box(m, c[0] - e.n[0] * wide * .12, c[1] - e.n[1] * wide * .12, tx, tz, W * .6, W * .8 + .1, top + .4, top + 2.2, GL); }
      if (n % 5 < 3) rails(e, .1, L - .1, H + .45, -.05);
      const spots = roofSpots(l, 3, 1.4); if (spots.length) solar(m, ...spots[n % spots.length], top);
      garden(ws, e, n);
      // garden wall with a gate, between the house and the street
      const k = reach(e, 16); if (k > 5) { const o = k - 2; const clear = [0, .5, 1].every(t => { const p = e.W(L * t, 0, o); return !car(p[0], p[2]) && !inHouse(p[0], p[2]); }); if (clear) { const P = (s, h, q) => { const p = e.W(s, 0, q); return [p[0], sy(p[0], p[2]) + h, p[2]]; }, part = (a, b, h, col) => { for (const q of [o, o - .22]) m.quad(P(a, -.3, q), P(b, -.3, q), P(b, h, q), P(a, h, q), col); m.quad(P(a, h, o), P(b, h, o), P(b, h, o - .22), P(a, h, o - .22), col); }; const s = X(L * .8), s0 = Math.max(.2, s - 1.5), s1 = Math.min(L - .2, s + 1.5); part(0, s0, 1.5, hex); part(s1, L, 1.5, hex); part(s0, s1, 1.7, trim); part(s0 + .5, s0 + .7, 1.71, 0xd9dcda); const a = P(0, 0, o), b = P(L, 0, o); block2([a[0], a[2]], [b[0], b[2]]); } }
    },

    /* ten and more floors of pale stone: open ground floor, stacks of deep balconies, a crown of beams on the roof */
    tower(g, m, l, H, n) {
      const tone = [[0xe6dfcf, 0xe0d8c6, 0xc9b48e], [0xeeebe2, 0xe7e3d8, 0xd2c09c], [0xdcd0b8, 0xd5c8ae, 0xb99f78]][n % 3], ws = shell(m, l, H, null, 0xcfccc2, { free: false }), G = 3.4, fh = (H - G) / Math.round((H - G) / 3.05), fl = Math.round((H - G) / fh), c = middle(l), base = ws.base;
      const core = l.map(p => [c[0] + (p[0] - c[0]) * .78, c[1] + (p[1] - c[1]) * .78]); shell(m, core, G, 0xcabfa8, 0xcabfa8, { base, free: true, up: 0 }).forEach(w => { if (w.L > 5) w.rect(w.L / 2 - 1.8, w.L / 2 + 1.8, .1, 2.7, .05, GL); }); fan(m, l, base + G, 0xbdb5a4);
      for (const w of ws) { const L = w.L; w.rect(0, L, ws.low, .15, .02, 0xa39c8e);
        for (let s = 0; s < L; s += 5) w.rect(s, Math.min(L, s + .8), 0, G, 0, tone[0]);
        for (let f = 0; f < fl; f++) { const y = G + f * fh; w.rect(0, L, y, y + fh, 0, tone[f % 2]); w.rect(0, L, y, y + .07, .02, 0xb9ae98); } w.rect(0, L, H, H + 1, 0, tone[0]);
        if (L < 3) continue; const bays = L > 19 ? [[L * .27, 3], [L * .73, 3]] : L > 11 ? [[L / 2, 3.3]] : [], taken = s => bays.some(([b, r]) => Math.abs(s - b) < r + 1.1);
        for (const [b, r] of bays) { const s0 = b - r, s1 = b + r, D = 1.6; for (let f = 0; f < fl; f++) { const y = G + f * fh, q = rnd(n + f, b); w.rect(s0, s1, y + .1, y + fh - .15, .04, DARK); w.rect(b - .1, b + .1, y + .1, y + fh, .08, tone[0]); w.slab(s0, s1, y, D, tone[1]); if (q < .16) { w.rect(s0, b, y + .05, y + fh - .2, D - .1, 0x4f6a70); w.rect(b, s1, y + .05, y + 1, D, RAIL); } else w.rect(s0, s1, y + .05, y + 1.02, D, n % 2 ? RAIL : 0x6f6a5c); }
          for (const s of [s0, b, s1]) { fin(m, w, s - .15, G, H + 3, D, tone[0]); fin(m, w, s + .15, G, H + 3, D, tone[0]); w.rect(s - .15, s + .15, G, H + 3, D + .01, tone[0]); fin(m, w, s, H, H + 3, 0, tone[0], -2.4); } w.slab(s0 - .15, s1 + .15, H + 3, D, tone[0], -.3); w.slab(s0 - .15, s1 + .15, H + 3, -2.1, tone[0], -2.4); }
        if (!bays.length && L > 6) { w.rect(L / 2 - .7, L / 2 + .7, G, H + 1, .03, tone[2]); for (let f = 0; f < fl; f++) w.rect(L / 2 - .4, L / 2 + .4, G + f * fh + 1.3, G + f * fh + 2.1, .06, GL); }
        const k = Math.max(1, Math.floor(L / 3.2)), a = L / k; for (let i = 0; i < k; i++) { const s = (i + .5) * a; if (taken(s) || !bays.length && Math.abs(s - L / 2) < 1.6) continue; const W = i % 2 ? .4 : .7; for (let f = 0; f < fl; f++) pane(w, s - W, s + W, G + f * fh + 1, G + f * fh + 2.2); } }
      const [tx, tz] = unit(l[0], l[1]), r = Math.sqrt(Math.abs(area(l))); if (inPolygon(c[0], c[1], l)) { box(m, c[0], c[1], tx, tz, r * .5, r * .42, base + H, base + H + 3.2, tone[1], 0xcfccc2); box(m, c[0], c[1], tx, tz, r * .22, r * .22, base + H + 3.2, base + H + 5.6, tone[0]); }
      roofSpots(l, 3.2, 2).forEach((p, i) => { if (Math.hypot(p[0] - c[0], p[1] - c[1]) > r * .38 && i % 2) solar(m, p[0], p[1], base + H); });
      if (H > 34) { const e = front(ws); e.slab(e.L / 2 - 4, e.L / 2 + 4, G, 3, tone[2]); }
    },

    /* four floors in a long row: every entrance has its own bay of balconies, terraces on the roof */
    row(g, m, l, H, n, name) {
      const hex = [0xe6ddc9, 0xece8dc][n % 2], ws = shell(m, l, H, hex, 0xd6d3ca), fh = H / 4; for (const w of ws) { for (let f = 1; f < 4; f++) w.rect(0, w.L, f * fh - .05, f * fh, .02, 0xbcb19b); if (w.L < 6) continue; const k = Math.max(1, Math.round(w.L / 8)), a = w.L / k;
        if (w.L < 20) { for (let i = 0; i < k * 2; i++) for (let f = 0; f < 4; f++) pane(w, (i + .5) * a / 2 - .6, (i + .5) * a / 2 + .6, f * fh + 1, f * fh + 2.2); continue; }
        for (let i = 0; i < k; i++) { const s = i * a; for (let f = 0; f < 4; f++) { const y = f * fh, b = s + a * .06, e = s + a * .56; w.rect(b, e, y + .1, y + 2.6, .05, f ? DARK : GL); if (f) { w.slab(b - .1, e + .1, y, 1.7 - (f === 3 ? .5 : 0), hex); w.rect(b - .1, e + .1, y, y + 1, 1.7 - (f === 3 ? .5 : 0), (i + f) % 3 ? hex : RAIL); } pane(w, s + a * .7 - .1, s + a * .7 + 1, y + 1, y + 2.2); } fin(m, w, s + a * .03, 0, H + 1.2, 1.8, hex); w.rect(s + a * .9, s + a * .95, 1, H - .5, .05, GL); w.slab(s + a * .06, s + a * .56, H + 2.4, 1.2, 0xcdbf9f, -2.2); } }
      const c = middle(l), [tx, tz, L] = unit(...[0, 1].map(i => big(ws).W(i * big(ws).L, 0)).map(p => [p[0], p[2]])), k = Math.round(L / 8); for (let i = 0; i < k; i++) { const o = (i + .5) * L / k - L / 2, x = c[0] + tx * o, z = c[1] + tz * o; if (!inPolygon(x, z, l)) continue; box(m, x, z, tx, tz, 3.4, 4, ws.base + H, ws.base + H + 2.4, hex); solar(m, x + tx * 3, z + tz * 3, ws.base + H); }
      if (name) { const w = ws.filter(w => w.L > 6).sort((a, b) => a.W(a.L / 2, 0)[0] - b.W(b.L / 2, 0)[0])[0]; w.rect(w.L / 2 - 2.4, w.L / 2 + 2.4, 0, 3, .08, 0x5a4630); board(g, w, w.L / 2, 3.5, .3, Math.min(7, w.L - .4), .9, name, '#efe6cc', '#5a4320'); }
    },

    /* Shirat HaYam: cubes of cream stone with a grey belt, groups of slit windows, grey entrance block */
    shirat(g, m, l, H, n, name) {
      const ws = shell(m, l, H, 0xe8dfca, 0xdad7cd), e = front(ws), y = ws.base; for (const w of ws) { for (let h = .9; h < H; h += .9) w.rect(0, w.L, h, h + .03, .02, 0xcabfa6); w.rect(0, w.L, H - 1.5, H - .95, .04, 0x92938f); if (w.L < 4) continue; const k = Math.max(1, Math.floor(w.L / 6)), a = w.L / k; for (let i = 0; i < k; i++) { const s = (i + .5) * a; if ((i + n) % 2) for (const d of [-1.1, 0, 1.1]) for (const f of [1.5, 4.4]) w.rect(s + d - .28, s + d + .28, f, f + .9, .05, DARK); else for (const f of [1, 4.2]) { pane(w, s - 1.4, s + 1.4, f, f + 1.5, GL, 0x8c8f8e); w.rect(s - 1.4, s + 1.4, f + .75, f + .8, .09, 0x8c8f8e); } } }
      const spots = roofSpots(l, 3.4, 1.5); spots.forEach((p, i) => { if (i % 3 !== 1) m.quad([p[0] - 1.5, y + H + .3, p[1] + 1.4], [p[0] + 1.5, y + H + .3, p[1] + 1.4], [p[0] + 1.5, y + H + 1, p[1] - 1.4], [p[0] - 1.5, y + H + 1, p[1] - 1.4], 0x2c4360); });
      if (name) { const c = e.L / 2, W = Math.min(4, e.L / 2 - .5); e.rect(c - W, c + W, 0, 4.2, .5, 0x8f918f); e.slab(c - W, c + W, 4.3, 2.4, 0x7f8280); e.rect(c - W + .6, c + W - .6, .05, 2.7, .55, GL); board(g, e, c, 4.85, 2.3, W * 1.8, 1, 'בית ספר שירת הים', '#f6f3ea', '#1f5c8a'); }
    },

    /* Makif 11: long white three-storey wings with window bands and panels on the roof */
    makif(g, m, l, H, n, name) {
      H = 10.6; const ws = shell(m, l, H, 0xefece3, 0xe1e0db, { up: .8 }), y = ws.base; for (const w of ws) { w.rect(0, w.L, 0, .9, .03, 0xc3b69b); if (w.L < 3) continue; for (let f = 0; f < 3; f++) { const b = f * 3.5; w.rect(.5, w.L - .5, b + 1.1, b + 2.5, .05, GL); for (let s = .5; s < w.L - .4; s += 1.7) w.rect(s, s + .12, b + 1.1, b + 2.5, .09, FRAME); w.slab(.3, w.L - .3, b + 2.8, .55, 0xdcd8cc); if (w.L > 14) w.rect(w.L * .42, w.L * .42 + 2.2, b, b + 3.5, .12, 0xc9a673); } w.rect(0, w.L, H + .5, H + .85, .08, 0xbfb8a6); }
      roofSpots(l, 4, 1.8).forEach((p, i) => { if (i % 4) m.quad([p[0] - 1.7, y + H + .3, p[1] + 1.5], [p[0] + 1.7, y + H + .3, p[1] + 1.5], [p[0] + 1.7, y + H + 1.1, p[1] - 1.5], [p[0] - 1.7, y + H + 1.1, p[1] - 1.5], 0x2c4360); else box(m, p[0], p[1], 1, 0, 1.4, 1, y + H, y + H + 1, 0xc9cccb); });
      if (name || n === 2610) { const e = n === 2610 ? big(ws) : front(ws), c = e.L / 2; e.rect(c - 5, c + 5, 0, 5, .4, 0xc9a673); e.rect(c - 4, c + 4, .05, 3, .45, GL); e.slab(c - 6, c + 6, 3.6, 3, 0xdcd8cc); board(g, e, c, 4.35, .5, 9, 1.1, 'בית ספר מקיף י"א', '#ffffff', '#1d3f73'); }
    },
    hall(g, m, l, H) { H = 9.5; const ws = shell(m, l, H, 0xe6e4dd, 0xf6f6f4, { up: .3 }); for (const w of ws) { w.rect(0, w.L, 5.6, H + .3, .06, 0xc4cacc); for (let s = .4; s < w.L; s += .9) w.rect(s, s + .06, 5.6, H + .3, .09, 0xa3abae); if (w.L > 7) w.rect(1, w.L - 1, 4.3, 5.3, .05, GL); } const e = front(ws); e.rect(e.L / 2 - 2, e.L / 2 + 2, .05, 2.8, .08, GL); board(g, e, e.L / 2, 3.6, .2, Math.min(9, e.L - 1), 1, 'אולם ספורט מקיף י"א', '#ffffff', '#1d3f73'); },

    /* kindergarten: low stone building with red frames, tall fence and orange, pink and blue sails over the yard */
    kid(g, m, l, H, n) { H = 3.7; const ws = shell(m, l, H, 0xe6d6b8, 0xd9d6cc, { up: .4 }), e = front(ws); for (const w of ws) { w.rect(0, w.L, H + .15, H + .42, .05, 0xb8452f); const k = Math.floor(w.L / 3); if (w !== e) for (let i = 0; i < k; i++) { const s = (i + .5) * w.L / k; pane(w, s - .75, s + .75, 1, 2.4, GL, 0xc94a30); } } const c = e.L / 2; pane(e, c - .9, c + .9, .1, 2.4, GL, 0x2f7fb5); e.slab(c - 1.8, c + 1.8, 2.8, 1.6, 0xe2a52b); board(g, e, c, 3.35, .4, Math.min(4.6, e.L - .4), .7, 'גן ילדים', '#fff6d8', '#c2452d'); },

    syn(g, m, l, H, n, name) { H = 7.6; const ws = shell(m, l, H, 0xe9dfc8, 0xe6e4dc, { up: .7 }), e = front(ws); for (const w of ws) { for (let y = .8; y < H; y += .8) w.rect(0, w.L, y, y + .03, .02, 0xcabd9d); w.rect(0, w.L, H + .3, H + .75, .1, 0xcdbd98); if (w.L > 3.4 && w !== e) { const k = Math.floor(w.L / 2.6); for (let i = 0; i < k; i++) { const s = (i + .5) * w.L / k; w.rect(s - .5, s + .5, 1.4, 5.4, .05, 0x4c5f6b); w.rect(s - .3, s + .3, 5.4, 5.8, .05, 0x4c5f6b); } } } const c = e.L / 2; e.rect(c - 1.5, c + 1.5, 0, 3, .1, 0x5a4330); e.slab(c - 2.4, c + 2.4, 3.3, 1.5, 0xcdbd98); board(g, e, c, 4.4, .3, Math.max(5, Math.min(8, e.L - .2)), 1, name || 'בית כנסת', '#efe6cc', '#5a4320'); },
    chabad(g, m, l, H, n) { const ws = shell(m, l, H, 0xece4d2, 0xe0ddd4), e = front(ws); for (const w of ws) { w.rect(0, w.L, 3.5, 3.75, .06, 0xc9b88f); const k = Math.floor(w.L / 3); if (w !== e) for (let i = 0; i < k; i++) for (const y of [1, 4.6]) { const s = (i + .5) * w.L / k; pane(w, s - .6, s + .6, y, y + 1.6); } } const c = e.L / 2; e.rect(c - 1.6, c + 1.6, .05, 2.8, .08, GL); e.slab(c - 2.6, c + 2.6, 3.2, 1.8, 0xc9b88f); board(g, e, c, 5, .25, Math.min(11, e.L - .4), 1.3, 'מרכז "אור מנחם" חב"ד', '#f4eedf', '#1f3f7a'); },
    podium(g, m, l, H, n) { H = 4.6; const ws = shell(m, l, H, 0xddd2bb, 0xc9c4b6, { up: 1 }); for (const w of ws) { w.rect(0, w.L, 3.6, 4, .1, 0xb9a47c); for (let s = 1; s < w.L - 4; s += 5) w.rect(s, s + 4, .1, 3.2, .05, s % 2 ? GL : 0x59625f); } },
    club(g, m, l, H) { H = 4.2; const ws = shell(m, l, H, 0xefece4, 0xf2f1ec); for (const w of ws) if (w.L > 5) { w.rect(1, w.L - 1, .1, 3, .05, 0x5f8890); for (let s = 1; s < w.L - 1; s += 2) w.rect(s, s + .1, .1, 3, .08, FRAME); w.slab(0, w.L, 3.5, 1.6, 0xe6e2d8); } },

    /* Nitzanim centre: pale stone, belts of dark green granite, pink portals; a terrace with a railing on the roof */
    nitzanim(g, m, l, H) {
      const ws = shell(m, l, H, 0xece8dd, 0xbeb8aa, { up: .3 }), green = 0x5d6b62, pink = 0xd9b8a2, e = front(ws), sold = [['מחסני להב', '#c22f27'], ['מכבי פארם', '#1f4f9f'], ['קפה', '#4a3324'], ['מאפייה', '#8a5a1f']]; let t = 0;
      for (const w of [...ws].sort((a, b) => (reach(a) || 60) - (reach(b) || 60))) { for (const y of [4.3, 6.1]) w.rect(0, w.L, y, y + .45, .05, green); for (const y of [2.6, 3.4, 5.4]) w.rect(0, w.L, y, y + .1, .04, pink); rails(w, 0, w.L, H + .3, 0, 0xb59a5c); if (w.L < 5) continue; const k = Math.max(1, Math.round(w.L / 6)), a = w.L / k, shops = w.n[1] < .5 || w.L < 27; if (w.L > 20) board(g, w, w.L / 2, 5.3, .25, 14, 1.4, 'מרכז מסחרי ניצנים', '#ffffff', '#a02c2c');
        for (let i = 0; i < k; i++) { const s = (i + .5) * a, r = Math.min(2, a / 2 - .5); w.rect(s - r - .45, s + r + .45, 0, 3.3, .08, green); w.rect(s - r - .25, s + r + .25, 0, 3.1, .1, pink); w.rect(s - r, s + r, 0, 2.85, .12, shops ? 0x3f5a66 : 0xeeebe2); if (shops && i % 2 === 0 && t < sold.length) { board(g, w, s, 3.75, .3, Math.min(5, a - .4), .85, sold[t][0], '#ffffff', sold[t][1]); t++; } } }
      board(g, e, e.L / 2, 6.9, .3, Math.min(10, e.L - .5), 1.1, 'מרכז ניצנים', '#ffffff', '#a02c2c');
    }
  };

  /* buildings are merged by blocks of 250 m */
  const cells = new Map(), cell = c => { const i = Math.floor(c[0] / 250), j = Math.floor(c[1] / 250), k = i + ',' + j; if (!cells.has(k)) { const o = [(i + .5) * 250, (j + .5) * 250]; cells.set(k, { hi: [group(...o, 3500), painter()], lo: [group(...o, 1500), painter()] }); } return cells.get(k); };
  all.forEach((b, i) => safe(b.kind + ' ' + i, () => { const a = cell(middle(b.l)), [g, m] = b.kind === 'tower' || b.kind === 'row' || b.kind === 'makif' ? a.hi : a.lo; make[b.kind](g, m, b.l, b.H, b.n, b.name); }));
  for (const a of cells.values()) for (const [g, m] of [a.hi, a.lo]) m.mesh(g);

  safe('gardens', () => { const near = group(-2240, 3270, 900), far = group(-2240, 3270, 1500); for (const [k, l] of Object.entries(green)) many(k === 'palm' || k === 'olive' || k === 'ficus' ? far : near, PROTO[k], l, (d, p, i) => { d.rotation.y = p[2]; d.scale.setScalar(k === 'ficus' ? .5 : k === 'palm' ? .75 : k === 'olive' ? .8 : .85 + (i % 3) * .1); }); });

  /* ---------- the open spaces ---------- */
  const g = group(-2240, 3270, 1500), m = painter(), parts = [];
  const square = (x, z, w, d, ry, hex, h = 4) => { const C = Math.cos(ry), D = Math.sin(ry), y = sy(x, z), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => [x + C * a * w / 2 - D * b * d / 2, y + h + (i % 2 ? .9 : 0), z + D * a * w / 2 + C * b * d / 2]), mid = [x, y + h, z]; k.forEach((p, i) => { m.quad(p, k[(i + 1) % 4], mid, mid, hex); parts.push(strut([p[0], y - .5, p[2]], p, .07, 0xd8dada)); }); };
  safe('sails', () => {
    const A = .53; for (const [x, z, w, d, hex] of [[-2486, 3083, 12, 12, 0xe79aa6], [-2476, 3091, 8, 7, 0x3f74a8], [-2449, 3107, 9, 9, 0xe9eaea], [-2413, 3112, 9, 9, 0xe9eaea], [-2404, 3117, 9, 9, 0x9fb6cf], [-2395, 3122, 9, 9, 0x35608f], // along the promenade
      [-1735, 3556, 11, 10, 0x4f87c4], [-1755, 3597, 14, 8, 0x2f5f9f], [-1801, 3493, 9, 7, 0x2f78b8], [-1782, 3500, 9, 7, 0x2f78b8]]) square(x, z, w, d, A, hex);
    for (const [x, z, n, ry] of [[-2481, 3131, 4, 1.83], [-2547, 3284, 4, 1.83], [-2072, 3478, 5, .2]]) for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 6; square(x + Math.cos(ry) * o, z + Math.sin(ry) * o, 5.8, 7, ry, i % 2 ? 0xe8623a : 0xef7a4c, 4.6); }
    [[0xe0508f, -1952, 3452], [0x5a5fc0, -1950, 3462], [0xe23f4f, -1948, 3473], [0x3f9ad0, -1944, 3484], [0xe0508f, -1956, 3494]].forEach(([hex, x, z]) => square(x, z, 7, 8, .5, hex, 3.6));
  });
  safe('playgrounds', () => {
    // six-pointed pink canopy by Avnei Hoshen
    { const c = [-2291, 3369], y = sy(...c), k = Array.from({ length: 12 }, (_, i) => { const t = i / 12 * Math.PI * 2, r = i % 2 ? 6 : 8.5; return [c[0] + Math.cos(t) * r, y + (i % 2 ? 4.6 : 3.8), c[1] + Math.sin(t) * r]; }), top = [c[0], y + 6.4, c[1]]; k.forEach((p, i) => { m.quad(p, k[(i + 1) % 12], top, top, i % 2 ? 0xd98cc0 : 0xe3a0cd); if (i % 2 === 0) parts.push(strut([p[0], y - .4, p[2]], p, .09, 0xe6e6e2)); }); }
    // the big lattice of purple triangles between Sapir and Pnina streets
    { const [a, b, c, d] = [[-2016, 3362], [-1996, 3375], [-2015, 3406], [-2028, 3401]], F = (u, v) => [0, 1].map(k => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v), y = Math.max(...[a, b, c, d].map(p => sy(...p))) + 5.2, T = (u, v) => { const p = F(u, v); return [p[0], y, p[1]]; };
      for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const u = i / 4, v = j / 7, U = u + .25, V = v + 1 / 7, k = (i + j) % 2, t = k ? [T(u, v), T(U, v), T(U, V)] : [T(u, v), T(U, v), T(u, V)]; m.quad(t[0], t[1], t[2], t[2], (i * 3 + j) % 3 ? 0x7d68a0 : 0xa795c2); for (const [p, q] of [[T(u, v), T(U, v)], [T(u, v), T(u, V)], [t[1], t[2]]]) parts.push(strut(p, q, .09, 0xe6e6ea)); }
      parts.push(strut(T(1, 0), T(1, 1), .09, 0xe6e6ea), strut(T(0, 1), T(1, 1), .09, 0xe6e6ea)); for (const u of [0, .5, 1]) for (const v of [0, .34, .67, 1]) { const p = T(u, v); parts.push(strut([p[0], sy(p[0], p[2]) - .4, p[2]], p, .13, 0xdededf)); } }
    for (const [x, z] of [[-2291, 3369], [-2010, 3378], [-2014, 3392], [-2486, 3085], [-1735, 3558]]) { const y = sy(x, z); fan(m, disc([x, z], 5.5, 20), y + .16, 0xb5583f); parts.push([B(1.5, .12, 1.5), 0xe2a52b, x - 1.5, y + 1.6, z], ...[[-.7, -.7], [.7, -.7], [.7, .7], [-.7, .7]].map(s => [B(.1, 2.8, .1), 0x2f7fb5, x - 1.5 + s[0], y + 1.4, z + s[1]]), [new THREE.ConeGeometry(1.3, .9, 4), 0x3f9a5f, x - 1.5, y + 3.2, z, Math.PI / 4], strut([x - .8, y + 1.6, z], [x + 2.6, y + .3, z], .24, 0xd8412f)); block2([x - 2.3, z], [x - .7, z]); }
  });
  safe('plaza', () => { // where the paths of the park meet
    const c = [-2239, 3226], y = Math.max(...disc(c, 9, 12).map(p => sy(...p))) + .1, n = 24, r0 = disc(c, 2.4, n), r1 = disc(c, 9, n); r0.forEach((p, i) => { const j = (i + 1) % n; m.quad([p[0], y, p[1]], [r0[j][0], y, r0[j][1]], [r1[j][0], y, r1[j][1]], [r1[i][0], y, r1[i][1]], i % 2 ? 0xd0b59b : 0xb9a48f); m.quad([r1[i][0], y - .6, r1[i][1]], [r1[j][0], y - .6, r1[j][1]], [r1[j][0], y, r1[j][1]], [r1[i][0], y, r1[i][1]], 0xb9a48f); }); fan(m, r0, y, 0xe0d2bd);
  });
  safe('pool', () => { // the pool between the two towers on Bareket street
    const c = [-2549, 3021], a = .31, y = Math.max(...[[0, 0], [-14, -8.5], [14, -8.5], [14, 8.5], [-14, 8.5], [0, -8.5], [0, 8.5], [7, 0], [-7, 0]].map(([u, v]) => sy(c[0] + Math.cos(a) * u - Math.sin(a) * v, c[1] + Math.sin(a) * u + Math.cos(a) * v))) + .15, P = (u, v, h = 0) => [c[0] + Math.cos(a) * u - Math.sin(a) * v, y + h, c[1] + Math.sin(a) * u + Math.cos(a) * v], R = (u, v, h, hex) => m.quad(P(-u, -v, h), P(u, -v, h), P(u, v, h), P(-u, v, h), hex); R(14, 8.5, 0, 0xdcd3bf); R(11, 5, .03, 0x3f9fd6); for (const v of [-2.5, 0, 2.5]) m.quad(P(-11, v - .08, .05), P(11, v - .08, .05), P(11, v + .08, .05), P(-11, v + .08, .05), 0x2b6fa8); const k = [[-14, -8.5], [14, -8.5], [14, 8.5], [-14, 8.5]].map(p => { const q = P(...p); return [q[0], q[2]]; }); ringOf(k); k.forEach((p, i) => { const q = k[(i + 1) % 4]; m.quad([p[0], y - 2, p[1]], [q[0], y - 2, q[1]], [q[0], y + 1, q[1]], [p[0], y + 1, p[1]], 0xe3dccb); }); for (let u = -11; u <= 11; u += 3.6) { const p = P(u, 6.8, .3); parts.push([B(.8, .25, 1.9), 0xf4f4f0, p[0], p[1], p[2], -a]); }
  });
  safe('courts', () => { for (const flat of Q.courts || []) { // red ball courts beside the two schools
    const l = pts(flat), c = middle(l); let [ux, uz, L] = unit(l[0], l[1]), [vx, vz, K] = unit(l[1], l[2]); if (K > L) [ux, uz, L, vx, vz, K] = [vx, vz, K, ux, uz, L]; const y = Math.max(...l.map(p => sy(...p))) + .12, P = (a, b, h = 0) => [c[0] + ux * a + vx * b, y + h, c[1] + uz * a + vz * b], R = (a, b, d, e, h, hex) => m.quad(P(a, b, h), P(d, b, h), P(d, e, h), P(a, e, h), hex), A = L / 2, D = K / 2;
    R(-A, -D, A, D, 0, 0xa5493c); R(-A + 2, -D + 2, A - 2, D - 2, .02, 0xb9594a); R(-4, -3.5, 4, 3.5, .03, 0x5c7f86); const q = (a, b, d, e) => R(a, b, d, e, .05, 0xf2f2ee), a = A - 2, d = D - 2; q(-a, -d, a, -d + .1); q(-a, d - .1, a, d); q(-a, -d, -a + .1, d); q(a - .1, -d, a, d); q(-.05, -d, .05, d); for (const s of [-1, 1]) { R(s * a, -2.4, s * (a - 5.6), 2.4, .035, 0x5c7f86); const p = P(s * (a + .6), 0), b = P(s * (a - .5), 0), r = P(s * (a - .9), 0); parts.push(strut([p[0], y - .4, p[2]], [p[0], y + 3.5, p[2]], .09, 0x50565a), strut([p[0], y + 3.4, p[2]], [b[0], y + 3.4, b[2]], .06, 0x50565a), [B(.06, 1.1, 1.8), 0xf4f4f2, b[0], y + 3.4, b[2], -Math.atan2(uz, ux)], [new THREE.TorusGeometry(.24, .025, 6, 16), 0xe0602a, r[0], y + 3.05, r[2], 0, Math.PI / 2]); } } });
  safe('trees', () => {
    const line = [[-2470, 3088], [-2239, 3226], [-1974, 3362]], trees = [], bench = []; for (let i = 1; i < line.length; i++) { const [tx, tz, L] = unit(line[i - 1], line[i]); for (let s = 6; s < L - 8; s += 9) for (const o of [-6, 6]) { const p = [line[i - 1][0] + tx * s - tz * o, line[i - 1][1] + tz * s + tx * o]; if (!onRoad(p[0], p[1], .8) && !inHouse(...p) && Math.hypot(p[0] + 2239, p[1] - 3226) > 13) (Math.round(s / 9) % 5 === 2 ? bench : trees).push([...p, -Math.atan2(tz, tx) + (o > 0 ? Math.PI : 0)]); } }
    many(g, PROTO.ficus, trees, (d, p, i) => { d.scale.setScalar(.62 + (i % 4) * .06); d.rotation.y = i; }); many(g, merge([[B(2, .1, .5), 0x8a5a3a, 0, .5], [B(2, .5, .08), 0x8a5a3a, 0, .8, -.25], [B(.1, .5, .45), 0x2b2e31, -.8, .25], [B(.1, .5, .45), 0x2b2e31, .8, .25]]), bench, (d, p) => { d.rotation.y = p[2]; });
    many(group(-2070, 3200, 1500), PROTO.palm, pts(Q.palms), (d, p, i) => { d.rotation.y = i * 2; d.scale.setScalar(.9 + (i % 3) * .08); });
  });
  m.mesh(g); if (parts.length) solid(g, merge(parts));
})();
