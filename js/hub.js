import * as THREE from 'three';
import { grassTex, sandTex, rep, roundedBox, islandBody, rockTex, rng, spriteTex } from './tex.js';
import { makeBot, coinGeo, coinMat } from './robot.js';
import { buildPalm, buildLush } from './trees.js';
import { decorate } from './detail.js';
import { throwMesh } from './game.js';
import { createFX } from './skins.js';

let crew = [], cheerT = 0; let scene, camera, hero, skyM, bots = [], ship, t = 0, mode = 'title', camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), smoke = [];
const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }, o));
const COLS = ['#ff7eb6', '#ffd23f', '#7ce36b', '#a18bff', '#3fd0ff', '#ff9a2e', '#ff5f7a', '#2ed3a0'];
export function initHub(renderer, h) {
  hero = h; scene = new THREE.Scene(); scene.fog = new THREE.Fog('#ffc0a0', 45, 150); skFx = createFX(scene);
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
  hubExtras();
  return scene;
}
const palmsHub = [];
// hold trærne unna kamerakilen foran helten (kameraet svaier ±0,45 rad rundt +z)
function frontSafe(x, z) { const a = Math.atan2(x, z), d = Math.hypot(x, z); if (Math.abs(a) < 0.95 && d > 2) { const na = a >= 0 ? 1.0 : -1.0; return [Math.sin(na) * d, Math.cos(na) * d]; } return [x, z]; }
function palm(x, z, s) {
  [x, z] = frontSafe(x, z);
  const g = buildPalm(s, Math.abs(Math.round(x * 5 + z * 3)) % 10); g.position.set(x, 0, z); g.rotation.y = (x * 3 + z) % 6; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(g); g.userData.crown.userData.ph = x + z; palmsHub.push(g.userData.crown);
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
export function renderHub(renderer) { renderer.render(scene, camera); }

// ---------- Stjernebase: pynt, kastbare leker, garderobe-kamera ----------
let wdYaw = 0, wdVel = 0, wdReactT = 0, wdLight = null, viewOff = { x: 0, y: 0 }, hubObjs = [], hubHeld = null, hubTarget = null, hubStack = null, hubEvt = null, heroFaceT = 0, heroFace = 0.25, hubFx = null, hubThrowT = 0;
const ray = new THREE.Raycaster(), v3a = new THREE.Vector3(), v3b = new THREE.Vector3();
export function setHubEvents(f) { hubEvt = f; }
function hubExtras() {
  // frodige trær mellom palmene
  [[0.85, 9.2, true], [2.64, 9.0, false], [3.54, 9.3, true], [5.34, 9.0, false], [4.44, 10.5, false]].forEach(([a, d, bl], i) => { const t = buildLush(1.05 + (i % 2) * 0.15, i + 3, bl); const [fx, fz] = frontSafe(Math.cos(a) * d, Math.sin(a) * d); t.position.set(fx, 0, fz); t.rotation.y = i * 1.3; t.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(t); });
  // trappestein-sti fra skipet ut mot kanten
  const stoneM = new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.9 }); for (let i = 0; i < 9; i++) { const a = -0.25 + i * 0.03, d = 5.0 + i * 0.95; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 10), stoneM); st.position.set(Math.cos(a) * d, 0.03, Math.sin(a) * d); st.receiveShadow = true; scene.add(st); }
  // stikantstein langs sandringen
  const bm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, flatShading: true }), 96); const d = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 96; i++) { const a = i / 48 * Math.PI * 2, rr = i < 48 ? 3.12 : 4.3; d.position.set(Math.cos(a) * rr, 0.05, Math.sin(a) * rr); d.rotation.set(i, i * 2, 0); d.scale.set(1, 0.6, 1); d.updateMatrix(); bm.setMatrixAt(i, d.matrix); bm.setColorAt(i, c.set(['#f2e2c8', '#d8c8b0', '#ffd9b0'][i % 3])); } bm.receiveShadow = true; scene.add(bm);
  // skilt-stolpe
  const sp = new THREE.Group(); sp.position.set(-2.4, 0, 2.2); scene.add(sp); const wood = new THREE.MeshStandardMaterial({ color: '#a0703c', roughness: 0.8 }); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 8), wood); pole.position.y = 0.85; sp.add(pole);
  [['#ff5f7a', 0.3, 1.45], ['#3fd0ff', -0.4, 1.15], ['#ffd23f', 0.9, 0.85]].forEach(([col, ry, y]) => { const b = new THREE.Mesh(roundedBox(0.9, 0.22, 0.06, 0.03, 1), gloss(col)); b.position.set(0.35 * Math.cos(ry), y, -0.35 * Math.sin(ry)); b.rotation.y = ry; sp.add(b); }); sp.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // kastbare leker
  [['coconut', -2.7, 5.6], ['beach', 2.8, 6.0], ['crate', -4.9, 2.6], ['block', 4.7, 3.2], ['boulder', -3.6, 7.4], ['coconut', 3.6, 8.0]].forEach(([k, x, z]) => { const g = throwMesh(k); const r = 0.33; g.position.set(x, r, z); scene.add(g); hubObjs.push({ k, g, r, x, y: r, z, home: [x, r, z], vx: 0, vy: 0, vz: 0, st: 'idle', t: 0, ph: Math.random() * 6 }); });
  // blink-skive
  { const g = new THREE.Group(); g.position.set(7.2, 0, 1.2); g.rotation.y = Math.atan2(0 - 7.2, 3.6 - 1.2); scene.add(g); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.3, 8), gloss('#8a5a32')); post.position.y = 0.65; g.add(post); const board = new THREE.Group(); board.position.y = 1.7; g.add(board);
    ['#ffffff', '#ff3b5c', '#ffffff', '#ff3b5c', '#ffd23f'].forEach((col, i) => { const rr = 0.85 - i * 0.18; const m = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.08 + i * 0.012, 32), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })); m.rotation.x = Math.PI / 2; board.add(m); });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.06, 8, 40), gloss('#3fd0ff', { metalness: 0.6 })); board.add(rim); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); hubTarget = { g, board, spin: 0, x: 7.2, y: 1.7, z: 1.2 }; }
  // klosse-tårn
  { const g = new THREE.Group(); g.position.set(-7.0, 0, 1.6); scene.add(g); const cols = ['#ff4f6a', '#3fd0ff', '#ffd23f', '#7ce36b', '#a18bff', '#ff9a2e']; const pcs = []; let i = 0; for (let row = 0; row < 3; row++) for (let k = 0; k < 3 - row; k++) { const m = new THREE.Mesh(roundedBox(0.5, 0.5, 0.5, 0.06, 2), gloss(cols[i++ % 6])); m.position.set((k - (2 - row) / 2) * 0.54, 0.25 + row * 0.51, 0); m.castShadow = true; g.add(m); pcs.push({ m, home: m.position.clone(), v: new THREE.Vector3(), rv: new THREE.Vector3() }); } hubStack = { g, pcs, down: 0, x: -7.0, z: 1.6 }; }
  // mynt- og konfetti-fontene
  const N = 40; const cm = new THREE.InstancedMesh(coinGeo, coinMat, N); cm.frustumCulled = false; const cf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), 80); cf.frustumCulled = false; const cc = new THREE.Color();
  for (let k = 0; k < 80; k++) cf.setColorAt(k, cc.set(['#ff4f8a', '#ffd23f', '#3fd0ff', '#7ce36b', '#a18bff', '#ffffff'][k % 6]));
  scene.add(cm); scene.add(cf); hubFx = { cm, cf, coins: Array.from({ length: N }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })), conf: Array.from({ length: 80 }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3() })), ci: 0, fi: 0 };
  // rik pynt på planet-øya (instansiert)
  const occ = hubObjs.map(o => [o.x, 0, o.z, 0.7]).concat([[7.2, 0, 1.2, 1], [-7.0, 0, 1.6, 1.2], [-2.4, 0, 2.2, 0.6], [2.9, 0, -0.4, 0.8], [0.9, 0, 0.3, 0.8]]);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.4; occ.push([Math.cos(a) * 11, 0, Math.sin(a) * 11, 2.2]); }
  for (let i = 0; i < 6; i++) { const a = Math.PI + 0.5 + i / 6 * Math.PI * 1.2; occ.push([Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5 - 1, 0.5]); }
  [[0.85, 9.2], [2.64, 9.0], [3.54, 9.3], [5.34, 9.0], [4.44, 10.5]].forEach(([a, d]) => occ.push([Math.cos(a) * d, 0, Math.sin(a) * d, 1.4]));
  const res = decorate({ parent: scene, islands: [{ x: 0, y: 0, z: 0, r: 13.4, style: 'grass' }], gal: 0, seed: 42, occ, trees: false,
    avoid: (x, y, z, need) => { const d = Math.hypot(x, z); if (d > 2.9 && d < 4.5) return true; if (Math.hypot(x, z + 3.5) < 5.2) return true; if (Math.abs(x) < 1.7 && z > 2.3 && z < 12) return true; return false; } });
  hubAnims = res.anims; hubDetail = res;
}
let hubAnims = [], hubDetail = null, burstDone = false;
function burst(x, y, z, coins = 14, conf = 40) { if (!hubFx) return; for (let k = 0; k < coins; k++) { const c = hubFx.coins[hubFx.ci = (hubFx.ci + 1) % hubFx.coins.length]; const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2.5; c.l = 1.6; c.p.set(x, y, z); c.v.set(Math.cos(a) * s, 6 + Math.random() * 4, Math.sin(a) * s); } for (let k = 0; k < conf; k++) { const c = hubFx.conf[hubFx.fi = (hubFx.fi + 1) % hubFx.conf.length]; const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 4; c.l = 2; c.p.set(x, y, z); c.v.set(Math.cos(a) * s, 5 + Math.random() * 5, Math.sin(a) * s); c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); } }
function updateFx(dt) { if (!hubFx) return; const d = new THREE.Object3D(); let i = 0; for (const c of hubFx.coins) { if (c.l > 0) { c.l -= dt; c.v.y -= 16 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < 0.2) { c.p.y = 0.2; c.v.y = Math.abs(c.v.y) * 0.4; c.v.x *= 0.7; c.v.z *= 0.7; } } d.position.copy(c.p); d.rotation.set(0, t * 6 + i, 0); d.scale.setScalar(c.l > 0 ? Math.min(1, c.l * 2) * 0.8 : 0); d.updateMatrix(); hubFx.cm.setMatrixAt(i++, d.matrix); } hubFx.cm.instanceMatrix.needsUpdate = true;
  i = 0; for (const c of hubFx.conf) { if (c.l > 0) { c.l -= dt; c.v.y -= 7 * dt; c.v.multiplyScalar(Math.exp(-dt * 1.8)); if (c.v.y < -2) c.v.y = -2; c.p.addScaledVector(c.v, dt); c.r.x += dt * 5; c.r.y += dt * 4; } d.position.copy(c.p); d.rotation.set(c.r.x, c.r.y, c.r.z); d.scale.setScalar(c.l > 0 ? Math.min(1, c.l) : 0); d.updateMatrix(); hubFx.cf.setMatrixAt(i++, d.matrix); } hubFx.cf.instanceMatrix.needsUpdate = true; }
function toScreen(x, y, z) { v3a.set(x, y, z).project(camera); return { x: (v3a.x + 1) / 2 * innerWidth, y: (1 - v3a.y) / 2 * innerHeight, z: v3a.z }; }
export function hubTap(cx, cy) {
  if (mode !== 'hub' || !camera) return null;
  if (!hubHeld) { let best = null, bd = 70; for (const o of hubObjs) { if (o.st !== 'idle') continue; const s = toScreen(o.x, o.y, o.z); const d = Math.hypot(s.x - cx, s.y - cy); if (d < bd) { bd = d; best = o; } }
    if (!best) return null; best.st = 'toHero'; best.t = 0; best.from = [best.x, best.y, best.z]; hubHeld = best; heroFace = Math.atan2(best.x - hero.root.position.x, best.z - hero.root.position.z); heroFaceT = 3; cheerT = Math.max(cheerT, 0.6); return 'pick'; }
  // kast: mot skiva/tårnet hvis du trykker nær dem, ellers mot bakkepunktet
  const o = hubHeld; let tx, ty, tz; const sT = toScreen(hubTarget.x, hubTarget.y, hubTarget.z), sS = toScreen(hubStack.x, 0.8, hubStack.z);
  if (Math.hypot(sT.x - cx, sT.y - cy) < 90) { tx = hubTarget.x; ty = hubTarget.y; tz = hubTarget.z; }
  else if (Math.hypot(sS.x - cx, sS.y - cy) < 90) { tx = hubStack.x; ty = 0.7; tz = hubStack.z; }
  else { ray.setFromCamera({ x: cx / innerWidth * 2 - 1, y: -(cy / innerHeight * 2 - 1) }, camera); const dir = ray.ray.direction, org = ray.ray.origin; if (dir.y > -0.01) return null; const k = -org.y / dir.y; tx = org.x + dir.x * k; tz = org.z + dir.z * k; ty = o.r; const hp = hero.root.position; const dd = Math.hypot(tx - hp.x, tz - hp.z); if (dd > 12) { tx = hp.x + (tx - hp.x) / dd * 12; tz = hp.z + (tz - hp.z) / dd * 12; } }
  const hp = hero.root.position; const sx = hp.x, sy = 2.1 + o.r, sz = hp.z; const d = Math.hypot(tx - sx, tz - sz); const T = Math.max(0.45, Math.min(1.0, d / 11));
  o.x = sx; o.y = sy; o.z = sz; o.vx = (tx - sx) / T; o.vz = (tz - sz) / T; o.vy = (ty - sy + 0.5 * 22 * T * T) / T; o.st = 'fly'; o.t = 0; hubHeld = null; heroFace = Math.atan2(tx - sx, tz - sz); heroFaceT = 2.2; hubThrowT = 0.32; return 'throw';
}
export function wardrobeDrag(dx) { wdVel = dx * 0.012 / Math.max(0.016, 1 / 60); wdYaw += dx * 0.012; }
export function wardrobeReact() { wdReactT = 0.95; }
export function hubDebug() {
  const hp = hero.root.position; hero.root.updateMatrixWorld(true); const head = new THREE.Vector3(); hero.headG.getWorldPosition(head); const chest = new THREE.Vector3(); hero.body.getWorldPosition(chest); chest.y += 0.7;
  const s = toScreen(chest.x, chest.y, chest.z), sh = toScreen(head.x, head.y, head.z), sf = toScreen(hp.x, hp.y, hp.z);
  // siktlinje fra kamera til brystet
  camera.updateMatrixWorld(true); const dir = v3b.copy(chest).sub(camera.position); const dist = dir.length(); ray.set(camera.position.clone(), dir.normalize()); ray.far = dist; ray.camera = camera;
  const hits = ray.intersectObjects(scene.children, true).filter(h => (h.object.isMesh || h.object.isInstancedMesh) && h.object.visible && h.object !== scene.userData.sky); let occluder = null;
  for (const h of hits) { let o = h.object, mine = false; while (o) { if (o === hero.root) { mine = true; break; } o = o.parent; } if (!mine) { let vis = true, q = h.object; while (q) { if (!q.visible) vis = false; q = q.parent; } if (vis && h.distance < dist - 0.3) { occluder = h.object.type + ':' + (h.object.geometry && h.object.geometry.type); break; } } }
  const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir); const fwd = new THREE.Vector3(Math.sin(hero.root.rotation.y), 0, Math.cos(hero.root.rotation.y)); const toCam = camera.position.clone().sub(hp).setY(0).normalize();
  return { mode, chest: s, head: sh, foot: sf, w: innerWidth, h: innerHeight, occluder, facing: +fwd.dot(toCam).toFixed(3), held: hubHeld ? hubHeld.k : null, objs: hubObjs.map(o => o.st), target: hubTarget.spin > 0, stackDown: hubStack.down > 0, hat: hero.hatSlot.children.length, react: wdReactT > 0, detail: hubDetail && { instances: hubDetail.instances, drawCalls: hubDetail.drawCalls }, botsVisible: bots.some(b => b.bot.root.visible) || crew.some(c => c.bot.root.visible), yaw: wdYaw, objS: hubObjs.map(o => toScreen(o.x, o.y, o.z)), tS: toScreen(hubTarget.x, hubTarget.y, hubTarget.z), sS: toScreen(hubStack.x, 0.8, hubStack.z), trees: (() => { const a = []; scene.traverse(o => { if (o.userData && o.userData.tree) a.push(o.userData.tree); }); return a; })() };
}
function freeRegion(sel) {
  const W = innerWidth, H = innerHeight; const el = document.querySelector(sel); let x0 = 0, x1 = W, y0 = 60, y1 = H;
  if (el && el.offsetParent !== null) { const top = el.parentElement && el.parentElement.querySelector('.hub-top'); if (top) y0 = Math.max(0, top.getBoundingClientRect().bottom + 4); const r = el.getBoundingClientRect(); if (r.width > 0) { if (r.left > W * 0.3) x1 = r.left - 8; else y1 = r.top - 8; } }
  if (y1 - y0 < H * 0.22) y1 = Math.min(H, y0 + H * 0.22);
  return { sx: (x0 + x1) / 2, sy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}
let skFx = null, prevTrail = 'ingen';
// Forhåndsvisning i Garderoben: stjernespor rundt boten, og en seiersshow når man velger en (burst = id)
export function hubPreview(eq, burst) { prevTrail = (eq && eq.trail) || 'ingen'; if (burst && skFx && hero) { const p = hero.root.position; skFx.win(burst, p.x, p.y, p.z); } }
export const hubFxLive = () => (skFx ? skFx.live : 0);
export function updateHub(dt) {
  t += dt; const h = hero;
  if (skFx) { skFx.update(dt, innerHeight * 0.5 * Math.min(devicePixelRatio || 1, 1.75)); if (mode === 'wardrobe' && prevTrail !== 'ingen') { const p = h.root.position; skFx.trail('hub', prevTrail, p.x + 0.25, p.y, p.z, 2.5, -0.4, dt * 2.2, t); } }
  const portrait = innerHeight > innerWidth;
  let cp, cl, offT = { x: 0, y: 0 }; camera.aspect = innerWidth / innerHeight;
  const wd = mode === 'wardrobe';
  if (mode === 'title') { cp = portrait ? new THREE.Vector3(0.9 + Math.sin(t * 0.3) * 0.3, 2.3, 9.4) : new THREE.Vector3(1.4 + Math.sin(t * 0.3) * 0.4, 1.7, 7.0); cl = portrait ? new THREE.Vector3(0.1, 1.6, 3.6) : new THREE.Vector3(-1.0, 1.2, 3.6); camera.fov = portrait ? 58 : 48; }
  else if (wd) {
    const reg = freeRegion('#wardrobe .wd-panel'); const vfov = portrait ? 44 : 38; camera.fov = vfov; const tanH = Math.tan(vfov * Math.PI / 360);
    const fracH = Math.min(0.8, 0.86 * reg.h / innerHeight), fracW = 0.72 * reg.w / innerWidth;
    let D = Math.max(2.3 / (fracH * 2 * tanH), 1.5 / (fracW * 2 * tanH * camera.aspect)); D = Math.max(2.8, Math.min(12, D));
    const hp = h.root.position; cp = new THREE.Vector3(hp.x, 1.0 + D * 0.1, hp.z + D); cl = new THREE.Vector3(hp.x, 0.98, hp.z);
    offT = { x: innerWidth / 2 - reg.sx, y: innerHeight / 2 - reg.sy };
  }
  else { const a = Math.sin(t * 0.06) * 0.45; const R = portrait ? 21 : 17; cp = new THREE.Vector3(Math.sin(a) * R, portrait ? 10 : 7.5, Math.cos(a) * R); cl = new THREE.Vector3(0, portrait ? 3.6 : 1.2, 0); camera.fov = portrait ? 58 : 48; const reg = freeRegion('#hub .hub-panel'); offT = { x: innerWidth / 2 - reg.sx, y: innerHeight / 2 - reg.sy }; }
  if (camPos.lengthSq() === 0) { camPos.copy(cp); camLook.copy(cl); }
  const k = Math.min(1, dt * (wd ? 5 : 3)); camPos.lerp(cp, k); camLook.lerp(cl, k); viewOff.x += (offT.x - viewOff.x) * k; viewOff.y += (offT.y - viewOff.y) * k;
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (Math.abs(viewOff.x) + Math.abs(viewOff.y) > 0.5) camera.setViewOffset(innerWidth, innerHeight, viewOff.x, viewOff.y, innerWidth, innerHeight); else { camera.clearViewOffset(); }
  camera.updateProjectionMatrix();
  scene.userData.sky.position.copy(camera.position);
  // garderobe: lys forfra, ingen boter i siktlinjen
  if (!wdLight) { wdLight = new THREE.DirectionalLight('#ffffff', 0); scene.add(wdLight); scene.add(wdLight.target); }
  wdLight.intensity += ((wd ? 1.8 : 0) - wdLight.intensity) * Math.min(1, dt * 4); wdLight.position.set(camera.position.x + 1.5, camera.position.y + 2, camera.position.z); wdLight.target.position.copy(h.root.position);
  for (const b of bots) b.bot.root.visible = !wd; for (const c of crew) c.bot.root.visible = !wd;
  // helt: vinker og puster (+ rotasjon i garderoben)
  h.body.position.y = Math.sin(t * 2.2) * 0.03; h.arms[1].rotation.set(0, 0, 2.5 + Math.sin(t * 7) * 0.35); h.arms[0].rotation.set(0, 0, -0.35); h.body.rotation.set(0, 0, 0);
  h.headG.rotation.y = Math.sin(t * 0.8) * 0.15; h.antenna.rotation.x = Math.sin(t * 3) * 0.1; h.bulb.scale.setScalar(1 + Math.sin(t * 4) * 0.1);
  h.blinkT -= dt; h.setEye(h.blinkT < 0.12 ? 'blink' : (Math.sin(t * 0.7) > 0.6 || wd ? 'happy' : 'normal')); if (h.blinkT < 0) h.blinkT = 2 + Math.random() * 2;
  if (wd) { if (Math.abs(wdVel) > 0.01) { wdYaw += wdVel * dt; wdVel *= Math.exp(-dt * 4); } h.root.rotation.y = wdYaw; h.headG.rotation.y *= 0.4; h.body.position.y = Math.abs(Math.sin(t * 2.4)) * 0.05; }
  else { wdYaw = 0; wdVel = 0; heroFaceT -= dt; const ty = heroFaceT > 0 ? heroFace : 0.25; h.root.rotation.y += (ty - h.root.rotation.y) * Math.min(1, dt * 8); }
  h.jetBeams.forEach(g => g.visible = false);
  if (wdReactT > 0) { wdReactT -= dt; const q = 1 - Math.max(0, wdReactT) / 0.95; const e = 1 - Math.pow(1 - q, 3); h.body.rotation.y = e * Math.PI * 2; h.body.position.y = Math.sin(Math.min(1, q * 1.4) * Math.PI) * 0.5; h.arms[0].rotation.set(0, 0, -2.5); h.arms[1].rotation.set(0, 0, 2.5); h.setEye('happy');
    const jc = h.jetColor === 'rainbow' ? new THREE.Color().setHSL((t * 0.9) % 1, 1, 0.6) : null; h.jetBeams.forEach(g => { g.visible = q < 0.85; g.scale.set(1, 0.6 + Math.sin(q * Math.PI) * 0.9, 1); if (jc) g.children[0].material.color.copy(jc); });
    if (q < 0.05 && !burstDone) { burstDone = true; burst(h.root.position.x, 1.4, h.root.position.z, 0, 50); } }
  else burstDone = false;
  if (h.hatSlot.children[0] && h.hatSlot.children[0].userData.spin) h.hatSlot.children[0].userData.spin.rotation.y += dt * 18;
  // reddede boter hopper og jubler
  for (const b of bots) { b.a += dt * b.sp; const x = b.cx + Math.cos(b.a) * b.d, z = b.cz + Math.sin(b.a) * b.d; const r = b.bot.root; r.position.set(x, Math.abs(Math.sin(t * 5 + b.ph)) * 0.45, z); r.rotation.y = -b.a; b.bot.arms[0].rotation.z = -2.4 + Math.sin(t * 10 + b.ph) * 0.4; b.bot.arms[1].rotation.z = 2.4 - Math.sin(t * 10 + b.ph) * 0.4; b.bot.legs[0].rotation.x = Math.sin(t * 10 + b.ph) * 0.5; b.bot.legs[1].rotation.x = -Math.sin(t * 10 + b.ph) * 0.5; }
  cheerT -= dt; const ch = cheerT > 0 ? 1 : 0;
  for (const c of crew) { const b = c.bot; const w = Math.sin(t * 8 + c.ph); b.arms[1].rotation.z = 2.4 + w * 0.5; b.arms[0].rotation.z = ch ? -2.4 - w * 0.5 : -0.35; b.root.position.y = Math.abs(Math.sin(t * (ch ? 7 : 2.2) + c.ph)) * (ch ? 0.35 : 0.05); b.blinkT -= dt; b.setEye(b.blinkT < 0.12 ? 'blink' : 'happy'); if (b.blinkT < 0) b.blinkT = 2 + Math.random() * 2; b.antenna.rotation.z = Math.sin(t * 3 + c.ph) * 0.15; }
  for (const b of bots) { if (ch) b.bot.root.position.y += Math.abs(Math.sin(t * 9 + b.ph)) * 0.35; b.bot.body.rotation.z = Math.sin(t * 6 + b.ph) * 0.12; b.bot.blinkT -= dt; b.bot.setEye(b.bot.blinkT < 0.12 ? 'blink' : 'happy'); if (b.bot.blinkT < 0) b.bot.blinkT = 2 + Math.random() * 3; }
  for (const s of smoke) s.position.y = s.userData.base + Math.sin(t * 0.6 + s.position.x) * 0.5;
  for (const a of hubAnims) { if (a.type === 'spinZ') a.o.rotation.z += a.speed * dt; else if (a.type === 'spinY') a.o.rotation.y += a.speed * dt; else if (a.type === 'sway') a.o.rotation.z = Math.sin(t * 1.2 + a.ph) * 0.06; }
  for (const p of palmsHub) p.rotation.z = Math.sin(t * 1.1 + p.userData.ph) * 0.05;
  ship.position.y = Math.sin(t * 1.1) * 0.05;
  // kastbare leker i basen
  const hp = h.root.position; hubThrowT -= dt;
  if (hubHeld && !wd) { h.arms[0].rotation.set(0, 0, -2.8); h.arms[1].rotation.set(0, 0, 2.8); }
  if (hubThrowT > 0) { const q = 1 - hubThrowT / 0.32; h.arms[0].rotation.set(-2.7 + q * 1.9, 0, -0.35); h.arms[1].rotation.set(-2.7 + q * 1.9, 0, 0.35); }
  for (const o of hubObjs) {
    o.g.visible = !wd || o.st !== 'held';
    if (o.st === 'toHero' || o.st === 'held') { o.t = Math.min(1, o.t + dt / 0.35); const e = 1 - Math.pow(1 - o.t, 3); const tx = hp.x, ty = 2.05 + o.r + h.body.position.y, tz = hp.z; o.x = o.from[0] + (tx - o.from[0]) * e; o.y = o.from[1] + (ty - o.from[1]) * e + Math.sin(e * Math.PI) * 1.2; o.z = o.from[2] + (tz - o.from[2]) * e; if (o.t >= 1) o.st = 'held'; o.g.position.set(o.x, o.y, o.z); continue; }
    if (o.st === 'fly' || o.st === 'roll') { o.t += dt; if (o.st === 'fly') { o.g.rotation.x += dt * 10; o.g.rotation.z += dt * 6; }
      { const n = o.st === 'fly' ? Math.max(1, Math.ceil(dt / 0.01)) : 1, sd = dt / n; for (let si = 0; si < n; si++) { o.vy -= 22 * sd; o.x += o.vx * sd; o.y += o.vy * sd; o.z += o.vz * sd;
      if (o.st === 'fly' && Math.hypot(o.x - hubTarget.x, o.y - hubTarget.y, o.z - hubTarget.z) < 0.95 + o.r) { hubTarget.spin = 1.4; cheerT = 3; burst(hubTarget.x, hubTarget.y + 0.5, hubTarget.z, 16, 60); o.vx *= -0.2; o.vz *= -0.2; o.vy = 3; o.st = 'roll'; hubEvt && hubEvt('bullseye'); }       if (o.st === 'fly' && hubStack.down <= 0 && Math.hypot(o.x - hubStack.x, o.z - hubStack.z) < 1.0 + o.r && o.y < 1.8) { hubStack.down = 3.5; cheerT = 2.5; burst(hubStack.x, 1.2, hubStack.z, 10, 40); for (const p of hubStack.pcs) { p.v.set((Math.random() - 0.5) * 6 + o.vx * 0.15, 3 + Math.random() * 4, (Math.random() - 0.5) * 6 + o.vz * 0.15); p.rv.set(Math.random() * 8, Math.random() * 8, 0); } o.vx *= 0.3; o.vz *= 0.3; o.st = 'roll'; hubEvt && hubEvt('stack'); }
      } }
      const onIsland = Math.hypot(o.x, o.z) < 13.8;
      if (onIsland && o.y < o.r && o.vy < 0) { o.y = o.r; if (o.st === 'fly') { o.st = 'roll'; hubEvt && hubEvt('land'); } if (o.vy < -3) o.vy = -o.vy * 0.4; else o.vy = 0; const fr = Math.exp(-dt * 3); o.vx *= fr; o.vz *= fr; if (Math.hypot(o.vx, o.vz) < 0.3 && Math.abs(o.vy) < 0.4) { o.st = 'idle'; o.vx = o.vz = 0; } }
      if (o.y < -14 || o.t > 9) { [o.x, o.y, o.z] = o.home; o.vx = o.vy = o.vz = 0; o.st = 'idle'; o.g.rotation.set(0, 0, 0); }
      o.g.position.set(o.x, o.y, o.z); continue; }
    o.g.position.set(o.x, o.y + Math.sin(t * 2.2 + o.ph) * 0.05 + 0.02, o.z); o.g.rotation.y += dt * 0.4; if (o.g.userData.glint) { const q = Math.max(0, Math.sin(t * 1.7 + o.ph * 3)); o.g.userData.glint.material.opacity = Math.pow(q, 6) * 0.9 + 0.08; }
  }
  if (hubTarget.spin > 0) { hubTarget.spin -= dt; hubTarget.board.rotation.y += dt * 16 * hubTarget.spin; } else hubTarget.board.rotation.y *= 0.9;
  if (hubStack.down > 0) { hubStack.down -= dt; for (const p of hubStack.pcs) { p.v.y -= 20 * dt; p.m.position.addScaledVector(p.v, dt); if (p.m.position.y < 0.25) { p.m.position.y = 0.25; p.v.y = Math.abs(p.v.y) * 0.3; p.v.x *= 0.6; p.v.z *= 0.6; p.rv.multiplyScalar(0.6); } p.m.rotation.x += p.rv.x * dt; p.m.rotation.y += p.rv.y * dt; } if (hubStack.down <= 0) for (const p of hubStack.pcs) { p.m.position.copy(p.home); p.m.rotation.set(0, 0, 0); } }
  updateFx(dt);
}
