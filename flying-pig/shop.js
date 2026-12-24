/* ───────── the shop: catalogue, save data, dressing the pig, and the shop screen ─────────
   To add an item, add a row to ITEMS below. Price 0 means everyone owns it from the start. */
import * as T from 'three';
const TAU = Math.PI * 2, HALF = Math.PI / 2;

export function makeShop(K) { // K: helpers handed over by game.js
  const { merge, M4, box, part, MD, Bits, lit, flat, G, Snd, $, rnd, pick, damp, body, wings, pigParts, tail, shockRims, collar, scarfM, R } = K;
  const cyl = (a, b, h, n = 16) => new T.CylinderGeometry(a, b, h, n), ball = (r, d = 2) => new T.IcosahedronGeometry(r, d), cone = (r, h, n = 14) => new T.ConeGeometry(r, h, n), torus = (r, t, a = TAU) => new T.TorusGeometry(r, t, 8, 22, a), dome = r => new T.SphereGeometry(r, 18, 8, 0, TAU, 0, HALF);
  const flatShape = (pts, d = .12) => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }) };
  const ringOf = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i));

  /* hats sit on y = 0, the top of his head */
  const HATS = {
    party: () => [[cone(.36, .85), '#3568f0', M4(0, .4, 0)], [torus(.36, .05), '#ffd23f', M4(0, .02, 0, 1, 1, 1, HALF)], [ball(.13), '#ffd23f', M4(0, .86, 0)], ...ringOf(6, (a, i) => [ball(.055, 1), i % 2 ? '#ff7a2f' : '#fff', M4(Math.cos(a) * (i % 2 ? .24 : .17), i % 2 ? .3 : .47, Math.sin(a) * (i % 2 ? .24 : .17))])],
    cowboy: () => [[cyl(.8, .74, .07, 24), '#a5633f', M4(0, .05, 0, 1.15, 1, .85)], [cyl(.33, .44, .5), '#b9744a', M4(0, .32, 0)], [cyl(.45, .455, .12), '#ea3546', M4(0, .15, 0)], [ball(.09, 1), '#ffd23f', M4(0, .16, .45)]],
    chef: () => [[cyl(.4, .4, .42), '#ffffff', M4(0, .2, 0)], ...ringOf(6, a => [ball(.25), '#ffffff', M4(Math.cos(a) * .27, .55, Math.sin(a) * .27), 'smooth']), [ball(.32), '#ffffff', M4(0, .64, 0), 'smooth']],
    cone: () => [[box(.95, .08, .95), '#ff7a2f', M4(0, .04, 0)], [cyl(.07, .36, .85), '#ff7a2f', M4(0, .48, 0)], [cyl(.2, .265, .19), '#ffffff', M4(0, .46, 0)]],
    flower: () => [...ringOf(9, (a, i) => [ball(.17, 1), ['#ff5d8f', '#ffd23f', '#ffffff', '#7a4ff0'][i % 4], M4(Math.cos(a) * .46, .06, Math.sin(a) * .46, 1, .75, 1)]), ...ringOf(9, a => [ball(.07, 1), '#ffb21f', M4(Math.cos(a) * .5, .18, Math.sin(a) * .5)]), ...ringOf(9, a => [cone(.09, .3, 4), '#3fae5a', M4(Math.cos(a + .35) * .5, 0, Math.sin(a + .35) * .5, 1, 1, 1, HALF, 0, a)])],
    top: () => [[cyl(.66, .66, .07, 26), '#2f2a4d', M4(0, .04, 0)], [cyl(.43, .38, .72, 22), '#3a345e', M4(0, .4, 0)], [cyl(.4, .392, .14, 22), '#ea3546', M4(0, .16, 0)]],
    pirate: () => [[flatShape([[-.85, 0], [-.62, .34], [-.2, .42], [0, .68], [.2, .42], [.62, .34], [.85, 0]], .14), '#2f2a4d', M4(0, .02, .22)], [flatShape([[-.85, 0], [-.62, .34], [-.2, .42], [0, .6], [.2, .42], [.62, .34], [.85, 0]], .14), '#2f2a4d', M4(0, .02, -.38)], [dome(.45), '#3a345e', M4(0, .02, 0)], [box(1.6, .07, .06), '#ffd23f', M4(0, .05, .42)], [ball(.12), '#fff', M4(0, .32, .41)], [ball(.12), '#fff', M4(0, .32, -.43)], [cone(.13, .7, 6), '#ea3546', M4(.62, .48, 0, 1, 1, .5, 0, 0, -.5)]],
    horns: () => [[dome(.5), '#8d97bd', M4(0, 0, 0, 1, .95, 1)], [torus(.5, .07), '#ffc21f', M4(0, .03, 0, 1, 1, 1, HALF)], [box(.1, .06, 1), '#ffc21f', M4(0, .46, 0)], ...[-1, 1].flatMap(s => [[cyl(.13, .17, .3, 10), '#fff4d8', M4(.56 * s, .24, 0, 1, 1, 1, 0, 0, -1.15 * s)], [cone(.13, .46, 10), '#fff4d8', M4(.75 * s, .52, 0, 1, 1, 1, 0, 0, -.2 * s)]])],
    wizard: () => [[cyl(.78, .78, .06, 26), '#5b3fc4', M4(0, .04, 0)], [cyl(.24, .45, .5), '#6d4fe0', M4(0, .3, 0)], [cone(.24, .52), '#6d4fe0', M4(.09, .76, .05, 1, 1, 1, .15, 0, -.4)], [cyl(.43, .455, .12), '#ffd23f', M4(0, .12, 0)], ...ringOf(5, a => [ball(.06, 0), '#ffe98a', M4(Math.cos(a) * .37, .38, Math.sin(a) * .37)])],
    halo: () => [[torus(.44, .075), '#ffe05e', M4(0, .6, 0, 1, 1, 1, HALF)], [torus(.44, .035), '#fffbe0', M4(0, .67, 0, 1, 1, 1, HALF)]],
    crown: () => [[cyl(.47, .43, .3, 20), '#ffc21f', M4(0, .16, 0)], [cyl(.485, .485, .07, 20), '#ffdd5e', M4(0, .05, 0)], ...ringOf(6, a => [cone(.14, .38, 5), '#ffc21f', M4(Math.cos(a) * .38, .44, Math.sin(a) * .38)]), ...ringOf(6, a => [ball(.07, 1), '#fff4d8', M4(Math.cos(a) * .38, .65, Math.sin(a) * .38)]), ...ringOf(6, (a, i) => [ball(.075, 1), i % 2 ? '#ea3546' : '#3568f0', M4(Math.cos(a + .52) * .465, .19, Math.sin(a + .52) * .465)])],
  };

  /* wings: each returns a right wing reaching along +x */
  const feathers = (A, B, C) => K.wingGeo([A, B, C]);
  const WINGS = {
    white: () => K.wingGeo(), gold: () => feathers(['#ffc21f', '#ffd75a'], ['#ffe08a', '#ffc21f'], ['#fff4c4']), candy: () => feathers(['#7fe3ff', '#ff9ed0'], ['#ffe27a', '#9ff0c4'], ['#ffffff']), raven: () => feathers(['#2f2a4d', '#443c70'], ['#5a4f94', '#443c70'], ['#7a6cc4']),
    bat: () => { const s = new T.Shape(); s.moveTo(0, -.28); s.lineTo(.55, -.52); s.lineTo(1.5, -.3); s.quadraticCurveTo(1.32, .05, 1.42, .42); s.quadraticCurveTo(1.1, .2, .92, .62); s.quadraticCurveTo(.66, .3, .42, .66); s.quadraticCurveTo(.26, .34, 0, .42); const g = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1, curveSegments: 6 }), bone = (x, y, l, a) => [box(l, .09, .09), '#4a2f7a', M4(x + Math.cos(a) * l / 2, 0, y + Math.sin(a) * l / 2, 1, 1, 1, 0, -a)]; return merge([[g, '#8a5fe0', M4(0, .02, 0, 1, 1, 1, HALF)], bone(0, -.24, .6, -.4), bone(.55, -.48, .95, .18), bone(.55, -.48, 1.2, 1.2), bone(.55, -.48, 1.25, .75)]) },
    butterfly: () => { const lobe = (rx, rz, x, z, c, a, y = 0) => [cyl(1, 1, .06, 22), c, M4(x, y, z, rx, 1, rz, 0, a)]; return merge([lobe(.78, .5, .72, -.22, '#363b5c', .35), lobe(.68, .4, .72, -.22, '#ff8a2f', .35, .03), lobe(.3, .17, .95, -.3, '#ffe27a', .35, .06), lobe(.5, .42, .5, .5, '#363b5c', -.5), lobe(.4, .32, .5, .5, '#ff5d8f', -.5, .03), lobe(.15, .13, .6, .55, '#fff', -.5, .06)]) },
    robot: () => merge([[box(.5, .14, .5), '#8d97bd', M4(.28, 0, 0)], ...[0, 1, 2].map(i => [box(1.2 - i * .22, .07, .24), i % 2 ? '#d9def2' : '#b4bddd', M4(.95 - i * .1, .02 - i * .03, -.25 + i * .28, 1, 1, 1, 0, -.12 * i)]), [ball(.13, 1), '#5fe3ff', M4(.3, .12, 0)], [box(.1, .1, .75), '#ffc21f', M4(.52, .03, 0)]]),
  };

  /* pig coats: body colour, plus optional patches [colour, size, how many] */
  const PIGS = { pink: {}, ginger: { c: '#f2a05c' }, mint: { c: '#8fe0b8' }, cow: { c: '#f6f1ec', p: ['#3b3654', .2, 22] }, bubble: { c: '#8fb8ff', p: ['#ffffff', .14, 16] }, berry: { c: '#b07af0', p: ['#ffd23f', .1, 20] }, space: { c: '#3d3a80', p: ['#ffffff', .055, 46] }, gold: { c: '#ffc52e' } };
  const isSkin = c => { const h = {}; new T.Color(c).getHSL(h); return h.s > .3 && (h.h > .85 || h.h < .01) };
  const tint = c => { const base = new T.Color(c), lo = base.clone().multiplyScalar(.72); return o => { if (!isSkin(o)) return o; const h = {}; new T.Color(o).getHSL(h); return lo.clone().lerp(base, Math.min(1, Math.max(0, (h.l - .62) / .15))) } };
  function patches([c, r, n]) { // flat blobs laid over the back, top and sides
    let s = n * 7919 + Math.round(r * 1000); const q = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, L = [];
    for (let i = 0; i < n; i++) { const f = i % 4, k = r * (.65 + q() * .6), w = Math.max(.05, .56 - k * .8), a = (q() * 2 - 1) * w, b = (q() * 2 - 1) * w; L.push([ball(1), c, f === 0 ? M4(a, b, .775, k, k * .8, .02) : f === 1 ? M4(a, .682, .12 + b, k, .02, k * .8) : M4(f === 2 ? .668 : -.668, a, .12 + b, .02, k * .8, k), 'smooth']) } return merge(L);
  }

  /* trails: colour of each ribbon over time, plus optional particles */
  const cyc = (a, sp = 1) => { const L = a.map(c => new T.Color(c)), o = new T.Color(); return (t, i) => { const x = (t * sp + i * a.length / 2) % a.length, k = x | 0; return o.lerpColors(L[k], L[(k + 1) % a.length], x - k) } };
  const hsl = new T.Color(), TRAILS = {
    cloud: { sw: ['#ffffff', '#e6f4ff'] }, sunset: { sw: ['#ff7a2f', '#ff5d8f'], f: cyc(['#ff7a2f', '#ff5d8f'], 1.4), w: 1.7 }, ocean: { sw: ['#3fe0d0', '#3568f0'], f: cyc(['#3fe0d0', '#4f8bff'], 1.4), w: 1.7 },
    bubbles: { sw: ['#c9f2ff', '#8fd8ff'], f: cyc(['#c9f2ff', '#8fd8ff']), e: 'dot', c: ['#d8f7ff', '#9fe0ff', '#ffffff'], n: 26 }, petals: { sw: ['#ffc4dc', '#ff8fb8'], f: cyc(['#ffc4dc', '#ff9ec4']), e: 'petal', c: ['#ffc4dc', '#ff8fb8', '#ffffff'], n: 26 },
    hearts: { sw: ['#ff6b8f', '#ff3d6b'], f: cyc(['#ff8fae', '#ff4d78']), w: 1.4, e: 'heart', c: ['#ff3d6b', '#ff6b9a', '#ff9ec0'], n: 16 }, stars: { sw: ['#ffe05e', '#ffb21f'], f: cyc(['#ffe98a', '#ffc21f']), w: 1.4, e: 'star', c: ['#ffd23f', '#fff1a8', '#ffb21f'], n: 20 },
    fire: { sw: ['#ffd23f', '#ff4a2f'], f: cyc(['#ffb23e', '#ff4a2f'], 5), w: 2.2, e: 'dot', c: ['#ffd23f', '#ff8a2f', '#ff4a2f'], n: 48 }, rainbow: { sw: ['#ff5d5d', '#ffd23f', '#4fd67a', '#4f8bff', '#b06bff'], f: (t, i) => hsl.setHSL((t * .9 + i * .5) % 1, 1, .64), w: 2.6, e: 'star', c: ['#ff5d5d', '#ffd23f', '#4fd67a', '#4f8bff', '#b06bff'], n: 14 },
  };

  /* scarves: col = collar colour, w = width, len = length, twin = two tails, d = pattern painted on a 64 x 256 cloth, end = shape of the loose end */
  const fill = (x, c, a = 0, b = 256) => { x.fillStyle = c; x.fillRect(0, a, 64, b - a) }, bands = (...C) => x => { const h = 256 / C.length; C.forEach((c, i) => fill(x, c, i * h, (i + 1) * h + 1)) }, blob = (x, c, X, Y, r) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill() };
  const star5 = (x, c, X, Y, r) => { x.fillStyle = c; x.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? r * .45 : r, a = j / 10 * TAU - HALF; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q) } x.fill() };
  const SCARVES = {
    red: { col: '#e8324a', d: bands('#f0344c') }, none: { none: 1 }, blue: { col: '#2f5fe0', d: bands('#3f7bff') }, green: { col: '#1f9e6e', d: bands('#2fc489') },
    candy: { col: '#ea3546', end: 'fork', d: x => { fill(x, '#fff'); x.strokeStyle = '#ea3546'; x.lineWidth = 17; for (let y = -40; y < 300; y += 42) { x.beginPath(); x.moveTo(-10, y + 34); x.lineTo(74, y - 8); x.stroke() } } },
    bee: { col: '#2f2a4d', end: 'point', d: bands(...Array.from({ length: 9 }, (_, i) => i % 2 ? '#2f2a4d' : '#ffd23f')) },
    dots: { col: '#7a4ff0', w: 1.2, d: x => { fill(x, '#7a4ff0'); for (let i = 0; i < 12; i++) for (const X of i % 2 ? [32] : [10, 54]) blob(x, '#fff', X, 12 + i * 22, 8) } },
    racer: { col: '#2f2a4d', w: 1.25, d: x => { fill(x, '#fff'); x.fillStyle = '#2f2a4d'; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) x.fillRect(j * 21.4, i * 21.4, 21.4, 21.4) } },
    ninja: { col: '#2f2a4d', twin: 1, len: 1.35, w: .8, end: 'point', d: x => { fill(x, '#3a345e'); fill(x, '#ff4d5e', 196) } },
    cape: { col: '#ffc21f', w: 3.1, len: .95, d: x => { fill(x, '#ea3546'); x.fillStyle = '#ffc21f'; x.fillRect(0, 238, 64, 18); x.fillRect(0, 0, 4, 256); x.fillRect(60, 0, 4, 256) } },
    flame: { col: '#ff4a2f', w: 1.7, len: 1.2, end: 'flame', d: x => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ff3d2f'); g.addColorStop(.5, '#ff8a2f'); g.addColorStop(1, '#ffe05e'); x.fillStyle = g; x.fillRect(0, 0, 64, 256) } },
    rainbow: { col: '#7a4ff0', w: 1.8, len: 1.4, end: 'fork', d: x => ['#ff5d5d', '#ff9a3f', '#ffd23f', '#4fd67a', '#4f8bff', '#b06bff'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 10.7, 0, 11, 256) }) },
    galaxy: { col: '#3d3a80', w: 3.1, len: 1.1, end: 'fork', d: x => { const g = x.createLinearGradient(0, 0, 64, 256); g.addColorStop(0, '#2f2a6d'); g.addColorStop(.55, '#6d4fe0'); g.addColorStop(1, '#ff6bb5'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 26; i++) blob(x, '#fff', (i * 37 + 5) % 62, (i * 71 + 9) % 250, i % 4 ? 1.2 : 2.2) } },
    royal: { col: '#ffc21f', w: 3.4, len: 1.2, d: x => { fill(x, '#6a2fb5'); for (let i = 0; i < 4; i++) for (const X of i % 2 ? [32] : [18, 46]) star5(x, '#ffd23f', X, 34 + i * 50, 7); x.fillStyle = '#fff'; x.fillRect(0, 0, 7, 256); x.fillRect(57, 0, 7, 256); x.fillRect(0, 226, 64, 30); for (const X of [12, 32, 52]) blob(x, '#2f2a4d', X, 242, 3.4) } },
  };
  const ENDS = { fork: [[64, 256], [32, 214], [0, 256]], point: [[64, 206], [32, 256], [0, 206]], flame: [[64, 226], [56, 256], [45, 208], [32, 256], [20, 208], [8, 256], [0, 226]] };
  const cloth = id => geo('scarf' + id, () => { const o = document.createElement('canvas'), x = o.getContext('2d'), e = ENDS[SCARVES[id].end]; o.width = 64; o.height = 256; if (e) { x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 0); for (const p of e) x.lineTo(...p); x.clip() } SCARVES[id].d(x); return o });
  const clothMap = id => geo('scarfmap' + id, () => { const t = new T.CanvasTexture(cloth(id)); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t });

  const ITEMS = {
    hat: [['none', 'No hat', 0], ['party', 'Party hat', 60], ['cone', 'Traffic cone', 90], ['cowboy', 'Cowboy', 140], ['chef', 'Chef', 180], ['flower', 'Flower crown', 220], ['top', 'Top hat', 300], ['pirate', 'Pirate', 380], ['horns', 'Horned helm', 460], ['wizard', 'Wizard', 560], ['halo', 'Halo', 750], ['crown', 'Crown', 1200]],
    trail: [['cloud', 'Cloud', 0], ['sunset', 'Sunset', 80], ['ocean', 'Ocean', 80], ['bubbles', 'Bubbles', 180], ['petals', 'Petals', 240], ['hearts', 'Hearts', 320], ['stars', 'Stars', 420], ['fire', 'Fire', 650], ['rainbow', 'Rainbow', 1000]],
    scarf: [['red', 'Classic', 0], ['none', 'No scarf', 0], ['blue', 'Blue', 50], ['green', 'Green', 50], ['candy', 'Candy cane', 110], ['bee', 'Bumblebee', 150], ['dots', 'Polka dot', 200], ['racer', 'Racer', 260], ['ninja', 'Ninja tails', 380], ['cape', 'Hero cape', 500], ['flame', 'Flame', 620], ['rainbow', 'Rainbow', 800], ['galaxy', 'Galaxy cape', 1000], ['royal', 'Royal cape', 1300]],
    wings: [['white', 'Classic', 0], ['candy', 'Candy', 150], ['raven', 'Raven', 220], ['bat', 'Bat', 350], ['butterfly', 'Butterfly', 480], ['robot', 'Robot', 650], ['gold', 'Golden', 1100]],
    pig: [['pink', 'Pink', 0], ['ginger', 'Ginger', 120], ['mint', 'Mint', 120], ['cow', 'Cow pig', 260], ['bubble', 'Bubble', 340], ['berry', 'Berry', 450], ['space', 'Space', 800], ['gold', 'Golden', 1500]],
  };
  const TABS = { hat: 'Hats', scarf: 'Scarves', trail: 'Trails', wings: 'Wings', pig: 'Pigs' }, find = (k, id) => ITEMS[k].find(i => i[0] === id);

  /* save data, checked on the way in */
  const save = { bank: 0, own: [], on: { hat: 'none', scarf: 'red', trail: 'cloud', wings: 'white', pig: 'pink' } };
  try { const d = JSON.parse(localStorage.getItem('fp-save')) || {}; if (d.bank > 0) save.bank = Math.floor(d.bank); if (Array.isArray(d.own)) save.own = d.own.filter(o => typeof o === 'string'); for (const k in ITEMS) if (find(k, d.on?.[k])) save.on[k] = d.on[k] } catch { }
  const write = () => { try { localStorage.setItem('fp-save', JSON.stringify(save)) } catch { } };
  const owns = (k, id) => find(k, id)[2] === 0 || save.own.includes(k + ':' + id);
  for (const k in ITEMS) if (!owns(k, save.on[k])) save.on[k] = ITEMS[k][0][0];

  /* dressing the pig */
  const cache = {}, geo = (key, f) => cache[key] ??= f(), mHat = lit({ vertexColors: true, side: T.DoubleSide }, .45), hat = new T.Mesh(new T.BufferGeometry(), mHat), spots = new T.Mesh(new T.BufferGeometry(), mHat);
  hat.position.set(0, .67, .1); body.add(hat, spots); const worn = {};
  const pigGeo = (id, i) => geo('pig' + id + i, () => { const { p, leg } = pigParts[i], g = part(p, PIGS[id].c ? tint(PIGS[id].c) : undefined); if (leg) g.translate(-p.piv[0], -p.piv[1], -p.piv[2]); return g });
  function wear(look) {
    for (const k in look) { const id = look[k]; if (worn[k] === id) continue; worn[k] = id;
      if (k === 'hat') { hat.visible = id !== 'none'; if (hat.visible) hat.geometry = geo('hat' + id, () => merge(HATS[id]())) }
      if (k === 'scarf') { const c = SCARVES[id]; collar.visible = !c.none; if (!c.none) { collar.material.color.set(c.col); scarfM.map = clothMap(id) } }
      if (k === 'wings') for (const w of wings) w.children[0].geometry = geo('wing' + id, WINGS[id]);
      if (k === 'pig') { pigParts.forEach((q, i) => q.m.geometry = pigGeo(id, i)); const c = PIGS[id]; tail.material.color.set(c.c || '#f38fb9'); shockRims.forEach(m => m.material.color.set(c.c || '#d76f9c')); spots.visible = !!c.p; if (c.p) spots.geometry = geo('spot' + id, () => patches(c.p)) } }
  }
  wear(save.on);

  /* trail particles */
  const heart = (() => { const s = new T.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(-.75, 0, -.55, .55, -.24, .5); s.bezierCurveTo(-.08, .48, 0, .32, 0, .24); s.bezierCurveTo(0, .32, .08, .48, .24, .5); s.bezierCurveTo(.55, .55, .75, 0, 0, -.5); return new T.ShapeGeometry(s, 6) })();
  const starG = (() => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .24 : .56, a = i / 10 * TAU + HALF; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } return new T.ShapeGeometry(s) })();
  const mP = flat({ side: T.DoubleSide }), pools = { heart: new Bits(heart, mP, 60), star: new Bits(starG, mP, 70), petal: new Bits(new T.CircleGeometry(.4, 8), mP, 70), dot: new Bits(ball(.3, 1), mP, 110) };
  function trail(dt, wz, tips, live) {
    const d = TRAILS[worn.trail]; if (live && d.e && Math.random() < dt * d.n) { const p = pick(tips), big = d.e === 'heart' || d.e === 'star'; pools[d.e].add({ x: p.x + rnd(-.15, .15), y: p.y + rnd(-.15, .15), z: p.z + .3, vx: rnd(-1.4, 1.4), vy: rnd(-1, 1.6), vz: wz * .5, drag: 1.6, l: rnd(.6, 1.1), s: rnd(.5, .95) * (big ? .95 : .7), s1: .1, sy: d.e === 'petal' ? .55 : 1, rx: 0, ry: 0, w: d.e === 'petal' ? 6 : 0, c: pick(d.c) }) }
    for (const k in pools) pools[k].update(dt, wz); return d;
  }

  /* shop screen */
  let tab = 'hat', sel = null, thumbs = {};
  const el = { grid: $('sGrid'), act: $('sAct'), tabs: $('sTabs') };
  const syncBank = () => { for (const e of document.querySelectorAll('.bank')) e.textContent = save.bank.toLocaleString(); const can = Object.keys(ITEMS).some(k => ITEMS[k].some(i => !owns(k, i[0]) && i[2] <= save.bank)); for (const e of document.querySelectorAll('.shopBtn')) e.classList.toggle('can', can) };
  function shoot() { // small pictures of every item, drawn once with the game's own renderer
    const S = new T.Scene(), c = new T.PerspectiveCamera(30, 1, .1, 50), key = new T.DirectionalLight('#fff', 2.4), N = 150, m = new T.Mesh(new T.BufferGeometry(), mHat), grp = new T.Group(); S.background = new T.Color('#d5f1fb'); key.position.set(-3, 5, 5); S.add(new T.HemisphereLight('#fff', '#b9b6e8', 2.1), key, m, grp); R.setPixelRatio(1); R.setSize(N, N, false);
    const snap = (k, id, dist, at, from) => { c.position.set(...from).normalize().multiplyScalar(dist).add(at); c.lookAt(at); R.render(S, c); const o = document.createElement('canvas'); o.width = o.height = N; o.getContext('2d').drawImage(R.domElement, 0, 0, N, N); thumbs[k + id] = o };
    const V = (x, y, z) => new T.Vector3(x, y, z);
    for (const [id] of ITEMS.hat) if (id !== 'none') { m.geometry = geo('hat' + id, () => merge(HATS[id]())); m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere; snap('hat', id, b.radius * 4.3, b.center.clone(), [.5, .55, 1]) }
    for (const [id] of ITEMS.wings) { m.geometry = geo('wing' + id, WINGS[id]); snap('wings', id, 3.9, V(.75, 0, .1), [-.15, 1, .75]) }
    m.visible = false; for (const [id] of ITEMS.pig) { grp.clear(); pigParts.forEach((q, i) => { const x = new T.Mesh(pigGeo(id, i), mHat); x.position.copy(q.m.position); grp.add(x) }); if (PIGS[id].p) grp.add(new T.Mesh(geo('spot' + id, () => patches(PIGS[id].p)), mHat)); snap('pig', id, 4.6, V(0, -.02, 0), [-.75, .5, -1]) }
    for (const [id] of ITEMS.trail) { const d = TRAILS[id], o = document.createElement('canvas'), x = o.getContext('2d'); o.width = o.height = N; x.fillStyle = id === 'cloud' || id === 'bubbles' ? '#7cc6ea' : '#d5f1fb'; x.fillRect(0, 0, N, N); for (let i = 0; i < 2; i++) { const g = x.createLinearGradient(10, 0, 140, 0); d.sw.forEach((c, j) => g.addColorStop(j / Math.max(1, d.sw.length - 1), c)); x.fillStyle = g; x.beginPath(); const y = 48 + i * 40; x.moveTo(134, y - 13); x.bezierCurveTo(95, y - 34, 60, y + 22, 12, y + 4); x.bezierCurveTo(60, y + 34, 95, y - 6, 134, y + 9); x.fill() }
      if (d.e) for (let i = 0; i < 7; i++) { x.save(); x.translate(24 + i * 17, [30, 66, 112, 40, 122, 72, 28][i]); x.fillStyle = d.c[i % d.c.length]; const s = 11; x.beginPath(); if (d.e === 'star') for (let j = 0; j < 10; j++) { const r = j % 2 ? s * .45 : s, a = j / 10 * TAU - HALF; x.lineTo(Math.cos(a) * r, Math.sin(a) * r) } else if (d.e === 'heart') { x.moveTo(0, s); x.bezierCurveTo(-s * 1.5, 0, -s * .9, -s * 1.1, 0, -s * .4); x.bezierCurveTo(s * .9, -s * 1.1, s * 1.5, 0, 0, s) } else x.ellipse(0, 0, s * (d.e === 'petal' ? .95 : .7), s * (d.e === 'petal' ? .5 : .7), i, 0, TAU); x.fill(); x.restore() } thumbs['trail' + id] = o }
    for (const [id] of ITEMS.scarf) if (id !== 'none') { // the cloth drawn as a waving flag
      const q = SCARVES[id], o = document.createElement('canvas'), x = o.getContext('2d'), src = cloth(id), W = Math.min(82, 34 * (q.w || 1)), n = q.twin ? 2 : 1; o.width = o.height = N; x.fillStyle = '#d5f1fb'; x.fillRect(0, 0, N, N);
      for (let k = 0; k < n; k++) for (let i = 0; i < 122; i++) { const t = i / 122, h = W * (.8 + t * .35), y = 75 + (n > 1 ? k * 46 - 23 : 0) + Math.sin(t * 7 + k) * 9 * t; x.save(); x.translate(14 + i, y - h / 2); x.transform(0, h / 64, 1, 0, 0, 0); x.drawImage(src, 0, t * 254, 64, 2, 0, 0, 64, 1.6); x.restore() }
      x.fillStyle = q.col; x.beginPath(); x.roundRect(8, 75 - Math.max(W, n > 1 ? 82 : 0) / 2 - 3, 13, Math.max(W, n > 1 ? 82 : 0) + 6, 5); x.fill(); thumbs['scarf' + id] = o }
    K.size();
  }
  function draw(focus) {
    el.tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === tab));
    el.grid.replaceChildren(...ITEMS[tab].map(([id, name, cost]) => { const b = document.createElement('button'), own = owns(tab, id), n = document.createElement('span'); b.className = 'card' + (own ? ' own' : '') + (save.on[tab] === id ? ' on' : '') + (sel === id ? ' sel' : ''); b.dataset.id = id; const t = thumbs[tab + id]; if (t) b.append(t); else { const e = document.createElement('i'); e.className = 'nope'; b.append(e) } n.textContent = name; b.append(n);
      const p = document.createElement('em'); if (!own) { const c = document.createElement('i'); c.className = 'coin'; p.append(c, cost.toLocaleString()); if (cost > save.bank) p.className = 'poor' } else p.textContent = save.on[tab] === id ? '✓' : ''; b.append(p); b.setAttribute('aria-label', name + (own ? save.on[tab] === id ? ', wearing' : ', owned' : ', ' + cost + ' coins')); b.onclick = () => choose(id); return b }));
    if (focus) el.grid.querySelector('.sel')?.focus({ preventScroll: false }); const it = find(tab, sel), own = owns(tab, sel); el.act.className = 'btn big' + (!own && it[2] <= save.bank ? ' gold' : ' flat'); el.act.replaceChildren(); if (own) el.act.textContent = 'Wearing'; else { const c = document.createElement('i'); c.className = 'coin'; el.act.append('Buy', c, it[2].toLocaleString()) } syncBank();
  }
  function choose(id) { sel = id; wear({ ...save.on, [tab]: id }); if (owns(tab, id)) { save.on[tab] = id; write() } G.sqv += 8; Snd.coin(1); draw(true) }
  function buy() { const it = find(tab, sel); if (owns(tab, sel)) return; if (it[2] > save.bank) { Snd.no(); el.act.classList.remove('no'); void el.act.offsetWidth; el.act.classList.add('no'); return } save.bank -= it[2]; save.own.push(tab + ':' + sel); save.on[tab] = sel; write(); Snd.buy(); K.party(); draw(true) }
  function setTab(k) { wear(save.on); tab = k; sel = save.on[k]; el.grid.scrollTop = 0; draw() }
  for (const k in TABS) { const b = document.createElement('button'); b.className = 'btn'; b.dataset.k = k; b.textContent = TABS[k]; b.onclick = () => { setTab(k); Snd.count(.5) }; el.tabs.append(b) }
  el.act.onclick = buy;
  function key(e) { const L = [...el.grid.children], i = L.findIndex(c => c.dataset.id === sel), cols = Math.max(1, L.filter(c => c.offsetTop === L[0].offsetTop).length), st = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1, ArrowDown: cols, KeyS: cols, ArrowUp: -cols, KeyW: -cols }[e.code];
    if (st) { e.preventDefault(); const n = i + st; if (L[n]) choose(L[n].dataset.id) } else if (e.code === 'Enter' || e.code === 'Space') { if (document.activeElement?.classList.contains('card') || document.activeElement === document.body) { e.preventDefault(); buy() } } else if (e.code === 'KeyQ' || e.code === 'KeyE') { const k = Object.keys(TABS); setTab(k[(k.indexOf(tab) + (e.code === 'KeyE' ? 1 : k.length - 1)) % k.length]) } }
  syncBank();
  return {
    scarf: () => SCARVES[worn.scarf], save, owns, wear, trail, key, ITEMS, get tab() { return tab }, setTab, choose, buy,
    earn(n) { if (n > 0) { save.bank += n; write(); syncBank() } },
    open() { if (!thumbs.pigpink) shoot(); setTab('hat') }, close() { wear(save.on) },
  };
}
