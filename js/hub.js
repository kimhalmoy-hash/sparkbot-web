import * as THREE from 'three';
import { grassTex, sandTex, rep, roundedBox, islandBody, rockTex, rng, spriteTex } from './tex.js';
import { makeBot } from './robot.js';

let crew = [], cheerT = 0; let scene, camera, hero, skyM, bots = [], ship, t = 0, mode = 'title', camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), smoke = [];
const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }, o));
const COLS = ['#ff7eb6', '#ffd23f', '#7ce36b', '#a18bff', '#3fd0ff', '#ff9a2e', '#ff5f7a', '#2ed3a0'];
export function initHub(renderer, h) {
  hero = h; scene = new THREE.Scene(); scene.fog = new THREE.Fog('#ffc0a0', 45, 150);
  skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color('#1f56ff') }, hor: { value: new THREE.Color('#ffa07a') }, bot: { value: new THREE.Color('#ffd0b0') } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; gl_Position.z = gl_Position.w*0.9999; }',
    fragmentShader: 'uniform vec3 top,hor,bot; varying vec3 vW; void main(){ vec3 d = normalize(vW - cameraPosition); float h=d.y; vec3 c = h>0.0? mix(hor, top, pow(clamp(h,0.0,1.0),0.5)) : mix(hor, bot, pow(clamp(-h,0.0,1.0),0.5)); vec3 sd = normalize(vec3(-0.6,0.25,-1.0)); float s = max(dot(d,sd),0.0); c += vec3(1.0,0.85,0.6)*(pow(s,300.0)*2.0+pow(s,10.0)*0.3); gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyM); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); scene.userData.sky = sky;
  const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyM)); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.02).texture; pm.dispose(); scene.environmentIntensity = 0.9;
  scene.add(new THREE.HemisphereLight('#cfdcff', '#f0a860', 1.5));
  const sun = new THREE.DirectionalLight('#fff0dc', 3.2); sun.position.set(-12, 22, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; scene.add(sun);
  // planet-øy
  const top = new THREE.Mesh(new THREE.CylinderGeometry(14, 13.8, 0.6, 72), [new THREE.MeshStandardMaterial({ color: '#36d02a', roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: rep(grassTex(), 5), roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: '#36d02a' })]); top.position.y = -0.3; top.receiveShadow = true; scene.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(13.98, 0.28, 12, 96), new THREE.MeshStandardMaterial({ color: '#36d02a', roughness: 0.85 })); rim.rotation.x = Math.PI / 2; rim.position.y = -0.12; scene.add(rim);
  const body = new THREE.Mesh(islandBody(14.2, 9, 4, '#ffc46a', '#b0552c'), new THREE.MeshStandardMaterial({ vertexColors: true, map: rockTex('#f2f2f2', '#c8c8c8'), roughness: 0.95 })); body.position.y = -0.55; scene.add(body);
  const path = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.2, 64), new THREE.MeshStandardMaterial({ map: rep(sandTex(), 2), roughness: 0.95 })); path.rotation.x = -Math.PI / 2; path.position.y = 0.02; path.receiveShadow = true; scene.add(path);
  // stjerneskip
  ship = new THREE.Group(); ship.position.set(0, 0, -3.5); ship.rotation.set(0, 0.5, 0); scene.add(ship);
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(1.7, 4.2, 12, 32), gloss('#f6f8fc')); hull.rotation.z = Math.PI / 2; hull.position.y = 2.1; ship.add(hull);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.74, 0.6, 40, 1, true), gloss('#1597c9')); stripe.rotation.z = Math.PI / 2; stripe.position.set(-0.6, 2.1, 0); ship.add(stripe);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 16), gloss('#ff5f7a')); nose.position.set(3.4, 2.1, 0); nose.scale.set(0.7, 0.9, 0.9); ship.add(nose);
  for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), new THREE.MeshBasicMaterial({ color: '#9ff6ff', toneMapped: false })); w.position.set(0.9 - i * 1.1, 2.55, 1.62); w.rotation.y = 0; ship.add(w); const fr = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 8, 24), gloss('#ffd23f', { metalness: 0.8 })); fr.position.copy(w.position); fr.position.z += 0.01; ship.add(fr); }
  for (const s of [-1, 1]) { const fin = new THREE.Mesh(roundedBox(1.6, 0.25, 1.6, 0.1, 2), gloss('#1597c9')); fin.position.set(-2.6, 1.2, s * 1.6); fin.rotation.set(s * 0.5, 0, -0.3); ship.add(fin); }
  const topFin = new THREE.Mesh(roundedBox(1.6, 1.4, 0.25, 0.1, 2), gloss('#1597c9')); topFin.position.set(-2.8, 3.8, 0); topFin.rotation.z = 0.4; ship.add(topFin);
  const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 0.8, 24), gloss('#3a4466', { metalness: 0.7 })); eng.rotation.z = Math.PI / 2; eng.position.set(-4.2, 2.1, 0); ship.add(eng);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: '#5fd8ff', toneMapped: false })); glow.position.set(-4.62, 2.1, 0); glow.rotation.y = -Math.PI / 2; ship.add(glow);
  for (const s of [-1, 1]) for (const xx of [-1.6, 1.8]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.2), gloss('#8892a8', { metalness: 0.9 })); leg.position.set(xx, 0.5, s * 1.1); leg.rotation.x = s * 0.35; ship.add(leg); const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.12, 16), gloss('#3a4466')); foot.position.set(xx, 0.06, s * 1.35); ship.add(foot); }
  const ramp = new THREE.Mesh(roundedBox(1.4, 0.12, 2.6, 0.05, 1), gloss('#d8dde8', { metalness: 0.6 })); ramp.position.set(0.4, 0.55, 2.3); ramp.rotation.x = 0.45; ship.add(ramp);
  ship.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // pynt: palmer, blomster, lanterner
  const r = rng(12);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.4, d = 10 + r() * 2.5; palm(Math.cos(a) * d, Math.sin(a) * d, 0.9 + r() * 0.4); }
  const fg = new THREE.SphereGeometry(0.12, 8, 6), fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: 0.6 }), 160); const c = new THREE.Color(), d = new THREE.Object3D();
  for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, rr = 5 + r() * 8; d.position.set(Math.cos(a) * rr, 0.2, Math.sin(a) * rr); d.scale.set(1.2, 0.7, 1.2); d.updateMatrix(); fm.setMatrixAt(i, d.matrix); fm.setColorAt(i, c.set(COLS[i % COLS.length])); } scene.add(fm);
  for (let i = 0; i < 6; i++) { const a = Math.PI + 0.5 + i / 6 * Math.PI * 1.2; const g = new THREE.Group(); g.position.set(Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5 - 1); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.4, 8), gloss('#2c3550')); p.position.y = 0.7; g.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshBasicMaterial({ color: COLS[i], toneMapped: false })); b.position.y = 1.5; g.add(b); const h2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color: COLS[i], blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 })); h2.scale.setScalar(1.2); h2.position.y = 1.5; g.add(h2); scene.add(g); }
  // flytende småøyer i bakgrunnen
  for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.5; const isl = new THREE.Group(); const tp = new THREE.Mesh(new THREE.CylinderGeometry(3, 2.9, 0.5, 32), [new THREE.MeshStandardMaterial({ color: '#36d02a' }), new THREE.MeshStandardMaterial({ map: grassTex() }), new THREE.MeshStandardMaterial({ color: '#36d02a' })]); isl.add(tp); const bd = new THREE.Mesh(islandBody(3, 3.5, i + 2), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); bd.position.y = -0.25; isl.add(bd); isl.position.set(Math.sin(a) * 40, 4 + i * 2, -Math.cos(a) * 40); scene.add(isl); isl.userData.base = isl.position.y; smoke.push(isl); }
  camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 600);
  return scene;
}
function palm(x, z, s) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  for (let i = 0; i < 7; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.2 - i * 0.012, 0.24 - i * 0.012, 0.62, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? '#c4783a' : '#8a5a32' })); seg.position.set(Math.sin(i * 0.22) * 0.09 * i, 0.31 + i * 0.58, 0); seg.castShadow = true; g.add(seg); }
  const crown = new THREE.Group(); crown.position.set(0.5, 4.06, 0); g.add(crown);
  for (let i = 0; i < 7; i++) { const shp = new THREE.Shape(); shp.moveTo(0, 0); shp.quadraticCurveTo(0.5, 0.35, 2.1, 0); shp.quadraticCurveTo(0.5, -0.35, 0, 0); const geo = new THREE.ShapeGeometry(shp, 8); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const lx = p.getX(k); p.setZ(k, -lx * lx * 0.16); } geo.computeVertexNormals(); const leaf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: i % 2 ? '#14c43a' : '#66f03a', side: THREE.DoubleSide })); leaf.rotation.order = 'YXZ'; leaf.rotation.y = i / 7 * Math.PI * 2; leaf.rotation.x = Math.PI / 2 + 0.15; leaf.castShadow = true; crown.add(leaf); }
}
export function hubInfo() { return { crew: crew.length, bots: bots.length, cheer: cheerT > 0 }; }
export function setHubBots(list) {
  for (const b of bots) scene.remove(b.bot.root); bots = [];
  if (!crew.length) [['#ff9a2e', 2.9, -0.4, '#ffe36b'], ['#2ed3a0', 0.9, 0.3, '#5ff4ff']].forEach(([acc, x, z, eye], i) => { const b = makeBot({ accent: acc, eye, scale: 0.62, jet: false }); b.root.position.set(x, 0, z); b.root.rotation.y = 0.35; b.setEye('happy'); if (i === 0) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.16, 24), gloss('#1d2f63')); cap.position.y = 0.06; b.hatSlot.add(cap); } scene.add(b.root); crew.push({ bot: b, ph: i * 1.7 }); });
  list.forEach((kind, i) => {
    const golden = kind === 'golden', cap = kind === 'captain';
    const b = makeBot({ accent: golden ? '#ffb800' : COLS[i % COLS.length], shell: golden ? '#ffd84a' : '#f6f8fc', eye: golden ? '#fff27a' : '#5ff4ff', scale: cap ? 0.8 : 0.6, jet: false });
    const a = i * 2.399 + 0.6, d = 2.4 + (i % 5) * 1.6; b.root.position.set(Math.cos(a) * d + 1, 0, Math.sin(a) * d + 1.5); b.setEye('happy'); scene.add(b.root);
    bots.push({ bot: b, ph: Math.random() * 6, a, d, sp: 0.15 + Math.random() * 0.2, cx: 1, cz: 1.5 });
  });
}
export function enterHub(m) {
  cheerT = 2.5;
  mode = m; scene.add(hero.root); hero.root.position.set(0, 0, 3.6); hero.root.rotation.set(0, 0.25, 0); hero.root.visible = true; hero.root.scale.setScalar(1); hero.body.rotation.set(0, 0, 0); hero.body.scale.setScalar(1); hero.body.position.y = 0;
  hero.jetBeams.forEach(g => g.visible = false); if (hero.fx) [...hero.fx.tap, ...hero.fx.big, hero.fx.disc].forEach(m => m.visible = false); hero.fists.forEach(f => f.visible = false); hero.flaps.forEach(f => f.rotation.z = 0); hero.look(0, 0, 1); hero.legs.forEach(l => l.rotation.set(0, 0, 0));
}
export function setHubMode(m) { mode = m; }
export function updateHub(dt) {
  t += dt; const h = hero;
  const portrait = innerHeight > innerWidth;
  let cp, cl;
  if (mode === 'title') { cp = portrait ? new THREE.Vector3(0.9 + Math.sin(t * 0.3) * 0.3, 2.3, 9.4) : new THREE.Vector3(1.4 + Math.sin(t * 0.3) * 0.4, 1.7, 7.0); cl = portrait ? new THREE.Vector3(0.1, 1.6, 3.6) : new THREE.Vector3(-1.0, 1.2, 3.6); }
  else if (mode === 'wardrobe') { cp = portrait ? new THREE.Vector3(0.4, 2.0, 7.6) : new THREE.Vector3(0.6, 1.5, 6.4); cl = portrait ? new THREE.Vector3(0, 1.75, 3.6) : new THREE.Vector3(-0.7, 1.0, 3.6); }
  else { const a = t * 0.05; const R = portrait ? 21 : 17; cp = new THREE.Vector3(Math.sin(a) * R, portrait ? 10 : 7.5, Math.cos(a) * R); cl = new THREE.Vector3(0, portrait ? 3.6 : 1.2, 0); }
  if (camPos.lengthSq() === 0) { camPos.copy(cp); camLook.copy(cl); }
  camPos.lerp(cp, Math.min(1, dt * 3)); camLook.lerp(cl, Math.min(1, dt * 3));
  camera.position.copy(camPos); camera.lookAt(camLook); camera.aspect = innerWidth / innerHeight; camera.fov = portrait ? 58 : 48; camera.updateProjectionMatrix();
  scene.userData.sky.position.copy(camera.position);
  // helt: vinker og puster
  h.body.position.y = Math.sin(t * 2.2) * 0.03; h.arms[1].rotation.set(0, 0, 2.5 + Math.sin(t * 7) * 0.35); h.arms[0].rotation.set(0, 0, -0.35);
  h.headG.rotation.y = Math.sin(t * 0.8) * 0.15; h.antenna.rotation.x = Math.sin(t * 3) * 0.1; h.bulb.scale.setScalar(1 + Math.sin(t * 4) * 0.1);
  h.blinkT -= dt; h.setEye(h.blinkT < 0.12 ? 'blink' : (Math.sin(t * 0.7) > 0.6 ? 'happy' : 'normal')); if (h.blinkT < 0) h.blinkT = 2 + Math.random() * 2;
  if (h.hatSlot.children[0] && h.hatSlot.children[0].userData.spin) h.hatSlot.children[0].userData.spin.rotation.y += dt * 18;
  // reddede boter hopper og jubler
  for (const b of bots) { b.a += dt * b.sp; const x = b.cx + Math.cos(b.a) * b.d, z = b.cz + Math.sin(b.a) * b.d; const r = b.bot.root; r.position.set(x, Math.abs(Math.sin(t * 5 + b.ph)) * 0.45, z); r.rotation.y = -b.a; b.bot.arms[0].rotation.z = -2.4 + Math.sin(t * 10 + b.ph) * 0.4; b.bot.arms[1].rotation.z = 2.4 - Math.sin(t * 10 + b.ph) * 0.4; b.bot.legs[0].rotation.x = Math.sin(t * 10 + b.ph) * 0.5; b.bot.legs[1].rotation.x = -Math.sin(t * 10 + b.ph) * 0.5; }
  cheerT -= dt; const ch = cheerT > 0 ? 1 : 0;
  for (const c of crew) { const b = c.bot; const w = Math.sin(t * 8 + c.ph); b.arms[1].rotation.z = 2.4 + w * 0.5; b.arms[0].rotation.z = ch ? -2.4 - w * 0.5 : -0.35; b.root.position.y = Math.abs(Math.sin(t * (ch ? 7 : 2.2) + c.ph)) * (ch ? 0.35 : 0.05); b.blinkT -= dt; b.setEye(b.blinkT < 0.12 ? 'blink' : 'happy'); if (b.blinkT < 0) b.blinkT = 2 + Math.random() * 2; b.antenna.rotation.z = Math.sin(t * 3 + c.ph) * 0.15; }
  for (const b of bots) { if (ch) b.bot.root.position.y += Math.abs(Math.sin(t * 9 + b.ph)) * 0.35; b.bot.body.rotation.z = Math.sin(t * 6 + b.ph) * 0.12; b.bot.blinkT -= dt; b.bot.setEye(b.bot.blinkT < 0.12 ? 'blink' : 'happy'); if (b.bot.blinkT < 0) b.bot.blinkT = 2 + Math.random() * 3; }
  for (const s of smoke) s.position.y = s.userData.base + Math.sin(t * 0.6 + s.position.x) * 0.5;
  ship.position.y = Math.sin(t * 1.1) * 0.05;
}
export function renderHub(renderer) { renderer.render(scene, camera); }
