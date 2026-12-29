'use strict';
/* Individually modelled places of Ashdod (see tools/places.py for where everything goes). */
(() => {
  const S = M.places || {};
  const pts = a => { const o = []; for (let i = 0; i < (a || []).length; i += 2) o.push([a[i], a[i + 1]]); return o; };
  const y0 = (x, z) => Math.max(0, surfaceY(x, z));
  const groups = []; // hidden when far, to keep the frame cheap
  const group = (x, z, far) => { const g = new THREE.Group(); scene.add(g); groups.push({ g, x, z, far }); return g; };
  const solid = (g, geo) => { const m = new THREE.Mesh(geo, PROP); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  function many(g, geo, list, place) {
    if (!list.length) return;
    const plant = geo.userData.tree, set = [], m = plant ? { setMatrixAt: (i, mx) => set.push(mx.clone()) } : new THREE.InstancedMesh(geo, PROP, list.length), d = new THREE.Object3D();
    list.forEach((p, i) => { d.position.set(p[0], y0(p[0], p[1]), p[1]); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); if (place) place(d, p, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    if (plant) { FOREST.add(g, plant, set); return; }
    m.frustumCulled = false; m.receiveShadow = true; g.add(m);
  }
  const at = (a, far) => { const l = pts(a); const c = l.reduce((s, p) => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0]); return [group(c[0], c[1], far), l, c]; };
  function label(g, text, sub, w, h, x, y, z, ry, bg, fg) {
    const c = canvas(1024, Math.round(1024 * h / w)), k = c.getContext('2d');
    k.fillStyle = bg; k.fillRect(0, 0, c.width, c.height);
    k.fillStyle = fg; k.textAlign = 'center'; k.textBaseline = 'middle'; k.direction = 'rtl';
    k.font = `bold ${c.height * (sub ? .46 : .66)}px Segoe UI, Arial`; k.fillText(text, 512, c.height * (sub ? .36 : .52), 980);
    if (sub) { k.direction = 'ltr'; k.font = `bold ${c.height * .26}px Arial`; k.fillText(sub, 512, c.height * .75, 980); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture(c, true) }));
    m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
  }
  const strut = (a, b, r, hex) => { // a round member between two points
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length();
    const geo = new THREE.CylinderGeometry(r, r, L, 8);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())));
    return [geo, hex, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  };
  const outline = l => {
    let area = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; area += p[0] * q[1] - q[0] * p[1]; });
    const r = area > 0 ? l.slice().reverse() : l.slice();
    r.forEach((p, i) => { const q = r[(i + 1) % r.length]; insert(walls, p, q, [p, q], []); });
    return r.map((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { p, q, L, tx: (q[0] - p[0]) / L, tz: (q[1] - p[1]) / L, nx: -(q[1] - p[1]) / L, nz: (q[0] - p[0]) / L }; });
  };
  const facing = (edges, dx, dz) => edges.reduce((b, e) => (e.nx * dx + e.nz * dz) * e.L > (b.nx * dx + b.nz * dz) * b.L ? e : b);
  function surface(g, tris, hex) {
    const geo = new THREE.BufferGeometry(), col = new THREE.Color(hex).convertSRGBToLinear(), colors = [];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
    for (let i = 0; i < tris.length / 3; i++) colors.push(col.r, col.g, col.b);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return solid(g, geo);
  }

  /* Mishkan performing arts centre: a sweeping white roof over a glass front held by slanted columns */
  if (S.theatre) {
    const [g, l, c] = at(S.theatre, 1600), edges = outline(l), front = facing(edges, 1, .4), base = y0(c[0], c[1]);
    // the roof rises towards the front, dips in the middle and lifts again at the back
    const ax = front.nx, az = front.nz, u = l.map(p => (p[0] - c[0]) * ax + (p[1] - c[1]) * az), lo = Math.min(...u), hi = Math.max(...u);
    const H = (x, z) => { const t = (((x - c[0]) * ax + (z - c[1]) * az) - lo) / (hi - lo || 1); return base + 11 + 13 * Math.pow(t, 3) + 9 * Math.pow(1 - t, 2) - 3 * Math.sin(Math.PI * t); };
    const wall = [], glass = [], roof = [], lip = [];
    const quad = (o, a, b, c_, d) => o.push(...a, ...b, ...c_, ...a, ...c_, ...d);
    for (const e of edges) {
      const n = Math.max(1, Math.ceil(e.L / 3));
      for (let i = 0; i < n; i++) {
        const P = k => [e.p[0] + e.tx * e.L * k / n, e.p[1] + e.tz * e.L * k / n], a = P(i), b = P(i + 1);
        quad(e.nx * ax + e.nz * az > .5 ? glass : wall, [a[0], base - .3, a[1]], [b[0], base - .3, b[1]], [b[0], H(...b), b[1]], [a[0], H(...a), a[1]]);
        const oa = [a[0] + e.nx * 3.5, H(...a) + .9, a[1] + e.nz * 3.5], ob = [b[0] + e.nx * 3.5, H(...b) + .9, b[1] + e.nz * 3.5];
        quad(lip, [a[0], H(...a), a[1]], [b[0], H(...b), b[1]], ob, oa);
        quad(lip, oa, ob, [ob[0], ob[1] + .8, ob[2]], [oa[0], oa[1] + .8, oa[2]]);
      }
    }
    const split = (a, b, d, depth) => {
      if (depth) { const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ab = m(a, b), bd = m(b, d), da = m(d, a); split(a, ab, da, depth - 1); split(ab, b, bd, depth - 1); split(da, bd, d, depth - 1); split(ab, bd, da, depth - 1); return; }
      for (const p of [a, b, d]) roof.push(p[0], H(p[0], p[1]) + .6, p[1]);
    };
    const v = l.map(p => new THREE.Vector2(p[0], p[1]));
    for (const f of THREE.ShapeUtils.triangulateShape(v, [])) split(...f.map(i => l[i]), 3);
    surface(g, wall, 0xeceae5); surface(g, roof, 0xc9ccd0); surface(g, lip, 0xf4f3f0);
    surface(g, glass, 0x35586a).material = new THREE.MeshStandardMaterial({ color: 0x4a7890, roughness: .08, metalness: .75, envMap: ENV.day, side: THREE.DoubleSide });
    const parts = [];
    for (const e of edges) if (e.nx * ax + e.nz * az > .5) {
      for (let s = 1.5; s < e.L; s += 2.6) { const x = e.p[0] + e.tx * s + e.nx * .15, z = e.p[1] + e.tz * s + e.nz * .15; parts.push(strut([x, base, z], [x, H(x, z), z], .08, 0x2b3236)); }
      for (let s = 4; s < e.L - 1; s += 8) {
        const x = e.p[0] + e.tx * s, z = e.p[1] + e.tz * s;
        parts.push(strut([x + e.nx * 7, base, z + e.nz * 7], [x + e.nx * 1.5 - e.tx * 4, H(x, z) + .4, z + e.nz * 1.5 - e.tz * 4], .55, 0xf1f1ee));
      }
    }
    if (parts.length) solid(g, merge(parts));
    label(g, 'משכן לאמנויות הבמה', 'ASHDOD PERFORMING ARTS CENTER', 14, 2.6, (front.p[0] + front.q[0]) / 2 + ax * 7.4, base + 1.5, (front.p[1] + front.q[1]) / 2 + az * 7.4, Math.atan2(ax, az), '#f4f3f0', '#27343d');
  }

  /* City hall: cream stone, taller corner towers, a glass centre, flags and the sign */
  if (S.hall) {
    const [g, l, c] = at(S.hall, 1600), edges = outline(l), front = facing(edges, -1, 0), base = y0(c[0], c[1]), H = 21.4, parts = [], glass = [];
    const v = l.map(p => new THREE.Vector2(p[0], p[1])), roof = [];
    for (const f of THREE.ShapeUtils.triangulateShape(v, [])) for (const i of f) roof.push(l[i][0], base + H, l[i][1]);
    surface(g, roof, 0x9a958a);
    for (const e of edges) {
      const ry = -Math.atan2(e.tz, e.tx), mx = (e.p[0] + e.q[0]) / 2, mz = (e.p[1] + e.q[1]) / 2;
      parts.push([B(e.L, H + .5, .6), 0xdfd2b8, mx - e.nx * .3, base + H / 2, mz - e.nz * .3, ry]);
      parts.push([B(e.L, 1, .9), 0xcdbd9e, mx, base + H + .4, mz, ry]);
      for (let f = 0; f < 6; f++) for (let s = 1.6; s < e.L - 1; s += 2.6) glass.push([B(1.1, 1.7, .12), 0x35606a, e.p[0] + e.tx * s + e.nx * .06, base + 2.2 + f * 3.2, e.p[1] + e.tz * s + e.nz * .06, ry]);
    }
    for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = l.reduce((b, q) => q[0] * dx + q[1] * dz > b[0] * dx + b[1] * dz ? q : b);
      parts.push([B(6.5, H + 4.5, 6.5), 0xe4d8bf, p[0] + (c[0] - p[0]) * .08, base + (H + 4.5) / 2, p[1] + (c[1] - p[1]) * .08, -Math.atan2(front.tz, front.tx)]);
    }
    const mx = (front.p[0] + front.q[0]) / 2, mz = (front.p[1] + front.q[1]) / 2, fy = Math.atan2(front.nx, front.nz), W = Math.min(front.L * .7, 18);
    const out = d => [mx + front.nx * d, mz + front.nz * d];
    let q = out(3.2);
    parts.push([B(W, H * .78, 1), 0x4c7f8c, out(.4)[0], base + H * .55, out(.4)[1], fy]);
    parts.push([B(W * .8, 4.6, .8), 0xe4d8bf, q[0], base + 8.2, q[1], fy]);
    for (const k of [-.4, -.13, .13, .4]) parts.push([B(.9, 6, .9), 0xe4d8bf, q[0] + front.tx * W * k, base + 3, q[1] + front.tz * W * k, fy]);
    for (let i = 0; i < 4; i++) parts.push([B(W + 3 - i, .25, 6 - i * 1.4), 0xbdb3a0, out(3)[0], base + .12 + i * .25, out(3)[1], fy]);
    q = out(9);
    for (const [k, hex] of [[-W / 2 - 2, 0x2455a4], [-W / 2, 0xf4f4f4], [W / 2 + 1, 0x2a9d8f]]) { const x = q[0] + front.tx * k, z = q[1] + front.tz * k; parts.push([Cy(.07, .09, 11), 0xd0d4d8, x, base + 5.5, z], [B(1.9, 1.2, .05), hex, x + front.tx * .95, base + 10.3, z + front.tz * .95, fy]); }
    solid(g, merge(parts.concat(glass)));
    const s = out(3.65);
    label(g, 'עיריית אשדוד', 'ASHDOD CITY HALL', W * .72, 3.4, s[0], base + 8.2, s[1], fy, '#e4d8bf', '#3a3226');
  }

  /* Assuta Ashdod hospital, after photos on Wikimedia Commons: white stone wings with small square windows,
     a dark blue glass wing, a tall grey louvred slab and the green name on the roof edge */
  if (S.hospital) {
    const [g, l, c] = at(S.hospital, 2200), edges = outline(l), base = y0(c[0], c[1]), H = 29, parts = [], roof = [];
    const [fx, fz] = S.hospitalFront || [-1, 0], fl = Math.hypot(fx, fz) || 1, front = facing(edges, fx / fl, fz / fl);
    const v = l.map(p => new THREE.Vector2(p[0], p[1]));
    for (const f of THREE.ShapeUtils.triangulateShape(v, [])) for (const i of f) roof.push(l[i][0], base + H, l[i][1]);
    surface(g, roof, 0xa7a59e);
    const blue = edges.filter(e => e !== front && e.nx * front.nx + e.nz * front.nz > .3).sort((a, b) => b.L - a.L)[0];
    for (const e of edges) {
      const ry = -Math.atan2(e.tz, e.tx), mx = (e.p[0] + e.q[0]) / 2, mz = (e.p[1] + e.q[1]) / 2, glassy = e === blue;
      parts.push([B(e.L, H + .5, .5), glassy ? 0x1f3f63 : 0xe9e5da, mx - e.nx * .25, base + H / 2, mz - e.nz * .25, ry]);
      parts.push([B(e.L, .8, .8), 0xd6d1c3, mx, base + H + .3, mz, ry]);
      const P = (s, y, out) => [e.p[0] + e.tx * s + e.nx * out, base + y, e.p[1] + e.tz * s + e.nz * out];
      if (glassy) {
        for (let s = .8; s < e.L; s += 1.6) parts.push([B(.1, H - 1, .12), 0x9fb4c6, ...P(s, H / 2, .06), ry]);
        for (let y = 3.6; y < H; y += 3.6) parts.push([B(e.L, .25, .14), 0x9fb4c6, mx + e.nx * .07, base + y, mz + e.nz * .07, ry]);
      } else for (let y = 5.6; y < H - 1; y += 3.4) for (let s = 1.6; s < e.L - 1; s += 2.5) parts.push([B(1.15, 1.35, .12), 0x2c4350, ...P(s, y, .05), ry]);
      if (!glassy) parts.push([B(Math.max(.1, e.L - 1), 3.2, .14), 0x37505e, mx + e.nx * .07, base + 2, mz + e.nz * .07, ry]);
    }
    const fy = Math.atan2(front.nx, front.nz), ry = -Math.atan2(front.tz, front.tx);
    const F = (s, out) => [front.p[0] + front.tx * s + front.nx * out, front.p[1] + front.tz * s + front.nz * out];
    const sw = Math.min(11, front.L * .3), a = F(sw / 2 + .5, 1.2);
    parts.push([B(sw, H + 7, 2.6), 0x8d9093, a[0], base + (H + 7) / 2, a[1], ry]);
    for (let y = 4; y < H + 6; y += 1.1) parts.push([B(sw + .3, .22, 3), 0xc3c6c8, a[0], base + y, a[1], ry]);
    const e_ = F(front.L * .65, 3);
    parts.push([B(14, .5, 6), 0xf1efe8, e_[0], base + 4.2, e_[1], ry]);
    for (const k of [-6, 6]) { const q = F(front.L * .65 + k, 5.4); parts.push([Cy(.25, .25, 4.2), 0x8d9296, q[0], base + 2.1, q[1]]); }
    solid(g, merge(parts));
    const room = front.L - sw - 2;
    if (room > 8) { const w = Math.min(22, room), s = F(sw + 1 + room / 2, .65); label(g, 'אסותא אשדוד', 'ASSUTA ASHDOD MEDICAL CENTER', w, w * .2, s[0], base + H - w * .11, s[1], fy, '#f4f2ec', '#1f8a5b'); }
    const em = F(front.L * .65, 6.05); label(g, 'חדר מיון', 'EMERGENCY', 7, 1.2, em[0], base + 4.2, em[1], fy, '#c8352e', '#ffffff');
  }

  /* Shevet Naftali: stone boundary walls with lattice, red-and-white curbs, green bins and blue street lamps */
  if (S.naftali && S.naftali.walls.length) {
    const { walls, curbs } = S.naftali, c = walls[walls.length >> 1], g = group(c[0], c[1], 700);
    const turn = (d, p) => { d.rotation.y = p[2]; };
    for (const side of [0, 1]) {
      const parts = [[B(3, 1.1, .35), 0xcdbd9f, 0, .55], [B(3, .12, .42), 0xb8a888, 0, 1.16], [B(3, .12, .3), 0xb8a888, 0, 2.06], [B(.32, 2.2, .4), 0xd8c9ab, -1.36, 1.1]];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) parts.push([B(.17, .17, .2), side ? 0xb5694a : 0xe4dccb, -1.05 + i * .29 + (j % 2) * .14, 1.36 + j * .25]);
      many(g, merge(parts), walls.filter(w => w[3] === side), turn);
    }
    for (const red of [0, 1]) many(g, merge([[B(2, .22, .3), red ? 0xb8332c : 0xe8e6e0, 0, .11]]), curbs.filter((_, i) => (i >> 1) % 2 === red), turn);
    many(g, merge([[Cy(.75, .65, 1.1), 0x2f6b4a, 0, .55], [Cy(.8, .8, .12), 0x2c2f31, 0, 1.16]]), walls.filter((_, i) => i % 23 === 5).map(w => [w[0] + Math.sin(w[2]) * 1.3 * (w[3] ? -1 : 1), w[1] + Math.cos(w[2]) * 1.3 * (w[3] ? -1 : 1), 0]));
    many(g, merge([[Cy(.09, .12, 7), 0x2b5aa0, 0, 3.5], [B(1.1, .14, .3), 0x2b5aa0, .5, 7], [B(.5, .1, .26), 0xfff3c4, .85, 6.9]]), walls.filter((_, i) => i % 9 === 0), (d, p) => { d.rotation.y = p[2] + (p[3] ? 1 : -1) * Math.PI / 2; });
  }

  /* fountain in the square */
  if (S.fountain) {
    const [g, [p]] = at(S.fountain, 700), y = y0(...p), parts = [[B(18, .5, 18), 0xc9bfa8, p[0], y + .05, p[1]], [B(13, .5, 9), 0x3f8fa8, p[0], y + .25, p[1]], [B(7, .9, 13), 0xb8ad97, p[0], y + .2, p[1]], [B(6, .95, 12), 0x55a7bd, p[0], y + .25, p[1]]];
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = i ? 1.5 + (i % 4) : 0, h = i ? 1.4 + (i % 3) * .7 : 6; parts.push([new THREE.ConeGeometry(i ? .18 : .45, h, 7), 0xeaf8ff, p[0] + Math.cos(a) * r, y + .7 + h / 2, p[1] + Math.sin(a) * r]); }
    solid(g, merge(parts));
    insert(walls, [p[0] - 6, p[1]], [p[0] + 6, p[1]], [[p[0] - 6, p[1]], [p[0] + 6, p[1]]], []);
  }

  /* palms around the named places */
  for (const k of ['bigPalms', 'yamPalms', 'hallPalms', 'maarPalms']) if (S[k]) { const [g, l] = at(S[k], 650); many(g, PROTO.palm, l, (d, p, i) => { d.rotation.y = i * 2.3; d.scale.setScalar(.85 + (i % 5) * .08); }); }

  /* stretched fabric shade sails */
  const sail = merge([[new THREE.ConeGeometry(6, 1.3, 3, 1, true), 0xf0e6cf, 0, 4.6], ...[0, 1, 2].map(i => [Cy(.12, .14, 4.4), 0x8d9296, Math.sin(i * 2.094) * 5.9, 2.2, Math.cos(i * 2.094) * 5.9])]);
  for (const k of ['sails', 'bigSails']) if (S[k]) { const [g, l] = at(S[k], 650); many(g, sail, l, (d, p, i) => d.rotation.y = i * 1.1); }

  if (S.gazebos) { const [g, l] = at(S.gazebos, 900); many(g, merge([[new THREE.ConeGeometry(3.6, 1.4, 4), 0x8a6a4a, 0, 3.4, 0, Math.PI / 4], ...[-2, 2].flatMap(x => [-2, 2].map(z => [B(.2, 2.8, .2), 0x6b4a2f, x, 1.4, z])), [B(2.4, .12, 1.2), 0xa98b66, 0, .8]]), l); }
  if (S.pergolas) { const [g, l] = at(S.pergolas, 650); many(g, merge([...[-3, -1, 1, 3].flatMap(x => [[B(.25, 3, .25), 0xd8ceb6, x, 1.5, -1.4], [B(.25, 3, .25), 0xd8ceb6, x, 1.5, 1.4]]), ...Array.from({ length: 11 }, (_, i) => [B(.18, .14, 3.6), 0x6b5138, -3.3 + i * .66, 3.1, 0])]), l, (d, p, i) => d.rotation.y = i * .9); }
  if (S.towers) { const [g, l] = at(S.towers, 1200); many(g, merge([...[-1.4, 1.4].flatMap(x => [-1.4, 1.4].map(z => [B(.25, 3, .25), 0x8a7458, x, 1.5, z])), [B(4, .25, 4), 0xa98b66, 0, 3], [B(3, 2.4, 3), 0xe8dcc0, 0, 4.4], [new THREE.ConeGeometry(2.8, 1.1, 4), 0x9a5a3c, 0, 6.15, 0, Math.PI / 4], [B(.9, .8, .1), 0x35606a, -1.52, 4.6, 0, Math.PI / 2]]), l); }

  /* marina: motor yachts and sailing boats at the piers */
  if (S.boats) {
    const list = []; for (let i = 0; i < S.boats.length; i += 3) list.push(S.boats.slice(i, i + 3));
    const bow = new THREE.ConeGeometry(1.45, 3, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).scale(1, .55, 1);
    const hull = [[B(5, .9, 2.1), 0xf6f7f8, 0, .55], [bow, 0xf6f7f8, 4, .55], [B(5.02, .18, 2.14), 0x23456b, 0, .35]];
    const motor = merge([...hull, [B(2.6, .8, 1.6), 0xffffff, -.4, 1.4], [B(2.2, .35, 1.65), 0x24323d, -.2, 1.55], [B(1.4, .5, 1.2), 0xf6f7f8, -.8, 2.05]]);
    const sailing = merge([...hull, [Cy(.06, .08, 9), 0xc8ccd0, .5, 5.4], [B(3, .25, .3), 0x2d5a8c, -.9, 1.9], [B(1.6, .5, 1.3), 0xffffff, -.8, 1.25]]);
    const g = group(list[0]?.[0] || 0, list[0]?.[1] || 0, 1500);
    [motor, sailing].forEach((geo, k) => many(g, geo, list.filter((p, i) => (i % 5 < 3 ? 0 : 1) === k), (d, p, i) => { d.position.y = 0; d.rotation.y = -p[2]; d.scale.setScalar(.85 + (i % 4) * .1); }));
  }

  /* cargo ships and container stacks in the port */
  if (S.ships) {
    const list = []; for (let i = 0; i < S.ships.length; i += 3) list.push(S.ships.slice(i, i + 3));
    const g = group(list[0]?.[0] || 0, list[0]?.[1] || 0, 3000);
    const cargo = []; for (let i = -4; i < 4; i++) for (const z of [-5, 0, 5]) cargo.push([B(9, 2.6 + ((i * 7 + z) & 3), 4.6), [0x9c3b2e, 0x2f5e8c, 0x3f7a4a, 0xc98a2c][(i + z + 40) % 4], i * 9.6, 9 + ((i * 7 + z) & 3) / 2, z]);
    many(g, merge([[B(92, 7, 17), 0x2b3440, 0, 3.5], [B(92.4, 1.6, 17.4), 0x8c2f28, 0, .6], [new THREE.ConeGeometry(12, 18, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).scale(1, .42, 1), 0x2b3440, 55, 3.5], [B(9, 13, 15), 0xeeeeea, -41, 13], [B(3, 5, 4), 0xc0392b, -43, 22], ...cargo]), list, (d, p) => { d.position.y = 0; d.rotation.y = -p[2]; });
  }
  if (S.containers) {
    const list = []; for (let i = 0; i < S.containers.length; i += 3) list.push(S.containers.slice(i, i + 3));
    const g = group(list[0]?.[0] || 0, list[0]?.[1] || 0, 2500), cols = [0x9c3b2e, 0x2f5e8c, 0x3f7a4a, 0xc98a2c, 0x7d848a];
    cols.forEach((hex, k) => { const boxes = []; list.forEach((p, i) => { for (let f = 0; f < p[2]; f++) if ((i * 3 + f) % 5 === k) boxes.push([p[0], p[1], f]); }); many(g, merge([[B(12, 2.6, 2.5), hex, 0, 1.3]]), boxes, (d, p) => d.position.y += p[2] * 2.65); });
  }

  /* Lachish park: reeds on the banks and a wooden footbridge */
  if (S.reeds) { const [g, l] = at(S.reeds, 1100); many(g, merge(Array.from({ length: 9 }, (_, i) => [new THREE.ConeGeometry(.12, 1.6 + (i % 3) * .5, 4), i % 3 ? 0x6f8f3c : 0xa79a5c, Math.cos(i * 2.4) * .12 * i, .9, Math.sin(i * 2.4) * .12 * i])), l, (d, p, i) => { d.rotation.y = i; d.scale.setScalar(.8 + (i % 4) * .15); }); }
  if (S.footbridge) {
    const [x, z, a, L] = S.footbridge, g = group(x, z, 800), parts = [], tx = Math.cos(a), tz = Math.sin(a), y = y0(x - tx * L / 2, z - tz * L / 2);
    for (let s = -L / 2; s <= L / 2; s += 1) {
      const h = y + .4 + 1.6 * (1 - (2 * s / L) ** 2), px = x + tx * s, pz = z + tz * s;
      parts.push([B(.95, .2, 3), 0x8a6a48, px, h, pz, -a]);
      for (const side of [-1.4, 1.4]) parts.push([B(.14, 1.1, .14), 0x6b4a2f, px - tz * side, h + .6, pz + tx * side], [B(1.05, .12, .14), 0x6b4a2f, px - tz * side, h + 1.15, pz + tx * side, -a]);
    }
    solid(g, merge(parts));
  }

  /* dune shrubs on the sand */
  if (S.dunes) {
    const l = pts(S.dunes);
    const cells = new Map(); for (const p of l) { const k = Math.floor(p[0] / 600) + ',' + Math.floor(p[1] / 600); (cells.get(k) || cells.set(k, []).get(k)).push(p); }
    for (const list of cells.values()) many(group(list[0][0], list[0][1], 750), PROTO.scrub, list, (d, p, i) => { d.rotation.y = i; d.scale.setScalar(.7 + (i % 5) * .2); });
  }

  /* BIG Fashion roof signs */
  if (S.bigSign) {
    const [g, [p]] = at(S.bigSign, 1200), y = y0(...p);
    solid(g, merge([[Cy(.35, .45, 22, 8), 0x8d9296, p[0], y + 11, p[1]], [B(11, 6, .8), 0x2b2d31, p[0], y + 24, p[1]]]));
    for (const s of [1, -1]) label(g, 'BIG', 'FASHION', 10, 5.2, p[0], y + 24, p[1] + s * .46, s > 0 ? 0 : Math.PI, '#2b2d31', '#e8383f');
  }

  window.PLACE_KIT = { S, pts, y0, group, solid, many, label, strut, outline, facing, surface };
  const cull = () => { for (const o of groups) o.g.visible = Math.hypot(camera.position.x - o.x, camera.position.z - o.z) < o.far; requestAnimationFrame(cull); };
  cull();
})();
