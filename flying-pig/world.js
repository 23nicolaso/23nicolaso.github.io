/* ───────── the worlds he flies over ─────────
   WORLDS is the route, in order. Each stop has its scenery (row), its ground pattern and two palettes: the first lap uses pal[0], the second pal[1], and so on.
   LEN is how far he flies before the next world begins. To remove a world, delete its entry. */
import * as T from 'three';
import { makeLands } from './lands.js'; // models for candy land, the forest and spooky hollow
const TAU = Math.PI * 2, HALF = Math.PI / 2, FLOOR = -46, BLOCK = 37;
export const LEN = BLOCK * 27;

export function makeWorlds(K) {
  const { merge, M4, box, lit, flat, scene, island, rnd, pick, ss, lerp, FAR } = K;
  const cyl = (a, b, h, n = 8, v = 1) => new T.CylinderGeometry(a, b, h, n, v), cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n), hot = (c, k = 1.8) => new T.Color(c).multiplyScalar(k); // colours above 1 stay bright in the dark
  let seed = 1; const q = (a = 1, b) => { if (b === undefined) { b = a; a = 0 } seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647) }, qp = a => a[Math.floor(q(a.length * .9999))];
  const jag = (g, k, s = 0) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = n => { const v = Math.sin(Math.round(x * 50) * 12.99 + Math.round(y * 50) * 78.23 + Math.round(z * 50) * 37.72 + s + n) * 43758.55; return (v - Math.floor(v) - .5) * 2 * k }; P.setXYZ(i, x + h(1), y + h(2) * .6, z + h(3)) } return g };
  const rock = (r, k, s, d = 1) => jag(new T.IcosahedronGeometry(r, d), r * k, s);

  /* ── city ── */
  const WALL = ['#6f7bd0', '#e58aa0', '#f0b27a', '#58a6b8', '#9a7ad6', '#d9d3ea'], GLOW = [hot('#ffd978', 1.7), hot('#fff0c0', 1.6), hot('#9fe8ff', 1.5)];
  function building(L, x, z, w, d, h, c, y0 = .8) {
    L.push([box(w, h, d), c, M4(x, y0 + h / 2, z)], [box(w + .7, .7, d + .7), '#4a4a78', M4(x, y0 + h, z)]);
    const nx = Math.max(2, Math.round(w / 2.7)), nz = Math.max(2, Math.round(d / 2.7)), ny = Math.floor((h - 2) / 3.1), dark = new T.Color(c).multiplyScalar(.45);
    for (let j = 0; j < ny; j++) for (let f = 0; f < 3; f++) for (let i = 0, n = f ? nz : nx; i < n; i++) { const o = ((i + .5) / n - .5) * ((f ? d : w) - 1), y = y0 + 2.2 + j * 3.1, C = q() < .58 ? qp(GLOW) : dark; L.push([new T.PlaneGeometry(1.35, 1.7), C, f === 0 ? M4(x + o, y, z + d / 2 + .06) : M4(x + (f === 1 ? 1 : -1) * (w / 2 + .06), y, z + o, 1, 1, 1, 0, f === 1 ? HALF : -HALF)]) }
  }
  const tree = (L, x, z, s = 1) => L.push([new T.IcosahedronGeometry(1.7 * s, 1), '#4fb57a', M4(x, 3.4 * s, z)], [cyl(.3, .3, 2, 5), '#8b5a3c', M4(x, 1.5, z)]);
  function block(n) {
    seed = 77 + n * 991; const L = [[box(29, .8, 29), '#a9a6c9', M4(0, .4, 0)]];
    if (n === 2) { L.push([box(26, .5, 26), '#6cc27a', M4(0, .9, 0)], [cyl(5.5, 5.5, .5, 18), '#63c8e6', M4(0, 1.2, 0)], [cyl(.5, .9, 3, 8), '#fff', M4(0, 2.4, 0)]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; tree(L, Math.cos(a) * 10, Math.sin(a) * 10, q(.9, 1.4)) } }
    else for (const [x, z] of [[-7.2, -7.2], [7.2, -7.2], [-7.2, 7.2], [7.2, 7.2]]) { const h = q(8, n ? 27 : 18), w = q(9, 12.5), d = q(9, 12.5); building(L, x, z, w, d, h, qp(WALL)); if (q() < .5) L.push([cyl(1.5, 1.5, 2.4, 10), '#b9744a', M4(x + 2, h + 2.4, z)], [cone(1.8, 1.2, 10), '#8d5a3f', M4(x + 2, h + 4.2, z)]); else L.push([box(3, 1.4, 2.2), '#c9cde6', M4(x - 1, h + 1.7, z)]) }
    return merge(L);
  }
  function tower(n) {
    seed = 313 + n * 77; const L = [[box(29, .8, 29), '#a9a6c9', M4(0, .4, 0)]], c = ['#5f6fd6', '#d9789c', '#45a5a8'][n];
    if (n === 1) { building(L, 0, 0, 14, 14, 58, c); L.push([cyl(3.5, 7, 6, 4), '#ffc85a', M4(0, 61.5, 0, 1, 1, 1, 0, Math.PI / 4)]) } else { building(L, 0, 0, 19, 19, 25, c); building(L, 0, 0, 14.5, 14.5, 23, c, 25.8); building(L, 0, 0, 9.5, 9.5, 17, c, 48.8); L.push([cone(3, 8, 4), '#ffc85a', M4(0, 70, 0, 1, 1, 1, 0, Math.PI / 4)]) }
    L.push([cyl(.18, .3, 10, 5), '#d9def2', M4(0, 77 - (n === 1) * 9, 0)], [new T.IcosahedronGeometry(.8, 1), hot('#ff5d5d', 2), M4(0, 82 - (n === 1) * 9, 0)]); for (const s of [-1, 1]) tree(L, 12 * s, 12), tree(L, 12 * s, -12); return merge(L);
  }

  /* ── desert ── */
  const STRATA = ['#c9603f', '#e58a52', '#d6714a', '#f0a868', '#c9603f', '#f5bd7c'];
  function mesa(n) {
    const L = []; let y = 0; const N = n ? 5 : 6, R = n ? 7 : 14; for (let i = 0; i < N; i++) { const h = [5, 4, 6, 3.5, 5, 3][i] * (n ? 1.5 : 1), a = R * (1 - i * .035) * (i % 2 ? 1.05 : 1), g = jag(cyl(a, a * 1.06, h, 11), .7, n * 9 + i); L.push([g, STRATA[i], M4(0, y + h / 2, 0)]); y += h * .97 }
    L.push([cyl(R * 1.02, R * 1.75, 6, 11), '#e09a5a', M4(0, 2, 0)]); return merge(L);
  }
  const pyramid = () => { const L = []; for (let i = 0; i < 9; i++) L.push([box(27 - i * 3, 2.1, 27 - i * 3), i % 2 ? '#f3c983' : '#e8b56a', M4(0, 1 + i * 2.05, 0)]); L.push([cone(2.6, 3.4, 4), hot('#ffd23f', 1.25), M4(0, 20.6, 0, 1, 1, 1, 0, Math.PI / 4)], [box(4, 5, 2), '#8a5a3c', M4(0, 2.5, 13)]); return merge(L) };
  const arch = () => { const L = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; L.push([rock(4.4 - Math.sin(a) * 1.2, .16, i), STRATA[i % 4], M4(Math.cos(a) * 12, Math.sin(a) * 19, 0)]) } L.push([rock(6, .15, 40), '#d6714a', M4(-13, 0, 0)], [rock(6, .15, 41), '#d6714a', M4(13, 0, 0)]); return merge(L) };
  const dune = () => merge([[new T.IcosahedronGeometry(1, 3), '#f6c987', M4(0, 0, 0, 26, 7, 11), 'smooth'], [new T.IcosahedronGeometry(1, 3), '#eeb873', M4(14, 0, 8, 18, 4.6, 9), 'smooth']]);
  const cacti = () => { seed = 5; const L = []; for (let i = 0; i < 6; i++) { const x = q(-13, 13), z = q(-9, 9), s = q(.9, 1.6), g = '#3fa66b'; L.push([cyl(.9, 1, 8, 8), g, M4(x, 4 * s, z, s)], [new T.IcosahedronGeometry(.9, 1), g, M4(x, 8 * s, z, s)]); for (const k of [-1, 1]) L.push([cyl(.55, .55, 2.4, 7), g, M4(x + 1.6 * k * s, (4 + k) * s, z, s, s, s, 0, 0, HALF)], [cyl(.55, .6, 3, 7), g, M4(x + 2.6 * k * s, (5.3 + k) * s, z, s)]); L.push([new T.IcosahedronGeometry(.5, 1), '#ff6b9a', M4(x, 9 * s, z, s)]) } for (let i = 0; i < 4; i++) L.push([rock(q(1, 2.4), .2, i), '#d6804f', M4(q(-15, 15), .4, q(-10, 10))]); return merge(L) };
  const oasis = () => { seed = 9; const L = [[cyl(12, 12, .5, 18), '#7fc96a', M4(0, .2, 0, 1, 1, .7)], [cyl(8, 8, .6, 18), '#3fc4d6', M4(0, .4, 0, 1, 1, .65)]]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, x = Math.cos(a) * 10, z = Math.sin(a) * 7, h = q(6, 9); L.push([cyl(.35, .6, h, 6), '#a5633f', M4(x, h / 2, z, 1, 1, 1, 0, 0, .08)]); for (let j = 0; j < 6; j++) { const b = j / 6 * TAU; L.push([cone(.8, 4.2, 4), '#3fae5a', M4(x + Math.cos(b) * 1.9, h - .3, z + Math.sin(b) * 1.9, 1, 1, .35, 0, -b, -HALF - .35)]) } } return merge(L) };

  /* ── glacier ── */
  const ICE = (x, y) => y > 7 ? '#ffffff' : y > 2 ? '#c8ecff' : '#7cc8ee';
  const berg = n => merge([[rock(9, .2, n * 5 + 2), ICE, M4(0, 3, 0, 1.3, n ? 1.7 : 1, 1)], [rock(6, .22, n * 5 + 3), ICE, M4(8, 1.5, 4, 1, 1.1, 1)], [rock(4, .2, n * 5 + 4), ICE, M4(-9, .8, 5)]]);
  const spires = () => { seed = 21; const L = []; for (let i = 0; i < 9; i++) { const a = q(TAU), d = q(9), h = q(12, 34) * (1 - d / 16), r = h * .13 + 1; L.push([cyl(r * .75, r, h, 6), i % 2 ? '#8fd8f7' : '#bfeaff', M4(Math.cos(a) * d, h / 2, Math.sin(a) * d, 1, 1, 1, q(-.16, .16), q(3), q(-.16, .16))], [cone(r * .75, r * 2.6, 6), '#ffffff', M4(Math.cos(a) * d, h + r * 1.1, Math.sin(a) * d)]) } L.push([cyl(12, 14, 2, 10), '#fff', M4(0, .6, 0)]); return merge(L) };
  const peak = n => { const snow = (x, y, z) => y > 22 + Math.sin(x * .7 + z) * 4 ? '#ffffff' : y > 14 + Math.sin(z * .6) * 3 ? '#cfe6fa' : '#7f97cf'; return merge([[jag(cyl(1.2, 25, 46, 11, 6), 2.2, n), snow, M4(0, 22, 0)], [jag(cyl(1, 17, 29, 9, 5), 1.8, n + 5), snow, M4(18, 13.5, 6)], [jag(cyl(1, 15, 24, 9, 4), 1.7, n + 9), snow, M4(-17, 11, 5)]]) };
  const camp = () => { seed = 4; const L = [[cyl(14, 15.5, 1.6, 12), '#ffffff', M4(0, .5, 0)]]; for (const [x, z, s] of [[-5, 0, 1.2], [5, 3, .9]]) L.push([new T.SphereGeometry(3.6, 14, 6, 0, TAU, 0, HALF), '#dff3ff', M4(x, 1.2, z, s)], [cyl(1.5, 1.5, 2.6, 12), '#bfe4fa', M4(x, 2 * s, z + 3.6 * s, s, s, s, HALF)], [cyl(1, 1, 2.7, 12), '#4a6aa8', M4(x, 2 * s, z + 3.7 * s, s, s, s, HALF)]); for (let i = 0; i < 5; i++) { const x = q(-10, 10), z = q(-9, -4); L.push([new T.ConeGeometry(2, 5, 6), '#3f9a86', M4(x, 4.2, z)], [cone(1.4, 2.6, 6), '#fff', M4(x, 6, z)]) } for (let i = 0; i < 4; i++) L.push([new T.IcosahedronGeometry(.8, 1), '#363b5c', M4(-2 + i * 1.9, 2.3, 9, 1, 1.4, 1)], [new T.IcosahedronGeometry(.6, 1), '#fff', M4(-2 + i * 1.9, 2.2, 9.35, 1, 1.4, 1)], [cone(.22, .6, 4), '#ff9b2f', M4(-2 + i * 1.9, 3, 9.9, 1, 1, 1, HALF)]); return merge(L) };

  /* ── volcano ── */
  const LAVA = hot('#ff6a1f', 2.1), LAVA2 = hot('#ffb52e', 1.9);
  function volcano(n) {
    const S = [.2, 1.9, 3.4, 5.1].map(a => a + n * .5), H = n ? 34 : 44, skin = (x, y, z) => { const a = (Math.atan2(z, x) + TAU) % TAU, f = y / H, w = .1 + .12 * Math.sin(f * 9 + a) ** 2; return S.some((s, i) => Math.abs((a - s - Math.sin(f * 7 + i) * .13 + Math.PI + TAU) % TAU - Math.PI) < w && f > .12 + i * .13) ? f > .7 ? LAVA2 : LAVA : f > .86 ? '#7a4458' : f > .45 ? '#574060' : '#46385a' };
    const g = cyl(7, 31, H, 44, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const f = P.getY(i) / H + .5, k = 1 - .3 * Math.sin(f * Math.PI); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k) } g.translate(0, H / 2, 0);
    const L = [[jag(g, .5, n), skin], [cyl(6.2, 6.2, .8, 18), LAVA2, M4(0, H + .1, 0)]]; seed = 8 + n; for (let i = 0; i < 9; i++) { const r = 3 + i * .75; L.push([new T.IcosahedronGeometry(r, 2), i < 2 ? '#e0785a' : i < 4 ? '#a0667a' : '#75607f', M4(i * 1.5 + q(-2, 2), H + 4 + i * 4.2, q(-2, 2) - i, 1, .85, 1), 'smooth']) } return merge(L);
  }
  const crag = n => { seed = 60 + n; const L = []; for (let i = 0; i < 6; i++) { const h = q(6, 19); L.push([jag(cyl(.4, q(3, 5), h, 6, 2), .5, i + n * 10), i % 2 ? '#5b4668' : '#463856', M4(q(-10, 10), h / 2 - .5, q(-7, 7), 1, 1, 1, q(-.2, .2), 0, q(-.2, .2))]) } L.push([cyl(9, 9, .4, 14), LAVA, M4(q(-4, 4), .2, 6, 1, 1, .6)]); return merge(L) };
  const columns = () => { seed = 31; const L = []; for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const h = Math.max(2, 17 - Math.hypot(i, j * 1.3) * 4 + q(-2, 2)); L.push([cyl(1.95, 1.95, h, 6), (i + j) % 2 ? '#5a4a70' : '#6b5880', M4(i * 3.4 + (j % 2) * 1.7, h / 2, j * 3)]) } return merge(L) };

  /* ── space ── (these float, so each is built around its own centre) */
  const orb = (r, a, b, n) => [new T.IcosahedronGeometry(r, 5), (x, y, z) => n === 0 ? (Math.sin(y / r * 9 + Math.sin(x / r * 3) * .5) > .1 ? a : b) : n === 1 ? (Math.sin(x / r * 4 + y / r * 2) + Math.sin(z / r * 5 - y / r * 3) > .5 ? b : a) : a, null, 'smooth'];
  const dents = (L, r, c, k = 9) => { for (let i = 0; i < k; i++) { const u = q(-1, 1), a = q(TAU), w = Math.sqrt(1 - u * u); L.push([new T.SphereGeometry(r * q(.1, .24), 12, 8), c, M4(Math.cos(a) * w * r * .95, u * r * .95, Math.sin(a) * w * r * .95), 'smooth']) } };
  const halo = (r, R, c, t) => [new T.RingGeometry(r, R, 48), c, M4(0, 0, 0, 1, 1, 1, HALF + t, 0, 0)];
  function planet(n, r) { seed = 90 + n; const C = [['#ffb26b', '#ff8a6b'], ['#5fd0c5', '#3a8fd6'], ['#d9cdf5', '#a593d6']][n], L = [orb(r, C[0], C[1], n)]; if (n === 0) L.push(halo(r * 1.35, r * 1.62, '#ffe3a8', .35), halo(r * 1.68, r * 1.95, '#ff9ec0', .35)); if (n === 1) L.push([new T.SphereGeometry(r * .5, 14, 8), '#fff', M4(0, r * .78, 0, 1, .55, 1), 'smooth']); if (n === 2) dents(L, r, C[1], 12); return merge(L) }
  const belt = () => { seed = 44; const L = []; for (let i = 0; i < 9; i++) L.push([rock(q(1.2, 3.8), .2, i), i % 3 ? '#8d7bb8' : '#b59fd6', M4(q(-16, 16), q(-7, 7), q(-10, 10))]); return merge(L) };
  const station = () => { const L = [[cyl(2.6, 2.6, 9, 14), '#e6e9fa', M4(0, 0, 0)], [cyl(1.6, 2.6, 2, 14), '#ff7a4d', M4(0, 5.5, 0)], [new T.TorusGeometry(9, 1.1, 8, 30), '#c3cbe8', M4(0, 0, 0, 1, 1, 1, HALF)], [new T.TorusGeometry(9, .5, 6, 30), hot('#ffe08a', 1.6), M4(0, .85, 0, 1, 1, 1, HALF)]]; for (let i = 0; i < 4; i++) L.push([box(7, .7, .7), '#8d97bd', M4(Math.cos(i * HALF) * 5.5, 0, Math.sin(i * HALF) * 5.5, 1, 1, 1, 0, -i * HALF)]); for (const s of [-1, 1]) L.push([box(9, .2, 4), '#3f6fe0', M4(15 * s, 0, 0)], [box(9, .24, .3), '#cfe0ff', M4(15 * s, 0, 0)]); return merge(L) };

  const lands = makeLands({ merge, M4, box, jag, rock, hot, cyl, cone });

  /* every kind of scenery is one instanced mesh; `cap` is the most that can be in view */
  const mat = lit({ vertexColors: true, side: T.DoubleSide }), kinds = {}, D = new T.Object3D();
  const def = (k, geo, cap = 16) => { const m = new T.InstancedMesh(geo, mat, cap); m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); kinds[k] = { m, cap, o: [] } };
  for (let i = 0; i < 3; i++) def('island' + i, island(i * 7.3 + 1)), def('block' + i, block(i), 44), def('tower' + i, tower(i), 30);
  for (let i = 0; i < 2; i++) def('mesa' + i, mesa(i)), def('berg' + i, berg(i), 24), def('peak' + i, peak(i)), def('volcano' + i, volcano(i)), def('crag' + i, crag(i), 24);
  def('pyramid', pyramid()); def('arch', arch()); def('dune', dune(), 30); def('cacti', cacti(), 24); def('oasis', oasis()); def('spires', spires()); def('camp', camp()); def('columns', columns());
  for (let i = 0; i < 3; i++) def('planet' + i, planet(i, 10), 14); def('belt', belt(), 30);
  for (let i = 0; i < 2; i++) def('cane' + i, lands.bigCane(i), 24), def('icecream' + i, lands.icecream(i)), def('grove' + i, lands.grove(i), 40), def('manor' + i, lands.manor(i)), def('dead' + i, lands.deadTree(i), 30);
  for (let i = 0; i < 3; i++) def('lolly' + i, lands.lolly(i), 20), def('giant' + i, lands.giant(i), 44);
  def('gums', lands.gums(), 40); def('cookie', lands.cookieHouse()); def('donuts', lands.donuts()); def('shrooms', lands.shrooms(), 24); def('patch', lands.patch(), 30); def('graves', lands.graves()); def('cauldron', lands.cauldron()); def('station', station());
  const put = (k, at, x, s = 1, r = rnd(TAU), sy = 1, y = FLOOR) => { const K = kinds[k]; if (K.o.length < K.cap) K.o.push({ at, x, s, r, sy, y }) };
  const side = (a, b) => pick([-1, 1]) * rnd(a, b), n3 = () => Math.floor(rnd(3)), n2 = () => Math.floor(rnd(2));

  const WORLDS = [
    { name: 'islands', step: 24, amb: 0, row: at => put('island' + n3(), at, rnd(-110, 110), rnd(.8, 1.7)), pal: [
      { top: '#2fa9e6', mid: '#8fe0f2', hor: '#fff0cf', sun: '#fffbe0', cloud: '#ffffff', g1: '#2fb6c4', g2: '#6fdcdc', hemi: '#e6fbff', gnd: '#a9b6e8', key: '#fff3d6', stars: 0, aur: 0 },
      { top: '#3f7fe0', mid: '#ffc58a', hor: '#ffe3a3', sun: '#fff2b0', cloud: '#fff1dc', g1: '#3e9fb8', g2: '#8fd0cf', hemi: '#fff0d6', gnd: '#c79ad0', key: '#ffd89a', stars: 0, aur: 0 }] },
    { name: 'city', step: BLOCK, amb: 0, row: at => { for (let i = -4; i <= 4; i++) { const tall = Math.abs(i) > 1 && Math.random() < (Math.abs(i) === 2 ? .42 : .6); put((tall ? 'tower' : 'block') + n3(), at, i * BLOCK, 1, 0, tall ? rnd(.7, 1.05) : rnd(.8, 1.15)) } }, pal: [
      { top: '#4b3fa8', mid: '#e2719d', hor: '#ffb98a', sun: '#ffd98a', cloud: '#ffd3cf', g1: '#4d4a78', g2: '#ffe08a', hemi: '#ffdfe6', gnd: '#7d6fd0', key: '#ffc08a', stars: .25, aur: 0 },
      { top: '#141a50', mid: '#3f43a0', hor: '#9a86dd', sun: '#f3ecff', cloud: '#a9a8e8', g1: '#2d2f5e', g2: '#ffe08a', hemi: '#c4c8ff', gnd: '#5a4da8', key: '#ccccff', stars: 1, aur: 0 }] },
    { name: 'candy', step: 25, amb: 5, row: (at, i) => { // canes lean over the flight path from both sides
      put('gums', at, rnd(-100, 100), rnd(.8, 1.5)); put('gums', at + 12, rnd(-120, 120), rnd(.7, 1.2)); const s = i % 2 ? 1 : -1, c = 'cane' + (i % 4 > 1 ? 1 : 0); if (i % 3 < 2) put(c, at + 6, s * rnd(19, 25), rnd(.95, 1.12), s > 0 ? Math.PI : 0); put('cane' + n2(), at + 14, side(42, 105), rnd(.7, 1.25)); put('lolly' + n3(), at + 3, side(27, 90), rnd(.8, 1.35), rnd(-.5, .5));
      const k = i % 4; if (k === 0) put('icecream' + n2(), at, side(52, 105), rnd(.95, 1.5)); if (k === 1) put('cookie', at, side(8, 62), rnd(1, 1.5), rnd(-.5, .5)); if (k === 2) put('donuts', at, side(12, 75), rnd(1, 1.7), rnd(-.5, .5)) }, pal: [
      { top: '#6fb7f2', mid: '#ffc4e1', hor: '#fff0dc', sun: '#fffbe6', cloud: '#ffe3f1', g1: '#ff9ec6', g2: '#fff0f7', hemi: '#fff0f8', gnd: '#f0a0d0', key: '#fff2dc', stars: 0, aur: 0, puff: .7 },
      { top: '#5a3fb0', mid: '#e58ad8', hor: '#ffd0c0', sun: '#fff0c8', cloud: '#e6b8f2', g1: '#b56ad0', g2: '#f0c4f5', hemi: '#ffdff6', gnd: '#9a5fd0', key: '#ffd8d0', stars: .5, aur: 0 }] },
    { name: 'forest', step: 20, amb: 6, row: (at, i) => { // the trunks stand well clear of the lanes, the tops are out of sight
      for (const s of [-1, 1]) { put('giant' + n3(), at + rnd(8), s * rnd(20, 36), rnd(.8, 1.05), rnd(TAU), rnd(.95, 1.15)); put('giant' + n3(), at + rnd(12), s * rnd(42, 100), rnd(.9, 1.35), rnd(TAU), rnd(.95, 1.25)) } put('grove' + n2(), at, rnd(-50, 50), rnd(.9, 1.5)); put('grove' + n2(), at + 8, side(40, 120), rnd(1, 1.7)); if (i % 3 === 1) put('shrooms', at, rnd(-34, 34), rnd(.9, 1.6)) }, pal: [
      { top: '#3fa08c', mid: '#a4dc9a', hor: '#f3f5c0', sun: '#fffbd0', cloud: '#eefbe0', g1: '#3f9a5a', g2: '#8fd070', hemi: '#f4ffdc', gnd: '#5fa890', key: '#ffefb0', stars: 0, aur: 0, puff: .45 },
      { top: '#40306e', mid: '#e0785a', hor: '#ffcf87', sun: '#fff0b0', cloud: '#ffd6b0', g1: '#6a6a4a', g2: '#e59a4a', hemi: '#ffe6c0', gnd: '#8a5a8a', key: '#ffc070', stars: .2, aur: 0, puff: .45 }] },
    { name: 'desert', step: 26, amb: 3, row: (at, i) => { put('dune', at, rnd(-120, 120), rnd(.7, 1.5), rnd(-.5, .5)); put('dune', at + 9, rnd(-120, 120), rnd(.6, 1.2), rnd(-.5, .5)); put('cacti', at + 5, rnd(-70, 70), rnd(.9, 1.4)); const k = i % 4; if (k === 0) put('mesa0', at, side(58, 110), rnd(.9, 1.7), rnd(TAU), rnd(.9, 1.5)); if (k === 1) put(pick(['pyramid', 'arch']), at, side(24, 80), rnd(1, 1.8), rnd(-.6, .6)); if (k === 2) put('mesa1', at, side(44, 95), rnd(1, 1.7), rnd(TAU), rnd(1, 1.6)); if (k === 3) put('oasis', at, rnd(-60, 60), rnd(.9, 1.4)) }, pal: [
      { top: '#2b93dd', mid: '#9fdcec', hor: '#ffe2ae', sun: '#fff6cf', cloud: '#fff3df', g1: '#efb469', g2: '#fbd592', hemi: '#fff2d8', gnd: '#e0a080', key: '#ffe6b0', stars: 0, aur: 0 },
      { top: '#1f2468', mid: '#7a58b4', hor: '#f0a78f', sun: '#fff0d6', cloud: '#c9a8dc', g1: '#a56f8c', g2: '#c98fa0', hemi: '#e6d0ff', gnd: '#7a58b0', key: '#ffc8b0', stars: .9, aur: 0 }] },
    { name: 'glacier', step: 26, amb: 1, row: (at, i) => { put('berg' + n2(), at, rnd(-90, 90), rnd(.7, 1.5)); put('berg' + n2(), at + 11, rnd(-120, 120), rnd(.6, 1.2)); const k = i % 3; if (k === 0) put('peak' + n2(), at, side(55, 110), rnd(1, 1.6), rnd(-.6, .6)); if (k === 1) put('spires', at, side(44, 90), rnd(.9, 1.6)); if (k === 2) put('camp', at, side(8, 60), rnd(1, 1.4), rnd(-.5, .5)) }, pal: [
      { top: '#3b8fe2', mid: '#a4def5', hor: '#eefaff', sun: '#ffffff', cloud: '#ffffff', g1: '#e2f4ff', g2: '#46a9dc', hemi: '#eaf8ff', gnd: '#8fb4ee', key: '#fff6e6', stars: 0, aur: 0 },
      { top: '#0f1c56', mid: '#2c6f9f', hor: '#a0e2dc', sun: '#f0fffa', cloud: '#a8cdf0', g1: '#9cc4ea', g2: '#2a5fae', hemi: '#c4ecff', gnd: '#5a72c4', key: '#cfeaff', stars: 1, aur: 1 }] },
    { name: 'spooky', step: 25, amb: 7, row: (at, i) => { put('patch', at, rnd(-90, 90), rnd(.9, 1.6)); put('dead' + n2(), at + 6, side(24, 100), rnd(.8, 1.4)); put('dead' + n2(), at + 13, side(40, 110), rnd(1, 1.7)); put('patch', at + 12, rnd(-120, 120), rnd(.7, 1.3)); const k = i % 4; if (k === 0 || k === 2) put('manor' + (k >> 1), at, (i % 8 > 3 ? 1 : -1) * (k ? -1 : 1) * rnd(34, 78), rnd(1, 1.5), rnd(-.4, .4)); if (k === 1) put('graves', at, rnd(-50, 50), rnd(1, 1.5), rnd(-.4, .4)); if (k === 3) put('cauldron', at, side(8, 50), rnd(1, 1.6)) }, pal: [
      { top: '#14143c', mid: '#2f5a78', hor: '#9fd9a0', sun: '#fff6cf', cloud: '#7f9fc0', g1: '#2f5550', g2: '#7fe08a', hemi: '#d0ffe0', gnd: '#5a4fa0', key: '#d8f0d0', stars: .9, aur: 0, puff: .7 },
      { top: '#1c0f38', mid: '#6a2f7c', hor: '#ff9a5c', sun: '#ffe9b0', cloud: '#a06fb0', g1: '#46305c', g2: '#c98cff', hemi: '#ffd8e0', gnd: '#5a3f9a', key: '#ffc090', stars: 1, aur: 0 }] },
    { name: 'volcano', step: 28, amb: 2, row: (at, i) => { put('crag' + n2(), at, rnd(-100, 100), rnd(.8, 1.5)); put('crag' + n2(), at + 12, rnd(-120, 120), rnd(.7, 1.3)); if (i % 2) put('volcano' + n2(), at, (i % 4 > 1 ? 1 : -1) * rnd(48, 100), rnd(.9, 1.35)); else put('columns', at, side(14, 80), rnd(.9, 1.6)) }, pal: [
      { top: '#33206a', mid: '#9c4a90', hor: '#f0a0b0', sun: '#ffe08a', cloud: '#b78aa6', g1: '#40304f', g2: '#ff7a24', hemi: '#ffd6cc', gnd: '#b0507a', key: '#ffb98a', stars: .2, aur: 0 },
      { top: '#150f38', mid: '#4f2a72', hor: '#b8648f', sun: '#ffc28a', cloud: '#7e5c84', g1: '#2c2240', g2: '#ff6a1f', hemi: '#e8b8d0', gnd: '#8a3a6a', key: '#ff9f80', stars: .8, aur: 0 }] },
    { name: 'space', step: 24, amb: 4, row: (at, i) => { put('belt', at, rnd(-110, 110), rnd(.7, 1.4), rnd(TAU), 1, rnd(-44, -16)); put('planet' + n3(), at + 8, rnd(-90, 90), rnd(.3, .8), rnd(TAU), 1, rnd(-48, -24)); const k = i % 4; if (k === 1) put('planet' + n3(), at, side(62, 105), rnd(1.6, 2.6), rnd(TAU), 1, rnd(-22, 14)); if (k === 3) put('station', at, side(32, 70), rnd(.9, 1.4), rnd(TAU), 1, rnd(-24, 4)); if (k === 2) put('belt', at, side(36, 90), rnd(.8, 1.3), rnd(TAU), 1, rnd(-6, 18)) }, pal: [
      { top: '#0d0b33', mid: '#33237f', hor: '#7a4fc0', sun: '#fff3c9', cloud: '#a78be0', g1: '#19134f', g2: '#b04fc4', hemi: '#e6dcff', gnd: '#7a5fd0', key: '#fff0d8', stars: 1, aur: 0, puff: 0 },
      { top: '#071436', mid: '#164a80', hor: '#2f93a8', sun: '#e6fff6', cloud: '#7fc4d6', g1: '#0c1c4a', g2: '#2fb8a8', hemi: '#d6f6ff', gnd: '#3f74c0', key: '#e6fff4', stars: 1, aur: .6, puff: 0 }] },
  ];
  for (const w of WORLDS) w.pal.forEach(t => t.puff ??= 1); // puff: how much cloud there is
  for (const w of WORLDS) w.pal = w.pal.map(t => { const o = {}; for (const k in t) o[k] = typeof t[k] === 'string' ? new T.Color(t[k]) : t[k]; return o });
  const TYPE = { islands: 0, city: 1, desert: 2, glacier: 3, volcano: 4, space: 5, candy: 6, forest: 7, spooky: 8 };

  /* ground: one plane that paints two worlds at once, split by a border that travels towards the camera */
  const U = { gA: { value: 0 }, gB: { value: 0 }, a1: { value: new T.Color() }, a2: { value: new T.Color() }, b1: { value: new T.Color() }, b2: { value: new T.Color() }, gZ: { value: -999 }, gW: { value: 0 }, gT: { value: 0 } };
  const mG = flat({ color: '#fff' }), was = mG.onBeforeCompile; mG.onBeforeCompile = s => {
    was(s); Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vG;\n' + s.vertexShader.replace('#include <project_vertex>', 'vG=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
    s.fragmentShader = `varying vec3 vG;uniform float gA,gB,gZ,gW,gT;uniform vec3 a1,a2,b1,b2;
    float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}
    float crack(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),r=o+vec2(gh(i+o),gh(i+o+57.))*.86-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
    vec3 ground(float k,vec3 c,vec3 d,vec2 p,float fade){
      if(k<.5){float n=gn(vec2(p.x*.09,p.y*.3+gT*.5)+gn(p*.05)*2.);return mix(c,d,smoothstep(.7,.76,n)*.45*fade);}
      if(k<1.5){float x=abs(fract(p.x/37.)-.5)*37.,y=abs(fract(p.y/37.+.5)-.5)*37.,s=sign(fract(p.x/37.)-.5);vec3 o=c*(1.+.15*gn(p*.4));
        o=mix(o,d,step(x,.22)*step(.5,fract(p.y/5.))*step(4.,y)*.8*fade);o=mix(o,vec3(.9),step(y,.22)*step(.5,fract(p.x/5.))*step(4.,x)*.5*fade);
        float v=p.y/11.+s*gT*1.3+floor(p.x/37.)*.37,h=gh(vec2(floor(v),floor(p.x/18.5)));float car=step(abs(x-1.9),.75)*step(abs(fract(v)-.5),.14)*step(.45,h);vec3 cc=h>.82?vec3(1.,.3,.3):h>.63?vec3(.3,.7,1.):vec3(1.,.85,.5);return mix(o,cc,car);}
      if(k<2.5){float w=sin(p.y*.42+p.x*.1+gn(p*.05)*9.)*.5+.5;return mix(mix(c,c*.9,gn(p*.03)),d,w*w*.6*fade);}
      if(k<3.5){float e=crack(p*.055+gn(p*.12)*.2);return mix(mix(d,c,smoothstep(.09,.14,e)),mix(d*1.25,c,.5),smoothstep(.05,.09,e)*smoothstep(.17,.12,e));}
      if(k>7.5){vec2 w=p*.03;float n=gn(w+vec2(gT*.05,0.))*.65+gn(w*3.-vec2(gT*.08,0.))*.35;vec3 o=c*(.8+.45*gn(p*.3));return mix(o,d,smoothstep(.5,.85,n)*.6*(.6+.4*fade));}
      if(k>6.5){float n=gn(p*.16)*.6+gn(p*.5)*.4;vec3 o=mix(c*.86,c*1.12,gn(p*.05));o=mix(o,d,smoothstep(.55,.62,n)*.55*fade);float w=abs(p.x-sin(p.y*.021)*26.-sin(p.y*.05)*7.);return mix(mix(o,vec3(.96,.92,.7),smoothstep(9.,8.2,w)),mix(vec3(.25,.68,.78),vec3(.75,.95,.95),smoothstep(.68,.74,gn(vec2(p.x*.3,p.y*.16+gT*2.)))),smoothstep(7.4,6.9,w));}
      if(k>5.5){float w=sin(p.x*.085+sin(p.y*.06)*2.2+gn(p*.03)*5.)+sin(p.y*.05);vec3 o=mix(c,d,smoothstep(.25,.38,w)*.75);
        vec2 s=p*.42,i=floor(s),f=fract(s)-.5;float h=gh(i),a=h*40.;vec2 g=vec2(f.x*cos(a)-f.y*sin(a),f.x*sin(a)+f.y*cos(a));vec3 q=h>.92?vec3(1.,.82,.25):h>.84?vec3(.37,.84,.77):h>.76?vec3(1.):vec3(.65,.5,.94);return mix(o,q,step(.68,h)*step(abs(g.x),.3)*step(abs(g.y),.09)*fade);}
      if(k>4.5){vec2 w=p*.022+vec2(gn(p*.013)*2.4,gn(p*.013+40.)*2.4);float n=gn(w)*.6+gn(w*2.3)*.3+gn(w*5.)*.1;vec3 o=mix(c,d,smoothstep(.42,.85,n)*.75);o=mix(o,vec3(.25,.55,1.),smoothstep(.55,.9,gn(w*.8+9.))*.3);
        vec2 s=p*.32,i=floor(s);float h=gh(i);vec2 f=fract(s)-.5-(vec2(gh(i+3.),gh(i+7.))-.5)*.6;return o+step(.8,h)*smoothstep(.13,.03,length(f))*(.6+.4*sin(gT*3.+h*60.))*fade;}
      float e=crack(p*.06+gn(p*.1)*.35),g=.75+.25*sin(gT*2.+gn(p*.08)*9.);vec3 o=c*(.85+.4*gn(p*.25));o=mix(o,d*g,smoothstep(.16,.05,e));return mix(o,vec3(1.,.85,.35),smoothstep(.06,.0,e)*g);}
    ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    {vec2 p=vec2(vG.x,gW-vG.z);float fade=smoothstep(-210.,-50.,vG.z),e=gZ+(gn(vec2(vG.x*.06,gW*.0+3.))-.5)*26.+(gn(vec2(vG.x*.3,9.))-.5)*5.-vG.z;
      vec3 A=e<1.?ground(gA,a1,a2,p,fade):vec3(0.),B=e>-1.?ground(gB,b1,b2,p,fade):vec3(0.);diffuseColor.rgb=mix(A,B,smoothstep(-.6,.6,e));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.97,.88),smoothstep(3.,1.6,abs(e))*.75);}`) };
  mG.customProgramCacheKey = () => 'ground'; const gg = new T.PlaneGeometry(900, 560, 8, 60); gg.rotateX(-HALF); const ground = new T.Mesh(gg, mG); ground.position.set(0, FLOOR, -220); ground.frustumCulled = false; scene.add(ground);

  /* things in the air: snow, embers, blowing sand */
  const NA = 90, mA = flat({ color: '#fff' }), air = new T.InstancedMesh(new T.IcosahedronGeometry(.075, 0), mA, NA); air.frustumCulled = false; scene.add(air); const flakes = Array.from({ length: NA }, () => ({ x: rnd(-22, 22), y: rnd(-10, 13), z: rnd(-80, 8), p: rnd(TAU) })), AIR = [null, { c: '#ffffff', vy: -2.2, sx: 1, s: 1.15 }, { c: '#ffb04a', vy: 2.6, sx: .8, s: 1.1 }, { c: '#fff0c8', vy: -.1, sx: 5, s: .75 }, { c: '#ffffff', vy: 0, sx: 1, s: .8 }, { c: '#ff8fc0', vy: -1.4, sx: 1.5, s: 1.1 }, { c: '#eaff8a', vy: .25, sx: 1, s: 1.15 }, { c: '#a8ff9a', vy: 1.2, sx: 1, s: 1.1 }].map(a => a && { ...a, c: new T.Color(a.c) });

  /* the route */
  let warm = 5; /* everything is sent to the graphics card in the first frames, so crossing a border never stutters */ let way = 0, origin = 1e9, next = 0, count = 0, lastW = -1; const out = {}, tc = new T.Color();
  const leg = at => at < origin ? 0 : Math.floor((at - origin) / LEN), worldOf = l => WORLDS[l % WORLDS.length], palOf = l => { const p = worldOf(l).pal; return p[Math.floor(l / WORLDS.length) % p.length] };
  function fillAhead() { while (next < way + FAR + 45) { const l = leg(next), w = worldOf(l); if (l !== lastW) { lastW = l; count = 0; if (l) next = origin + l * LEN + (w.step === BLOCK ? BLOCK / 2 : 10) } w.row(next, count++); next += w.step } }
  function home() { for (const k in kinds) kinds[k].o.length = 0; way = 0; origin = 1e9; next = -50; lastW = -1; count = 0; fillAhead() } // back over the islands
  home();
  return {
    WORLDS, tools: { lands, planet, building, jag, rock, hot }, put, get way() { return way }, ahead: z => worldOf(leg(way + z)).name, legAhead: z => leg(way + z), home, begin() { origin = Math.round(way / BLOCK) * BLOCK }, jump(n) { for (const k in kinds) kinds[k].o.length = 0; way = origin + n; next = way - 50; lastW = -1; fillAhead() }, get name() { return worldOf(leg(way)).name }, get leg() { return leg(way) },
    update(dt, move, t, px) { // returns the blended palette
      way += move; fillAhead(); warm--;
      for (const k in kinds) { const { m, o } = kinds[k]; for (let i = o.length; i--;) if (way - o[i].at > 45) { o[i] = o.at(-1); o.pop() } m.visible = o.length > 0 || warm > 0; m.count = o.length; if (!o.length) continue; for (let i = 0; i < o.length; i++) { const p = o[i]; D.position.set(p.x, p.y, way - p.at); D.rotation.set(0, p.r, 0); D.scale.set(p.s, p.s * p.sy, p.s); D.updateMatrix(); m.setMatrixAt(i, D.matrix) } m.instanceMatrix.needsUpdate = true }
      const l = leg(way), A = palOf(l), B = palOf(l + 1), ahead = origin > 1e8 ? 1e4 : origin + (l + 1) * LEN - way, k = ss(215, 25, ahead); // the sky has turned by the time he crosses the border
      U.gA.value = TYPE[worldOf(l).name]; U.gB.value = TYPE[worldOf(l + 1).name]; U.a1.value.copy(A.g1); U.a2.value.copy(A.g2); U.b1.value.copy(B.g1); U.b2.value.copy(B.g2); U.gZ.value = -ahead; U.gW.value = way; U.gT.value = t % 1000;
      if (l && origin < 1e8 && LEN - ahead < 60) { U.gB.value = U.gA.value; U.b1.value.copy(A.g1); U.b2.value.copy(A.g2); U.gZ.value = LEN - ahead; const P = palOf(l - 1); U.gA.value = TYPE[worldOf(l - 1).name]; U.a1.value.copy(P.g1); U.a2.value.copy(P.g2) } // the last strip of the old world, still under him
      for (const n in A) out[n] = typeof A[n] === 'number' ? lerp(A[n], B[n], k) : (out[n] ??= new T.Color()).lerpColors(A[n], B[n], k);
      const a = AIR[k < .5 ? worldOf(l).amb : worldOf(l + 1).amb], amt = Math.abs(k * 2 - 1); air.visible = !!a && amt > .02;
      if (air.visible) { mA.color.copy(a.c); flakes.forEach((f, i) => { f.z += move * .9 + dt * 2; f.y += a.vy * dt; f.x += Math.sin(t * 1.6 + f.p) * dt * 1.6; if (f.z > 9) { f.z = -rnd(60, 95); f.x = px * .5 + rnd(-22, 22); f.y = rnd(-10, 13) } if (f.y < -11) f.y = 13; if (f.y > 13.5) f.y = -10; D.position.set(f.x, f.y, f.z); D.rotation.set(0, 0, 0); const s = a.s * amt * (.7 + .5 * Math.sin(f.p * 7) ** 2); D.scale.set(s * a.sx, s, s); D.updateMatrix(); air.setMatrixAt(i, D.matrix) }); air.instanceMatrix.needsUpdate = true }
      return out;
    },
  };
}
