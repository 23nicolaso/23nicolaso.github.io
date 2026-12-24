/* ───────── world surprises: things that only happen in one world ─────────
   To take the whole feature out, set ON to false. To drop just one of them, set its line in WHERE to false. */
export const ON = true;
export const WHERE = { city: true, desert: true, glacier: true, volcano: true, space: true, candy: true, forest: true, spooky: true };
const CHANCE = .42; // how often a row in that world is one of its surprises

import * as T from 'three';
const TAU = Math.PI * 2, HALF = Math.PI / 2, FLOOR = -46;

export function makeEvents(K) {
  const { KIND, SPEC, AI, SOLID, add, paint2, merge, M4, box, mPaint, scene, G, Snd, puffs, bits, sparks, rnd, pick, clamp, lerp, ss, flash, breakUp, drop, world, obs, FAR } = K;
  if (!ON) return { row: () => 0, update() { }, clear() { }, broke() { }, chain() { } };
  const { building, jag, rock, hot, lands } = world.tools, cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n), cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);

  /* city: a tower block standing right in the flight path. The top breaks, the rest stays behind as a stump */
  const withBase = (o, base) => Object.assign(o, { base });
  const TOP = 7.5, CUT = -6.5;
  KIND.tower = [['#ff7a4d', '#ffd23f'], ['#22b8a6', '#ff5d8f'], ['#ffc02e', '#7a4ff0']].map(([c, ac], n) => {
    const L = [], B = []; building(L, 0, 0, 7, 6, TOP - CUT, c, CUT); building(B, 0, 0, 7.02, 6.02, CUT - FLOOR - .7, c, FLOOR);
    for (let i = 0; i < 9; i++) B.push([rock(rnd(.7, 1.3), .25, i + n * 20), i % 2 ? '#8b86ad' : c, M4(rnd(-2.6, 2.6), CUT - .4, rnd(-2.1, 2.1))]);
    L.push([box(7.8, .5, 6.8), ac, M4(0, TOP - 2.2, 0)], [box(7.8, .5, 6.8), ac, M4(0, CUT + 2, 0)]);
    if (n === 0) L.push([cyl(1.5, 1.5, 2.2, 10), '#b9744a', M4(1.2, TOP + 2, 0)], [cone(1.8, 1.2, 10), '#8d5a3f', M4(1.2, TOP + 3.7, 0)]);
    if (n === 1) L.push([box(5.6, 3.4, .4), '#fff4d8', M4(0, TOP + 2.6, 1)], [cyl(1.25, 1.25, .5, 18), '#ff8fb8', M4(0, TOP + 2.6, 1.2, 1.15, 1, 1, HALF)], ...[-1, 1].map(s => [cyl(.24, .24, .6, 10), '#b8446f', M4(.45 * s, TOP + 2.6, 1.3, 1, 1, 1.4, HALF)]), ...[-1, 1].map(s => [box(.25, 2, .25), '#6b7291', M4(2 * s, TOP + 1, .9)]));
    if (n === 2) L.push([cyl(.12, .25, 5, 6), '#d9def2', M4(0, TOP + 2.8, 0)], [ball(.5), hot('#ff5d5d', 2), M4(0, TOP + 5.5, 0)]);
    return withBase(paint2(merge(L), c, 20, .35), merge(B));
  });
  SPEC.tower = { hit: [[-1.75, 1.2, 1.75], [1.75, 1.2, 1.75], [0, 1.2, 1.7], [-1.75, -1.2, 1.75], [1.75, -1.2, 1.75], [0, -1.2, 1.7]] };
  AI.tower = o => { o.x = o.cx };

  /* glacier: ice spires that shoot up out of the floe */
  KIND.ice = [0, 1].map(n => {
    const L = [[jag(cyl(1.5, 2.5, 13, 6), .2, n), '#8fdcff', M4(0, -1, 0)], [cone(1.5, 4, 6), '#ffffff', M4(0, 7.4, 0)]], B = [[jag(cyl(2.45, 4.4, 39, 6), .3, n + 4), '#7accf2', M4(0, -26.8, 0)]];
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + n, r = .75; L.push([cyl(r * .7, r, 5, 6), i % 2 ? '#c8f0ff' : '#5fb8ec', M4(Math.cos(a) * 2.2, -3 + i * .8, Math.sin(a) * 1.8, 1, 1, 1, Math.sin(a) * .35, 0, -Math.cos(a) * .35)], [cone(r * .7, 1.6, 6), '#fff', M4(Math.cos(a) * 3.3, .2 + i * .8, Math.sin(a) * 2.7, 1, 1, 1, Math.sin(a) * .35, 0, -Math.cos(a) * .35)]) }
    return withBase(paint2(merge(L), '#bfeaff', 15, .3), merge(B));
  });
  SPEC.ice = { hit: [[0, 0, 2.1]] };
  AI.ice = o => { const k = ss(-150, -75, o.z); o.x = o.cx + Math.sin(o.t * 60) * .12 * (k > 0 && k < 1); o.y = -58 * (1 - k) ** 2; if (k > 0 && !o.snd) { o.snd = 1; Snd.creak(); spray(o.x, o.z, '#ffffff', 7, 2) } };

  /* desert: a sandworm that leaps right over the flight path and dives back in */
  const skin = ['#8d5cc0', '#a873d6'], belly = '#ffb3a0', W = 46, H = -FLOOR + .5, N = 22, GAP = 2.35;
  KIND.worm = [paint2(merge([[ball(1.9, 2), skin[0], M4(-.2, 0, 0, 1.15, 1, 1), 'smooth'], [cyl(2.15, 1.75, 1.1, 14), skin[1], M4(1.3, 0, 0, 1, 1, 1, 0, 0, -HALF)], [cyl(1.75, 1.5, .5, 14), '#5a2248', M4(1.75, 0, 0, 1, 1, 1, 0, 0, -HALF)], [cyl(1, 1, .1, 12), '#ff6b7f', M4(2.03, 0, 0, 1, 1, 1, 0, 0, -HALF)],
    ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU; return [cone(.34, 1.3, 5), '#fff8e6', M4(2.35, Math.cos(a) * 1.55, Math.sin(a) * 1.55, 1, 1, 1, 0, 0, -HALF)] }), ...[-1, 1].flatMap(s => [[ball(.55, 2), '#fff', M4(.35, .75, 1.65 * s), 'smooth'], [ball(.29, 1), '#2b2745', M4(.6, .8, 2.05 * s)]])]), skin[1], 9, .25)];
  KIND.wormb = [0, 1].map(n => paint2(merge([[ball(1.62, 2), (x, y) => y < -.55 ? belly : skin[n], M4(0, 0, 0, 1.05, 1, 1), 'smooth'], [new T.TorusGeometry(1.45, .3, 7, 16), skin[1 - n], M4(0, 0, 0, 1, 1, 1, 0, HALF)], [cone(.4, 1.1, 5), '#ffd23f', M4(0, 1.9, 0)]]), skin[1], 4, .3));
  SPEC.worm = { hit: [[0, 0, 1.6]] }; SPEC.wormb = { hit: [[0, 0, 1.35]] };
  const at = u => [(u - .5) * W, FLOOR + H * (1 - (2 * u - 1) ** 2)], arc = [0]; for (let i = 1; i <= 240; i++) { const [a, b] = at((i - 1) / 240), [c, d] = at(i / 240); arc[i] = arc[i - 1] + Math.hypot(c - a, d - b) } const LONG = arc[240];
  const along = s => { let lo = 0, hi = 240; while (hi - lo > 1) { const m = lo + hi >> 1; arc[m] < s ? lo = m : hi = m } return (lo + clamp((s - arc[lo]) / (arc[hi] - arc[lo]), 0, 1)) / 240 };
  AI.worm = (o, dt) => {
    const head = LONG * (.02 + .78 * (o.z + 165) / 165), s = head - o.i * GAP, up = s > 0 && s < LONG; o.g.visible = up; if (!up) { o.y = -99; o.x = o.cx; if (!o.i && s <= 0 && o.z > -185 && Math.random() < dt * 30) spray(o.cx - o.dir * W / 2, o.z, '#f3c983', 1, 1.3); return }
    const u = along(s), [x, y] = at(u); o.x = o.cx + o.dir * x; o.y = y + Math.sin(o.t * 6 - o.i * .5) * .22; o.roll = Math.atan2(-4 * H * (2 * u - 1), o.dir * W); o.g.scale.setScalar(o.i ? 1.08 - .55 * Math.max(0, (o.i - 8) / N) : 1.12);
    if (!o.i && !o.snd) { o.snd = 1; Snd.roar(); G.trauma = Math.max(G.trauma, .4); spray(o.x, o.z, '#f3c983', 16, 3.4) }
    if (y < FLOOR + 5 && Math.random() < dt * 16) spray(o.x, o.z, pick(['#f3c983', '#fbd592']), 1, 2.2);
  };

  /* space: small planets to fly straight through, some with a moon going round */
  KIND.planet = [0, 1, 2].map(n => paint2(world.tools.planet(n, 2.9), ['#ffb26b', '#5fd0c5', '#d9cdf5'][n], 20, .5));
  SPEC.planet = { hit: [[0, 0, 2.75]] }; AI.planet = o => { o.x = o.cx; o.y = Math.sin(o.t * 1.2) * .35; o.yaw = o.t * .5 };
  KIND.moon = [paint2(world.tools.planet(2, .95), '#d9cdf5', 6, .25)]; SPEC.moon = { hit: [[0, 0, .85]] };
  AI.moon = o => { const a = o.t * o.w; o.x = o.cx + Math.cos(a) * 5.4; o.oz = Math.sin(a) * 5.4; o.y = Math.sin(a) * .5; o.yaw = o.t };

  /* volcano: it erupts, and glowing rocks come down across the sky */
  KIND.lava = [0, 1].map(n => paint2(merge([[rock(1.45, .16, n * 7 + 3), (x, y, z) => Math.sin(x * 4 + y * 3 + n) + Math.sin(z * 5 - y * 2) > .35 ? hot('#ff8a1f', 1.9) : '#4a3450']]), '#ff8a2f', 9, .45));
  SPEC.lava = { hit: [[0, 0, 1.3]] };
  AI.lava = (o, dt) => {
    const e = o.e; if (!o.go) { o.g.visible = false; o.y = 99; o.x = o.cx; if (e.on) { o.go = 1; o.z0 = o.z; o.sx = e.x; o.sy = e.top } else return }
    const p = clamp((o.z - o.z0) / (-42 - o.z0), 0, 1), late = clamp(p * 1.25 - o.i * .03, 0, 1); o.g.visible = late > 0; o.x = lerp(o.sx, o.cx, late); o.y = lerp(o.sy, 0, late) + Math.sin(late * Math.PI) * 24; if (late >= 1) o.y = 0; o.pitch = o.t * 3; o.roll = o.t * 2;
    if (o.g.visible && Math.random() < dt * 45) puffs.add({ x: o.x + rnd(-.4, .4), y: o.y + .5, z: o.z - .8, vy: 2, drag: 1.4, l: .6, s: rnd(.6, 1.15), grow: 1, c: pick(['#ffd23f', '#ff8a2f', '#ff5d3a', '#5a4560']) });
  };
  const MOLTEN = [hot('#ffc83a', 2), hot('#ff8a1f', 2.2), hot('#ff5a1a', 2.2)], live = [], stumps = [];
  function erupt(e, dt) {
    if (!e.on && e.z > -165) { e.on = 1; e.t = 0; Snd.boom(); Snd.roar(); flash(.35); G.trauma = 1; for (let i = 0; i < 26; i++) glob(e, 1.5) }
    if (!e.on) return; e.t += dt; if (e.z > -14 || e.t > 4.5) return; G.trauma = Math.max(G.trauma, .22); if (Math.random() < dt * 58) glob(e, 1); if (Math.random() < dt * 14) puffs.add({ x: e.x + rnd(-4, 4), y: e.top + 5, z: e.z, vy: rnd(12, 22), vx: rnd(-3, 3), vz: G.spd, drag: .8, l: rnd(1.2, 2), s: rnd(3, 5.5), grow: 1, c: pick(['#5a4560', '#75607f', '#8a5a6a']) });
  }
  const glob = (e, k) => { const a = rnd(TAU), v = rnd(3, 13) * k; (Math.random() < .55 ? puffs : bits).add({ x: e.x + rnd(-3, 3), y: e.top, z: e.z, vx: Math.cos(a) * v, vy: rnd(20, 42) * k, vz: G.spd + Math.sin(a) * v * .5, g: 26, drag: .35, l: rnd(1.2, 2.2), s: rnd(2, 4.8), grow: 0, s1: .4, w: 4, c: pick(MOLTEN) }) };

  function spray(x, z, c, n, s) { for (let i = 0; i < n; i++) puffs.add({ x: x + rnd(-3, 3), y: FLOOR + rnd(1, 3), z: z + rnd(-3, 3), vx: rnd(-7, 7), vy: rnd(8, 24), vz: G.spd + rnd(-4, 4), g: 20, drag: .8, l: rnd(.8, 1.5), s: s * rnd(.6, 1.2), grow: 1, c }) }

  /* candy land: a giant candy cane or lollipop standing right in the way */
  KIND.sweet = [['#2f7df2', '#fff'], ['#1fb7a6', '#fff4d8'], ['#8a63ea', '#ffd23f']].map(([c, c2], n) => withBase(paint2(merge(n < 1 ? lands.cane(13, 3.1, 1.55, c, c2, CUT, 1.05) : [...lands.pole(8, .85, '#fff', ['#ff8fb8', '#ffd23f', '#a783f0'][n], CUT), ...lands.swirl(4.3, 1.1, 2.2, [c, c2])]), c, 16, .3), merge(n < 1 ? lands.pole(CUT - FLOOR, 1.55, c, c2, FLOOR) : lands.pole(CUT - FLOOR, .85, '#fff', ['#ff8fb8', '#ffd23f', '#a783f0'][n], FLOOR))));
  KIND.sweetc = [KIND.sweet[0]]; KIND.sweetl = KIND.sweet.slice(1); delete KIND.sweet; SPEC.sweetc = { hit: [[0, 0, 1.7]] }; SPEC.sweetl = { hit: [[0, 1.6, 3.4]] };
  AI.sweetc = o => { o.x = o.cx; o.yaw = o.flip ? Math.PI : 0 }; AI.sweetl = o => { o.x = o.cx; o.yaw = Math.sin(o.t * 1.3) * .25 };

  /* forest: a trunk as wide as a house. Smash it and the whole top comes down */
  KIND.trunk = [0, 1].map(n => {
    const bark = '#f4ecdf', fall = [['#ffb52e', '#ff8a2f', '#ffd257'], ['#ff6f4d', '#ffa03a', '#f2503f']][n], dk = '#5b4a5c', skin = bark, L = [[cyl(2.1, 2.3, 14, 12), skin, M4(0, .5, 0)], [cyl(1.95, 1.95, .1, 12), '#f3cf96', M4(0, CUT - .02, 0)]], C = [];
    for (let i = 0; i < 11; i++) { const a = i * 2.4 + n; L.push([box(.9 + i % 3 * .4, .32, .5), dk, M4(Math.cos(a) * 2, CUT + .7 + i * 1.2, Math.sin(a) * 2, 1, 1, 1, 0, HALF - a, 0)]) } // birch, so it never looks like the scenery
    for (let i = 0; i < 3; i++) { const s = i % 2 ? 1 : -1; L.push([cyl(.2, .45, 2.6, 5), bark, M4(2.9 * s, -2 + i * 3, 0, 1, 1, 1, 0, 0, -1.05 * s)], [rock(1.15, .16, i + n * 5), fall[i], M4(4 * s, -1.3 + i * 3, 0, 1.2, .8, 1)]) } if (n) L.push([ball(.95, 2), '#2f1f2c', M4(0, 1.2, 1.75, 1, 1.25, .5), 'smooth'], ...[-1, 1].map(s => [ball(.24, 1), '#ffe96b', M4(.33 * s, 1.35, 2.2), 'smooth'])); // someone is watching from a hole
    C.push([cyl(1.2, 2.1, 40, 12, 3), skin, M4(0, 20, 0)]); for (let i = 0; i < 6; i++) C.push([jag(cone(11 - i * 1.5, 12, 9), .6, i + n), fall[i % 3], M4(0, 17 + i * 6, 0)]);
    return Object.assign(withBase(paint2(merge(L), bark, 16, .3), merge([[cyl(2.35, 4, CUT - FLOOR, 12), skin, M4(0, (CUT + FLOOR) / 2, 0)], [cyl(2.2, 2.2, .2, 12), '#f3cf96', M4(0, CUT + .05, 0)]])), { crown: merge(C) });
  });
  SPEC.trunk = { hit: [[0, 0, 2.35]] }; AI.trunk = o => { o.x = o.cx; if (!o.top && o.g.v?.crown) { o.top = new T.Mesh(o.g.v.crown, mPaint); o.top.position.y = 7.4; o.g.add(o.top) } };
  const crowns = [];

  /* spooky hollow: a giant pumpkin shoots up on its vine, and ghosts drift in and out */
  KIND.pumpkin = [paint2(merge(lands.pumpkin(3.3, 0, 0, 0)), '#ff8a24', 14, .4)]; KIND.pumpkin[0].base = merge([[jag(cyl(.55, 1, 44, 7, 8), .25, 4), '#4f8a4a', M4(0, -24.4, 0)], ...[0, 1, 2, 3, 4].map(i => [ball(1.5), '#5fa04f', M4((i % 2 ? 1.6 : -1.6), -5 - i * 4, 0, 1.2, .2, .8, 0, 0, i % 2 ? .4 : -.4), 'smooth'])]);
  SPEC.pumpkin = { hit: [[0, 0, 2.8]] }; AI.pumpkin = o => { const k = ss(-155, -85, o.z), b = 1 - k; o.x = o.cx; o.y = -52 * b * b + Math.sin(k * Math.PI) * 3 + (k >= 1 ? Math.sin(o.t * 2.4) * .25 : 0); o.roll = Math.sin(o.t * 2) * .07; if (k > 0 && !o.snd) { o.snd = 1; Snd.boing(); spray(o.x, o.z, '#8fe08a', 8, 2) } };
  KIND.ghost = [paint2(merge(lands.ghost(1.15)), '#cfdcff', 8, .3)]; SPEC.ghost = { hit: [[0, 0, 1.6]] };
  AI.ghost = o => { o.x = o.cx + Math.sin(o.t * 1.5) * 2.3; o.y = Math.sin(o.t * 2.6) * .5; o.yaw = Math.cos(o.t * 1.5) * .45; o.roll = Math.cos(o.t * 1.5) * -.18; const s = 1 + Math.sin(o.t * 5) * .05; o.g.scale.set(2 - s, s, 2 - s) };

  SOLID.push('tower', 'ice', 'worm', 'wormb', 'planet', 'sweetc', 'sweetl', 'trunk', 'pumpkin');

  /* what turns up in each world. Each returns how much clear sky it needs after it (0 = the normal gap) */
  const lane = m => rnd(-m, m), DO = {
    candy(d, n) {
      const r = n ? Math.random() : 0, c = (cx, i = 0) => add('sweetc', { ai: 'sweetc', cx, flip: cx > 0, z: -FAR - i }), l = (cx, i = 0) => add('sweetl', { ai: 'sweetl', cx, z: -FAR - i }); if (r < .35) c(lane(5)); else if (r < .55) l(lane(5));
      else if (r < .75) { const x = lane(1.4); for (const s of [-1, 1]) add('sweetc', { ai: 'sweetc', cx: x + s * 6.6, flip: s > 0 }) } else { const s = pick([-1, 1]); for (let i = 0; i < 3; i++) (i % 2 ? l : c)(s * (i % 2 ? -4.6 : 4.6), i * 32); return 64 } return 0;
    },
    forest(d, n) { const r = n ? Math.random() : 0, t = (cx, i = 0) => add('trunk', { ai: 'trunk', cx, z: -FAR - i }); if (r < .4) t(lane(5.5)); else if (r < .7) { const x = lane(1.5); t(x - 5.8); t(x + 5.8) } else { const s = pick([-1, 1]); for (let i = 0; i < 4; i++) t(s * (i % 2 ? -4.2 : 4.2) + rnd(-.8, .8), i * 30); return 90 } return 0 },
    spooky(d, n) {
      const r = n ? Math.random() : 0; if (r < .35) add('pumpkin', { ai: 'pumpkin', cx: lane(5.5) }); else if (r < .6) { const s = pick([-1, 1]); for (let i = 0; i < 3; i++) add('pumpkin', { ai: 'pumpkin', cx: s * (i - 1) * 5.6, z: -FAR - i * 18 }); return 36 }
      else { const t = rnd(TAU); for (let i = 0; i < 4; i++) add('ghost', { ai: 'ghost', cx: lane(5), t: t + i * 1.4, z: -FAR - i * 18 }); return 54 } return 0;
    },
    city(d, n) {
      const r = n ? Math.random() : 0; if (r < .4) add('tower', { ai: 'tower', cx: lane(5.5) });
      else if (r < .7) { const c = lane(1.6); for (const s of [-1, 1]) add('tower', { ai: 'tower', cx: c + s * 6.6 }) }
      else { const s = pick([-1, 1]); for (let i = 0; i < 3; i++) add('tower', { ai: 'tower', cx: s * (i % 2 ? -4.6 : 4.6), z: -FAR - i * 34 }); return 68 } return 0;
    },
    glacier(d, n) { const c = n && Math.random() < .6 ? 3 : 1, s = pick([-1, 1]); for (let i = 0; i < c; i++) add('ice', { ai: 'ice', cx: c > 1 ? s * (i - 1) * 5.4 + rnd(-1, 1) : lane(6), z: -FAR - i * 15 }); return (c - 1) * 15 },
    space(d, n) { const r = n ? Math.random() : 0, p = (cx, i = 0) => add('planet', { ai: 'planet', cx, z: -FAR - i }); if (r < .35) p(lane(6)); else if (r < .65) { const cx = lane(3.5), w = pick([-1, 1]) * 1.7; p(cx); add('moon', { ai: 'moon', cx, w, oz: 0 }) } else { const s = pick([-1, 1]); for (let i = 0; i < 4; i++) p(s * (i % 2 ? -3.8 : 3.8) + rnd(-.8, .8), i * 27); return 81 } return 0 },
    desert() { const id = {}, dir = pick([-1, 1]), cx = pick([-1, 1]) * rnd(3.6, 5.2), t = rnd(TAU); for (let i = 0; i < N; i++) add(i ? 'wormb' : 'worm', { ai: 'worm', id, i, dir, cx, t, y: -99, nd: i !== 13, z: -FAR }); return 0 },
    volcano(d) {
      const x = pick([-1, 1]) * 50, s = 1.25, e = { x, z: -FAR - 25, top: FLOOR + 44 * s, on: 0 }; world.put('volcano0', world.way - e.z, x, s, rnd(TAU)); live.push(e); let last = 0; const n = 6 + Math.round(d * 3);
      for (let i = 0; i < n; i++) { let cx; do cx = lane(7.6); while (Math.abs(cx - last) < 3.2); last = cx; add('lava', { ai: 'lava', e, i, cx, y: 99, z: -FAR - 25 - i * 20 }) } return n * 20 + 20;
    },
  };
  const most = { candy: 8, forest: 8, spooky: 7, city: 8, desert: 5, glacier: 7, volcano: 2, space: 8 }; let leg = -1, count = 0, skip = 0;
  return {
    row(d) { // called for every new row; returns 0 for an ordinary one
      const w = world.ahead(FAR), l = world.legAhead(FAR); if (l !== leg) { leg = l; count = 0; skip = 1 } if (!WHERE[w] || !DO[w] || world.legAhead(FAR + 60) !== l) return 0; if (skip-- > 0 || count >= most[w] || (count && Math.random() > CHANCE)) return 0;
      const room = DO[w](d, count++); if (w === 'volcano') skip = 4; return { room, first: count === 1 };
    },
    chain(o) { if (o.id) for (const q of obs) if (q.id === o.id && q !== o && q.st === 1) { q.st = 3; q.fuse = Math.abs(q.i - o.i) * .035 } }, // the whole worm goes, segment by segment
    fuse(o, dt) { if ((o.fuse -= dt) > 0) return; if (o.g.visible) { breakUp(o, G.px); puffs.add({ ...o.g.position, l: .7, s: 2.2, grow: 1, c: '#f3c983' }) } drop(o) },
    broke(o) { // extra mess for each kind
      const p = o.g.position; if (o.g.v?.base) { const m = new T.Mesh(o.g.v.base, mPaint); m.position.copy(p); m.rotation.copy(o.g.rotation); scene.add(m); stumps.push(m) }
      if (o.k === 'tower') { for (let i = 0; i < 26; i++) bits.add({ x: p.x + rnd(-3, 3), y: rnd(-4, 6), z: p.z + rnd(-2, 2), vx: rnd(-12, 12), vy: rnd(0, 13), vz: -rnd(5, 40), g: 16, drag: .9, l: rnd(.9, 1.7), s: rnd(.25, .7), sz: .15, w: rnd(-12, 12), c: pick(['#ffe9a8', '#bfeaff', '#fff', o.g.v.accent]) }); for (let i = 0; i < 12; i++) puffs.add({ x: p.x + rnd(-3, 3), y: rnd(-6, 3), z: p.z, vx: rnd(-9, 9), vy: rnd(-2, 5), vz: -rnd(0, 20), drag: 2, l: rnd(.7, 1.3), s: rnd(1, 2.2), grow: 1, c: pick(['#e8e2f5', '#c9c0e0']) }) }
      if (o.k === 'sweetc' || o.k === 'sweetl') { Snd.shield(); for (let i = 0; i < 40; i++) bits.add({ x: p.x + rnd(-2, 2), y: rnd(-5, 5), z: p.z, vx: rnd(-14, 14), vy: rnd(0, 14), vz: -rnd(5, 42), g: 18, drag: .8, l: rnd(.8, 1.6), s: rnd(.2, .55), sx: .6, w: rnd(-12, 12), c: pick(['#ffffff', o.g.v.accent, '#ffd23f', '#ff8fc0', '#5fd6c4']) }) }
      if (o.k === 'trunk') { // timber!
        const m = o.top; if (m) { o.g.remove(m); m.position.set(p.x, 7.4, p.z); scene.add(m); crowns.push({ m, t: 0, d: p.x > G.px ? -1 : 1, v: .9 }); o.top = null } Snd.creak(); for (let i = 0; i < 26; i++) bits.add({ x: p.x + rnd(-2, 2), y: rnd(-5, 6), z: p.z, vx: rnd(-13, 13), vy: rnd(0, 13), vz: -rnd(5, 40), g: 15, drag: 1, l: rnd(.9, 1.7), s: rnd(.25, .75), sy: .25, sz: .4, w: rnd(-10, 10), c: pick(['#ffb52e', '#ff8a2f', '#ff6f4d', '#ffd257', '#f4ecdf']) });
      }
      if (o.k === 'pumpkin') for (let i = 0; i < 34; i++) (i % 3 ? bits : puffs).add({ x: p.x + rnd(-2, 2), y: p.y + rnd(-2, 2), z: p.z, vx: rnd(-14, 14), vy: rnd(-2, 14), vz: -rnd(5, 40), g: 20, drag: .9, l: rnd(.8, 1.5), s: rnd(.3, .8), sy: .5, w: rnd(-10, 10), c: pick(['#ff8a24', '#ffb13d', '#ffd98a', '#e0601a']) });
      if (o.k === 'ghost') for (let i = 0; i < 16; i++) puffs.add({ x: p.x, y: p.y, z: p.z, vx: rnd(-9, 9), vy: rnd(-3, 10), vz: -rnd(0, 22), drag: 2, l: rnd(.6, 1.2), s: rnd(.5, 1.2), grow: 1, c: pick(['#f6f8ff', '#cfdcff']) });
      if (o.k === 'ice') { Snd.shield(); for (let i = 0; i < 34; i++) bits.add({ x: p.x + rnd(-1.6, 1.6), y: rnd(-4, 6), z: p.z, vx: rnd(-15, 15), vy: rnd(0, 14), vz: -rnd(5, 44), g: 20, drag: .8, l: rnd(.8, 1.5), s: rnd(.3, .8), sx: .4, sz: .3, w: rnd(-12, 12), c: pick(['#bfeaff', '#ffffff', '#6cc8f5']) }) }
      if (o.k === 'planet') { for (let i = 0; i < 16; i++) bits.add({ x: p.x + rnd(-1, 1), y: p.y + rnd(-1, 1), z: p.z, vx: rnd(-16, 16), vy: rnd(-8, 14), vz: -rnd(5, 44), g: 4, drag: .8, l: rnd(.9, 1.7), s: rnd(.4, 1.1), w: rnd(-9, 9), c: pick(MOLTEN) }) }
      if (o.k === 'lava') for (let i = 0; i < 14; i++) sparks.add({ x: p.x, y: .3, z: p.z, vx: rnd(-20, 20), vy: rnd(-6, 22), vz: -rnd(0, 26), drag: 2, l: rnd(.3, .7), s: 1, sz: 1.6, sx: 1.5, aim: 1, c: pick(['#ffd23f', '#ff8a2f']) });
    },
    update(dt, move) { for (let i = crowns.length; i--;) { const c = crowns[i]; c.t += dt; c.v += dt * 2.4 * Math.max(.3, Math.sin(Math.abs(c.m.rotation.z))); c.m.rotation.z += c.d * -c.v * dt; c.m.position.z += move * .3; c.m.position.x += c.d * 5 * dt; c.m.position.y -= dt * dt * 0 + dt * 26 * c.t; if (c.m.position.z > 30 || c.t > 4) { scene.remove(c.m); crowns.splice(i, 1) } }
      for (let i = live.length; i--;) { const e = live[i]; e.z += move; if (G.mode === 'play') erupt(e, dt); if (e.z > 40) live.splice(i, 1) } for (let i = stumps.length; i--;) { const m = stumps[i]; m.position.z += move; if (m.position.z > 25) { scene.remove(m); stumps.splice(i, 1) } } },
    clear() { live.length = 0; crowns.forEach(c => scene.remove(c.m)); crowns.length = 0; stumps.forEach(m => scene.remove(m)); stumps.length = 0; leg = -1; count = 0 },
    spawn: (w, n = 1) => DO[w](.5, n), // for testing
  };
}
