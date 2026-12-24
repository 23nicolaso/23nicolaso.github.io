// Sounds are free recordings packed into sfx/fx.mp3 (FX lists where each one starts and how long it is), music is sfx/tune.mp3 and sfx/boss.mp3.
// If a file can't load, the built-in synthesised version of that sound plays instead.
window.Snd = (() => {
  let ac, out, music, noiseBuf, wind, windF, muted = false, musicOn = true, vol = 1, mvol = 1, held = false, taste, mv = 0, timer, step = 0, next = 0, bright = 0;
  const FX = {
    smash1: [0.3, 0.825], smash2: [1.2053, 0.926], smash3: [2.2113, 0.671], smash4: [2.9622, 0.523], big1: [3.5653, 1.235], big2: [4.8798, 1.235],
    boom: [6.1944, 1.35], boom2: [7.6243, 1.194], cannon: [8.8985, 0.601], jet: [9.5798, 3.846], laser: [13.506, 0.48], crash: [14.0662, 1.481],
    stumble: [15.627, 0.373], knock1: [16.0797, 0.192], knock2: [16.352, 0.178], thud: [16.6098, 0.509], squeal1: [17.1987, 0.619], squeal2: [17.8976, 0.472],
    howl: [18.4495, 1.26], growl: [19.7892, 1.019], roar1: [20.8887, 0.873], roar2: [21.8413, 0.892], roar3: [22.8136, 0.935], breathin: [23.8284, 0.565],
    breathout: [24.4734, 0.892], straw: [25.4458, 1.15], honk1: [26.6758, 0.222], honk2: [26.9781, 0.232], creak1: [27.2899, 0.412], creak2: [27.782, 0.469],
    swoosh1: [28.3315, 0.267], swoosh3: [28.6785, 0.273], swoosh6: [29.031, 0.319], boost: [29.4295, 0.472], warp: [29.9818, 0.348], fall: [30.4102, 0.847],
    buzz: [31.3373, 0.41], pop: [31.8273, 0.099], boing: [32.0061, 0.363], glass: [32.4486, 0.861], ding: [33.3901, 0.276], chink: [33.7456, 0.234],
    ready: [34.0596, 0.436], no: [34.576, 0.253], tick: [34.9094, 0.091], beep: [35.0806, 0.193], item: [35.3539, 0.807], buy: [36.2412, 1.485],
    over: [37.8064, 2.022], lose: [39.9082, 2.893],
  };
  const LOOP = [.4, 64], raw = {}, buf = {}, shift = {}, last = {}, played = {}; // LOOP: where the music loop starts and how long it is
  let duck, filt, track = 'tune', cur = null, failed = {};
  const get = n => raw[n] ||= fetch('sfx/' + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer() });
  get('fx').catch(() => {}); get('tune').catch(() => {});
  try { muted = localStorage.getItem('fp-mute') === '1'; musicOn = localStorage.getItem('fp-music') !== '0'; vol = level(localStorage.getItem('fp-vol')); mvol = level(localStorage.getItem('fp-mvol')) } catch {}
  function level(v) { return v === null || !(+v >= 0) ? 1 : Math.min(1, +v) }
  const loud = () => muted ? 0 : .8 * vol ** 1.8, tuneLoud = () => musicOn ? mvol ** 1.8 : 0; // curved, so half way sounds half as loud
  const now = () => ac.currentTime;
  function init() {
    if (ac) { ac.resume?.().catch(() => {}); return }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); ac.resume?.().catch(() => {});
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; const top = ac.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .75 ? a : .75 + .23 * Math.tanh((a - .75) / .23)) } top.curve = cv; const half = ac.createGain(); half.gain.value = .5; // rounds off peaks when a lot happens at once
    comp.connect(half).connect(top).connect(ac.destination);
    out = ac.createGain(); out.gain.value = loud(); out.connect(comp);
    music = ac.createGain(); music.gain.value = mv * tuneLoud();
    duck = ac.createGain(); filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 900; filt.Q.value = .3; music.connect(filt).connect(duck).connect(out);
    load('fx'); load('tune').then(() => { swap(); get('boss').catch(() => {}) });
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 420; windF.Q.value = .6;
    wind = ac.createGain(); wind.gain.value = 0; n.connect(windF).connect(wind).connect(out); n.start();
    next = now() + .1; timer = setInterval(seq, 40);
  }
  // decoders add a little silence at the front of an mp3, so each file starts with a click at .1 s to line things up by
  const load = n => get(n).then(b => ac.decodeAudioData(b.slice(0))).then(b => {
    const d = b.getChannelData(0), m = Math.min(d.length, b.sampleRate * .28); let i = 0, p = 0; for (let k = 0; k < m; k++) { const a = Math.abs(d[k]); if (a > p) { p = a; i = k } }
    let j = i; while (j > 0 && Math.abs(d[j - 1]) > p * .3) j--; shift[n] = p > .2 ? j / b.sampleRate - .1 : 0; buf[n] = b;
  }).catch(() => { failed[n] = 1; delete raw[n] });
  // play a recording: volume, speed (also pitch), delay, how much the pitch varies, optional shorter length
  function play(n, v = 1, rate = 1, delay = 0, vary = .04, len) {
    const t = now() + delay; if (!delay && t - (last[n] ?? -1) < .045) return; if (!delay) last[n] = t; played[n] = (played[n] || 0) + 1;
    const [a, d] = FX[n], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf.fx; s.playbackRate.value = rate *= 1 + (Math.random() * 2 - 1) * vary;
    const l = Math.min(d, len || d), e = t + l / rate; g.gain.setValueAtTime(v, t); if (l < d) { g.gain.setValueAtTime(v, Math.max(t, e - .12)); g.gain.linearRampToValueAtTime(0, e) }
    s.connect(g).connect(out); s.start(t, a + shift.fx, l + .02);
  }
  const any = (...a) => a[Math.random() * a.length | 0], turn = {}, next1 = (k, n) => (turn[k] = ((turn[k] ?? -1) + 1) % n) + 1; // next1 takes the versions of a sound in turn
  function dip(v = .35, d = .5) { const g = duck.gain, t = now(); g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .015); g.setTargetAtTime(1, t + .12, d) } // big hits push the music down for a moment
  function swap(fresh) {
    if (!ac || !buf[track] || cur?.n === track && !fresh) return; const t = now(), b = buf[track], s = ac.createBufferSource(), g = ac.createGain(), a = LOOP[0] + shift[track];
    if (cur) { cur.g.gain.setTargetAtTime(0, t, .08); cur.s.stop(t + .6) }
    s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = a + LOOP[1]; g.gain.value = 1.15; s.connect(g).connect(music); s.start(t + .03, a); cur = { n: track, s, g }; tint();
  }
  // muffled in menus, open in play, a touch faster in overflow
  function tint() { if (!ac) return; filt.frequency.setTargetAtTime(mv && mv < .45 ? 900 : 18000, now(), .3); if (cur) cur.s.playbackRate.setTargetAtTime(bright && track === 'tune' ? 1.08 : 1, now(), .15) }
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d) }
  function tone(type, f0, f1, d, v, t = now(), dest = out, a = .004) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, a, v, d); o.connect(g).connect(dest); o.start(t); o.stop(t + a + d + .02);
  }
  function noise(type, f0, f1, d, v, q = .8, t = now(), dest = out, a = .003) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, a, v, d);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + a + d + .02);
  }
  function oink(p = 1, v = .3) {
    for (let k = 0; k < 2; k++) {
      const t = now() + k * .11, o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(190 * p, t); o.frequency.exponentialRampToValueAtTime(330 * p, t + .05); o.frequency.exponentialRampToValueAtTime(170 * p, t + .13);
      lfo.frequency.value = 42; lg.gain.value = 40; lfo.connect(lg).connect(o.frequency);
      f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(650, t); f.frequency.exponentialRampToValueAtTime(1500, t + .06); f.frequency.exponentialRampToValueAtTime(600, t + .13);
      env(g, t, .012, v, .12); o.connect(f).connect(g).connect(out); o.start(t); lfo.start(t); o.stop(t + .16); lfo.stop(t + .16);
    }
  }
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  // 4 chord bouncy loop, marimba plucks and round bass
  const CH = [[60, 64, 67, 72], [55, 62, 67, 71], [57, 64, 69, 72], [53, 60, 65, 69]], PAT = [0, -1, 2, 1, -1, 3, 2, -1, 1, -1, 3, 2, -1, 1, 2, 3];
  function seq() {
    if (ac.state !== 'running' || !failed.tune) return;
    if (next < now() - .2) next = now() + .05;
    while (next < now() + .13) {
      const s = step % 16, c = CH[(step >> 4) % 4], t = next;
      if (PAT[s] >= 0) { tone('sine', hz(c[PAT[s]] + 12), hz(c[PAT[s]] + 12), .22, .13, t, music); tone('triangle', hz(c[PAT[s]] + 24), hz(c[PAT[s]] + 24), .06, .035, t, music) }
      if ([0, 3, 6, 10, 12].includes(s)) tone('triangle', hz(c[0] - 24), hz(c[0] - 24), .2, .24, t, music);
      if (s % 8 === 0) tone('sine', 130, 45, .14, .3, t, music);
      if (s % 8 === 4) noise('bandpass', 1900, 1500, .08, .09, .8, t, music);
      if (s % 2) noise('highpass', 7000, 8000, .03, .03 + bright * .03, .7, t, music);
      next += 60 / 122 / 4; step++;
    }
  }
  const RUN = [0, 4, 7, 12, 16, 19], KEY = 0.6871; // notes of a coin run or smash combo, tuned to the music
  const S = (f, rec) => (...a) => { if (ac && ac.state === 'running') (rec && buf.fx ? rec : f)(...a) };
  return {
    init, get muted() { return muted },
    get vol() { return vol }, get musicVol() { return mvol },
    setVol(v) { vol = level(v); muted = !vol; if (out) out.gain.setTargetAtTime(loud(), now(), .03); try { localStorage.setItem('fp-vol', vol || .5); localStorage.setItem('fp-mute', muted ? '1' : '0') } catch {} },
    setMusicVol(v) { mvol = level(v); musicOn = !!mvol; if (ac) music.gain.setTargetAtTime(mv * tuneLoud(), now(), .03); try { localStorage.setItem('fp-mvol', mvol || .5); localStorage.setItem('fp-music', musicOn ? '1' : '0') } catch {} },
    toggle() { muted = !muted; if (!muted && !vol) vol = .5; if (out) out.gain.setTargetAtTime(loud(), now(), .03); try { localStorage.setItem('fp-mute', muted ? '1' : '0') } catch {} return muted },
    music(v, b = 0) { mv = v; bright = b; if (ac) { music.gain.setTargetAtTime(v * tuneLoud(), now(), v ? .25 : .06); tint() } },
    boss(on) { const n = on ? 'boss' : 'tune'; if (n === track) return; track = n; if (!ac) return; buf[n] ? swap() : load(n).then(() => swap()) },
    get _dbg() { return { buf: Object.keys(buf), shift, played, failed, track, cur: cur?.n } },
    get musicOn() { return musicOn },
    toggleMusic() { musicOn = !musicOn; if (musicOn && !mvol) mvol = .5; if (ac) music.gain.setTargetAtTime(mv * tuneLoud(), now(), .05); try { localStorage.setItem('fp-music', musicOn ? '1' : '0') } catch {} },
    hush: S(() => { out.gain.cancelScheduledValues(now()); out.gain.setValueAtTime(0, now()); out.gain.setTargetAtTime(loud(), now() + .05, .05) }),
    gasp: S(() => { tone('sawtooth', 420, 1150, .16, .12); oink(2, .3); tone('square', 880, 880, .12, .08, now() + .02); tone('square', 1245, 1245, .22, .08, now() + .1) }, () => { play('squeal2', .55, 1.3); play('boing', .5, 1.15) }),
    squeal: S(() => { oink(2.3, .4); const t = now(); tone('sawtooth', 700, 1500, .25, .09, t + .2); tone('sawtooth', 1500, 900, .3, .08, t + .45) }, () => { play('squeal1', .8, 1.05); play('squeal2', .7, 1.2, .5) }),
    thud: S(() => { tone('sine', 130, 40, .22, .9); noise('lowpass', 900, 200, .16, .6) }, () => play('thud', .95)),
    stumble: S(() => { tone('sine', 170, 45, .25, .8); noise('lowpass', 2400, 300, .25, .6); oink(1.6, .35); const t = now() + .3; tone('sawtooth', 85, 60, .55, .22, t, out, .05); noise('bandpass', 320, 200, .5, .3, 3, t, out, .05) }, () => { play('stumble', .95); play('squeal2', .6, 1.1, .06); play('growl', .75, 1, .3); dip() }),
    overflow: S(() => { const t = now();[523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone('square', f, f, .16, .08, t + i * .055); tone('triangle', f * 2, f * 2, .25, .07, t + i * .055) }); noise('highpass', 3000, 9000, .7, .3, .7, t, out, .3); tone('sine', 90, 40, .5, .8, t) }, () => { play('over', .95, 1, 0, 0); play('boost', .6, .8); dip(.25, .9) }),
    beep: S(() => { const t = now(); for (const d of [0, .14]) tone('square', 1040, 1040, .06, .06, t + d) }, () => { play('beep', .22, 1, 0, 0); play('beep', .22, 1, .14, 0) }),
    boom: S(() => { tone('sine', 120, 24, .9, 1); noise('lowpass', 2600, 70, 1, 1, .5); noise('bandpass', 900, 200, .3, .7, .8) }, () => { play(any('boom', 'boom2'), 1); dip(.3) }),
    golden: S(() => { const t = now();[659, 784, 988, 1319, 1568, 1976].forEach((f, i) => tone('triangle', f, f, .3, .13, t + i * .07)) }, () => { play('over', .7, 1.19, 0, 0); RUN.forEach((n, i) => play('ding', .3, KEY * 2 ** (n / 12), .05 + i * .075, 0)); dip(.4, .7) }),
    laugh: S(() => { const t = now(); for (let i = 0; i < 4; i++) tone('sawtooth', 230 - i * 22, 150, .1, .08, t + i * .14) }, () => { for (let i = 0; i < 3; i++) play('roar3', .28, 1.75 - i * .12, .1 + i * .2, 0) }),
    yelp: S(() => tone('triangle', 900, 420, .22, .2), () => play('howl', .5, 2.1, 0, .05)),
    snore: S(() => noise('bandpass', 240, 160, .7, .2, 3), () => { play('breathin', .4, .75, 0, .04); play('breathout', .4, .85, .75, .04) }),
    pant: S(() => noise('bandpass', 900, 500, .2, .2), () => { for (let i = 0; i < 3; i++) play('breathout', .4, 2, i * .36, .05) }),
    clink: S(() => tone('triangle', 2400, 2300, .15, .12), () => play('chink', .45, 1.25, 0, .06)),
    boing: S(() => tone('sine', 220, 700, .25, .25), () => play('boing', .7, 1)),
    oinky: S(() => oink(.8, .3), () => play('squeal2', .45, .72, 0, 0)),
    zoom: S(() => noise('bandpass', 400, 2600, 1, .4), () => { play('cannon', .5, 1.2); play('jet', .45, 1.3, .03) }),
    sputter: S(() => { for (let i = 0; i < 4; i++) tone('square', 160 - i * 20, 80, .06, .08, now() + i * .13) }, () => { for (let i = 0; i < 4; i++) play('knock' + (i % 2 + 1), .4, 1.2 - i * .13, i * (.1 + i * .03), 0) }),
    whistle: S(() => tone('sine', 1500, 300, .9, .14), () => play('fall', .55, 1)),
    buy: S(() => { const t = now();[784, 988, 1175, 1568].forEach((f, i) => { tone('triangle', f, f, .16, .17, t + i * .06); tone('sine', f * 2, f * 2, .1, .06, t + i * .06) }); noise('highpass', 5000, 8000, .3, .14, .7, t); oink(1.8, .25) }, () => { play('buy', .6, 1, 0, 0); play('squeal2', .3, 1.35, .12) }),
    item: S(() => { const t = now();[659, 880, 1319].forEach((f, i) => { tone('triangle', f, f, .14, .17, t + i * .07) }) }, () => play('item', .55, 1.1, 0, 0)),
    shield: S(() => { const t = now(); for (let i = 0; i < 7; i++) tone('sine', 1500 + Math.random() * 2200, 1200, .14, .09, t + i * .03); noise('highpass', 4000, 2500, .2, .35) }, () => play('glass', .7)),
    cannon: S(() => { const t = now(); tone('sine', 160, 30, .5, 1, t); noise('lowpass', 4000, 200, .5, .8, .6, t); noise('bandpass', 500, 2600, 3.8, .3, 1, t + .1, out, .4); tone('sawtooth', 110, 260, 3.6, .09, t + .1, out, .3); oink(1.5, .3) }, () => { play('cannon', 1); play('jet', .55, 1, .08); play('squeal1', .45, 1.1, .1); dip() }),
    blast: S(() => { const t = now(); for (const f of [220, 277, 330]) tone('sawtooth', f, f * .97, .55, .13, t); tone('sine', 110, 28, .8, .9, t + .04); noise('lowpass', 3500, 150, .7, .6, .6, t + .04) }, () => { play('laser', .9); play('boom2', .6, 1.1, .05); dip(.4) }),
    creak: S(() => { const t = now(); tone('sawtooth', 210, 150, .3, .05, t); tone('sawtooth', 160, 240, .35, .05, t + .35) }, () => play('creak' + next1('creak', 2), .5, 1, 0, .12)),
    roar: S(() => { const t = now(); tone('sawtooth', 130, 75, .6, .16, t, out, .06); noise('bandpass', 700, 260, .6, .35, 1.6, t, out, .06) }, () => { play('roar' + next1('roar', 3), .85, 1, 0, .07); dip(.5) }),
    warp: S(() => tone('sine', 500, 1250, .13, .09), () => play('warp', .28, 1, 0, .1)),
    honk: S(() => { const t = now(); for (const d of [0, .17]) { tone('sawtooth', 330, 270, .1, .07, t + d); tone('square', 495, 400, .1, .035, t + d) } }, () => { play('honk1', .5, 1, 0, .06); play('honk2', .5, 1, .24, .06) }),
    wind: S((v, f) => { wind.gain.setTargetAtTime(v, now(), .08); windF.frequency.setTargetAtTime(f, now(), .08) }),
    boost: S(() => { noise('bandpass', 300, 3200, .42, .5, 1.1, now(), out, .02); tone('sawtooth', 90, 340, .32, .1); oink(1.25, .22) }, () => { play('boost', .7); if (Math.random() < .3) play('squeal2', .22, 1.3) }),
    smash: S((n, big) => {
      const t = now(), p = 2 ** (Math.min(n - 1, 12) / 12);
      tone('sine', 190, 34, big ? .5 : .32, .9, t); noise('lowpass', 5200, 260, big ? .7 : .45, .85, .6, t);
      noise('bandpass', 2600, 900, .13, .6, 2.5, t + .012);
      for (let i = 0; i < 6; i++) tone('triangle', 900 + Math.random() * 2600, 700 + Math.random() * 1200, .06 + Math.random() * .14, .07, t + .03 + Math.random() * .28);
      tone('square', 392 * p, 392 * p, .09, .07, t + .03); tone('square', 587 * p, 587 * p, .16, .07, t + .1);
    }, (n, big) => { // the ding climbs as the combo grows
      play((big ? 'big' + next1('big', 2) : 'smash' + next1('smash', 4)), big ? 1 : .85, 1, 0, .07); play('ding', .4, KEY * 2 ** (RUN[Math.min(n - 1, 5)] / 12), .03, 0); if (big) dip(.45, .3);
    }),
    coin: S(n => { const p = 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(n, 7)] / 12); tone('sine', 988 * p, 988 * p, .07, .14); tone('sine', 1319 * p, 1319 * p, .16, .12, now() + .045) }, n => { play('ding', .3, KEY * 2 ** (RUN[Math.min(n, 5)] / 12), 0, 0); play('chink', .12, 1.2) }),
    ready: S(() => { tone('triangle', 660, 660, .09, .16); tone('triangle', 990, 990, .2, .16, now() + .07) }, () => play('ready', .4, 1, 0, 0)),
    no: S(() => tone('square', 150, 110, .09, .08), () => play('no', .5, 1, 0, 0)),
    near: S(() => { noise('bandpass', 2600, 500, .28, .4, 1.6); tone('sine', 1175, 1568, .1, .08) }, () => play('swoosh' + any(1, 3, 6), .6, 1.15, 0, .1)),
    knock: S(() => tone('triangle', 240, 90, .14, .3), () => play('knock' + next1('knock', 2), .55, 1, 0, .08)),
    crash: S(() => { tone('sine', 150, 28, .6, 1); noise('lowpass', 3000, 120, .7, .9, .6); oink(1.7, .4); tone('triangle', 700, 120, .8, .16, now() + .22) }, () => { play('crash', 1); play('squeal1', .7, .95, .1); play('fall', .4, 1, .35); play('lose', .55, 1, .95, 0) }),
    huff: S(d => { noise('bandpass', 300, 2100, d, .35, 1.4, now(), out, d * .8); tone('sine', 140, 300, d, .1, now(), out, d * .7); if (buf.fx && d > .3) play('breathin', .6, Math.min(1.3, .565 / d), 0, 0) }),
    blow: S(d => { noise('bandpass', 1700, 420, d, .9, .7, now(), out, .08); noise('lowpass', 900, 240, d, .8, .7, now(), out, .08); if (buf.fx) play('breathout', .8, .8 / d, 0, 0); else tone('sawtooth', 120, 70, d * .8, .06) }),
    pop: S(() => tone('sine', 320, 980, .11, .3), () => play('pop', .6, 1.1)),
    straw: S(() => { for (let i = 0; i < 9; i++) noise('highpass', 2200 + Math.random() * 3000, 1800, .05 + Math.random() * .12, .22, .7, now() + Math.random() * .5); tone('sine', 120, 40, .3, .7) }, () => play('straw', .95)),
    howl: S(() => {
      const t = now(), o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(); o.type = 'triangle';
      o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(610, t + .35); o.frequency.setValueAtTime(610, t + .8); o.frequency.exponentialRampToValueAtTime(330, t + 1.3);
      v.frequency.value = 6; vg.gain.value = 9; v.connect(vg).connect(o.frequency); env(g, t, .12, .22, 1.2); o.connect(g).connect(out); o.start(t); v.start(t); o.stop(t + 1.4); v.stop(t + 1.4);
    }, () => play('howl', .7, 1, 0, .02)),
    count: S(p => tone('triangle', 500 + 500 * p, 500 + 500 * p, .03, .06), p => play('tick', .18, .8 + .6 * p, 0, 0)),
    pause(v) { held = v; clearTimeout(taste); if (ac) { music.gain.setTargetAtTime(mv * tuneLoud(), now(), .05); v ? ac.suspend() : ac.resume() } },
    sample() { if (!ac || !held) return; ac.resume(); music.gain.setTargetAtTime(Math.max(mv, .5) * tuneLoud(), now(), .03); clearTimeout(taste); taste = setTimeout(() => { if (held) ac.suspend() }, 1500) } // the game is silent while paused, so a moved slider plays a moment of it
  };
})();
