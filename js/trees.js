// Sparkbot – trær med glatte, sammenhengende stammer (én avsmalnende mesh langs en myk kurve – aldri knekte segmenter)
import * as THREE from 'three';
const GC = {}, MC = {};
const gm = (k, f) => GC[k] || (GC[k] = f());
const mm = (k, f) => MC[k] || (MC[k] = f());
const V = THREE.Vector3;

// Avsmalnende rør langs en kvadratisk bezier. Ringer gir palme-bark, vertex-farger gir bånd.
export function trunkGeo({ h = 3.6, lean = 0.5, r0 = 0.25, r1 = 0.15, rings = 0, radial = 12, segs = 28, c1 = '#c4783a', c2 = '#8a5a32', flare = 0.35 } = {}) {
  const key = [h, lean, r0, r1, rings, radial, segs, c1, c2, flare].join('|');
  return gm('trunk' + key, () => {
    const curve = new THREE.QuadraticBezierCurve3(new V(0, 0, 0), new V(0, h * 0.55, 0), new V(lean, h, 0));
    const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const pos = geo.attributes.position, nor = geo.attributes.normal; const col = new Float32Array(pos.count * 3);
    const a = new THREE.Color(c1), b = new THREE.Color(c2), c = new THREE.Color(); const P = new V();
    let maxBend = 0; let prevT = null;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; curve.getPointAt(t, P); const tg = curve.getTangentAt(t);
      if (prevT) maxBend = Math.max(maxBend, prevT.angleTo(tg) * 180 / Math.PI); prevT = tg.clone();
      let r = r0 + (r1 - r0) * t; r *= 1 + flare * Math.pow(Math.max(0, 1 - t * 5), 2);
      let band = 0; if (rings) { const f = (t * rings) % 1; band = Math.pow(Math.abs(Math.sin(f * Math.PI)), 0.6); r *= 0.95 + 0.07 * band; }
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j; const nx = nor.getX(k), ny = nor.getY(k), nz = nor.getZ(k);
        pos.setXYZ(k, P.x + nx * r, P.y + ny * r, P.z + nz * r);
        c.copy(b).lerp(a, rings ? band : 0.5 + 0.5 * Math.sin(j * 2.1 + i * 0.7) * 0.3); c.multiplyScalar(0.92 + 0.08 * Math.sin(j * 1.7 + i));
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); pos.needsUpdate = true;
    geo.userData = { maxBendDeg: maxBend, top: curve.getPointAt(1), curve };
    return geo;
  });
}
const barkMat = () => mm('bark', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));

// Palmeblad: i XZ-planet med midtribbe, tagget kant og naturlig heng
function frondGeo(L, droop) {
  return gm('frond' + L + droop, () => {
    const n = 14, shp = new THREE.Shape(); shp.moveTo(0, 0);
    for (let k = 1; k <= n; k++) { const x = k / n * L, w = 0.42 * Math.pow(Math.sin(Math.PI * Math.min(0.999, x / L)), 0.75) * (k % 2 ? 1 : 0.7); shp.lineTo(x, w); }
    for (let k = n; k >= 1; k--) { const x = k / n * L, w = 0.42 * Math.pow(Math.sin(Math.PI * Math.min(0.999, x / L)), 0.75) * (k % 2 ? 1 : 0.7); shp.lineTo(x, -w); }
    shp.closePath();
    const geo = new THREE.ShapeGeometry(shp, 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const sx = p.getX(i), sy = p.getY(i); p.setXYZ(i, sx, -droop * sx * sx + 0.08 * Math.abs(sy) * 2, sy); }
    geo.computeVertexNormals(); return geo;
  });
}
export function buildPalm(s = 1, seed = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  const lean = 0.25 + ((seed * 37) % 10) / 10 * 0.45;
  const tg = trunkGeo({ h: 3.7, lean, r0: 0.25, r1: 0.15, rings: 9, c1: '#c98a4a', c2: '#7d5230' });
  const trunk = new THREE.Mesh(tg, barkMat()); trunk.castShadow = true; g.add(trunk);
  const top = tg.userData.top;
  const crown = new THREE.Group(); crown.position.copy(top); g.add(crown);
  const lm = [mm('palmL1', () => new THREE.MeshStandardMaterial({ color: '#12b83a', roughness: 0.55, side: THREE.DoubleSide })), mm('palmL2', () => new THREE.MeshStandardMaterial({ color: '#4fe03a', roughness: 0.55, side: THREE.DoubleSide })), mm('palmL3', () => new THREE.MeshStandardMaterial({ color: '#0e9a4a', roughness: 0.6, side: THREE.DoubleSide }))];
  for (let i = 0; i < 9; i++) { const leaf = new THREE.Mesh(frondGeo(2.3, 0.2), lm[i % 3]); leaf.rotation.set(0, i / 9 * Math.PI * 2 + seed, 0.12 + (i % 2) * 0.12); leaf.castShadow = true; crown.add(leaf); }
  for (let i = 0; i < 6; i++) { const leaf = new THREE.Mesh(frondGeo(1.6, 0.14), lm[(i + 1) % 3]); leaf.rotation.set(0, i / 6 * Math.PI * 2 + seed + 0.4, 0.55); leaf.position.y = 0.08; leaf.castShadow = true; crown.add(leaf); }
  const hub = new THREE.Mesh(gm('palmHub', () => new THREE.SphereGeometry(0.22, 14, 10)), mm('palmHubM', () => new THREE.MeshStandardMaterial({ color: '#6b8a2a', roughness: 0.7 }))); hub.scale.y = 0.7; crown.add(hub);
  const cm = mm('coco', () => new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.5 }));
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(gm('cocoG', () => new THREE.SphereGeometry(0.15, 12, 10)), cm); c.position.set(Math.cos(i * 1.6 + seed) * 0.2, -0.2 - (i % 2) * 0.06, Math.sin(i * 1.6 + seed) * 0.2); c.castShadow = true; crown.add(c); }
  g.userData.crown = crown; g.userData.tree = { kind: 'palm', maxBendDeg: tg.userData.maxBendDeg, trunkPieces: 1 };
  return g;
}
// Gran: rett stamme + 4 lag med bar, valgfri snø
export function buildPine(s = 1, snow = true, seed = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  const tg = trunkGeo({ h: 1.25, lean: 0, r0: 0.17, r1: 0.1, rings: 0, radial: 10, segs: 8, c1: '#8a5a32', c2: '#5e3a20', flare: 0.4 });
  const trunk = new THREE.Mesh(tg, barkMat()); trunk.castShadow = true; g.add(trunk);
  const pm = [mm('pineA', () => new THREE.MeshStandardMaterial({ color: '#0f8a6a', roughness: 0.75, flatShading: true })), mm('pineB', () => new THREE.MeshStandardMaterial({ color: '#17a57a', roughness: 0.75, flatShading: true }))];
  const sm = mm('pineSnow', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, emissive: '#bfefff', emissiveIntensity: 0.25, flatShading: true }));
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(gm('pineC' + i, () => new THREE.ConeGeometry(1.12 - i * 0.22, 1.0, 12, 1)), pm[i % 2]); c.position.y = 0.85 + i * 0.55; c.rotation.y = i * 0.6 + seed; c.castShadow = true; g.add(c);
    if (snow) { const sn = new THREE.Mesh(gm('pineS' + i, () => new THREE.ConeGeometry(0.66 - i * 0.12, 0.42, 12, 1)), sm); sn.position.y = 1.2 + i * 0.55; sn.rotation.y = i * 0.6 + seed; g.add(sn); }
  }
  g.userData.tree = { kind: 'pine', maxBendDeg: tg.userData.maxBendDeg, trunkPieces: 1 };
  return g;
}
// Frodig løvtre / blomstertre: svak, jevn kurve og lagdelt krone
export function buildLush(s = 1, seed = 1, blossom = false) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  const tg = trunkGeo({ h: 2.2, lean: 0.18, r0: 0.22, r1: 0.12, rings: 0, radial: 10, segs: 14, c1: '#9a6a3c', c2: '#6a4426', flare: 0.5 });
  const trunk = new THREE.Mesh(tg, barkMat()); trunk.castShadow = true; g.add(trunk);
  const top = tg.userData.top;
  const cols = blossom ? ['#ff9cc8', '#ffc0dc', '#ff7cb0'] : ['#3fc84a', '#2aa84a', '#6ae04a'];
  const ms = cols.map(c => mm('lush' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true })));
  const geo = gm('lushBall', () => new THREE.IcosahedronGeometry(0.75, 1));
  const spots = [[0, 0.35, 0, 1.15], [0.6, 0.1, 0.2, 0.85], [-0.55, 0.15, -0.15, 0.9], [0.1, 0.1, 0.62, 0.8], [-0.1, 0.05, -0.62, 0.8], [0.15, 0.85, 0.05, 0.8]];
  spots.forEach(([x, y, z, k], i) => { const b = new THREE.Mesh(geo, ms[i % 3]); b.position.set(top.x + x, top.y + y, top.z + z); b.scale.setScalar(k); b.rotation.set(i, i * 2 + seed, 0); b.castShadow = true; g.add(b); });
  if (blossom) { const pm = mm('blossomDot', () => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffd8ea', emissiveIntensity: 0.4 })); for (let i = 0; i < 10; i++) { const a = i * 2.4 + seed, d = 0.75 + (i % 3) * 0.2; const p = new THREE.Mesh(gm('bdot', () => new THREE.SphereGeometry(0.08, 6, 5)), pm); p.position.set(top.x + Math.cos(a) * d, top.y + 0.2 + (i % 4) * 0.2, top.z + Math.sin(a) * d); g.add(p); } }
  else { const am = mm('apple', () => new THREE.MeshStandardMaterial({ color: '#ff3b3b', roughness: 0.4 })); for (let i = 0; i < 6; i++) { const a = i * 1.1 + seed, d = 0.95; const p = new THREE.Mesh(gm('appleG', () => new THREE.SphereGeometry(0.1, 8, 6)), am); p.position.set(top.x + Math.cos(a) * d, top.y + (i % 3) * 0.2 - 0.1, top.z + Math.sin(a) * d); g.add(p); } }
  g.userData.crown = g; g.userData.tree = { kind: blossom ? 'blossom' : 'lush', maxBendDeg: tg.userData.maxBendDeg, trunkPieces: 1 };
  return g;
}
