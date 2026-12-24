/* ───────── the bosses: the first after a minute of flying, then one every minute and a half (FIRST and GAP below) ─────────
   To take the whole feature out, set ON to false. To drop one boss, delete his entry in ROSTER.
   While a boss is here nothing else spawns. Each has his own way of being hurt:
     wolf    smash the golden balls so they fly back into him
     queen   dodge her dive, or meet it head-on with W
     chef    stand in the lane with no fire, then ram him with W while he is out of breath
     kraken  smash the golden tentacle
     saucer  stay clear of the lasers and smash the golden drones
   When the health is gone the boss falls towards the pig, who goes straight through. */
export const ON = true;
const FIRST = 60, GAP = 90, HP = 3, TIME = 60; // seconds of normal flying before the first boss of a run, seconds between bosses, hits each one takes, seconds before they give up

import * as T from 'three';
const TAU = Math.PI * 2, HALF = Math.PI / 2;

export function makeBoss(K) {
  const { KIND, SPEC, AI, SOLID, add, paint2, merge, M4, box, fracture, lit, flat, mPaint, scene, G, Snd, puffs, bits, sparks, coins, obs, rnd, pick, clamp, lerp, ss, damp, flash, ring, burst, shatter, gain, pop, spin, rush, hurt, shieldPop, tools } = K;
  if (!ON) return { on: false, update() { }, clear() { }, broke() { }, check() { } };
  const { hot } = tools, cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n), cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n), ball = (r, d = 2) => new T.IcosahedronGeometry(r, d), tor = (r, t, a = TAU) => new T.TorusGeometry(r, t, 8, 26, a);
  const mB = lit({ vertexColors: true, side: T.DoubleSide }, .5), mE = flat({ color: '#ffd23f' }), mP = flat({ color: '#2b2745' });
  const mesh = (geo, x = 0, y = 0, z = 0, m = mB) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); return o };
  function rig(geo, eyes, parts = [], scale = 1) { // body + moving parts + eyes that follow the pig
    const g = new T.Group(), P = []; g.add(new T.Mesh(geo, mB), ...parts);
    for (const [x, y, z, r, sx = 1.15, sy = .85] of eyes) { const e = mesh(ball(r), x, y, z, mE), p = mesh(ball(r * .4), x, y, z + r * .48, mP); e.scale.set(sx, sy, .5); p.x0 = x; g.add(e, p); P.push(p) }
    g.scale.setScalar(scale); g.visible = false; g.pupils = P; g.geo = geo; g.v = { bits: null }; scene.add(g); return g;
  }

  /* ── the wolf machine ── */
  const STEEL = '#5b6390', DARK = '#3b3f68', TRIM = '#ffb52e', RED = '#ea3546';
  const headG = merge([
    [box(10, 7.6, 7), STEEL, M4(0, 0, -1)], [box(8.4, 1, 6), '#737cae', M4(0, 4.1, -1)], [box(10.6, 1, 7.6), TRIM, M4(0, -2.4, -1)], [box(4.8, 2.6, 5), '#737cae', M4(0, -.7, 4)], [box(5.1, .5, 5.2), DARK, M4(0, .75, 4)], [ball(1.05), '#23233f', M4(0, .5, 6.7, 1.25, .85, .8), 'smooth'],
    ...[-1, 1].flatMap(s => [[cone(2.1, 4.6, 4), STEEL, M4(3.4 * s, 6, -1, 1, 1, .6, 0, Math.PI / 4, -.18 * s)], [cone(1.2, 3, 4), '#ff8fb0', M4(3.35 * s, 5.7, -.15, 1, 1, .5, 0, Math.PI / 4, -.18 * s)], [box(3.3, .8, .9), DARK, M4(2.5 * s, 2.75, 2.6, 1, 1, 1, 0, 0, .34 * s)], [box(3, 2.2, 3), DARK, M4(6.2 * s, -.4, -1.4)], [cyl(.45, .45, 5), '#aeb7dc', M4(8.6 * s, -.4, -1.4, 1, 1, 1, 0, 0, HALF)], [cyl(1.1, 1.1, 1.6), TRIM, M4(10.8 * s, .2, -1.4)], [cyl(1, 1.5, 2.6), DARK, M4(3 * s, -5, -2)], [cyl(1.2, .7, 1), hot('#ff8a1f', 2), M4(3 * s, -6.6, -2)]]),
    ...[-1, 0, 1].map(i => [cone(.5, 1.5, 4), '#fff8e6', M4(1.6 * i, -2.5, 6, 1, 1, 1, Math.PI)]), ...[-2, -1, 0, 1, 2].map(i => [cone(.55, 1.8, 6), '#dfe4f7', M4(2.1 * i, -3.5, 2.6, 1, 1, 1, HALF + .5)]), ...[-1, 1].flatMap(s => [-1, 0, 1].map(j => [ball(.28, 1), TRIM, M4(4.6 * s, 2.4 - j * 1.3 - 1.2, 2.55)])),
    [cyl(1.1, 1.3, 2.4), DARK, M4(-1.8, 5.2, -2.6)], [cyl(1.4, 1.4, .5), RED, M4(-1.8, 6.3, -2.6)],
  ]);
  const jawG = merge([[box(4.4, 1.1, 5), DARK, M4(0, -.5, 2.4)], [box(3.4, .3, 4), RED, M4(0, .1, 2.4)], ...[-1, 1].flatMap(s => [0, 1, 2].map(i => [cone(.38, 1.1, 4), '#fff8e6', M4(1.7 * s, .5, 1.6 + i * 1.4)]))]);
  const propG = merge([[box(6.6, .14, .7), '#ffd23f'], [box(.7, .14, 6.6), RED], [ball(.6, 1), '#fff']]);
  const jaw = mesh(jawG, 0, -2.1, 2.4), props = [-1, 1].map(s => mesh(propG, 10.8 * s, 1.3, -1.4));
  const wolf = rig(headG, [[-2.4, 1.5, 2.6, 1.05], [2.4, 1.5, 2.6, 1.05]], [jaw, ...props], .92);

  /* ── the queen wasp ── */
  const GOLD = '#ffc21f', PLUM = '#4a2a5e';
  const waspG = merge([[ball(3.1, 3), (x, y, z) => Math.sin(z * 2.1 + .6) > .1 ? GOLD : PLUM, M4(0, -3.9, -2.4, .95, .9, 1.45, -1.05), 'smooth'], [cone(.8, 3, 8), '#fff4d8', M4(0, -8.6, .2, 1, 1, 1, Math.PI - .5)], [ball(2.3), PLUM, M4(0, .1, -.6), 'smooth'], [ball(2.75, 3), GOLD, M4(0, .7, 2.3, 1.1, .95, .9), 'smooth'],
    ...[-1, 1].flatMap(s => [[box(2, .55, .6), PLUM, M4(1.35 * s, 2.35, 4.25, 1, 1, 1, 0, 0, .42 * s)], [cyl(.12, .16, 2.6, 6), PLUM, M4(1.3 * s, 3.9, 2.8, 1, 1, 1, .4, 0, -.45 * s)], [ball(.38, 1), '#ff7a2f', M4(1.95 * s, 5, 3.3)], [cone(.45, 1.5, 6), '#fff4d8', M4(.75 * s, -1.25, 4.4, 1, 1, 1, Math.PI, 0, .35 * s)], [ball(.55, 1), '#ff9ab0', M4(2.25 * s, .1, 4, 1, .7, .5)], ...[0, 1, 2].map(i => [cyl(.16, .12, 3, 6), PLUM, M4(1.9 * s, -2.6, .8 - i * 1.5, 1, 1, 1, .25 - i * .2, 0, .45 * s)])]),
    [cyl(1.5, 1.25, .8, 14), '#ffe05e', M4(0, 3.6, 1.7)], ...Array.from({ length: 5 }, (_, i) => [cone(.42, 1.2, 5), '#ffe05e', M4(Math.cos(i / 5 * TAU + .3) * 1.15, 4.5, 1.7 + Math.sin(i / 5 * TAU + .3) * 1.15)]), [ball(.34, 1), '#ea3546', M4(0, 3.65, 3.1)]]);
  const wWing = flat({ color: '#dff4ff', transparent: true, opacity: .85, side: T.DoubleSide, depthWrite: false }), wGeo = (() => { const g = new T.CircleGeometry(1, 22); g.scale(4.4, 1.9, 1); g.translate(4.4, 0, 0); g.rotateX(-.75); return g })();
  const wWings = [[1, 1, -.4], [-1, 1, -.4], [1, .72, -2], [-1, .72, -2]].map(([s, k, z]) => { const w = mesh(wGeo, 1.2 * s, 1.7, z, wWing); w.scale.set(s * k, k, k); w.s = s; return w });
  const queen = rig(waspG, [[-1.35, 1.2, 4.2, .95], [1.35, 1.2, 4.2, .95]], wWings, 1.18);

  /* ── the grill chef ── */
  const CHAR = '#3f3a55', chefG = merge([[new T.SphereGeometry(4.6, 24, 10, 0, TAU, 0, HALF), '#e8433f', M4(0, .4, 0, 1.05, .95, 1), 'smooth'], [new T.SphereGeometry(4.6, 24, 10, 0, TAU, HALF, HALF), CHAR, M4(0, -.9, 0, 1.05, .8, 1), 'smooth'], [cyl(4.95, 4.95, .6, 26), '#cfd6ee', M4(0, .2, 0)], [cyl(4.7, 4.7, .8, 26), hot('#ff8a1f', 1.9), M4(0, -.5, 0)], [cyl(4.95, 4.8, .5, 26), '#8d97bd', M4(0, -1.1, 0)],
    [cyl(2.5, 2.3, 2, 18), '#ffffff', M4(0, 5.4, 0)], ...Array.from({ length: 7 }, (_, i) => [ball(1.5), '#ffffff', M4(Math.cos(i / 7 * TAU) * 1.8, 7.1, Math.sin(i / 7 * TAU) * 1.8), 'smooth']), [ball(1.9), '#ffffff', M4(0, 7.7, 0), 'smooth'],
    ...[-1, 1].flatMap(s => [[ball(1), '#5a3322', M4(1 * s, 1.15, 4.7, 1.35, .6, .6, 0, 0, -.28 * s), 'smooth'], [cone(.45, 1.6, 6), '#5a3322', M4(2.5 * s, 1.55, 4.3, 1, 1, .7, 0, 0, -1.1 * s)], [box(2.1, .5, .5), '#5a3322', M4(1.5 * s, 3.9, 3.35, 1, 1, 1, -.4, 0, .36 * s)], [cyl(.4, .4, 4), '#8d97bd', M4(6 * s, -.6, 0, 1, 1, 1, 0, 0, HALF + .3 * s)], [cyl(.35, .5, 3.4), '#8d97bd', M4(2.4 * s, -5.4, 0, 1, 1, 1, 0, 0, .2 * s)], [cyl(.9, .55, .9), hot('#ff8a1f', 1.8), M4(2.75 * s, -7.3, 0)]]), [ball(.75), '#ffb39a', M4(0, 1.95, 4.75), 'smooth']]);
  const panG = merge([[cyl(2.5, 2.1, .7, 22), CHAR, M4(0, 0, 0, 1, 1, 1, HALF)], [cyl(2.1, 2.1, .74, 22), '#5f5a7d', M4(0, 0, .05, 1, 1, 1, HALF)], [box(.6, 3.4, .45), '#b9744a', M4(0, -3.8, 0)], [ball(1.1), '#ffffff', M4(.2, .1, .5, 1.2, 1, .2), 'smooth'], [ball(.5), '#ffc21f', M4(.3, .2, .7, 1, 1, .6), 'smooth']]), turnG = merge([[box(2.6, 2.9, .22), '#cfd6ee', M4(0, 1.4, 0)], ...[-1, 0, 1].map(i => [box(.3, 1.8, .26), CHAR, M4(i * .75, 1.5, 0)]), [box(.45, 4.2, .35), '#8d97bd', M4(0, -2, 0)]]);
  const pan = mesh(panG, -8.3, 1.8, .6), turner = mesh(turnG, 8.3, 1.4, .6), chef = rig(chefG, [[-1.5, 2.75, 3.9, .85], [1.5, 2.75, 3.9, .85]], [pan, turner], 1);

  /* ── the sky kraken ── */
  const SKIN = '#7a55d8', SKIN2 = '#a07cf0', krakG = merge([[ball(4.7, 3), (x, y, z) => Math.sin(x * 1.7 + y) * Math.sin(y * 1.5 + z * 1.2) > .5 ? SKIN2 : SKIN, M4(0, 2.4, -1, 1, 1.18, .95), 'smooth'], [ball(3.6), SKIN, M4(0, -1.7, .2, 1.15, .75, 1), 'smooth'], [ball(1.15), '#ff9ab8', M4(0, -1.4, 3.6, 1.5, .8, .5), 'smooth'], [ball(.75), '#43245e', M4(0, -1.4, 4.05, 1.5, .8, .5), 'smooth'],
    ...[-1, 1].flatMap(s => [[box(2.5, .7, .8), '#5a3bb0', M4(1.9 * s, 2.55, 3.2, 1, 1, 1, 0, 0, .36 * s)], [ball(.7, 1), '#ff9ab8', M4(3.2 * s, -.7, 2.7, 1, .65, .5)]]), ...[[-2.4, 5.6, 2], [2.6, 6, 1.4], [.3, 7.4, 1.1], [-3.4, 3.6, 2.1]].map(([x, y, z]) => [ball(.55, 1), '#ffd98a', M4(x, y, z)])]);
  const limb = merge(Array.from({ length: 8 }, (_, i) => [ball(1.05 - i * .1, 1), i % 2 ? SKIN : SKIN2, M4(Math.sin(i * .5) * .9, -i * 1.15, Math.sin(i * .7) * .7), 'smooth'])), limbs = Array.from({ length: 6 }, (_, i) => { const m = mesh(limb, (i - 2.5) * 1.5, -3, i % 2 ? .8 : -.6); m.i = i; return m });
  const kraken = rig(krakG, [[-1.85, 1.15, 3.1, 1.15, 1, 1], [1.85, 1.15, 3.1, 1.15, 1, 1]], limbs, 1);
  const arm = (a, b, cup) => { const L = [], B = []; for (let i = 0; i < 9; i++) { const r = 1.25 + i * .12, y = 5.6 - i * 1.35; L.push([ball(r, 1), i % 2 ? a : b, M4(Math.sin(i * .55) * 1, y, 0), 'smooth'], [ball(r * .42, 1), cup, M4(Math.sin(i * .55) * 1, y, r * .82, 1, 1, .5)]) } L.push([ball(.9), b, M4(-.5, 6.9, 0), 'smooth']); for (let i = 0; i < 14; i++) B.push([ball(2.4 + i * .08, 1), i % 2 ? a : b, M4(Math.sin(i * .5 + 5) * .9, -7.4 - i * 2.9, 0, 1, .9, 1), 'smooth']); return Object.assign(paint2(merge(L), b, 11, .3), { base: merge(B) }) };
  KIND.arm = [arm(SKIN, SKIN2, '#ffc4e0')]; KIND.armg = [arm('#ffb21f', '#ffd75a', '#fff4d8')]; SPEC.arm = SPEC.armg = { hit: [[0, 0, 1.55]] }; SOLID.push('arm', 'armg');
  AI.arm = (o, dt) => { o.vz = 40 + G.spd * .18 - G.spd; const k = ss(-112, -62, o.z); o.x = o.cx; o.y = -60 * (1 - k) ** 2; o.roll = Math.sin(o.t * 3) * .1 * k; if (k > 0 && k < .6 && Math.random() < dt * 30) puffs.add({ x: o.x + rnd(-3, 3), y: -44, z: o.z, vy: rnd(8, 20), vz: G.spd, g: 16, l: 1, s: rnd(1.4, 2.8), grow: 1, c: pick(['#fff', '#d9ccff']) }) };

  /* ── the saucer ── */
  const saucG = merge([[new T.SphereGeometry(7.4, 30, 12), '#c9d3ee', M4(0, 0, 0, 1, .27, 1), 'smooth'], [cyl(7.5, 7.5, .5, 30), '#7a4ff0', M4(0, 0, 0)], [cyl(3.4, 5.2, 1.2, 24), '#8d97bd', M4(0, 1.8, 0)], [new T.SphereGeometry(3.5, 22, 10, 0, TAU, 0, HALF), '#7fe8d0', M4(0, 2.2, 0, 1, 1.05, 1), 'smooth'], [ball(.7), '#ff8fb8', M4(0, 3.7, 3.35, 1.3, .9, .5), 'smooth'], ...[-1, 1].flatMap(s => [[ball(.16, 1), '#8a3560', M4(.27 * s, 3.7, 3.72)], [cone(.8, 1.7, 4), '#5fcfb5', M4(2 * s, 5.6, .4, 1, 1, .5, 0, 0, -.5 * s)], [box(1.6, .42, .5), '#3a8f80', M4(1.35 * s, 5.35, 2.35, 1, 1, 1, -.5, 0, .34 * s)]]),
    ...Array.from({ length: 12 }, (_, i) => [ball(.5, 1), hot(['#ffd23f', '#ff6b9a', '#6fe8ff'][i % 3], 1.7), M4(Math.cos(i / 12 * TAU) * 6.6, .75, Math.sin(i / 12 * TAU) * 6.6)]), [cyl(1.8, 2.6, 1.3, 18), '#5f6fae', M4(0, -2.1, 0)], [cyl(1.5, 1.2, .5, 18), hot('#6fe8ff', 1.8), M4(0, -2.9, 0)]]);
  const saucer = rig(saucG, [[-1.3, 4.45, 2.95, .78], [1.3, 4.45, 2.95, .78]], [], 1.25);
  KIND.drone = [paint2(merge([[ball(1.15), GOLD, null, 'smooth'], [tor(1.6, .3), '#fff4d8', M4(0, 0, 0, 1, 1, 1, HALF)], [ball(.5), hot('#ff6b9a', 1.7), M4(0, 0, .95)], ...[-1, 1].map(s => [cone(.3, 1.1, 5), '#ff7a2f', M4(.6 * s, 1.35, 0, 1, 1, 1, 0, 0, -.4 * s)])]), GOLD, 9, .25)]; SPEC.drone = { hit: [[0, 0, 1.5]] };
  AI.drone = (o, dt) => { o.vz = 25 + G.spd * .22 - G.spd; const k = ss(-34, -22, o.z); o.x = lerp(o.sx, clamp(o.cx + Math.sin(o.t * 2.4) * 2.6, -8.4, 8.4), k); o.y = lerp(o.sy, 0, k); o.yaw = Math.sin(o.t * 4) * .4; if (Math.random() < dt * 24) sparks.add({ x: o.x, y: o.y, z: o.z - 1, vz: -10, drag: 2, l: .35, s: 1, sz: 1.2, aim: 1, c: '#ffe08a' }) };

  /* ── what they send at you ── a golden thing is always one to smash */
  KIND.ball = [paint2(merge([[ball(1.35, 2), '#ffc21f', null, 'smooth'], [new T.TorusGeometry(1.36, .2, 6, 22), '#fff4d8', M4(0, 0, 0)], [new T.TorusGeometry(1.36, .2, 6, 22), '#fff4d8', M4(0, 0, 0, 1, 1, 1, HALF)], ...Array.from({ length: 6 }, (_, i) => [cone(.32, .7, 5), '#ff7a2f', M4(Math.cos(i / 6 * TAU + .5) * 1.5, Math.sin(i / 6 * TAU + .5) * 1.5, 0, 1, 1, 1, 0, 0, i / 6 * TAU + .5 - HALF)])]), '#ffc21f', 9, .3)];
  SPEC.ball = { hit: [[0, 0, 1.45]] };
  const fly = (o, dt) => { // his throws close in at the same pace however fast the pig is going
    o.vz = o.v + G.spd * .28 - G.spd; o.p = clamp((o.z - o.z0) / (-13 - o.z0), 0, 1); const e = 1 - (1 - o.p) ** 2; o.bx = lerp(o.sx, o.tx, e); o.by = lerp(o.sy, 0, o.p) + Math.sin(o.p * Math.PI) * 3;
  };
  AI.ball = (o, dt) => { fly(o, dt); o.x = o.bx; o.y = o.p < 1 ? o.by : 0; o.roll = o.t * 4; o.pitch = o.t * 2; if (Math.random() < dt * 40) sparks.add({ x: o.x + rnd(-1, 1), y: o.y + rnd(-1, 1), z: o.z - 1, vz: -14, drag: 2, l: .35, s: 1, sz: 1.4, sx: 1.6, aim: 1, c: '#ffd23f' }) };
  const plainBomb = AI.bomb; AI.toss = (o, dt) => { o.cx = 0; plainBomb(o); fly(o, dt); o.x = o.bx; if (o.p < 1) o.y = o.by };

  KIND.bee = [paint2(merge([[ball(.72), (x, y, z) => Math.sin(z * 7) > 0 ? GOLD : PLUM, M4(0, 0, 0, 1, .95, 1.35), 'smooth'], [cone(.2, .6, 5), '#fff4d8', M4(0, 0, -1.2, 1, 1, 1, -HALF)], ...[-1, 1].flatMap(s => [[ball(.26, 1), '#fff', M4(.32 * s, .2, .82)], [ball(.13, 1), '#2b2745', M4(.32 * s, .2, 1.03)], [box(1.2, .05, .55), '#e6f6ff', M4(.95 * s, .62, -.1, 1, 1, 1, 0, 0, .4 * s)]])]), GOLD, 4, .1)]; SPEC.bee = { hit: [[0, 0, .75]] };
  AI.bee = o => { o.vz = 30 + G.spd * .25 - G.spd; o.x = o.cx + Math.sin(o.t * 2.2) * 1.3; o.y = lerp(3, 0, ss(-40, -18, o.z)) + Math.sin(o.t * 9) * .15 };
  KIND.ram = [paint2(merge([[box(.01, .01, .01), GOLD]]), GOLD, 0)]; SPEC.ram = { hit: [[-1.3, 0, 2.2], [1.3, 0, 2.2]] }; AI.ram = o => { o.x = B.x; o.y = 0; o.z = B.z + 2.4; o.nd = 1; if (!B.ram) o.z = 99 }; AI.none = () => { };

  /* glowing strips on the flight path: a blinking one warns, a solid one hurts */
  const soft = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 64; c.height = 64; for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const u = 1 - Math.abs(i - 31.5) / 32, v = 1 - Math.abs(j - 31.5) / 32; x.fillStyle = `rgba(255,255,255,${Math.min(1, u * 3.2) * Math.min(1, v * 5)})`; x.fillRect(i, j, 1, 1) } return new T.CanvasTexture(c) })();
  const strips = Array.from({ length: 3 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 20), flat({ map: soft, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -HALF; m.visible = false; scene.add(m); return m });
  const beams = [0, 1].map(() => { const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 14, 20, true), flat({ color: '#6fe8ff', transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })), c = new T.Mesh(new T.CylinderGeometry(.3, .3, 1, 10, 20, true), flat({ color: '#e6fbff', transparent: true, opacity: .8, depthWrite: false })); m.rotation.x = HALF; m.add(c); m.visible = false; scene.add(m); return m });
  function strip(i, x, w, c, a) { const m = strips[i]; m.visible = true; m.position.set(x, -.95, B.z / 2 + 5); m.scale.set(w, -B.z + 10, 1); m.material.color.set(c); m.material.opacity = a }
  /* the grill's fire: a bed of licking flames that rolls out from the chef */
  const flameG = (() => { // a teardrop with a curled tip, pale at the root and red at the top
    const g = new T.LatheGeometry([[0, 0], [.5, .06], [.72, .35], [.7, .7], [.52, 1.15], [.3, 1.65], [.12, 2.1], [0, 2.4]].map(([x, y]) => new T.Vector2(x, y)), 9), a = g.attributes.position, col = [], stops = [[0, '#fff0a0', 1.25], [.3, '#ffc928', 1.25], [.62, '#ff7a1c', 1.3], [1, '#f0321e', 1.15]].map(([k, c, h]) => [k, new T.Color(c).multiplyScalar(h)]), c = new T.Color();
    for (let i = 0; i < a.count; i++) { const y = a.getY(i), k = y / 2.4; a.setX(i, a.getX(i) + Math.sin(k * 2.6) * k * .38); let j = 1; while (j < 3 && k > stops[j][0]) j++; const [p, q] = [stops[j - 1], stops[j]]; c.lerpColors(p[1], q[1], (k - p[0]) / (q[0] - p[0])); col.push(c.r, c.g, c.b) }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g;
  })();
  const ROWS = 26, flames = new T.InstancedMesh(flameG, flat({ vertexColors: true }), ROWS * 3 * 2), fm = new T.Object3D(); flames.frustumCulled = false; flames.visible = false; scene.add(flames);
  const jit = Array.from({ length: ROWS * 3 }, () => [rnd(-.45, .45), rnd(-.7, .7), rnd(TAU), rnd(.75, 1.2)]);
  function blaze(lanes, t, left) { // t = seconds since it lit, left = seconds until it dies
    const L = -B.z + 8, gap = L / ROWS; let n = 0; flames.visible = true;
    for (const x of lanes) for (let i = 0; i < ROWS; i++) for (let j = 0; j < 3; j++) {
      const [a, b, ph, big] = jit[i * 3 + j], z = 6 - (((i + .5) * gap - G.t * 9 % L + L) % L), far = (z - B.z) / L, k = clamp((t - far * .22) / .16, 0, 1) * clamp(left / .16, 0, 1); const near = clamp((6 - z) / 4, .01, 1) * clamp((z - B.z) / 4, .01, 1), w = G.t * 9 + ph;
      fm.position.set(x + (j - 1) * 1.75 + a, -1.15, z + b); fm.rotation.set(Math.sin(w * .7) * .16 - .12, ph + Math.sin(w * .5) * .5, Math.sin(w) * .14); const s = big * (j === 1 ? 1.12 : .88) * near; fm.scale.set(s * (1 + Math.sin(w * 1.7) * .1), s * k * (1 + Math.sin(w * 1.3) * .24), s); if (k < .02) fm.scale.setScalar(.0001); fm.updateMatrix(); flames.setMatrixAt(n++, fm.matrix);
    }
    flames.count = n; flames.instanceMatrix.needsUpdate = true;
  }
  const dark = () => { flames.visible = false; strips.forEach(m => m.visible = false); beams.forEach(m => m.visible = false) };
  function burn(x, w) { // fire and lasers: boosting or a shield gets you through
    if (G.mode !== 'play' || G.god || rush() || G.boost > 0 || G.grace > 0 || G.inv > 0 || Math.abs(G.px - x) > w) return; if (G.fx.shield) return shieldPop(); hurt(add('ram', { ai: 'none', x: G.px, z: 0 }));
  }
  const ink = document.createElement('div'); ink.id = 'ink'; ink.setAttribute('aria-hidden', 'true');

  /* health bar */
  const css = document.createElement('style'); css.textContent = `#boss{position:absolute;top:calc(34px + clamp(44px,8vw,68px));left:50%;transform:translateX(-50%) scale(0);display:flex;align-items:center;gap:9px;transition:transform .35s cubic-bezier(.3,1.7,.5,1)}#boss.on{transform:translateX(-50%)}#boss svg{width:38px;height:38px;fill:#ff4d5e;stroke:var(--plum);stroke-width:2;stroke-linejoin:round}#boss div{display:flex;gap:5px;padding:5px;border-radius:14px;background:var(--plum)}#boss i{width:34px;height:15px;border-radius:9px;background:#6b4a90;transition:background .2s}#boss i.up{background:#ff4d5e}.fight #combo{top:auto;bottom:150px}@media(orientation:portrait){#boss i{width:26px}}@media(orientation:landscape) and (min-width:900px){#boss i{width:19px}#boss{top:32px;left:calc(50% + 145px);transform:scale(0);transform-origin:0 50%}#boss.on{transform:none}}
#ink{position:absolute;inset:0;overflow:hidden;pointer-events:none}#ink b{position:absolute;border-radius:48% 52% 55% 45%/52% 46% 54% 48%;background:#35205a;opacity:.9;animation:ink 2.8s ease-in forwards}@keyframes ink{0%{scale:0}7%{scale:1.15}12%{scale:1}60%{opacity:.88;translate:0 6%}100%{opacity:0;translate:0 30%;scale:.9 1.25}}`; document.head.append(css);
  const bar = document.createElement('div'); bar.id = 'boss'; bar.setAttribute('role', 'img'); bar.innerHTML = '<svg viewBox="0 0 24 24"><path/></svg><div></div>'; document.getElementById('hud').prepend(ink); document.getElementById('hud').append(bar);
  const showHp = () => { bar.firstChild.firstChild.setAttribute('d', B.who.icon); bar.lastChild.replaceChildren(...Array.from({ length: B.max }, (_, i) => { const e = document.createElement('i'); if (i < B.hp) e.className = 'up'; return e })); bar.setAttribute('aria-label', `Boss health ${B.hp} of ${B.max}`) };
  const hud = v => { bar.classList.toggle('on', v); document.getElementById('hud').classList.toggle('fight', v) };
  function splat() { for (let i = 0; i < 6; i++) { const e = document.createElement('b'), s = rnd(13, 25); e.style.cssText = `width:${s}vmax;height:${s * rnd(.75, 1)}vmax;left:${[2, 70, 38, 12, 78, 52][i] + rnd(-6, 6)}%;top:${[8, 4, 16, 46, 42, 30][i] + rnd(-5, 5)}%;animation-delay:${i * .05}s`; e.onanimationend = () => e.remove(); ink.append(e) } }

  const B = { on: false, who: null, state: '', t: 0, hp: 0, max: 0, n: 0, calm: FIRST, x: 0, y: 0, z: 0, atk: 0, jaw: 0, hurt: 0, lean: 0, gust: 0, dir: 1, last: '', act: null, at: 0, ram: false, roll: 0, yaw: 0, tired: false }, shots = [], later = [];
  const HOME = -36; let UP = 1.2; const after = (t, f) => later.push({ t, f }), mine = (k, o) => add(k, { boss: 1, ...o });
  const mouth = () => [B.x, B.y - 1.6, B.z + 5];
  function throwIt(k, tx, v = 27) { const [x, y, z] = mouth(); mine(k, { ai: k === 'ball' ? 'ball' : 'toss', x, y, z, sx: x, sy: y, z0: z, tx: clamp(tx, -8.4, 8.4), bx: x, by: y, v: v + Math.min(9, B.n * 2), cx: 0 }); B.jaw = 1; B.lean = -1; puffs.add({ x, y, z, vz: G.spd + 8, l: .4, s: 1.6, grow: 1, c: '#fff' }); Snd.huff(.12) }
  const act = f => { B.act = f; B.at = 0 }, rage = () => 1 - B.hp / B.max;
  const goHome = (dt, k = 3) => { B.x = damp(B.x, 0, 2, dt); B.y = damp(B.y, UP, k, dt); B.z = damp(B.z, HOME, k, dt); return Math.abs(B.z - HOME) < 1.5 };
  function ramOn() { B.ram = true; mine('ram', { ai: 'ram', x: B.x, z: B.z }) }
  function recoil() { B.ram = false; B.tired = false; strips.forEach(m => m.visible = false); act(dt => { B.roll = Math.sin(Math.min(1, B.at / .8) * Math.PI) * 1.2; B.z = damp(B.z, HOME, 6, dt); B.y = lerp(.4, UP, ss(0, .8, B.at)) + Math.sin(Math.min(1, B.at / .8) * Math.PI) * 4; return B.at > 1 }) }

  /* every boss: icon, colours, how high it hovers, most health, its moves (each returns seconds until the next one) and how it is animated */
  const ROSTER = [
    { id: 'wolf', g: wolf, cap: 6, up: [.9, 3.4], pal: [STEEL, '#737cae', TRIM, RED], icon: 'M2 1l6 5h8l6-5v11l-5 5-5 6-5-6-5-5z', cry() { Snd.howl(); Snd.roar() }, first: ['lob'], moves: ['lob', 'mix', 'fan'], angry: ['chase', 'huff'],
      lob() { throwIt('ball', G.px); return 2.1 },
      mix() { const s = pick([-1, 1]); throwIt('bomb', G.px); after(.3, () => throwIt('ball', G.px + s * 5.5 * (Math.abs(G.px + s * 5.5) > 8.4 ? -1 : 1))); return 2.4 },
      fan() { const gold = pick([0, 1, 2]), c = rnd(-1, 1); for (let i = 0; i < 3; i++) throwIt(i === gold ? 'ball' : 'bomb', c + (i - 1) * 6.4); return 2.6 },
      chase() { for (let i = 0; i < 3; i++) after(i * .55, () => throwIt('bomb', G.px)); after(1.75, () => throwIt('ball', G.px)); return 3.9 },
      huff() { B.gust = 2.5; B.dir = G.px > 0 ? 1 : -1; Snd.huff(.7); after(.7, () => Snd.blow(1.6)); after(1.5, () => throwIt('bomb', B.dir * 7.6)); after(2.2, () => throwIt('ball', -B.dir * rnd(0, 4))); return 4.2 },
      anim(dt, ko) { jaw.rotation.x = .12 + Math.min(1, B.jaw * 1.6) * .55; props.forEach((p, i) => p.rotation.y += dt * (i ? -1 : 1) * (ko ? 6 : 24)) } },

    { id: 'queen', g: queen, cap: 4, up: [1.6, 4], pal: [GOLD, PLUM, '#fff4d8', '#ff7a2f'], icon: 'M3 3l4 5 5-7 5 7 4-5v9q0 9-9 11Q3 21 3 12z', cry() { Snd.warp(); Snd.roar() }, first: ['dive'], moves: ['dive', 'swarm', 'dive'], angry: ['double'],
      dive() { let locked = 0, home = 0; act(dt => { // line up, hold, dive, come round again
        const T1 = lerp(1.25, .95, rage()), t = B.at; if (t < T1) { B.x = damp(B.x, clamp(G.px, -8, 8), 7, dt); B.y = damp(B.y, .4, 4, dt); B.z = damp(B.z, HOME, 4, dt); strip(0, B.x, 4.6, '#ff4d5e', .22 + .2 * Math.sin(t * 22)); return }
        if (t < T1 + .42) { if (!locked) { locked = 1; Snd.beep() } B.z -= dt * 9; strip(0, B.x, 4.6, '#ff4d5e', .62); return } if (locked === 1) { locked = 2; ramOn(); Snd.near(); Snd.boost() }
        if (!home) { B.z += dt * (76 + G.spd * .25); B.pitch = .12; strips[0].visible = false; for (let i = 0; i < 2; i++) puffs.add({ x: B.x + rnd(-2, 2), y: B.y + rnd(-1, 1), z: B.z - 6, vz: -20, l: .4, s: rnd(.6, 1.2), grow: 1, c: '#fff' }); if (B.z > 13) { home = 1; B.ram = false; B.y = 15; B.at = 90 } return }
        B.y = lerp(15, UP, ss(90.3, 91.3, B.at)); B.z = lerp(18, HOME, ss(90, 91.2, B.at)); B.x = damp(B.x, 0, 2, dt); return B.at > 91.3 }); return .7 },
      swarm() { const gap = Math.floor(rnd(5)); B.lean = -1; Snd.warp(); for (let r = 0; r < (rage() > .5 ? 2 : 1); r++) for (let i = 0; i < 5; i++) if (i !== (gap + r * 2) % 5) mine('bee', { ai: 'bee', cx: (i - 2) * 3.7, t: r, z: B.z + 3 - r * 17 - Math.abs(i - 2) * 1.4 }); return 2.5 },
      double() { this.dive(); const one = B.act; act(dt => { if (one(dt)) { ROSTER.find(b => b.id === 'queen').dive(); } }); return .9 },
      anim(dt) { wWings.forEach((w, i) => { w.rotation.z = w.s * (.25 + Math.sin(G.t * 42 + (i > 1)) * .5) }) } },

    { id: 'chef', g: chef, cap: 4, up: [.9, 3.2], pal: ['#e8433f', CHAR, '#ffffff', '#cfd6ee'], icon: 'M6 12a5 5 0 0 1 0-10 6 5 0 0 1 12 0 5 5 0 0 1 0 10v10H6z', cry() { Snd.boom(); Snd.creak() }, first: ['grill'], moves: ['grill', 'fling', 'grill'], angry: ['grill'],
      grill() { const N = rage() > .45 ? 3 : 2, seq = []; let last = -9; for (let i = 0; i < N; i++) { let s; do s = Math.floor(rnd(3)); while (s === last); seq.push(last = s) } let lit = -1;
        act(dt => { const D = lerp(2.05, 1.7, rage()), i = Math.floor(B.at / D), t = B.at - i * D; B.x = damp(B.x, 0, 3, dt); B.y = UP + Math.sin(B.t * 2) * .3; if (i >= N) { dark(); const s = ROSTER.find(b => b.id === 'chef'); s.puffed(); return } // two lanes catch fire, one stays safe
          const hotL = [0, 1, 2].filter(l => l !== seq[i]), burnT = t > D * .5 && t < D * .94; strips[2].visible = false; if (burnT) blaze(hotL.map(l => (l - 1) * 6.1), t - D * .5, D * .94 - t); else flames.visible = false; hotL.forEach((l, j) => { const x = (l - 1) * 6.1; if (t > D * .94) strips[j].visible = false; else strip(j, x, 5.4, burnT ? '#ff5a1a' : '#ff4d5e', burnT ? .5 : .2 + .2 * Math.sin(t * 24));
            if (burnT) { if (t > D * .5 + .25) burn(x, 2.75); if (Math.random() < dt * 45) bits.add({ x: x + rnd(-2.4, 2.4), y: rnd(0, 1.4), z: rnd(B.z + 4, -4), vx: rnd(-2, 2), vy: rnd(5, 11), vz: 8, drag: .8, l: rnd(.4, .8), s: rnd(.1, .24), w: rnd(-9, 9), c: pick(FIRE) }) } });
          if (burnT && lit !== i) { lit = i; Snd.cannon(); G.trauma = Math.max(G.trauma, .45); B.lean = 1 } }); return .8 },
      puffed() { const x = clamp(B.x + rnd(-5, 5), -5.5, 5.5); B.tired = true; Snd.creak(); let on = 0; act(dt => { // out of breath and close enough to ram
        const go = G.boost > 0 && Math.abs(G.px - B.x) < 4.4 || rush(); B.x = damp(B.x, x, 4, dt); B.y = damp(B.y, .2, 4, dt); B.z = damp(B.z, go ? -1 : -13, go ? 13 : 3.5, dt); if (!on && B.at > .5) { on = 1; ramOn() } if (Math.random() < dt * 26) puffs.add({ x: B.x + rnd(-3, 3), y: B.y + 5, z: B.z, vy: 9, vz: G.spd * .5, l: .7, s: rnd(.7, 1.5), grow: 1, c: '#fff' }); const a = B.at * 5; if (Math.random() < dt * 30) sparks.add({ x: B.x + Math.cos(a) * 4, y: B.y + 9.5, z: B.z + Math.sin(a) * 3, own: 1, l: .4, s: 1.8, sz: .8, c: '#ffd23f' });
        if (B.at > 3.6) { B.ram = false; B.tired = false; act(dt => goHome(dt)) } }) },
      fling() { const c = rnd(-1.5, 1.5); for (let i = 0; i < 3; i++) after(i * .5, () => { throwIt('bomb', i === 1 ? G.px : c + (i - 1) * 6.2, 30) }); return 2.5 },
      anim(dt) { const f = Math.sin(B.t * 3); pan.rotation.set(-.2 + B.lean * .5, .25, .25 + f * .12); turner.rotation.set(-.2 + B.lean * .5, -.25, -.25 + f * .12); pan.position.y = 1.8 + f * .3 - B.tired * 2; turner.position.y = 1.4 - f * .3 - B.tired * 2 } },

    { id: 'kraken', g: kraken, cap: 5, up: [.6, 2.8], pal: [SKIN, SKIN2, '#ff9ab8', '#ffd98a'], icon: 'M3 9a9 8 0 0 1 18 0v6l2 7-5-3-2 4-4-4-4 4-2-4-5 3 2-7z', cry() { Snd.roar(); Snd.warp() }, first: ['three'], moves: ['three', 'row', 'ink'], angry: ['row', 'ink'],
      reach(cx, gold, d = 0) { mine(gold ? 'armg' : 'arm', { ai: 'arm', cx: clamp(cx, -8, 8), z: -118 - d }) },
      three() { const g = pick([0, 1, 2]), c = rnd(-.8, .8); for (let i = 0; i < 3; i++) this.reach(c + (i - 1) * 6.3, i === g); Snd.creak(); return 2.7 },
      row() { const s = pick([-1, 1]); for (let i = 0; i < 4; i++) this.reach(s * (i % 2 ? -1 : 1) * rnd(3, 5.5), i === 3, i * 23); Snd.creak(); return 4 },
      ink() { B.lean = -1; Snd.pop(); const [x, y, z] = mouth(); for (let i = 0; i < 14; i++) puffs.add({ x, y, z, vx: rnd(-9, 9), vy: rnd(-3, 9), vz: G.spd + 60, own: 1, drag: .4, l: .6, s: rnd(1, 2.2), grow: 1, c: pick(['#35205a', '#4a2f7a']) }); after(.45, splat); after(.7, () => { const c = pick([-1, 1]) * 4.2; this.reach(c, 1); this.reach(-c, 0) }); return 3.6 },
      anim(dt) { limbs.forEach(m => { m.rotation.set(Math.sin(B.t * 2.2 + m.i) * .25 - .15, 0, (m.i - 2.5) * .2 + Math.sin(B.t * 1.8 + m.i * 1.3) * .22) }) } },

    { id: 'saucer', g: saucer, cap: 5, up: [.4, 3], pal: ['#c9d3ee', '#7a4ff0', '#7fe8d0', '#ff8fb8'], icon: 'M6 10a6 7 0 0 1 12 0q5 1 5 4 0 4-11 4T1 14q0-3 5-4zM8 20l-2 3M12 20v3M16 20l2 3', cry() { Snd.warp(); Snd.shield(); Snd.roar() }, first: ['drone'], moves: ['drone', 'laser', 'pair'], angry: ['laser', 'both'],
      send(cx, t = rnd(TAU)) { mine('drone', { ai: 'drone', cx, sx: B.x, sy: B.y - 2, x: B.x, z: B.z + 4, t }); Snd.warp(); B.lean = -1 },
      drone() { this.send(clamp(G.px, -5, 5)); return 2.5 },
      pair() { this.send(-4.4, 0); after(.5, () => throwIt('bomb', G.px)); after(.9, () => this.send(4.4, 2)); return 3.4 },
      laser(more) { const s = pick([-1, 1]), c0 = clamp(G.px, -4, 4), W = lerp(4.5, 3.9, rage()); let on = 0; act(dt => { // two beams slide sideways: move with the gap
        const t = B.at, live = t > 1, m = Math.max(0, t - 1), c = lerp(c0, 0, ss(0, 1.2, m)) + s * Math.sin(m * 1.7) * 4 * ss(0, .8, m); B.x = damp(B.x, c, 5, dt); B.y = UP + Math.sin(B.t * 1.7) * .4; if (live && !on) { on = 1; Snd.blast(); G.trauma = Math.max(G.trauma, .4) } if (t > 3.9) { dark(); return true }
        [-1, 1].forEach((k, i) => { const x = c + k * W, b = beams[i]; strip(i, x, live ? 2.6 : 1.8, live ? '#6fe8ff' : '#ff4d5e', live ? .4 : .25 + .2 * Math.sin(t * 24)); b.visible = live; if (live) { b.position.set(x, .1, B.z / 2 + 5); const q = .95 + Math.sin(G.t * 60) * .12; b.scale.set(q, -B.z + 10, q); burn(x, 1.35); if (Math.random() < dt * 40) sparks.add({ x, y: .1, z: rnd(-20, 2), vx: rnd(-9, 9), vy: rnd(0, 10), l: .3, s: 1, sz: 1, aim: 1, c: '#bff6ff' }) } }) }); return more ? 0 : .6 },
      both() { this.laser(); after(1.4, () => this.send(0, 0)); return .8 },
      anim(dt, ko) { saucer.rotation.y += Math.sin(B.t * 1.1) * .12 } },
  ];
  const FIRE = [hot('#ffd23f', 1.5), hot('#ff8a1f', 1.7), hot('#ff5a1a', 1.7)];

  /* the order carries on from run to run, so the next boss is always a different one */
  let turn = 0; try { const v = localStorage.getItem('fp-boss'); turn = v === null ? (+localStorage.getItem('fp-best') >= 10000 ? 1 : 0) : Math.max(0, parseInt(v) || 0) } catch { }
  function start(id) {
    B.who = ROSTER.find(b => b.id === id) || ROSTER[turn % ROSTER.length]; if (!id) { turn = (turn + 1) % ROSTER.length; try { localStorage.setItem('fp-boss', turn) } catch { } }
    B.on = true; B.state = 'wait'; B.t = 0; B.n++; B.max = B.hp = Math.min(B.who.cap, HP); later.length = shots.length = 0; B.gust = B.hurt = B.jaw = B.roll = B.pitch = 0; B.act = null; B.ram = B.tired = false; B.who.g.v.bits ??= fracture(B.who.g.geo, 28, .5); B.who.g.v.accent = B.who.pal[0];
  }
  function enter() { const w = B.who; UP = w.up[innerWidth > innerHeight ? 0 : 1]; B.state = 'enter'; B.t = 0; B.x = 0; B.y = 19; B.z = 20; w.g.visible = true; showHp(); hud(true); Snd.boss(1); w.cry(); Snd.music(.7, 1); G.trauma = .8 }
  function hit() {
    if (B.state !== 'fight') return; B.hp--; B.hurt = 1; showHp(); G.trauma = Math.min(1, G.trauma + .6); Snd.boom(); burst(B.x, B.y, B.z + 6, 8); ring(B.x, B.y, B.z + 6, 13, '#ffd23f', .5); gain(500, 'big'); pop('+' + 500 * (G.fx.x2 > 0 ? 2 : 1), B.x + 3, B.y + 3, B.z + 6, 46, '#ffd23f');
    for (let i = 0; i < 26; i++) bits.add({ x: B.x + rnd(-4, 4), y: B.y + rnd(-3, 4), z: B.z + 4, vx: rnd(-18, 18), vy: rnd(0, 20), vz: G.spd + rnd(-6, 14), g: 22, drag: .4, l: rnd(.8, 1.6), s: rnd(.4, 1.2), sy: .3, w: rnd(-12, 12), c: pick(B.who.pal) });
    if (B.hp <= 0) { B.state = 'ko'; B.t = 0; B.z0 = B.z; B.y0 = B.y; later.length = 0; B.gust = 0; B.act = null; B.ram = B.tired = false; dark(); Snd.creak(); G.slow = .35; flash(.5); for (const o of obs) if (o.boss) o.fizz = 1 } else B.atk = Math.max(B.atk, 1.1);
  }
  function finish() { // straight through
    const x = B.x, g = B.who.g, C = [...B.who.pal, '#fff']; g.position.set(x, .2, -4); g.updateMatrixWorld(); shatter({ g }); g.visible = false; hud(false); Snd.boom(); Snd.smash(9, true); G.stop = .14; G.slow = .16; G.trauma = 1; flash(.8); spin('y', .8); G.sqv += 16; burst(G.px, .4, -3, 9); for (const [r, c, d] of [[34, '#ffd23f', .9], [22, '#fff', .7], [13, '#ff5a2f', .55]]) ring(G.px, .2, -2, r, c, d);
    for (let i = 0; i < 90; i++) bits.add({ x: x + rnd(-4, 4), y: rnd(-3, 4), z: -4, vx: rnd(-26, 26), vy: rnd(-6, 24), vz: -rnd(5, 60), g: 20, drag: .7, l: rnd(1, 2.2), s: rnd(.3, 1.1), sy: rnd(.3, 1), w: rnd(-12, 12), c: pick(C) });
    for (let i = 0; i < 20; i++) { const a = rnd(TAU), v = rnd(14, 30); puffs.add({ x, y: 0, z: -4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: -rnd(10, 40), drag: 2.4, l: rnd(.5, 1), s: rnd(.6, 1.3), grow: 1, c: pick(['#ffd23f', '#ff8a2f', '#fff', B.who.pal[0]]) }) }
    K.done?.(); const pts = 2500; gain(pts, 'big'); pop('+' + (pts * (G.fx.x2 > 0 ? 2 : 1)).toLocaleString(), G.px, 2.8, -2, 72, '#ffd23f'); G.energy = 1; G.inv = Math.max(G.inv, 1.2); G.smashed++;
    for (let i = 0; i < 45 && coins.length < 88; i++) { const a = i * .42; coins.push({ x: Math.sin(a) * 5.5, y: 0, z: -34 - i * 2.6, t: i * .3 }) } end();
  }
  function end() { B.on = false; B.state = ''; hud(false); dark(); if (B.who) B.who.g.visible = false; later.length = 0; B.gust = 0; B.act = null; B.ram = false; B.calm = GAP; G.next = 0; Snd.boss(0); Snd.music(.5, 0) }

  function update(dt, move) {
    for (let i = shots.length; i--;) { const s = shots[i]; s.t += dt / .42; const k = Math.min(1, s.t), x = lerp(s.x, B.x, k), y = lerp(.3, B.y, k) + Math.sin(k * Math.PI) * 3, z = lerp(-2, B.z + 5, k); for (let j = 0; j < 3; j++) sparks.add({ x: x + rnd(-.6, .6), y: y + rnd(-.6, .6), z, vz: 20, vx: rnd(-6, 6), vy: rnd(-6, 6), drag: 2, l: .4, s: 1.6, sz: 1.4, aim: 1, own: 1, c: pick(['#ffd23f', '#fff', '#ff8a2f']) }); s.m.position.set(x, y, z); s.m.rotation.x += dt * 20; s.m.visible = true; if (k === 1) { scene.remove(s.m); shots.splice(i, 1); hit() } }
    if (!B.on) { if (G.mode === 'play') B.calm = Math.max(0, B.calm - dt); return } B.t += dt; const play = G.mode === 'play', w = B.who, g = w.g;
    if (B.state === 'wait') { if (play && !rush() && !obs.some(o => o.st === 1 && o.z < 2)) enter(); return } // let the sky clear first
    if (!play) dark();
    for (let i = later.length; i--;) if ((later[i].t -= dt) <= 0) { const [l] = later.splice(i, 1); if (B.state === 'fight' && play) l.f() }
    if (B.state === 'enter') { const k = ss(0, 2.1, B.t); B.z = lerp(20, HOME, k); B.y = lerp(19, UP, ss(.25, 1, k)); B.jaw = B.t > 1.5 ? 1 : 0; G.trauma = Math.max(G.trauma, .25); if (B.t > 2.5) { B.state = 'fight'; B.t = 0; B.atk = .3; B.last = '' } }
    else if (B.state === 'fight') {
      const r = rage(); if (B.act) { if (play) { B.at += dt; const f = B.act; if (f(dt) && B.act === f) { B.act = null; B.ram = false; B.roll = B.pitch = 0; dark() } } }
      else { B.x = damp(B.x, Math.sin(B.t * (.75 + r * .5)) * 6.5, 2.4, dt); B.y = damp(B.y, UP + Math.sin(B.t * 1.7) * .7, 6, dt); B.z = damp(B.z, HOME, 2, dt);
        if (play && (B.atk -= dt) <= 0) { const L = B.last ? [...w.moves, ...(r > .3 || B.n > 1 ? w.angry : [])].filter((m, i, a) => m !== B.last || a.every(q => q === m)) : w.first, m = pick(L); B.last = m; B.atk = w[m]() * lerp(1, .82, r) }
        if (B.t > TIME && !B.act) { B.state = 'leave'; B.t = 0 } } // gets bored
      if (r > .3 && Math.random() < dt * 14 * r) puffs.add({ x: B.x + rnd(-4, 4), y: B.y + 3, z: B.z, vy: 5, vz: G.spd, drag: .8, l: 1, s: rnd(.8, 1.7), grow: 1, c: pick(['#4a4568', '#6b6590', '#ff8a2f']) });
    } else if (B.state === 'ko') { const k = ss(.7, 1.9, B.t); B.x = damp(B.x, G.px, 5, dt); const up = ss(0, .7, B.t); B.y = lerp(lerp(B.y0, UP, up), .2, k) + Math.sin(B.t * 30) * .18; B.z = lerp(lerp(B.z0, HOME, up), -4, k * k); G.inv = Math.max(G.inv, .3); if (Math.random() < dt * 40) puffs.add({ x: B.x + rnd(-4, 4), y: B.y + rnd(-2, 4), z: B.z - 2, vy: 6, vz: G.spd * .8, drag: .8, l: .7, s: rnd(.8, 1.9) * (1 - k * .65), grow: 1, c: pick(['#ffd23f', '#ff8a2f', '#4a4568']) }); if (k === 1 && play) return finish() }
    else if (B.state === 'leave') { B.y += dt * (6 + B.t * 26); B.z -= dt * 30; if (B.t > 2) return end() }
    if (B.gust > 0) { // the huff: breathe in, then a gale across the sky
      B.gust -= dt; const blow = B.gust < 1.8; B.jaw = 1; if (blow && play) { G.px = clamp(G.px + B.dir * 6.2 * dt, -9.2, 9.2); G.trauma = Math.max(G.trauma, .16); for (let i = 0; i < 2; i++) (Math.random() < .5 ? puffs : bits).add({ x: -B.dir * rnd(6, 20), y: rnd(-3, 6), z: -rnd(2, 34), vx: B.dir * rnd(34, 52), vz: G.spd * .4, own: 1, drag: .3, l: .7, s: rnd(.3, .8), sx: 2.2, sy: .35, c: pick(['#fff', '#ffe6a0', '#e8f6ff']) }) }
    }
    B.jaw = Math.max(0, B.jaw - dt * 2.4); B.hurt = Math.max(0, B.hurt - dt * 2.6); B.lean = damp(B.lean, 0, 5, dt);
    const ko = B.state === 'ko'; g.position.set(B.x, B.y, B.z); g.rotation.set(B.lean * .14 + (B.pitch || 0) + (ko ? Math.sin(B.t * 9) * .12 : B.tired ? .22 : 0), B.state === 'enter' ? 0 : clamp((G.px - B.x) * .02, -.3, .3), (ko ? Math.sin(B.t * 13) * .2 : Math.sin(B.t * (B.tired ? 5 : 1.3)) * (B.tired ? .13 : .05)) + Math.sin(B.hurt * 22) * .14 * B.hurt + B.roll); w.anim(dt, ko);
    mB.color.setScalar(1 + B.hurt * 1.6); mE.color.set(ko || B.tired ? '#ffffff' : B.gust > 0 ? '#8fe8ff' : r2() ? '#ff5d3a' : w.id === 'kraken' || w.id === 'chef' ? '#ffffff' : '#ffd23f'); g.pupils.forEach(p => { p.position.x = p.x0 * .96 + clamp((G.px - B.x) * .05, -.4, .4); p.visible = !ko || Math.sin(B.t * 20) > 0 });
    for (const o of obs) if (o.fizz && o.st === 1) { if (o.g.position.y > -9 && o.g.position.y < 30) puffs.add({ ...o.g.position, l: .5, s: 1.4, grow: 1, c: '#fff' }); o.z = 99; o.ai = 'none' }
  }
  const r2 = () => B.hp < B.max * .5;
  return {
    get on() { return B.on }, B, ROSTER, start, hit, update, get turn() { return turn },
    check() { if (!B.on && !B.calm && !rush()) start() },
    broke(o) { // st 0 = smashed by the pig, so it counts
      if (!B.on || o.st !== 0) return; if (o.k === 'ram') { hit(); if (B.state === 'fight') recoil(); return }
      if (['ball', 'armg', 'drone'].includes(o.k)) { const m = new T.Mesh(KIND.ball[0].body, mPaint); m.visible = false; scene.add(m); shots.push({ m, x: G.px, t: 0 }) } },
    clear() { shots.forEach(s => scene.remove(s.m)); shots.length = 0; later.length = 0; B.on = false; B.state = ''; B.n = 0; B.calm = FIRST; B.gust = 0; B.act = null; B.ram = false; ROSTER.forEach(b => b.g.visible = false); dark(); ink.replaceChildren(); hud(false) },
  };
}
