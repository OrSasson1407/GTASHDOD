'use strict';
/* Stage 3: time of day, sky, street lighting, lit windows and vehicle lights. */

/* ---------- clock and the real sun over Ashdod ---------- */
const LAT = M.origin[0] * Math.PI / 180, LON = M.origin[1];
const today = new Date();
const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 864e5);
const DECL = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI * (dayOfYear + 10) / 365);
const UTC_OFFSET = today.getMonth() >= 3 && today.getMonth() <= 9 ? 3 : 2; // Israel summer / winter time
const SPEEDS = [{ name: 'רגיל', perSecond: 1 / 60 }, { name: 'מהיר', perSecond: 1 / 4 }, { name: 'עצור', perSecond: 0 }];
let clock = 9.2, // a low morning sun
   speed = 0, isNight = false;

function sunDirection(hours, out) {
  const H = (hours - UTC_OFFSET + LON / 15 - 12) * Math.PI / 12;
  const east = -Math.cos(DECL) * Math.sin(H);
  const north = Math.cos(LAT) * Math.sin(DECL) - Math.sin(LAT) * Math.cos(DECL) * Math.cos(H);
  const up = Math.sin(LAT) * Math.sin(DECL) + Math.cos(LAT) * Math.cos(DECL) * Math.cos(H);
  return out.set(east, up, -north);
}

/* sky colours by the height of the sun in degrees */
const SKY = [
  { alt: -12, top: 0x0b1433, horizon: 0x243457 },
  { alt: -5, top: 0x1c2f66, horizon: 0x6b527c },
  { alt: 0, top: 0x3d5c99, horizon: 0xee9457 },
  { alt: 7, top: 0x5289cc, horizon: 0xefcfa6 },
  { alt: 22, top: 0x3f7fd0, horizon: 0xcfe3f5 }
];
const skyUniforms = {
  top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() },
  sunColor: { value: new THREE.Color() }, stars: { value: 0 }
};
/* colours here are written straight to the screen, so they stay in sRGB */
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 dir; void main(){ dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 top, horizon, sunDir, sunColor; uniform float stars; varying vec3 dir;
    float hash(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
    void main(){
      vec3 d = normalize(dir);
      vec3 c = mix(horizon, top, pow(clamp(d.y, 0.0, 1.0), 0.55));
      float s = max(dot(d, sunDir), 0.0);
      c += sunColor * (smoothstep(0.9993, 0.9997, s) + pow(s, 60.0) * 0.28 + pow(s, 6.0) * 0.10) * step(-0.02, d.y);
      vec3 cell = floor(d * 240.0);
      c += vec3(step(0.9982, hash(cell))) * stars * smoothstep(0.08, 0.35, d.y) * hash(cell + 7.0);
      gl_FragColor = vec4(c, 1.0);
    }`
}));
skyDome.renderOrder = -1; skyDome.frustumCulled = false;
scene.add(skyDome);
scene.background = null;

ENV.dusk = makeEnv(0x3d5c99, 0xee9457, 0x4a3a30);
ENV.day = ENV.day || makeEnv(0x3f7fd0, 0xcfe3f5, 0x8d7f66);
const envMaterials = new Set(); // materials outside MAT that need the reflections too
let activeEnv = ENV.day;
function setEnvironment(env) {
  if (env === activeEnv) return;
  activeEnv = env;
  for (const m of Object.values(MAT)) m.envMap = env;
  for (const m of envMaterials) m.envMap = env;
}

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sunVec = new THREE.Vector3(), moonVec = new THREE.Vector3(.35, .8, .45).normalize(), tmp = new THREE.Color();
const warm = new THREE.Color(0xff9a4a), white = new THREE.Color(0xffe0b4), moon = new THREE.Color(0x9fb6ff);
let darkness = 0; // 0 in daylight, 1 when the lamps are fully on

function applySky() {
  sunDirection(clock, sunVec);
  const alt = Math.asin(sunVec.y) * 180 / Math.PI;
  let i = 0;
  while (i < SKY.length - 2 && alt > SKY[i + 1].alt) i++;
  const a = SKY[i], b = SKY[i + 1], t = Math.max(0, Math.min(1, (alt - a.alt) / (b.alt - a.alt)));
  skyUniforms.top.value.setHex(a.top).lerp(tmp.setHex(b.top), t);
  skyUniforms.horizon.value.setHex(a.horizon).lerp(tmp.setHex(b.horizon), t);
  scene.fog.color.copy(skyUniforms.horizon.value);
  skyUniforms.sunDir.value.copy(sunVec);
  skyUniforms.sunColor.value.copy(warm).lerp(white, smooth(0, 18, alt)).multiplyScalar(smooth(-3, 1, alt));
  skyUniforms.stars.value = smooth(-4, -12, alt);

  const day = smooth(-2, 18, alt);
  darkness = 1 - smooth(-7, 5, alt);
  isNight = alt < -2;
  // one directional light: the sun by day, soft moonlight by night (swapped while both are very dim)
  if (alt > -3) {
    SUN_DIR.copy(sunVec); SUN_DIR.y = Math.max(SUN_DIR.y, .12); SUN_DIR.normalize();
    sun.color.copy(warm).lerp(white, smooth(2, 25, alt));
    sun.intensity = 2.2 * day + .25 * smooth(-3, 2, alt);
  } else {
    SUN_DIR.copy(moonVec);
    sun.color.copy(moon);
    sun.intensity = .5 * smooth(-3, -9, alt);
  }
  // night keeps a blue fill light, so streets never go black
  hemi.color.setHex(0x8fa6e0).lerp(tmp.setHex(0xe2e8ee), day);
  hemi.groundColor.setHex(0x55506a).lerp(tmp.setHex(0x8a7a60), day);
  hemi.intensity = .48 - .13 * day;
  renderer.toneMappingExposure = .95 - .13 * day;
  setEnvironment(alt > 8 ? ENV.day : alt > -4 ? ENV.dusk : ENV.night);
  applyArtificial();
}

/* ---------- windows, shop fronts, signs ---------- */
MAT.front.emissiveMap = MAT.front.map; MAT.front.emissive = new THREE.Color(0xffe2b0); MAT.front.emissiveIntensity = 0; MAT.front.needsUpdate = true;
MAT.door.emissiveMap = MAT.door.map; MAT.door.emissive = new THREE.Color(0xffd9a0); MAT.door.emissiveIntensity = 0; MAT.door.needsUpdate = true;
function applyArtificial() {
  // fewer lights late at night
  const late = clock < 5 ? .65 : clock > 23 ? .75 : 1;
  for (const m of windowMats) m.emissiveIntensity = darkness * late * (m === MAT.glass || m === MAT.shop ? 1.15 : .85);
  MAT.front.emissiveIntensity = darkness * .9;
  MAT.door.emissiveIntensity = darkness * .5;
  poolMat.opacity = darkness * .55; haloMat.opacity = darkness * .9; beamMat.opacity = darkness * .4;
  poolMat.visible = haloMat.visible = beamMat.visible = darkness > .02;
}

/* ---------- street lamps: painted light pools and halos, a few real lights nearby ---------- */
function glowTexture(inner) {
  const c = canvas(128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(inner, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return texture(c, true);
}
const glowSoft = glowTexture(.45), glowSharp = glowTexture(.18);
const additive = o => Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }, o);
const poolMat = new THREE.MeshBasicMaterial(additive({ map: glowSoft, color: 0xffb35c, polygonOffset: true, polygonOffsetFactor: -4 }));
const haloMat = new THREE.PointsMaterial(additive({ map: glowSharp, color: 0xffd08a, size: 4.5 }));
const beamMat = new THREE.MeshBasicMaterial(additive({ map: glowSoft, color: 0xfff0c8, polygonOffset: true, polygonOffsetFactor: -4 }));
const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const head = new THREE.Vector3(), lampScale = new THREE.Vector3(), lampQuat = new THREE.Quaternion(), lampPos = new THREE.Vector3();
/* called for every built tile with the matrices of its lamp posts */
function lampLights(group, matrices, lod) {
  const heads = [], pts = [];
  const pools = new THREE.InstancedMesh(poolGeo, poolMat, matrices.length);
  matrices.forEach((mx, i) => {
    head.set(1.45, 6.9, 0).applyMatrix4(mx);
    mx.decompose(lampPos, lampQuat, lampScale);
    heads.push({ x: head.x, y: head.y, z: head.z, s: lampScale.x });
    pts.push(head.x, head.y, head.z);
    dummy.position.set(head.x, surfaceY(head.x, head.z) + .55, head.z);
    dummy.rotation.set(0, 0, 0); dummy.scale.set(19 * lampScale.x, 1, 19 * lampScale.x); dummy.updateMatrix();
    pools.setMatrixAt(i, dummy.matrix);
  });
  pools.frustumCulled = false; pools.userData.light = true;
  if (!lod) group.add(pools);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  group.add(new THREE.Points(g, haloMat));
  group.userData.lamps = lod ? [] : heads;
}
const lampPool = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffb76b, 0, 26, 1.6); l.visible = false; scene.add(l); return l; });
let lampTimer = 0;
function placeRealLamps(dt, p) {
  const on = darkness > .02 && quality > 0;
  for (const l of lampPool) { l.visible = on; l.intensity = darkness * 1.5; }
  if (!on || (lampTimer -= dt) > 0) return;
  lampTimer = .3;
  const near = [];
  for (const t of loaded.values()) for (const h of t.group.userData.lamps || []) {
    const d = (h.x - p.x) ** 2 + (h.z - p.z) ** 2;
    if (d < 70 * 70) near.push([d, h]);
  }
  near.sort((a, b) => a[0] - b[0]);
  lampPool.forEach((l, i) => near[i] ? l.position.set(near[i][1].x, near[i][1].y - .4, near[i][1].z) : l.position.set(0, -500, 0));
}

/* ---------- vehicles ---------- */
const headlight = new THREE.SpotLight(0xfff2d0, 0, 60, .55, .6, 1.2);
headlight.visible = false;
scene.add(headlight, headlight.target);
const beamGeo = new THREE.PlaneGeometry(6, 13).rotateX(-Math.PI / 2).translate(0, .35, 8.6);
function vehicleLights(group) { // group.userData holds the lamp materials made by makeCar
  const beam = new THREE.Mesh(beamGeo, beamMat);
  group.add(beam);
}
function updateVehicleLights(vehicles, player, braking) {
  for (const v of vehicles) {
    const u = v.mesh.userData;
    for (const m of u.head) m.emissiveIntensity = .5 + darkness * 1.6;
    for (const m of u.tail) m.emissiveIntensity = v === player && braking ? 2.6 : .8 + darkness * .5;
  }
  headlight.visible = darkness > .02 && quality > 0;
  headlight.intensity = darkness * 2.4;
  headlight.position.set(player.x + Math.sin(player.a) * 2.3, (player.y || 0) + 1.1, player.z + Math.cos(player.a) * 2.3);
  headlight.target.position.set(player.x + Math.sin(player.a) * 20, (player.y || 0), player.z + Math.cos(player.a) * 20);
}

/* ---------- controls and per-frame update ---------- */
function setTime(hours) { clock = (hours + 24) % 24; applySky(); }
const setNight = night => setTime(night ? 23 : 12);
function nextSpeed() { speed = (speed + 1) % SPEEDS.length; return SPEEDS[speed].name; }
const clockText = () => String(clock | 0).padStart(2, '0') + ':' + String((clock % 1) * 60 | 0).padStart(2, '0');
let skyTimer = 0;
const snapM = new THREE.Matrix4(), snapQ = new THREE.Quaternion(), snapI = new THREE.Quaternion(), snapV = new THREE.Vector3(), ORIGIN = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function updateLighting(dt, p) {
  clock = (clock + dt * SPEEDS[speed].perSecond) % 24;
  if ((skyTimer -= dt) <= 0) { skyTimer = .1; applySky(); }
  const y = p.y || 0;
  // move the shadow area in whole shadow-map pixels, so edges do not crawl while driving
  const texel = 180 / sun.shadow.mapSize.x;
  snapQ.setFromRotationMatrix(snapM.lookAt(SUN_DIR, ORIGIN, UP)); snapV.set(p.x, y, p.z).applyQuaternion(snapI.copy(snapQ).conjugate());
  snapV.x = Math.round(snapV.x / texel) * texel; snapV.y = Math.round(snapV.y / texel) * texel; snapV.applyQuaternion(snapQ);
  sun.position.copy(snapV).addScaledVector(SUN_DIR, 400);
  sun.target.position.copy(snapV);
  skyDome.position.copy(camera.position);
  skyDome.scale.setScalar(camera.far * .9);
  placeRealLamps(dt, p);
}
applySky();
