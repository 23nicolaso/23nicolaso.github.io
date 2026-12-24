/* ───────── extras: the record flag, missions and golden moments ─────────
   Each one is separate. To take one out, set its switch to false. */
export const FLAG = true, MISSIONS = true, GOLDEN = true;
import * as T from 'three';

const TAU = Math.PI * 2;
/* missions: [id, words, one run only?, how many are done before it can turn up, [[how many, coins], ...] easy to hard] */
const JOBS = [
  ['smash', n => `Smash ${n} things`, 0, 0, [[12, 40], [30, 80], [60, 130]]],
  ['planes', n => `Smash ${n} planes`, 0, 0, [[6, 40], [15, 80], [30, 130]]],
  ['balloon', n => `Smash ${n} balloons`, 0, 0, [[3, 40], [7, 80], [12, 120]]],
  ['coin', n => `Grab ${n} coins in one run`, 1, 0, [[40, 40], [90, 80], [160, 150]]],
  ['near', n => `${n} close calls`, 0, 0, [[5, 40], [12, 80], [25, 130]]],
  ['item', n => `Grab ${n} bubbles`, 0, 0, [[3, 40], [6, 70], [10, 110]]],
  ['city', () => 'Reach the city', 1, 0, [[1, 50]]],
  ['combo', n => `Get a ×${n} combo`, 1, 1, [[3, 50], [5, 90], [8, 150]]],
  ['goose', n => `Bonk ${n} geese`, 0, 1, [[5, 50], [12, 90]]],
  ['wall', n => `Break ${n} walls`, 0, 1, [[3, 50], [8, 100]]],
  ['candy', () => 'Reach candy land', 1, 1, [[1, 70]]],
  ['forest', () => 'Reach the tall forest', 1, 3, [[1, 90]]],
  ['desert', () => 'Reach the desert', 1, 4, [[1, 120]]],
  ['clean', () => 'Reach the city without a bump', 1, 2, [[1, 90]]],
  ['overflow', n => n > 1 ? `Overflow ${n} times` : 'Fill the score to overflow', 0, 2, [[1, 60], [3, 110]]],
  ['heli', n => `Smash ${n} helicopters`, 0, 3, [[3, 70], [7, 130]]],
  ['volcano', () => 'Reach the volcano', 1, 7, [[1, 180]]],
  ['wolf', n => n > 1 ? `Bonk the wolf ${n} times` : 'Bonk the wolf', 0, 2, [[1, 70], [3, 130]]],
  ['boss', n => n > 1 ? `Beat ${n} bosses` : 'Beat a boss', 0, 5, [[1, 100], [3, 200]]],
  ['cleanD', () => 'Reach the desert without a bump', 1, 6, [[1, 200]]],
  ['space', () => 'Reach space', 1, 8, [[1, 220]]],
];
const JOB = Object.fromEntries(JOBS.map(j => [j[0], j])), KINDS = { prop: 'planes', sea: 'planes', jet: 'planes', liner: 'planes', balloon: 'balloon', blimp: 'balloon', heli: 'heli', goose: 'goose', wall: 'wall' };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };

export function makeExtras(K) {
  const { merge, M4, box, mPaint, flat, scene, G, Snd, $, puffs, bits, sparks, coins, obs, rnd, pick, clamp, lerp, ss, damp, flash, ring, burst, pop, spin, rush, gain, breakUp, drop, events, boss, world, shop, wolf, wtail, pigParts, SOLID, PAINT, bump } = K;
  const ball = (r, d = 2) => new T.IcosahedronGeometry(r, d), cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);
  const confetti = (x, y, z, n, c = PAINT) => { for (let i = 0; i < n; i++) bits.add({ x: x + rnd(-1, 1), y: y + rnd(-1, 1), z, vx: rnd(-14, 14), vy: rnd(2, 15), vz: rnd(-8, 6), own: 1, g: 13, drag: 1.2, l: rnd(.9, 1.8), s: rnd(.14, .32), sy: .14, w: rnd(-14, 14), c: pick(c) }) };

  /* ── the flag: a gate that flies ahead of you and closes in as the score nears your record; you go through it as you beat it ── */
  const gate = new T.Group(), cloths = [], F = { best: 0, z: -400, won: 0, t: 0, list: [], beat: false }; gate.visible = false; scene.add(gate);
  const tag = document.createElement('canvas'); tag.width = 512; tag.height = 96; const tagT = new T.CanvasTexture(tag); tagT.colorSpace = T.SRGBColorSpace;
  if (FLAG) {
    const L = []; for (const s of [-1, 1]) { L.push([ball(1.7, 3), '#ff5a7a', M4(10.6 * s, 7.4, 0, 1, 1.12, 1), 'smooth'], [new T.ConeGeometry(.35, .5, 8), '#ff5a7a', M4(10.6 * s, 5.4, 0)], [cyl(.05, .05, 1.2, 5), '#fff', M4(10.6 * s, 4.7, 0)], [cyl(.2, .2, 9.5, 10), '#fff4d8', M4(10.6 * s, -.2, 0)], [ball(.42, 2), '#ffc93c', M4(10.6 * s, 4.7, 0), 'smooth'], [ball(.36, 2), '#ffc93c', M4(10.6 * s, -5, 0), 'smooth']) }
    for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) L.push([box(.955, .5, .16), (i + j) % 2 ? '#fff' : '#3a1d5c', M4(-10.05 + i * .957, 2.55 + j * .5 - Math.sin((i + .5) / 22 * Math.PI) * .7, 0)]);
    gate.add(new T.Mesh(merge(L), mPaint));
    const sign = new T.Mesh(new T.PlaneGeometry(9.6, 1.8), flat({ map: tagT, transparent: true, side: T.DoubleSide })); sign.position.set(0, 3.75, .1); gate.add(sign);
    for (const s of [-1, 1]) { const g = new T.PlaneGeometry(3.4, 1.9, 10, 1); g.translate(1.7, 0, 0); const m = new T.Mesh(g, flat({ color: '#ffc93c', side: T.DoubleSide })); m.position.set(10.6 * s, 3.4, 0); m.scale.x = -s; m.p0 = g.attributes.position.array.slice(); cloths.push(m); gate.add(m) }
  }
  function aim() { // the next score to beat: your own best first, then whoever is above you on the board
    let t; do t = F.list.shift(); while (t && !t.own && t.s <= G.score); if (!t) return F.won = 2; F.best = t.s; F.at = t; F.won = 0; F.z = -400; drawTag();
  }
  function targets(best, rivals) {
    const L = best >= 500 ? [{ s: best, own: true }] : []; for (const r of rivals.filter(r => r.s > Math.max(best, 499)).sort((a, b) => a.s - b.s)) { const p = L.at(-1); if (p && r.s < p.s * 1.12) { if (!p.own) L[L.length - 1] = r } else L.push(r) } if (L.length && !L.at(-1).own) L.at(-1).top = true; return L; // close ones share a gate
  }
  function drawTag() {
    const x = tag.getContext('2d'), t = F.at || {}, icon = t.own || t.top ? 78 : 0, s = (t.n ? t.n + '  ' : '') + F.best.toLocaleString(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 512, 96); x.font = '72px "Titan One",sans-serif'; x.textBaseline = 'middle'; const w = x.measureText(s).width + icon, l = -w / 2, fit = Math.min(1, 490 / w); x.setTransform(fit, 0, 0, fit, 256, 48 - 48 * fit); x.lineJoin = 'round'; x.strokeStyle = '#3a1d5c'; x.lineWidth = 15;
    const c = () => { x.beginPath();[[0, 30], [15, 44], [30, 18], [45, 44], [60, 30], [54, 72], [6, 72]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](l + a, b)); x.closePath() }; if (icon) { c(); x.stroke(); x.fillStyle = '#ffc93c'; c(); x.fill() } x.strokeText(s, l + icon, 50); x.fillStyle = '#fff'; x.fillText(s, l + icon, 50); tagT.needsUpdate = true;
  }
  function flag(dt, move, on) {
    if (!FLAG || !F.best) return; if (!on) { if (gate.visible) { gate.position.z += move; if (gate.position.z > 14) gate.visible = false } return }
    const room = clamp(F.best * .14, 900, 6000), left = F.best - G.score; if (F.won === 2 || (left > room && !gate.visible)) return;
    if (boss.on) { gate.visible = false; F.z = -260; return } // waits for the fight to end
    if (!gate.visible) { gate.visible = true; F.z = -260 }
    if (!F.won) { F.z = damp(F.z, -17 - 200 * clamp(left / room, 0, 1), 3.2, dt); if (left <= 0) F.won = 1 }
    if (F.won === 1) { const was = F.z; F.z += Math.max(move, 70 * dt); if (was < -1 && F.z >= -1) { // through!
        F.cheer = 1; Snd.golden(); flash(.4); G.sqv += 12; G.trauma = Math.max(G.trauma, .35); if (F.at.own) F.beat = true; pop(F.at.own ? 'NEW BEST!' : F.at.top ? 'TOP PIG!' : 'PASSED ' + F.at.n.toUpperCase() + '!', G.px, 2.7, -2, clamp(innerWidth / 14, 36, 68), '#ffd23f'); ring(G.px, .2, 0, 12, '#ffd23f', .6); confetti(G.px - 3, 1, -3, 34); confetti(G.px + 3, 1, -3, 34); bump($('scoreN'), 1.5) } if (F.z > 14) { gate.visible = false; aim() } }
    gate.position.set(0, Math.sin(G.t * 1.6) * .25, F.z); cloths.forEach((m, j) => { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = m.p0[i * 3]; a.setY(i, m.p0[i * 3 + 1] + Math.sin(G.t * 9 - x * 2 + j) * .14 * x); a.setZ(i, Math.sin(G.t * 8 - x * 1.8 + j) * .22 * x) } a.needsUpdate = true });
  }

  /* ── missions: three at a time, saved on this device ── */
  const css = document.createElement('style'); css.textContent = `.mis{display:grid;gap:9px;color:var(--plum);font-size:15px;line-height:1.1}
.job{position:relative;display:grid;grid-template-columns:1fr auto;align-items:center;gap:7px 12px;padding:9px 12px 10px;border-radius:15px;background:#fff;box-shadow:0 0 0 3px var(--plum);text-align:left}
.job em{font-style:normal;display:flex;align-items:center;gap:4px;font-size:16px}.job .coin{width:17px;height:17px;border-width:2px}
.job i.b{grid-column:1/3;height:8px;border-radius:9px;background:#e4d8f3;overflow:hidden}.job i.b b{display:block;height:100%;border-radius:9px;background:var(--pink)}
.job.done{background:var(--gold)}.job.done i.b{background:#fff8}.job.done i.b b{background:var(--plum)}
#side{position:absolute;left:20px;top:72px;width:min(236px,60vw)}#side .job{animation:mis var(--d,4.2s) both cubic-bezier(.3,1.3,.5,1)}
@keyframes mis{0%{transform:translateX(-290px)}9%{transform:none}90%{transform:none;opacity:1}100%{transform:translateX(-290px);opacity:0}}
#oMis{width:min(780px,92vw);grid-template-columns:repeat(3,minmax(0,1fr))}#pMis{margin-bottom:3px}#pMis .job{box-shadow:0 0 0 3px #4fa9cd}
@media(orientation:portrait){#oMis{grid-template-columns:1fr;width:min(320px,84vw)}}@media(max-height:690px) and (orientation:landscape){#pMis{display:none}}@media(max-height:480px){#over{gap:9px}#over #final{font-size:64px}}`; document.head.append(css);
  const div = (id, cls) => { const e = document.createElement('div'); e.id = id; e.className = cls; return e }, side = div('side', 'mis'), oMis = div('oMis', 'mis'), pMis = div('pMis', 'mis');
  if (MISSIONS) { $('hud').append(side); document.querySelector('#over .acts').before(oMis); document.querySelector('#pause h2').after(pMis) }
  const M = { n: 0, list: [], old: [], bump: 0 }; { const d = load('fp-mis', {}); if (d && typeof d === 'object') { M.n = Math.max(0, d.n | 0); if (Array.isArray(d.old)) M.old = d.old.filter(i => JOB[i]); if (Array.isArray(d.list)) M.list = d.list.filter(m => JOB[m?.id] && JOB[m.id][4][m.k]).slice(0, 3).map(m => ({ id: m.id, k: m.k, p: Math.max(0, +m.p || 0), done: !!m.done })) } }
  const need = m => JOB[m.id][4][m.k], save = () => keep('fp-mis', { n: M.n, list: M.list, old: M.old });
  function draw() { // a fresh one never repeats what is on the list or the last few
    const all = JOBS.filter(j => j[3] <= M.n && !M.list.some(m => m.id === j[0])), ok = all.filter(j => !M.old.includes(j[0])), j = pick(ok.length ? ok : all), top = Math.min(j[4].length - 1, Math.floor(M.n / 5)); return { id: j[0], k: Math.max(0, top - (Math.random() < .35)), p: 0, done: false };
  }
  function card(m) { const [n, pay] = need(m), e = document.createElement('div'), t = document.createElement('span'), r = document.createElement('em'), c = document.createElement('i'), b = document.createElement('i'), f = document.createElement('b'); e.className = 'job' + (m.done ? ' done' : ''); t.textContent = JOB[m.id][1](n); c.className = 'coin'; if (m.done) r.append('✓ '); r.append(c, String(pay)); b.className = 'b'; f.style.width = clamp(m.p / n * 100, 0, 100) + '%'; b.append(f); e.append(t, r, b); return e }
  const show = el => el.replaceChildren(...M.list.map(card));
  function did(id, n = 1, set) { // something happened that a mission may be counting
    if (!MISSIONS || G.mode !== 'play') return;
    for (const m of M.list) if (m.id === id && !m.done) { m.p = set ? Math.max(m.p, n) : m.p + n; const [want, pay] = need(m); if (m.p >= want) { m.p = want; m.done = true; M.n++; M.old = [m.id, ...M.old].slice(0, 5); save(); shop.earn(pay); const e = card(m); e.style.setProperty('--d', '3s'); side.append(e); setTimeout(() => e.remove(), 3000); Snd.buy(); pop('+' + pay, G.px, 2.2, -1, 40, '#ffd23f') } }
  }

  /* ── golden moments: rare, a little silly, always on your side ── */
  const GOLD = '#ffc21f', gold = { on: null, t: 0, next: 1e9, glow: 0, last: load('fp-gold-last', ''), dry: load('fp-gold', 2) | 0 }; let W = null;
  const pigletG = (() => { const p = [], n = [], c = [], v = new T.Vector3(), g = new T.BufferGeometry(); for (const { m } of pigParts) { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = q.attributes.position, N = q.attributes.normal, C = q.attributes.color; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).add(m.position); p.push(v.x, v.y, v.z); n.push(N.getX(i), N.getY(i), N.getZ(i)); const r = C.getX(i), a = C.getY(i), b = C.getZ(i), pink = r > .45 && a < r * .8, k = r; pink ? c.push(1.15 * k, .62 * k, .08 * k) : c.push(r, a, b) } } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g })();
  const wingG = merge([[ball(.5, 2), '#fffbe8', M4(.75, 0, 0, 1.7, .16, .8), 'smooth'], [ball(.4, 2), '#ffe9a8', M4(.6, -.06, .4, 1.5, .14, .7), 'smooth']]);
  const piglets = Array.from({ length: 6 }, (_, i) => { const g = new T.Group(), m = new T.Mesh(pigletG, mPaint); g.add(m); g.w = [1, -1].map(s => { const w = new T.Mesh(wingG, mPaint); w.position.set(.55 * s, .25, 0); g.add(w); return w }); g.scale.setScalar(.5); g.visible = false; g.i = i; scene.add(g); return g });
  const bank = new T.Group(); { const L = [[ball(3, 3), GOLD, M4(0, 0, 0, 1, .9, 1.12), 'smooth'], [cyl(1.05, 1.15, .9, 20), '#ffd95c', M4(0, -.1, 3.4, 1, 1, .85, Math.PI / 2)], [box(1.7, .22, .34), '#6b3d10', M4(0, 2.66, 0)], [new T.TorusGeometry(.5, .16, 8, 16, 5), '#ffd95c', M4(0, .5, -3.3)]]; for (const s of [-1, 1]) L.push([ball(.22, 1), '#6b3d10', M4(.42 * s, -.1, 3.86, 1, 1.5, .4)], [ball(.6, 2), '#fff', M4(1.3 * s, 1, 2.45), 'smooth'], [ball(.3, 2), '#2b2745', M4(1.36 * s, 1.05, 2.95), 'smooth'], [new T.ConeGeometry(.8, 1.5, 4), '#ffd95c', M4(1.7 * s, 2.5, .9, 1, 1, .5, 0, 0, -.5 * s)], [cyl(.6, .5, 1.3, 12), '#f0a712', M4(1.35 * s, -2.7, 1.5)], [cyl(.6, .5, 1.3, 12), '#f0a712', M4(1.35 * s, -2.7, -1.5)]); bank.add(new T.Mesh(merge(L), mPaint)); bank.w = [1, -1].map(s => { const w = new T.Mesh(wingG, mPaint); w.scale.set(3.2 * s, 3.2, 3.2); w.position.set(2.4 * s, .8, 0); bank.add(w); return w }); bank.visible = false; scene.add(bank) }
  const snack = new T.Mesh(merge([[ball(1, 3), '#e8912a', M4(0, .25, 0, 1, 1.15, 1), 'smooth'], [cyl(.24, .3, 1.5, 12), '#fff4d8', M4(0, -1.25, 0)], [ball(.32, 2), '#fff4d8', M4(-.22, -2, 0), 'smooth'], [ball(.32, 2), '#fff4d8', M4(.22, -2, 0), 'smooth'], [ball(.3, 1), '#ffc66b', M4(-.45, .75, .75), 'smooth']]), mPaint); snack.visible = false; scene.add(snack);
  const spill = (x, y, z, n, v = 9) => { for (let i = 0; i < n && coins.length < 88; i++) coins.push({ x: clamp(x + rnd(-3.5, 3.5), -8.5, 8.5), y: y + rnd(0, 1), z: z - rnd(2, 16), t: rnd(TAU), p: 1 }); for (let i = 0; i < 14; i++) { const a = rnd(TAU); sparks.add({ x, y, z, vx: Math.cos(a) * v * 2, vy: Math.sin(a) * v * 2, vz: rnd(-12, 2), drag: 2.6, l: .45, s: 1, sz: 1.6, sx: 1.4, aim: 1, c: '#ffe08a' }) } };
  const target = (lo, hi) => obs.filter(o => o.st === 1 && !o.claim && o.z < -hi && o.z > -lo && Math.abs(o.x) < 11 && Math.abs(o.y) < 3).sort((a, b) => b.z - a.z)[0];
  function bonk(o, pts = 100) { // a helper smashes something for you
    const p = o.g.position, { x, y, z } = p; burst(x, y + .3, z + .5, 3); ring(x, y, z, 7, '#ffd23f', .35); Snd.smash(1, false); G.trauma = Math.max(G.trauma, .22); if (o.k === 'bomb') puff(x, y, z); else { breakUp(o, x - .5); events.chain(o) } drop(o); gain(pts, ''); pop('+' + pts * (G.fx.x2 > 0 ? 2 : 1), x, y + 1.4, z, 26, '#ffd23f'); if (coins.length < 80) for (let i = 0; i < 3; i++) coins.push({ x: clamp(x, -8.5, 8.5), y: 0, z: z - 2 - i * 2.2, t: i, p: 1 });
  }
  const puff = (x, y, z, c = ['#ffd23f', '#ff8a2f', '#fff']) => { for (let i = 0; i < 9; i++) { const a = rnd(TAU), v = rnd(3, 9); puffs.add({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(-9, 3), drag: 3, l: rnd(.4, .8), s: rnd(.5, 1), grow: 1, c: pick(c) }) } };
  const MOMENTS = {
    piglets: { // six golden piglets tag along and headbutt whatever is in the way
      name: 'PIGLETS!', time: 10,
      start() { piglets.forEach((g, i) => { g.visible = true; g.position.set(G.px + (i % 2 ? -1 : 1) * 14, 3, 9); g.o = null; g.c = rnd(.4) + i * .16 }) },
      step(dt, t, left) {
        for (const g of piglets) { const s = g.i % 2 ? -1 : 1, r = (g.i >> 1) + 1, hx = G.px + s * (1.1 + r * 1.15), hy = .35 + r * .28 + Math.sin(G.t * 4 + g.i) * .2, hz = .2 + r * .75, p = g.position; if (left < .9) { p.x += s * 22 * dt; p.y += 14 * dt; p.z -= 26 * dt; g.o = null } else if (g.o) {
            const o = g.o, q = o.g.position; if (o.st !== 1 || q.z > -1) { g.o = null; g.c = .15 } else { g.u += dt / .34; const u = Math.min(1, g.u); p.set(lerp(g.sx, q.x, u), lerp(g.sy, q.y, u) + Math.sin(u * Math.PI) * 1.4, lerp(g.sz, q.z + 1, u * u)); if (u >= 1) { bonk(o); g.o = null; g.c = .3 } } g.rotation.x = -.35
          } else { p.x = damp(p.x, hx, 7, dt); p.y = damp(p.y, hy, 7, dt); p.z = damp(p.z, hz, 6, dt); g.rotation.x = damp(g.rotation.x, 0, 8, dt); if ((g.c -= dt) < 0 && t > .9) { const o = target(62, 9); if (o) { o.claim = 1; g.o = o; g.u = 0; g.sx = p.x; g.sy = p.y; g.sz = p.z } else g.c = .1 } }
          g.rotation.z = damp(g.rotation.z, (hx - p.x) * .1, 6, dt); g.w.forEach((w, i) => { w.rotation.set(0, i ? Math.PI : 0, Math.sin(G.t * 24 + g.i) * .7) }); if (Math.random() < dt * 12) puffs.add({ x: p.x, y: p.y, z: p.z + .6, vz: 12, own: 1, drag: 1, l: .4, s: .15, grow: 1, c: '#ffd23f' }) }
      },
      end() { piglets.forEach(g => { g.visible = false; g.o = null }) },
    },
    bank: { // a giant piggy bank: line up and ram it with W, it bursts on the fourth hit
      name: 'PIGGY BANK!', time: 15, quiet: 1,
      start() { W = { hp: 4, x: 0, z: -190, cd: 0, sq: 0, roll: 0 }; bank.visible = true },
      step(dt, t, left) {
        W.cd -= dt; const go = G.boost > 0 && Math.abs(G.px - W.x) < 3.6 && W.cd <= 0 && t > 1.2, away = left < .9; W.x = go ? W.x : damp(W.x, Math.sin(t * 1.15) * 5.4, 3, dt); W.z = away ? W.z - 90 * dt : damp(W.z, go ? -1 : -15, go ? 13 : 3, dt); if (!rush() && G.boost <= 0) G.energy = Math.min(1, G.energy + dt * .75);
        if (go && W.z > -5) { W.hp--; W.cd = .55; W.z = -7; W.sq = 1; W.roll = (Math.random() < .5 ? -1 : 1) * .9; G.boost = Math.min(G.boost, .12); G.stop = .07; G.slow = .3; G.trauma = Math.max(G.trauma, .6); G.sqv += 10; flash(.35); burst(W.x, .6, -4, 3.2); ring(W.x, .3, -4, 10, '#ffd23f'); gain(300, 'big'); pop('+' + 300 * (G.fx.x2 > 0 ? 2 : 1), G.px, 2, -2, 40, '#ffd23f'); spin('z', .5); Snd.smash(5 - W.hp, W.hp < 1); spill(W.x, 1, -14, W.hp ? 11 : 34);
          if (W.hp < 1) { bank.visible = false; confetti(W.x, 1, -5, 60, ['#ffc21f', '#ffe08a', '#fff', '#f0a712']); flash(.6); G.slow = .16; ring(G.px, .2, -2, 22, '#ffd23f', .8); gold.t = this.time - .05; return } }
        W.sq = damp(W.sq, 0, 5, dt); W.roll = damp(W.roll, 0, 4, dt); const e = 1 + Math.sin(G.t * 26) * .16 * W.sq, up = (4 - W.hp) * .03; bank.position.set(W.x, .5 + Math.sin(t * 2.4) * .4, W.z); bank.rotation.set(0, Math.sin(t * 1.3) * .3, W.roll * W.sq); bank.scale.set(e + up, 2 - e + up, e + up); bank.w.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(G.t * 9) * .5); if (Math.random() < dt * 24) sparks.add({ x: W.x + rnd(-3.5, 3.5), y: rnd(-2, 4), z: W.z, vy: 3, own: 1, l: .4, s: 1.5, sz: .8, c: '#ffe08a' });
      },
      end() { bank.visible = false },
    },
    snack: { // the wolf spots a drumstick and forgets all about you, straight through the traffic
      name: 'SNACK TIME!', time: 9, wolf: 1,
      start() { W = { x: G.px, z: -5, wx: G.wolfX, wz: 9, c: 0 }; snack.visible = true; Snd.howl() },
      step(dt, t, left) {
        const o = target(75, 14), out = left < 1.1; W.x = damp(W.x, clamp(o ? o.x : Math.sin(t * 1.6) * 6, -8, 8), 3.2, dt); W.z = out ? W.z - 60 * dt : damp(W.z, -27, 2, dt); snack.position.set(W.x, .6 + Math.sin(t * 7) * .5, W.z); snack.rotation.set(-.5, t * 5, .5 + Math.sin(t * 6) * .3); snack.scale.setScalar(1.15);
        W.wx = damp(W.wx, W.x, 5.5, dt); W.wz = out ? W.wz - 62 * dt : damp(W.wz, -20, t < .7 ? 1.2 : 2.6, dt); const j = Math.max(0, Math.sin(t * 8)); wolf.visible = true; wolf.position.set(W.wx + (W.wz > -5 ? (W.wx > G.px ? 1 : -1) * 2.4 * ss(-9, -1, W.wz) : 0), .1 + j * .7, W.wz); wolf.rotation.set(-.2 - j * .2, 0, (W.x - W.wx) * -.08); wtail.rotation.x = Math.sin(t * 24) * .5;
        for (const q of obs) if (q.st === 1 && Math.abs(q.z + (q.oz || 0) - W.wz) < 5 && Math.abs(q.x - W.wx) < (q.k === 'wall' ? q.w / 2 + 1 : 3.4) && Math.abs(q.y) < 3 && W.wz < -8) bonk(q);
        if ((W.c -= dt) < 0 && W.wz < -8 && !out && coins.length < 84) { W.c = .13; coins.push({ x: clamp(W.wx, -8.5, 8.5), y: 0, z: W.wz + 1, t: t * 3, p: 1 }) } if (Math.random() < dt * 24) puffs.add({ x: W.wx, y: -.6, z: W.wz + 2, vz: 20, drag: 1, l: .5, s: rnd(.4, .8), grow: 1, c: '#fff' });
      },
      end() { snack.visible = false; G.wolfZ = 15; G.wolfX = G.px + 3 },
    },
  };
  function begin(id) { const m = MOMENTS[id]; gold.on = m; gold.id = id; gold.t = 0; gold.last = id; keep('fp-gold-last', id); keep('fp-gold', gold.dry = 0); Snd.golden(); flash(.5); G.sqv += 10; ring(G.px, .2, 0, 12, '#ffd23f', .7); pop(m.name, G.px, 2.7, -2, clamp(innerWidth / 13, 38, 74), '#ffd23f'); if (m.quiet) for (const o of obs) if (o.st === 1 && o.z < -8) { puff(o.x, o.y, o.z, ['#fff', '#ffe9a8']); drop(o) } m.start() }
  function stop() { if (!gold.on) return; gold.on.end(); gold.on = null; W = null; gold.next = rnd(150, 240) }
  function golden(dt, on) {
    gold.glow = damp(gold.glow, gold.on ? 1 : 0, 3, dt); if (!GOLDEN) return; if (!on) return stop();
    if (gold.on) { gold.t += dt; if (gold.t >= gold.on.time) return stop(); gold.on.step(dt, gold.t, gold.on.time - gold.t); if (gold.on?.quiet) G.next = Math.max(G.next, 20); return }
    if (!boss.on && G.over <= 0 && !(G.fx.cannon > 0) && G.chase <= 0 && (gold.next -= dt) < 0 && !(boss.on === false && boss.B?.calm < 12)) begin(pick(Object.keys(MOMENTS).filter(k => k !== gold.last)));
  }

  const R = { was: '', clean: true };
  return {
    did, gold, F, M, begin, MOMENTS, get wolf() { return !!gold.on?.wolf }, get busy() { return !!gold.on }, get glow() { return gold.glow },
    start(best, rivals = []) { // a new run
      F.best = 0; F.won = 0; F.beat = false; F.list = FLAG ? targets(best, rivals) : []; gate.visible = false; if (F.list.length) { aim(); document.fonts?.ready.then(drawTag) } R.was = ''; R.clean = true;
      if (MISSIONS) { M.list = M.list.filter(m => !m.done); while (M.list.length < 3) M.list.push(draw()); for (const m of M.list) if (JOB[m.id][2]) m.p = 0; save(); show(side); const el = [...side.children]; el.forEach((e, i) => e.style.animationDelay = i * .12 + 's'); setTimeout(() => el.forEach(e => e.remove()), 4700) }
      const lucky = ++gold.dry >= 3 || Math.random() < .3; keep('fp-gold', gold.dry); gold.next = lucky ? rnd(18, 45) : rnd(140, 220);
    },
    smash(o) { did('smash'); if (KINDS[o.k]) did(KINDS[o.k]); did('combo', G.combo, true) },
    hurt() { R.clean = false },
    update(dt, move) { const on = G.mode === 'play'; if (on) { const w = world.ahead(0); if (w !== R.was) { if (R.was) { did(w); if (R.clean) did({ city: 'clean', desert: 'cleanD' }[w]) } R.was = w } } flag(dt, move, on); golden(dt, on) },
    results() { if (MISSIONS) { side.replaceChildren(); show(oMis); save() } }, pause() { if (MISSIONS) { show(pMis); save() } }, save() { if (MISSIONS) save() },
    clear() { stop(); gate.visible = false; gold.glow = 0; side.replaceChildren() },
  };
}
