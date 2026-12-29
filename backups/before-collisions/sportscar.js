'use strict';
/* The player's car: a smooth coupe on the footprint of the old box car (2.1 x 4.4 m). Front is +z.
   The body is one mathematical surface P(z, w); panels, lamps and gaps are patches of that same surface. */

/* smooth curve through [z, value] points */
function curve(points) {
  const n = points.length, m = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return z => {
    if (z <= points[0][0]) return points[0][1];
    if (z >= points[n - 1][0]) return points[n - 1][1];
    let i = 0; while (z > points[i + 1][0]) i++;
    const [x0, y0] = points[i], [x1, y1] = points[i + 1], h = x1 - x0, t = (z - x0) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m[i + 1];
  };
}
const CAR = { axle: 1.4, r: .345, arch: .405, half: 2.2 };

/* ---------- paint, glass, metal, rubber ---------- */
const carMaterials = (() => {
  const std = o => { const m = new THREE.MeshStandardMaterial(Object.assign({ envMap: ENV.day }, o)); envMaterials.add(m); return m; };
  // metal flakes: about 1 mm each, every one tilted its own way. Mipmaps average them away with distance.
  const N = 256, nc = canvas(N), rc = canvas(N), ng = nc.getContext('2d'), rg = rc.getContext('2d');
  const ni = ng.createImageData(N, N), ri = rg.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const flake = Math.random() < .6, a = Math.random() * 6.283, t = flake ? Math.random() * .42 : 0;
    ni.data.set([(Math.cos(a) * t * .5 + .5) * 255, (Math.sin(a) * t * .5 + .5) * 255, (Math.sqrt(1 - t * t) * .5 + .5) * 255, 255], i * 4);
    ri.data.set([0, flake ? 85 : 140, flake ? 215 : 120, 255], i * 4); // green = roughness, blue = metalness
  }
  ng.putImageData(ni, 0, 0); rg.putImageData(ri, 0, 0);
  const flakeN = texture(nc), flakeR = texture(rc);
  const paint = new THREE.MeshPhysicalMaterial({
    color: lin(0x1158c4), metalness: 1, roughness: 1, metalnessMap: flakeR, roughnessMap: flakeR, normalMap: flakeN, normalScale: new THREE.Vector2(.8, .8),
    clearcoat: 1, clearcoatRoughness: .035, envMap: ENV.day, envMapIntensity: 1.5
  });
  envMaterials.add(paint);
  // brushed metal: fine scratches in one direction
  const bc = canvas(256), bg = bc.getContext('2d'); bg.fillStyle = 'rgb(0,90,255)'; bg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { bg.fillStyle = `rgba(0,${Math.random() < .5 ? 45 : 150},255,.35)`; bg.fillRect(Math.random() * 256 - 40, Math.random() * 256, rand(40, 200), 1); }
  const brushed = texture(bc);
  return {
    paint,
    glass: std({ color: lin(0x0d1418), roughness: .04, metalness: .55, envMapIntensity: 1.3 }),
    black: std({ color: lin(0x15171a), roughness: .55, metalness: .1, side: THREE.DoubleSide }),
    rim: std({ color: lin(0xc9ccd0), roughness: 1, metalness: 1, roughnessMap: brushed, bumpMap: brushed, bumpScale: .0006 }),
    disc: std({ color: lin(0x8d9195), roughness: .4, metalness: .9 }),
    tyre: std({ color: lin(0x1b1b1c), roughness: .96, metalness: 0 }),
    caliper: std({ color: lin(0xe9b51e), roughness: .4, metalness: .1 }),
    plate: std({ color: lin(0xf2c21a), roughness: .45, metalness: .1 }),
    head: std({ color: lin(0xf4f7ff), roughness: .1, emissive: lin(0xe8f1ff), emissiveIntensity: .5 }),
    tail: std({ color: lin(0x7a0610), roughness: .15, emissive: lin(0xff1020), emissiveIntensity: .8 })
  };
})();

function makeSportsCar() {
  const { axle, r: WR, arch: AR } = CAR, mats = carMaterials;
  const top = curve([[-2.2, .8], [-2.08, .94], [-1.75, .975], [-1.2, .97], [-.4, .93], [.5, .91], [1, .87], [1.5, .79], [1.9, .69], [2.1, .6], [2.2, .52]]);
  const wide = curve([[-2.2, .84], [-2.08, .94], [-1.75, 1], [-1.35, 1.02], [-.75, .965], [0, .935], [.7, .95], [1.35, 1.005], [1.75, .97], [2, .86], [2.12, .74], [2.2, .6]]);
  const mid = curve([[-2.2, .62], [-1.4, .69], [0, .6], [1.4, .66], [1.9, .53], [2.2, .42]]);
  const low = curve([[-2.2, .36], [-1.9, .24], [-1, .19], [1, .19], [1.9, .19], [2.2, .25]]);
  const fender = z => .085 * Math.exp(-(((z - 1.32) / .42) ** 2)) + .075 * Math.exp(-(((z + 1.38) / .5) ** 2));
  const SPLIT = .35;
  // w = 0 sill, SPLIT = widest line, 1 = centre of the bonnet
  const body = (z, w, side) => {
    const W = wide(z), ym = mid(z), H = top(z), yl = low(z);
    let x, y;
    if (w < SPLIT) { const t = w / SPLIT; y = yl + (ym - yl) * t; x = W * (1 - .075 * (1 - t) ** 2); }
    else {
      const a = (w - SPLIT) / (1 - SPLIT) * Math.PI / 2, e = .66;
      x = W * Math.pow(Math.max(0, Math.cos(a)), e); y = ym + (H - ym) * Math.pow(Math.sin(a), e * 1.12);
      const q = x / W; y += fender(z) * Math.exp(-(((q - .8) / .2) ** 2)) * Math.min(1, (w - SPLIT) * 5);
    }
    return [x * side, y, z];
  };
  // cabin: w = 0 at the belt line, 1 at the centre of the roof
  const roofY = curve([[-1.85, .955], [-1.5, 1.06], [-1.1, 1.19], [-.65, 1.3], [-.2, 1.345], [.15, 1.32], [.5, 1.18], [.85, .97], [1.02, .845]]);
  const roofW = curve([[-1.85, .5], [-1.4, .68], [-.8, .79], [-.2, .825], [.4, .81], [.8, .76], [1.02, .64]]);
  const belt = z => top(z) - .07;
  const cabin = (z, w, side) => {
    const a = w * Math.PI / 2, W = roofW(z), y0 = belt(z);
    return [W * Math.pow(Math.max(0, Math.cos(a)), .62) * side, y0 + (roofY(z) - y0) * Math.pow(Math.sin(a), .86), z];
  };

  const parts = {}; // material -> geometries
  const add = (mat, geo) => (parts[mat] || (parts[mat] = [])).push(geo.index ? geo.toNonIndexed() : geo);
  /* a patch of a surface: zs = stations, w0/w1 may depend on z; normals come from the surface itself, so all panels shade as one */
  const patch = (mat, fn, zs, w0, w1, nw, off = 0) => {
    const f0 = typeof w0 === 'function' ? w0 : () => w0, f1 = typeof w1 === 'function' ? w1 : () => w1;
    for (const side of [1, -1]) {
      const v = zs.map(z => {
        const a = f0(z), b = f1(z), row = []; let len = 0, last = null;
        for (let j = 0; j <= nw; j++) {
          const w = a + (b - a) * j / nw, e = .004;
          const p = fn(z, w, side), z0 = fn(z - e, w, side), z1 = fn(z + e, w, side), u0 = fn(z, Math.max(0, w - e), side), u1 = fn(z, Math.min(1, w + e), side);
          const n = new THREE.Vector3(z1[0] - z0[0], z1[1] - z0[1], z1[2] - z0[2]).cross(new THREE.Vector3(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]));
          if (w > .995) n.x = 0; // both halves meet smoothly in the middle
          n.normalize(); if (n.x * side + n.y * .6 < 0) n.negate();
          if (last) len += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p;
          row.push({ p: [p[0] + n.x * off, p[1] + n.y * off, p[2] + n.z * off], n, uv: [z * 4, len * 4] });
        }
        return row;
      });
      const pos = [], nor = [], uv = [], push = q => { pos.push(...q.p); nor.push(q.n.x, q.n.y, q.n.z); uv.push(...q.uv); };
      for (let i = 0; i + 1 < v.length; i++) for (let j = 0; j < nw; j++) {
        const a = v[i][j], b = v[i + 1][j], c = v[i + 1][j + 1], d = v[i][j + 1];
        for (const t of [[a, d, c], [a, c, b]]) { // wind every triangle so it faces the way its normal points
          const [p, q, r] = t.map(k => k.p), ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], n = t[0].n;
          (((uy * vz - uz * vy) * n.x + (uz * vx - ux * vz) * n.y + (ux * vy - uy * vx) * n.z) < 0 ? [t[0], t[2], t[1]] : t).forEach(push);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      add(mat, g);
    }
  };
  const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  const solidPart = (mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => { geo.rotateX(rx); geo.rotateZ(rz); geo.rotateY(ry); geo.translate(x, y, z); add(mat, geo); };

  /* body shell; the lower edge rises around the wheels */
  const zs = range(-CAR.half, CAR.half, 74);
  for (const c of [-axle, axle]) { for (const a of range(0, Math.PI, 22)) zs.push(c + AR * Math.cos(a)); zs.push(c - AR - .001, c + AR + .001); }
  zs.sort((a, b) => a - b);
  const edge = z => {
    const d = Math.min(Math.abs(z - axle), Math.abs(z + axle)); if (d > AR) return 0;
    const y = WR + Math.sqrt(AR * AR - d * d); let a = 0, b = .8;
    for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (body(z, m, 1)[1] < y) a = m; else b = m; }
    return a;
  };
  patch('paint', body, zs, edge, 1, 30);
  for (const end of [-1, 1]) { // close nose and tail
    const z = end * CAR.half, ring = [];
    for (let j = 0; j <= 24; j++) ring.push(body(z, j / 24, 1)); for (let j = 24; j >= 0; j--) ring.push(body(z, j / 24, -1));
    const pos = [], c = [0, (ring[0][1] + top(z)) / 2, z];
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; pos.push(...c, ...(end > 0 ? [...a, ...b] : [...b, ...a])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => i % 3 ? [] : [pos[i] * 4, pos[i + 1] * 4]), 2)); add('paint', g);
  }
  // flared lips over the wheels, dark wells behind them
  for (const z of [-axle, axle]) for (const s of [-1, 1]) {
    const lip = []; for (const a of range(-.18, Math.PI + .18, 26)) { const zz = z + AR * Math.cos(a), yy = WR + AR * Math.sin(a); let w = 0; for (let k = 0, a0 = 0, b0 = .8; k < 16; k++) { w = (a0 + b0) / 2; if (body(zz, w, 1)[1] < yy) a0 = w; else b0 = w; } lip.push(new THREE.Vector3((body(zz, w, 1)[0] + .002) * s, yy, zz)); }
    add('paint', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lip), 40, .02, 8));
    solidPart('black', new THREE.CylinderGeometry(AR, AR, .42, 28, 1, true, -.1, Math.PI + .2), s * .77, WR, z, 0, 0, Math.PI / 2);
    solidPart('black', new THREE.CircleGeometry(AR, 28, 0, Math.PI), s * .57, WR, z, Math.PI / 2);
  }
  solidPart('black', new THREE.BoxGeometry(1.14, .3, 4.1), 0, .33, 0);
  solidPart('black', new THREE.BoxGeometry(1.7, .06, 1.85), 0, .2, 0);

  /* cabin: dark glass all round, painted roof, pillars and belt */
  patch('glass', cabin, range(-1.85, 1.02, 44), 0, 1, 20);
  patch('paint', cabin, range(-.92, .2, 18), .56, 1, 12, .008);
  const band = (z0, z1, w0, w1, mat = 'paint', off = .009) => patch(mat, cabin, range(z0, z1, 16), w0, w1, 5, off);
  band(-.92, .2, .5, .56); // roof rail
  const pillar = (za, zb, wa, wb, half, mat) => patch(mat, (t, w, s) => cabin(za + (zb - za) * t + (w - .5) * half, wa + (wb - wa) * t, s), range(.001, .999, 14), 0, 1, 3, .011);
  pillar(.96, .18, .12, .56, .1, 'paint'); // windscreen pillar
  pillar(-1.72, -.9, .16, .56, .2, 'paint'); // rear pillar
  pillar(-.5, -.42, .02, .5, .07, 'black'); // between the side windows

  /* gaps, vents, lamps: patches lying on the body */
  const gap = (za, wa, zb, wb, half = .006) => patch('black', (t, w, s) => { const z = za + (zb - za) * t, q = wa + (wb - wa) * t; return Math.abs(zb - za) > .2 ? body(z, q + (w - .5) * half * 1.6, s) : body(z + (w - .5) * half * 2, q, s); }, range(.001, .999, 16), 0, 1, 1, .0025);
  gap(.72, .04, .62, .66); gap(-.62, .05, -.5, .66); gap(.72, .04, -.62, .05); // door
  gap(1.85, .8, .95, .74); gap(-1.95, .78, -1.72, .8); // bonnet, boot
  patch('black', (t, w, s) => body(-.7 - t * .24, .2 + w * (.2 + .1 * t), s), range(.001, .999, 6), 0, 1, 5, .003); // side intake
  patch('black', body, range(-.95, .95, 24), 0, .06, 2, .012); // sill
  patch('black', (t, w, s) => body(-.32 - t * .17, .455 + w * .022, s), range(.001, .999, 4), 0, 1, 2, .012); // handle
  patch('glass', (t, w, s) => body(1.62 + t * .42, .53 + .06 * t + w * (.13 - .05 * t), s), range(.001, .999, 14), 0, 1, 6, .005); // headlamp lens
  patch('head', (t, w, s) => body(1.64 + t * .38, .545 + .06 * t + w * .025, s), range(.001, .999, 14), 0, 1, 2, .009); // its light strip
  patch('black', (t, w, s) => body(1.98 + t * .2, .1 + w * .22, s), range(.001, .999, 6), 0, 1, 4, .004); // corner intakes
  solidPart('black', new THREE.BoxGeometry(1.06, .11, .03), 0, .335, 2.2);
  solidPart('black', new THREE.BoxGeometry(1.5, .025, .22), 0, .185, 2.06); // splitter

  /* tail: dark panel, one light bar across the whole width, diffuser, exhausts */
  const tailZ = x => { // where the tail surface is at height .74
    let a = -2.2, b = -1.6; if (Math.abs(x) < .8) return -2.2;
    for (let i = 0; i < 16; i++) { const m = (a + b) / 2; let q = 0; for (let k = 0, c = 0, d = .9; k < 14; k++) { q = (c + d) / 2; if (body(m, q, 1)[1] < .72) c = q; else d = q; } if (body(m, q, 1)[0] < Math.abs(x)) a = m; else b = m; }
    return b;
  };
  const arc = y => new THREE.CatmullRomCurve3(range(-.96, .96, 32).map(x => new THREE.Vector3(x, y, tailZ(x) - .004)));
  const flat = (mat, h, d, y) => { const c = arc(0), g = new THREE.TubeGeometry(c, 60, 1, 10); // squash the round tube into a bar
    const p = g.attributes.position; for (let i = 0; i <= 60; i++) { const o = c.getPointAt(i / 60); for (let j = 0; j <= 10; j++) { const k = i * 11 + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * d, y + p.getY(k) * h, o.z + (p.getZ(k) - o.z) * d); } } g.computeVertexNormals(); add(mat, g); };
  flat('black', .06, .012, .715); flat('tail', .018, .026, .722);
  solidPart('black', new THREE.BoxGeometry(1.35, .16, .1), 0, .4, -2.17);
  for (const x of [-.45, -.15, .15, .45]) solidPart('black', new THREE.BoxGeometry(.02, .13, .3), x, .27, -2.08);
  for (const s of [-1, 1]) for (const d of [.5, .63]) { solidPart('rim', new THREE.TorusGeometry(.045, .01, 8, 18), s * d, .4, -2.235); solidPart('black', new THREE.CircleGeometry(.043, 16), s * d, .4, -2.228, Math.PI); }
  solidPart('plate', new THREE.BoxGeometry(.52, .115, .015), 0, .56, -2.207); solidPart('plate', new THREE.BoxGeometry(.52, .1, .015), 0, .335, 2.22);
  // small lip spoiler
  add('paint', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(range(-.8, .8, 16).map(x => new THREE.Vector3(x, .968 - .05 * x * x, -2.03 + .06 * x * x))), 30, .022, 8));

  /* mirrors */
  for (const s of [-1, 1]) {
    const shell = new THREE.SphereGeometry(1, 20, 14); shell.scale(.1, .065, .075); solidPart('paint', shell, s * .95, 1.0, .56);
    const face = new THREE.SphereGeometry(1, 16, 10); face.scale(.085, .052, .02); solidPart('glass', face, s * .95, 1.0, .49);
    solidPart('black', new THREE.BoxGeometry(.18, .022, .05), s * .83, .95, .58, 0, 0, s * .3);
  }

  const g = new THREE.Group();
  const join = list => { // merge geometries that have position, normal and uv
    const out = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const all = new Float32Array(list.reduce((s, q) => s + q.attributes.position.count * size, 0)); let o = 0;
      for (const q of list) { if (q.attributes[name]) all.set(q.attributes[name].array, o); o += q.attributes.position.count * size; }
      out.setAttribute(name, new THREE.BufferAttribute(all, size));
    }
    return out;
  };
  const flush = (into, set) => { for (const [mat, list] of Object.entries(set)) { const m = new THREE.Mesh(join(list), mats[mat]); m.castShadow = mat !== 'head' && mat !== 'tail'; m.receiveShadow = mat === 'paint' || mat === 'black'; into.add(m); } };
  const lean = new THREE.Group(); // the body leans, the wheels stay on the road
  flush(lean, parts); g.add(lean);

  /* ---------- wheels: rubber tyre, brushed five-twin-spoke rim, disc and caliper ---------- */
  const lathe = pts => { const q = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 48); q.rotateZ(-Math.PI / 2); return q.toNonIndexed(); }; // axis becomes +x (outside)
  const wp = { tyre: [], rim: [], disc: [], black: [] };
  wp.tyre.push(lathe([[.245, -.125], [.3, -.135], [.33, -.125], [WR, -.095], [WR, -.052], [WR - .007, -.05], [WR - .007, -.042], [WR, -.04], [WR, .04], [WR - .007, .042], [WR - .007, .05], [WR, .052], [WR, .095], [.33, .125], [.3, .135], [.245, .125]]));
  wp.rim.push(lathe([[.235, -.12], [.225, -.02], [.228, .09], [.25, .112], [.256, .126], [.246, .13], [.236, .118], [.225, .09]]));
  for (let i = 0; i < 5; i++) for (const o of [-.13, .13]) {
    const s = new THREE.BoxGeometry(.03, .2, .03, 1, 6, 1), p = s.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) / .2 + .5; p.setX(k, p.getX(k) * (1.1 - .3 * t) + .075 + .035 * t * t); p.setZ(k, p.getZ(k) * (1.25 - .35 * t)); }
    s.translate(0, .135, 0); s.rotateX(o * .55); s.rotateX(i * Math.PI * 2 / 5 + o); s.computeVertexNormals(); wp.rim.push(s.toNonIndexed());
  }
  wp.rim.push(lathe([[.0001, .1], [.03, .1], [.036, .092], [.062, .088], [.068, .06], [.06, .02]]));
  for (let i = 0; i < 5; i++) { const b = new THREE.CylinderGeometry(.008, .008, .02, 6).rotateZ(Math.PI / 2); b.translate(.093, .048, 0); b.rotateX(i * Math.PI * 2 / 5 + .63); wp.disc.push(b.toNonIndexed()); }
  wp.disc.push(lathe([[.06, .0], [.18, .0], [.185, .008], [.18, .018], [.06, .018]]));
  wp.black.push(lathe([[.0001, -.03], [.232, -.03]]));
  const wheels = [];
  for (const z of [axle, -axle]) for (const s of [1, -1]) {
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.position.set(s * .865, WR, z); pivot.rotation.y = s > 0 ? 0 : Math.PI;
    flush(spin, wp); pivot.add(spin);
    const c = new THREE.Mesh(new THREE.BoxGeometry(.05, .1, .06), mats.caliper); c.position.set(.03, .06, .15 * (z > 0 ? -s : s)); c.rotation.x = (z > 0 ? -s : s) * 1.15; pivot.add(c);
    g.add(pivot); wheels.push({ pivot, spin, side: s, front: z > 0, base: pivot.rotation.y });
  }

  /* soft contact shadow under the car */
  const cs = canvas(64, 128), q = cs.getContext('2d'); q.filter = 'blur(7px)'; q.fillStyle = '#000'; q.fillRect(14, 16, 36, 96);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(3, 5.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texture(cs), transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
  blob.position.y = .035; blob.renderOrder = 4; g.add(blob);

  g.userData = { head: [mats.head], tail: [mats.tail], wheels, body: lean, lift: .11, own: true };
  return g;
}
/* wheels roll and steer with the car: steer is the real angle of the front wheels, a handbrake locks the rear ones */
function rollWheels(mesh, v, steer, dt, locked) {
  for (const w of mesh.userData.wheels) {
    if (w.front || !locked) w.spin.rotation.x += w.side * v * dt / CAR.r;
    if (w.front) w.pivot.rotation.y = w.base + steer;
  }
}
