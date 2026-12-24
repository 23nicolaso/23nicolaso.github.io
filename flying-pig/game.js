import * as T from 'three';
import { makeShop } from './shop.js';
import { makeWolf, MOODS } from './wolf.js'; // the wolf's face, moods and routines (one on/off switch)
import { makeBoard } from './board.js'; // the leaderboard (one on/off switch)
import { makeExtras } from './extras.js'; // record flag, missions, golden moments (each has its own on/off switch)
import { makeBoss } from './boss.js'; // the bosses, one every minute and a half of flying (has its own on/off switch)
import { makeEvents } from './events.js'; // smashable buildings, sandworms, ice spires, eruptions (has its own on/off switch)
import { makeWorlds } from './world.js'; // sky colours, scenery and the order of the worlds

/* ───────── helpers ───────── */
const $ = id => document.getElementById(id), app = $('app');
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(b, a, Math.exp(-k * dt));
const ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FIELD = 9.2, FAR = 230;
/* OVERFLOW: score points fast and the score fills with gold; when it spills over you get a few seconds of free smashing at double points.
   Always on. Set OVERFLOW to false to take the whole system out. */
const OVERFLOW = true, OVER_TIME = 6, OVER_DRAIN = .025, OVER_GROW = .45; // drain per second; each overflow makes the next one this much harder to fill
const FILL = { smash: .075, big: .1, small: .02, knock: .02, near: .03, coin: .003 }; // how much each action fills the meter

const PAINT = ['#ff7a2f', '#ffc21f', '#13b5a3', '#3568f0', '#7a4ff0', '#ea3546'];

/* ───────── renderer / scene ───────── */
const canvas = $('c');
const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 900);
scene.fog = new T.Fog('#fff0cf', 90, FAR);
const hemi = new T.HemisphereLight('#fff', '#abc', 2.1), key = new T.DirectionalLight('#fff', 2.3);
key.position.set(-5, 9, 6); scene.add(hemi, key);

/* world bends away like a globe, plus a soft rim light. shared by all lit materials */
const uBend = { value: new T.Vector2(0, .00052) }, uRim = { value: new T.Color('#fff') };
function bend(m, rim = 0) {
  m.onBeforeCompile = s => {
    s.uniforms.uBend = uBend; s.uniforms.uRim = uRim;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      float bz=max(0.,-mvPosition.z-14.); mvPosition.y-=uBend.y*bz*bz; mvPosition.x+=uBend.x*bz*bz; gl_Position=projectionMatrix*mvPosition;`);
    if (rim) s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      float rf=1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.); outgoingLight+=uRim*rf*rf*rf*${rim.toFixed(2)};
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'bend' + rim; return m;
}
const lit = (o = {}, rim = .35) => bend(new T.MeshLambertMaterial(o), rim), flat = (o = {}) => bend(new T.MeshBasicMaterial(o));
const mPaint = lit({ vertexColors: true, side: T.DoubleSide }), mWhite = lit({ color: '#fff' });

/* sky dome */
const sky = new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: V() }, mid: { value: V() }, hor: { value: V() }, sun: { value: V() }, stars: { value: 0 }, aur: { value: 0 }, time: { value: 0 }, sd: { value: V(.34, .2, -1).normalize() } },
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,mid,hor,sun,sd;uniform float stars,aur,time;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  void main(){vec3 n=normalize(d);float y=n.y+.04;vec3 c=mix(hor,mid,smoothstep(0.,.26,y));c=mix(c,top,smoothstep(.2,.75,y));
  float s=dot(n,sd);c=mix(c,sun,smoothstep(.9935,.9945,s));c+=sun*(pow(max(s,0.),60.)*.28+pow(max(s,0.),8.)*.10);
  vec2 g=vec2(atan(n.x,-n.z)*40.,n.y*48.);vec2 id=floor(g);float r=h(id);vec2 f=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6;
  c+=stars*step(.86,r)*smoothstep(.09,.02,length(f))*smoothstep(.12,.4,n.y);
  if(aur>.01){float a=atan(n.x,-n.z),w=.15+.05*sin(a*3.+time*.25)+.035*sin(a*8.-time*.4),b=n.y-w,v=.6+.4*sin(a*46.+sin(a*9.+time*.6)*3.);c+=aur*mix(vec3(.12,.95,.55),vec3(.55,.25,.95),smoothstep(0.,.3,b))*smoothstep(-.02,.03,b)*smoothstep(.3,.02,b)*v*.6;}
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`
})); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

/* geometry merge with vertex colours */
function merge(list) {
  const p = [], n = [], c = []; const col = new T.Color();
  for (const [g0, color, m, fn] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); if (fn !== 'smooth') g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); col.set(typeof color === 'function' ? color(P.getX(i), P.getY(i), P.getZ(i)) : color); c.push(col.r, col.g, col.b) }
  }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); o.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return o;
}
const M4 = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));

/* sea, islands, clouds */
function island(seed) {
  const L = [], r = (a, b) => a + (b - a) * (Math.abs(Math.sin(seed += 12.9898) * 43758.5) % 1), cyl = (a, b, h, s) => new T.CylinderGeometry(a, b, h, s);
  L.push([cyl(15, 17, 1.2, 11), '#ffe7ad', M4(0, .3, 0, 1, 1, .8)], [cyl(11.5, 13.5, 3, 10), '#7fd069', M4(0, 1.8, 0, 1, 1, .8)], [cyl(5, 8, 4, 8), '#5fbb5e', M4(r(-4, 4), 4.6, r(-2, 2))]);
  for (let i = 0; i < 9; i++) { const a = r(0, TAU), d = r(4, 11), s = r(.8, 1.5), x = Math.cos(a) * d, z = Math.sin(a) * d * .75, y = d < 7 ? 6.4 : 3.2; L.push([new T.ConeGeometry(1.5, 4, 6), '#2f9d6a', M4(x, y + 2 * s, z, s)], [cyl(.35, .35, 1.4, 5), '#8b5a3c', M4(x, y, z, s)]) }
  for (let i = 0; i < 3; i++) { const x = r(-8, 8), z = r(3, 7), y = 3.7; L.push([new T.BoxGeometry(2.2, 2, 2.2), '#fff6e6', M4(x, y + .6, z)], [new T.ConeGeometry(2, 1.5, 4), pick(['#ff7a5c', '#ffb23e', '#5f8cff']), M4(x, y + 2.3, z, 1, 1, 1, 0, Math.PI / 4)]) }
  return merge(L);
}
function cloudGeo(seed) {
  const L = [], n = 6 + seed % 3; for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1, r = (1.25 - Math.abs(t) * .7) * rnd(.85, 1.15); L.push([new T.IcosahedronGeometry(r, 3), '#fff', M4(t * 3 + rnd(-.2, .2), r * .45, rnd(-.7, .7), 1, .85, 1), 'smooth']) }
  const g = merge(L), P = g.attributes.position, C = g.attributes.color, w = new T.Color('#fff'), s = new T.Color('#b9c6f5'), k = new T.Color();
  for (let i = 0; i < P.count; i++) { if (P.getY(i) < -.25) P.setY(i, -.25 + (P.getY(i) + .25) * .2); k.lerpColors(s, w, ss(-.4, 1.1, P.getY(i))); C.setXYZ(i, k.r, k.g, k.b) } return g;
}
const D = new T.Object3D();
class Field { // recycled scenery
  constructor(geo, mat, n, place) { this.m = new T.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.place = place; this.o = Array.from({ length: n }, () => place({}, rnd(-FAR - 60, 20))); scene.add(this.m) }
  update(dz, k = 1) { this.m.visible = k > .02; this.o.forEach((o, i) => { o.z += dz; if (o.z > 40) this.place(o, -FAR - rnd(20, 70)); D.position.set(o.x, o.y, o.z); D.rotation.set(0, o.r, 0); D.scale.set(o.s, o.s * (o.sy || 1), o.s).multiplyScalar(Math.max(k, .01)); D.updateMatrix(); this.m.setMatrixAt(i, D.matrix) }); this.m.instanceMatrix.needsUpdate = true }
}
const mCloud = lit({ vertexColors: true }, .25), fields = [];
for (let i = 0; i < 3; i++) {
  const cg = cloudGeo(i);
  fields.push(new Field(cg, mCloud, 13, (o, z) => Object.assign(o, { x: rnd(-90, 90), y: rnd(-32, -15), z, r: rnd(-.5, .5), s: rnd(2.6, 6), sy: rnd(.7, 1) })));
  fields.push(new Field(cg, mCloud, 7, (o, z) => { const s = pick([-1, 1]); return Object.assign(o, { x: s * rnd(26, 95), y: rnd(-6, 26), z, r: rnd(-.5, .5), s: rnd(1.8, 5) }) }));
}
/* wind streaks */
const streak = new T.InstancedMesh(new T.BoxGeometry(.035, .035, 1), flat({ color: '#fff', transparent: true, opacity: .5, depthWrite: false }), 46); streak.frustumCulled = false; scene.add(streak);
const streaks = Array.from({ length: 46 }, () => ({ x: rnd(-22, 22), y: rnd(-8, 12), z: rnd(-140, 10) }));

/* ───────── baked models ───────── */
const un = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer) };
function part(p, map = c => c) {
  const g = new T.BufferGeometry(), P = Float32Array.from(un(p.p, Int16Array), v => v / 2000), N = Float32Array.from(un(p.n, Int8Array), v => v / 127), I = un(p.c, Uint8Array), pal = p.pal.map(c => new T.Color(map(c))), C = new Float32Array(P.length);
  I.forEach((k, i) => pal[k].toArray(C, i * 3));
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); return g;
}
const MD = window.MODELS;
const paintMap = {
  prop: a => c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)); return r > 100 && b < 60 ? '#fff4d8' : g > r && g >= 32 ? a : g + r > 100 ? '#6b7291' : '#363b5c' },
  liner: a => c => ({ '#f53f30': a, '#79909e': '#c9d3ea', '#009be6': '#3b4a86' })[c] || '#ffffff',
  heli: a => c => ({ '#ffffff': a, '#5a5a5a': '#3c4166', '#1ccdf3': '#b8f1ff' })[c] || c,
  jet: a => c => ({ '#455965': a, '#79909e': '#e8ecfa', '#191919': '#363b5c', '#81dfeb': '#b8f1ff' })[c] || c,
  sea: a => c => ({ '#81dfeb': a, '#191919': '#363b5c', '#ff9b00': '#ffc93c' })[c] || c,
};
// circles: hit shapes in local [x, z, radius]; hub = where the rotor sits
const SPEC = {
  prop: { k: 13, th: .16, hit: [[0, 1.7, .6], [0, .2, .65], [0, -1.6, .5], [-1.6, .5, .5], [1.6, .5, .5], [-2.6, .5, .25], [2.6, .5, .25]], ax: 'z', rad: 3.4 },
  liner: { k: 24, th: .22, hit: [[0, 5.5, .8], [0, 3.6, 1], [0, 1.6, 1], [0, -.4, 1], [0, -2.4, 1], [0, -4.6, .8], [-2.4, .5, .9], [2.4, .5, .9], [-4.2, -.6, .7], [4.2, -.6, .7], [-5.6, -1.4, .5], [5.6, -1.4, .5]], rad: 7 },
  heli: { k: 14, th: .16, hit: [[0, 2.2, .9], [0, .9, .95], [0, -.6, .8], [0, -2.2, .4], [0, -3.6, .4]], ax: 'y', rad: 4 },
  jet: { k: 15, th: .16, hit: [[0, 3, .4], [0, 1.4, .6], [0, -.4, .8], [0, -2, .9], [-1.9, -1.3, .6], [1.9, -1.3, .6]], rad: 4 },
  sea: { k: 14, th: .16, hit: [[0, 2.4, .7], [0, .8, .8], [0, -1.2, .7], [-1.9, .4, .6], [1.9, .4, .6], [-2.7, .4, .25], [2.7, .4, .25]], ax: 'z', rad: 3.5 },
};

/* Turn a hull into thick torn shell pieces: subdivide, cluster, give each cluster an inner wall and glowing torn edges */
function fracture(geo, K, th) {
  let tris = []; const P = geo.attributes.position.array, C = geo.attributes.color.array;
  for (let i = 0; i < P.length; i += 9) tris.push([V(P[i], P[i + 1], P[i + 2]), V(P[i + 3], P[i + 4], P[i + 5]), V(P[i + 6], P[i + 7], P[i + 8]), i / 3 | 0]);
  const maxE = 1.5; for (let i = 0; i < tris.length && tris.length < 6000; i++) {
    let t = tris[i]; for (; ;) { const e = [t[0].distanceTo(t[1]), t[1].distanceTo(t[2]), t[2].distanceTo(t[0])], m = Math.max(...e); if (m < maxE) break; const k = e.indexOf(m), a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], q = a.clone().add(b).multiplyScalar(.5); tris.push([q, b, c, t[3]]); t = [a, q, c, t[3]] } tris[i] = t
  }
  const cen = tris.map(t => V().add(t[0]).add(t[1]).add(t[2]).divideScalar(3)), seeds = [cen[Math.random() * cen.length | 0]], ds = cen.map(() => 1e9), own = cen.map(() => 0);
  for (let s = 0; s < K; s++) { let far = 0, fi = 0; cen.forEach((c, i) => { const d = c.distanceToSquared(seeds[s]); if (d < ds[i]) { ds[i] = d; own[i] = s } if (ds[i] > far) { far = ds[i]; fi = i } }); if (s < K - 1) seeds.push(cen[fi]) }
  const kf = v => (v.x * 90 | 0) + ',' + (v.y * 90 | 0) + ',' + (v.z * 90 | 0), hot = new T.Color('#ff9a3d'), inn = new T.Color('#ffe9c4'), out = [];
  for (let s = 0; s < K; s++) {
    const T0 = tris.filter((_, i) => own[i] === s); if (!T0.length) continue; const c = V(); T0.forEach(t => c.add(t[0]).add(t[1]).add(t[2])); c.divideScalar(T0.length * 3);
    const nm = {}, ed = {}; T0.forEach(t => { const n = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])); if (n.lengthSq() > 0) n.normalize(); t.k = [kf(t[0]), kf(t[1]), kf(t[2])]; t.k.forEach((k, i) => { (nm[k] ??= V()).add(n); ed[k + '|' + t.k[(i + 1) % 3]] = 1 }) });
    for (const k in nm) nm[k].normalize().multiplyScalar(-th);
    const p = [], q = [], put = (v, cr, cg, cb) => { p.push(v.x - c.x, v.y - c.y, v.z - c.z); q.push(cr, cg, cb) };
    T0.forEach(t => {
      const o = t[3] * 3, col = [C[o], C[o + 1], C[o + 2]], I = [0, 1, 2].map(i => t[i].clone().add(nm[t.k[i]]));
      for (let i = 0; i < 3; i++) put(t[i], ...col); for (const i of [0, 2, 1]) put(I[i], inn.r, inn.g, inn.b);
      for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (ed[t.k[j] + '|' + t.k[i]]) continue; for (const v of [t[i], I[i], t[j], t[j], I[i], I[j]]) put(v, hot.r, hot.g, hot.b) }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); out.push({ g, c });
  } return out;
}
const box = (x, y, z) => new T.BoxGeometry(x, y, z);
const KIND = {}; // every type in three paint jobs, with its pieces cut ahead of time
Object.keys(paintMap).forEach((k, n) => KIND[k] = [0, 1, 2].map(v => { const a = PAINT[(n + v * 2) % PAINT.length], map = paintMap[k](a), b = part(MD[k][0], map), r = MD[k][1]; return { body: b, rotor: r && part(r, map), piv: r?.piv, accent: a, bits: fracture(b, SPEC[k].k, SPEC[k].th) } }));
for (const k in KIND) for (const v of KIND[k]) if (v.rotor) v.rotor.translate(-v.piv[0], -v.piv[1], -v.piv[2]);
/* hand-built obstacles, same treatment: body, accent, pre-cut pieces */
Object.assign(SPEC, {
  balloon: { k: 16, th: .1, hit: [[0, 0, 1.9]] }, goose: { k: 4, th: .06, hit: [[0, 0, .45]] }, rocket: { k: 9, th: .12, hit: [[0, 1.4, .5], [0, 0, .6], [0, -1.3, .6]] },
  ufo: { k: 15, th: .14, hit: [[0, 0, 1.7]] }, meteor: { k: 10, th: .5, hit: [[0, 0, 1.2]] }, blimp: { k: 26, th: .2, hit: [[0, 4.4, 1.3], [0, 2.4, 1.9], [0, 0, 2.1], [0, -2.4, 1.9], [0, -4.6, 1.3]] },
  wrecker: { k: 12, th: .3, hit: [[0, 0, 1.55]] }, sat: { k: 16, th: .1, hit: [[0, 0, 1.1], [-2.2, 0, .55], [2.2, 0, .55], [-3.6, 0, .55], [3.6, 0, .55], [-5, 0, .5], [5, 0, .5]] },
  dragon: { k: 6, th: .1, hit: [[0, 0, .95]] }, dragonb: { k: 4, th: .1, hit: [[0, 0, .75]] },
});
const paint2 = (body, accent, K, th) => ({ body, accent, bits: K ? fracture(body, K, th) : [] });
KIND.balloon = [['#ff5d5d', '#fff4d8'], ['#3568f0', '#ffd23f'], ['#13b5a3', '#fff4d8']].map(([a, b]) => paint2(merge([
  [new T.SphereGeometry(2.3, 16, 12), (x, y, z) => a, M4(0, 1.1, 0, 1, 1.12, 1), 'smooth'], [new T.CylinderGeometry(1.35, .5, 1.3, 12, 1, true), b, M4(0, -1.75, 0)],
  ...Array.from({ length: 8 }, (_, i) => [new T.SphereGeometry(2.34, 3, 12, i * TAU / 8, TAU / 16), b, M4(0, 1.1, 0, 1, 1.12, 1), 'smooth']),
  [box(1.1, .8, 1.1), '#b9744a', M4(0, -3.5, 0)], [box(1.25, .16, 1.25), '#8b5a3c', M4(0, -3.1, 0)], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [new T.CylinderGeometry(.03, .03, 1, 4), '#fff', M4(x * .48, -2.6, z * .48)])]), a, 16, .1));
KIND.goose = [paint2(merge([[new T.IcosahedronGeometry(.42, 1), '#fff', M4(0, 0, 0, .85, .8, 1.5)], [new T.CylinderGeometry(.1, .15, .75, 7), '#fff', M4(0, .22, .72, 1, 1, 1, 1.05)], [new T.IcosahedronGeometry(.2, 1), '#363b5c', M4(0, .42, 1.08)], [new T.ConeGeometry(.09, .32, 5), '#ff9b2f', M4(0, .4, 1.36, 1, 1, 1, Math.PI / 2)], [new T.ConeGeometry(.24, .5, 4), '#363b5c', M4(0, .05, -.75, 1, 1, .4, -Math.PI / 2)]]), '#fff', 4, .06)];
const gooseW = merge([[box(1.15, .07, .5), '#f1f3ff', M4(.6, 0, 0)], [box(.5, .07, .4), '#4a5080', M4(1.35, 0, -.05)]]);
KIND.rocket = ['#ea3546', '#7a4ff0'].map(a => paint2(merge([[new T.CylinderGeometry(.55, .55, 2.6, 12), '#fff', M4(0, 0, 0, 1, 1, 1, Math.PI / 2)], [new T.ConeGeometry(.55, 1.1, 12), a, M4(0, 0, 1.85, 1, 1, 1, Math.PI / 2)], [new T.CylinderGeometry(.57, .57, .3, 12), a, M4(0, 0, .5, 1, 1, 1, Math.PI / 2)], [new T.CylinderGeometry(.35, .5, .4, 10), '#363b5c', M4(0, 0, -1.5, 1, 1, 1, Math.PI / 2)],
  ...[0, 1, 2, 3].map(i => [box(.1, .8, .8), a, new T.Matrix4().makeRotationZ(i * Math.PI / 2 + .78).multiply(M4(0, .8, -1.05))])]), a, 9, .12));
KIND.ufo = ['#7a4ff0', '#13b5a3'].map(a => paint2(merge([[new T.SphereGeometry(2, 18, 10), '#d9def2', M4(0, 0, 0, 1, .27, 1)], [new T.CylinderGeometry(2.05, 2.05, .16, 20), a], [new T.SphereGeometry(.95, 14, 8, 0, TAU, 0, Math.PI / 2), '#9ff5e6', M4(0, .3, 0, 1, 1.05, 1)], [new T.IcosahedronGeometry(.36, 1), '#7fd069', M4(0, .72, .72)], [box(.1, .16, .06), '#2b2745', M4(-.13, .78, 1.08)], [box(.1, .16, .06), '#2b2745', M4(.13, .78, 1.08)],
  ...Array.from({ length: 10 }, (_, i) => [new T.IcosahedronGeometry(.16, 1), i % 2 ? '#ffd23f' : '#ff7a2f', M4(Math.cos(i / 10 * TAU) * 1.95, 0, Math.sin(i / 10 * TAU) * 1.95)])]), a, 15, .14));
KIND.meteor = [paint2((() => { const g = new T.IcosahedronGeometry(1.35, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + Math.sin(x * 5 + y * 7) * .09 + Math.sin(z * 6) * .08; P.setXYZ(i, x * k, y * k, z * k) } return merge([[g, (x, y, z) => Math.sin(x * 9 + y * 5 + z * 7) > .35 ? '#ff8a2f' : '#6a4a68']]) })(), '#ff8a2f', 10, .5)];
KIND.bomb = [paint2(merge([[new T.IcosahedronGeometry(.95, 2), '#2a2540', null, 'smooth'], ...[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [.6, .6, .6], [-.6, .6, .6], [.6, -.6, .6], [-.6, -.6, .6], [.6, .6, -.6], [-.6, .6, -.6]].flatMap(v => { const d = V(...v).normalize(), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d), m = l => new T.Matrix4().compose(d.clone().multiplyScalar(l), q, V(1, 1, 1)); return [[new T.CylinderGeometry(.13, .2, .4, 6), '#4b4568', m(1.02)], [new T.IcosahedronGeometry(.14, 1), '#ff3049', m(1.26)]] })]), '#ff3049', 9, .2)];
SPEC.bomb = { hit: [[0, 0, .95]] };
const haloM = flat({ color: '#ff2440', transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide }), haloG = new T.RingGeometry(1.75, 2.05, 36);
const signM = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; x.lineJoin = 'round'; const tri = (w, f) => { x.beginPath(); x.moveTo(64, 20); x.lineTo(114, 108); x.lineTo(14, 108); x.closePath(); x.lineWidth = w; x.strokeStyle = x.fillStyle = f; x.stroke(); x.fill() }; tri(24, '#3a1d5c'); tri(10, '#ffd23f'); x.fillStyle = '#3a1d5c'; x.fillRect(57, 44, 14, 34); x.fillRect(57, 86, 14, 13); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return flat({ map: t, transparent: true, depthWrite: false }) })(), signG = new T.PlaneGeometry(1.7, 1.7);
KIND.blimp = [['#ff7a2f', '#fff4d8'], ['#7a4ff0', '#ffd23f']].map(([a, b]) => paint2(merge([[new T.SphereGeometry(1, 20, 14), (x, y, z) => Math.abs(y) < .55 ? b : a, M4(0, .5, 0, 2.2, 2.2, 6), 'smooth'], [box(1, .8, 2.6), '#5b6390', M4(0, -1.95, .4)], [box(1.06, .3, 2), '#b8f1ff', M4(0, -1.85, .5)],
  ...[0, 1, 2, 3].map(i => [box(.16, 1.9, 1.7), a, new T.Matrix4().makeTranslation(0, .5, 0).multiply(new T.Matrix4().makeRotationZ(i * Math.PI / 2)).multiply(M4(0, 1.6, -5))])]), a, 26, .2));
KIND.wrecker = [paint2(merge([[new T.IcosahedronGeometry(1.6, 2), (x, y, z) => Math.abs(y) < .42 ? '#ffc21f' : '#a9b4d8', null, 'smooth'], [new T.CylinderGeometry(.4, .5, .4, 8), '#6b7291', M4(0, 1.7, 0)], ...Array.from({ length: 15 }, (_, i) => [new T.TorusGeometry(.2, .07, 5, 8), '#6b7291', M4(0, 2.1 + i * .62, 0, 1, 1.35, 1, 0, i % 2 ? Math.PI / 2 : 0)]), [new T.SphereGeometry(1.6, 14, 10), '#ff5d5d', M4(-1, 13, 0, 1, 1.12, 1), 'smooth'], [new T.SphereGeometry(1.6, 14, 10), '#3568f0', M4(1.4, 13.5, 0, 1, 1.12, 1), 'smooth']]), '#ffc21f', 12, .3)];
KIND.sat = [paint2(merge([[new T.CylinderGeometry(.8, .8, 1.7, 8), '#ffc94a'], [new T.CylinderGeometry(.86, .86, .3, 8), '#ffffff', M4(0, .3, 0)], [new T.ConeGeometry(.75, .5, 12, 1, true), '#fff', M4(0, 1.35, 0, 1, 1, 1, Math.PI)], [new T.IcosahedronGeometry(.13, 1), '#ff3d52', M4(0, 1.75, 0)], [box(11, .14, .14), '#d9def2'],
  ...[-1, 1].flatMap(s => [2.2, 3.6, 5].flatMap(x => [[box(1.24, .1, 2), '#ffffff', M4(x * s, 0, 0)], [box(1.06, .16, .84), '#3568f0', M4(x * s, 0, .47)], [box(1.06, .16, .84), '#3568f0', M4(x * s, 0, -.47)]]))]), '#3568f0', 16, .1)];
KIND.dragon = [paint2(merge([[new T.IcosahedronGeometry(.95, 2), '#ea3546', M4(0, 0, 0, 1, .9, 1.1), 'smooth'], [box(1, .5, .95), '#ff6a4a', M4(0, -.2, 1.15)], [box(.86, .16, .8), '#fff4d8', M4(0, -.52, 1.15)], [new T.IcosahedronGeometry(.15, 1), '#7a1f35', M4(-.26, .08, 1.62)], [new T.IcosahedronGeometry(.15, 1), '#7a1f35', M4(.26, .08, 1.62)],
  ...[-1, 1].flatMap(s => [[new T.IcosahedronGeometry(.3, 1), '#fff', M4(.45 * s, .52, .66)], [new T.IcosahedronGeometry(.15, 1), '#2b2745', M4(.48 * s, .55, .9)], [new T.ConeGeometry(.16, .9, 6), '#ffd23f', M4(.45 * s, 1.1, -.2, 1, 1, 1, -.5, 0, -.3 * s)], [new T.ConeGeometry(.3, .9, 4), '#13b5a3', M4(.95 * s, .1, -.5, 1, 1, .4, -1.1, 0, -.9 * s)]])]), '#ea3546', 6, .1)];
KIND.dragonb = ['#ea3546', '#ffb21f'].map(a => paint2(merge([[new T.IcosahedronGeometry(.78, 2), a, M4(0, 0, 0, 1, .95, 1.15), 'smooth'], [new T.ConeGeometry(.3, .75, 4), '#13b5a3', M4(0, .85, -.1, .5, 1, 1, -.3)], [new T.IcosahedronGeometry(.55, 1), '#fff4d8', M4(0, -.32, 0, 1, .9, 1.2)]]), a, 4, .1));
const discM = flat({ color: '#fff', transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide }), discG = new T.CircleGeometry(1, 24);
function plane(k) {
  const v = pick(KIND[k]), g = new T.Group(), b = new T.Mesh(v.body, mPaint); g.add(b); g.v = v; if (v.base) g.add(new T.Mesh(v.base, mPaint));
  if (v.rotor) { const r = new T.Mesh(v.rotor, mPaint); r.position.set(...v.piv); g.add(r); g.rotor = r; const d = new T.Mesh(discG, discM); d.position.set(...v.piv); if (SPEC[k].ax === 'y') { d.rotation.x = -Math.PI / 2; d.scale.setScalar(3.3) } else d.scale.setScalar(k === 'sea' ? 1.25 : .8); g.add(d) }
  if (k === 'goose') g.wing = [1, -1].map(s => { const w = new T.Mesh(gooseW, mPaint); w.scale.x = s; w.position.set(.2 * s, .1, .05); g.add(w); return w });
  if (k === 'bomb') { g.halo = new T.Mesh(haloG, haloM); g.sign = new T.Mesh(signG, signM); g.sign.position.y = 2.7; g.core = b; g.add(g.halo, g.sign) }
  return g;
}

/* ───────── the pig ───────── */
const pig = new T.Group(), body = new T.Group(); pig.add(body); scene.add(pig);
const pigM = lit({ vertexColors: true, side: T.DoubleSide }, .5), legs = [], pigParts = [];
MD.pig.forEach(p => { const g = part(p); if (p.name.startsWith('leg')) { g.translate(-p.piv[0], -p.piv[1], -p.piv[2]); const m = new T.Mesh(g, pigM); m.position.set(...p.piv); body.add(m); legs.push(m); pigParts.push({ m, p, leg: 1 }) } else { const m = new T.Mesh(g, pigM); body.add(m); pigParts.push({ m, p }) } });
let tail;
{ // curly tail
  const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push(V(Math.sin(t * TAU * 1.6) * .13 * (1 - t * .3), Math.cos(t * TAU * 1.6) * .13 * (1 - t * .3) - .05, .76 + t * .42)) }
  body.add(tail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .05, 7), lit({ color: '#f38fb9' }, .5)));
}
function wingGeo([A, B, C] = [['#ffffff', '#eef0ff'], ['#ffeccb', '#fff6e3'], ['#ffd9e6']]) { // three layered rows of rounded feathers
  const L = [], f = (len, w, x, y, z, a, c) => { const s = new T.Shape(); s.moveTo(0, -w); s.lineTo(len - w, -w); s.absarc(len - w, 0, w, -Math.PI / 2, Math.PI / 2); s.lineTo(0, w); const g = new T.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 6 }); L.push([g, c, new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationX(Math.PI / 2)).multiply(new T.Matrix4().makeRotationZ(a))]) };
  for (let i = 0; i < 5; i++) f(1.45 - i * .17, .16, .12 + i * .02, 0, i * .19 - .1, .08 + i * .2, A[i % 2]);
  for (let i = 0; i < 4; i++) f(.9 - i * .11, .15, .05, .09, i * .18 - .14, .06 + i * .2, B[i % 2]);
  for (let i = 0; i < 3; i++) f(.5, .15, 0, .17, i * .17 - .16, .1 + i * .15, C[0]);
  return merge(L);
}
const wg = wingGeo(), wings = [1, -1].map(s => { const h = new T.Group(), m = new T.Mesh(wg, mPaint); h.position.set(.6 * s, .22, .02); h.scale.x = s; h.add(m); body.add(h); return h });
// shocked face, worn when the house goes and when he crashes
const shockRims = [], shock = new T.Group(); body.add(shock); shock.visible = false;
for (const s of [-1, 1]) { const w = new T.Mesh(new T.CircleGeometry(.31, 24), flat({ color: '#fff', side: T.DoubleSide })), p = new T.Mesh(new T.CircleGeometry(.085, 16), flat({ color: '#2b2745', side: T.DoubleSide })), o = new T.Mesh(new T.CircleGeometry(.345, 24), flat({ color: '#d76f9c', side: T.DoubleSide })); o.position.set(.33 * s, .24, -.59); w.position.set(.33 * s, .24, -.605); p.position.set(.31 * s, .22, -.62); shock.add(o, w, p); shockRims.push(o) }
{ const m = new T.Mesh(new T.CircleGeometry(.13, 18), flat({ color: '#7a1f45', side: T.DoubleSide })); m.scale.y = 1.25; m.position.set(0, -.3, -.63); shock.add(m); shock.mouth = m }
// red scarf: collar plus a live ribbon
const collar = new T.Mesh(new T.BoxGeometry(1.42, .2, .22), lit({ color: '#e8324a' })).translateY(-.36).translateZ(-.42); body.add(collar);
class Ribbon {
  constructor(n, w, mat, vert) { this.n = n; this.w = w; this.vert = vert; this.p = Array.from({ length: n }, () => V()); const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from({ length: n * 6 }, (_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => i % 2 ? (i >> 2) / (n - 1) : (i >> 1) % 2), 2)); const I = []; for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I); this.m = new T.Mesh(g, mat); this.m.frustumCulled = false; scene.add(this.m) }
  write(f) { const a = this.g.attributes.position; for (let i = 0; i < this.n; i++) { const q = this.p[i], w = this.w * f(i / (this.n - 1)); a.setXYZ(i * 2, q.x - (this.vert ? 0 : w), q.y - (this.vert ? w : 0), q.z); a.setXYZ(i * 2 + 1, q.x + (this.vert ? 0 : w), q.y + (this.vert ? w : 0), q.z) } a.needsUpdate = true }
}
const scarfM = flat({ map: new T.CanvasTexture(document.createElement('canvas')), alphaTest: .5, side: T.DoubleSide }), scarves = [0, 1].map(() => new Ribbon(14, .17, scarfM)); // the second tail is for two-tailed styles
const trails = [1, -1].map(() => new Ribbon(26, .1, flat({ color: '#fff', transparent: true, opacity: .55, depthWrite: false, side: T.DoubleSide })));
// ham cannon form: he squeezes into a shell, ears and all
const shell = new T.Group(); pig.add(shell); shell.visible = false; shell.add(new T.Mesh(merge([[new T.CylinderGeometry(1, 1, 2.1, 20), '#13b5a3', M4(0, 0, .3, 1, 1, 1, Math.PI / 2)], [new T.SphereGeometry(1, 20, 14), '#ff8fb8', M4(0, 0, -.75, 1, 1, 1.5), 'smooth'], [new T.CylinderGeometry(1.09, 1.09, .34, 20), '#ffc21f', M4(0, 0, 1.2, 1, 1, 1, Math.PI / 2)], [new T.CylinderGeometry(1.05, 1.05, .16, 20), '#ffc21f', M4(0, 0, -.68, 1, 1, 1, Math.PI / 2)], [new T.CylinderGeometry(.72, .85, .5, 16), '#2a2d58', M4(0, 0, 1.55, 1, 1, 1, Math.PI / 2)],
  ...[-1, 1].flatMap(s => [[new T.ConeGeometry(.44, 1, 4), '#ff8fb8', M4(.68 * s, 1.3, -.2, 1, 1, .5, .2, Math.PI / 4, -.4 * s)], [box(1, .12, .8), '#ffffff', M4(1.3 * s, 0, .7, 1, 1, 1, 0, -.35 * s, 0)]]), [new T.TorusGeometry(.24, .09, 7, 16, 5), '#ff8fb8', M4(0, .1, 1.95)]]), pigM));
// boost aura: hot nose cone
const aura = new T.Mesh(new T.SphereGeometry(1.35, 24, 16, 0, TAU, 0, 1.9), new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { a: { value: 0 }, t: { value: 0 } },
  vertexShader: 'varying vec3 p;varying float f;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);f=1.-abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',
  fragmentShader: 'varying vec3 p;varying float f;uniform float a,t;void main(){float s=sin(atan(p.x,p.z)*9.+p.y*7.+t*30.)*.5+.5;float k=smoothstep(-.4,1.2,p.y);vec3 c=mix(vec3(1.,.45,.15),vec3(1.,.93,.6),k);gl_FragColor=vec4(c,(pow(f,1.6)*.8+s*.22)*k*a);}'
})); aura.rotation.x = -Math.PI / 2; aura.scale.set(1.05, 1.5, 1.05); aura.position.z = -.35; body.add(aura);
// cooldown gauge: an arc hugging the pig
const gauge = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), new T.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { f: { value: 1 }, a: { value: 0 }, g: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;uniform float f,a,g;void main(){float r=length(u),t=atan(u.x,-u.y)/1.15;float e=fwidth(r)*1.2;
  float w=.055+g*.03,R=.8+g*.1;float band=smoothstep(w+e,w,abs(r-R)),cap=smoothstep(1.02,1.,abs(t));float inn=smoothstep(w*.55+e,w*.55,abs(r-R))*smoothstep(1.,.985,abs(t)*1.02);
  float on=step(t*.5+.5,f);vec3 c=mix(vec3(.23,.11,.36),mix(vec3(1.),mix(vec3(1.,.55,.12),vec3(1.,.82,.25),f),on),inn*(on*.999+.001));
  c=mix(c,vec3(1.),g*inn);gl_FragColor=vec4(c,band*cap*a*mix(.62,1.,on*inn));}`
})); gauge.renderOrder = 20; scene.add(gauge);

/* ───────── the wolf ───────── */
const wolf = new T.Group(), wb = new T.Group(); wolf.add(wb); scene.add(wolf);
const grey = c => { const k = new T.Color(c), h = {}; k.getHSL(h); if (h.s < .25) return h.l > .55 ? '#ffe14d' : '#2b2745'; return new T.Color('#6670a0').lerp(new T.Color('#aab4dc'), clamp((h.l - .45) * 4, 0, 1)) };
const wlegs = [];
MD.wolf.forEach(p => { const g = part(p, grey), m = new T.Mesh(g, pigM); if (p.name.startsWith('leg')) { g.translate(-p.piv[0], -p.piv[1], -p.piv[2]); m.position.set(...p.piv); wlegs.push(m) } wb.add(m) });
wb.add(new T.Mesh(merge([
  ...[1, -1].flatMap(s => [[new T.ConeGeometry(.27, .62, 4), '#5d6690', M4(.4 * s, .92, -.22, 1, 1, .7, 0, Math.PI / 4, -.12 * s)], [new T.ConeGeometry(.16, .4, 4), '#f0a6b8', M4(.4 * s, .88, -.33, 1, 1, .5, 0, Math.PI / 4, -.12 * s)],
  ...(MOODS ? [] : [[box(.46, .13, .12), '#2b2745', M4(.3 * s, .37, -.6, 1, 1, 1, 0, 0, .42 * s)]]), [new T.ConeGeometry(.055, .17, 4), '#fff', M4(.15 * s, -.3, -1.06, 1, 1, 1, Math.PI)]]),
  [new T.CylinderGeometry(.2, .33, .62, 8), '#8f99c4', M4(0, -.1, -.82, 1.05, 1, .8, -Math.PI / 2)], ...(MOODS ? [] : [[box(.34, .11, .5), '#e9ecff', M4(0, -.27, -.76)]]), [new T.IcosahedronGeometry(.12, 1), '#2b2745', M4(0, .03, -1.13, 1.2, .9, .9)],
  [box(1.0, .5, .06), '#c3cbec', M4(0, -.42, -.53)],
]), pigM));
const mouth = new T.Mesh(new T.SphereGeometry(.15, 12, 10), new T.MeshBasicMaterial({ color: '#4a1030' })); mouth.position.set(0, -.13, -1.12); mouth.scale.setScalar(.001); wb.add(mouth);
const wtail = new T.Group(); wtail.position.set(0, .05, .75); wtail.add(new T.Mesh(merge([[new T.IcosahedronGeometry(.3, 1), '#5d6690', M4(0, .12, .35, .8, .8, 1.5)], [new T.IcosahedronGeometry(.2, 1), '#e9ecff', M4(0, .2, .8, .8, .8, 1.3)]]), pigM)); wb.add(wtail);
const beanie = new T.Group(); beanie.position.set(0, .68, .1); { // propeller beanie, because how else would a wolf fly
  const dome = new T.SphereGeometry(.5, 12, 6, 0, TAU, 0, Math.PI / 2), C = ['#ea3546', '#ffc21f', '#3568f0', '#13b5a3'];
  beanie.add(new T.Mesh(merge([[dome, (x, y, z) => C[Math.floor((Math.atan2(z, x) / TAU + 1) * 8 + .001) % 4], M4(0, 0, 0, 1, .75, 1)], [new T.CylinderGeometry(.04, .04, .3, 6), '#363b5c', M4(0, .5, 0)]]), pigM));
}
const bprop = new T.Mesh(merge([[box(1.7, .05, .22), '#ffc21f'], [box(.22, .05, .5), '#ea3546']]), pigM); bprop.position.y = .66; beanie.add(bprop); wb.add(beanie); beanie.scale.setScalar(.001);
wolf.visible = false;

/* ───────── opening set: floating islet and straw house ───────── */
const set = new T.Group(); scene.add(set); const SZ = -2.5; // the house sits around the pig
{
  const L = [[new T.CylinderGeometry(10, 9.3, 1, 14), '#8bd86d', M4(0, -.5, 0)], [new T.CylinderGeometry(9.4, 7.4, 2.4, 12), '#c98d5e', M4(0, -2.1, 0)], [new T.CylinderGeometry(7.3, 2.6, 5, 9), '#a86f56', M4(.4, -5.8, 0)], [new T.ConeGeometry(2.6, 4, 7), '#8d5a52', M4(.4, -10.2, 0, 1, 1, 1, Math.PI)]];
  for (const [x, z, s] of [[7, 3.6, 1.25], [-6.4, 5.4, 1.1], [5.5, 6.6, .9]]) L.push([new T.CylinderGeometry(.22, .3, 1.6, 6), '#8b5a3c', M4(x, .7 * s, z, s)], [new T.IcosahedronGeometry(1.3, 1), '#4fb868', M4(x, 2.3 * s, z, s)], [new T.IcosahedronGeometry(.9, 1), '#6fce70', M4(x + .5, 3.2 * s, z - .1, s)]);
  for (let i = 0; i < 40; i++) { const a = rnd(TAU), d = rnd(3.4, 9), x = Math.cos(a) * d, z = Math.sin(a) * d; if (i < 22) L.push([new T.ConeGeometry(.07, .34, 3), '#5fbb5e', M4(x, .14, z)]); else L.push([new T.IcosahedronGeometry(.11, 0), pick(['#fff', '#ffd23f', '#ff9ec4']), M4(x, .2, z)]) }
  for (let i = 0; i < 9; i++) L.push([box(.16, .75, .1), '#fff6e6', M4(-9 + i * .55 + (i > 4 ? 11 : 0), .4, 1.6 + Math.abs(i - 4) * .15)]);
  set.add(new T.Mesh(merge(L), mPaint));
}
const strawG = merge([[new T.CylinderGeometry(.19, .23, 1, 7), '#fff'], [new T.CylinderGeometry(.215, .215, .07, 7), '#d98a5a', M4(0, .2, 0)], [new T.CylinderGeometry(.235, .235, .07, 7), '#d98a5a', M4(0, -.25, 0)]]);
const strawDef = []; {
  const S = (x, y, z, h, rx = 0, rz = 0) => strawDef.push({ x, y, z, h, rx, rz, c: pick(['#ffd766', '#f7c548', '#ffe08a', '#eeb63c']) }), hw = 2.1, z0 = .75, z1 = 4.6;
  for (let x = -hw; x <= hw + .01; x += .35) { const h = 2.1 + (hw - Math.abs(x)) * .75; if (Math.abs(x) > .95) S(x, h / 2, z0, h); else S(x, (2.3 + h) / 2, z0, h - 2.3); S(x, h / 2, z1, h) }
  for (let z = z0 + .35; z < z1; z += .35) for (const s of [-1, 1]) S(s * hw, 1.05, z, 2.1);
  for (let z = z0 - .45; z < z1 + .5; z += .37) for (const s of [-1, 1]) { S(s * 1.95, 2.42, z, 1.9, 0, s * .93); S(s * .75, 3.32, z, 1.9, 0, s * .93) }
}
const straw = new T.InstancedMesh(strawG, lit({ vertexColors: true, color: '#fff' }), strawDef.length); straw.frustumCulled = false; set.add(straw);
strawDef.forEach((s, i) => straw.setColorAt(i, new T.Color(s.c)));
const frame = new T.Group(); frame.add(new T.Mesh(merge([[box(.24, 2.3, .4), '#a5633f', M4(-1, 1.15, 0)], [box(.24, 2.3, .4), '#a5633f', M4(1, 1.15, 0)], [box(2.45, .26, .45), '#b9744a', M4(0, 2.42, 0)],
  ...[-.7, -.35, 0, .35, .7].map((x, i) => [box(.34, 2.24, .2), i % 2 ? '#d98f5c' : '#cf8250', M4(x, 1.12, 0)]), [box(1.75, .2, .28), '#a5633f', M4(0, .45, 0)], [box(1.75, .2, .28), '#a5633f', M4(0, 1.95, 0)], [new T.CylinderGeometry(.34, .34, .3, 18), '#a5633f', M4(0, 1.42, 0, 1, 1, 1, Math.PI / 2)], [new T.CylinderGeometry(.25, .25, .34, 18), '#5a3550', M4(0, 1.42, 0, 1, 1, 1, Math.PI / 2)], [new T.IcosahedronGeometry(.1, 1), '#ffd23f', M4(-.62, 1.05, -.2)]]), mPaint)); set.add(frame);

/* ───────── particles ───────── */
class Bits {
  constructor(geo, mat, n, col = true) { this.m = new T.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.n = n; this.i = 0; this.o = Array.from({ length: n }, () => ({ l: 0 })); if (col) for (let i = 0; i < n; i++) this.m.setColorAt(i, new T.Color('#fff')); scene.add(this.m); D.scale.setScalar(0); D.updateMatrix(); for (let i = 0; i < n; i++) this.m.setMatrixAt(i, D.matrix) }
  add(p) { const i = this.i = (this.i + 1) % this.n, o = this.o[i]; Object.assign(o, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 1, l: 1, s: 1, s1: 0, sx: 1, sy: 1, sz: 1, rx: rnd(TAU), ry: rnd(TAU), w: 0, aim: 0, own: 0 }, p); o.L = o.l; if (p.c && this.m.instanceColor) { this.m.setColorAt(i, tc.set(p.c)); this.m.instanceColor.needsUpdate = true } }
  update(dt, wz) { for (let i = 0; i < this.n; i++) { const o = this.o[i]; if (o.l <= 0) { if (o.z !== 1e4) { o.z = 1e4; D.position.set(0, 0, 1e4); D.scale.setScalar(0); D.updateMatrix(); this.m.setMatrixAt(i, D.matrix) } continue }
      o.l -= dt; const k = Math.exp(-o.drag * dt); o.vx *= k; o.vy = o.vy * k - o.g * dt; o.vz = o.own ? o.vz * k : lerp(wz, o.vz, k); o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rx += o.w * dt; o.ry += o.w * .7 * dt;
      const t = 1 - o.l / o.L, s = Math.max(0, o.grow ? o.s * (1 - (1 - Math.min(1, t * 5)) ** 2) * (1 - t * t) : lerp(o.s, o.s1, t * t)); D.position.set(o.x, o.y, o.z); if (o.aim) D.lookAt(o.x + o.vx, o.y + o.vy, o.z + o.vz * 1.0001 + .001); else D.rotation.set(o.rx, o.ry, 0); D.scale.set(s * o.sx, s * o.sy, s * o.sz); D.updateMatrix(); this.m.setMatrixAt(i, D.matrix) } this.m.instanceMatrix.needsUpdate = true }
}
const tc = new T.Color();
const puffs = new Bits(new T.IcosahedronGeometry(1, 2), lit({}, .3), 240), bits = new Bits(box(1, 1, 1), lit({}), 320), sparks = new Bits(box(.09, .09, 1), flat({ blending: T.AdditiveBlending, transparent: true, depthWrite: false }), 120);
const rings = Array.from({ length: 5 }, () => { const m = new T.Mesh(new T.RingGeometry(.925, 1, 56), flat({ transparent: true, depthWrite: false, side: T.DoubleSide, color: '#fff' })); m.visible = false; scene.add(m); return m });
const burstG = (() => { const s = new T.Shape(); for (let i = 0; i < 22; i++) { const r = i % 2 ? .52 : rnd(.85, 1.15), a = i / 22 * TAU; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } return new T.ShapeGeometry(s) })();
const bursts = Array.from({ length: 4 }, () => { const g = new T.Group();[['#ff7a2f', 1, 0], ['#ffd23f', .76, .02], ['#fffbe8', .5, .04]].forEach(([c, s, z], i) => { const m = new T.Mesh(burstG, new T.MeshBasicMaterial({ color: c, fog: false, depthWrite: false, transparent: true })); m.scale.setScalar(s); m.position.z = z; m.rotation.z = i * .4; m.renderOrder = 5 + i; g.add(m) }); g.visible = false; scene.add(g); return g });
let ri = 0, bi = 0;
function ring(x, y, z, r, c = '#fff', d = .45) { const m = rings[ri = (ri + 1) % rings.length]; m.position.set(x, y, z); m.t = 0; m.d = d; m.r = r; m.material.color.set(c); m.visible = true }
function burst(x, y, z, r) { const g = bursts[bi = (bi + 1) % bursts.length]; g.position.set(x, y, z); g.t = 0; g.r = r; g.rot = rnd(TAU); g.visible = true }
function puff(x, y, z, n, s, v, c = '#fff', o = {}) { for (let i = 0; i < n; i++) { const a = rnd(TAU), e = rnd(-1, 1), q = rnd(.4, 1) * v; puffs.add({ x: x + rnd(-.4, .4), y: y + rnd(-.4, .4), z: z + rnd(-.4, .4), vx: Math.cos(a) * q, vy: e * q * .7, vz: Math.sin(a) * q, drag: 3, l: rnd(.5, 1), s: s * rnd(.6, 1.2), grow: 1, c, w: 1, ...o }) } }

/* flying hull pieces */
const chunks = []; const CH = V();
function shatter(ob, dir = 1) {
  const g = ob.g, big = ob.k === 'liner'; g.updateMatrixWorld();
  for (const b of g.v.bits) {
    const m = new T.Mesh(b.g, mPaint); m.position.copy(b.c).applyMatrix4(g.matrixWorld); m.quaternion.copy(g.quaternion); CH.copy(m.position).sub(pig.position); const d = Math.max(1, CH.length()); CH.divideScalar(d);
    const f = (big ? 22 : 17) / Math.sqrt(d) * rnd(.7, 1.3); m.v = V(CH.x * f + rnd(-4, 4), CH.y * f * .7 + rnd(3, 11), CH.z * f * .4 - rnd(14, 46) * dir); m.w = V(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); m.l = m.L = rnd(1.1, 1.9); scene.add(m); chunks.push(m)
  }
  if (g.rotor) { const m = new T.Mesh(g.v.rotor, mPaint); m.position.copy(g.position); m.v = V(rnd(-8, 8), 15, -30 * dir); m.w = V(3, 24, 3); m.l = m.L = 1.8; scene.add(m); chunks.push(m) }
}

/* ───────── coins ───────── */
const coinG = merge([[new T.CylinderGeometry(.5, .5, .13, 20), '#ffb21a', M4(0, 0, 0, 1, 1, 1, Math.PI / 2)], [new T.CylinderGeometry(.38, .38, .17, 20), '#ffdd5e', M4(0, 0, 0, 1, 1, 1, Math.PI / 2)], [new T.CylinderGeometry(.07, .07, .2, 8), '#d98a12', M4(.12, 0, 0, 1, 1.4, 1, Math.PI / 2)], [new T.CylinderGeometry(.07, .07, .2, 8), '#d98a12', M4(-.12, 0, 0, 1, 1.4, 1, Math.PI / 2)]]);
const coinI = new T.InstancedMesh(coinG, lit({ vertexColors: true }, .7), 90); coinI.frustumCulled = false; scene.add(coinI); const coins = [];
/* brick walls on balloons */
const brickG = box(1, 1, 1), mBrick = lit({}), wallCols = ['#ff8a5c', '#f2704a', '#ffa273', '#e85f45'];
function wallMesh(w) { const h = 3.4, bw = 1.15, bh = .56, L = []; for (let r = 0; r * bh < h; r++) for (let x = -w / 2 + (r % 2 ? bw / 2 : 0); x < w / 2 - .1; x += bw) L.push([x + bw / 2, r * bh - 1.5]); const m = new T.InstancedMesh(brickG, mBrick, L.length); L.forEach(([x, y], i) => { m.setMatrixAt(i, M4(x, y, 0, bw - .07, bh - .06, .8)); m.setColorAt(i, new T.Color(pick(wallCols))) }); const g = new T.Group(); g.add(m); g.bricks = L; m.frustumCulled = false;
  const mortar = new T.Mesh(box(w - .1, h - .15, .62), lit({ color: '#ffe2c4' })); mortar.position.set(bw / 4 * 0, .05, 0); g.add(mortar);
  for (let x = -w / 2 + .8; x <= w / 2 - .7; x += Math.max(1.6, (w - 1.6) / 4)) { const c = pick(PAINT), b = new T.Mesh(merge([[new T.IcosahedronGeometry(.8, 2), c, M4(0, 1.9 + rnd(.6), 0, 1, 1.15, 1), 'smooth'], [new T.CylinderGeometry(.025, .025, 1.6, 4), '#fff', M4(0, .5, 0)]]), mPaint); b.position.set(x, 1.95, 0); g.add(b) } return g }

/* ───────── game state ───────── */
let best = 0; try { best = +localStorage.getItem('fp-best') || 0 } catch { }
const G = { fx: {}, overs: 0, mode: 'menu', t: 0, dist: 0, score: 0, shown: 0, coins: 0, smashed: 0, combo: 0, comboT: 0, energy: 1, boost: 0, grace: 0, spd: 0, px: 0, vx: 0, slow: 1, stop: 0, trauma: 0, next: 0, spin: 0, spinT: 0, spinA: 'z', sq: 0, sqv: 0, fov: 60, flapT: 0, want: 0, coinRun: 0, coinT: 0, paused: false, wolfZ: 14, view: 0, py: 0 };
const obs = [], keys = {}; let ringPop = 0;

/* ───────── spawning ───────── */
function add(k, o) { const g = k === 'wall' ? wallMesh(o.w) : plane(k); const b = Object.assign({ k, g, x: 0, y: 0, z: -FAR, vz: 0, yaw: 0, t: rnd(TAU), roll: 0, pitch: 0, st: 1, smoke: 0, born: 0 }, o); g.rotation.order = 'YXZ'; scene.add(g); obs.push(b); return b }
const AI = {
  weave(o, dt) { o.x = o.cx + Math.sin(o.t * o.w) * o.a; o.roll = -Math.cos(o.t * o.w) * .55; o.yaw = o.back + Math.cos(o.t * o.w) * .3 * (o.back ? -1 : 1) },
  drunk(o, dt) { if ((o.n -= dt) < 0) { o.n = rnd(.5, 1.15); o.tx = clamp(o.x + rnd(-8, 8), -8.4, 8.4) } o.vx = damp(o.vx || 0, clamp((o.tx - o.x) * 2.4, -11, 11), 5, dt); o.x += o.vx * dt; o.roll = -o.vx * .085; o.yaw = o.back + o.vx * .045 * (o.back ? -1 : 1); o.y = Math.sin(o.t * 5) * .25 },
  orbit(o) { const a = o.t * o.w; o.x = o.cx + Math.cos(a) * o.a; o.oz = Math.sin(a) * o.a; o.yaw = o.w > 0 ? -a : -a + Math.PI; o.roll = o.w > 0 ? -.6 : .6 },
  cross(o, dt) { o.x += o.sx * dt; if (o.x > 27) o.x -= 54; if (o.x < -27) o.x += 54; o.yaw = o.sx > 0 ? Math.PI / 2 : -Math.PI / 2; o.roll = Math.sin(o.t * 3) * .2; o.y = Math.sin(o.t * 2.3) * .3 },
  heli(o, dt) { if ((o.n -= dt) < 0) { o.n = rnd(.7, 1.4); o.tx = clamp(o.x + pick([-1, 1]) * rnd(4, 8), -7.5, 7.5) } o.vx = damp(o.vx || 0, clamp((o.tx - o.x) * 3, -9, 9), 4, dt); o.x += o.vx * dt; o.roll = -o.vx * .05; o.yaw = o.vx * .08; o.pitch = .12; o.y = Math.sin(o.t * 2) * .35 },
  jet(o) { o.roll = o.t * 5 * o.w; if (!o.snd && o.z > -34) { o.snd = 1; Snd.near() } },
  liner(o) { o.roll = Math.sin(o.t * .9) * .09; o.x = o.cx + Math.sin(o.t * .6) * 1.2 },
  wrecker(o) { const th = Math.sin(o.t * 1.75) * .72; o.x = o.cx + Math.sin(th) * 11; o.y = (1 - Math.cos(th)) * 11; o.roll = th; if (!o.snd && o.z > -45) { o.snd = 1; Snd.creak() } },
  dragon(o) { const u = o.t - o.i * .13; o.x = o.cx + Math.sin(u * 1.9) * 6.2; o.y = Math.sin(u * 3.4) * .5; o.yaw = Math.cos(u * 1.9) * .75; o.roll = -Math.cos(u * 1.9) * .25; if (!o.i && !o.snd && o.z > -60) { o.snd = 1; Snd.roar() } },
  sat(o) { o.yaw = o.t * o.w; o.roll = Math.sin(o.t) * .06; o.x = o.cx },
  bomb(o) { o.x = o.cx + Math.sin(o.t * (o.w || 1)) * (o.a || 0); o.y = Math.sin(o.t * 2) * .18; const g = o.g, p = Math.sin(o.t * 9) * .5 + .5; g.core.rotation.set(o.t * .7, o.t, 0); g.halo.scale.setScalar(.85 + p * .3); g.sign.scale.setScalar(.95 + p * .2); if (!o.snd && o.z > -75) { o.snd = 1; Snd.beep() } },
  bomber(o, dt) { o.x = o.cx + Math.sin(o.t * 1.1) * 6; o.yaw = Math.PI - Math.cos(o.t * 1.1) * .35; o.roll = Math.cos(o.t * 1.1) * .4; if (o.z > -75 && !o.gone) o.vz = -(G.spd - 2); if (o.z > -80) { if ((o.n -= dt) < 0 && o.left > 0) { o.n = .8; o.left--; add('bomb', { ai: 'bomb', cx: o.x, x: o.x, z: o.z + 3 }) } if (o.left <= 0) { o.gone = 1; o.vz = damp(o.vz, -8, 2, dt) } } },
  balloon(o) { o.x = o.cx + Math.sin(o.t * .8) * 1.6; o.y = Math.sin(o.t * 1.3) * .4; o.roll = Math.sin(o.t * .8 + 1) * .07 },
  goose(o) { o.x = o.cx + o.dx + Math.sin(o.t * 1.1) * o.a; o.y = Math.sin(o.t * 4 + o.dx) * .15; o.yaw = Math.cos(o.t * 1.1) * .4; o.roll = -Math.cos(o.t * 1.1) * .3; o.g.wing.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(o.t * 11 + o.dz) * .65); if (!o.snd && o.dz === 0 && o.z > -45) { o.snd = 1; Snd.honk() } },
  rocket(o, dt) { const v = o.z < -16 ? clamp((G.px - o.x) * 2, -5.5, 5.5) : 0; o.vx = damp(o.vx || 0, v, 5, dt); o.x += o.vx * dt; o.yaw = o.vx * .06; o.roll = o.t * 3; if (o.z > -130 && Math.random() < dt * 40) puffs.add({ x: o.x, y: 0, z: o.z - 2, vz: -10, drag: 2, l: .6, s: rnd(.35, .65), grow: 1, c: pick(['#ffb23e', '#ff7a2f', '#fff', '#fff']) }); if (!o.snd && o.z > -60) { o.snd = 1; Snd.near() } },
  ufo(o, dt) { if ((o.n -= dt) < 0) { o.n = rnd(.75, 1.1); o.tx = clamp(o.x + pick([-1, 1]) * rnd(5, 9), -7.5, 7.5); if (o.z > -80) Snd.warp() } o.vx = (o.tx - o.x) * 9; o.x += o.vx * dt; o.roll = -clamp(o.vx, -30, 30) * .016; o.y = Math.sin(o.t * 3) * .2 },
  meteor(o) { o.y = Math.max(0, (-o.z - 26) * .42); o.x = o.cx + o.y * o.dx; o.pitch = o.t * 3; o.roll = o.t * 2; if (o.z > -170 && Math.random() < .7) puffs.add({ x: o.x + o.dx, y: o.y + .8, z: o.z - 1.4, vx: o.dx * 6, vy: 5, drag: 1, l: .55, s: rnd(.5, 1), grow: 1, c: pick(['#ffd23f', '#ff8a2f', '#ff5d3a', '#7a5a78']) }) },
  wall(o) { o.y = Math.sin(o.t * 1.6) * .3; o.roll = Math.sin(o.t) * .02 },
};
const lane = () => rnd(-7.5, 7.5);
const SP = {
  weave(d) { const back = Math.random() < .4 ? Math.PI : 0; add(pick(['prop', 'sea', 'prop']), { ai: 'weave', cx: rnd(-5, 5), a: rnd(1.5, 2.6 + d * 2), w: rnd(1.1, 1.7 + d * .8), back, vz: back ? -8 : 9 + d * 8, smoke: Math.random() < .5 }) },
  drunk(d) { add(pick(['prop', 'sea']), { ai: 'drunk', x: lane(), tx: 0, n: 0, back: 0, vz: 6 + d * 8, smoke: 1 }) },
  orbit(d) { add(pick(['prop', 'sea']), { ai: 'orbit', cx: rnd(-4, 4), a: rnd(3, 4.2), w: pick([-1, 1]) * rnd(1.5, 2.2), oz: 0, smoke: 1 }) },
  cross(d) { const s = pick([-1, 1]) * rnd(6.5, 9 + d * 5), k = pick(['prop', 'sea', 'jet', 'heli']), n = d > .7 ? 3 : 2, z = -FAR; for (let i = 0; i < n; i++) add(k, { ai: 'cross', x: -27 + 54 / n * i + rnd(4), sx: s, z }) },
  twoLanes(d) { SP.cross(d); const z = obs.at(-1).z, k = pick(['prop', 'sea', 'jet']), s = -Math.sign(obs.at(-1).sx) * rnd(6, 10); for (let i = 0; i < 2; i++) add(k, { ai: 'cross', x: -20 + 27 * i, sx: s, z: z - 13 }) },
  heli() { add('heli', { ai: 'heli', x: lane(), tx: 0, n: 0, vz: 2 }) },
  jet(d) { const x = Math.random() < .6 ? clamp(G.px, -8, 8) : lane(), o = add('jet', { ai: 'jet', x, z: -FAR - 60, vz: 34 + d * 18, w: pick([-1, 1]) }); const l = o.line = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 24), flat({ color: '#ff4d5e', transparent: true, opacity: .4, depthWrite: false })); l.rotation.x = -Math.PI / 2; scene.add(l) },
  liner() { add('liner', { ai: 'liner', cx: pick([-1, 1]) * rnd(3.5, 5), back: 0, vz: 5 }) },
  wide(d) { const s = pick([-1, 1]); add('liner', { ai: 'cross', x: -s * rnd(8, 24), sx: s * 5 }) },
  wrecker() { add('wrecker', { ai: 'wrecker', cx: rnd(-2.5, 2.5) }) },
  dragon() { const cx = rnd(-2, 2), t = rnd(TAU); for (let i = 0; i < 9; i++) add(i ? 'dragonb' : 'dragon', { ai: 'dragon', cx, t, i, z: -FAR - i * 1.55, vz: 6 }) },
  sat() { add('sat', { ai: 'sat', cx: rnd(-3.4, 3.4), w: pick([-1, 1]) * 1.5 }) },
  blimp() { const s = pick([-1, 1]); add('blimp', { ai: 'cross', x: -s * rnd(5, 18), sx: s * 4 }) },
  bomb(d) { add('bomb', { ai: 'bomb', cx: Math.random() < .6 ? clamp(G.px + rnd(-2, 2), -7, 7) : lane(), a: d * 3, w: 1.4 }) },
  mines(d) { const c = rnd(-1.5, 1.5), t = rnd(TAU); for (const i of [-1, 0, 1]) add('bomb', { ai: 'bomb', cx: c + i * 6.2, a: 1.2 + d, w: 1.3, t }) },
  trap() { const w = 11.5, s = pick([-1, 1]); add('wall', { ai: 'wall', w, x: s * (10.5 - w / 2) }); add('bomb', { ai: 'bomb', cx: -s * 5.4, a: 1.7, w: 2.2 }) },
  bomber() { add('prop', { ai: 'bomber', cx: 0, n: .3, left: 4, vz: -6 }) },
  squad(d) { const c = rnd(-2, 2); for (const i of [-1, 0, 1]) { SP.jet(d); const o = obs.at(-1); o.x = clamp(c + i * 6, -8.4, 8.4); o.z -= Math.abs(i) * 18 } },
  balloon(d) { const n = d > .5 ? 2 : 1, x = lane() * .8; for (let i = 0; i < n; i++) add('balloon', { ai: 'balloon', cx: i ? clamp(x + (x > 0 ? -8 : 8), -8, 8) : x, z: -FAR - i * 9 }) },
  geese() { const cx = rnd(-4, 4), a = rnd(1.5, 3), t = rnd(TAU); for (const [dx, dz] of [[0, 0], [-1.7, -1.8], [1.7, -1.8], [-3.4, -3.6], [3.4, -3.6]]) add('goose', { ai: 'goose', cx, a, t, dx, dz, z: -FAR + dz, vz: 7 }) },
  rocket() { add('rocket', { ai: 'rocket', x: lane(), vz: 15 }) },
  ufo() { add('ufo', { ai: 'ufo', x: lane(), tx: 0, n: 0, vz: -2 }) },
  meteor() { const x = lane() * .5; for (let i = 0; i < 3; i++) add('meteor', { ai: 'meteor', cx: clamp(x + (i - 1) * 5.6 + rnd(-1, 1), -8.6, 8.6), dx: rnd(-.5, .5), z: -FAR - i * 15, vz: 8 }) },
  wall() { const w = rnd(8, 12), s = pick([-1, 1]); add('wall', { ai: 'wall', w, x: s * (10.5 - w / 2) }) },
};
const baseSpeed = () => 30 + 34 * (1 - Math.exp(-G.dist / 2600)) + Math.min(18, Math.max(0, G.dist - 3500) / 260);
/* new things join the sky one at a time: [distance, type, how common, how common once the hard stuff is out] */
const UNLOCK = [[0, 'weave', 4, 1.2], [150, 'balloon', 3, .8], [330, 'cross', 4, 2.5], [540, 'geese', 3, 1], [760, 'bomb', 3, 3], [1000, 'wall', 2.4, 1.2], [1250, 'heli', 2.6, 1.5], [1500, 'jet', 3, 2.5], [1750, 'wrecker', 3, 3], [2000, 'drunk', 3.5, 2.5], [2250, 'mines', 3, 3.5], [2500, 'dragon', 3, 3], [2750, 'liner', 2, 1.5], [3000, 'orbit', 3, 2.5], [3300, 'trap', 3, 3.5], [3600, 'blimp', 2.5, 2.5], [3900, 'rocket', 3, 3.5], [4200, 'ufo', 3, 3], [4500, 'sat', 3, 3], [4850, 'bomber', 3, 3], [5200, 'meteor', 3, 3], [5550, 'squad', 3, 3], [5900, 'wide', 2, 2], [6250, 'twoLanes', 3, 3]];
function row() {
  const d = clamp(G.dist / 6000, 0, 1), up = UNLOCK[G.seen]; let solo = 0, ev = 0;
  if (up && G.dist >= up[0]) { G.seen++; solo = G.seen > 1; SP[up[1]](d) }
  else if (ev = events.row(d)) { solo = ev.first }
  else { const w = UNLOCK.slice(0, G.seen).filter(u => u[1] !== G.lastK || G.seen < 3), wt = u => lerp(u[2], u[3], d) + (u === UNLOCK[G.seen - 1] ? 3 : 0); let r = rnd(w.reduce((a, u) => a + wt(u), 0)); for (const u of w) if ((r -= wt(u)) < 0) { G.lastK = u[1]; SP[u[1]](d); break } }
  /* spacing is measured in seconds, so going faster never packs things closer together */
  const gap = G.next = Math.max(42, baseSpeed() * lerp(1.3, .92, d) * rnd(.88, 1.18)) * (solo ? 1.35 : 1) + (ev?.room || 0);
  if (G.dist > G.nextItem) { G.nextItem = G.dist + baseSpeed() * rnd(12, 17); item(-FAR - gap * .5) }
  if (Math.random() < (G.over > 0 ? 1 : .55)) { const n = 7, a = lane() * .8, b = clamp(a + rnd(-5, 5), -8, 8); for (let i = 0; i < n; i++) if (coins.length < 90) coins.push({ x: lerp(a, b, ss(0, n - 1, i)), y: 0, z: -FAR - 14 - i * 2.4, t: i * .35 }) }
}
/* items: float by in a bubble, fly through to grab. seconds each one lasts (the shield waits for a hit) */
const ITEMS = { shield: 1e9, magnet: 9, chili: 9, x2: 10, slow: 6, blast: 0, cannon: 4.2 }, items = [];
const extr = (pts, c, d = .22) => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); return [new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }), c, M4(0, 0, -d / 2)] };
const star = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? .34 : .78; return [Math.cos(a) * q, Math.sin(a) * q] }), shp = k => [[-.6, .55], [0, .72], [.6, .55], [.56, -.1], [.32, -.52], [0, -.76], [-.32, -.52], [-.56, -.1]].map(([x, y]) => [x * k, y * k]);
const ITEMG = {
  shield: merge([extr(shp(1), '#ffffff', .18), extr(shp(.76), '#3f8cff', .32)]),
  magnet: merge([[new T.TorusGeometry(.42, .17, 8, 14, Math.PI), '#ff3d52', M4(0, .1, 0)], ...[-1, 1].flatMap(s => [[box(.33, .36, .33), '#ff3d52', M4(.42 * s, -.06, 0)], [box(.34, .26, .34), '#ffffff', M4(.42 * s, -.37, 0)]])]),
  chili: merge([[new T.ConeGeometry(.3, 1.15, 9), '#ff4a26', M4(0, -.15, 0, 1, 1, 1, Math.PI, 0, .35)], [new T.IcosahedronGeometry(.3, 1), '#ff4a26', M4(-.19, .38, 0)], [new T.CylinderGeometry(.05, .07, .36, 6), '#3fae5a', M4(-.28, .72, 0, 1, 1, 1, 0, 0, .3)], [new T.ConeGeometry(.27, .2, 7), '#3fae5a', M4(-.23, .6, 0, 1, 1, 1, 0, 0, .3)]]),
  x2: merge([extr(star, '#ffc21f', .26)]),
  slow: merge([[new T.CylinderGeometry(.68, .68, .26, 22), '#7a4ff0', M4(0, 0, 0, 1, 1, 1, Math.PI / 2)], [new T.CylinderGeometry(.54, .54, .3, 22), '#fff', M4(0, 0, 0, 1, 1, 1, Math.PI / 2)], [box(.09, .42, .36), '#3a1d5c', M4(0, .16, 0)], [box(.32, .09, .36), '#3a1d5c', M4(.13, 0, 0)], [new T.CylinderGeometry(.1, .1, .22, 8), '#7a4ff0', M4(0, .78, 0)]]),
  blast: merge([[new T.CylinderGeometry(.62, .16, .85, 14), '#13b5a3', M4(.1, 0, 0, 1, 1, 1, 0, 0, -1.2)], [new T.CylinderGeometry(.66, .6, .14, 14), '#fff', M4(.5, .15, 0, 1, 1, 1, 0, 0, -1.2)], [box(.4, .36, .36), '#ffc21f', M4(-.42, -.2, 0, 1, 1, 1, 0, 0, .37)], [box(.16, .5, .2), '#3a1d5c', M4(-.2, -.45, 0)]]),
  cannon: merge([[new T.CylinderGeometry(.42, .42, .8, 14), '#13b5a3', M4(-.2, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2)], [new T.SphereGeometry(.42, 14, 10), '#ff8fb8', M4(.2, 0, 0, 1.35, 1, 1), 'smooth'], [new T.CylinderGeometry(.46, .46, .16, 14), '#ffc21f', M4(-.6, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2)], [new T.ConeGeometry(.15, .35, 4), '#ff8fb8', M4(.15, .5, .2)], [new T.ConeGeometry(.15, .35, 4), '#ff8fb8', M4(.15, .5, -.2)]]),
};
const bubble = (r, c) => new T.Mesh(new T.SphereGeometry(r, 24, 16), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(c) }, a: { value: 1 }, uBend }, vertexShader: 'uniform vec2 uBend;varying float f;void main(){vec4 m=modelViewMatrix*vec4(position,1.);f=1.-abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz)));float b=max(0.,-m.z-14.);m.y-=uBend.y*b*b;m.x+=uBend.x*b*b;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float f;uniform vec3 c;uniform float a;void main(){gl_FragColor=vec4(mix(c,vec3(1.),pow(f,3.)),(.13+pow(f,2.)*.85)*a);\n#include <colorspace_fragment>\n}' }));
const shieldB = bubble(1.75, '#6fc4ff'); shieldB.visible = false; scene.add(shieldB);
const ICOL = { shield: '#5fb8ff', magnet: '#ff7d8c', chili: '#ff9b4a', x2: '#ffe05e', slow: '#b79bff', blast: '#6fe8d6', cannon: '#ff8fb8' };
function item(z, k) { const pool = Object.keys(ITEMS).filter(i => i !== G.lastItem && i !== 'cannon' && !(i === 'shield' && G.fx.shield)); k ??= Math.random() < .14 && G.dist > 700 && G.lastItem !== 'cannon' ? 'cannon' : pick(pool); G.lastItem = k; const g = new T.Group(), m = new T.Mesh(ITEMG[k], mPaint); m.scale.setScalar(1.15); g.add(m, bubble(1.35, ICOL[k])); g.position.set(rnd(-6, 6), 0, z); g.k = k; g.icon = m; g.t = 0; scene.add(g); items.push(g) }
function free(g) { scene.remove(g); g.children[1].geometry.dispose(); g.children[1].material.dispose() }
function grab(g) { extras.did('item'); const k = g.k, p = g.position; G.fx[k] = ITEMS[k]; if (k === 'chili') { G.energy = 1; $('kW').classList.add('ready') } if (k === 'blast') blast(); if (k === 'cannon') { G.boost = 0; G.chase = 0; G.inv = 0; G.trauma = .9; G.stop = .1; G.slow = .3; flash(.6); Snd.cannon(); puff(p.x, 0, 1, 18, 1, 12, '#fff', { own: 1 }); ring(p.x, .2, 0, 11, '#ff8fb8', .6) } G.sqv += 9; Snd.item(); ring(p.x, .2, 0, 5, ICOL[k]); pop({ shield: 'SHIELD', magnet: 'MAGNET', chili: 'TURBO', x2: 'DOUBLE', slow: 'SLOW-MO', blast: 'BLAST', cannon: 'HAM CANNON' }[k], G.px, 1.9, 0, 34, ICOL[k]); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; puffs.add({ x: p.x, y: .2, z: -.5, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, own: 1, drag: 4, l: .4, s: .16, c: ICOL[k] }) } }
function moveItems(dt, move, on) {
  for (let i = items.length; i--;) { const g = items[i]; g.t += dt; g.position.z += move; g.position.y = .1 + Math.sin(g.t * 2.6) * .2; g.icon.rotation.y = Math.sin(g.t * 2) * .7; if (on && Math.abs(g.position.x - G.px) < 2 && Math.abs(g.position.z) < 1.5 + move) { grab(g); free(g); items.splice(i, 1) } else if (g.position.z > 14) { free(g); items.splice(i, 1) } }
  const was = G.fx.cannon > 0; for (const k in ITEMS) if (k !== 'shield') G.fx[k] = Math.max(0, (G.fx[k] || 0) - (on ? dt / G.sm : 0));
  if (was && G.fx.cannon <= 0 && on) { // soft landing: clear the road ahead
    G.grace = 1.1; G.energy = 1; $('kW').classList.add('ready'); clearAhead(70); spin('y', .6); G.sqv += 12; Snd.pop(); Snd.ready(); puff(G.px, -.2, .3, 7, .4, 9, '#fff', { own: 1 }); ring(G.px, .2, 0, 8, '#fff') }
  shieldB.visible = on && G.fx.shield > 0; if (shieldB.visible) { shieldB.position.copy(pig.position); shieldB.position.y += .05; shieldB.scale.setScalar((1 + Math.sin(G.t * 5) * .03) * pig.scale.x) }
  if (on) for (const k in ITEMS) { const e = $('i-' + k), v = G.fx[k] || 0; if (!e) continue; e.hidden = v <= 0; if (v > 0) e.style.setProperty('--p', k === 'shield' ? 1 : (v / ITEMS[k]).toFixed(3)) }
}
function clearAhead(range, pts) { for (const q of obs) { const z = q.g.position.z; if (q.st !== 1 || z < -range || z > 4) continue; if (pts) { G.score += pts * (G.fx.x2 > 0 ? 2 : 1); pop('+' + pts, q.g.position.x, 1.5, z, 26, '#a8fff0') } if (q.k === 'bomb') { puff(q.g.position.x, 0, z, 8, 1, 9, pick(['#ff8a2f', '#ffd23f'])); drop(q) } else if (SOLID.includes(q.k)) { breakUp(q, q.g.position.x); drop(q) } else knock(q, G.px, 1) } }
function blast() { G.trauma = .9; G.stop = .07; G.slow = .35; flash(.45); Snd.blast(); for (const [r, c, d] of [[34, '#6fe8d6', .8], [22, '#fff', .65], [12, '#ffd23f', .5]]) ring(G.px, .2, -2, r, c, d); clearAhead(170, 50) }
function shieldPop() { G.fx.shield = 0; G.inv = 1.1; G.trauma = .6; G.stop = .05; G.sqv += 8; Snd.shield(); ring(G.px, .2, 0, 8, '#8fd4ff'); for (let i = 0; i < 22; i++) { const a = rnd(TAU), v = rnd(6, 14); bits.add({ x: G.px + Math.cos(a) * 1.5, y: .2 + Math.sin(a) * 1.5, z: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(-9, 5), own: 1, g: 9, drag: 1.5, l: rnd(.5, .9), s: rnd(.2, .5), sz: .1, w: 8, c: pick(['#8fd4ff', '#d8f1ff', '#5fb8ff']) }) } }
function explode(o) { const p = o.g.position; G.trauma = 1; G.stop = .09; G.slow = .3; flash(.6); Snd.boom(); burst(p.x, .3, p.z, 5.5); ring(p.x, .2, p.z, 13, '#ff5a2f', .5); ring(p.x, .2, p.z, 7, '#ffd23f', .35);
  for (let i = 0; i < 24; i++) { const a = rnd(TAU), v = rnd(5, 17); puffs.add({ x: p.x, y: .2, z: p.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(-16, 4), drag: 3, l: rnd(.45, 1), s: rnd(.5, 1.2), grow: 1, c: pick(['#ffd23f', '#ff8a2f', '#ff4a2f', '#4a4066', '#4a4066']) }) }
  for (let i = 0; i < 18; i++) { const a = rnd(TAU), v = rnd(12, 30); sparks.add({ x: p.x, y: .3, z: p.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: -rnd(0, 20), drag: 2.4, l: rnd(.3, .6), s: 1, sz: 2, sx: 1.4, aim: 1, c: '#ffb23e' }) } drop(o);
  for (const q of obs) if (q.st === 1 && ![...SOLID, 'bomb'].includes(q.k) && Math.hypot(q.g.position.x - p.x, q.g.position.z - p.z) < 10) knock(q, p.x, 1) }
function drop(o) { scene.remove(o.g); if (o.line) { scene.remove(o.line); o.line.geometry.dispose(); o.line.material.dispose() } if (o.k === 'wall') o.g.traverse(m => { if (m.isMesh && m.geometry !== brickG) m.geometry.dispose() }); o.st = 0 }

/* ───────── feedback ───────── */
const pv = V();
function pop(txt, x, y, z, size = 30, color = '#fff') { pv.set(x, y, z).project(cam); const e = document.createElement('div'); e.className = 'pop chunky'; e.style.transform = `translate(${clamp((pv.x * .5 + .5) * innerWidth, 60, innerWidth - 60)}px,${clamp((-.5 * pv.y + .5) * innerHeight, 110, innerHeight)}px)`; e.style.fontSize = size + 'px'; const b = document.createElement('b'); b.textContent = txt; b.style.color = color; e.append(b); $('pops').append(e); setTimeout(() => e.remove(), 850) }
function flash(a) { if (calm) return; $('flash').animate([{ opacity: a }, { opacity: 0 }], { duration: 200, easing: 'ease-out' }) }
function bump(el, s = 1.22) { el.animate([{ transform: `scale(${s}) rotate(${rnd(-4, 4)}deg)` }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.2,1.6,.4,1)' }) }
function spin(axis, dur) { G.spinA = axis; G.spin = 1; G.spinT = 0; G.spinD = dur; G.spinS = G.vx > 0 ? -1 : 1 }

const SOLID = ['wall', 'liner', 'balloon', 'blimp', 'wrecker', 'sat']; // these shatter when bumped, everything else gets knocked away
const rush = () => G.over > 0 || G.fx.cannon > 0; // nothing can hurt you
function gain(p, kind) { // every bonus goes through here, so the overflow meter sees it
  G.score += p * (G.fx.x2 > 0 ? 2 : 1); if (!OVERFLOW || rush()) return; G.fill += (FILL[kind] || 0) / (1 + G.overs * OVER_GROW); if (G.fill >= 1) overflow();
}
function overflow() { extras.did('overflow'); G.over = OVER_TIME; G.overs++; G.fill = 1; G.boost = 0; G.chase = 0; G.inv = 0; G.energy = 1; G.sqv += 16; G.trauma = .7; G.stop = .1; G.slow = .3; spin('y', .7); flash(.6); Snd.overflow(); Snd.music(.75, 1); ring(G.px, .2, 0, 14, '#ffd23f', .7); ring(G.px, .2, 0, 8, '#fff', .5); pop('OVERFLOW!', G.px, 2.6, -2, clamp(innerWidth / 13, 38, 74), '#ffd23f'); bump($('score'), 1.35) }
function breakUp(o, x) { const p = o.g.position; events.broke(o); boss.broke(o);
  if (o.k === 'wall') { o.g.updateMatrixWorld(); for (const [bx, by] of o.g.bricks) { const wx = p.x + bx, wy = p.y + by, dx = wx - x, d = Math.max(.7, Math.hypot(dx, wy)), f = 26 / d ** .8; bits.add({ x: wx, y: wy, z: p.z, vx: dx / d * f + rnd(-3, 3), vy: wy / d * f * .7 + rnd(2, 9), vz: -rnd(10, 50) / Math.sqrt(d), g: 26, drag: .7, l: rnd(1, 1.8), s: 1, s1: .3, sx: 1.05, sy: .5, sz: .75, rx: 0, ry: 0, w: rnd(-12, 12), c: pick(wallCols) }) } }
  else shatter(o);
  if (o.k === 'goose') for (let i = 0; i < 12; i++) bits.add({ x: p.x, y: p.y, z: p.z, vx: rnd(-9, 9), vy: rnd(0, 9), vz: -rnd(4, 30), g: 5, drag: 1.8, l: rnd(.8, 1.6), s: rnd(.2, .38), sy: .14, sz: .42, w: rnd(-8, 8), c: pick(['#fff', '#eef0ff', '#4a5080']) });
}
/* Subway Surfers rule: the first bump brings the wolf right up behind you. Bump again while he is there and he has you. */
const CHASE = 8;
function hurt(o) { extras.hurt(); if (G.chase > 0) return die(o); const x = G.px; G.chase = CHASE; G.inv = 1.5; G.combo = 0; G.comboT = 0; G.stum = 1; G.spd *= .45; G.stop = .06; G.slow = .4; G.trauma = .85; G.sqv -= 12; Snd.stumble(); flash(.25); burst(x, .4, -1, 2); puff(x, .2, -.6, 8, .5, 7);
  for (let i = 0; i < 12; i++) bits.add({ x, y: .3, z: 0, vx: rnd(-7, 7), vy: rnd(1, 8), vz: rnd(-6, 6), own: 1, g: 5, drag: 2, l: rnd(.8, 1.5), s: rnd(.22, .36), sy: .12, sz: .42, w: rnd(-7, 7), c: pick(['#fff', '#ffeccb', '#ffd9e6']) });
  if (o.k === 'bomb') explode(o); else if (SOLID.includes(o.k)) { breakUp(o, x); events.chain(o); drop(o) } else knock(o, x, 1) }

function smash(o) {
  o.st = 0; const p = o.g.position, big = SOLID.includes(o.k), wee = ['goose', 'dragon', 'dragonb', 'bee'].includes(o.k); G.combo++; G.comboT = 3; G.smashed++; extras.smash(o);
  const ov = rush(), pts = (big ? 250 : wee ? 40 : 100) * Math.min(G.combo, 10) * (G.over > 0 ? 2 : 1); gain(pts, wee ? 'small' : big ? 'big' : 'smash');
  G.stop = ov || wee ? .018 : big ? .085 : .055; G.slow = ov ? .6 : wee ? .5 : .22; G.trauma = Math.min(1, G.trauma + (ov ? .3 : big ? .85 : wee ? .3 : .6)); if (!ov) G.boost = Math.min(1.05, Math.max(0, G.boost) + .24); G.energy = Math.min(1, G.energy + .34); G.sqv += 9;
  if (!wee || !G.spin) spin(G.combo % 2 ? 'z' : 'y', big ? .62 : .5); Snd.smash(G.combo, big); flash(big ? .5 : .3);
  const x = G.px, z = -1.6; burst(x, .4, z - .6, big ? 5.2 : 3.6); ring(x, .2, z, big ? 13 : 9, '#fff'); ring(x, .2, z + .5, big ? 8 : 5.5, o.g.v?.accent || '#ffb23e', .35);
  breakUp(o, x); events.chain(o);
  const ac = o.g.v?.accent || '#ff8a5c';
  for (let i = 0; i < 26; i++) { const a = rnd(TAU), v = rnd(5, 20); bits.add({ x: x + rnd(-1, 1), y: rnd(-.5, 1), z: z + rnd(-1, 1), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 + 4, vz: -rnd(5, 46), g: 24, drag: .8, l: rnd(.7, 1.4), s: rnd(.12, .34), sy: rnd(.3, 1), w: rnd(-16, 16), c: pick([ac, '#fff', '#c9d3ea', '#ffc93c']) }) }
  if (o.k === 'liner') for (let i = 0; i < 16; i++) bits.add({ x: x + rnd(-2, 2), y: rnd(0, 1), z: z - rnd(3), vx: rnd(-13, 13), vy: rnd(5, 16), vz: -rnd(8, 40), g: 22, drag: .6, l: rnd(1.3, 2), s: rnd(.5, .85), s1: .3, sy: .72, sz: .35, w: rnd(-9, 9), c: pick(PAINT) }); // everyone's luggage
  for (let i = 0; i < 18; i++) { const a = rnd(TAU), v = rnd(12, 34); sparks.add({ x, y: .3, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: -rnd(-6, 30), drag: 2.4, l: rnd(.25, .55), s: 1, sz: rnd(1, 2.4), sx: 1.4, aim: 1, c: pick(['#ffe08a', '#ffb23e', '#fff']) }) }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rnd(.3), v = big ? 17 : 12; puffs.add({ x: x + Math.cos(a) * 1.7, y: .2 + Math.sin(a) * 1.5, z: z - 1.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, vz: -rnd(8, 26), drag: 3.2, l: rnd(.35, .7), s: rnd(.4, big ? 1.05 : .8), grow: 1, c: i % 3 ? '#fff' : '#ffd9b0' }) }
  for (const q of obs) if (q !== o && q.st === 1 && ![...SOLID, 'bomb'].includes(q.k) && Math.hypot(q.g.position.x - p.x, q.g.position.z - p.z) < 11) knock(q, x);
  pop('+' + pts * (G.fx.x2 > 0 ? 2 : 1), x + (G.combo % 2 ? 1 : -1) * rnd(1.6, 2.6), 1.6 + (G.combo % 3) * .8, -2, Math.min(64, 34 + G.combo * 4), G.combo > 1 ? '#ffd23f' : '#fff'); bump($('scoreN'), 1.4); if (G.combo > 1) { $('comboN').textContent = '×' + Math.min(10, G.combo); bump($('comboN'), 1.6) }
  drop(o);
}
function knock(q, x, free) { q.st = 2; q.kv = V(Math.sign(q.g.position.x - x || 1) * rnd(8, 16), rnd(5, 12), -rnd(5, 20)); q.kw = V(rnd(-5, 5), rnd(-4, 4), rnd(-9, 9)); if (q.line) q.line.visible = false; if (!free) { gain(50, 'knock'); if (!rush()) pop('+50', q.g.position.x, 1.5, q.g.position.z, 26) } Snd.knock(); puff(q.g.position.x, 0, q.g.position.z, 5, .9, 5) }

function boost() {
  if (G.mode !== 'play' || G.boost > 0 || rush()) return; if (G.energy < 1) { G.want = .28; return }
  G.want = 0; G.energy = 0; G.boost = .8; ringPop = 0; G.sqv += 13; G.trauma = Math.min(1, G.trauma + .28); Snd.boost(); ring(G.px, 0, .8, 5, '#fff', .4); puff(G.px, -.1, 1.2, 12, .75, 7, '#fff', { vz: 26 }); $('kW').classList.remove('ready');
}
function die(o) {
  G.mode = 'dead'; G.fx = {}; G.t = 0; G.stop = .11; G.slow = .18; G.trauma = 1; Snd.crash(); Snd.music(0); Snd.wind(0, 300); flash(.55); app.className = 'app dead'; G.dv = V(clamp((G.px - o.g.position.x) * 2, -4, 4), 11, 0); burst(G.px, .3, -.8, 3); puff(G.px, .2, -.5, 12, .9, 8);
  for (let i = 0; i < 26; i++) bits.add({ x: G.px, y: .3, z: 0, vx: rnd(-9, 9), vy: rnd(1, 11), vz: rnd(-8, 8), own: 1, g: 5, drag: 2.2, l: rnd(1.2, 2.2), s: rnd(.25, .42), sx: 1, sy: .12, sz: .42, w: rnd(-7, 7), c: pick(['#fff', '#ffeccb', '#ffd9e6']) });
  if (o.k === 'bomb') explode(o); else if (o.k !== 'wall') { o.st = 2; o.kv = V((o.g.position.x > G.px ? 1 : -1) * 7, 4, -8); o.kw = V(2, 1, 4) } G.spd *= .25; shock.visible = true; G.wz0 = clamp(G.wolfZ, 3, 13); G.caught = 0; G.over = 0; pig.visible = true;
}
function results() {
  deposit();  G.mode = 'over'; app.classList.remove('overflow'); const s = Math.floor(G.score), rec = s > best; if (rec) { best = s; try { localStorage.setItem('fp-best', s) } catch { } } app.className = 'app over'; $('final').classList.toggle('new', rec); $('oBest').textContent = best.toLocaleString(); $('oSm').textContent = G.smashed; $('oCo').textContent = G.coins; G.t = 0; G.final = s; extras.results(); board.submit(s);
}

/* ───────── flow ───────── */
const H = { y: -.85 }; // islet ground height
function poseSet() { straw.st = strawDef.map(s => ({ ...s, ry: 0, on: 0 })); frame.visible = true; frame.position.set(0, 0, .72); straw.visible = true; shock.visible = false; G.close = 0; G.zz = 1; frame.rotation.set(0, 0, 0); set.position.set(0, H.y, SZ); set.visible = true; drawStraw() }
function drawStraw() { straw.st.forEach((s, i) => { D.position.set(s.x, s.y, s.z); D.rotation.set(s.rx, s.ry, s.rz); D.scale.set(1, s.h, 1); D.updateMatrix(); straw.setMatrixAt(i, D.matrix) }); straw.instanceMatrix.needsUpdate = true }
function clear() { wolfy.clear(); extras.clear(); boss.clear(); events.clear(); obs.forEach(drop); obs.length = 0; coins.length = 0; items.forEach(free); items.length = 0; chunks.forEach(c => scene.remove(c)); chunks.length = 0; for (const b of [puffs, bits, sparks]) b.o.forEach(o => o.l = Math.min(o.l, 0)) }
function reset() { Object.assign(G, { t: 0, dist: 0, score: 0, shown: 0, coins: 0, smashed: 0, dep: 0, combo: 0, comboT: 0, energy: 1, boost: 0, grace: 0, seen: 0, overs: 0, nextItem: 330, fx: { shield: 0, magnet: 0, chili: 0, x2: 0 }, fill: 0, over: 0, chase: 0, inv: 0, stum: 0, px: 0, vx: 0, slow: 1, stop: 0, trauma: 0, next: 0, spin: 0, sq: 0, sqv: 0, want: 0, coinRun: 0, py: 0 }); body.rotation.set(0, 0, 0); pig.rotation.set(0, 0, 0); pig.visible = true; wolf.visible = true; wolf.rotation.set(0, 0, 0); wb.rotation.set(0, 0, 0); wb.scale.setScalar(1); wb.position.set(0, 0, 0); beanie.scale.setScalar(1); mouth.scale.setScalar(.001) }
/* coins go into the piggy bank however the run ends */
function deposit() { shop.earn(G.coins - (G.dep || 0)); G.dep = G.coins }
addEventListener('pagehide', () => { deposit(); extras.save() });
function openShop() { Snd.init(); clear(); reset(); world.home(); G.mode = 'shop'; G.view = 0; G.spd = 24; G.shopA = null; set.visible = wolf.visible = shock.visible = false; pig.position.set(0, 0, 0); app.className = 'app shop'; Snd.music(.4); shop.open() }
function closeShop() { shop.close(); document.activeElement?.blur?.(); cam.clearViewOffset(); menu() }
function party() { spin('y', .7); G.sqv += 14; ring(0, .2, 0, 7, '#ffd23f'); for (let i = 0; i < 46; i++) { const a = rnd(TAU), v = rnd(4, 11); bits.add({ x: 0, y: .6, z: 0, vx: Math.cos(a) * v, vy: rnd(3, 12), vz: Math.sin(a) * v, own: 1, g: 13, drag: 1.1, l: rnd(.8, 1.6), s: rnd(.12, .26), sy: .15, w: rnd(-14, 14), c: pick(PAINT) }) } }
function menu() { Snd.boss(0); deposit(); clear(); world.home(); G.mode = 'menu'; G.view = 0; G.spd = 0; poseSet(); reset(); pig.position.set(0, 0, 0); G.close = 0; beanie.scale.setScalar(1); wolf.visible = true; app.className = 'app menu'; Snd.music(.28); showBest() }
function play(fromIntro) { Snd.boss(0); if (!fromIntro) { clear(); set.visible = false; G.view = 1; G.spd = 26; world.home() } world.begin(); deposit(); reset(); G.mode = 'play'; shock.visible = false; G.wolfZ = 13; G.wolfX = 3.4; app.className = 'app play'; extras.start(best, board.rivals()); wolfy.start(); for (let z = 95; z < FAR; z += G.next) { row(); const last = obs.filter(o => !o.placed); last.forEach(o => { o.placed = 1; o.z = -z }); coins.forEach(c => { if (!c.p) { c.p = 1; c.z += FAR - z } }) } Snd.music(.5) }
function intro() { G.mode = 'intro'; G.t = 0; G.ev = 0; app.className = 'app'; Snd.music(0) }
function start() { Snd.init(); if (G.mode === 'menu') intro(); else if (G.mode === 'intro' && G.t > .4 && G.t < TK) { G.t = TK; G.ev = 9; straw.visible = frame.visible = false; Snd.hush(); flash(.4) } else if (G.mode === 'over' && G.t > .45) play() }

const at = (n, t, f) => { if (G.ev === n && G.t >= t) { G.ev++; f() } };
const WX = -5.9, WZ = -1.3, TK = 5.15; // wolf's spot, take-off time
function introStep(dt) { // asleep inside · huff · puff · house gone · the door topples · oh no · fly
  const t = G.t, inh = ss(.4, 1.35, t) * (1 - ss(1.42, 1.6, t)), bl = ss(1.45, 1.6, t) * (1 - ss(2.7, 2.95, t)), grin = ss(3.7, 4, t);
  wolf.position.set(WX + ss(0, .4, t) * 1.3, Math.abs(Math.sin(Math.min(t, .4) / .4 * Math.PI)) * .3 + grin * Math.abs(Math.sin(t * 9)) * .12 * (t < TK), WZ); wolf.rotation.y = lerp(-1.42, -1.2, grin);
  wb.scale.set(1 + inh * .42, 1 + inh * .3, 1 + inh * .2 + bl * .12); wb.rotation.x = inh * .38 - bl * .22; wb.position.z = inh * .35 - bl * .25 + bl * Math.sin(t * 60) * .03; mouth.scale.setScalar(.001 + inh * .8 + bl * 1.35); wtail.rotation.x = -inh * .7 + bl * .5 + grin * Math.sin(t * 14) * .4;
  at(0, .4, () => Snd.huff(.95)); at(1, 1.47, () => Snd.blow(1.35));
  const mx = wolf.position.x + 1.35, P = { own: 1, drag: .7 };
  if (inh > .1 && t < 1.35 && Math.random() < dt * 40) puffs.add({ ...P, x: mx + rnd(1.4, 2.4), y: rnd(-.5, .9), z: WZ + rnd(-.6, .6), vx: -5, drag: 0, l: .38, s: .18, c: '#fff' });
  if (bl > .3 && t < 2.75) for (let i = 0; i < 2; i++) puffs.add({ ...P, x: mx, y: -.1, z: WZ, vx: rnd(15, 24), vy: rnd(-.5, 7), vz: rnd(1, 9), l: rnd(.3, .6), s: rnd(.2, .5), grow: 1, c: pick(['#fff', '#e8f6ff']) });
  // the thatch strips from the wolf's side, tumbles off downwind and settles on the grass
  const shake = ss(1.5, 2, t);
  at(2, 2, () => { Snd.straw(); G.trauma = .6; for (let i = 0; i < 80; i++) bits.add({ ...P, x: rnd(-2, 2.2), y: rnd(-.6, 2.8), z: rnd(-1.6, 2), vx: rnd(8, 22), vy: rnd(1, 12), vz: rnd(-2, 7), g: 11, l: rnd(.8, 1.8), s: rnd(.4, .95), sx: .07, sy: .07, sz: 1, w: rnd(-9, 9), c: pick(['#ffd766', '#ffe08a', '#eeb63c']) }) });
  straw.st.forEach((s, i) => { const d = strawDef[i]; if (!s.on) { s.x = d.x + (Math.sin(t * 70 + i) * .05 + d.y * .16) * shake; if (t > 2 + (d.x + 2.2) * .12 + (3.4 - d.y) * .05) Object.assign(s, { on: 1, vx: rnd(13, 26), vy: rnd(3, 11), vz: rnd(-1, 8), wx: rnd(-7, 7), wz: rnd(-12, -2) }) }
    else if (s.on === 1) { s.vy -= 17 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.rx += s.wx * dt; s.rz += s.wz * dt; if (s.y < .2 && s.vy < 0 && Math.hypot(s.x, s.z + SZ) < 9.4) { s.y = .2; s.vy *= -.3; s.vx *= .55; s.vz *= .5; s.wx *= .4; s.wz *= .4; if (Math.abs(s.vx) < 1.5) { s.on = 2; s.rz = Math.PI / 2; s.rx = 0; s.ry = rnd(-.6, .6) } } } }); if (straw.visible) drawStraw();
  // only the door is left standing... for a moment
  const fall = clamp((t - 3.3) / .38, 0, 1); frame.rotation.x = -(fall ** 2.4) * 1.53; frame.rotation.z = t > 2 && t < 3.3 ? Math.sin(t * 20) * .035 * ss(2, 2.2, t) : 0;
  at(3, 3.68, () => { Snd.thud(); G.trauma = .45; for (let i = 0; i < 12; i++) puffs.add({ ...P, x: rnd(-1.3, 1.3), y: H.y + .15, z: SZ + .6 - rnd(2.4), vx: rnd(-6, 6), vy: rnd(.5, 1.6), vz: rnd(-3, 1), drag: 3.5, l: rnd(.35, .6), s: rnd(.2, .4), grow: 1, c: '#fff0d0' }) });
  // the pig: blink, realise, look at the wolf, scream, go
  at(4, 4.02, () => { shock.visible = true; G.sqv -= 15; Snd.gasp(); pop('!', 0, 2.1, 0, 84, '#ffd23f'); for (let i = 0; i < 7; i++) bits.add({ ...P, x: rnd(-.5, .5), y: .8, z: -.3, vx: (i - 3) * 1.7, vy: rnd(4, 6), vz: -1, g: 15, l: .6, s: .15, sy: 1.5, w: 0, rx: 0, ry: 0, c: '#8fe6ff' }) });
  const hop = clamp((t - 4.02) / .3, 0, 1), fear = t > 4.3 && t < TK ? 1 : 0; pig.position.set(fear * Math.sin(t * 80) * .035, Math.sin(hop * Math.PI) * .55, 0); body.rotation.y = (ss(4.34, 4.46, t) - ss(4.72, 4.84, t)) * .85; shock.mouth.scale.setScalar(1 + fear * (.25 + Math.sin(t * 40) * .15));
  wings.forEach(w => w.sc = t < 4.72 ? .001 : 1); at(5, 4.72, () => { Snd.pop(); G.sqv += 9; puff(0, .1, .3, 6, .3, 6, '#fff', { own: 1 }) });
  at(6, 4.9, () => { G.sqv -= 13 }); // crouch
  at(7, TK, () => { Snd.squeal(); G.ev = 9 }); if (G.ev === 9) { G.ev = 10; wings.forEach(w => w.sc = 1); G.sqv += 16; Snd.boost(); ring(0, -.4, .3, 4.5); puff(0, -.6, .5, 12, .6, 9, '#fff', { own: 1 }); G.trauma = .45; shock.visible = true }
  G.close = ss(3.62, 4.05, t);
  if (t >= TK) { const u = t - TK; body.rotation.y = 0; G.spd = 34 * ss(.12, .95, u); set.position.z += G.spd * dt; set.position.y = H.y - 9 * u * u; pig.position.y = Math.sin(Math.min(1, u / .9) * Math.PI) * .9; pig.rotation.x = Math.sin(Math.min(1, u / .8) * Math.PI) * .3; G.view = ss(.1, 1.35, u);
    const lg = ss(.02, .3, u); wolf.position.set(lerp(WX + 1.3, -1.5, lg), set.position.y - H.y + Math.sin(lg * Math.PI) * 1.3, lerp(WZ, 0, lg) + set.position.z - SZ); mouth.scale.setScalar(.001 + 1.2 * lg * (1 - ss(.3, .45, u))); // he lunges, and misses
    if (u > 1.4) { set.visible = false; straw.visible = true; play(true) } }
}

/* ───────── main step ───────── */
const cA = V(), cB = V(), lA = V(), lB = V();
function step(rdt) {
  if (G.paused) return; G.t += rdt * (G.mode === 'intro' ? 1 : 1);
  if (G.stop > 0) { G.stop -= rdt; rdt *= .04 } else { G.slow = damp(G.slow, 1, G.mode === 'dead' ? 2.2 : G.ease ? 3 : 8, rdt); if (G.slow > .9) G.ease = 0 }
  const on = G.mode === 'play'; G.sm = damp(G.sm || 1, on && G.fx.slow > 0 && !rush() ? .55 : 1, 6, rdt); const dt = rdt * G.slow * G.sm;
  if (on) {
    const auto = G.fx.cannon > 0, dir = auto ? 0 : (keys.d ? 1 : 0) - (keys.a ? 1 : 0), top = G.boost > 0 || G.over > 0 ? 21 : 17; G.vx = damp(G.vx, dir * top, dir ? 11 : 13, dt); if (auto) { const c = coins.find(c => c.z < -12 && c.z > -90); G.vx = damp(G.vx, clamp(((c ? c.x : Math.sin(G.t * 1.7) * 5) - G.px) * 4, -20, 20), 8, dt) } G.px += G.vx * dt / G.sm; if (Math.abs(G.px) > FIELD) { G.px = Math.sign(G.px) * FIELD; G.vx = 0 }
    G.want -= dt; if (G.boost > 0) { G.boost -= dt; if (G.boost <= 0) G.grace = .22 } else { G.grace -= dt; const was = G.energy; G.energy = Math.min(1, G.energy + dt / (G.fx.chili > 0 ? .9 : 3.4)); if (was < 1 && G.energy === 1) { ringPop = 1; Snd.ready(); $('kW').classList.add('ready') } if ((G.want > 0 || touches.held) && G.energy >= 1) boost() }
    const base = baseSpeed(); if (G.over > 0) { G.over -= dt; G.fill = Math.max(0, G.over / OVER_TIME); if (G.over <= 0) { G.over = 0; G.fill = 0; G.grace = 1; ring(G.px, .2, 0, 7, '#ffd23f'); Snd.ready(); Snd.music(.5, 0) } } else G.fill = Math.max(0, G.fill - OVER_DRAIN * dt);
    G.chase = Math.max(0, G.chase - dt); G.inv = Math.max(0, G.inv - dt); G.stum = Math.max(0, G.stum - dt * 1.3);
    G.spd = damp(G.spd, G.fx.cannon > 0 ? Math.max(150, base * 2.6) : G.boost > 0 ? base * 2.1 : G.over > 0 ? base * 1.65 : base, G.boost > 0 ? 14 : G.stum > 0 ? 2 : 5, dt); G.dist += G.spd * dt; G.score += G.spd * dt * .5; G.next -= G.spd * dt; if (!extras.busy) boss.check(); if (G.next <= 0 && !boss.on) row(); // nothing else turns up during a boss
    if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0; if ((G.coinT -= dt) < 0) G.coinRun = 0;
    Snd.wind(.05 + G.spd / 900 + (G.boost > 0 || G.over > 0 ? .1 : 0), 300 + G.spd * 9);
  } else if (G.mode === 'intro') introStep(dt); else if (G.mode === 'dead' || G.mode === 'over') G.spd = damp(G.spd, 14, 1.5, dt);
  const wz = G.spd, move = wz * dt; const drift = G.mode === 'menu' ? dt * 2.2 : move; fields.forEach(f => f.update(drift, look ? look.puff : 1)); /* no clouds in space */ look = world.update(dt, drift, G.t, G.px);

  /* obstacles */
  for (const o of obs) {
    if (!o.st) continue; o.t += dt; const g = o.g; if (g.rotor) g.rotor.rotation[SPEC[o.k].ax] += dt * 26;
    if (o.st === 2) { o.kv.y -= 16 * dt; g.position.addScaledVector(o.kv, dt); g.position.z += move * .55; g.rotation.x += o.kw.x * dt; g.rotation.z += o.kw.z * dt; g.rotation.y += o.kw.y * dt; if (Math.random() < dt * 30) puffs.add({ ...g.position, l: .8, s: rnd(.5, .9), grow: 1, c: pick(['#6b6590', '#ffb23e', '#8f8ab5']) }); if (g.position.y < -34 || g.position.z > 25) drop(o); continue }
    o.z += move + o.vz * dt; AI[o.ai](o, dt); const z = o.z + (o.oz || 0), pz = g.position.z; g.position.set(o.x, o.y, z); g.rotation.set(o.pitch, o.yaw, o.roll); if (o.st === 3) { events.fuse(o, dt); continue }
    if (o.line) { const len = clamp(-z, 1, 150); o.line.visible = z < -8 && z > -170; o.line.position.set(o.x, -.9, z + len / 2); o.line.scale.set(1.5, len, 1); o.line.material.opacity = .22 + .2 * Math.sin(G.t * 22) }
    if (o.smoke && z > -120 && Math.random() < dt * 14) puffs.add({ x: o.x - Math.sin(o.yaw) * 2.8, y: o.y, z: z - Math.cos(o.yaw) * 2.8, vy: .5, drag: 1, l: .9, s: rnd(.35, .6), grow: 1, c: '#f4f1ff' });
    if (z > 18) { drop(o); continue }
    if (on && Math.abs(z) < 12 + move) {
      let hit = 0, near = 9; const span = Math.max(0, z - pz);
      if (o.k === 'wall') { const dx = Math.abs(G.px - o.x) - o.w / 2; near = Math.max(dx, 0); if (dx < .5 && z > -.9 && z - span < .7) hit = 1 }
      else if (o.y < 2.4 && o.y > -2.6) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); for (const [lx, lz, r] of SPEC[o.k].hit) { const hx = o.x + lx * c + lz * s - G.px, hz = z - lx * s + lz * c, zz = clamp(0, hz - span, hz), q = Math.hypot(hx, zz) - r - (rush() ? 1.9 : G.boost > 0 && o.k !== 'bomb' ? 1.15 : .4); if (q < 0) hit = 1; near = Math.min(near, q) } }
      if (hit) { const bomb = o.k === 'bomb'; if (rush() || (!bomb && (G.boost > 0 || G.grace > 0))) smash(o); // bombs hurt even mid-boost; only overflow or a shield saves you
        else if (!G.god && G.inv <= 0) { if (G.fx.shield) { shieldPop(); bomb ? explode(o) : SOLID.includes(o.k) ? (breakUp(o, G.px), events.chain(o), drop(o)) : knock(o, G.px, 1) } else { G.boost = Math.min(G.boost, 0); hurt(o); if (G.mode !== 'play') break } } }
      else if (near < .75 && !rush() && G.inv <= 0) o.nr = 1; if (o.nr && !o.nd && z > 2.5 && G.mode === 'play' && o.st) { o.nd = 1; extras.did('near'); gain(50, 'near'); G.energy = Math.min(1, G.energy + .15); Snd.near(); pop('+50', G.px + Math.sign(o.x - G.px) * 1.8, .8, 0, 26, '#a8fff0'); G.sqv += 4 }
    }
  }
  for (let i = obs.length; i--;) if (!obs[i].st) obs.splice(i, 1);
  /* coins */
  let ci = 0; for (const c of coins) { c.z += move; c.t += dt; if (on && c.z > (rush() || G.fx.magnet > 0 ? -22 : -7) && Math.abs(c.x - G.px) < (rush() || G.fx.magnet > 0 ? 13 : 3) && c.z < 3) { c.x = damp(c.x, G.px, 11, dt); c.y = damp(c.y, 0, 8, dt) } if (on && Math.abs(c.x - G.px) < 1.1 && Math.abs(c.z) < 1 + move) { c.dead = 1; G.coins++; extras.did('coin'); gain(10 * (G.over > 0 ? 2 : 1), 'coin'); G.energy = Math.min(1, G.energy + .025); G.coinRun++; G.coinT = .6; Snd.coin(G.coinRun); for (let i = 0; i < 5; i++) sparks.add({ x: c.x, y: .3, z: -.6, vx: rnd(-9, 9), vy: rnd(-2, 10), vz: rnd(-9, 4), drag: 3, l: .3, s: 1, sz: .7, aim: 1, own: 1, c: '#ffe08a' }); $('coinN').textContent = G.coins; bump($('coinN'), 1.3) } if (c.z > 14) c.dead = 1; D.position.set(c.x, c.y + Math.sin(c.t * 3) * .12, c.z); D.rotation.set(0, c.t * 3.4, 0); D.scale.setScalar(1.15); D.updateMatrix(); if (ci < 90) coinI.setMatrixAt(ci++, D.matrix) } coinI.count = ci; coinI.instanceMatrix.needsUpdate = true; for (let i = coins.length; i--;) if (coins[i].dead) coins.splice(i, 1);
  moveItems(dt, move, on); events.update(dt, move); boss.update(dt, move); extras.update(dt, move);
  /* chunks + fx */
  for (let i = chunks.length; i--;) { const m = chunks[i]; m.l -= dt; m.v.y -= 21 * dt; m.v.z = damp(m.v.z, wz, 1.15, dt); m.v.x *= Math.exp(-.5 * dt); m.position.addScaledVector(m.v, dt); m.rotation.x += m.w.x * dt; m.rotation.y += m.w.y * dt; m.rotation.z += m.w.z * dt; m.scale.setScalar(clamp(m.l / .35, .001, 1)); if (m.l <= 0 || m.position.z > 12) { scene.remove(m); chunks.splice(i, 1) } }
  puffs.update(dt, wz); bits.update(dt, wz); sparks.update(dt, wz);
  for (const m of rings) if (m.visible) { m.t += dt / m.d; const e = 1 - (1 - Math.min(1, m.t)) ** 3; m.scale.setScalar(.3 + m.r * e); m.material.opacity = (1 - m.t) * .95; m.position.z += move * .12; if (m.t >= 1) m.visible = false }
  for (const g of bursts) if (g.visible) { g.t += rdt / .2; const e = g.t < .35 ? ss(0, .35, g.t) : 1 - ss(.45, 1, g.t); g.scale.setScalar(Math.max(.001, g.r * e)); g.rotation.z = g.rot + g.t * .7; if (g.t >= 1) g.visible = false }
  const st = clamp(wz / 11, .4, 13); streak.visible = G.mode !== 'menu' && !(G.mode === 'intro' && wz < 5); streaks.forEach((s, i) => { s.z += move * 1.5; if (s.z > 12) { s.z = -rnd(110, 150); s.x = rnd(-24, 24) + G.px * .5; s.y = rnd(-9, 12); if (Math.abs(s.x - G.px) < 2.4 && Math.abs(s.y) < 2.5) s.y += 5 } D.position.set(s.x, s.y, s.z); D.rotation.set(0, 0, 0); D.scale.set(1, 1, st); D.updateMatrix(); streak.setMatrixAt(i, D.matrix) }); streak.instanceMatrix.needsUpdate = true;

  /* pig pose */
  G.sqv += (-170 * G.sq - 15 * G.sqv) * dt; G.sq += G.sqv * dt; const q = clamp(G.sq, -.35, .5), bo = on ? G.fx.cannon > 0 ? 1.25 : G.boost > 0 ? 1 : G.over > 0 ? .8 : 0 : 0; G.mega = damp(G.mega || 0, on && G.over > 0 ? 1 : 0, 7, dt); pig.scale.setScalar(1 + G.mega * .55); pig.visible = !(on && G.inv > 0 && Math.sin(G.t * 38) > .35); G.bo = damp(G.bo || 0, bo, 16, dt); body.scale.set(1 - q * .32, 1 - q * .32, 1 + q * .75 + G.bo * .12);
  let sp = 0; if (G.spin) { G.spinT += dt / G.spinD; const u = Math.min(1, G.spinT); sp = (1 - (1 - u) ** 3) * TAU * G.spinS; if (u >= 1) G.spin = 0 }
  if (on) { pig.position.set(G.px, Math.sin(G.t * 3.1) * .12 + (G.spin && G.spinA === 'y' ? Math.sin(Math.min(1, G.spinT) * Math.PI) * .5 : 0), -G.bo * .7); pig.rotation.set(-.04 + G.bo * -.1, -G.vx * .022, -G.vx * .034); body.rotation.set(Math.sin(G.stum * 16) * .3 * G.stum, G.spinA === 'y' ? sp : 0, (G.spinA === 'z' ? sp : 0) + Math.sin(G.stum * 21) * .75 * G.stum) }
  else if (G.mode === 'shop') { pig.position.set(0, Math.sin(G.t * 2.4) * .1, 0); body.rotation.set(0, sp + Math.sin(G.t * .8) * .22, 0) }
  else if (G.mode === 'intro' && G.spin) body.rotation.y = sp;
  else if (G.mode === 'menu') { body.rotation.y = Math.sin(G.t * .9) * .18; pig.position.y = Math.abs(Math.sin(G.t * 2.6)) * .05 }
  else if (G.mode === 'dead' || G.mode === 'over') { if (!G.caught) { G.dv.y -= 20 * dt; pig.position.addScaledVector(G.dv, dt); body.rotation.x += 9 * dt; body.rotation.z += 5 * dt } }
  G.flapT += dt * (G.mode === 'menu' ? 4 : 13); const flap = Math.sin(G.flapT); wings.forEach((w, i) => { const s = i ? -1 : 1; if (G.mode === 'menu') w.sc = .001; else if (G.mode !== 'intro') w.sc = 1; w.k = damp(w.k ?? .001, w.sc, 14, dt); w.scale.set(s * w.k, w.k, w.k); w.rotation.set(0, -s * G.bo * .95, s * lerp(flap * .55 + .15, .12 + flap * .06, G.bo)) });
  legs.forEach((l, i) => { l.rotation.x = G.mode === 'menu' || (G.mode === 'intro' && G.t < 3.45) ? 0 : .5 + Math.sin(G.flapT * .5 + i * 1.6) * .22 + G.bo * .55 });
  const bul = on && G.fx.cannon > 0; shell.visible = bul; body.visible = !bul; if (bul) { shell.rotation.z = -G.vx * .04 + Math.sin(G.t * 9) * .08; for (let i = 0; i < 2; i++) puffs.add({ x: G.px + rnd(-.3, .3), y: pig.position.y + rnd(-.3, .3), z: 1.4, vz: rnd(20, 40), vx: rnd(-2, 2), vy: rnd(-2, 2), own: 1, drag: 1, l: rnd(.12, .26), s: rnd(.25, .5), grow: 1, c: pick(['#ffd23f', '#ff8a2f', '#ff5a2f', '#fff']) }) }
  aura.material.uniforms.a.value = Math.min(1, G.bo); aura.material.uniforms.t.value = G.t; aura.visible = G.bo > .02;
  /* wolf: hot on your tail at take-off, drops back, sneaks up again now and then */
  if (!wolfy.stalled) bprop.rotation.y += dt * 30;
  if (on && extras.wolf) wolfy.update(dt); else if (on && wolfy.update(dt)) ; else if (on) { const ch = G.chase > 0, tz = G.boost > 0 || rush() ? 15 : ch ? lerp(4.6, 3, ss(0, 3, G.chase)) : G.dist < 210 ? 3.4 : 15; G.wolfZ = damp(G.wolfZ, tz, G.boost > 0 ? 3 : ch ? 4.5 : 1.7, dt); const side = G.px > 0 ? -1 : 1; G.wolfX = damp(G.wolfX ?? 0, G.px * (ch ? 1 : .8) + side * (ch ? 2.1 : 3.4), ch ? 5 : 2.6, dt); const sn = ch ? Math.max(0, Math.sin(G.t * 7)) ** 3 : 0; wolf.position.set(G.wolfX, .1 + Math.sin(G.t * 5) * .2 + sn * .3, G.wolfZ - sn * .9); wolf.rotation.set(-.12 - sn * .25, ch ? side * .3 : 0, (G.px - G.wolfX) * -.03); wolf.visible = G.wolfZ < 12; wtail.rotation.x = Math.sin(G.t * (ch ? 16 : 9)) * .3 }
  else if (G.mode === 'menu') { const s = Math.sin(G.t * 1.3); wolf.position.set(WX + s * .25, Math.abs(Math.sin(G.t * 2.6)) * .08, WZ); wolf.rotation.y = -1.1 - s * .1; wb.rotation.x = 0; wtail.rotation.x = Math.sin(G.t * 6) * .25; wlegs.forEach((l, i) => l.rotation.x = Math.sin(G.t * 2.6 + i * 1.7) * .3) }
  else if (G.mode === 'dead' || G.mode === 'over') { // he finally gets his dinner
    wolf.visible = true; if (!G.caught) { const k = Math.min(1, G.t / .8); wolf.position.x = damp(wolf.position.x, pig.position.x, 9, rdt); wolf.position.y = damp(wolf.position.y, pig.position.y - .9, 9, rdt); wolf.position.z = lerp(G.wz0, pig.position.z + .6, k * k); wolf.rotation.set(-.15, 0, 0); if (k === 1) { G.caught = 1; Snd.pop(); ring(pig.position.x, pig.position.y, pig.position.z, 4, '#ffd23f'); puff(pig.position.x, pig.position.y, pig.position.z, 6, .35, 7, '#fff', { own: 1 }) } }
    else { wolf.position.y = damp(wolf.position.y, 2.6 + Math.max(0, G.t - (G.mode === 'over' ? 0 : 9)) * 2, 2.5, dt); wolf.position.x = damp(wolf.position.x, G.cx, 1.5, dt); wolf.position.z = damp(wolf.position.z, G.mode === 'over' ? -60 : -3.5, G.mode === 'over' ? .5 : 3, dt); wolf.rotation.y = damp(wolf.rotation.y, G.mode === 'over' ? 0 : 2.5, 6, dt); wolf.rotation.z = Math.sin(G.t * 5) * .12; pig.position.copy(wolf.position); pig.position.y -= 1.5; pig.rotation.y = wolf.rotation.y; body.rotation.set(0, Math.sin(G.t * 12) * .25, Math.sin(G.t * 9) * .2) }
    if (G.mode === 'dead' && G.t > 2.5) results()
  }
  wolfy.face(dt, rdt);
  /* cloth + trails */
  const SC = shop.scarf(), still = clamp(wz / 20, 0, 1); pig.updateMatrixWorld(); scarves.forEach((sc, j) => {
    sc.m.visible = (on || G.mode === 'shop') && !bul && !SC.none && (!j || !!SC.twin); const a0 = pv.set(SC.twin ? j ? -.24 : .24 : SC.w > 2 ? 0 : .15, -.32, .1).applyMatrix4(body.matrixWorld).clone(), ph = j * 1.7, L = SC.len || 1; a0.y += .62 * still; a0.z += .5 * still;
    sc.p.forEach((p, i) => { const t = i / (sc.n - 1), k = Math.exp(-dt * (26 - i * 1.2)); if (!i) return p.copy(a0); const pr = sc.p[i - 1]; p.x = lerp(pr.x + Math.sin(G.t * 13 - i * .8 + ph) * .05 * t + (SC.twin ? j ? -.02 : .02 : 0), p.x, k); p.y = lerp(pr.y - .015 - (1 - still) * .1 + Math.sin(G.t * 15 - i * .9 + ph) * .07 * t * still, p.y, k); p.z = pr.z + lerp(.02, (.127 + G.bo * .05) * L, still) }); sc.write(t => (SC.w || 1) * (.75 + t * .5)) });
  const live = G.mode === 'shop' || (on && G.spd > 5 && !bul), TR = shop.trail(dt, wz, trails.map(t => t.p[0]), live);
  trails.forEach((tr, i) => { const w = V(1.4 * (i ? -1 : 1), .25 + flap * .25, .35).applyMatrix4(body.matrixWorld); for (let j = tr.n - 1; j > 0; j--) { tr.p[j].copy(tr.p[j - 1]); tr.p[j].z += Math.max(move, .02) } tr.p[0].copy(w); tr.write(t => (1 - t) ** 1.3 * (.35 * (TR.w || 1) * (TR.f ? 1.8 : 1) + G.bo * .75 + G.mega * 2.2)); tr.m.visible = live; if (G.over > 0) tr.m.material.color.setHSL((G.t * 1.6 + i * .5) % 1, 1, .62); else if (TR.f) tr.m.material.color.copy(TR.f(G.t, i)); else tr.m.material.color.set(G.bo > .3 ? '#ffd23f' : '#ffffff'); tr.m.material.opacity = (TR.f ? .72 : .35) + G.bo * .25 });
  /* gauge */
  ringPop = Math.max(0, ringPop - dt * 2.6); const gu = gauge.material.uniforms, full = G.energy >= 1; gauge.visible = on; gu.f.value = G.over > 0 ? G.fill : G.boost > 0 ? Math.max(G.boost / .8, .001) : G.energy; gu.g.value = ringPop; gauge.a = damp(gauge.a || 0, rush() || (full && ringPop <= 0 && G.boost <= 0) ? 0 : 1, 9, dt); gu.a.value = gauge.a; gauge.position.set(G.px, pig.position.y - .1, .3); gauge.quaternion.copy(cam.quaternion);
  if (on) { $('fill').style.transform = $('fill2').style.transform = `scaleY(${gu.f.value.toFixed(3)})`; const el = $('combo'); el.classList.toggle('on', G.combo > 1); $('comboB').style.transform = `scaleX(${clamp(G.comboT / 3, 0, 1).toFixed(3)})`; G.shown = damp(G.shown, G.score, 14, rdt); $('scoreT').textContent = $('gold').textContent = Math.floor(G.score - G.shown < 1 ? G.score : G.shown).toLocaleString(); if (G.dist > 420) app.classList.add('learned') }
  if (G.mode === 'over') $('final').textContent = Math.round(G.final * ss(.05, .9, G.t)).toLocaleString();

  /* camera: hero shot from the front, then swings behind and slightly above */
  const port = clamp(1.25 - cam.aspect, 0, .8), v = G.view, bx = G.bo; G.trauma = Math.max(0, G.trauma - rdt * 1.9); const sh = calm ? 0 : G.trauma ** 2;
  G.cx = damp(G.cx ?? 0, G.px * .8, 9, rdt); cA.set(G.cx, 4.3 + port * 1.6 + bx * .15, 9 + port * 5 - bx * .5); lA.set(G.cx + (G.px - G.cx) * .35, -.9 - port * .5, -11);
  const push = G.mode === 'intro' ? ss(0, 1.4, G.t) * (1 - ss(1.7, 2.3, G.t)) : 0; const mn = G.mn = damp(G.mn ?? 1, G.mode === 'menu' ? 1 : 0, 3, rdt); cB.set(-1.1 - port * 1.3 - push * .8, 1.9 + mn * .5, -11.5 - mn * 2.6 - port * 11 + push * 1.8); lB.set(-1.35 - port * 1.3, 1.6 + mn * 1.15 + port * 1.5 - push * .5, 1); const cl = G.mode === 'intro' ? G.close || 0 : 0; cB.lerp(V(-1.5, .9, -7.4 - port * 5), cl); lB.lerp(V(-1.15 + port * .3, .35, 0), cl);
  if (G.mode === 'shop') { // turntable: face on for hats and pigs, from behind for trails and wings
    const back = shop.tab === 'trail' || shop.tab === 'wings' || shop.tab === 'scarf', want = back ? .75 : 3.75, wide = innerWidth > innerHeight; G.shopA = G.shopA === null ? want : damp(G.shopA, want, 5, rdt); const d = (back ? 8.6 : 6.6) * (wide ? 1 : 1.25), a = G.shopA; cam.position.set(Math.sin(a) * d, back ? 2.6 : 1.5, Math.cos(a) * d); cam.lookAt(0, .15, back ? .7 : 0);
    if (wide) cam.setViewOffset(innerWidth, innerHeight, Math.min(innerWidth * .23, 250), 0, innerWidth, innerHeight); else cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .27, innerWidth, innerHeight) }
  else if (v >= 1) { cam.position.copy(cA); cam.lookAt(lA) } else if (v <= 0) { cam.position.copy(cB); cam.position.x += Math.sin(G.t * .5) * .25 * (G.mode === 'menu'); cam.lookAt(lB) } else { const a0 = Math.atan2(cB.x, cB.z) + TAU, a = lerp(a0, 0, v), r = lerp(Math.hypot(cB.x, cB.z), 9 + port * 5, v); cam.position.set(Math.sin(a) * r, lerp(cB.y, cA.y, v), Math.cos(a) * r); lA.lerpVectors(V(0, .8, 0), lA, v * v); lB.lerp(lA, ss(0, .35, v)); cam.lookAt(lB) }
  if (sh) { const t = G.t * 38; cam.position.x += Math.sin(t * 1.1) * sh * .5; cam.position.y += Math.sin(t * 1.7 + 2) * sh * .42; cam.rotation.z += Math.sin(t * .9) * sh * .05 } cam.rotation.z += -G.vx * .0022 * v * on;
  G.fov = damp(G.fov, lerp(v < .5 ? 42 : 60, 77, bx) + (on ? clamp((G.spd - 30) / 26, 0, 1) * 5 * (1 - bx) : 0), bx ? 13 : 5, rdt); cam.fov = G.fov; cam.updateProjectionMatrix();

  if ((G.mode === 'menu' || (G.mode === 'intro' && G.t < 1.3)) && (G.zz -= rdt) < 0) { G.zz = 1.3; pop('z', rnd(.4, 1.4), 2.9, SZ, rnd(38, 60)) }
  const glow = $('glow'); glow.style.opacity = G.over > 0 ? .75 + Math.sin(G.t * 12) * .2 : on && G.chase > 0 ? ss(0, 2, G.chase) * (.5 + Math.sin(G.t * 8) * .16) : 0; glow.className = 'ui ' + (G.over > 0 ? 'gold' : 'red');
  if (on) { app.classList.toggle('overflow', G.over > 0); $('gold').style.clipPath = `inset(${(100 - G.fill * 86 - (G.fill > 0 ? 7 : 0)).toFixed(1)}% -20% -20% -20%)`; if (G.over > 0 && (G.dripT = (G.dripT || 0) - rdt) < 0) { G.dripT = .07; const e = document.createElement('i'), b = $('scoreN').getBoundingClientRect(); e.className = 'drip'; e.style.left = rnd(b.left, b.right) + 'px'; e.style.top = b.bottom - 16 + 'px'; e.style.setProperty('--x', rnd(-50, 50) + 'px'); $('pops').append(e); setTimeout(() => e.remove(), 900) } }

  /* palette drift */
const su = sky.material.uniforms; for (const n of ['top', 'mid', 'hor', 'sun']) su[n].value.set(look[n].r, look[n].g, look[n].b); su.stars.value = look.stars; su.aur.value = look.aur; su.time.value = performance.now() / 1000 % 1000; scene.fog.color.copy(look.hor); uRim.value.copy(look.sun); mCloud.color.copy(look.cloud); hemi.color.copy(look.hemi); hemi.groundColor.copy(look.gnd); key.color.copy(look.key);
  if (extras.glow > .01) { const k = extras.glow; for (const [n, c] of GILT) su[n].value.lerp(c, k * .8); scene.fog.color.lerp(GC, k * .8); mCloud.color.lerp(GC, k * .45) } // golden hour
  uBend.value.x = v * Math.sin(G.dist * .0032) * .00042; sky.position.copy(cam.position); key.position.set(-5, 9, G.mode === 'shop' && Math.cos(G.shopA) > 0 ? 6 : lerp(-9, 6, v)); su.sd.value.set(.34 + uBend.value.x * 500, .2, -1).normalize();
}

const GC = new T.Color('#ffe08a'), GILT = [['top', '#f08a2c'], ['mid', '#ffc04a'], ['hor', '#fff0b8']].map(([n, c]) => { const k = new T.Color(c); return [n, V(k.r, k.g, k.b)] });
/* radial speed lines */
const L2 = $('lines'), lx = L2.getContext('2d'); let lclean = true;
function lines() { const a = Math.min(1.1, G.bo || 0) * (calm ? .3 : 1); if (a < .05) { if (!lclean) { lx.clearRect(0, 0, L2.width, L2.height); lclean = true } return } lclean = false; const w = L2.width, h = L2.height, cx = w / 2, cy = h * .47, R0 = Math.hypot(w, h) / 2; lx.clearRect(0, 0, w, h); lx.fillStyle = `rgba(255,255,255,${.5 * a})`; lx.beginPath(); for (let i = 0; i < 46; i++) { const t = rnd(TAU), r = R0 * rnd(.62, .9), d = rnd(.002, .011), c = Math.cos(t), s = Math.sin(t); lx.moveTo(cx + c * r, cy + s * r); lx.lineTo(cx + Math.cos(t - d) * R0 * 1.1, cy + Math.sin(t - d) * R0 * 1.1); lx.lineTo(cx + Math.cos(t + d) * R0 * 1.1, cy + Math.sin(t + d) * R0 * 1.1) } lx.fill() }

/* ───────── input ───────── */
const MAP = { KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', KeyW: 'w', ArrowUp: 'w', Space: 'w' }, cap = { a: $('kA'), d: $('kD'), w: $('kW') };
function press(k, v) { if (keys[k] === v) return; keys[k] = v; cap[k].classList.toggle('down', v); if (!v) return; if (G.paused) return; if (G.mode !== 'play') return start(); if (k === 'w') { if (G.energy < 1 && G.boost <= 0) { cap.w.classList.remove('no'); void cap.w.offsetWidth; cap.w.classList.add('no'); Snd.no() } boost() } }
function showBest() { $('best0').hidden = !best; $('best0').lastElementChild.textContent = best.toLocaleString(); $('oBest').textContent = best.toLocaleString() }
function pause(v) { if (v && G.mode !== 'play' && G.mode !== 'intro') return; if (G.paused === v) return; G.paused = v; app.classList.toggle('paused', v); $('pause').inert = !v; for (const k in cap) press(k, false); Snd.pause(v); syncMenu(); if (v) extras.pause(); if (v) $('bResume').focus({ preventScroll: true }); else { document.activeElement?.blur?.(); last = performance.now(); if (G.mode === 'play') { G.slow = .08; G.ease = 1 } } }
function syncMenu() { const S = (id, on) => $(id).setAttribute('aria-pressed', on); S('tMusic', Snd.musicOn); S('tSound', !Snd.muted); document.documentElement.classList.toggle('muted', Snd.muted);
  for (const [q, v] of [['.rVol', Snd.muted ? 0 : Snd.vol], ['.rMus', Snd.musicOn ? Snd.musicVol : 0]]) for (const r of document.querySelectorAll(q)) { const p = Math.round(v * 100); if (+r.value !== p) r.value = p; r.style.setProperty('--v', p + '%') } }
$('pause').inert = true;
$('bResume').onclick = () => pause(false);
$('bRestart').onclick = () => { pause(false); play() };
$('bHome').onclick = () => { pause(false); menu() };
$('tMusic').onclick = () => { Snd.toggleMusic(); syncMenu() }; $('tSound').onclick = () => { Snd.toggle(); Snd.sample(); syncMenu() };
for (const r of document.querySelectorAll('.vr')) { // volume sliders: heard while dragging
  let tick = 0; r.oninput = () => { Snd.init(); const v = r.value / 100, t = performance.now(); if (r.classList.contains('rVol')) { Snd.setVol(v); if (t - tick > 90) { tick = t; Snd.count(.5) } } else Snd.setMusicVol(v); Snd.sample(); syncMenu() };
  r.addEventListener('pointerup', () => { if (!G.paused) r.blur(); app.classList.remove('vol') });
}
let volT; const vol = on => { clearTimeout(volT); if (on) app.classList.add('vol'); else volT = setTimeout(() => app.classList.remove('vol'), 350) }; // pointing at the speaker shows its slider
for (const el of [$('mute'), $('volPop')]) { el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') vol(true) }); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !e.buttons) vol(false) }) }
addEventListener('pointerup', e => { if (app.classList.contains('vol') && !e.target.closest?.('#mute,#volPop')) vol(false) });
$('go').onclick = () => { $('go').blur(); start() };
for (const b of document.querySelectorAll('.shopBtn')) b.onclick = () => { b.blur(); openShop() }; $('sBack').onclick = closeShop;
$('gear').onclick = e => { e.currentTarget.blur(); pause(true) };
function menuKey(e) { // arrows or WASD move, Enter or Space picks
  const L = [...$('pause').querySelectorAll('.big,.vr')], i = L.indexOf(document.activeElement), side = { ArrowRight: 5, KeyD: 5, ArrowLeft: -5, KeyA: -5 }[e.code];
  if (side && L[i]?.classList.contains('vr')) { e.preventDefault(); L[i].value = +L[i].value + side; return L[i].oninput() }
  const st = { ArrowDown: 1, KeyS: 1, ArrowRight: 1, KeyD: 1, ArrowUp: -1, KeyW: -1, ArrowLeft: -1, KeyA: -1 }[e.code];
  if (st) { e.preventDefault(); L[(Math.max(i, st > 0 ? -1 : 0) + st + L.length) % L.length].focus(); Snd.count(.5) } else if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pause(false) } else if (e.code === 'KeyR') $('bRestart').click(); else if (e.code === 'KeyM') $('tSound').click();
}
const mute = () => { Snd.init(); Snd.toggle(); syncMenu() }; syncMenu();
addEventListener('keydown', e => { if (board.open) return board.key(e); if (e.ctrlKey || e.metaKey || e.altKey) return; if (G.paused) return menuKey(e); if (G.mode === 'shop') return e.code === 'Escape' ? closeShop() : e.code === 'KeyM' ? mute() : shop.key(e); const k = MAP[e.code]; if (k && !(document.activeElement?.closest?.('button,summary,a') && e.code === 'Space')) { e.preventDefault(); if (!e.repeat) press(k, true) } else if (e.code === 'KeyM') mute(); else if (e.code === 'KeyP' || e.code === 'Escape') { if (G.mode === 'over') menu(); else pause(true) } else if (e.code === 'KeyR' && G.mode === 'play') play(); else if (e.code === 'KeyS' && (G.mode === 'menu' || (G.mode === 'over' && G.t > .45))) openShop(); else if (e.code === 'Enter' && !document.activeElement?.closest?.('button,summary,a')) start() });
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) press(k, false) });
addEventListener('blur', () => { for (const k in cap) press(k, false); pause(true) }); document.addEventListener('visibilitychange', () => document.hidden && pause(true));
$('mute').onclick = e => { e.currentTarget.blur(); if (e.pointerType === 'touch') return app.classList.toggle('vol'); mute() }; // a finger opens the slider, a mouse mutes
$('again').onclick = e => { start(); e.currentTarget.blur() };
// touch: hold either side to steer; press a boost button (keep holding and it goes again as soon as it is full) or flick up anywhere, even mid-steer
const touches = Object.defineProperty({}, 'held', { get() { for (const i in this) if (this[i].k === 'w') return true; return false } }), fingers = on => document.documentElement.classList.toggle('touch', on);
if (matchMedia('(hover:none) and (pointer:coarse)').matches) fingers(true);
addEventListener('pointerdown', e => fingers(e.pointerType === 'touch'), true); addEventListener('keydown', () => fingers(false), true);
function flick(t, e) { // a quick upward move, wherever it starts
  const now = e.timeStamp, P = t.p; P.push([e.clientX, e.clientY, now]); while (P[1] && now - P[1][2] > 170) P.shift(); if (now < t.wait) return; const [x, y] = P[0], up = y - e.clientY;
  if (up > 26 && up > Math.abs(e.clientX - x) * 1.2) { t.wait = now + 350; P.length = 0; P.push([e.clientX, e.clientY, now]); press('w', true); if (G.boost <= 0) G.want = .7; if (!touches.held) press('w', false) }
}
addEventListener('pointerdown', e => { if (board.open || e.target.closest('button,details,#volPop')) return; if (G.paused || G.mode === 'shop') return; const kc = $('kW2').contains(e.target) ? 'w' : Object.keys(cap).find(k => cap[k].contains(e.target)); if (G.mode !== 'play') return start(); const k = kc || (e.pointerType === 'mouse' ? null : e.clientX < innerWidth / 2 ? 'a' : 'd'); if (!k) return; touches[e.pointerId] = { k, wait: 0, p: [[e.clientX, e.clientY, e.timeStamp]] }; press(k, true) });
addEventListener('pointermove', e => { const t = touches[e.pointerId]; if (t && t.k !== 'w' && e.pointerType !== 'mouse') flick(t, e) });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const t = touches[e.pointerId]; if (t) { delete touches[e.pointerId]; if (!Object.values(touches).some(o => o.k === t.k)) press(t.k, false) } });
addEventListener('contextmenu', e => e.preventDefault());

/* ───────── boot ───────── */
let pr = Math.min(devicePixelRatio || 1, 2);
function size() { R.setPixelRatio(pr); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); L2.width = innerWidth; L2.height = innerHeight }
addEventListener('resize', size); size();
let n = 0; for (const [id, w] of [['t1', 'FLYING'], ['t2', 'PIG']]) for (const c of w) { const s = document.createElement('span'); s.textContent = c; s.style.setProperty('--i', n++); $(id).append(s) }
const world = makeWorlds({ merge, M4, box, lit, flat, scene, island, rnd, pick, ss, lerp, FAR }); let look;
const events = makeEvents({ KIND, SPEC, AI, SOLID, add, paint2, merge, M4, box, mPaint, scene, G, Snd, puffs, bits, sparks, rnd, pick, clamp, lerp, ss, flash, breakUp, drop, world, obs, FAR });
const boss = makeBoss({ KIND, SPEC, AI, add, paint2, merge, M4, box, fracture, lit, flat, mPaint, scene, G, Snd, puffs, bits, sparks, coins, obs, rnd, pick, clamp, lerp, ss, damp, flash, ring, burst, shatter, gain, pop, spin, rush, SOLID, hurt, shieldPop, done: () => extras.did('boss'), tools: world.tools });
let extras, wolfy, board; const shop = makeShop({ merge, M4, box, part, MD, Bits, lit, flat, G, Snd, $, rnd, pick, damp, body, wings, pigParts, tail, shockRims, collar, scarfM, R, wingGeo, size, party });
extras = makeExtras({ merge, M4, box, mPaint, flat, scene, G, Snd, $, puffs, bits, sparks, coins, obs, rnd, pick, clamp, lerp, ss, damp, flash, ring, burst, pop, spin, rush, gain, breakUp, drop, events, boss, world, shop, wolf, wtail, pigParts, SOLID, PAINT, bump });
wolfy = makeWolf({ wolf, wb, wtail, beanie, bprop, wlegs, merge, M4, box, lit, pigM, scene, G, Snd, puffs, bits, sparks, coins, obs, rnd, pick, clamp, lerp, ss, damp, ring, burst, pop, gain, rush, breakUp, drop, extras, boss, cam });
menu(); let last = performance.now(), slowN = 0;
function frameLoop(t) { requestAnimationFrame(frameLoop); const raw = (t - last) / 1000; last = t; if (raw > .024 && raw < .2) { if (++slowN > 90 && pr > 1) { pr = Math.max(1, pr - .5); slowN = 0; size() } } else slowN = Math.max(0, slowN - 1); step(clamp(raw, 0, .04)); R.render(scene, cam); lines() }
board = makeBoard({ $, app, G, Snd, getBest: () => best, setBest(v) { if (v === best) return; best = v; try { localStorage.setItem('fp-best', v) } catch { } showBest() } });
window.game = { board, wolfy, extras, boss, world, events, G, step, shop, openShop, closeShop, pause, menu, hurt, smash, overflow, gain, item, items,  obs, keys, press, start, play, add, SP, render: () => { R.render(scene, cam); lines() }, scene, cam, pig, wolf, R };
if (!window.FP_MANUAL) requestAnimationFrame(frameLoop);
