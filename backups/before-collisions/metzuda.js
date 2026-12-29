'use strict';
/* Ashdod-Yam fortress, Amphi Ashdod and Ashdod-Yam park. Outlines: OpenStreetMap. Shapes follow photos on Wikimedia Commons (looked at,
   nothing copied): the fortress plan was read off a drone photo. The cafe front, the skate park obstacles and the sports of the three
   courts have no source and are estimates. */
(() => {
  const Z = (M.places || {}).mz; if (!Z || !window.PLACE_KIT) return;
  const { pts, group, solid, many, label, strut, painter, middle, unit, block2, fan, disc, wall } = window.PLACE_KIT;
  const safe = (n, f) => { try { f(); } catch (e) { console.error('metzuda.js: ' + n, e); } };
  const sy = surfaceY, floors = []; // raised floors people can walk on: [x0, z0, x1, z1, height(x, z)]
  const floor = (l, h) => { const xs = l.map(p => p[0]), zs = l.map(p => p[1]); floors.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (x, z) => inPolygon(x, z, l) ? h(x, z) : 0]); };
  const before = window.WALK;
  window.WALK = (x, z) => { let y = before ? before(x, z) : 0; for (const f of floors) if (x > f[0] && x < f[2] && z > f[1] && z < f[3]) y = Math.max(y, f[4](x, z)); return y; };
  const mix = (a, b, t) => a + (b - a) * t;
  const sail = (parts, x, y, z, r, h, hex, pole = 0xd8d8d4) => parts.push([new THREE.ConeGeometry(r, h * .38, 4, 1, true), hex, x, y + h * .9, z, Math.PI / 4], [Cy(.07, .09, h * 1.08), pole, x, y + h * .54, z]);
  const rail = (parts, l, y, hex, h = 1.05, step = 2) => { // posts with three bars; y is a height or a function
    const Y = typeof y === 'function' ? y : () => y;
    for (let i = 1; i < l.length; i++) { const [tx, tz, L] = unit(l[i - 1], l[i]), n = Math.max(1, Math.round(L / step));
      for (let k = 0; k < n; k++) { const a = [l[i - 1][0] + tx * L * k / n, l[i - 1][1] + tz * L * k / n], b = [l[i - 1][0] + tx * L * (k + 1) / n, l[i - 1][1] + tz * L * (k + 1) / n], ya = Y(...a), yb = Y(...b);
        parts.push(strut([a[0], ya, a[1]], [a[0], ya + h, a[1]], .035, hex)); for (const e of [1, .66, .33]) parts.push(strut([a[0], ya + h * e, a[1]], [b[0], yb + h * e, b[1]], e === 1 ? .035 : .018, hex)); } }
  };

  /* ============ the fortress ============ */
  if (Z.fort) safe('fortress', () => {
    const [NW, SW, SE, NE] = pts(Z.fort), c = middle([NW, SW, SE, NE]), g = group(...c, 1500), m = painter(), base = sy(...c), parts = [];
    // G(a, b): plan position read off the drone photo, a from the south wall (0) to the north wall (1), b from the sea (0) to the land (1)
    const G = (px, py) => { const a = (px - 225) / 775, b = (py - 205) / 485; return [0, 1].map(k => mix(mix(SW[k], NW[k], a), mix(SE[k], NE[k], a), b)); };
    const K = [0xb99a68, 0xa98a5a, 0xc6a978, 0x9c8056, 0xb08f60, 0xcdb385], hue = (a, b) => K[Math.floor(rnd(a, b) * K.length)];
    const poly = (l, y, hex) => { const p = l.map(q => G(...q)); m.quad([p[0][0], y, p[0][1]], [p[1][0], y, p[1][1]], [p[2][0], y, p[2][1]], [p[3][0], y, p[3][1]], hex); };
    /* a wall of rough stones: every corner is pushed a little, so that courses catch the light like masonry */
    function rubble(p, q, th, hf, step = .8, course = .5) {
      const [tx, tz, L] = unit(p, q), n = Math.max(1, Math.round(L / step)), H = i => Math.max(.25, hf(i / n) * (.93 + .14 * rnd(p[0] + i, p[1]))), rows = Math.max(1, Math.round(Math.max(...Array.from({ length: n + 1 }, (_, i) => H(i))) / course));
      const V = (i, j, s) => { const w = s * (th / 2 * (1.12 - .24 * j / rows) + (rnd(i + p[0], j, s + 2) - .5) * .22), t = L * i / n + (i && i < n ? (rnd(j, i + p[1], s) - .5) * .3 : 0); return [p[0] + tx * t - tz * w, base + H(i) * j / rows + (j && j < rows ? (rnd(i, j + p[0]) - .5) * .14 : j ? 0 : -.5), p[1] + tz * t + tx * w]; };
      for (let i = 0; i < n; i++) { for (const s of [-1, 1]) for (let j = 0; j < rows; j++) m.quad(V(i, j, s), V(i + 1, j, s), V(i + 1, j + 1, s), V(i, j + 1, s), hue(i + p[0], j * 7 + s)); m.quad(V(i, rows, -1), V(i + 1, rows, -1), V(i + 1, rows, 1), V(i, rows, 1), hue(i, p[1])); }
      for (const i of [0, n]) for (let j = 0; j < rows; j++) m.quad(V(i, j, -1), V(i, j, 1), V(i, j + 1, 1), V(i, j + 1, -1), hue(j, i + p[0]));
      if (Math.max(hf(0), hf(.5), hf(1)) > .55) for (const s of [-1, 1]) { const o = Math.max(0, th / 2 - .3) * s; block2([p[0] - tz * o, p[1] + tx * o], [q[0] - tz * o, q[1] + tx * o]); }
    }
    function tower(px, r, h, lean = 0) { // a round tower, broken at the top
      const o = G(...px), n = 20, rows = Math.round(h / .5), V = (i, j) => { const k = i % n, a = k / n * Math.PI * 2, R = r * (1.1 - .25 * Math.pow(j / rows, 1.5)) * (.96 + .1 * rnd(k, j + o[0])), top = h * (.78 + .22 * rnd(k, o[1])) + lean * Math.cos(a); return [o[0] + Math.cos(a) * R, base + top * j / rows - (j ? 0 : .5), o[1] + Math.sin(a) * R]; };
      for (let i = 0; i < n; i++) { for (let j = 0; j < rows; j++) m.quad(V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1), hue(i + o[0], j)); const t = [o[0], base + h * 1.02, o[1]]; m.quad(V(i, rows), V(i + 1, rows), t, t, hue(i, o[0])); }
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4, R = r - .3; block2([o[0] + Math.cos(a) * R, o[1] + Math.sin(a) * R], [o[0] + Math.cos(b) * R, o[1] + Math.sin(b) * R]); }
    }
    const W = (a, b, th, ...h) => rubble(G(...a), G(...b), th, t => { const k = t * (h.length - 1), i = Math.min(h.length - 2, Math.floor(k)); return mix(h[i], h[i + 1], k - i); });
    // sea side: ragged wall, two pinnacles beside the sea gate, the high north-west corner
    W([268, 222], [540, 236], 1.9, 5.4, 5.8, 4.8, 3.6, 5.6); tower([562, 200], 2.7, 9.2); tower([700, 206], 2.4, 7.6); W([708, 246], [965, 236], 1.9, 3.2, 4.4, 5.6, 7.2, 7.8); tower([985, 210], 3, 8.4); tower([262, 192], 2.2, 5.6);
    // land side: two half-round gate towers, thick corner blocks
    tower([222, 684], 3.1, 7.4); W([240, 682], [582, 684], 2.9, 6.6, 6, 5.2, 5.6, 6); tower([521, 702], 3.7, 6.8); tower([690, 712], 3.6, 7.2); W([640, 690], [1000, 694], 2.7, 5.4, 5.2, 5.6, 5.2, 6); tower([994, 706], 3.2, 7.6);
    W([258, 252], [248, 640], 1.5, 3.4, 2.4, 2.8, 2.2, 3.2);
    W([970, 262], [972, 374], 1.4, 4.4, 3.8, 3.4); W([972, 416], [974, 676], 1.4, 3, 2.7, 3, 4.2);
    // rooms along the walls
    for (const [a, b, h] of [[[380, 244], [380, 320], 1.6], [[434, 246], [434, 284], 1.4], [[491, 248], [491, 330], 1.5], [[285, 299], [336, 299], .9], [[330, 302], [330, 350], 1], [[276, 357], [322, 357], 1.5], [[276, 413], [334, 413], .9], [[322, 468], [374, 468], .6], [[276, 526], [372, 526], .9], [[368, 516], [368, 564], 1.3], [[605, 262], [598, 334], .9],
      [[708, 252], [708, 296], 1.6], [[760, 262], [760, 300], 1], [[808, 262], [808, 298], 1.1], [[858, 262], [858, 334], 1.9], [[912, 262], [912, 332], 1.9], [[966, 268], [966, 336], 2], [[858, 330], [880, 330], 1.7], [[897, 330], [927, 330], 1.7], [[888, 432], [956, 432], .8], [[888, 484], [954, 484], 1.2], [[888, 534], [958, 534], .9], [[886, 382], [926, 382], .6], [[733, 466], [731, 576], .7],
      [[628, 416], [634, 580], .8], [[683, 410], [681, 580], 1.2], [[374, 588], [420, 574], 1.6]]) W(a, b, .95, h, h * .8, h);
    for (const [x, y, h] of [[436, 326, 1.6], [486, 330, 1.7], [378, 362, 1.2], [375, 410, .8], [434, 388, .7], [434, 432, .7], [432, 480, .6], [428, 524, .6], [544, 326, .8], [600, 326, 1], [660, 324, .6], [712, 330, 1.2], [762, 334, 1.3], [812, 330, 1], [796, 364, 1], [862, 382, .8], [862, 432, .9], [862, 484, .9], [864, 534, .8], [861, 578, 1]]) { const p = G(x - 9, y), q = G(x + 9, y); rubble(p, q, 1.2, () => h, .7, .4); }
    for (const x of [424, 462, 510, 556, 600]) W([x, 578], [x, 660], 1, 2.6, 3.4, 4.2);
    // vaults below the viewing deck: piers with pointed arches, dark inside
    { const p = G(652, 580), q = G(905, 582), w = wall(m, p, q, G(780, 660), base), n = 6, T = 4.5; block2(p, q);
      for (let k = 0; k < n; k++) { const s0 = w.L * k / n, bay = w.L / n, half = k < 3 ? 1.35 : .75, spring = k < 3 ? 1.7 : 1.5, mid = s0 + bay / 2;
        const top = s => { const d = Math.abs(s - mid) / half; return d >= 1 ? 0 : spring + half * 1.15 * Math.sqrt(1 - d * d); };
        for (let i = 0; i < 14; i++) { const a = s0 + bay * i / 14, b = s0 + bay * (i + 1) / 14, h = top((a + b) / 2); for (let y = h; y < T; y += .5) w.rect(a, b, y, Math.min(T, y + .5), .04 + .08 * rnd(a, y), hue(i + k * 14, y * 2)); }
        w.rect(mid - half, mid + half, 0, spring + half * 1.1, -2.6, 0x2b2419); }
      // the deck itself: timber boards on steel, white railing, stairs on the land side
      const D = [G(661, 594), G(902, 596), G(901, 672), G(660, 670)], top = base + 5.1; for (let i = 0; i < 24; i++) { const P = (t, s) => [mix(mix(D[0][0], D[1][0], t), mix(D[3][0], D[2][0], t), s), top, mix(mix(D[0][1], D[1][1], t), mix(D[3][1], D[2][1], t), s)]; m.quad(P(i / 24, 0), P((i + 1) / 24, 0), P((i + 1) / 24, 1), P(i / 24, 1), [0x6d655b, 0x776e62, 0x655d53][i % 3]); }
      for (let i = 0; i < 4; i++) { const a = D[i], b = D[(i + 1) % 4]; m.quad([a[0], top - .35, a[1]], [b[0], top - .35, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], 0xd9d6cc); parts.push(strut([a[0], base, a[1]], [a[0], top, a[1]], .1, 0xd9d6cc)); }
      rail(parts, [D[0], D[1], D[2]], top, 0xe6e4dc, 1.1, 1.2); rail(parts, [D[3], D[0]], top, 0xe6e4dc, 1.1, 1.2);
      const s0 = G(612, 640), s1 = G(660, 640), v = unit(D[0], D[3]), R = [[s0[0] - v[0] * .1, s0[1] - v[1] * .1], [s1[0], s1[1]], [s1[0] + v[0] * 1.7, s1[1] + v[1] * 1.7], [s0[0] + v[0] * 1.7, s0[1] + v[1] * 1.7]], [ux, uz, UL] = unit(s0, s1);
      const run = 7.5, foot = [s1[0] - ux * run, s1[1] - uz * run], yAt = (x, z) => base + 5.1 * Math.max(0, Math.min(1, ((x - foot[0]) * ux + (z - foot[1]) * uz) / run));
      const ramp = [foot, s1, [s1[0] + v[0] * 1.6, s1[1] + v[1] * 1.6], [foot[0] + v[0] * 1.6, foot[1] + v[1] * 1.6]];
      for (let i = 0; i < 20; i++) { const P = (k, s) => [foot[0] + ux * run * k / 20 + v[0] * s, base + 5.1 * (i + 1) / 20, foot[1] + uz * run * k / 20 + v[1] * s]; m.quad(P(i, 0), P(i + 1, 0), P(i + 1, 1.6), P(i, 1.6), 0x8d8a82); }
      floor(ramp, yAt); floor(D, () => top); rail(parts, [ramp[0], ramp[1]], yAt, 0xe6e4dc, 1); }
    // paved yard, well, square basin with marble columns lying on it
    poly([[268, 240], [968, 246], [968, 676], [258, 680]], base + .06, 0xb8a888); poly([[588, 180], [660, 180], [640, 760], [588, 760]], base + .09, 0xc4b699);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) if (rnd(i, j) > .35) { const x = 440 + i * 26, y = 350 + j * 25; poly([[x, y], [x + 25, y], [x + 25, y + 24], [x, y + 24]], base + .1, [0xbcad8e, 0xc7b99b, 0xb1a182, 0xc0b08f][Math.floor(rnd(j, i) * 4)]); }
    W([474, 492], [514, 492], .7, .5, .5); W([474, 528], [514, 528], .7, .5, .5); { const w = G(594, 562); parts.push([Cy(.75, .8, .7, 14), 0x9a8864, w[0], base + .35, w[1]], [new THREE.CircleGeometry(.68, 14).rotateX(-Math.PI / 2), 0x15120d, w[0], base + .66, w[1]]); }
    for (const [x, y] of [[498, 476], [508, 482], [516, 489]]) { const a = G(x, y), b = G(x + 22, y); parts.push(strut([a[0], base + .75, a[1]], [b[0], base + .75, b[1]], .26, 0xd6d2c8)); }
    // cream fence, boarded walks, scrub, and the brick pavement by the street
    const F = [[196, 66], [1062, 96], [1062, 706], [1120, 712]], F2 = [[196, 66], [104, 830], [560, 862], [1050, 872]], fy = (x, z) => sy(x, z);
    for (const l of [F, F2]) rail(parts, l.map(q => G(...q)), fy, 0xd8cda4, 1.5, 2.4);
    for (let i = 0; i < 26; i++) for (const [a, b, w] of [[[212, 80], [122, 826], 46], [[1066, 110], [1066, 520], 34]]) { const t = i / 26, u = (i + .9) / 26, P = (k, o) => { const p = G(mix(a[0], b[0], k) + o, mix(a[1], b[1], k)); return [p[0], sy(...p) + .1, p[1]]; }; m.quad(P(t, 0), P(t, w), P(u, w), P(u, 0), 0x978a70); }
    for (let i = 0; i < 20; i++) { const P = (k, y) => { const p = G(mix(615, 1070, k), mix(748, 836, k) + y); return [p[0], sy(...p) + .1, p[1]]; }; m.quad(P(i / 20, 0), P((i + 1) / 20, 0), P((i + 1) / 20, 26), P(i / 20, 26), 0xc9bda2); }
    for (let i = 0; i < 40; i++) { const P = (k, y) => { const p = G(mix(110, 1200, k), y); return [p[0], sy(...p) + .13, p[1]]; }, e = k => 905 + 62 * Math.min(1, Math.max(0, (k - .3) * 3)); m.quad(P(i / 40, 872), P((i + 1) / 40, 872), P((i + 1) / 40, e((i + 1) / 40)), P(i / 40, e(i / 40)), i % 2 ? 0xb06a52 : 0xa8624b); }
    const bush = []; for (let i = 0; i < 70; i++) { const [x, y] = i < 46 ? [mix(240, 570, rnd(i, 1)), mix(752, 842, rnd(i, 2))] : i < 58 ? [mix(660, 890, rnd(i, 1)), mix(110, 158, rnd(i, 2))] : [mix(300, 480, rnd(i, 1)), mix(150, 196, rnd(i, 2))]; bush.push([...G(x, y), 1 + rnd(i, 3) * 1.3]); }
    many(g, PROTO.bush, bush, (d, p, i) => { d.rotation.y = i; d.scale.setScalar(p[2]); });
    many(g, merge([[Ico(.7, .6), 0xd9cfb8, 0, .25]]), Array.from({ length: 34 }, (_, i) => [...G(mix(730, 985, rnd(i, 4)), 800 + (i % 3) * 16 + rnd(i, 5) * 10), 1]), (d, p, i) => { d.rotation.y = i * 2; d.scale.setScalar(.5 + rnd(i, 6) * .7); });
    // ticket kiosk with its timber pergola
    { const p = G(1172, 800), r = -Math.atan2(NW[1] - SW[1], NW[0] - SW[0]), y = sy(...p); parts.push([B(3, 2.7, 6.4), 0xf1efe8, p[0], y + 1.35, p[1], r], [B(3.4, .16, 6.8), 0xdcdad2, p[0], y + 2.8, p[1], r]); const q = G(1132, 800); for (let i = 0; i < 9; i++) { const o = G(1132, 752 + i * 12); parts.push([B(3.6, .16, .12), 0xc79a55, o[0], sy(...o) + 2.7, o[1], r]); } for (const [x, z] of [[1114, 752], [1114, 848], [1150, 752], [1150, 848]]) { const o = G(x, z); parts.push([B(.16, 2.7, .16), 0xc79a55, o[0], sy(...o) + 1.35, o[1], r]); }
      const n = unit(NW, NE), s = G(1090, 890); parts.push([B(.2, 2.1, 3.4), 0x4a3a2a, s[0], sy(...s) + 1.2, s[1], Math.atan2(n[0], n[1]) - Math.PI / 2]); for (const k of [1, -1]) label(g, 'מצודת אשדוד־ים', 'ASHDOD-YAM FORTRESS', 3.2, 1.1, s[0] + n[0] * .13 * k, sy(...s) + 1.55, s[1] + n[1] * .13 * k, Math.atan2(n[0] * k, n[1] * k), '#efe6cf', '#4a3216'); }
    solid(g, merge(parts)); m.mesh(g);
  });

  /* wine corner and vineyard east of the fortress, dunes with scrub, rusty trail posts */
  safe('dunes', () => {
    const o = [], c = [-2566, 1909], y = sy(...c), g = group(-2566, 1909, 700), m = painter();
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const P = (a, b) => [c[0] - 9 + a * 3, sy(c[0] - 9 + a * 3, c[1] - 7 + b * 3) + .1, c[1] - 7 + b * 3]; m.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), 0x3f7f35); }
    m.mesh(g);
    o.push([B(7, 2.6, .25), 0xa8703f, c[0] - 5, y + 1.3, c[1] - 7.4], [B(4.4, 2.3, .25), 0xa8703f, c[0] + 7, y + 1.15, c[1] - 7.4], [B(1.6, 1.1, .1), 0x1f3f33, c[0] - 4, y + 1.6, c[1] - 7.22], [B(4.6, 1.25, 2.1), 0xefe6cc, c[0] + 1.6, y + 1.1, c[1] - 6.6], [B(4.6, .9, 2.1), 0x22282c, c[0] + 1.6, y + 2.15, c[1] - 6.6], [B(4.7, .2, 2.2), 0xefe6cc, c[0] + 1.6, y + 2.7, c[1] - 6.6]);
    for (const x of [.1, 3.2]) o.push([new THREE.CylinderGeometry(.36, .36, .2, 12).rotateX(Math.PI / 2), 0x1c1c1c, c[0] + x, y + .38, c[1] - 5.55]);
    for (let i = 0; i < 6; i++) o.push([Cy(.32, .32, .95, 10), 0x7c5a3a, c[0] - 8 + i * 1.5, y + .48, c[1] - 6.6 + (i % 2) * .4]);
    for (const [x, z] of [[-6, -1], [1, 0], [6, -2], [-2, 4]]) { sail(o, c[0] + x, y, c[1] + z, 2.6, 2.8, x > 0 ? 0xe9e2d0 : 0x8f7f60, 0xe4e0d6); for (const k of [-1, 1]) o.push([B(.6, .45, .6), 0xc08a4e, c[0] + x + k * 1.2, y + .3, c[1] + z], [B(.08, .6, .6), 0xc08a4e, c[0] + x + k * 1.5, y + .7, c[1] + z]); o.push([Cy(.6, .6, .06, 12), 0xd8cbb0, c[0] + x, y + .72, c[1] + z]); }
    solid(g, merge(o));
    const v = pts(Z.vines); if (v.length) many(group(...middle(v), 600), merge([[Cy(.05, .07, 1.9), 0x7b6043, 0, .95], [Ico(.75, .8), 0x5f7f35, .2, 1, .3], [Ico(.6, .8), 0x7a5a32, -.3, .85, -.8], [Ico(.6, .8), 0x4f7030, .1, 1.1, 1.1], [B(.03, .03, 3), 0x9a9a94, 0, 1.75]]), v, (d, p, i) => { d.scale.setScalar(.85 + rnd(i, 1) * .3); });
    const s = pts(Z.scrub), sets = new Map(); for (const p of s) { const k = Math.floor(p[1] / 260); sets.has(k) || sets.set(k, []); sets.get(k).push(p); } // in belts, hidden when far
    const scrub = merge([[Ico(.9, .55), 0x6c7a48, 0, .35], [Ico(.6, .6), 0x7f8655, .8, .3, .3], [Ico(.5, .5), 0x8f8a5c, -.7, .25, -.4]]); for (const l of sets.values()) many(group(...middle(l), 480), scrub, l, (d, p, i) => { d.rotation.y = i * 1.9; d.scale.setScalar(.7 + rnd(i, p[0]) * 1.6); });
    const t = group(-2660, 2280, 700), q = []; for (const [x, z] of [[-2729, 2108], [-2755, 2257], [-2745, 2433], [-2640, 2040]]) q.push([B(.5, 1.7, .3), 0x6b3a22, x, sy(x, z) + .85, z, .5]);
    const b = [-2519, 2352], by = sy(...b); q.push([Cy(.1, .12, 2.4), 0x7a5a38, b[0] - 1.1, by + 1.2, b[1]], [Cy(.1, .12, 2.4), 0x7a5a38, b[0] + 1.1, by + 1.2, b[1]], [B(2.7, .16, .16), 0x7a5a38, b[0], by + 2.4, b[1]]); solid(t, merge(q)); for (const k of [1, -1]) label(t, 'פארק אקולוגי', 'מצודת־ים אשדוד', 2, 1.3, b[0], by + 1.55, b[1] + .05 * k, k > 0 ? 0 : Math.PI, '#e8e2cd', '#22503a');
  });

  /* ============ Amphi Ashdod ============ */
  if (Z.amphi) safe('amphi', () => {
    const A = [.3, .954], V = [.954, -.3], O = [-1311, -129], g = group(-1305, -120, 1300), m = painter(), y = Z.amphiY, o = [];
    const at = (a, v, h = 0) => [O[0] + A[0] * a + V[0] * v, y + h, O[1] + A[1] * a + V[1] * v], P2 = (a, v) => { const p = at(a, v); return [p[0], p[2]]; };
    const rowY = r => 1.1 + (r - 34) * .19, polar = (r, t, h) => at(r * Math.cos(t) - 26, r * Math.sin(t), h), T = .69; // rows are arcs around a point behind the stage
    /* seating: three tiers with two broad curved aisles, radial stairs between blocks */
    const N = 44, tiers = [[34, 45.5], [48.5, 60], [63, 74.5]], stairs = t => [-.36, 0, .36].some(k => Math.abs(t - k) < .022);
    for (const [r0, r1] of tiers) for (let r = r0; r < r1 - .1; r += .96) {
      const h = rowY(r); for (let i = 0; i < N; i++) { const a = -T + 2 * T * i / N, b = -T + 2 * T * (i + 1) / N; m.quad(polar(r, a, h), polar(r, b, h), polar(r + .96, b, h), polar(r + .96, a, h), 0xc3bdb0); m.quad(polar(r, a, h - .3), polar(r, b, h - .3), polar(r, b, h), polar(r, a, h), 0xaaa498); }
      const n = Math.floor(2 * T * r / .56); for (let i = 0; i < n; i++) { const a = -T + 2 * T * (i + .06) / n, b = -T + 2 * T * (i + .9) / n; if (stairs((a + b) / 2)) continue; const s = r + .34, C = (i + Math.round(r)) % 5 ? 0x1846b8 : 0x1d52cc; m.quad(polar(s, a, h + .42), polar(s, b, h + .42), polar(s + .42, b, h + .4), polar(s + .42, a, h + .4), C); m.quad(polar(s + .42, a, h + .4), polar(s + .42, b, h + .4), polar(s + .52, b, h + .84), polar(s + .52, a, h + .84), C); }
    }
    for (const [r0, r1] of [[45.5, 48.5], [60, 63], [74.5, 77]]) for (let i = 0; i < N; i++) { const a = -T + 2 * T * i / N, b = -T + 2 * T * (i + 1) / N, h = rowY(r0); m.quad(polar(r0, a, h), polar(r0, b, h), polar(r1, b, rowY(r1)), polar(r1, a, rowY(r1)), 0xd2ccbf); if (r0 > 70) m.quad(polar(r1, a, rowY(r1)), polar(r1, b, rowY(r1)), polar(r1 + 5, b, rowY(r1) - 2.4), polar(r1 + 5, a, rowY(r1) - 2.4), 0x568f3f); }
    for (const s of [-T, T]) for (let r = 34; r < 77; r += 4) m.quad(polar(r, s, rowY(r) - 2), polar(r + 4, s, rowY(r + 4) - 2), polar(r + 4, s, rowY(r + 4)), polar(r, s, rowY(r)), 0xc7c1b4);
    { const l = [], bk = []; for (let i = 0; i <= 14; i++) { const p = polar(77, -T + 2 * T * i / 14, 0); bk.push([p[0], p[2]]); } for (let i = 0; i <= 14; i++) { const p = polar(33, T - 2 * T * i / 14, 0); l.push([p[0], p[2]]); }
      floor(bk.concat(l), (x, z) => { const dx = x - O[0], dz = z - O[1], a = dx * A[0] + dz * A[1] + 26, v = dx * V[0] + dz * V[1]; return y + rowY(34 + Math.floor((Math.min(76, Math.max(34, Math.hypot(a, v))) - 34) / .96) * .96); }); }
    /* paved orchestra, stage with a brown floor and stone front, back yard */
    const slab = (a0, a1, v0, v1, h, hex) => m.quad(at(a0, v0, h), at(a0, v1, h), at(a1, v1, h), at(a1, v0, h), hex);
    slab(-34, 8, -33, 33, .1, 0xc5bda9); slab(-42, -34, -40, 40, .1, 0x8a8a88);
    const front = v => 1.6 - 6 * (v / 24) * (v / 24); // the stage edge bows towards the audience
    for (let i = 0; i < 24; i++) { const v0 = -24 + i * 2, v1 = v0 + 2; m.quad(at(-22, v0, 1.3), at(-22, v1, 1.3), at(front(v1), v1, 1.3), at(front(v0), v0, 1.3), Math.abs(v0 + 1) < 15 ? 0x7a4a36 : 0xc9bfa8); m.quad(at(front(v0), v0, 0), at(front(v1), v1, 0), at(front(v1), v1, 1.3), at(front(v0), v0, 1.3), 0xd2c39c); block2(P2(front(v0) - .3, v0), P2(front(v1) - .3, v1)); }
    for (const v of [-24, 24]) m.quad(at(-22, v, 0), at(front(v), v, 0), at(front(v), v, 1.3), at(-22, v, 1.3), 0xd2c39c); block2(P2(-22, -24), P2(-22, 24)); block2(P2(-22, -24), P2(-4, -24)); block2(P2(-22, 24), P2(-4, 24));
    /* black steel roof: four lattice towers that lean and taper, a bowed lattice roof, two horns on top */
    const BL = 0x24282b, H = 15.5, legs = [[-1.5, -20], [-1.5, 20], [-20, -18], [-20, 18]], beam = (p, q, r = .09) => o.push(strut(p, q, r, BL));
    for (const [a, v] of legs) { const w = k => 1.7 - .9 * k / 8, C = k => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => at(a + s * w(k), v + t * w(k), H * k / 8)); for (let k = 0; k < 8; k++) { const p = C(k), q = C(k + 1); for (let i = 0; i < 4; i++) { beam(p[i], q[i], .13); beam(p[i], q[(i + 1) % 4], .06); beam(q[i], q[(i + 1) % 4], .06); } } const b = P2(a, v); block2([b[0] - .9, b[1]], [b[0] + .9, b[1]]); block2([b[0], b[1] - .9], [b[0], b[1] + .9]); }
    const roof = (a, v) => H + 1.3 - 1.6 * (v / 24) * (v / 24) + .06 * (a + 20);
    for (const a of [-21, -15, -9, -3, 2]) for (let i = 0; i < 12; i++) { const v = -24 + i * 4, w = v + 4; beam(at(a, v, roof(a, v)), at(a, w, roof(a, w)), .11); beam(at(a, v, roof(a, v) - 1.4), at(a, w, roof(a, w) - 1.4), .09); beam(at(a, v, roof(a, v) - 1.4), at(a, w, roof(a, w)), .05); beam(at(a, v, roof(a, v)), at(a, v, roof(a, v) - 1.4), .05); }
    for (let v = -24; v <= 24; v += 4) for (const d of [0, 1.4]) beam(at(-21, v, roof(-21, v) - d), at(2, v, roof(2, v) - d), .08);
    for (let i = 0; i < 24; i++) { const v = -24 + i * 2; m.quad(at(-21, v, roof(-21, v) + .1), at(-21, v + 1.5, roof(-21, v + 1.5) + .1), at(2, v + 1.5, roof(2, v + 1.5) + .1), at(2, v, roof(2, v) + .1), 0x34393c); }
    for (const v of [-22, 22]) { beam(at(1, v, roof(1, v)), at(3, v * 1.08, H + 3.4), .16); beam(at(1.6, v, roof(1, v)), at(3.6, v * 1.08, H + 3), .1); }
    for (let k = 0; k < 14; k++) for (const s of [0, 1]) beam(at(-21 - (k % 2 ? 0 : 3), 20 + s * 1.2, k), at(-21 - (k % 2 ? 3 : 0), 20 + s * 1.2, k + 1), .07); // zigzag service stairs
    // hanging loudspeakers, lights and screens
    for (const v of [-13, 13]) for (let k = 0; k < 8; k++) o.push([B(1.5, .42, .9), 0x15181a, ...at(-1 + k * .06, v, H - 3 - k * .46), Math.atan2(A[0], A[1])]);
    for (let i = 0; i < 18; i++) for (const a of [-4, -12]) o.push([Cy(.16, .22, .5, 8), i % 4 ? 0x2a2d30 : 0xe8e3cf, ...at(a, -13.6 + i * 1.6, H - 1.8)]);
    const panel = (a, v0, v1, h0, h1, hex) => m.quad(at(a, v0, h0), at(a, v1, h0), at(a, v1, h1), at(a, v0, h1), hex);
    panel(-18, -7, 7, 2.2, 9, 0x101214); for (const s of [-1, 1]) { panel(-11, s * 11.2, s * 17.6, 3, 7.4, 0x1b1e20); panel(-10.95, s * 11.5, s * 17.3, 3.3, 7.1, 0xd9dcdd); }
    /* the grey "sails": stepped louvred triangles around the back of the stage */
    for (const [a, v, w, h, r] of [[-20, -10, 5, 9.5, .2], [-21, 10, 5, 9.5, -.2], [-17, -21.5, 5.6, 8, .7], [-17, 21.5, 5.6, 8, -.7], [-9, -28, 6, 9, 1], [-9, 28, 6, 9, -1], [-22, 0, 4, 7, 0], [1, 31, 5, 7, -1.2], [1, -31, 5, 7, 1.2]]) for (let k = 0; k < 15; k++) { const t = k / 15, W = w * (1 - t) + .15, c = at(a - .5 * t, v + (v > 0 ? .8 : -.8) * t * w * .35, h * (t + 1 / 30) + (Math.abs(v) < 24 && a > -22 ? 1.2 : 0)); o.push([B(W, h / 15 * .86, .55 - .3 * t), k % 2 ? 0x8f959a : 0x9da3a7, ...c, Math.atan2(A[0], A[1]) + r]); }
    /* perimeter wall with white panels towards Moshe Dayan street, gatehouse, floodlights, sign */
    const ring = [[-12, 47], [-34, 42], [-43, 36], [-43, -38], [-32, -43], [-10, -46]].map(p => P2(...p)); for (let i = 1; i < ring.length; i++) { const p = ring[i - 1], q = ring[i], w = wall(m, p, q, P2(-10, 0), 0), n = Math.ceil(w.L / 3); block2(p, q); for (let k = 0; k < n; k++) { const s0 = w.L * k / n, s1 = w.L * (k + 1) / n, h = sy(w.W(s0, 0)[0], w.W(s0, 0)[2]); w.rect(s0, s1, Math.min(h, y) - 1.5, Math.max(h, y) + 1.4, 0, 0xcdb78c); w.rect(s0 + .08, s1 - .08, Math.max(h, y) + 1.4, Math.max(h, y) + 3.3, .05, 0xeceff0); } }
    { const p = P2(6, 47), r = Math.atan2(A[0], A[1]) + .5, h = sy(...p); o.push([B(17, 3.2, 5), 0xe0d3b4, p[0], h + 1.5, p[1], r], [B(18, .3, 6), 0xcfc2a4, p[0], h + 3.2, p[1], r], [B(5, 1.1, 5.1), 0x3a444a, p[0], h + 1.9, p[1], r]); }
    for (const [a, v] of [[10, -46], [10, 46], [44, -30], [44, 36]]) { const p = P2(a, v), h = sy(...p); o.push([Cy(.1, .16, 11), 0xd5d8da, p[0], h + 5.5, p[1]], [B(1.6, .5, .3), 0xf4f0dc, p[0], h + 11, p[1]]); }
    { const a = P2(-43.4, 9), b = P2(-43.4, -9); label(g, 'אמפי אשדוד', 'AMPHI ASHDOD', 13, 2.8, (a[0] + b[0]) / 2, y + 5, (a[1] + b[1]) / 2, Math.atan2(-A[0], -A[1]), '#1846b8', '#ffffff'); }
    solid(g, merge(o)); m.mesh(g);
  });

  /* ============ the lake: concrete rim, railing, Bridge of Lights, fountain, pedal boats, canoe polo goals ============ */
  if (Z.lake) safe('lake', () => {
    const l = pts(Z.lake), c = middle(l), L = Z.lakeY, g = group(...c, 1100), m = painter(), o = [], b0 = [-1492.5, 68], b1 = [-1446.5, 86], [ux, uz, BL] = unit(b0, b1), nx = -uz, nz = ux;
    const onBridge = (x, z) => { const s = (x - b0[0]) * ux + (z - b0[1]) * uz, d = (x - b0[0]) * nx + (z - b0[1]) * nz; return s > -3 && s < BL + 3 && Math.abs(d) < 2.4; };
    const fine = []; l.forEach((p, i) => { const q = l[(i + 1) % l.length], n = Math.ceil(unit(p, q)[2] / 2.5); for (let k = 0; k < n; k++) fine.push([mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); });
    fine.forEach((p, i) => { const q = fine[(i + 1) % fine.length], e = p.map((v, k) => v + (v - c[k]) * .012), f = q.map((v, k) => v + (v - c[k]) * .012); m.quad([p[0], L + .45, p[1]], [q[0], L + .45, q[1]], [f[0], L + .45, f[1]], [e[0], L + .45, e[1]], 0xcfc8b8); m.quad([p[0], L - .3, p[1]], [q[0], L - .3, q[1]], [q[0], L + .45, q[1]], [p[0], L + .45, p[1]], 0xb3ac9c); m.quad([e[0], L - .3, e[1]], [f[0], L - .3, f[1]], [f[0], L + .45, f[1]], [e[0], L + .45, e[1]], 0xbdb6a6);
      if (!onBridge((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) { block2(p, q); rail(o, [e, f], L + .45, 0x5f9aa0, .95, 2.5); } });
    // Bridge of Lights: red deck, green truss sides, white frames overhead with a light strip
    const D = (s, d, h) => [b0[0] + ux * s + nx * d, L + h, b0[1] + uz * s + nz * d], GR = 0x2f6f63, n = 12, W = 1.7, dy = s => .75 + 1.1 * Math.sin(Math.PI * s / BL), neon = [];
    for (let i = 0; i < n; i++) { const a = BL * i / n, b = BL * (i + 1) / n; m.quad(D(a, -W, dy(a)), D(b, -W, dy(b)), D(b, W, dy(b)), D(a, W, dy(a)), 0xb5483c); for (const s of [-W, W]) { m.quad(D(a, s, dy(a) - .5), D(b, s, dy(b) - .5), D(b, s, dy(b)), D(a, s, dy(a)), GR); for (const h of [.1, 1.2]) o.push(strut(D(a, s, dy(a) + h), D(b, s, dy(b) + h), .07, GR)); o.push(strut(D(a, s, dy(a)), D((a + b) / 2, s, dy((a + b) / 2) + 1.2), .05, GR), strut(D((a + b) / 2, s, dy((a + b) / 2) + 1.2), D(b, s, dy(b)), .05, GR), strut(D(a, s, dy(a)), D(a, s, dy(a) + 3.6), .08, 0xb9c4c2), strut(D(a, s, dy(a) + 3.6), D(b, s, dy(b) + 3.6), .06, 0xb9c4c2)); neon.push(strut(D(a, s * .94, dy(a) + 3.55), D(b, s * .94, dy(b) + 3.55), .05, 0xff9fd0)); } o.push(strut(D(a, -W, dy(a) + 3.6), D(a, W, dy(a) + 3.6), .06, 0xb9c4c2)); }
    for (const s of [-W, W]) { const a = D(0, s, 0), b = D(BL, s, 0); block2([a[0], a[2]], [b[0], b[2]]); } for (const s of [BL / 3, BL * 2 / 3]) for (const d of [-1.3, 1.3]) o.push([Cy(.25, .25, 3), 0x9a978e, ...D(s, d, 0)]);
    floor([[-3, -W], [BL + 3, -W], [BL + 3, W], [-3, W]].map(([s, d]) => { const p = D(s, d, 0); return [p[0], p[2]]; }), (x, z) => { const s = Math.max(0, Math.min(BL, (x - b0[0]) * ux + (z - b0[1]) * uz)); return L + dy(s); });
    g.add(new THREE.Mesh(merge(neon), new THREE.MeshBasicMaterial({ vertexColors: true })));
    // singing fountain: a tall jet, a fan of jets and a ring of low arches
    const F = [-1480, 122], jets = [], jet = (v, h, a) => { let p = [F[0], L + .2, F[1]]; for (let k = 1; k <= 8; k++) { const t = k / 8, q = [F[0] + Math.cos(a) * v * t, L + .2 + 4 * h * t * (1 - t * (v ? 1 : .5)) * (v ? 1 : .5), F[1] + Math.sin(a) * v * t]; jets.push(strut(p, q, .13 - .06 * t, 0xeaf6fb)); p = q; } };
    jet(0, 15, 0); for (let i = 0; i < 12; i++) { jet(4.5, 7, i * Math.PI / 6); jet(8, 4, i * Math.PI / 6 + .26); }
    const water = new THREE.Mesh(merge(jets), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, depthWrite: false })); g.add(water); o.push([new THREE.TorusGeometry(8.4, .12, 6, 36).rotateX(Math.PI / 2), 0x8d9296, F[0], L + .16, F[1]]);
    // jetty with pedal boats below the cafe, floating goals of the canoe polo pitch
    const boats = [0xf2c21a, 0xe8483a, 0xf4f4f0, 0x2f8fd0, 0xf28a1c, 0x35a56a]; o.push([B(3, .3, 26), 0x8a6a48, -1483.5, L + .42, 42, .25]);
    for (let i = 0; i < 9; i++) { const x = -1480 + i * .75 + (i % 2) * 1.2, z = 32 + i * 3.1; if (inPolygon(x, z, l)) o.push([B(3, .5, 1.6), boats[i % 6], x, L + .4, z, .25], [B(1.2, .6, 1.3), i % 2 ? 0xffffff : 0x24506a, x - .2, L + .85, z, .25], [Ico(.35), boats[(i + 2) % 6], x + 1.2, L + .95, z]); }
    const pl = pts(Z.polo); if (pl.length > 3) for (const [i, j] of [[0, 1], [2, 3]]) { const p = [(pl[i][0] + pl[j][0]) / 2, (pl[i][1] + pl[j][1]) / 2], q = middle(pl), k = [mix(p[0], q[0], .12), mix(p[1], q[1], .12)], r = Math.atan2(q[0] - p[0], q[1] - p[1]); o.push([B(1.6, 1.1, .06), 0xe04030, k[0], L + 2.4, k[1], r], [Cy(.05, .05, 2), 0xdadada, k[0], L + 1.2, k[1]], [B(2, .3, 1), 0xf0f0ec, k[0], L + .25, k[1], r]); }
    // tents along the path east of the bridge and the retaining wall with its railing
    for (const [x, z, h] of [[-1441, 82, 0x2f93a8], [-1435, 84, 0xe9e6dc], [-1429, 86.5, 0x2b5fa8], [-1423, 89, 0xa83a3a], [-1417, 91, 0x2f93a8], [-1438, 99, 0xe9e6dc], [-1430, 101, 0xa83a3a]]) if (!inPolygon(x, z, l)) sail(o, x, sy(x, z), z, 2.7, 3.2, h);
    const wl = [[-1417, 58], [-1407, 66], [-1396, 77], [-1387, 82]], wy = (x, z) => sy(x, z) + .4; for (let i = 1; i < wl.length; i++) { const [p, q] = [wl[i - 1], wl[i]]; m.quad([p[0], sy(...p) - 2.5, p[1]], [q[0], sy(...q) - 2.5, q[1]], [q[0], wy(...q), q[1]], [p[0], wy(...p), p[1]], 0xa9a294); block2(p, q); } rail(o, wl, wy, 0xc9b96a, 1.1, 2);
    solid(g, merge(o)); m.mesh(g);
  });

  /* Gan Sipur cafe, the kiosk north of it and the service building: low glass pavilions with a shaded terrace */
  safe('cafe', () => {
    const g = group(-1515, 50, 700), m = painter(), o = [];
    const house = (f, h, hex, name, sub, bg) => { const l = pts(f), c = middle(l), base = Math.max(...l.map(p => sy(...p))) + .05, lake = [-1487, 58]; let best, bd = 1e9;
      l.forEach((p, i) => { const q = l[(i + 1) % l.length], w = wall(m, p, q, c, base); block2(p, q); w.rect(0, w.L, -2.5, .3, .02, 0x8e8778); w.rect(0, w.L, .3, h, 0, hex); if (w.L > 3) { w.rect(.4, w.L - .4, .35, 2.7, .05, 0x3d6470); for (let s = .4; s < w.L; s += 1.5) w.rect(s, s + .1, .3, 2.75, .09, 0x3a3029); } w.slab(-.4, w.L + .4, h, .7, 0xe8e2d2); const e = w.W(w.L / 2, 0, 1), d = Math.hypot(e[0] - lake[0], e[2] - lake[1]) - w.L; if (d < bd) { bd = d; best = w; } });
      fan(m, l, base + h, 0xb8b2a4); if (name) { const p = best.W(best.L / 2, h - .55, .75); label(g, name, sub, Math.min(best.L, 6), 1, p[0], p[1], p[2], best.ry, bg, '#ffffff'); } return { w: best, base }; };
    const a = house(Z.cafe, 3.9, 0xefe7d6, 'קפה גן סיפור', '', '#2f6b5a'); house(Z.kiosk, 3.6, 0xe6dcc6, '', '', ''); { const l = pts(Z.service), c = middle(l); if (l.length) house(Z.service, 3.2, 0xd9cdb2, '', '', ''); }
    for (let i = 0; i < 9; i++) { const s = a.w.L * i / 8, p = a.w.W(s, 2.9, .3), q = a.w.W(s, 2.9, 5); o.push(strut(p, q, .07, 0x9a6b3e)); if (i % 4 === 0) o.push(strut(a.w.W(s, -1, 4.8), q, .08, 0x9a6b3e)); }
    for (let i = 0; i < 6; i++) { const p = a.w.W(a.w.L * ((i % 3) + .5) / 3, 0, i < 3 ? 1.8 : 4); o.push([Cy(.45, .45, .06, 12), 0xc79a62, p[0], a.base + .75, p[2]], [Cy(.05, .05, .75), 0x333333, p[0], a.base + .37, p[2]]); for (const k of [-1, 1]) o.push([B(.42, .06, .42), 0x4fa39a, p[0] + k * .75, a.base + .46, p[2]], [B(.05, .5, .42), 0x4fa39a, p[0] + k * .95, a.base + .7, p[2]]); }
    // the big rocking horse this cafe chain is known for
    { const p = a.w.W(a.w.L + 2.5, 0, 3), x = p[0], z = p[2], y = sy(x, z), T = 0x45c4b4; o.push([B(1.5, .55, .5), T, x, y + 1.35, z], [B(.45, .9, .4), T, x + .75, y + 1.9, z, 0, 0], [B(.75, .35, .34), T, x + 1, y + 2.3, z], [B(.2, .8, .3), 0x8a5a32, x + .5, y + 2, z]); for (const k of [-.35, .35]) o.push([B(2.7, .14, .14), 0xa8653a, x, y + .15, z + k]); for (const [i, k] of [[-.6, -.3], [-.6, .3], [.6, -.3], [.6, .3]]) o.push([B(.18, 1, .16), T, x + i, y + .65, z + k]); }
    solid(g, merge(o)); m.mesh(g);
  });

  /* ============ courts, skate park, electronic playground ============ */
  (Z.courts || []).forEach((f, n) => safe('court ' + n, () => {
    const l = pts(f), c = middle(l), g = group(...c, 800), m = painter(), o = [], y = Z.courtY + .14; let [ux, uz, a] = unit(l[0], l[1]), [vx, vz, b] = unit(l[1], l[2]);
    if (a > b) { [ux, uz, vx, vz] = [vx, vz, ux, uz]; [a, b] = [b, a]; } a /= 2; b /= 2; // a across, b along
    const P = (s, t, h = 0) => [c[0] + ux * s + vx * t, y + h, c[1] + uz * s + vz * t], q = (s0, s1, t0, t1, h, hex) => m.quad(P(s0, t0, h), P(s1, t0, h), P(s1, t1, h), P(s0, t1, h), hex);
    const line = (s0, t0, s1, t1, hex = 0xf4f4ee) => { const L = Math.hypot(s1 - s0, t1 - t0) || 1, e = .05, i = -(t1 - t0) / L * e, j = (s1 - s0) / L * e; m.quad(P(s0 + i, t0 + j, .04), P(s1 + i, t1 + j, .04), P(s1 - i, t1 - j, .04), P(s0 - i, t0 - j, .04), hex); };
    const box = (s, t0, t1, hex) => { line(-s, t0, s, t0, hex); line(-s, t1, s, t1, hex); line(-s, t0, -s, t1, hex); line(s, t0, s, t1, hex); }, arc = (s, t, r, a0, a1, hex) => { for (let i = 0; i < 20; i++) { const p = mix(a0, a1, i / 20), k = mix(a0, a1, (i + 1) / 20); line(s + Math.cos(p) * r, t + Math.sin(p) * r, s + Math.cos(k) * r, t + Math.sin(k) * r, hex); } };
    const goal = (t, k, w) => { for (const s of [-w, w]) o.push(strut(P(s, t), P(s, t, 2), .05, 0xffffff), strut(P(s, t, 2), P(s, t + k, 0), .025, 0xd0d0d0)); o.push(strut(P(-w, t, 2), P(w, t, 2), .05, 0xffffff)); for (let i = 1; i < 6; i++) o.push(strut(P(mix(-w, w, i / 6), t, 2), P(mix(-w, w, i / 6), t + k, 0), .012, 0xe4e4e4)); };
    const hoop = (s, t, k) => { o.push(strut(P(s, t + k * 1.2), P(s, t + k * 1.2, 3.4), .1, 0x37506a), strut(P(s, t + k * 1.2, 3.4), P(s, t, 3.4), .07, 0x37506a)); m.quad(P(s - .9, t, 2.9), P(s + .9, t, 2.9), P(s + .9, t, 3.95), P(s - .9, t, 3.95), 0xf2f2ee); const h = P(s, t - k * .4, 3.05); o.push([new THREE.TorusGeometry(.23, .025, 6, 14).rotateX(Math.PI / 2), 0xe05a1c, ...h]); };
    if (n === 0) { for (let i = 0; i < 10; i++) q(-a, a, -b + b * i / 5, -b + b * (i + 1) / 5, .02, i % 2 ? 0x3f8d3c : 0x4a9a45); box(a - 1.5, -b + 1.5, b - 1.5); line(-a + 1.5, 0, a - 1.5, 0); arc(0, 0, 3, 0, Math.PI * 2); for (const k of [-1, 1]) { arc(0, k * (b - 1.5), 6, k > 0 ? Math.PI : 0, k > 0 ? Math.PI * 2 : Math.PI); goal(k * (b - 1.5), k * .9, 1.6); } }
    else { const main_ = n === 1 ? 0x2f6ea8 : 0xb4553c, edge = n === 1 ? 0x3f8a5c : 0x3c7d58; q(-a, a, -b, b, .01, edge); // two courts side by side across the area
      for (const t of [-b / 2, b / 2]) { const hw = Math.min(b / 2 - 1.5, 7.5), hl = Math.min(a - 1.2, 14); m.quad(P(-hl, t - hw, .025), P(hl, t - hw, .025), P(hl, t + hw, .025), P(-hl, t + hw, .025), main_); line(-hl, t - hw, hl, t - hw); line(-hl, t + hw, hl, t + hw); line(-hl, t - hw, -hl, t + hw); line(hl, t - hw, hl, t + hw); line(0, t - hw, 0, t + hw); arc(0, t, 1.8, 0, Math.PI * 2);
        for (const k of [-1, 1]) { line(k * hl, t - 2.45, k * (hl - 5.8), t - 2.45); line(k * hl, t + 2.45, k * (hl - 5.8), t + 2.45); line(k * (hl - 5.8), t - 2.45, k * (hl - 5.8), t + 2.45); arc(k * (hl - 1.5), t, Math.min(6.7, hw - .4), k > 0 ? Math.PI / 2 : -Math.PI / 2, k > 0 ? Math.PI * 1.5 : Math.PI / 2);
          const x = k * (hl - 1.1); o.push(strut(P(k * (hl + .3), t), P(k * (hl + .3), t, 3.4), .1, 0x37506a), strut(P(k * (hl + .3), t, 3.4), P(x, t, 3.4), .07, 0x37506a)); m.quad(P(x, t - .9, 2.9), P(x, t + .9, 2.9), P(x, t + .9, 3.95), P(x, t - .9, 3.95), 0xf2f2ee); o.push([new THREE.TorusGeometry(.23, .025, 6, 14).rotateX(Math.PI / 2), 0xe05a1c, ...P(x - k * .4, t, 3.05)]); } } }
    // wire fence with an open gate on the side of the path, floodlight on every corner
    const R = [[-a, -b], [a, -b], [a, b], [-a, b]]; R.forEach((p, i) => { const e = R[(i + 1) % 4], L = Math.hypot(e[0] - p[0], e[1] - p[1]), k = Math.round(L / 3); for (let j = 0; j <= k; j++) { const s = mix(p[0], e[0], j / k), t = mix(p[1], e[1], j / k); o.push(strut(P(s, t), P(s, t, 4), .04, 0x3f6b55)); if (j < k && !(i % 2 && j === (k >> 1))) { const s2 = mix(p[0], e[0], (j + 1) / k), t2 = mix(p[1], e[1], (j + 1) / k); for (const h of [.1, 1, 2, 3, 4]) o.push(strut(P(s, t, h), P(s2, t2, h), .015, 0x4f7a64)); const A_ = P(s, t), B_ = P(s2, t2); block2([A_[0], A_[2]], [B_[0], B_[2]]); } }
      o.push([Cy(.12, .18, 10), 0xb9bec2, ...P(p[0] * 1.03, p[1] * 1.03, 5)], [B(1.5, .7, .3), 0xf6f2de, ...P(p[0] * 1.03, p[1] * 1.03, 10)]); });
    solid(g, merge(o)); m.mesh(g);
  }));

  if (Z.skate) safe('skate', () => {
    const l = pts(Z.skate), y = Z.skateY + .15, g = group(-1232, 228, 800), m = painter(), o = [], u = unit(l[0], l[1]), v = [-u[1], u[0]], O = l[0], CON = [0xb4b2ac, 0xa9a7a1, 0xbdbbb4]; const P = (a, b, h = 0) => [O[0] + u[0] * a + v[0] * b, y + h, O[1] + u[1] * a + v[1] * b];
    fan(m, l, y, 0xb1afa8); for (let a = 5; a < 70; a += 5) for (let b = 1; b < 38; b += 1) { const p = P(a, b), q = P(a, b + 1); if (inPolygon(p[0], p[2], l) && inPolygon(q[0], q[2], l)) m.quad(P(a, b, .02), P(a + .06, b, .02), P(a + .06, b + 1, .02), P(a, b + 1, .02), 0x8d8b85); }
    const quarter = (a, b, len, h, dir, along) => { const Q = (s, t, k) => along ? P(a + s, b + dir * t, k) : P(a + dir * t, b + s, k), n = 8; for (let i = 0; i < n; i++) { const p = i / n * Math.PI / 2, q = (i + 1) / n * Math.PI / 2, r = h * 1.25; m.quad(Q(0, Math.sin(p) * r, h * (1 - Math.cos(p))), Q(len, Math.sin(p) * r, h * (1 - Math.cos(p))), Q(len, Math.sin(q) * r, h * (1 - Math.cos(q))), Q(0, Math.sin(q) * r, h * (1 - Math.cos(q))), CON[i % 3]); for (const s of [0, len]) m.quad(Q(s, Math.sin(p) * r, 0), Q(s, Math.sin(q) * r, 0), Q(s, Math.sin(q) * r, h * (1 - Math.cos(q))), Q(s, Math.sin(p) * r, h * (1 - Math.cos(p))), 0x9b9993); }
      const r = h * 1.25; m.quad(Q(0, r, h), Q(len, r, h), Q(len, r + 1.6, h), Q(0, r + 1.6, h), 0xc2c0b9); m.quad(Q(0, r + 1.6, 0), Q(len, r + 1.6, 0), Q(len, r + 1.6, h), Q(0, r + 1.6, h), 0x9b9993); o.push(strut(Q(0, r, h), Q(len, r, h), .06, 0x5c6166)); const e = Q(0, r, 0), f = Q(len, r, 0); block2([e[0], e[2]], [f[0], f[2]]); };
    quarter(8, 4.5, 16, 1.9, -1, true); quarter(34, 4.5, 14, 1.5, -1, true); quarter(12, 24, 14, 1.7, 1, true); quarter(56, 8, 10, 1.6, 1, false);
    const block = (a, b, w, d, h, hex) => { const c = [[a, b], [a + w, b], [a + w, b + d], [a, b + d]]; c.forEach((p, i) => { const q = c[(i + 1) % 4]; m.quad(P(...p), P(...q), P(...q, h), P(...p, h), hex); const e = P(...p), f = P(...q); block2([e[0], e[2]], [f[0], f[2]]); }); m.quad(P(...c[0], h), P(...c[1], h), P(...c[2], h), P(...c[3], h), hex); };
    block(30, 14, 7, 3.6, .8, 0xa39f97); for (const [a, k] of [[26.6, 0], [37, 1]]) m.quad(P(a + (k ? 0 : 3.4), 14, .8), P(a + (k ? 0 : 3.4), 17.6, .8), P(a + (k ? 3.4 : 0), 17.6, 0), P(a + (k ? 3.4 : 0), 14, 0), 0xb9b7b0); block(20, 14, 4, .6, .45, 0x7e3f34); block(44, 18, 5, .6, .45, 0x34607e);
    for (const [a, b, L] of [[30, 21.5, 6], [16, 18, 4], [42, 10, 5]]) { o.push(strut(P(a, b, .55), P(a + L, b, .55), .05, 0xd9a520)); for (const s of [.4, L - .4]) o.push(strut(P(a + s, b, 0), P(a + s, b, .55), .04, 0xd9a520)); }
    const s = P(4, 2); label(g, 'סקייטפארק אשדוד', 'ASHDOD SKATEPARK', 5, 1.3, s[0] - v[0] * 3, y + 2.6, s[2] - v[1] * 3, Math.atan2(-v[0], -v[1]), '#23282c', '#f2c21a');
    for (const [a, b] of [[2, -1], [66, -1], [22, 34], [50, 30]]) { const p = P(a, b), h = sy(p[0], p[2]); o.push([Cy(.12, .18, 9), 0xb9bec2, p[0], h + 4.5, p[2]], [B(1.4, .6, .3), 0xf6f2de, p[0], h + 9, p[2]]); }
    solid(g, merge(o)); m.mesh(g);
  });

  safe('playground', () => {
    const l = pts(Z.play), c = middle(l), g = group(...c, 600), o = [], C = [0xe8483a, 0x2f8fd0, 0xf2c21a, 0x35a56a, 0xf28a1c], m = painter();
    l.forEach((p, i) => { const q = l[(i + 1) % l.length]; m.quad([c[0], sy(...c) + .16, c[1]], [p[0], sy(...p) + .16, p[1]], [q[0], sy(...q) + .16, q[1]], [q[0], sy(...q) + .16, q[1]], i % 2 ? 0x3f7fae : 0xb6503f); });
    for (let i = 0; i < 7; i++) { const x = mix(-1457, -1428, i / 6), z = mix(-101, -127, i / 6) + (i % 2 ? 1.6 : -1.6), y = sy(x, z); if (i % 3 === 0) { o.push([new THREE.TorusGeometry(1.7, .11, 8, 20, Math.PI), C[i % 5], x, y + .1, z, .7]); for (let k = 0; k < 5; k++) o.push([Ico(.18), C[(i + k) % 5], x + Math.cos(.3 + k * .63) * 1.3, y + .3 + Math.sin(.3 + k * .63) * 1.5, z - Math.cos(.3 + k * .63) * 1.05]); } else { o.push([Cy(.12, .14, 2.3, 8), 0xc4c9cc, x, y + 1.15, z], [B(.9, .7, .3), C[i % 5], x, y + 1.6, z, i], [Ico(.3), C[(i + 2) % 5], x, y + 2.4, z]); } }
    // picnic tables under the trees east of it
    for (const [x, z] of [[-1443, -92], [-1435, -98], [-1449, -84], [-1428, -92], [-1438, -80]]) { const y = sy(x, z); o.push([B(1.9, .08, .8), 0xa9743f, x, y + .78, z, .5], [B(.12, .78, .6), 0x6a4a2c, x, y + .39, z, .5]); for (const k of [-.75, .75]) o.push([B(1.9, .07, .3), 0xa9743f, x + Math.sin(.5) * k, y + .46, z + Math.cos(.5) * k, .5]); }
    solid(g, merge(o)); m.mesh(g);
  });

  /* ============ Rock Garden with the lookout, Fruit Path, memorials, park sign ============ */
  safe('rock garden', () => {
    const g = group(-1330, 10, 900), o = [], m = painter(), stoneGeo = (h, w, k) => { const e = new THREE.CylinderGeometry(w * .34, w * .5, h, 7, 4), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.round(p.getX(i) * 50), b = Math.round(p.getZ(i) * 50), t = p.getY(i) / h + .5; p.setXYZ(i, p.getX(i) * (.8 + .45 * rnd(a, k)) + t * w * .12, p.getY(i) + (t > .9 ? (rnd(a, b, k) - .5) * h * .22 : 0), p.getZ(i) * (.45 + .3 * rnd(b, k))); } const f = e.toNonIndexed(); f.computeVertexNormals(); return f; };
    const garden = pts(Z.rocks), list = [[-1352, 22], [-1349, 44], [-1337, 47], [-1326, 42], [-1324, 30], [-1331, 21], [-1356, 34]]; let k = 0;
    for (let i = 0; i < 60 && list.length < 30; i++) { const x = mix(-1390, -1252, rnd(i, 11)), z = mix(-22, 54, rnd(i, 12)); if (inPolygon(x, z, garden) && Math.hypot(x + 1339, z - 34) > 17 && Math.hypot(x + 1362, z + 10) > 12 && Math.hypot(x + 1347, z - 17) > 8 && list.every(q => Math.hypot(q[0] - x, q[1] - z) > 6)) list.push([x, z]); }
    for (const [x, z] of list) { const h = 1.5 + rnd(x, z) * 2.4, w = 1.3 + rnd(z, x) * 1.3; k++; o.push([stoneGeo(h, w, k), [0xb5a58c, 0xa09685, 0x8a8680, 0xc3ad90, 0x6f6c69][k % 5], x, sy(x, z) + h * .44, z, k * 1.7]); block2([x - w * .35, z], [x + w * .35, z]); }
    // lookout: round paved top, wrought-iron dome, stone stairs with bronze railings
    const c = [-1339, 34], y = sy(...c) + .25, IR = 0x7a3b30; fan(m, disc(c, 8, 36), y, 0xb5ab9a); disc(c, 8, 36).forEach((p, i, l) => { const q = l[(i + 1) % 36]; m.quad([p[0], y - 1.6, p[1]], [q[0], y - 1.6, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], 0xa39a88); }); floor(disc(c, 8, 24), () => y);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, R = 2.7, q = (t, r = 1) => [c[0] + Math.cos(a) * R * Math.cos(t) * r, y + 3.1 + Math.sin(t) * 2.1, c[1] + Math.sin(a) * R * Math.cos(t) * r], q2 = t => [c[0] + Math.cos(a + Math.PI / 4) * R * Math.cos(t), y + 3.1 + Math.sin(t) * 2.1, c[1] + Math.sin(a + Math.PI / 4) * R * Math.cos(t)]; o.push(strut([q(0)[0], y, q(0)[2]], q(0), .06, IR)); for (let j = 0; j < 5; j++) o.push(strut(q(j * .314), q((j + 1) * .314), .04, IR), strut(q(j * .314), q2(j * .314), .025, IR), strut(q(j * .314), q2((j + 1) * .314), .015, IR)); } o.push([Ico(.22), IR, c[0], y + 5.4, c[1]]);
    const s0 = [-1353, 8], s1 = [-1343.6, 24.8], [ux, uz, L] = unit(s0, s1), y0_ = sy(...s0), n = 18, S = (t, d) => [s0[0] + ux * L * t - uz * d, s0[1] + uz * L * t + ux * d], hy = t => mix(y0_ + .12, y, t);
    for (let i = 0; i < n; i++) { const a = S(i / n, -2.2), b = S(i / n, 2.2), d = S((i + 1) / n, 2.2), e = S((i + 1) / n, -2.2), h = hy((i + 1) / n), h0 = hy(i / n); m.quad([a[0], h, a[1]], [b[0], h, b[1]], [d[0], h, d[1]], [e[0], h, e[1]], i % 2 ? 0xd0bf9e : 0xc7b592); m.quad([a[0], h0 - .4, a[1]], [b[0], h0 - .4, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], 0xb3a17f); }
    const rampY = (x, z) => hy(Math.max(0, Math.min(1, ((x - s0[0]) * ux + (z - s0[1]) * uz) / L))); floor([S(0, -2.2), S(0, 2.2), S(1, 2.2), S(1, -2.2)], rampY); for (const d of [-2.2, 2.2]) rail(o, [S(0, d), S(1, d)], rampY, 0x8a6a3e, 1.05, 1.6);
    // dolmen in its round flower bed
    const q = [-1362, -10], qy = sy(...q) + .12; fan(m, disc(q, 7.6, 32), qy, 0x9c9a96); fan(m, disc(q, 4.6, 28), qy + .18, 0x5a3328); o.push([stoneGeo(2.7, 1.1, 91), 0xc49a80, q[0] - 1.5, qy + 1.3, q[1]], [stoneGeo(2.7, 1.1, 92), 0xc49a80, q[0] + 1.5, qy + 1.3, q[1]], [B(4.5, .42, 1.3), 0xcaa68c, q[0], qy + 2.75, q[1], .04]);
    disc(q, 4.8, 22).forEach(p => o.push([Cy(.05, .05, .9), 0xb8923e, p[0], qy + .45, p[1]])); many(g, merge([[new THREE.ConeGeometry(.5, .9, 6, 1, true), 0x6f8f5a, 0, .4], [Cy(.12, .14, 1.4), 0x4f7f45, .5, .7]]), disc(q, 3.4, 9), (d, p, i) => { d.position.y = qy + .15; d.rotation.y = i; }); block2([q[0] - 2, q[1]], [q[0] + 2, q[1]]);
    solid(g, merge(o)); m.mesh(g);
  });

  safe('fruit path', () => { // mosaic fruit seats by Edward Dolkart, under yellow-legged shades
    const g = group(-1395, 160, 600), o = [], path = [[-1416, 168], [-1404, 163], [-1389, 159], [-1372, 146]], W = 0xf4ecd8;
    const face = (x, y, z, r, s, d) => { const R = [Math.sin(r), Math.cos(r)], T = [Math.cos(r), -Math.sin(r)], p = (a, b, e) => [x + T[0] * a + R[0] * (d + e), y + b, z + T[1] * a + R[1] * (d + e)]; for (const k of [-1, 1]) o.push([Ico(.17 * s), 0xffffff, ...p(k * .27 * s, .3 * s, .02)], [Ico(.08 * s), 0x1b2a4a, ...p(k * .25 * s, .3 * s, .16 * s)]); for (let i = 0; i < 6; i++) { const a = -.45 + i * .15, b = a + .15; o.push(strut(p(a * s, (-.32 + a * a * 1.1) * s, .05), p(b * s, (-.32 + b * b * 1.1) * s, .05), .05 * s, 0x8a1f1a)); } };
    const spots = []; for (let i = 0; i < 6; i++) { const t = i / 5 * 2.999, k = Math.floor(t), f = t - k, [tx, tz] = unit(path[k], path[k + 1]); spots.push([mix(path[k][0], path[k + 1][0], f) + tz * 4.2, mix(path[k][1], path[k + 1][1], f) - tx * 4.2, Math.atan2(-tz, tx)]); }
    spots.forEach(([x, z, r], i) => { const y = sy(x, z);
      if (i % 3 === 0) { o.push([new THREE.ConeGeometry(1, 1.9, 9).rotateX(0), 0xcc2f2a, x, y + 1.25, z], [new THREE.SphereGeometry(1, 10, 6), 0xcc2f2a, x, y + .55, z], [new THREE.ConeGeometry(.8, .4, 7), 0x5f9a3a, x, y + .12, z]); face(x, y + 1.05, z, r, 1.1, .85); }
      else if (i % 3 === 1) { o.push([new THREE.SphereGeometry(1.2, 12, 9), 0xc23a30, x, y + 1.05, z], [new THREE.CircleGeometry(1.02, 18), W, x + Math.sin(r) * .72, y + 1.05, z + Math.cos(r) * .72, r], [Cy(.05, .07, .5), 0x6a4a2c, x, y + 2.35, z], [Ico(.25, .4), 0x5f9a3a, x + .25, y + 2.4, z]); face(x, y + 1.1, z, r, 1.2, .78); }
      else { o.push([new THREE.SphereGeometry(1, 12, 8), 0xe3bf2c, x, y + .85, z], [new THREE.SphereGeometry(.62, 10, 7), 0xe3bf2c, x, y + 1.75, z], [Cy(.05, .06, .4), 0x6a4a2c, x, y + 2.45, z]); face(x, y + 1, z, r, 1, .9); }
      block2([x - .8, z], [x + .8, z]); const q = [x - Math.sin(r) * 2.4, z - Math.cos(r) * 2.4]; sail(o, q[0], sy(...q), q[1], 2.9, 3.6, 0xb9bd9a, 0xe0b41f); });
    solid(g, merge(o));
  });

  safe('memorials', () => {
    // Double Arch memorial for the Agadir earthquake: two white arches of different size on a round base, a wedge wall and a grass mound
    const c = [-1416, 409], y = sy(...c) + .3, g = group(...c, 700), m = painter(), o = [], Wt = 0xf1f1ee; fan(m, disc(c, 7, 40), y, 0xd6d5d0); disc(c, 7, 40).forEach((p, i, l) => { const q = l[(i + 1) % 40]; m.quad([p[0], y - 1.5, p[1]], [q[0], y - 1.5, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], 0xbdbcb6); });
    const arch = (z, R, w) => { for (let i = 0; i < 24; i++) { const a = Math.PI * i / 24, b = Math.PI * (i + 1) / 24, A = (t, r, d) => [c[0] + Math.cos(t) * r, y + Math.sin(t) * r, c[1] + z + d]; for (const d of [-w / 2, w / 2]) m.quad(A(a, R, d), A(b, R, d), A(b, R - w, d), A(a, R - w, d), Wt); for (const r of [R, R - w]) m.quad(A(a, r, -w / 2), A(b, r, -w / 2), A(b, r, w / 2), A(a, r, w / 2), Wt); } block2([c[0] - R, c[1] + z], [c[0] - R + w, c[1] + z]); block2([c[0] + R - w, c[1] + z], [c[0] + R, c[1] + z]); };
    arch(1.6, 5.4, .7); arch(-2.6, 3.8, .55); m.quad([c[0] - 5, y, c[1] + 2.6], [c[0] - .6, y, c[1] + 2.6], [c[0] - .6, y + 2.6, c[1] + 2.6], [c[0] - 5, y + 1.1, c[1] + 2.6], 0xb4b6b8); m.quad([c[0] - 5, y, c[1] + 2.2], [c[0] - .6, y, c[1] + 2.2], [c[0] - .6, y + 2.6, c[1] + 2.2], [c[0] - 5, y + 1.1, c[1] + 2.2], 0xb4b6b8);
    o.push([new THREE.SphereGeometry(3.2, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .32, .75), 0x568f3f, c[0] + .8, y, c[1] - .6]); solid(g, merge(o)); m.mesh(g);
    // Makom BaLev: a shaded clearing with benches facing the sea, light posts and a stone with names
    const q = [-1400, -44], h = group(...q, 500), b = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .3, x = q[0] + Math.cos(a) * 5, z = q[1] + Math.sin(a) * 5, yy = sy(x, z); b.push([B(.32, 2.2, .32), 0x5b4636, x, yy + 1.1, z], [B(.36, .3, .36), 0xf2e6bd, x, yy + 1.9, z], [B(2, .1, .5), 0x9a6b3e, x + 1.6, yy + .48, z, a], [B(1.6, .45, .1), 0x9b9b98, x + 1.6, yy + .22, z, a]); } b.push([Ico(1.1, .9), 0xa99c86, q[0], sy(...q) + .7, q[1]]); solid(h, merge(b)); label(h, 'מקום בלב', '', 1.3, .5, q[0] - 1.12, sy(...q) + .85, q[1], -Math.PI / 2, '#3a332a', '#f0e8d4');
  });

  safe('park sign', () => { // big letters on the slope by the eastern entrance
    const p = [-1157, 118], y = sy(...p), g = group(...p, 900), c = canvas(1024, 160), k = c.getContext('2d'); k.clearRect(0, 0, 1024, 160); k.fillStyle = '#f2ecd8'; k.font = 'bold 130px Segoe UI, Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.direction = 'rtl'; k.fillText('פארק אשדוד־ים', 512, 84);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.9), new THREE.MeshBasicMaterial({ map: texture(c, true), alphaTest: .4, side: THREE.DoubleSide })); t.position.set(p[0], y + 2.4, p[1]); t.rotation.y = Math.PI / 2; g.add(t); solid(g, merge([-5, -2.5, 0, 2.5, 5].map(z => [Cy(.05, .05, 1.7), 0x6d7378, p[0], y + .85, p[1] + z])));
  });
})();
