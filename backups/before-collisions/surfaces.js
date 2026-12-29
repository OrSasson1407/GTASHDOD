'use strict';
/* Road, concrete and sign materials. Every detail lives in a mipmapped texture, so whatever is smaller
   than a pixel is drawn as its average and does not flicker in the distance. */

const roadTexture = (c, srgb) => { const t = texture(c, srgb); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
/* paint something that crosses the edge of a tile on the other side too */
function wrapped(g, w, h, x, y, r, fn) {
  for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) if (x + ox > -r && x + ox < w + r && y + oy > -r && y + oy < h + r) { g.save(); g.translate(x + ox, y + oy); fn(g); g.restore(); }
}
/* photo to neutral grey with a chosen average and contrast; grain adds single light and dark stones */
function neutral(img, size, mean, contrast, grain, tintRGB = [1, 1, 1], floor = -255) { // floor: how much darker than average the photo may get
  const c = canvas(size), g = c.getContext('2d'); g.drawImage(img, 0, 0, size, size);
  const im = g.getImageData(0, 0, size, size), d = im.data; let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
  const avg = sum / (size * size);
  for (let i = 0; i < d.length; i += 4) {
    const k = Math.random(), stone = k < .06 ? grain : k < .14 ? -grain * .8 : (Math.random() - .5) * grain * .5;
    const v = mean + Math.max(floor, (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11 - avg) * contrast) + stone;
    d[i] = v * tintRGB[0]; d[i + 1] = v * tintRGB[1]; d[i + 2] = v * tintRGB[2];
  }
  g.putImageData(im, 0, 0); return c;
}
/* a wide, slow variation (stains, worn areas) multiplied over the fine texture, so its tiles do not show */
function macro(mat, tex, scale, strength) {
  mat.onBeforeCompile = s => {
    s.uniforms.macroMap = { value: tex }; s.uniforms.macroK = { value: new THREE.Vector2(scale, strength) };
    s.fragmentShader = 'uniform sampler2D macroMap; uniform vec2 macroK;\n' + s.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
      vec2 mUv = mat2(.94, .34, -.34, .94) * vUv * macroK.x;
      diffuseColor.rgb *= mix(1.0, texture2D(macroMap, mUv).r * 2.0, macroK.y);`);
  };
  mat.needsUpdate = true;
}
const stains = (() => {
  const c = canvas(512), g = c.getContext('2d'); g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 150; i++) {
    const r = rand(14, 90), dark = Math.random() < .52, a = rand(.04, .15);
    wrapped(g, 512, 512, Math.random() * 512, Math.random() * 512, r, q => {
      const e = q.createRadialGradient(0, 0, r * .15, 0, 0, r); e.addColorStop(0, `rgba(${dark ? '40,40,40' : '215,215,215'},${a})`); e.addColorStop(1, `rgba(${dark ? '40,40,40' : '215,215,215'},0)`);
      q.rotate(i); q.scale(1, .55); q.fillStyle = e; q.fillRect(-r, -r, 2 * r, 2 * r);
    });
  }
  for (let i = 0; i < 26; i++) { const r = rand(2, 6); wrapped(g, 512, 512, Math.random() * 512, Math.random() * 512, r, q => { q.fillStyle = 'rgba(50,50,50,.3)'; q.beginPath(); q.arc(0, 0, r, 0, 7); q.fill(); }); } // oil drops
  return roadTexture(c);
})();

/* ---------- asphalt: neutral grey, visible stones ---------- */
{
  const m = MAT.asphalt, rep = m.map.repeat.x;
  m.map = roadTexture(neutral(IMG.asphalt.d, 1024, 140, .8, 36, [1.01, 1, .985], -6), true); m.map.repeat.set(rep, rep);
  m.color.setScalar(1); m.normalMap.anisotropy = m.roughnessMap.anisotropy = 4; m.normalScale = new THREE.Vector2(.45, .45);
  macro(m, stains, .087, .85);
}
const overlay = (k, o) => Object.assign({ transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k, envMap: ENV.day, metalness: 0 }, o);

/* worn paint: thin where wheels pass, chipped along the grain. Blended, not cut out, so far lines stay calm */
MAT.paint = (() => {
  const c = canvas(512), g = c.getContext('2d'), im = g.createImageData(512, 512), wear = canvas(512), w = wear.getContext('2d');
  w.fillStyle = 'rgb(205,205,205)'; w.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) { const r = rand(4, 46), a = rand(.1, .5); wrapped(w, 512, 512, Math.random() * 512, Math.random() * 512, r, q => { const e = q.createRadialGradient(0, 0, 0, 0, 0, r); e.addColorStop(0, `rgba(${i % 3 ? '60,60,60' : '255,255,255'},${a})`); e.addColorStop(1, 'rgba(120,120,120,0)'); q.fillStyle = e; q.fillRect(-r, -r, 2 * r, 2 * r); }); }
  const d = w.getImageData(0, 0, 512, 512).data;
  for (let i = 0; i < d.length; i += 4) {
    const solid = d[i] / 255, chip = Math.random(), a = Math.max(0, Math.min(1, (solid - chip * .62) * 3.2)), v = 226 + (Math.random() - .5) * 26;
    im.data.set([v, v - 3, v - 14, a * 235], i);
  }
  g.putImageData(im, 0, 0);
  return new THREE.MeshStandardMaterial(overlay(2, { map: roadTexture(c, true), roughness: .75 }));
})();
/* a few hairline cracks, under a centimetre wide */
MAT.crack = (() => {
  const c = canvas(512), g = c.getContext('2d'); g.lineCap = 'round';
  const branch = (x, y, a, len, w) => {
    g.lineWidth = w; g.strokeStyle = `rgba(20,20,21,${.55 + w * .15})`; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < len; i++) {
      a += rand(-.45, .45); x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y);
      if (w > .75 && Math.random() < .09) { g.stroke(); branch(x, y, a + pick([-1, 1]) * rand(.5, 1.2), rand(5, 16) | 0, w * .65); g.lineWidth = w; g.strokeStyle = `rgba(20,20,21,${.55 + w * .15})`; g.beginPath(); g.moveTo(x, y); }
    }
    g.stroke();
  };
  branch(250, 30, 1.55, 46, 1.15); branch(90, 260, .3, 24, .8);
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = 12; g.strokeRect(0, 0, 512, 512);
  return new THREE.MeshStandardMaterial(overlay(2, { map: roadTexture(c, true), roughness: 1 }));
})();
/* rubber left by locked wheels: u across one tyre, v along the mark, fading at both ends */
MAT.skid = (() => {
  const c = canvas(64, 512), g = c.getContext('2d'), im = g.createImageData(64, 512), rib = Array.from({ length: 64 }, (_, x) => .84 + .16 * Math.sin(x * .85) * Math.sin(x * .31 + 1));
  for (let y = 0; y < 512; y++) for (let x = 0; x < 64; x++) {
    const u = x / 63, v = y / 511, side = Math.min(1, Math.min(u, 1 - u) * 7), end = Math.min(1, v * 5) * Math.min(1, (1 - v) * 2.2);
    im.data.set([14, 14, 15, 255 * .93 * side * end * rib[x] * (.82 + Math.random() * .18)], (y * 64 + x) * 4);
  }
  g.putImageData(im, 0, 0);
  const t = roadTexture(c, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.MeshStandardMaterial(overlay(4, { map: t, roughness: 1, envMapIntensity: .5 }));
})();
/* a pair of long black marks that swing from one lane into another; same place every time a tile is rebuilt */
function tyreMarks(r, y, L, at) {
  if (r.w < 6 || r.round || L < 24) return;
  const b = bucket('skid'), up = [0, 1, 0];
  for (let s0 = 3; s0 + 18 < L; s0 += 34) {
    const k = rnd(r.a[0] + s0, r.b[1], 5); if (k > .5) continue;
    const len = Math.min(L - s0 - 2, 18 + k * 34), room = r.w / 2 - 1.5, dir = rnd(s0, r.a[1], 6) < .5 ? 1 : -1;
    const from = -dir * room * (.35 + rnd(s0, r.a[0], 7) * .6), to = dir * room * (.1 + rnd(r.a[1], s0, 8) * .85), n = Math.ceil(len / 1.1);
    const off = t => from + (to - from) * t * t * (3 - 2 * t) + Math.sin(t * 5 + k * 9) * .16;
    for (const wheel of [-.8, .8]) for (let i = 0; i < n; i++) {
      const row = t => { const o = off(t) + wheel, slope = (off(t + .01) - off(t - .01)) / (.02 * len), q = Math.hypot(1, slope); // edges stay square to the path
        return [-.13, .13].map(e => { const p = at(s0 + t * len - e * slope / q, o + e / q); return [p[0], surfaceY(p[0], p[1]) + y + .036, p[1]]; }); };
      const t0 = i / n, t1 = (i + 1) / n, A = row(t0), B2 = row(t1);
      tri(b, A[0], A[1], B2[1], [0, t0], [1, t0], [1, t1], up); tri(b, A[0], B2[1], B2[0], [0, t0], [1, t1], [0, t1], up);
    }
  }
}

/* balcony rails: bars thinner than a pixel become partial cover instead of blinking on and off */
Object.assign(MAT.rail, { alphaToCoverage: true, alphaTest: .04 });

/* ---------- concrete ---------- */
{
  const m = MAT.concrete, rep = m.map.repeat.x;
  m.map = roadTexture(neutral(IMG.concrete.d, 512, 176, 1, 9, [1, .985, .95]), true); m.map.repeat.set(rep, rep); macro(m, stains, .14, 1);
}
/* cast barrier, 4 m of wall per tile: joint, form lines, tie holes, rain streaks, dirt from the road */
MAT.barrier = (() => {
  const W = 1024, H = 256, c = canvas(W, H), g = c.getContext('2d'), h = canvas(W, H), n = h.getContext('2d');
  const base = neutral(IMG.concrete.d, 512, 178, 1, 8, [1, .985, .95]); for (let x = 0; x < W; x += 256) g.drawImage(base, x, 0, 256, 256);
  n.fillStyle = 'rgb(150,150,150)'; n.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const r = rand(20, 90), x = Math.random() * W, y = Math.random() * H, a = rand(.05, .16); wrapped(g, W, H * 9, x, y, r, q => { const e = q.createRadialGradient(0, 0, 0, 0, 0, r); e.addColorStop(0, `rgba(${i % 3 ? '70,64,54' : '235,230,220'},${a})`); e.addColorStop(1, 'rgba(120,110,100,0)'); q.fillStyle = e; q.fillRect(-r, -r, 2 * r, 2 * r); }); }
  for (let i = 0; i < 46; i++) { // water runs down from the top edge
    const x = Math.random() * W, w = rand(2, 13), l = rand(40, 220), e = g.createLinearGradient(0, 0, 0, l); e.addColorStop(0, `rgba(48,44,38,${rand(.15, .42)})`); e.addColorStop(1, 'rgba(48,44,38,0)'); g.fillStyle = e; g.fillRect(x, 0, w, l);
  }
  const dirt = g.createLinearGradient(0, H * .68, 0, H); dirt.addColorStop(0, 'rgba(50,46,40,0)'); dirt.addColorStop(1, 'rgba(50,46,40,.5)'); g.fillStyle = dirt; g.fillRect(0, 0, W, H);
  for (const x of [0, W]) { g.fillStyle = 'rgba(28,26,24,.85)'; g.fillRect(x - 4, 0, 8, H); g.fillStyle = 'rgba(60,55,48,.25)'; g.fillRect(x - 16, 0, 32, H); n.fillStyle = 'rgb(20,20,20)'; n.fillRect(x - 5, 0, 10, H); }
  g.fillStyle = 'rgba(70,66,60,.35)'; g.fillRect(W / 2 - 1, 0, 2, H); n.fillStyle = 'rgb(110,110,110)'; n.fillRect(W / 2 - 2, 0, 4, H);
  for (const x of [170, 342, 682, 854]) for (const y of [70, 180]) { g.fillStyle = 'rgba(45,42,38,.8)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); n.fillStyle = 'rgb(30,30,30)'; n.beginPath(); n.arc(x, y, 6, 0, 7); n.fill(); }
  return new THREE.MeshStandardMaterial({ map: roadTexture(c, true), normalMap: roadTexture(normalFrom(h, 2)), roughness: .92, metalness: 0, vertexColors: true, envMap: ENV.day });
})();
/* one stretch of bridge barrier between cross-sections a and b: sloped foot, thick wall, flat top */
function barrier(P, a, b, side, s0, s1) {
  const k = bucket('barrier'), sg = Math.sign(side), u0 = s0 / 4, u1 = s1 / 4;
  const prof = [[0, -.9, 0], [0, 1, .95], [-.2, 1, 1], [-.26, .38, .38], [-.44, .1, .1], [-.44, 0, 0]]; // inward offset, height, v
  for (let i = 0; i + 1 < prof.length; i++) {
    const [o0, y0, v0] = prof[i], [o1, y1, v1] = prof[i + 1], p = P(a, side + sg * o0, y0), q = P(b, side + sg * o0, y0), r = P(b, side + sg * o1, y1), t = P(a, side + sg * o1, y1);
    const dx = o1 - o0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nrm = [a.nx * sg * dy / l, -dx / l, a.nz * sg * dy / l]; // outside, top, inside
    tri(k, p, q, r, [u0, v0], [u1, v0], [u1, v1], nrm); tri(k, p, r, t, [u0, v0], [u1, v1], [u0, v1], nrm);
  }
}

/* ---------- signs: painted sheet metal with a slight sheen ---------- */
MAT.sign = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .55, envMap: ENV.day, side: THREE.DoubleSide });
const SIGN_TYPES = new Set(['roundabout', 'streetpost']);
const plateGeo = new THREE.BoxGeometry(2.9, .54, .035), plateBack = new THREE.MeshStandardMaterial({ color: lin(0xa9adb1), roughness: .35, metalness: .8, envMap: ENV.day });
envMaterials.add(plateBack);
/* a street name plate, turned along its own street */
function streetPlate(s) {
  const c = canvas(512, 96), g = c.getContext('2d');
  g.fillStyle = '#e9ebec'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#17458f'; g.fillRect(5, 5, 502, 86);
  g.fillStyle = '#fff'; g.font = 'bold 50px Segoe UI, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(s.name, 256, 50, 470);
  const face = new THREE.MeshStandardMaterial({ map: roadTexture(c, true), roughness: .32, metalness: .35, envMap: activeEnv });
  envMaterials.add(face);
  let best = 60, a = 0;
  for (const r of roadGrid.get(key(s.x, s.z)) || []) if (r.name === s.name) { const d = Math.hypot((r.p[0] + r.q[0]) / 2 - s.x, (r.p[1] + r.q[1]) / 2 - s.z); if (d < best) { best = d; a = Math.atan2(-(r.q[1] - r.p[1]), r.q[0] - r.p[0]); } }
  const m = new THREE.Mesh(plateGeo, [plateBack, plateBack, plateBack, plateBack, face, face]);
  m.position.set(s.x, s.y, s.z); m.rotation.y = a; m.castShadow = true; m.userData.face = face; scene.add(m);
  return m;
}
function dropSign(o) { const mat = o.userData.face || o.material; scene.remove(o); envMaterials.delete(mat); mat.map.dispose(); mat.dispose(); }
