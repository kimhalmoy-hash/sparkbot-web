// Fire håndlagde diorama-verdener + miljø. Koordinater: sti går mot -z.
import { CORAL_LEVEL, NEW_LEVELS, course, track, THEMES, PILLARS } from './levels.js';
const BASE = [
  {
    id: 'sunny', name: 'Soløy-bukta', en: 'Sunny Cove', music: 'sunny', gadget: null,
    card: ['#4fd1ff', '#ffe08a'],
    env: { skyTop: '#0a6cff', skyHor: '#7fdcff', skyBot: '#b8f0ff', fog: '#9fe0ff', fogNear: 80, fogFar: 280, sun: '#fff2d6', sunI: 3.5, sunDir: [-0.45, 1, 0.4], hemiSky: '#b6e2ff', hemiGround: '#e8b660', hemiI: 1.45,
      sea: { y: -2, deep: '#0046b4', shallow: '#00b8d4', spark: '#ffffff', speed: 1 }, clouds: 14, particles: 'sparkle' },
    start: [0, 0, 3],
    build(W) {
      W = track(W);
      W.island(0, 0, 0, 7, 'grass', { depth: 5 });
      W.palm(-5, 0, -1.5, 1.1); W.palm(5.4, 0, 1.5, 1); W.palm(-3.8, 0, 4.5, 0.8); W.rock(5, 0, -3.5, 0.9); W.flowers(0, 0, 0, 6.2, 20);
      W.mushroomDeco(-5.6, 0, 2, 0.7, '#ff5f7a'); W.mushroomDeco(4.6, 0, 4.4, 0.55, '#ffb43a');
      for (let i = 0; i < 7; i++) W.coin(Math.sin(i * 1.05 + 0.5) * 1.15, 0.7, 0.8 - i * 1.02); W.gate(0, 0, -5.9);
      W.toast(0, 0, 3, 4, 'move', { once: true, auto: true });
      W.toast(0, 0, -5, 2.6, 'jump', { once: true });
      W.coinArc(0, 1.2, -6.8, 0, 1.8, -9.5, 3, 1.4);
      W.island(0, 1.2, -11, 4, 'grass', { depth: 4 }); W.flowers(0, 1.2, -11, 3.4, 8); W.rock(-3, 1.2, -12, 0.6);
      W.toast(0, 1.2, -13.2, 2.4, 'hover', { once: true });
      W.coinArc(0, 1.9, -15.2, 0, 1.9, -20.8, 6, 2.3);
      W.island(0, 1.2, -25, 4.5, 'sand', { depth: 4 }); W.palm(-3.4, 1.2, -27.5, 0.9);
      W.crate(-1.6, 1.2, -24.6, { coins: 6 }); W.toast(-1.6, 1.2, -23.6, 2.8, 'punch', { once: true });
      W.bot(1.9, 1.2, -26.6, { color: '#ff7eb6' });
      W.box(0, 1.2, -37, 4, 16.4, 'wood', { h: 0.5 }); W.posts(0, 1.2, -37, 4, 16);
      W.coinLine(0, 1.9, -30.5, 0, 1.9, -43.5, 7);
      W.enemy('crab', 0, 1.2, -38, { a: [0, -34], b: [0, -42] }); W.toast(0, 1.2, -32, 2.6, 'enemy', { once: true });
      W.island(0, 1.2, -52, 8, 'grass', { depth: 5 }); W.flowers(0, 1.2, -52, 7, 16);
      W.palm(-6, 1.2, -49, 1.1); W.palm(6.3, 1.2, -56.5, 1); W.palm(-4.5, 1.2, -58.4, 0.85); W.rock(2.5, 1.2, -58, 0.8);
      W.bot(-5, 1.2, -54.6, { color: '#ffd23f' });
      W.enemy('crab', 1.5, 1.2, -53, { a: [-2.5, -53], b: [3.8, -53] });
      W.spring(4.4, 1.2, -49.6, { power: 22, kind: 'mushroom' }); W.toast(4.4, 1.2, -49.6, 3, 'spring', { once: true });
      W.island(7.4, 7.4, -54, 3, 'grass', { depth: 4 }); W.bot(8.4, 7.4, -55, { color: '#7ce36b' }); W.chest(6.4, 7.4, -53.4, { coins: 18 });
      W.coinRing(4.6, 5.5, -51.6, 1.2, 6);
      W.mover(0, 1.2, -66, 3.5, 3.5, 'wood', { axis: 'z', amp: 4.5, speed: 0.6 });
      W.coinLine(0, 1.9, -62, 0, 1.9, -71, 4);
      W.island(0, 1.2, -80, 5.5, 'sand', { depth: 4 }); W.palm(4, 1.2, -82.5, 0.95); W.rock(-4.2, 1.2, -77.4, 0.7);
      W.bot(-3, 1.2, -81.4, { color: '#a18bff' });
      W.enemy('spiky', 0, 1.2, -78.5, { a: [-2.5, -78.5], b: [3, -78.5] });
      W.crate(2.2, 1.2, -81, { coins: 5 }); W.crate(3.4, 1.2, -79.4, { coins: 5 });
      W.ring(0, 4.2, -88.6, { dir: [0, 0.28, -1], power: 15 }); W.coinLine(0, 4.4, -91.5, 0, 4.4, -95.5, 3);
      W.island(0, 2.4, -100, 7, 'grass', { depth: 5 }); W.flowers(0, 2.4, -100, 6, 16); W.palm(-5.5, 2.4, -98, 1.15); W.palm(5.2, 2.4, -103, 1);
      W.checkpoint(1.6, 1.2, -45.3); W.checkpoint(1.6, 2.4, -94.3);
      W.island(-11, -0.6, 6.4, 2.5, 'sand', { depth: 3 }); W.bot(-11, -0.6, 6.4, { golden: true }); W.rock(-8.8, 0, 4.2, 1.1); W.rock(-9.6, 0, 6.8, 0.8);
      W.island(-9.6, 0.2, -95, 2, 'sand', { depth: 3 }); W.piece(-9.6, 1.0, -95.2); W.coinRing(-9.6, 0.9, -95.2, 1.1, 6);
      W.crate(-2, 0, 2.5, { coins: 4 });
      W.chest(-6.2, 1.2, -46.8, { coins: 12 });
      W.decorIsland(26, -1, -40, 8); W.decorIsland(-30, -1, -70, 10); W.decorIsland(-24, -1, 8, 6); W.decorIsland(30, -1, -95, 7);
      W.toy(2.8, 0, -1.8, 'ball'); W.toy(-2, 1.2, -48.5, 'ball'); W.toy(1.5, 2.4, -101.5, 'ball'); W.cable(3, 1.2, -23); W.cable(-2.5, 1.2, -56.5);
      W.birds(0, 22, -50, 26, 5); W.butterflies(0, 0, -1, 4.5, 4); W.butterflies(0, 1.2, -52, 6, 5); W.butterflies(0, 2.4, -100, 5, 3);
      // Åpen-verden-utvidelse: sidesoner + ny strekning til målet
      const C = course(W, THEMES.SUNNY, 101, { ext: true });
      C.at(0, 1.2, -52, 8).side('cove', { dir: -1, chest: 20 });
      C.at(0, 1.2, -80, 5.5).side('range', {});
      C.at(0, 2.4, -100, 7).hops(2, { zig: 1.4 }).isle(6, { cp: 1, enemy: 'crab', crates: 2 }).bridge(10, { enemy: 'spiky' }).plaza(8, { squad: 2 }).side('cove', { bot: 1, perch: 'chest' }).side('range', { via: 'bridge' }).hops(2, { rise: 0.6 }).isle(7, { goal: 1, toy: 1 }).done();
      W.butterflies(0, 3.6, -150, 6, 4);
    },
  },
  {
    id: 'sky', name: 'Sky-verkstedet', en: 'Sky Workshop', music: 'sky', gadget: 'turbo',
    card: ['#ffb7d9', '#ffd56b'],
    env: { skyTop: '#2f5bff', skyHor: '#ff8fbf', skyBot: '#ffc9a0', fog: '#ffb8d4', fogNear: 70, fogFar: 250, sun: '#ffd9a8', sunI: 3.4, sunDir: [0.5, 0.9, 0.35], hemiSky: '#c9c4ff', hemiGround: '#ffaa70', hemiI: 1.5,
      sea: { y: -7, deep: '#f59ad8', shallow: '#fff0f8', spark: '#ffe27a', speed: 0.35, cloud: true }, clouds: 24, particles: 'workshop' },
    start: [0, 0, 3],
    build(W) {
      W = track(W);
      W.island(0, 0, 0, 6, 'brass', { depth: 4 }); W.gearDeco(-7.5, 3, -2, 3, 'z', 0.4); W.gearDeco(7, 2, 1, 2.2, 'z', -0.6); W.pipe(-4, 0, 3, 3); W.lamp(4.3, 0, 3);
      W.coinLine(0, 0.7, -1, 0, 0.7, -5, 3);
      W.spinner(0, 0, -12, 4, { speed: 0.6 }); W.coinRing(0, 0.8, -12, 2.4, 8);
      W.toast(0, 0, -12, 3, 'spinner', { once: true });
      W.island(8, 2.5, -12, 2, 'cloud', { depth: 2 }); W.piece(8, 3.3, -12);
      W.island(0, 0, -24, 4, 'cloud', { depth: 3 }); W.bot(-1.6, 0, -25.2, { color: '#ff9a2e' });
      W.spring(1.6, 0, -25, { power: 25, kind: 'pad' });
      W.coinLine(1.4, 3, -26.5, 0.8, 7.5, -29.5, 4);
      W.island(0, 8, -34, 4, 'brass', { depth: 3 }); W.lamp(-3, 8, -33);
      W.box(0, 8, -45, 3, 14.4, 'brass', { h: 0.5 }); W.rails(0, 8, -45, 3, 14);
      W.crackWall(0, 8, -42.5, 3.2, 2.8); W.toast(0, 8, -38.5, 3.2, 'turbo', { once: true });
      W.bot(0, 8, -47.5, { color: '#3fd0ff' }); W.enemy('hover', 0, 9.6, -50, { a: [-1.2, -50], b: [1.2, -50] });
      W.island(0, 8, -58, 5, 'brass', { depth: 3 }); W.gearDeco(-7, 12, -62, 2.5, 'z', 0.5);
      W.switchBox(-3, 8, -57, 'lift1'); W.toast(-3, 8, -57, 3, 'switch', { once: true });
      W.mover(6.6, 8, -58, 3, 3, 'brass', { axis: 'y', amp: 3.6, speed: 0.5, id: 'lift1', off: true, base: 'min' });
      W.island(11.6, 15.2, -58, 3, 'cloud', { depth: 2.5 }); W.bot(12.4, 15.2, -59, { color: '#ff5f7a' }); W.chest(11, 15.2, -57, { coins: 20 });
      W.mover(0, 8, -68, 3, 3, 'brass', { axis: 'x', amp: 4, speed: 0.8 });
      W.mover(0, 8.5, -76, 3, 3, 'brass', { axis: 'x', amp: 4, speed: 0.8, phase: Math.PI });
      W.coinArc(0, 9.2, -70, 0, 9.6, -74.4, 4, 1.5);
      W.island(0, 9, -86, 5, 'brass', { depth: 3 }); W.bot(2.6, 9, -88, { color: '#7ce36b' });
      W.enemy('crab', -1, 9, -85, { a: [-3, -85], b: [2.5, -85], color: '#5aa8ff' });
      W.crate(3, 9, -84, { coins: 5 }); W.spring(-3, 9, -87.5, { power: 25, kind: 'pad' });
      W.island(-10, 14, -86, 2.5, 'cloud', { depth: 2 }); W.bot(-10, 14, -86, { golden: true });
      W.ring(0, 11, -93.5, { dir: [0, 0.22, -1], power: 16 }); W.coinLine(0, 11.2, -96, 0, 10.6, -99, 3);
      W.island(0, 9, -106, 6, 'cloud', { depth: 3 }); W.checkpoint(1.6, 9, -101.3); W.checkpoint(1.6, 8, -54.3);
      W.gearDeco(14, 6, -30, 4, 'x', 0.25); W.gearDeco(-15, 12, -70, 5, 'z', -0.2); W.gearDeco(15, 14, -100, 4.5, 'z', 0.3);
      W.balloon(-12, 10, -20); W.balloon(13, 16, -78); W.balloon(-14, 18, -110); W.balloon(18, 6, -50);
      W.toy(2.5, 0, -2, 'orb'); W.toy(-2.5, 8, -60, 'orb'); W.cable(-2.6, 0, -2.4); W.cable(1.5, 8, -60.5);
      W.steam(-4, 1.75, 3); W.pipe(3, 8, -35.5, 2); W.steam(3, 9.1, -35.5);
      // Åpen-verden-utvidelse
      W.foot.push({ x: -7, y: 12, z: -62, r: 3.2 }, { x: 14, y: 6, z: -30, r: 4.6 }, { x: -15, y: 12, z: -70, r: 5.6 }, { x: 15, y: 14, z: -100, r: 5 }, { x: 18, y: 6, z: -50, r: 2.5 }, { x: 13, y: 16, z: -78, r: 2.5 }, { x: -14, y: 18, z: -110, r: 2.5 });
      const C = course(W, THEMES.SKY, 102, { ext: true });
      C.at(0, 8, -58, 5).side('cove', { dir: -1, n: 1 });
      C.at(0, 9, -106, 6).bridge(12, { enemy: 'hover' }).plaza(8, { squad: 2, crates: 2 }).side('range', { bot: 1, perch: 'chest' }).side('cove', { via: 'ferry' }).hops(3, { rise: 0.6 }).isle(6, { goal: 1 }).done();
      W.balloon(-24, 16, -140); W.gearDeco(22, 14, -150, 4, 'z', 0.3);
    },
  },
  {
    id: 'jungle', name: 'Krystall-jungelen', en: 'Crystal Jungle', music: 'jungle', gadget: 'magnet',
    card: ['#3ff7e0', '#ff5ee8'],
    env: { skyTop: '#05093a', skyHor: '#00b59a', skyBot: '#081e5a', fog: '#0a3560', fogNear: 45, fogFar: 175, sun: '#c8fff2', sunI: 2.3, sunDir: [0.3, 1, 0.5], hemiSky: '#3fffe0', hemiGround: '#9a1ac0', hemiI: 1.5,
      sea: { y: -2, deep: '#03205e', shallow: '#00a080', spark: '#ff4fe8', speed: 0.8, glow: 0.55 }, clouds: 0, particles: 'fireflies' },
    start: [0, 0, 3],
    build(W) {
      W = track(W);
      W.island(0, 0, 0, 6, 'jungle', { depth: 4 }); W.crystal(-4.5, 0, -1, 1.2, '#3ff7e0'); W.crystal(4.2, 0, 2, 0.9, '#ff5ee8'); W.fern(-3, 0, 3.5, 1); W.fern(4.5, 0, -2.5, 1.1); W.glowShroom(3, 0, 4, 0.8); W.ruinArch(0, 0, -4.6, 1);
      W.coinLine(0, 0.7, -1, 0, 0.7, -5.2, 3);
      for (let i = 0; i < 5; i++) W.box(i % 2 ? 0.6 : -0.6, 0, -8 - i * 3.2, 2.6, 2.6, 'crystal', { h: 0.45, crumble: true });
      W.toast(0, 0, -6, 2.6, 'crumble', { once: true });
      W.coinLine(0, 0.9, -8, 0, 0.9, -20.8, 5);
      W.island(0, 0, -27, 5, 'rune', { depth: 4 }); W.bot(-2.2, 0, -28.8, { color: '#ffd23f' });
      W.laser(0, 0.75, -27, { mode: 'rotate', len: 4.7, speed: 1.1 }); W.toast(0, 0, -23.5, 2.2, 'laser', { once: true });
      W.pylon(2.6, 0, -31, 'bridge1'); W.toast(2.6, 0, -31, 3.4, 'magnet', { once: true });
      W.magnetBox(0, 0, -34.6, 3, 4.6, 'bridge1'); W.magnetBox(0, 0, -39.4, 3, 4.6, 'bridge1'); W.magnetBox(0, 0, -44.2, 3, 4.6, 'bridge1');
      W.coinLine(0, 0.9, -34, 0, 0.9, -45, 5);
      W.island(0, 0, -52, 6, 'jungle', { depth: 4 }); W.bot(3, 0, -54, { color: '#ff7eb6' }); W.crystal(-4.6, 0, -49.6, 1.3, '#ff5ee8'); W.fern(4.6, 0, -49, 1);
      W.enemy('spiky', 0, 0, -53, { a: [-3, -52], b: [2.5, -55], color: '#ff4fa8' });
      W.spring(-3.2, 0, -55, { power: 22, kind: 'flower' });
      W.island(-8, 6.4, -60, 3, 'rune', { depth: 3 }); W.bot(-8.8, 6.4, -60.8, { color: '#3fd0ff' }); W.chest(-7, 6.4, -59.2, { coins: 20 }); W.crystal(-9.6, 6.4, -58.4, 0.8, '#3ff7e0');
      W.island(0, 1, -62, 1.8, 'rune', { depth: 3 }); W.island(0, 2, -68.5, 1.8, 'rune', { depth: 3 }); W.island(0, 3, -75, 1.8, 'rune', { depth: 3 });
      W.laser(0, 3.2, -65.3, { mode: 'sweepY', len: 6, speed: 1.3, amp: 1.6 }); W.laser(0, 4.2, -71.8, { mode: 'sweepY', len: 6, speed: 1.1, amp: 1.6, phase: 1.5 });
      W.piece(0, 4.6, -71.8); W.coinLine(0, 2.0, -62, 0, 4, -75, 5);
      W.island(0, 3, -84, 5, 'jungle', { depth: 4 }); W.bot(-2.8, 3, -85.6, { color: '#7ce36b' }); W.crate(2.6, 3, -83, { coins: 6 }); W.crate(3.4, 3, -84.6, { coins: 6 });
      W.enemy('hover', 0, 4.6, -86, { a: [-3, -86], b: [3, -86], color: '#ff8a3a' }); W.glowShroom(-3.6, 3, -81.6, 1);
      for (let i = 0; i < 4; i++) W.box(i % 2 ? -0.5 : 0.5, 3, -91 - i * 3.2, 2.6, 2.6, 'crystal', { h: 0.45, crumble: true });
      W.island(0, 3, -107, 6, 'jungle', { depth: 4 }); W.checkpoint(1.6, 3, -102.3); W.checkpoint(1.6, 0, -47.3); W.ruinArch(0, 3, -110.6, 1.3); W.crystal(-4, 3, -108, 1.4, '#3ff7e0'); W.crystal(4.4, 3, -109, 1.1, '#ff5ee8');
      W.island(10, -0.5, -27, 2.5, 'jungle', { depth: 3 }); W.bot(10, -0.5, -27, { golden: true }); W.fern(11, -0.5, -25.6, 0.8);
      W.jungleBackdrop();
      W.toy(2, 0, -1.5, 'spore'); W.toy(-1.5, 0, -50, 'spore'); W.cable(1.5, 0, -49); W.cable(-2, 3, -104.5);
      W.glowShroom(4.5, 0, -55.5, 0.9); W.glowShroom(-4.2, 0, -54, 0.8); W.glowShroom(-3.6, 0, 1.5, 0.9); W.glowShroom(3.8, 3, -106.5, 1);
      // Åpen-verden-utvidelse
      const C = course(W, THEMES.JUNGLE, 103, { ext: true });
      C.at(0, 3, -84, 5).side('range', { n: 1 });
      C.at(0, 0, -52, 6).side('cove', { dir: 1, chest: 20 });
      C.at(0, 3, -107, 6).bridge(10, { enemy: 'spiky' }).plaza(8, { squad: 2, crates: 2 }).side('cove', { bot: 1, perch: 'chest' }).side('range', { via: 'ferry' }).hops(2, { rise: 0.6 }).isle(6, { goal: 1 }).done();
    },
  },
  {
    id: 'neon', name: 'Neon-borgen', en: 'Neon Fortress', music: 'neon', gadget: 'turbo', boss: 'beetle', bossName: 'MECHA-BILLEN',
    card: ['#8a5cff', '#ff4fd8'],
    env: { skyTop: '#07022e', skyHor: '#ff1f9a', skyBot: '#14055a', fog: '#2a0c6a', fogNear: 60, fogFar: 230, sun: '#ffc6ea', sunI: 2.5, sunDir: [-0.4, 0.8, -0.6], hemiSky: '#8f7cff', hemiGround: '#2a0a6a', hemiI: 1.55,
      sea: { y: -7, deep: '#0e0450', shallow: '#9a0c8c', spark: '#40f0ff', speed: 0.7, glow: 0.7 }, clouds: 0, particles: 'embers' },
    start: [0, 0, 3],
    build(W) {
      W = track(W);
      W.island(0, 0, 0, 6, 'neon', { depth: 5 }); W.neonPillar(-5, 0, -2, '#40e8ff'); W.neonPillar(5, 0, -2, '#ff4fd8'); W.neonPillar(-4, 0, 4, '#ff4fd8'); W.neonPillar(4.4, 0, 3.6, '#40e8ff');
      W.box(0, 0, -17, 4.5, 22.4, 'neon', { h: 0.6 }); W.rails(0, 0, -17, 4.5, 22, '#40e8ff');
      W.boostPad(0, 0, -8.5, { dir: [0, 0, -1] }); W.toast(0, 0, -7.5, 2.4, 'boost', { once: true });
      W.laser(0, 1.4, -14, { mode: 'sweepY', len: 5.4, speed: 1.2, amp: 1.0 }); W.laser(0, 1.4, -22, { mode: 'sweepY', len: 5.4, speed: 1.2, amp: 1.0, phase: 2 });
      W.coinLine(0, 0.8, -10, 0, 0.8, -26, 8);
      W.enemy('spiky', 0, 0, -18, { a: [-1.4, -18], b: [1.4, -18], color: '#40e8ff' });
      W.island(9, -1, -17, 2.2, 'neon', { depth: 3 }); W.bot(9, -1, -17, { golden: true });
      W.island(0, 0, -33, 5, 'neon', { depth: 4 }); W.bot(-2.4, 0, -34.4, { color: '#ffd23f' }); W.spring(2, 0, -35, { power: 24, kind: 'pad' });
      W.piece(0, 9.6, -41); W.coinLine(1.6, 3.5, -37, 0.6, 8, -40, 3);
      W.island(0, 6, -44, 4, 'neon', { depth: 4 }); W.neonPillar(-3, 6, -44, '#40e8ff');
      W.box(0, 6, -53, 3, 10.4, 'neon', { h: 0.5 }); W.crackWall(0, 6, -50, 3.2, 2.8); W.toast(0, 6, -46.5, 3, 'turbo', { once: true });
      W.bot(0, 6, -55.2, { color: '#3fd0ff' });
      W.island(0, 6, -62, 4, 'neon', { depth: 4 }); W.crate(2, 6, -61, { coins: 6 }); W.enemy('crab', -1, 6, -63, { a: [-2.5, -63], b: [2.5, -63], color: '#ff4fd8' });
      W.mover(0, 8.5, -70, 3, 3, 'neon', { axis: 'y', amp: 2.5, speed: 0.7 });
      W.island(7, 9, -70, 2, 'neon', { depth: 3 }); W.bot(7, 9, -70.4, { color: '#ff7eb6' });
      W.mover(0, 11, -78, 3, 3, 'neon', { axis: 'x', amp: 3, speed: 0.7 });
      for (let i = 0; i < 3; i++) W.box(0, 11, -83 - i * 3.2, 2.6, 2.6, 'glass', { h: 0.4, crumble: true });
      W.coinLine(0, 11.8, -83, 0, 11.8, -89.4, 3);
      W.island(0, 10, -97, 5, 'neon', { depth: 4 }); W.checkpoint(1.6, 10, -93.3); W.checkpoint(1.6, 6, -59.3); W.enemy('hover', -1, 11.6, -97, { a: [-3, -97], b: [3, -97], color: '#ff8a3a' });
      W.island(-10, 12.2, -95, 2.5, 'neon', { depth: 3 }); W.bot(-10, 12.2, -95, { color: '#a18bff' }); W.chest(-10.6, 12.2, -96.2, { coins: 22 });
      W.neonBackdrop();
      W.toy(2.2, 0, -1, 'holo'); W.cable(2.5, 0, -31.5);
      // Åpen-verden-utvidelse + bossarena lenger ut
      const C = course(W, THEMES.NEONH, 105, { ext: true });
      C.at(0, 0, -33, 5).side('range', { dir: -1 });
      C.at(0, 10, -97, 5).hops(2, { rise: 0.6 }).plaza(8, { squad: 2, crates: 2 }).side('cove', { bot: 1, perch: 'chest' }).side('range', { via: 'bridge' }).bridge(10, { enemy: 'spiky' }).isle(6, { cp: 1 }).arena('beetle', { style: 'neon', pillar: PILLARS.neon, toast: 'boss' }).done();
    },
  },
];
export const WORLDS = [BASE[0], BASE[1], BASE[2], CORAL_LEVEL, BASE[3], ...NEW_LEVELS];
WORLDS.forEach((w, i) => { w.galaxy = Math.floor(i / 5); });
export const GALAXIES = [{ name: 'Soløya', ico: '🏝️' }, { name: 'Nordlys-kvadranten', ico: '❄️' }, { name: 'Ild & Godteri', ico: '🌋' }, { name: 'Stjerne-riket', ico: '🌟' }];

export const TOASTS = {
  grab: { touch: 'Trykk PLUKK OPP ✋ – Sparkbot løfter leken! Trykk KAST for å treffe fiender, kasser og blinker!', key: 'Trykk E for å plukke opp – E / F / Shift for å KASTE på fiender, kasser og blinker!' },
  move: { touch: 'Dra spaken for å gå – følg gnistene!', key: 'Gå med WASD / piltaster – følg gnistene!' },
  jump: { touch: 'Trykk HOPP for å hoppe!', key: 'Hopp med MELLOMROM!' },
  hover: { touch: 'Hopp – og HOLD HOPP i lufta for å sveve med jet-laseren!', key: 'Hopp – og HOLD MELLOMROM i lufta for å sveve!' },
  punch: { touch: 'Trykk SLAG – Sparkbot snurrer rundt og knuser kassa!', key: 'Trykk F (eller klikk) – Sparkbot snurrer rundt og knuser kassa!' },
  enemy: { touch: 'Hopp på boten – eller snurr-slå den med SLAG!', key: 'Hopp på boten – eller snurr-slå den med F!' },
  spring: { touch: 'Sprett høyt på soppen!', key: 'Sprett høyt på soppen!' },
  spinner: { touch: 'Hold balansen på tannhjulet!', key: 'Hold balansen på tannhjulet!' },
  turbo: { touch: 'Turbo-Rakett! Trykk ⚡ for å knuse den sprukne veggen!', key: 'Turbo-Rakett! Trykk E for å knuse den sprukne veggen!' },
  switch: { touch: 'SLAG bryteren for å starte heisen!', key: 'Slå bryteren (F) for å starte heisen!' },
  crumble: { touch: 'Krystallene smuldrer – løp fort over!', key: 'Krystallene smuldrer – løp fort over!' },
  laser: { touch: 'Hopp over laserstrålen!', key: 'Hopp over laserstrålen!' },
  magnet: { touch: 'Magnet-Puls! Trykk 🧲 for å bygge broen!', key: 'Magnet-Puls! Trykk E for å bygge broen!' },
  boost: { touch: 'Fartsplate! Hold SLAG inne for SUPERSPINN!', key: 'Fartsplate! Hold F inne for SUPERSPINN!' },
  boss2: { touch: 'Frost-Golemen venter oppe! Pass deg for frostbølgene – treff kjernen 3 ganger.', key: 'Frost-Golemen venter oppe! Pass deg for frostbølgene – treff kjernen 3 ganger.' },
  boss3: { touch: 'Vulkan-Mecha venter! Hopp over ildringene – treff kjernen 3 ganger.', key: 'Vulkan-Mecha venter! Hopp over ildringene – treff kjernen 3 ganger.' },
  boss4: { touch: 'FINALEN! Stjerne-Keiseren venter – hopp over laseren og treff kjernen 3 ganger!', key: 'FINALEN! Stjerne-Keiseren venter – hopp over laseren og treff kjernen 3 ganger!' },
  boss: { touch: 'Mecha-billen venter oppe! Treff den glødende kjernen 3 ganger.', key: 'Mecha-billen venter oppe! Treff den glødende kjernen 3 ganger.' },
};
