'use strict';
/* Tall or distinctive things mapped in OpenStreetMap; they stay visible from far away. */
(() => {
  const M_ = M.marks || {};
  const triples = a => { const out = []; for (let i = 0; i < (a || []).length; i += 3) out.push({ x: a[i], z: a[i + 1], r: a[i + 2] }); return out; };
  const many = (geo, list, place) => {
    if (!list.length) return;
    const m = new THREE.InstancedMesh(geo, PROP, list.length), d = new THREE.Object3D();
    list.forEach((p, i) => { d.position.set(p.x, surfaceY(p.x, p.z), p.z); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); place(d, p, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.frustumCulled = false; scene.add(m);
  };
  // port gantry cranes: legs, bridge and a long boom over the water
  many(merge([
    ...[-9, 9].flatMap(x => [-7, 7].map(z => [B(1.4, 34, 1.4), 0x2f6fb5, x, 17, z])),
    [B(20, 2.5, 16), 0x2f6fb5, 0, 34], [B(52, 2, 3), 0xe8c13a, -16, 37], [B(7, 5, 7), 0xe8e8e4, 6, 39], [B(1.2, 16, 1.2), 0x2f6fb5, 2, 44]
  ]), (M.places || {}).port ? [] : triples(M_.crane), () => {});   // gates.js has its own cranes
  // power station and industry chimneys, banded red and white at the top
  many(merge([[Cy(3.4, 5.6, 120, 16), 0xc9c4ba, 0, 60], ...[0, 1, 2, 3].map(i => [Cy(3.45 + i * .06, 3.51 + i * .06, 5, 16), i % 2 ? 0xe8e8e4 : 0xc0392b, 0, 117.5 - i * 5])]),
    triples(M_.chimney), (d, p) => d.scale.setScalar(p.r > 3 ? 1.1 : .9));
  many(merge([[new THREE.CylinderGeometry(1, 1, 1, 20), 0xd6d8d6, 0, .5], [new THREE.ConeGeometry(1, .18, 20), 0xaeb2b0, 0, 1.09]]),
    triples(M_.tank).filter(t => !triples(M_.lighthouse).some(l => Math.hypot(l.x - t.x, l.z - t.z) < 25)), (d, p) => { const r = Math.max(2.5, p.r * .95); d.scale.set(r, Math.max(5, Math.min(16, r * .9)), r); });
  many(merge([[new THREE.CylinderGeometry(3, 3, 26, 14), 0xcfd2cf, 0, 13], [new THREE.ConeGeometry(3.2, 3, 14), 0x9aa09d, 0, 27.5]]), triples(M_.silo), () => {});
  // Ashdod Light on Yona hill, after photos on Wikimedia Commons: a red and white checked drum between
  // concrete shafts, standing on the round wall of an old water reservoir, 42 m in all
  const CON = 0xbdb6a4, ring = (r, h, y, c, open) => [new THREE.CylinderGeometry(r, r, h, 32, 1, open), c, 0, y];
  const checks = [];
  for (let row = 0; row < 6; row++) for (let k = 0; k < 12; k++)
    checks.push([new THREE.CylinderGeometry(3.4, 3.4, 2.6, 2, 1, true, k * Math.PI / 6, Math.PI / 6), (row + k) % 2 ? 0xf1efe9 : 0xa8362c, 0, 18.3 + row * 2.6]);
  many(merge([
    ring(11, 7, 3.5, CON), ...Array.from({ length: 64 }, (_, i) => [B(.14, 2.2, .14), 0xd8d8d4, Math.cos(i * Math.PI / 32) * 10.8, 8.1, Math.sin(i * Math.PI / 32) * 10.8]),
    ring(2.9, 10, 12, CON), ...checks, ring(3.8, .6, 33.8, CON), ring(1.6, 2, 35, 0x24323d), ring(2, .4, 36.2, CON),
    [B(1.5, 33, 1.5), CON, -4, 23.5], [B(3.4, 1.3, 2.6), CON, -4.6, 35.5], [B(3.4, 1.3, 2.6), CON, -4.6, 40.5],
    [B(1.2, 30, 1.2), CON, 3.9, 22], [B(3, 1.3, 2.4), CON, 4.4, 37], [Cy(.06, .06, 6), 0x8d9296, -4, 44]
  ]), triples(M_.lighthouse), () => {});
  // street sculptures: a plinth with an abstract shape, a different colour each
  const art = [0xd9363e, 0x1d6fd1, 0xf2c012, 0x2a9d8f];
  art.forEach((colour, k) => many(merge([[B(1.6, 1, 1.6), 0xb9b2a4, 0, .5], [new THREE.TorusGeometry(1.1, .28, 8, 20), colour, 0, 2.4, 0, .6], [new THREE.IcosahedronGeometry(.55, 0), colour, .2, 3.6]]),
    triples(M_.art).filter(p => !((M.places || {}).own || []).some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2])).filter((p, i) => i % art.length === k), (d, p, i) => d.rotation.y = i * 1.7));
  many(merge([[B(2.6, .5, 2.6), 0x9b958a, 0, .25], [B(.9, 4.2, .5), 0xd8d2c4, 0, 2.6], [B(1.6, .9, .12), 0x2a2c2e, 0, 1.4, .32]]), triples(M_.monument).filter(p => !((M.places || {}).own || []).some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2])), () => {});
  // ancient walls (Ashdod-Yam fortress): broken stone courses of uneven height
  const stones = [];
  for (const f of M_.ruins || []) for (let i = 0; i + 3 < f.length; i += 2) {
    const L = Math.hypot(f[i + 2] - f[i], f[i + 3] - f[i + 1]), ry = -Math.atan2(f[i + 3] - f[i + 1], f[i + 2] - f[i]);
    for (let s = 1.2; s < L; s += 2.4) stones.push({ x: f[i] + (f[i + 2] - f[i]) * s / L, z: f[i + 1] + (f[i + 3] - f[i + 1]) * s / L, ry });
  }
  many(merge([[B(2.4, 1, 1.6), 0xb89a6a, 0, .5]]), stones, (d, p, i) => { d.rotation.y = p.ry; d.scale.y = 1.2 + 3 * Math.abs(Math.sin(i * 1.3)); });
})();
