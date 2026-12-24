// Sparkbot – trær: malte modeller med rette, sammenhengende stammer (står alltid loddrett).
import * as THREE from 'three';
import { model } from './assets.js';
function tree(name, kind, h, s, seed) {
  const g = new THREE.Group(); g.scale.setScalar(s); const m = model(name, h); m.rotation.y = seed * 1.7; g.add(m);
  g.userData.crown = m; g.userData.tree = { kind, maxBendDeg: 0, trunkPieces: 1 }; return g;
}
export const buildPalm = (s = 1, seed = 1) => tree('palm', 'palm', 4.2, s, seed);
export const buildPine = (s = 1, snow = true, seed = 1) => tree('pine', 'pine', 3.3, s, seed);
export const buildLush = (s = 1, seed = 1) => tree('tree', 'lush', 3.7, s, seed);
export const buildCandy = (s = 1, seed = 1) => tree('candytree', 'candy', 3.7, s, seed);
