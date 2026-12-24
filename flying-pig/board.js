/* ───────── the leaderboard ─────────
   Every player keeps one best score. Scores live in this browser first; when the page has its shared store, they are also saved there under the
   viewer's own id, so everyone who opens the game sees the same board. Several people can play on one computer, each under their own name.
   To take it out, set ON to false. */
export const ON = true;
const SHOWN = 10, LONG = 12, TOP = 1e9;

const CUP = '<svg viewBox="0 0 24 24"><path d="M6 1h12v2h5v4c0 3.500-2.300 5.600-5.500 5.900A6.500 6.500 0 0 1 13.500 16v2.500H17V23H7v-4.500h3.500V16a6.500 6.500 0 0 1-4-3.100C3.300 12.600 1 10.500 1 7V3h5zM6 5.500H3.500V7c0 1.700.9 2.800 2.700 3.200zm12 0l-.2 4.700C19.600 9.800 20.500 8.700 20.500 7V5.500z"/></svg>';
const CSS = `.boardBtn{position:relative;display:grid;place-items:center;align-content:center;gap:3px;width:78px;height:76px;border-radius:22px;background:#fff;color:var(--plum);font-size:15px;box-shadow:0 7px 0 #c9b6e4,0 7px 0 3px var(--plum),0 0 0 3px var(--plum)}
.boardBtn svg{width:32px;height:32px}.boardBtn:hover{filter:brightness(1.05)}.boardBtn:active{translate:0 5px;box-shadow:0 2px 0 #c9b6e4,0 2px 0 3px var(--plum),0 0 0 3px var(--plum)}
#homeShop #cupHome{left:118px}.acts .boardBtn.up{background:var(--gold)}.boardBtn.ask::after{content:"";position:absolute;top:-7px;right:-7px;width:20px;height:20px;border-radius:50%;background:#ff4d5e;border:3px solid var(--plum);animation:dot 1s infinite alternate}
#board{display:none;place-items:center;background:#3a1d5c99;z-index:6}.boarding #board{display:grid;pointer-events:auto}
#board .panel{width:min(430px,92vw);max-height:94vh;grid-template-rows:auto minmax(0,1fr) auto auto;gap:12px;padding:20px 20px 22px}
#board header{display:grid;grid-template-columns:44px 1fr 44px;align-items:center}#board header h2{font-size:36px;margin:0}
#bdX{width:44px;height:44px;border-radius:14px;background:#fff;color:var(--plum);display:grid;place-items:center;box-shadow:0 4px 0 3px var(--plum),0 0 0 3px var(--plum)}#bdX svg{width:22px}
#bdList{display:grid;gap:7px;align-content:start;overflow-y:auto;touch-action:pan-y;padding:4px;margin:0 -4px;scrollbar-width:thin;scrollbar-color:var(--plum) transparent;list-style:none}
.rk{display:grid;grid-template-columns:38px minmax(0,1fr) auto auto;align-items:center;gap:8px;height:42px;padding:0 12px 0 6px;border-radius:14px;background:#fff;color:var(--plum);font-size:19px;box-shadow:0 0 0 3px #4fa9cd}
.rk i{font-style:normal;text-align:center;color:#8d6fb3;font-size:17px}.rk:nth-child(-n+3) i{color:var(--plum)}.rk b{font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rk em{font-style:normal;font-variant-numeric:tabular-nums}
.rk.top{background:#fff1c4}.rk.mine{background:var(--gold);box-shadow:0 0 0 3px var(--plum)}.rk.ours{cursor:pointer}.rk.gap{margin-top:9px}.rk.mine i{color:var(--plum)}.rk.mine{position:sticky;bottom:0;z-index:1}
.rk button{width:26px;height:26px;border-radius:9px;color:var(--plum);opacity:.45;font-size:15px;line-height:1}.rk button:hover,.rk button:focus-visible{opacity:1}.rk button.sure{width:auto;padding:0 8px;opacity:1;background:#ff4d5e;color:#fff}
.bdNone{text-align:center;color:var(--plum);font-size:19px;padding:22px 8px}
#bdForm{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px}#bdForm label{grid-column:1/3;display:flex;justify-content:space-between;align-items:center;font-size:16px;color:var(--plum);min-height:22px}
#bdName{min-width:0;height:50px;border:0;border-radius:16px;padding:0 15px;font:inherit;font-size:21px;color:var(--plum);background:#fff;box-shadow:0 0 0 3px var(--plum);user-select:text;-webkit-user-select:text;touch-action:auto}#bdName::placeholder{color:#b7a3cf}#bdName:focus{outline:4px solid #fff;outline-offset:3px}
#bdSave{height:50px;padding:0 20px;font-size:20px}#bdNew{color:var(--plum);font-size:15px;text-decoration:underline;text-underline-offset:3px}#bdNew[hidden],#bdNote[hidden]{display:none}
#bdNote{font:14px/1.4 system-ui,sans-serif;color:var(--plum);text-align:center}
@media(orientation:portrait){#over .acts{margin-top:12px}#homeShop #cupHome{bottom:124px}}@media(max-height:520px){#board .panel{gap:8px;padding:12px 16px}#board header h2{font-size:27px}.rk{height:34px;font-size:16px}#bdName,#bdSave{height:42px}}`;

export function makeBoard({ $, app, G, Snd, getBest, setBest }) {
  const none = { open: false, rivals: () => [], submit() { }, show() { }, hide() { }, key() { } }; if (!ON) return none;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };

  /* ── data ── every name and number is checked on the way in, wherever it came from */
  const name = n => typeof n === 'string' ? n.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, LONG).trim() : '', keyOf = n => 'k' + [...name(n).toLowerCase()].map(c => c.codePointAt(0).toString(36)).join('_');
  const score = s => Number.isFinite(s) && s > 0 ? Math.min(TOP, Math.floor(s)) : 0;
  function clean(d) { const p = {}, gone = {}; if (d && typeof d === 'object') { for (const [k, v] of Object.entries(d.gone || {}).slice(0, 60)) if (score(v)) gone[k] = score(v); for (const v of Object.values(d.p || {}).slice(0, 30)) { const n = name(v?.n), k = keyOf(n); if (n && !(score(v.s) <= (gone[k] || 0) && gone[k]) && !(p[k]?.s >= score(v.s))) p[k] = { n, s: score(v.s) } } } return { p, gone } }
  const saved = load('fp-board', {}), my = clean(saved); let me = my.p[saved?.me] ? saved.me : '', others = [], bodies = {}, open = false, before = 0;
  const store = () => keep('fp-board', { me, p: my.p, gone: my.gone });
  const mine = () => Object.entries(my.p).map(([k, v]) => ({ ...v, k, ours: true, me: k === me })), all = () => [...others, ...mine()].filter(e => e.s > 0).sort((a, b) => b.s - a.s || (a.me ? -1 : 0)), rank = () => all().findIndex(e => e.me) + 1;
  function merge(d) { for (const [k, v] of Object.entries(d.gone)) { my.gone[k] = Math.max(my.gone[k] || 0, v); if (my.p[k] && my.p[k].s <= v) { delete my.p[k]; if (me === k) me = '' } } for (const [k, v] of Object.entries(d.p)) if (!(v.s <= (my.gone[k] || 0) && my.gone[k]) && !(my.p[k]?.s >= v.s)) my.p[k] = v; if (me && my.p[me].s > getBest()) setBest(my.p[me].s) }

  /* ── the shared store ── state: wait, local (none here), look (can read, not write), live */
  let state = window.claude?.use ? 'wait' : 'local', db, uid, owner = false, onServer = null, busy = false, again = false, tries = 0;
  const pack = d => ({ v: 1, top: Math.max(0, ...Object.values(d.p).map(e => e.s)), p: d.p, gone: d.gone }), same = (a, b) => { const f = o => JSON.stringify([Object.entries(o.p).map(([k, v]) => [k, v.n, v.s]).sort(), Object.entries(o.gone).sort()]); return f(a) === f(b) };
  async function sync() { // one write at a time, and only when something changed
    if (state !== 'live' || !onServer) return; if (busy) { again = true; return } if (same(my, onServer) || (!Object.keys(my.p).length && !Object.keys(my.gone).length)) return; busy = true; const body = JSON.parse(JSON.stringify(pack(my)));
    try { await db.doc('scores/' + uid).set(body); onServer = clean(body); tries = 0 } catch (e) { if (e?.code === 'invalid_argument' || e?.code === 'not_granted' || e?.code === 'revoked') { state = 'look'; draw() } else if (tries++ < 3) setTimeout(sync, 3000 * tries + Math.random() * 1500) } busy = false; if (again) { again = false; sync() }
  }
  async function connect() {
    try {
      const user = await window.claude.use('user'); db = await window.claude.use('db'); if (!db) { state = 'local'; return draw() }
      uid = await user?.id?.() || null; owner = await user?.isOwner?.() || false; const may = await user?.can?.('data.write'); state = uid && may !== false ? 'live' : 'look';
      const lost = () => { state = 'local'; draw() };
      db.collection('scores').orderBy('top', 'desc').limit(200).onSnapshot(s => { others = []; bodies = {}; for (const d of s.docs) if (d.id !== uid) { const c = clean(d.data()); bodies[d.id] = c; for (const [k, v] of Object.entries(c.p)) others.push({ ...v, k, id: d.id }) } draw() }, lost);
      if (uid) db.doc('scores/' + uid).onSnapshot(s => { if (s.metadata.fromCache || s.metadata.hasPendingWrites || busy) return; onServer = clean(s.data()); merge(onServer); store(); draw(); sync() }, () => { });
      draw();
    } catch { state = 'local'; draw() }
  }

  /* ── the panel ── */
  const css = document.createElement('style'); css.textContent = CSS; document.head.append(css);
  const button = (id, label) => { const b = document.createElement('button'); b.className = 'btn boardBtn'; b.id = id; b.setAttribute('aria-label', 'Leaderboard'); b.innerHTML = CUP + '<span></span>'; b.lastChild.textContent = label; b.onclick = () => { b.blur(); show() }; return b };
  const home = button('cupHome', 'Ranks'), over = button('cupOver', 'Ranks'); document.querySelector('#homeShop .shopBtn').after(home); document.querySelector('#over .acts').append(over);
  const root = document.createElement('div'); root.className = 'ui'; root.id = 'board'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Leaderboard'); root.innerHTML = `<div class="panel"><header><button class="btn" id="bdX" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M15 2L4 12l11 10v-6h6V8h-6z"/></svg></button><h2 class="chunky">Top pigs</h2></header><ol id="bdList"></ol><form id="bdForm" autocomplete="off"><label for="bdName"><span id="bdAs"></span><button type="button" class="btn" id="bdNew">New player</button></label><input id="bdName" maxlength="${LONG}" placeholder="Your name" spellcheck="false" autocapitalize="words" enterkeyhint="done"><button class="btn big gold" id="bdSave">Save</button></form><p id="bdNote"></p></div>`; app.append(root); root.inert = true;
  let fresh = false, sure = '';
  function row(e, i, gap) {
    const li = document.createElement('li'), r = document.createElement('i'), n = document.createElement('b'), s = document.createElement('em'); li.className = 'rk' + (i < 3 ? ' top' : '') + (e.me ? ' mine' : '') + (e.ours && !e.me ? ' ours' : '') + (gap ? ' gap' : ''); r.textContent = i + 1; n.textContent = e.n; s.textContent = e.s.toLocaleString(); li.append(r, n, s);
    if (e.ours && !e.me) { li.title = 'Play as ' + e.n; li.onclick = () => pickPlayer(e.k) }
    if (e.ours || owner) { const x = document.createElement('button'), id = (e.id || '') + '/' + e.k; x.className = 'btn' + (sure === id ? ' sure' : ''); x.textContent = sure === id ? 'Delete?' : '✕'; x.setAttribute('aria-label', 'Delete ' + e.n); x.onclick = v => { v.stopPropagation(); if (sure !== id) { sure = id; return draw() } sure = ''; remove(e) }; li.append(x) } return li;
  }
  function draw() {
    const list = all(), at = rank(); home.classList.toggle('ask', !me && getBest() > 0); over.classList.toggle('ask', !me); over.lastChild.textContent = me && at ? '#' + at : 'Ranks'; over.classList.toggle('up', !!(me && at && G.mode === 'over' && before && at < before)); if (!open) return;
    const rows = list.slice(0, SHOWN).map((e, i) => row(e, i)); if (at > SHOWN) rows.push(row(list[at - 1], at - 1, true)); if (!rows.length) { const p = document.createElement('li'); p.className = 'bdNone'; p.textContent = state === 'wait' ? 'Loading scores' : 'No scores yet. Be the first!'; rows.push(p) } $('bdList').replaceChildren(...rows);
    const cur = me && !fresh ? my.p[me].n : ''; $('bdAs').textContent = cur ? 'Playing as ' + cur : fresh ? 'Who is playing?' : 'Add your name to join'; $('bdNew').hidden = !cur; if (document.activeElement !== $('bdName')) $('bdName').value = cur;
    const note = { local: 'Scores are saved on this device only.', look: 'Your scores are saved on this device only. To appear on everyone\u2019s board, ask the owner for access to add scores.' }[state]; $('bdNote').hidden = !note; $('bdNote').textContent = note || '';
  }
  function changed() { store(); draw(); sync() }
  function pickPlayer(k) { me = k; fresh = false; setBest(my.p[k].s); Snd.count(.8); $('bdName').blur(); changed() }
  function remove(e) {
    if (e.ours) { my.gone[e.k] = Math.max(my.gone[e.k] || 0, e.s); delete my.p[e.k]; if (me === e.k) { me = ''; setBest(0) } return changed() }
    const d = bodies[e.id]; if (!d) return; const p = { ...d.p }; delete p[e.k]; db.doc('scores/' + e.id).set(JSON.parse(JSON.stringify(pack({ p, gone: { ...d.gone, [e.k]: e.s } })))).catch(() => { }); draw(); // the owner can tidy anyone's row
  }
  $('bdForm').onsubmit = e => {
    e.preventDefault(); const n = name($('bdName').value), k = keyOf(n); if (!n) { $('bdName').focus(); return Snd.no() }
    if (my.p[k] && k !== me) { if (me && !fresh) return pickPlayer(k); me = k; fresh = false; setBest(my.p[k].s) } // someone who has played here before
    else if (me && !fresh) { const old = my.p[me]; if (k !== me) { delete my.p[me]; my.gone[me] = Math.max(my.gone[me] || 0, old.s) } delete my.gone[k]; my.p[k] = { n, s: old.s }; me = k } // a new name for the same player
    else { const s = fresh ? 0 : score(getBest()); delete my.gone[k]; my.p[k] = { n, s }; me = k; fresh = false; setBest(s) }
    Snd.buy(); $('bdName').blur(); changed();
  };
  $('bdName').onfocus = () => requestAnimationFrame(() => $('bdName').select()); // typing replaces the old name
  $('bdNew').onclick = () => { fresh = true; $('bdName').value = ''; draw(); $('bdName').focus() }; $('bdX').onclick = () => hide(); root.addEventListener('click', e => { if (e.target === root) hide() });
  function show() { if (open || !['menu', 'over'].includes(G.mode)) return; open = true; fresh = false; sure = ''; root.inert = false; root.style.display = 'grid'; root.style.pointerEvents = 'auto'; Snd.init(); draw(); if (!me && matchMedia('(hover:hover)').matches) $('bdName').focus() }
  function hide() { open = false; fresh = false; root.inert = true; root.style.display = ''; root.style.pointerEvents = ''; document.activeElement?.blur?.(); draw() }

  if (state === 'wait') connect(); if (me) setBest(my.p[me].s); draw();
  return {
    get open() { return open }, show, hide, get state() { return state }, all, rank,
    key(e) { if (e.code === 'Escape') { e.preventDefault(); hide() } }, // typing a name must not steer the pig
    rivals: () => all().filter(e => !e.me).map(e => ({ n: e.n, s: e.s })),
    submit(s) { before = rank() || (me ? all().length + 1 : 0); s = score(s); if (me && s > my.p[me].s) { my.p[me].s = s; store(); sync() } draw() },
  };
}
