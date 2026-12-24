// The wolf's personality: a face that moves, moods, and the silly things he gets up to while he follows you.
// MOODS = false brings back the plain wolf. Delete a line from GAGS to drop one routine.
import * as T from 'three';
export const MOODS = true;
const EVERY = [11, 18]; // seconds between routines

export function makeWolf(K) {
  const { wolf, wb, wtail, beanie, bprop, wlegs, merge, M4, box, lit, pigM, scene, G, Snd, puffs, bits, sparks, coins, obs, rnd, pick, clamp, lerp, ss, damp, ring, burst, pop, gain, rush, breakUp, drop, extras, boss, cam } = K;
  const ball = (r, d = 2) => new T.IcosahedronGeometry(r, d), cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n), TAU = Math.PI * 2;
  const mesh = (l, p = wb) => { const m = new T.Mesh(merge(l), pigM); p.add(m); return m }, group = (x, y, z, p = wb) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g };
  const FUR = '#6f79a8', DARK = '#2b2745', PALE = '#e9ecff';

  /* ── the face ── */
  const eyes = [-1, 1].map(s => {
    const g = group(.27 * s, .16, -.53), ballG = new T.SphereGeometry(.24, 18, 14); g.scale.set(1, 1.12, .6); mesh([[ballG, '#ffe96b', M4(0, 0, 0), 'smooth']], g);
    const pupil = group(0, 0, 0, g); mesh([[ball(.105), DARK, M4(0, 0, -.19, 1, 1.15, .6), 'smooth'], [ball(.035, 1), '#ffffff', M4(.035, .05, -.262, 1, 1, .5), 'smooth']], pupil);
    const swirl = group(0, 0, -.25, g); mesh([[new T.TorusGeometry(.12, .025, 5, 18, 5), DARK, M4(0, 0, 0)], [new T.TorusGeometry(.05, .025, 5, 12, 4.5), DARK, M4(0, 0, 0)]], swirl);
    const lid = new T.Mesh(merge([[new T.SphereGeometry(.262, 18, 9, 0, TAU, 0, Math.PI / 2), '#8a94c2', M4(0, 0, 0), 'smooth']]), pigM); g.add(lid);
    const brow = group(.29 * s, .47, -.66); mesh([[box(.42, .12, .12), DARK, M4(0, 0, 0)]], brow);
    return { s, g, pupil, swirl, lid, brow };
  });
  const jaw = group(0, -.19, -.55); mesh([[box(.34, .1, .56), PALE, M4(0, -.07, -.22)], [box(.26, .03, .46), '#7a1f45', M4(0, -.012, -.22)], ...[-1, 1].map(s => [new T.ConeGeometry(.04, .12, 4), '#ffffff', M4(.12 * s, .04, -.44)])], jaw);
  const tongue = group(0, .01, -.3, jaw); mesh([[ball(.1), '#ff7d9c', M4(0, 0, -.16, .95, .3, 2.1), 'smooth']], tongue);
  const arms = [-1, 1].map(s => { const g = group(.5 * s, -.3, -.3); mesh([[cyl(.11, .13, .5), FUR, M4(0, 0, -.22, 1, 1, 1, Math.PI / 2)], [ball(.17), '#4d5683', M4(0, 0, -.52, 1.05, .95, 1), 'smooth']], g); g.visible = false; return g });

  /* ── props ── */
  const fork = group(0, 0, -.55, arms[0]); mesh([[cyl(.035, .045, .75, 8), '#dfe5fb', M4(0, .28, 0)], [box(.26, .06, .05), '#dfe5fb', M4(0, .66, 0)], ...[-1, 0, 1].map(i => [box(.05, .28, .05), '#dfe5fb', M4(.105 * i, .8, 0)])], fork);
  const knife = group(0, 0, -.55, arms[1]); mesh([[cyl(.045, .05, .4, 8), '#ea3546', M4(0, .12, 0)], [box(.17, .62, .04), '#dfe5fb', M4(.03, .6, 0)], [new T.ConeGeometry(.085, .2, 4), '#dfe5fb', M4(.03, 1, 0, 1, 1, .4)]], knife);
  const napkin = group(0, 0, 0); mesh([...Array.from({ length: 16 }, (_, i) => { const c = i % 4, r = i >> 2; return [box(.23, .17, .05), (c + r) % 2 ? '#ea3546' : '#ffffff', M4((c - 1.5) * .23, -.38 - r * .17, -.63)] }), [ball(.13, 1), '#ea3546', M4(.42, -.3, -.55)]], napkin);
  const costume = group(0, 0, 0), snout = group(0, .02, -1.2, costume); // an extremely convincing pig
  mesh([[cyl(.27, .27, .2, 18), '#ff8fb8', M4(0, 0, 0, 1.1, 1, 1, Math.PI / 2)], ...[-1, 1].map(s => [ball(.06, 1), '#a83265', M4(.1 * s, 0, -.1, 1, 1.4, .5)])], snout);
  mesh([...[-1, 1].flatMap(s => [[new T.ConeGeometry(.27, .5, 4), '#ff8fb8', M4(.42 * s, .86, -.42, 1, 1, .5, -.5, Math.PI / 4, -.3 * s)], [ball(.4), '#ffffff', M4(1 * s, .2, .2, 1.5, .2, .8, 0, 0, .35 * s), 'smooth'], [box(.02, .03, .95), '#fff', M4(.36 * s, .02, -.78, 1, 1, 1, 0, .28 * s)]])], costume);
  const rocket = group(0, -.75, .1); mesh([[cyl(.36, .36, 1.9, 16), '#ea3546', M4(0, 0, 0, 1, 1, 1, Math.PI / 2)], [new T.ConeGeometry(.36, .75, 16), '#fff', M4(0, 0, -1.3, 1, 1, 1, -Math.PI / 2)], [cyl(.375, .375, .22, 16), '#ffc21f', M4(0, 0, -.5, 1, 1, 1, Math.PI / 2)], [cyl(.3, .4, .3, 14), DARK, M4(0, 0, 1.05, 1, 1, 1, Math.PI / 2)], ...[0, 1, 2].map(i => [box(.08, .5, .6), '#ffc21f', M4(Math.sin(i * TAU / 3 + Math.PI) * .52, Math.cos(i * TAU / 3 + Math.PI) * .52, .75, 1, 1, 1, 0, 0, -i * TAU / 3)])], rocket);
  const bubble = new T.Mesh(new T.SphereGeometry(.3, 16, 12), new T.MeshLambertMaterial({ color: '#a8e6ff', transparent: true, opacity: .75, emissive: '#3b7fa0' })); bubble.position.set(.1, -.1, -1.35); wb.add(bubble);
  const stars = group(0, 1.15, 0, wolf); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; mesh([[new T.OctahedronGeometry(.17), '#ffd23f', M4(Math.cos(a) * .85, 0, Math.sin(a) * .85, 1, 1.4, 1)]], stars) }
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 256; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
  const sign = group(0, 0, -.95), board = new T.Mesh(new T.PlaneGeometry(1.9, 1.27), new T.MeshBasicMaterial({ map: tex })); board.position.set(0, 1.12, -.05); board.rotation.y = Math.PI; sign.add(board); mesh([[box(.12, 1.5, .08), '#a8673a', M4(0, .1, .04)], [box(2.02, 1.39, .06), '#a8673a', M4(0, 1.12, .02)]], sign);
  const props = { fork, knife, napkin, costume, rocket, bubble, stars, sign };
  const SIGNS = {
    menu(x) { face(x, 96, 132, 52); x.fillText('=', 192, 136); ham(x, 288, 130) },
    snack(x, s) { x.fillText('SNACK', 192, 88); x.save(); x.translate(192, 182); x.scale(s, 1); x.fillStyle = '#ea3546'; x.beginPath(); [[-110, -16], [30, -16], [30, -46], [112, 0], [30, 46], [30, 16], [-110, 16]].forEach(p => x.lineTo(...p)); x.fill(); x.restore() },
    meh(x) { x.font = '120px "Titan One",sans-serif'; x.fillText('MEH.', 192, 136) },
  };
  function face(x, a, b, r) { x.fillStyle = '#ff8fb8'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(a + s * r * .3, b - r * .8); x.lineTo(a + s * r, b - r * 1.35); x.lineTo(a + s * r * .95, b - r * .35); x.fill() } x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); x.fillStyle = '#ffc4da'; x.beginPath(); x.ellipse(a, b + r * .25, r * .42, r * .3, 0, 0, TAU); x.fill(); x.fillStyle = '#3b1c5c'; for (const s of [-1, 1]) for (const [u, v, q] of [[.42, -.22, .13], [.15, .25, .08]]) { x.beginPath(); x.arc(a + s * r * u, b + r * v, r * q, 0, TAU); x.fill() } }
  function ham(x, a, b) { x.save(); x.translate(a, b); x.rotate(.6); x.fillStyle = '#e9d9b8'; x.fillRect(-9, 20, 18, 62); for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 10, 84, 13, 0, TAU); x.fill() } x.fillStyle = '#d97b2a'; x.beginPath(); x.ellipse(0, -14, 42, 54, 0, 0, TAU); x.fill(); x.fillStyle = '#ffb45e'; x.beginPath(); x.ellipse(-14, -30, 9, 16, .4, 0, TAU); x.fill(); x.restore() }
  function paint(k, s) { const x = cv.getContext('2d'); x.fillStyle = '#fff6df'; x.fillRect(0, 0, 384, 256); x.fillStyle = '#3b1c5c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '84px "Titan One",sans-serif'; SIGNS[k](x, s); tex.needsUpdate = true }

  /* ── moods ── brow: + angry, - worried · lid: 0 open, 1 shut · jaw and tongue: 0 to 1 */
  const MOOD = {
    mean: { brow: .42, lid: .16, jaw: .12 }, smug: { brow: .22, lid: .3, jaw: .1 }, glee: { brow: .12, up: .08, lid: .08, jaw: .75 }, hungry: { brow: .1, up: .07, lid: .05, jaw: .55, tongue: 1 }, shock: { brow: -.38, up: .17, wide: 1.22, jaw: .8, pin: .6 },
    asleep: { brow: -.18, lid: 1, jaw: .1 }, tired: { brow: -.4, up: .03, lid: .32, jaw: .75, tongue: 1.3 }, innocent: { brow: -.32, up: .16, jaw: 0, wide: 1.1 }, dizzy: { brow: -.25, up: .1, jaw: .6, tongue: 1, swirl: 1, wide: 1.1 }, bored: { brow: -.02, lid: .4, jaw: 0 }, squeeze: { brow: .5, up: -.05, lid: 1, jaw: 0 },
  };
  const F = { brow: .42, up: 0, lid: .16, jaw: .1, tongue: 0, wide: 1, pin: 1, lx: 0, ly: 0 }; let mood = 'mean', lx = 0, ly = 0, chomp = 0, blink = 2, soot = 0, sooty = false;
  const sootM = lit({ color: '#3a3548', side: T.DoubleSide }, .5), skins = []; wb.traverse(o => { if (o.isMesh && o.material === pigM && !stars.children.includes(o)) skins.push(o) });
  const eyeParts = new Set(eyes.flatMap(e => [e.g.children[0], ...e.pupil.children, ...e.swirl.children]));
  function blacken(on) { if (on === sooty) return; sooty = on; for (const m of skins) if (!eyeParts.has(m)) m.material = on ? sootM : pigM }

  /* ── routines: he flies up beside you for a few seconds. All harmless, and you can ram him with W ── */
  const A = { on: null, id: '', t: 0, next: 12, bag: [], x: 0, side: 1, ch: 0, laugh: 0, rec: 0, bv: null, ev: 0 };
  const P = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, k: 5 }; // where he wants to be
  const once = (n, t, f) => { if (A.ev === n && A.t >= t) { A.ev++; f() } }, show = (...a) => a.forEach(p => p.visible = true), look = (x, y = 0) => { lx = x; ly = y };
  const reach = (a, b, c = a, d = -b) => { arms.forEach((g, i) => { g.visible = true; g.rotation.x = i ? c : a; g.rotation.y = i ? d : b }) };
  const GAGS = {
    dinner: { time: 4.4, start() { show(fork, knife, napkin) }, step(t) { // sets the table
      const c = Math.max(0, Math.sin(t * 7)) ** 4 * (t > .9 && t < 2.8); mood = 'hungry'; look(-A.side * .8); reach(.35 + Math.sin(t * 3) * .1, .45 - c * .7, .35 - Math.sin(t * 3) * .1, -.45 + c * .7); P.roll = Math.sin(t * 3.5) * .1;
      once(0, 1.1, () => Snd.clink()); once(1, 2, () => Snd.clink()); if (t > 1 && Math.random() < .09) puffs.add({ x: wolf.position.x - A.side * .3, y: wolf.position.y - .4, z: wolf.position.z + 1.2, vy: -5, own: 1, l: .5, s: .09, c: '#a8e6ff' });
    } },
    sign: { time: 4, start() { show(sign); paint(A.pic || pick(['menu', 'snack']), -A.side) }, step(t) { mood = A.pic ? 'bored' : t % 1.6 < .8 ? 'smug' : 'glee'; look(t % 1.6 < .8 ? 0 : -A.side * .8); reach(.2, -.45); P.y -= .35; sign.rotation.z = Math.sin(t * 5) * .08; sign.scale.setScalar(ss(.1, .4, t)) } },
    disguise: { time: 4.6, start() { show(costume); beanie.visible = false; snout.position.set(0, .02, -1.2); snout.visible = costume.visible = true }, step(t) { // nobody suspects a thing
      const off = t > 3.1; if (!off) { mood = 'innocent'; look(Math.sin(t * 3.4) > 0 ? .85 : -.85, .1); P.roll = Math.sin(t * 5) * .12 } else { mood = 'shock'; look(0, -.3); P.y += .35; snout.position.y += .14; snout.position.x += A.side * .09; snout.rotation.z += .3 }
      costume.children[1].rotation.x = 0; once(0, .8, () => Snd.oinky()); once(1, 3.1, () => { Snd.boing(); pop('!', wolf.position.x, wolf.position.y + 1.9, wolf.position.z, 54, '#ffd23f') });
    } },
    nap: { time: 4.8, start() { show(bubble) }, step(t) { // running after a pig all day is hard work
      const up = t > 3.4; if (!up) { mood = 'asleep'; P.roll = Math.sin(t * 1.5) * .35; P.pitch = .12 + Math.sin(t * 2.4) * .06; P.y += Math.sin(t * 2.4) * .22; bubble.scale.setScalar(.25 + ss(0, 3.4, t) * .9 + Math.sin(t * 2.4) * .22) } else { mood = 'shock'; P.y += .5 * Math.max(0, 1 - (t - 3.4) * 2); look(Math.sin(t * 22) * .7) }
      once(0, .4, () => Snd.snore()); once(1, 1.9, () => Snd.snore()); once(2, 3.4, () => { bubble.visible = false; Snd.pop(); Snd.yelp(); for (let i = 0; i < 8; i++) puffs.add({ x: wolf.position.x, y: wolf.position.y, z: wolf.position.z + 1.4, vx: rnd(-6, 6), vy: rnd(-4, 6), own: 1, l: .4, s: .12, c: '#c8f1ff' }) });
    } },
    rocket: { time: 5.2, start() { show(rocket) }, step(t, dt) { // a flawless plan
      if (t < 1.3) { mood = 'glee'; look(-A.side * .6); P.y += .5; P.roll = Math.sin(t * 70) * .03 * t; P.yaw = lerp(P.yaw, 0, ss(.8, 1.2, t)) } else if (t < 2.5) { mood = 'shock'; P.yaw = 0; P.y += 1; P.z = wolf.position.z - 90 * dt * 4; P.k = 20; wolf.position.z -= 62 * dt; P.z = wolf.position.z } else { mood = 'dizzy'; stars.visible = true; soot = 1; P.z = t < 4.4 ? 0 : 13; P.k = 2.6; P.roll = Math.sin(t * 6) * .25; P.y += .2 }
      const q = wolf.position; if (t > .5 && t < 2.5) for (let i = 0; i < 2; i++) puffs.add({ x: q.x + rnd(-.2, .2), y: q.y - .75, z: q.z + (Math.cos(wolf.rotation.y) > 0 ? 1.5 : 0), vz: t > 1.3 ? 22 : 6, vy: rnd(-1, 1), own: 1, drag: 1, l: rnd(.3, .6), s: rnd(.3, .55), grow: 1, c: pick(['#ffd23f', '#ff8a2f', '#fff']) });
      if (t > 1.3 && t < 2.5) for (const o of obs) if (o.st === 1 && o.k !== 'bomb' && Math.abs(o.g.position.z - q.z) < 5 && Math.abs(o.g.position.x - q.x) < 3) { burst(o.g.position.x, 0, o.g.position.z, 3); breakUp(o, q.x); drop(o); Snd.knock() }
      once(0, 1.3, () => { Snd.zoom(); G.trauma = Math.max(G.trauma, .3) }); once(1, 2.5, () => { rocket.visible = false; Snd.boom(); burst(q.x, q.y, q.z, 9); ring(q.x, q.y, q.z, 16, '#ff8a2f', .6); for (let i = 0; i < 24; i++) { const a = rnd(TAU), v = rnd(5, 22); puffs.add({ x: q.x, y: q.y, z: q.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(-6, 12), drag: 2.4, own: 1, l: rnd(.6, 1.2), s: rnd(.8, 1.8), grow: 1, c: pick(['#ffd23f', '#ff8a2f', '#6b6590', '#fff']) }) } });
    } },
    stall: { time: 3.9, still: 1, start() { }, step(t, dt) { // the beanie gives up
      if (t < 1.1) { mood = 'smug'; look(-A.side * .7) } else if (t < 2.5) { mood = t < 1.8 ? 'bored' : 'innocent'; look(0, t < 1.8 ? .9 : 0); A.stop = 1 } else { mood = 'shock'; look(0, -.8); reach(1 + Math.sin(t * 40) * .5, -.7, 1 - Math.sin(t * 40) * .5); A.stop = 1; P.y -= 60 * (t - 2.5) ** 2; P.k = 12 }
      once(0, 1.1, () => Snd.sputter()); once(1, 2.45, () => Snd.whistle());
    } },
    tired: { time: 2.4, start() { }, step(t) { mood = 'tired'; look(-A.side * .6, -.2); P.y += -.3 + Math.sin(t * 13) * .12; P.pitch = .1; if (Math.random() < .2) puffs.add({ x: wolf.position.x + rnd(-.8, .8), y: wolf.position.y + .9, z: wolf.position.z, vx: rnd(-4, 4), vy: 4, own: 1, l: .4, s: .1, c: '#a8e6ff' }); once(0, .1, () => Snd.pant()) } }, // you got away
    bonked: { time: 1.5, start() { show(stars) }, step(t, dt) { mood = 'dizzy'; wolf.position.x += A.bv * 15 * dt; wolf.position.y += (13 - 24 * t) * dt; wolf.position.z += (t < .5 ? -20 : 10) * dt; wolf.rotation.z += A.bv * -11 * dt; P.x = wolf.position.x; P.y = wolf.position.y; P.z = wolf.position.z; P.free = 1 } },
  };
  const ROUTINE = ['dinner', 'sign', 'disguise', 'nap', 'rocket', 'stall'];
  function tidy() { for (const k in props) props[k].visible = false; arms.forEach(a => a.visible = false); beanie.visible = true; A.stop = 0; snout.rotation.set(0, 0, 0) } tidy();
  function begin(id, pic) { tidy(); A.pic = pic; const p = wolf.position; A.on = GAGS[id]; A.id = id; A.t = 0; A.ev = 0; if (id !== 'bonked') { A.side = id === 'tired' ? Math.sign(p.x - G.px) || 1 : G.px > 1.5 ? -1 : G.px < -1.5 ? 1 : pick([-1, 1]); if (id !== 'tired' && !(wolf.visible && G.wolfZ < 8)) p.set(G.px + A.side * 6, .5, 13); A.x = p.x } A.on.start() }
  function end() { if (!A.on) return; if (A.id === 'stall' || A.id === 'bonked') { G.wolfZ = 15; wolf.rotation.z = 0 } else { G.wolfZ = Math.max(3, wolf.position.z); G.wolfX = wolf.position.x } A.on = null; wolf.scale.setScalar(1); A.next = rnd(...EVERY); tidy() }
  function bonk() { // you got him
    const p = wolf.position, x2 = G.fx.x2 > 0 ? 2 : 1; A.bv = Math.sign(p.x - G.px) || 1; burst(p.x, p.y + .4, p.z + .6, 4.5); ring(p.x, p.y, p.z, 9, '#ffd23f', .4); Snd.smash(3, true); Snd.yelp(); G.trauma = Math.max(G.trauma, .5); G.stop = .07; G.sqv += 8; gain(500, ''); pop('BONK! +' + 500 * x2, p.x, p.y + 1.8, p.z, 44, '#ffd23f'); extras.did('wolf');
    for (let i = 0; i < 8 && coins.length < 88; i++) coins.push({ x: clamp(p.x + rnd(-3, 3), -8.5, 8.5), y: rnd(0, 1), z: -rnd(6, 22), t: rnd(TAU), p: 1 }); for (let i = 0; i < 16; i++) bits.add({ x: p.x, y: p.y, z: p.z, vx: rnd(-9, 9), vy: rnd(1, 11), vz: rnd(-8, 6), own: 1, g: 9, drag: 1.6, l: rnd(.7, 1.4), s: rnd(.14, .3), sy: .14, w: rnd(-8, 8), c: pick([FUR, PALE, '#4d5683']) }); begin('bonked');
  }

  const api = {
    MOODS, A, F, begin, bonk, GAGS,
    start() { end(); A.next = rnd(11, 16); A.ch = 0; A.laugh = 0; A.rec = 0; soot = 0; blacken(false); mood = 'mean' },
    clear() { end(); soot = 0; blacken(false); mood = 'mean' },
    set mood(m) { mood = m }, look,
    get stalled() { return !!A.stop },
    update(dt) { // true while he is busy with something of his own
      if (!MOODS) return false; const ch = G.chase > 0;
      if (ch && !A.ch) { end(); A.laugh = 1.15; Snd.laugh() } const free = !boss.on && !extras.busy && !rush() && G.over <= 0 && !(G.fx.cannon > 0);
      if (!ch && A.ch && free && G.wolfZ < 8 && G.boost <= 0) begin('tired'); if (ch && G.boost > 0 && G.wolfZ < 6.5 && soot <= 0) { soot = 1; Snd.pant() } // a face full of exhaust
      A.ch = ch; if (!extras.F.beat) A.rec = 0; else if (!A.rec) { A.rec = 1; A.next = Math.min(A.next, 1.6); A.meh = 1 }
      if (!free) { A.next = Math.max(2.5, A.next - dt); if (A.on && A.id !== 'bonked') end(); return A.id === 'bonked' && A.on && !extras.wolf ? run(dt) : false }
      if (!A.on) { if (!ch && G.dist > 260 && !(boss.B?.calm < 7) && (A.next -= dt) < 0) { if (A.meh) { A.meh = 0; begin('sign', 'meh') } else { if (!A.bag.length) A.bag = [...ROUTINE].sort(() => Math.random() - .5); begin(A.bag.pop()) } } if (!A.on) return false }
      return run(dt);
    },
    face(dt, rdt) { // every frame, whatever he is doing
      if (!MOODS) return; const on = G.mode === 'play', ch = on && G.chase > 0; chomp = 0;
      if (on && extras.wolf) { mood = 'hungry'; look(0, .3) } else if (on && !A.on) {
        if (ch) { A.laugh = Math.max(0, A.laugh - dt); mood = A.laugh > 0 ? 'glee' : 'mean'; look(G.px > wolf.position.x ? .5 : -.5); if (A.laugh > 0) { const s = wolf.position.x > G.px ? 1 : -1, k = ss(0, .22, 1.15 - A.laugh) * ss(0, .25, A.laugh); wolf.rotation.y = lerp(wolf.rotation.y, s * Math.PI * .86, k); wolf.rotation.x *= 1 - k; wolf.position.y += Math.abs(Math.sin(A.laugh * 16)) * .28 * k } else chomp = Math.max(0, Math.sin(G.t * 7)) } else { mood = 'mean'; look(G.px > wolf.position.x ? .5 : -.5) }
      } else if (G.mode === 'menu') { const t = G.t % 9; mood = t < 4 ? 'smug' : t < 5.6 ? 'hungry' : t < 7.4 ? 'glee' : 'smug'; look(t > 5.6 && t < 7.4 ? .95 : -.3) }
      else if (G.mode === 'intro') { const t = G.t; mood = t < 1.42 ? 'shock' : t < 2.9 ? 'squeeze' : t < 3.7 ? 'smug' : 'glee'; look(t > 3.7 && t % .9 < .4 ? .6 : -.2) }
      else if (G.mode === 'dead' || G.mode === 'over') { mood = G.caught ? G.mode === 'over' || G.t % 2.4 < 1.5 ? 'glee' : 'hungry' : 'hungry'; look(0, G.caught ? -.4 : 0); if (G.caught && G.mode === 'dead' && !napkin.visible) { tidy(); napkin.visible = true } }
      if (!on && A.on) end(); const m = MOOD[mood], k = 1 - Math.exp(-13 * rdt); for (const [n, d] of [['brow', 0], ['up', 0], ['lid', 0], ['jaw', 0], ['tongue', 0], ['wide', 1], ['pin', 1]]) F[n] += ((m[n] ?? d) - F[n]) * k; F.lx += (lx - F.lx) * k; F.ly += (ly - F.ly) * k;
      if ((blink -= rdt) < -.13) blink = rnd(1.4, 4); const T0 = performance.now ? G.t : 0, wink = G.mode === 'menu' && G.t % 9 > 6.1 && G.t % 9 < 6.6;
      for (const e of eyes) { const lid = Math.max(F.lid, blink < 0 ? 1 : 0, wink && e.s > 0 ? 1 : 0); e.lid.rotation.x = lerp(.95, -1.5, lid); e.lid.visible = lid > .03; e.g.scale.set(F.wide, 1.12 * F.wide, .6); e.pupil.visible = !m.swirl && lid < .8; e.swirl.visible = !!m.swirl; e.swirl.rotation.z = T0 * 9; e.pupil.scale.set(F.pin, F.pin, 1); e.pupil.position.set(F.lx * .085, F.ly * .1, 0); e.brow.rotation.z = e.s * F.brow; e.brow.position.y = .43 + F.up + Math.max(0, F.wide - 1) * .2 }
      const laugh = mood === 'glee' ? Math.sin(T0 * 26) * .14 : 0, lick = mood === 'hungry' ? Math.sin(T0 * 8) : 0; jaw.rotation.x = -Math.max(0, F.jaw * .62 + laugh + chomp * .55); tongue.scale.set(1, 1, .3 + F.tongue * .8); tongue.position.x = lick * .1; tongue.rotation.set(F.tongue * .35, -lick * .5, 0);
      stars.rotation.y = T0 * 5; if (soot > 0) { soot -= dt * .45; blacken(soot > .18); if (sooty && Math.random() < dt * 14) puffs.add({ x: wolf.position.x + rnd(-.5, .5), y: wolf.position.y + .6, z: wolf.position.z, vy: 3, vz: 7, own: 1, l: .6, s: .25, grow: 1, c: '#6b6590' }) }
    },
  };
  function run(dt) {
    A.t += dt; const t = A.t, g = A.on, port = innerHeight > innerWidth, q = wolf.position, left = g.time - t, wide = port ? 2.5 : 5.4, cx = cam.position.x;
    if (A.id !== 'rocket' || t < 1.3) { // stay in shot, and out of the pig's way unless it is ramming
      let x = clamp(A.x, cx - wide - 1, cx + wide + 1); if (t < .4) x = cx + A.side * wide; if (G.boost <= 0 && Math.abs(x - G.px) < 2.5) x = G.px + (Math.sign(x - G.px) || A.side) * 2.5; A.x = clamp(damp(A.x, x, 6, dt), -11, 11);
    }
    Object.assign(P, { x: A.x, y: (port ? 0 : .35) + Math.sin(G.t * 3) * .15, z: A.id === 'tired' ? 3 : .8, yaw: A.side * Math.PI * .87, pitch: -.06, roll: 0, k: 6, free: 0 }); if (left < .6 && A.id !== 'bonked') { P.z = 13; P.k = 4 }
    if (t > .8 && A.id !== 'bonked' && A.id !== 'stall' && q.z > -3) for (const o of obs) if (o.st === 1) { const u = o.g.position; if (u.z > -34 && u.z < q.z + 2 && Math.abs(u.x - q.x) < (o.k === 'wall' ? o.w / 2 + 1.2 : 2.6)) { o.miss ??= t < 2 || Math.random() < .65; if (o.miss) P.dodge = 1 } } // mostly he ducks in time
    wolf.scale.setScalar(damp(wolf.scale.x, 1.2, 5, dt)); wolf.visible = true; const wasZ = P.z, dodge = P.dodge; P.dodge = 0; g.step(t, dt); if (dodge) { P.y -= 2.7; P.k = Math.max(P.k, 6) } if (left < .6 && A.id !== 'bonked') P.z = Math.max(P.z, wasZ);
    if (!P.free) { q.x = damp(q.x, P.x, 7, dt); q.y = damp(q.y, P.y, P.k + 2, dt); q.z = damp(q.z, P.z, P.k, dt); wolf.rotation.y = damp(wolf.rotation.y, P.yaw, 9, dt); wolf.rotation.x = damp(wolf.rotation.x, P.pitch, 9, dt); wolf.rotation.z = damp(wolf.rotation.z, P.roll, 14, dt) } wtail.rotation.x = Math.sin(G.t * (mood === 'asleep' ? 2 : 11)) * .35;
    if (A.id !== 'bonked' && t > .45 && q.z > -4 && q.z < 4.5 && q.y > -3 && G.boost > 0 && Math.abs(q.x - G.px) < 1.9) bonk();
    else if (A.id !== 'bonked' && t > .8 && q.z > -3 && q.z < 5) for (const o of obs) if (o.st === 1 && !o.miss && Math.abs(o.g.position.z - q.z) < 1.6 && Math.abs(o.g.position.x - q.x) < 1.5 && Math.abs(o.g.position.y - q.y) < 1.8) { Snd.knock(); Snd.yelp(); burst(q.x, q.y + .5, q.z, 3); A.bv = Math.sign(q.x - o.g.position.x) || A.side; begin('bonked'); break } // he never looks where he is going
    if (A.on && A.t >= A.on.time) end(); return true;
  }
  return api;
}
