/* The Show: a pixel critter band that plays its scores live.
   Every sound is generated here with Web Audio, there are no audio files.
   Most of this is lifted from Pondside Tunes, the music editor these songs were written in:
   sound, theory, soundtrack, motifs, player and stage. The picker is at the bottom. */
{
const $=i=>document.getElementById(i),R=Math.round,cl=(v,a,b)=>Math.min(b,Math.max(a,v)),TAU=Math.PI*2;
const clone=o=>JSON.parse(JSON.stringify(o));
function rngOf(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ───────── Sound: every instrument is a tiny generated sample ───────── */
const SR=22050;
// decaying sines: [ratio, level, decay seconds]
function bell(f,parts,sec,thunk=0){const n=R(sec*SR),o=new Float32Array(n),r=rngOf(7);
  for(const[k,a,t]of parts){const w=TAU*f*k/SR;if(f*k>SR*.46)continue;const d=Math.exp(-1/(t*SR));let e=a;for(let i=0;i<n;i++){o[i]+=Math.sin(w*i)*e;e*=d}}
  if(thunk){let l=0;for(let i=0;i<700;i++){l+=.25*((r()*2-1)-l);o[i]+=l*thunk*Math.exp(-i/130)}}
  return{d:o,f}}
// plucked string
function pluck(f,sec,bright,b,tau,pick=.18,body=0){b*=Math.min(1,Math.sqrt(220/f));const N=Math.max(4,Math.floor(SR/f-b)),n=R(sec*SR),o=new Float32Array(n),x=new Float32Array(N),r=rngOf(N);
  // string pulled aside at the picking point, plus a little finger noise
  let l=0;const p=Math.max(1,R(N*pick));for(let i=0;i<N;i++){l+=bright*((r()*2-1)-l);x[i]=(i<p?i/p:(N-i)/(N-p))*2-1+l*.3*bright}
  const f0=SR/(N+b),g=Math.exp(-1/(tau*f0));
  for(let i=0;i<n;i++)o[i]=i<N?x[i]:g*((1-b)*o[i-N]+b*(i>N?o[i-N-1]:0));
  if(body){let q=0;for(let i=0;i<n;i++){q+=body*(o[i]-q);o[i]=o[i]*.35+q*1.4}}
  return{d:o,f:f0}}
// looping tone from harmonics; every partial fits the loop exactly, so loops are seamless
function tone(f,amp,{det=[0],air=0,chiff=0,top=60}={}){const P=Math.max(4,R(SR/f)),K=Math.max(2,R(.55*SR/P)),L=P*K,o=new Float32Array(L*2),r=rngOf(P);
  for(const d of det)for(let h=1;h<=top;h++){const c=h*(K+d);if(c/L>.46)break;const a=amp(h,h*SR/P);if(Math.abs(a)<.002)continue;const ph=det.length>1?r()*TAU:0,w=TAU*c/L;for(let i=0;i<L;i++)o[i]+=a*Math.sin(w*i+ph)}
  if(air){const z=new Float32Array(L);for(let i=0;i<L;i++)z[i]=r()*2-1;let l=0,m=0;for(let k=0;k<2;k++)for(let i=0;i<L;i++){l+=.45*(z[i]-l);m+=.08*(l-m);if(k)o[i]+=(l-m)*air}}
  o.copyWithin(L,0,L);
  if(chiff){let l=0;for(let i=0;i<Math.min(L,1800);i++){l+=.4*((r()*2-1)-l);o[i]+=l*chiff*Math.exp(-i/500)}}
  return{d:o,f:SR/P,l:[L,2*L]}}
const fm=(f,sec,ix,tau,tine)=>{const n=R(sec*SR),o=new Float32Array(n),w=TAU*f/SR;for(let i=0;i<n;i++){const t=i/SR;o[i]=Math.exp(-t/tau)*Math.sin(w*i+ix*Math.exp(-t/.35)*Math.sin(w*i))+(f*14<SR*.46?tine*Math.exp(-t/.06)*Math.sin(w*14*i):0)}return{d:o,f}};
const vowel=(F,h,hz)=>F.reduce((s,[c,w,g])=>s+g*Math.exp(-(((hz-c)/w)**2)),.04)/h**.35;
const VOW=[[[900,260,1],[1500,300,.6],[3100,500,.25]],[[560,200,1],[980,240,.5],[2900,450,.15]],[[390,180,1],[2500,420,.4],[3400,500,.2]],[[430,190,1],[850,220,.35],[2700,400,.1]]];
const pulse=(f,duty)=>tone(f,h=>Math.sin(Math.PI*h*duty)/h*1.2);
// g: loudness, a: attack, r: release, vib:[Hz, depth]
const I={
 epiano:{n:'Soft e-piano',g:.55,gm:4,r:.25,mk:f=>fm(f,2.2,1.1,.9,.16)},
 felt:{n:'Felt piano',g:.6,gm:0,r:.22,mk:f=>bell(f,Array.from({length:9},(_,i)=>[(i+1)*Math.sqrt(1+.0005*(i+1)**2),.9/(i+1)**1.7,1.1/(1+i*.55)]),2.2,.5)},
 toy:{n:'Toy piano',g:.42,gm:10,r:.3,mk:f=>bell(f,[[1,.8,.5],[2.02,.35,.3],[4.1,.3,.14],[6.7,.16,.06]],1.3,.5)},
 accord:{n:'Accordion',g:.3,gm:21,a:.05,r:.09,vib:[5,.003],mk:f=>tone(f,h=>1/h**.95*(h%2?1:.7),{det:[0,1],top:22})},
 organ:{n:'Park organ',g:.34,gm:19,a:.02,r:.08,vib:[6,.003],mk:f=>tone(f,h=>({1:1,2:.7,3:.35,4:.4,6:.18,8:.2}[h]||0),{chiff:.2})},
 nylon:{n:'Nylon guitar',g:.6,gm:24,r:.14,mk:f=>pluck(f,2,.5,.5,.55,.2,.35)},
 uke:{n:'Ukulele',g:.62,gm:24,r:.1,mk:f=>pluck(f,1.2,.65,.5,.26,.28,.5)},
 harp:{n:'Harp',g:.52,gm:46,r:.7,mk:f=>pluck(f,2.3,.55,.35,.85,.45)},
 banjo:{n:'Banjo',g:.5,gm:105,r:.07,mk:f=>pluck(f,1,.95,.3,.2,.06)},
 koto:{n:'Koto',g:.5,gm:107,r:.35,mk:f=>pluck(f,1.8,.85,.4,.5,.07)},
 mbox:{n:'Music box',g:.42,gm:10,r:1.1,mk:f=>bell(f,[[1,.9,.75],[2,.12,.4],[5.4,.2,.1],[8.9,.08,.04]],2.2,.15)},
 glock:{n:'Glockenspiel',g:.34,gm:9,r:.9,mk:f=>bell(f,[[1,.9,.6],[2.76,.35,.25],[5.4,.2,.1]],1.8,.2)},
 kalimba:{n:'Kalimba',g:.6,gm:108,r:.7,mk:f=>bell(f,[[1,1,.45],[2,.1,.2],[5.8,.2,.05]],1.6,.7)},
 marimba:{n:'Marimba',g:.62,gm:12,r:.5,mk:f=>bell(f,[[1,1,.24],[3.95,.3,.07],[9.2,.1,.025]],1,.5)},
 vibes:{n:'Vibraphone',g:.5,gm:11,r:.6,trem:5.2,mk:f=>bell(f,[[1,1,1.1],[4,.18,.35],[10,.05,.05]],2.4,.15)},
 steel:{n:'Steel drum',g:.42,gm:114,r:.4,mk:f=>bell(f,[[1,.8,.4],[2,.55,.5],[3.01,.3,.3],[4.05,.14,.14]],1.5,.4)},
 flute:{n:'Flute',g:.4,gm:73,a:.05,r:.1,vib:[5,.006],mk:f=>tone(f,h=>[0,1,.38,.14,.05,.02][h]||0,{air:.1,chiff:.35})},
 ocarina:{n:'Ocarina',g:.42,gm:79,a:.035,r:.08,vib:[5.5,.005],mk:f=>tone(f,h=>[0,1,.05,.05][h]||0,{air:.07,chiff:.3})},
 whistle:{n:'Whistling',g:.36,gm:78,a:.05,r:.1,vib:[5.8,.012],scoop:.94,mk:f=>tone(f,h=>[0,1,.03][h]||0,{air:.16})},
 // hollow down low, then rounder and fuller as it climbs, the way the real one changes register
 clar:{n:'Clarinet',g:.44,gm:71,a:.055,r:.12,vib:[4.8,.0045],mk:f=>{const hi=cl((f-300)/350,0,1),lo=[0,1,.05,.42,.06,.2,.05,.09,.02,.04],up=[0,1,.3,.2,.12,.06,.04,.02,.01,0];return tone(f,(h,hz)=>((lo[h]||0)*(1-hi)+(up[h]||0)*hi)/(1+(hz/3000)**2),{air:.07,chiff:.12})}},
 melod:{n:'Melodica',g:.3,gm:22,a:.03,r:.07,vib:[5,.004],mk:f=>tone(f,h=>h<16?1/h**.75:0,{air:.03})},
 horn:{n:'Soft horn',g:.42,gm:60,a:.07,r:.12,vib:[4.5,.003],mk:f=>tone(f,h=>[0,1,.7,.4,.2,.1,.05][h]||0,{air:.02})},
 critter:{n:'Critter singer',g:.42,gm:54,a:.02,r:.07,vib:[6,.012],scoop:.86,vow:1,mk:(f,v)=>tone(f*1,(h,hz)=>vowel(VOW[v],h,hz),{air:.02})},
 choir:{n:'Critter choir',g:.36,gm:52,a:.14,r:.3,mk:f=>tone(f,(h,hz)=>vowel(VOW[1],h,hz),{det:[-1,0,1]})},
 strings:{n:'Strings',g:.32,gm:48,a:.13,r:.28,vib:[5,.003],mk:f=>tone(f,(h,hz)=>1/h/(1+(hz/2600)**2),{det:[-1,0,1],top:30})},
 warm:{n:'Warm pad',g:.36,gm:89,a:.25,r:.5,mk:f=>tone(f,(h,hz)=>1/h/(1+(hz/900)**2),{det:[-1,0,1],top:14})},
 upright:{n:'Upright bass',g:.95,gm:32,r:.1,mk:f=>pluck(f,1.6,.28,.5,.42,.25,.3)},
 fretless:{n:'Round bass',g:.72,gm:35,r:.1,mk:f=>bell(f,[[1,1,.8],[2,.45,.5],[3,.2,.3],[4,.08,.2]],2,.2)},
 mtpt:{n:'Muted trumpet',g:.4,gm:59,a:.015,r:.06,vib:[5.6,.006],scoop:.965,mk:f=>tone(f,(h,hz)=>(.2+Math.exp(-(((hz-1700)/950)**2)))/h**.45,{air:.015,chiff:.15})},
 brass:{n:'Brass section',g:.36,gm:61,a:.018,r:.08,vib:[5,.003],scoop:.97,mk:f=>tone(f,(h,hz)=>1/h**.85/(1+(hz/3200)**3),{det:[-1,0,1],top:26,chiff:.2})},
 bassoon:{n:'Bassoon',g:.44,gm:70,a:.03,r:.07,vib:[4.8,.004],mk:f=>tone(f,(h,hz)=>(.14+Math.exp(-(((hz-480)/330)**2))+.3*Math.exp(-(((hz-1200)/300)**2)))/h**.3,{air:.02,chiff:.15})},
 pizz:{n:'Pizzicato strings',g:.72,gm:45,r:.1,mk:f=>pluck(f,.7,.45,.5,.13,.3,.4)},
 xylo:{n:'Xylophone',g:.52,gm:13,r:.35,mk:f=>bell(f,[[1,.9,.17],[3,.4,.08],[6.2,.2,.03]],.9,.6)},
 slap:{n:'Slap bass',g:1.25,gm:36,r:.05,mk:f=>{const x=pluck(f,1.2,.95,.32,.3,.09);const q=rngOf(3);for(let i=0;i<260;i++)x.d[i]+=(q()*2-1)*.7*Math.exp(-i/60);return x}},
 pulseL:{n:'Pulse lead',g:.26,gm:80,a:.004,r:.04,vib:[6,.006],mk:f=>pulse(f,.25)},
 chipB:{n:'Chip bass',g:.4,gm:38,a:.004,r:.04,mk:f=>tone(f,h=>h%2?((h>>1)%2?-1:1)/h**2:0)}
};
const GR=[['Keys','epiano felt toy accord organ'],['Plucked','nylon uke harp banjo koto pizz'],['Bells and mallets','mbox glock kalimba marimba xylo vibes steel'],['Winds','flute ocarina whistle clar bassoon melod mtpt brass horn'],['Voices and strings','critter choir strings warm'],['Bass','upright fretless slap'],['Chip','pulseL chipB']].map(([a,b])=>[a,b.split(' ')]);
const KITS={brush:'Brush kit',snap:'Snappy kit',chip:'Pocket chip kit'};
const DR=['Kick','Snare','Rim tap','Hat','Open hat','Shaker','Wood block','High conga','Low conga','Triangle','Clap','Bubble pop','Cowbell','Finger snap','Crash','Roll tap'],DGM=[36,38,37,42,46,82,76,63,64,81,39,75,56,39,49,38];
function drum(k,p){const chip=k==='chip',sn=k==='snap',r=rngOf(p+3);
  const nz=(sec,tau,lo,hi,at=0)=>{const n=R(sec*SR),o=new Float32Array(n);let a=0,b=0,v=0;for(let i=0;i<n;i++){if(!chip||i%(hi>.5?2:5)===0)v=r()*2-1;a+=lo*(v-a);b+=hi*(a-b);o[i]=(chip?v*.6:a-b)*Math.exp(-i/(tau*SR))*(at?Math.min(1,i/(at*SR)):1)}return o};
  const sw=(sec,f0,f1,ft,tau,g=1)=>{const n=R(sec*SR),o=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const t=i/SR;ph+=TAU*(f1+(f0-f1)*Math.exp(-t/ft))/SR;const s=Math.sin(ph);o[i]=g*(chip?Math.asin(s)/1.57:s)*Math.exp(-t/tau)}return o};
  const mix=(a,b,g=1)=>{const o=a.length>=b.length?a:b,q=o===a?b:a,ga=o===a?g:1,go=o===a?1:g;for(let i=0;i<o.length;i++)o[i]=o[i]*go+(i<q.length?q[i]*ga:0);return o};
  const d=[()=>mix(sw(.4,sn?190:130,48,.03,sn?.11:.14),nz(.02,.004,.5,.05),.3),
   ()=>k==='brush'?nz(.3,.075,.6,.12,.012):mix(nz(.25,.07,.8,.1),sw(.15,260,180,.02,.05),.6),
   ()=>mix(sw(.08,1750,1700,.01,.012),sw(.08,820,800,.01,.02),.7),
   ()=>nz(.1,.022,1,.75),()=>nz(.5,.14,1,.75),()=>nz(.14,.03,1,.6,.018),
   ()=>mix(sw(.12,1100,1050,.01,.03),sw(.1,1650,1600,.01,.012),.4),
   ()=>sw(.3,420,330,.02,.085),()=>sw(.4,280,215,.02,.13),
   ()=>{const o=bell(4100,[[1,.7,.4],[1.47,.4,.3],[2.1,.3,.2]],1.2).d;return o},
   ()=>{const o=nz(.25,.05,.7,.2);for(let i=0;i<o.length;i++)if(i<700)o[i]*=(i%230)/230<.6?1:.15;return o},
   ()=>sw(.12,380,1500,-.09,.035),
   ()=>bell(555,[[1,.6,.09],[1.49,.6,.08],[3,.22,.03],[4.47,.2,.03]],.5).d,
   ()=>mix(nz(.16,.028,.75,.22),sw(.06,2100,1700,.01,.012),.5),()=>nz(1.5,.42,1,.6),
   ()=>mix(nz(.18,.045,.7,.12),sw(.1,230,175,.02,.045),.7)][p];
  const o=d();return{d:o,f:1}}
const DG=[.95,.5,.42,.26,.24,.3,.4,.6,.7,.2,.5,.45,.36,.5,.34,.42];

// IMA ADPCM round trip: the 4-bit squeeze that gives cartridge samples their fuzz
const ST=[];for(let i=0,s=7;i<89;i++){ST.push(Math.floor(s));s=s*1.1+(i<4?.35:0)}ST[88]=32767;const IX=[-1,-1,-1,-1,2,4,6,8];
function squash(d){let p=0,x=0;for(let i=0;i<d.length;i++){const s=ST[x];let e=R(d[i]*32000)-p,c=0,q=s>>3;if(e<0){c=8;e=-e}if(e>=s){c|=4;e-=s;q+=s}if(e>=s>>1){c|=2;e-=s>>1;q+=s>>1}if(e>=s>>2){c|=1;q+=s>>2}p=cl(p+(c&8?-q:q),-32768,32767);x=cl(x+IX[c&7],0,88);d[i]=p/32000}}
const cache=new Map();
const SMOOTH=/^clar$/;
function buf(kind,id,x,v=0){const g=S.grit&&!(S.mx&&SMOOTH.test(id))?1:0,k=kind+id+x+'_'+v+g+(S.mx?'m':'');let b=cache.get(k);if(b)return b;
  const m=kind==='d'?drum(id,x):I[id].mk(440*2**((x-69)/12),v),d=m.d;let pk=0;for(const s of d)pk=Math.max(pk,Math.abs(s));for(let i=0;i<d.length;i++)d[i]*=.9/(pk||1);
  if(!m.l){const n=Math.min(300,d.length);for(let i=0;i<n;i++)d[d.length-1-i]*=i/n}
  if(g&&!(S.mx&&(kind==='d'?x===0||x===14:BASS.test(id))))squash(d);
  const z=g?3:1,ab=new AudioBuffer({length:d.length*z,numberOfChannels:1,sampleRate:SR*z}),c=ab.getChannelData(0);
  for(let i=0;i<c.length;i++)c[i]=d[i/z|0];   // held samples = no smoothing, like the hardware
  b={ab,f:m.f,l:m.l&&m.l.map(s=>s/SR)};cache.set(k,b);return b}
const isD=i=>i===7;

// everything after the mix. Polished songs get a mastering chain; older ones keep the raw 10-bit output.
const fx=(cx,[t,f,q,db])=>{const b=cx.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;if(db)b.gain.value=db;return b},gn=(cx,v)=>{const g=cx.createGain();g.gain.value=v;return g};
const curve=(n,f)=>{const c=new Float32Array(n);for(let i=0;i<n;i++)c[i]=f(i/(n-1)*2-1);return c};
const soft=(cx,clean,top)=>{const i=gn(cx,.25),w=cx.createWaveShaper(),g=top-clean;w.curve=curve(8193,x=>{const v=Math.abs(x)*4;return Math.sign(x)*(v<clean?v:clean+g*Math.tanh((v-clean)/g))});w.oversample='2x';i.connect(w);return[i,w]};
function chain(cx,m,live){let o=m;const put=n=>{o.connect(n);o=n},comp=(t,k,a,e,kn)=>{const c=cx.createDynamicsCompressor();c.threshold.value=t;c.ratio.value=k;c.attack.value=a;c.release.value=e;if(kn!==undefined)c.knee.value=kn;put(c)};
  if(S.spk)for(const e of[['highpass',320,.7],['peaking',1500,.9,5],['lowpass',6200,.8]])put(fx(cx,e));
  if(S.mx){for(const e of[['highpass',28,.7],['lowshelf',105,.7,1.5],['peaking',900,.55,-3.5],['peaking',4200,.8,2.5],['highshelf',7500,.7,7.5]])put(fx(cx,e));
    comp(-15,1.5,.035,.18,12);const[i,w]=soft(cx,.75,1.5);o.connect(i);o=w;
    if(live){put(gn(cx,1.2));comp(-5,16,.003,.09,3);put(gn(cx,.84))}}
  else{comp(-12,5,.004,.16);if(S.grit){const w=cx.createWaveShaper();w.curve=curve(16385,x=>R(x*512)/512);put(w)}}
  const out=cx.createGain();put(out);out.connect(cx.destination);return out}
const BASS=/^(upright|fretless|slap|chipB)$/;
const role=i=>{const id=S.tracks[i].i;return i===7?'dr':BASS.test(id)?'ba':S.ld?.some(e=>e.t===i)?'ld':/^(glock|mbox|kalimba|toy)$/.test(id)?'sp':/^(warm|strings|choir)$/.test(id)?'pd':i===1||/^(epiano|felt|organ|accord|nylon|uke|harp|banjo|koto|pizz)$/.test(id)?'cm':'ct'};
// eq, level, chorus, reverb and tempo echo for each job in the band
const DESK={
 ba:{q:[['highpass',34,.7],['peaking',85,1,3],['peaking',380,.9,-4],['peaking',1700,1,3]],g:.84,c:0,v:.1,d:0},
 dr:{q:[['highpass',32,.7],['peaking',62,1,1],['peaking',380,1,-3],['highshelf',7500,.7,2.5]],g:1.32,c:0,v:.4,d:0},
 ld:{q:[['highpass',170,.7],['peaking',430,1,-1.5],['peaking',2700,.8,3],['highshelf',9000,.7,2]],g:1,c:.07,v:.75,d:.035},
 ct:{q:[['highpass',220,.7],['peaking',500,1,-2.5],['highshelf',8000,.7,1.5]],g:1,c:.3,v:1,d:.02},
 cm:{q:[['highpass',190,.7],['peaking',380,.9,-3],['highshelf',7000,.7,1.5]],g:.92,c:.34,v:.8,d:0},
 pd:{q:[['highpass',250,.7],['peaking',2600,.8,-2]],g:.85,c:.6,v:1,d:0},
 sp:{q:[['highpass',450,.7],['highshelf',8000,.7,1.5]],g:1.15,c:.22,v:1,d:.06}};
const MK={v:1,d:1,c:1},WET=[.2,.085,.075];const irs={};function room(cx,mx){const k=cx.sampleRate+'_'+mx;if(irs[k])return irs[k];const sr=cx.sampleRate,n=R((mx?1.7:.9)*sr),pre=mx?R(.018*sr):0,ir=new AudioBuffer({length:n,numberOfChannels:2,sampleRate:sr}),q=rngOf(5);
  for(let c=0;c<2;c++){const a=ir.getChannelData(c);let l=0;for(let i=pre;i<n;i++){const t=(i-pre)/sr;l+=(mx?Math.max(.08,.55-t*.5):.35)*((q()*2-1)-l);a[i]=l*Math.exp(-t/(mx?.27:.2))*(mx?.34:.5)}
    if(mx)for(const[ms,v]of[[23,.5],[31,.4],[43,.34],[57,.25],[71,.2]])a[R((ms+c*3.7)/1000*sr)]+=v*.5*(c?-1:1)}
  return irs[k]=ir}
function graph(cx,raw){
  const m=gn(cx,.7),ec=gn(cx,1),g={cx,m,t:[],live:new Set(),mx:!!S.mx,dk:[]};
  if(raw)m.connect(cx.destination);else g.out=chain(cx,m,1);
  g.sg=gn(cx,1);g.sf=fx(cx,['lowpass',20000,.6]);g.sf.connect(g.sg);g.sg.connect(m);
  const cv=cx.createConvolver();cv.normalize=!S.mx;cv.buffer=room(cx,S.mx?1:0);
  if(!S.mx){const dl=cx.createDelay(1),fb=gn(cx,.3),lp=fx(cx,['lowpass',3200,1]);dl.delayTime.value=.19;ec.connect(cv);cv.connect(m);ec.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);const w=gn(cx,.45);lp.connect(w);w.connect(m);
    for(let i=0;i<8;i++){const a=cx.createGain(),p=cx.createStereoPanner(),e=cx.createGain();a.connect(p);p.connect(isD(i)?g.sg:g.sf);p.connect(e);e.connect(ec);g.t.push({a,p,e})}mix(g);return g}
  const hp=fx(cx,['highpass',480,.7]),wet=g.wet=gn(cx,WET[1]*MK.v);ec.connect(hp);hp.connect(cv);cv.connect(wet);wet.connect(g.sg);
  // chorus: two drifting copies, hard left and right
  const ch=gn(cx,1);for(const[ms,hz,pn]of[[11,.31,-1],[17,.43,1]]){const d=cx.createDelay(.1),o=cx.createOscillator(),k=gn(cx,.0013),p=cx.createStereoPanner();d.delayTime.value=ms/1000;o.frequency.value=hz;o.connect(k);k.connect(d.delayTime);o.start();p.pan.value=pn;ch.connect(d);d.connect(p);p.connect(g.sf)}
  // ping-pong echo in time with the song
  g.dy=gn(cx,1);const dh=fx(cx,['bandpass',1300,.45]),L=cx.createDelay(2),Rt=cx.createDelay(2),f1=gn(cx,.3),f2=gn(cx,.3),pl=cx.createStereoPanner(),pr=cx.createStereoPanner();pl.pan.value=-.75;pr.pan.value=.75;g.dly=[L,Rt];g.dy.connect(dh);dh.connect(L);L.connect(pl);L.connect(f1);f1.connect(Rt);Rt.connect(pr);Rt.connect(f2);f2.connect(L);pl.connect(g.sg);pr.connect(g.sg);
  for(let i=0;i<8;i++){const ro=role(i),D=DESK[ro],a=cx.createGain(),p=cx.createStereoPanner(),e=cx.createGain(),duck=gn(cx,1);let o=a;for(const q of D.q){const b=fx(cx,q);o.connect(b);o=b}
    if(ro==='ba'||ro==='dr'){const[i,w]=ro==='ba'?soft(cx,.35,.9):soft(cx,.7,1.3);o.connect(i);o=w}
    o.connect(duck);duck.connect(p);p.connect(ro==='dr'?g.sg:g.sf);p.connect(e);e.connect(ec);if(D.c){const c=gn(cx,D.c*MK.c);duck.connect(c);c.connect(ch)}if(D.d){const d=gn(cx,D.d*MK.d);duck.connect(d);d.connect(g.dy)}
    if(ro==='ba')g.dk.push([duck.gain,.62]);if(ro==='pd'||ro==='cm'||ro==='ct')g.dk.push([duck.gain,.84]);g.t.push({a,p,e,ro,D})}
  mix(g);return g}
function mix(g){if(!g)return;const solo=S.tracks.some(t=>t.s);S.tracks.forEach((t,i)=>{const x=g.t[i];x.a.gain.value=t.m||(solo&&!t.s)?0:(t.v/100)**1.5*1.25*(x.D?.g||1);x.p.pan.value=t.p/100*(x.ro==='dr'?.3:1);x.e.gain.value=(t.e/100)**1.4*.9*(x.D?.v||1)});g.dly?.forEach(d=>d.delayTime.value=Math.min(1.9,45/S.bpm))}
const DPAN=[0,.04,-.2,.28,.3,-.38,-.3,-.42,.36,.45,.06,-.1,.36,.2,-.15,.04],HORN=/^(brass|mtpt|horn|bassoon)$/;
// dur null = held key; returns a stopper
// voice: {a: how much it sings 0-1, from: pitch to slide from}
function sound(g,ti,p,v,t,dur,ins,voice){
  const tr=S.tracks[ti],cx=g.cx,s=cx.createBufferSource(),a=cx.createGain();
  if(isD(ti)&&!ins){const b=buf('d',tr.i,p);s.buffer=b.ab;a.gain.value=v*DG[p]*1.3;
    if(g.mx){const f=fx(cx,['lowpass',Math.min(18000,2500+v*17000),.5]),q=cx.createStereoPanner();q.pan.value=DPAN[p]||0;s.playbackRate.value=1+((R(t*97)+p)%7-3)*.004;s.connect(f);f.connect(a);a.connect(q);q.connect(g.t[ti].a);
      if(p===0&&!tr.m)for(const[d,to]of g.dk){d.setTargetAtTime(to,t,.004);d.setTargetAtTime(1,t+.045,.065)}}
    else{s.connect(a);a.connect(g.t[ti].a)}s.start(t);g.live.add(s);s.onended=()=>g.live.delete(s);return()=>{}}
  const id=ins||tr.i,it=I[id],root=cl(R(p/12)*12,24,96),b=buf('i',id,root,it.vow?(p*7+R(t*3))%4:0),rate=440*2**((p-69)/12)/b.f,pk=v*it.g*(g.mx?1+cl((p-72)*.006,-.1,.12):1),at=it.a||.002,ld=g.mx&&!ins&&g.t[ti].ro==='ld';if(g.mx&&dur!==null)t=Math.max(0,t+((ti*31+p*7+R(t*50))%11-5)*.0006+(voice?.quick?-.006:ld?.004:0));
  s.buffer=b.ab;s.playbackRate.value=rate;
  if(b.l){s.loop=true;s.loopStart=b.l[0];s.loopEnd=b.l[1]}
  const sing=voice&&it.vib&&dur!==null?voice.a:0,quick=sing&&voice.quick,feel=.55+v*.6;
  if(sing&&voice.from&&Math.abs(voice.from-p)<8){s.playbackRate.setValueAtTime(rate*2**((voice.from-p)/12*.8),t);s.playbackRate.exponentialRampToValueAtTime(rate,t+(quick?.032:Math.min(.075,dur*.35)*(.5+sing*.5)))}
  else if(it.scoop){s.playbackRate.setValueAtTime(rate*it.scoop,t);s.playbackRate.linearRampToValueAtTime(rate,t+.06)}
  if(it.vib&&(dur===null||dur>(sing?.2:.3))){const vs=sing?Math.min(.16,dur*.3):.18,ve=sing?Math.max(vs+.12,dur*.75):.5;const o=cx.createOscillator(),d=cx.createGain();o.frequency.value=it.vib[0];d.gain.setValueAtTime(0,t);d.gain.setValueAtTime(0,t+vs);d.gain.linearRampToValueAtTime(rate*it.vib[1]*(1+sing*1.5*feel),t+ve);o.connect(d);d.connect(s.playbackRate);o.start(t);s.addEventListener('ended',()=>{o.stop();d.disconnect()})}
  let head=a;if(it.trem){const q=cx.createGain(),o=cx.createOscillator(),d=cx.createGain();q.gain.value=.8;o.frequency.value=it.trem;d.gain.value=.2;o.connect(d);d.connect(q.gain);o.start(t);q.connect(a);head=q;s.addEventListener('ended',()=>o.stop())}
  if(g.mx){const f=fx(cx,['lowpass',SMOOTH.test(id)?1500+v*3800:cl(3000+v*13000,1000,18000),.5]);if(HORN.test(id)){const c=1500+v*6000;f.frequency.setValueAtTime(c*.35,t);f.frequency.linearRampToValueAtTime(c,t+.055);if(sing&&dur>.3){f.frequency.linearRampToValueAtTime(c*(1+sing*.35),t+dur*.6);f.frequency.linearRampToValueAtTime(c*.7,t+dur)}else f.frequency.setTargetAtTime(c*.72,t+.07,.18)}
    s.connect(f);if(sing){s.disconnect();const lv=gn(cx,1-sing*.24);s.connect(lv);lv.connect(f);const q=fx(cx,['peaking',800,1.4,1+sing*4*feel]),e=quick?Math.max(.07,dur*.3):Math.max(.12,dur*.5);q.frequency.setValueAtTime(760,t);q.frequency.linearRampToValueAtTime(1750,t+e);q.frequency.linearRampToValueAtTime(1150,t+Math.max(e+.05,dur));f.connect(q);q.connect(head)}else f.connect(head)}else s.connect(head);
  a.connect(ins?g.m:g.t[ti].a);const grow=g.mx&&b.l&&dur>(sing?.3:.5);
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(grow?pk*(quick?.92:.8-sing*.12):pk,t+at);if(grow)a.gain.linearRampToValueAtTime(pk*(1.08+sing*.14),t+dur*(quick?.35:sing?.6:.8));if(grow&&sing)a.gain.linearRampToValueAtTime(pk*1.08,t+dur);
  if(ld&&dur>.42){const z=gn(cx,(.12+sing*.05)*MK.d);a.connect(z);z.connect(g.dy)}
  const off=e=>{const r=it.r;a.gain.cancelScheduledValues(e);a.gain.setValueAtTime(grow?pk*1.08:pk,Math.max(e,t+at));a.gain.setTargetAtTime(0,Math.max(e,t+at),r/3);s.stop(Math.max(e,t+at)+r*2.2)};
  s.start(t);g.live.add(s);s.addEventListener('ended',()=>{g.live.delete(s);a.disconnect()});
  if(dur!==null){off(t+dur);return()=>{}}
  return()=>off(cx.currentTime)}

/* ───────── Music theory helpers ───────── */
const NN=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const SC={maj:['Major',[0,2,4,5,7,9,11]],pent:['Pentatonic',[0,2,4,7,9]],lyd:['Lydian (dreamy)',[0,2,4,6,7,9,11]],mix:['Mixolydian (folky)',[0,2,4,5,7,9,10]],min:['Minor',[0,2,3,5,7,8,10]],dor:['Dorian (cool)',[0,2,3,5,7,9,10]],hm:['Harmonic minor',[0,2,3,5,7,8,11]],phr:['Phrygian',[0,1,3,5,7,8,10]],chr:['All notes',[0,1,2,3,4,5,6,7,8,9,10,11]]};
const Q={'':[0,4,7],m:[0,3,7],maj7:[0,4,7,11],'6':[0,4,7,9],dim7:[0,3,6,9],m7:[0,3,7,10],m6:[0,3,7,9],'7':[0,4,7,10],'9sus4':[0,5,7,10,14],
 '9':[0,4,7,10,14],maj9:[0,4,7,11,14],m9:[0,3,7,10,14],add9:[0,4,7,14],madd9:[0,3,7,14],'69':[0,4,7,9,14],sus2:[0,2,7],sus4:[0,5,7],'7sus4':[0,5,7,10],dim:[0,3,6],m7b5:[0,3,6,10],aug:[0,4,8],'7#5':[0,4,8,10],'7b9':[0,4,7,10,13],'13':[0,4,10,14,21],m11:[0,3,7,10,17],mmaj7:[0,3,7,11]};
const CH={I:[0,'maj7'],I6:[0,'6'],dim:[1,'dim7'],ii:[2,'m7'],II:[2,'7'],iii:[4,'m7'],III:[4,'7'],IV:[5,'maj7'],iv:[5,'m6'],Vs:[7,'9sus4'],V:[7,'7'],v:[7,'m7'],vi:[9,'m7'],VI:[9,'7'],bVII:[10,'maj7'],i:[0,'m7'],bIII:[3,'maj7'],bVI:[8,'maj7']};
// a chord is "offset from key:quality" plus "/bass offset"; the short names in CH are the older spelling
const ch=c=>{if(Object.hasOwn(CH,c))return CH[c];const m=/^(\d{1,2}):([^/]*)(?:\/(\d{1,2}))?$/.exec(c);return m&&Object.hasOwn(Q,m[2])?[+m[1]%12,m[2],m[3]===undefined?undefined:+m[3]%12]:null};
const norm=c=>{const[o,q,b]=ch(c);return o+':'+q+(b===undefined?'':'/'+b)};
const base=k=>k<=6?60+k:48+k,chName=(c,k)=>{const[o,q,b]=ch(c);return NN[(o+k)%12]+q+(b===undefined?'':'/'+NN[(b+k)%12])};
const degs=sc=>SC[sc==='chr'||sc==='pent'?'maj':sc][1];
const fits=sc=>{const D=degs(sc);return D.map((d,i)=>{const q=[2,4,6].map(j=>(D[(i+j)%7]-d+12)%12).join();return d+':'+({'4,7,11':'maj7','4,7,10':'7','3,7,10':'m7','3,6,10':'m7b5','3,7,11':'mmaj7','4,8,11':'aug','3,6,9':'dim7'}[q]||'')})};
const chPcs=(c,k)=>{const[o,q]=ch(c);return Q[q].map(i=>(i+o+k)%12)};
const near=(pc,c)=>{let p=pc%12;while(p<c-6)p+=12;return p};
const voic=(c,k,ctr)=>{let q=chPcs(c,k);if(q.length>4)q=q.slice(1);q=q.map(p=>near(p,ctr)).sort((a,b)=>a-b);if(q.length<4)q.push(q[0]+12);return q};
const spb=s=>s.meter*4;
const scalePcs=s=>SC[s.scale][1].map(i=>(i+s.key)%12);
const STY={strum:'Boom-chick strum',bossa:'Bossa strum',roll:'Rolling arpeggio',hold:'Long held chords',guide:'Two-note glow',root5:'Bouncy bass',walk:'Walking bass',bossab:'Bossa bass',funkb:'Funky octave bass',pulse:'Heartbeat bass',stab:'Funky chord stabs',punch:'Brass punches',arp16:'Fast sparkle arpeggio',mel:'Melody idea',twink:'High twinkles'},
 DST={shuf:'Brush shuffle',bosd:'Bossa beat',light:'Light taps',wal:'Waltz taps',funk:'Game show funk',snap:'Lounge snaps',tick:'Ticking clock',count:'Countdown build',droll:'Drumroll',march:'Marching band'};
function fillPart(sty,s,part,r,ctr){const B=spb(s),W=s.meter===3,nb=part.c.length,o=[],N=(b,st,p,l,v=.75)=>st<B&&o.push([b*B+st,p,l,+(v+(r()-.5)*.1).toFixed(2)]);
  if(sty==='mel')return melody(s,part,r,ctr||76);
  part.c.forEach((c,b)=>{const v=voic(c,s.key,ctr||62),bs=x=>near((x[2]??x[0])+s.key,40),C=ch(c),q5=Q[C[1]],rt=bs(C),fi=C[2]!==undefined?rt:rt+(q5.includes(7)?7:q5.includes(8)?8:q5.includes(6)?6:7),nx=bs(ch(part.c[(b+1)%nb])),turn=b===nb-1||b%4===3;
    const hit=(st,l,vl)=>v.forEach(p=>N(b,st,p,l,vl));
    if(sty==='strum')(W?[[4,2,.62],[8,2,.56]]:[[4,2,.66],[10,1,.42],[12,2,.62],[14,1,.4]]).forEach(a=>hit(...a));
    if(sty==='bossa')(W?[[0,3,.6],[6,2,.55],[10,2,.5]]:b%2?[[2,3,.58],[6,2,.55],[12,4,.6]]:[[0,2,.6],[6,3,.6],[12,3,.55]]).forEach(a=>hit(...a));
    if(sty==='hold')hit(0,B,.5);
    if(sty==='roll')for(let i=0;i<B/2;i++)N(b,i*2,v[[0,1,2,3,2,1,2,1][i]],3,i%4?.5:.64);
    if(sty==='guide'){N(b,0,near(chPcs(c,s.key)[1],ctr||69),B,.5);N(b,0,near(chPcs(c,s.key)[3]??chPcs(c,s.key)[0],ctr||69),B,.45)}
    if(sty==='stab')[[2,1,.5],[5,1,.62],[8,2,.62],[13,1,.52]].forEach(a=>hit(...a));
    if(sty==='punch')(b%2?[[10,1,.62],[12,3,.72]]:[[0,1,.72],[3,2,.66]]).forEach(a=>hit(...a));
    if(sty==='arp16')for(let i=0;i<B;i++)N(b,i,v[[0,1,2,3,2,1][i%6]],1,i%4?.42:.58);
    if(sty==='pulse')for(let i=0;i<B;i+=2)N(b,i,rt,1,i%4?.55:.8);
    if(sty==='funkb')[[0,rt,2,.9],[3,rt+12,1,.68],[6,rt,2,.8],[10,rt+12,1,.68],[12,fi,2,.76],[14,nx>rt?nx-1:nx+1,2,.72]].forEach(a=>N(b,...a));
    if(sty==='root5'){N(b,0,rt,W?7:5,.85);if(!W){N(b,8,fi,4,.75);N(b,14,b%2?rt:fi,2,.55)}}
    if(sty==='bossab'){N(b,0,rt,5,.85);if(W)N(b,8,fi,4,.7);else{N(b,6,fi,2,.62);N(b,8,fi,5,.78);N(b,14,nx,2,.6)}}
    if(sty==='walk'){const q=chPcs(c,s.key);[rt,near(q[1],rt+4),fi,nx>fi?nx-1:nx+1].filter((_,i)=>i<s.meter||0).forEach((p,i)=>N(b,i*4,i===s.meter-1?(nx>fi?nx-1:nx+1):p,4,.78))}
    if(sty==='twink')(W?[[4,2],[10,2]]:b%2?[[6,2],[10,2],[12,3]]:[[10,2],[14,2]]).forEach(([st,l],i)=>N(b,st,v[(i*2+b)%4]+24,l,.5));
    const D=(st,p,vl)=>{if(st<B)N(b,st,p,1,vl)};
    if(sty==='shuf'){D(0,0,.8);D(4,1,.55);if(!W){D(8,0,.62);D(12,1,.6)}else D(8,1,.5);for(let i=0;i<B;i+=2)D(i,3,i%4?.38:.6);if(turn)D(B-2,6,.5)}
    if(sty==='bosd'){D(0,0,.7);D(6,0,.42);D(8,0,.62);D(14,0,.4);(b%2?[2,6,12]:[0,6,12]).forEach(i=>D(i,2,.55));for(let i=0;i<B;i+=2)D(i,5,i%4?.55:.38);if(turn){D(10,7,.45);D(12,8,.5)}}
    if(sty==='light'){D(0,0,.5);D(B-4,2,.4);for(let i=2;i<B;i+=4)D(i,5,.42);if(b%4===0)D(0,9,.4)}
    if(sty==='funk'){[0,6,10].forEach(i=>D(i,0,i?.62:.85));D(4,1,.7);if(!turn)D(12,1,.72);D(4,10,.35);for(let i=0;i<B;i+=2)D(i,3,i%4?.62:.42);D(7,3,.25);D(15,3,.25);[2,3,8,11].forEach(i=>D(i,12,.4));if(b===0)D(0,14,.5);if(turn)[[12,15,.6],[13,15,.5],[14,7,.7],[15,8,.75]].forEach(a=>D(...a))}
    if(sty==='snap'){D(0,0,.55);D(10,0,.4);D(4,13,.6);D(12,13,.65);[0,4,6,8,12,14].forEach(i=>D(i,3,i%4?.3:.42));if(turn)D(14,1,.4)}
    if(sty==='tick'){for(let i=0;i<B;i+=4)D(i,i%8?2:6,i%8?.5:.6);for(let i=2;i<B;i+=4)D(i,5,.22);D(0,0,.5);if(turn){D(B-2,8,.5);D(B-1,8,.4)}}
    if(sty==='count'){const f=b/nb,g=f<.33?4:f<.66?2:1;for(let i=0;i<B;i+=g)D(i,i%4?2:6,(i%4?.35:.6)+f*.2);for(let i=0;i<B;i+=4)D(i,0,.6+f*.25);if(b===nb-1)for(let i=0;i<B;i++)D(i,15,.35+i/B*.5)}
    if(sty==='march'){D(0,0,.8);D(8,0,.65);[4,12].forEach(i=>D(i,1,.6));[2,6,7,10,14,15].forEach(i=>D(i,15,i%4===2?.42:.3));if(b%4===0)D(0,14,.45);if(turn)[8,9,10,11,13].forEach(i=>D(i,15,.3+i*.025))}
    if(sty==='droll'){for(let i=0;i<B;i++)D(i,15,.2+(b*B+i)/(nb*B)*.65);D(0,8,.6);if(b===nb-1)D(B-1,1,.8)}
    if(sty==='wal'){D(0,0,.6);for(let i=4;i<B;i+=4)D(i,2,.42);D(B-2,5,.4)}});
  return o}
const R4=[[[0,3],[3,3],[6,6],[12,2],[14,2]],[[0,6],[8,2],[10,6]],[[2,2],[4,2],[6,4],[10,2],[12,4]],[[0,4],[4,2],[6,2],[8,6]],[[0,2],[2,2],[4,4],[10,2],[12,3]],[[0,7],[8,2],[10,2],[12,4]]],
 R3=[[[0,4],[4,2],[6,2],[8,4]],[[0,6],[6,2],[8,4]],[[2,2],[4,4],[8,2],[10,2]],[[0,3],[3,3],[6,2],[8,4]]];
function melody(s,part,r,ctr){const W=s.meter===3,L=W?R3:R4,pk=a=>a[r()*a.length|0],r1=pk(L),r2=pk(L),end=W?[[0,2],[2,2],[4,7]]:pk([[[0,4],[4,2],[6,2],[8,7]],[[0,3],[3,3],[6,9]]]);
  let pcs=(s.scale==='chr'?SC.maj:SC[s.scale])[1].map(i=>(i+s.key)%12),lad=[];for(let p=ctr-10;p<=ctr+12;p++)if(pcs.includes(p%12))lad.push(p);
  const con=[0,1,2,3,4].map(()=>pk([-2,-1,-1,1,1,2])),B=spb(s),o=[];let i=lad.findIndex(p=>p>=ctr);
  part.c.forEach((c,b)=>{const q=chPcs(c,s.key),last=b===part.c.length-1,rh=last||b%4===3?end:b%4===1?r2:r1;
    rh.forEach(([st,l],j)=>{const step=b%2===0?con[j%5]:pk([-2,-1,-1,1,1]);if(b||j)i=cl(i+step,1,lad.length-2);if(i<3)i+=2;if(i>lad.length-4)i-=2;
      let p=lad[i];if(st%8===0||l>3||((last||b%4===3)&&j===rh.length-1)){let bst=99;for(let x=ctr-10;x<=ctr+12;x++)if(q.includes(x%12)&&Math.abs(x-p)<bst){bst=Math.abs(x-p);p=x}let d=99;lad.forEach((y,n)=>{if(Math.abs(y-p)<d){d=Math.abs(y-p);i=n}})}
      o.push([b*B+st,p,l,+(.78+r()*.12-(st%4?.08:0)).toFixed(2)])})});
  return o}
const T=(i,v,p,e)=>({i,v,p,e,m:0,s:0}),emptyPart=c=>({c:c||['I','vi','ii','V'],n:Array.from({length:8},()=>[])});
const uid=()=>'s'+Date.now().toString(36)+(Math.random()*1e6|0).toString(36);
function fresh(o){return{v:1,id:uid(),name:'New song',key:0,scale:'maj',bpm:104,swing:58,meter:4,hour:10,grit:1,spk:0,mx:1,
  tracks:[T('ocarina',80,0,35),T('nylon',72,-22,18),T('upright',82,0,5),T('mbox',62,30,55),T('warm',50,0,30),T('clar',74,14,30),T('kalimba',70,-32,35),T('brush',66,8,12)],
  parts:[emptyPart(),emptyPart(['IV','iv','iii','Vs']),emptyPart(['ii','V','I','vi']),emptyPart(['I6','dim','ii','V'])],order:[0],...o}}
function demo(){const s=fresh({name:'Lily pad afternoon',bpm:98,swing:60,hour:16,order:[0,0,1,0]}),r=rngOf(4),[a,b]=s.parts,n=l=>l.map(([x,p,d])=>[x,p,d,x%4?.76:.86]);
  a.n[0]=n([[0,76,3],[3,79,3],[6,83,5],[12,79,2],[14,76,2],[16,81,6],[24,79,2],[26,76,5],[32,77,3],[35,81,3],[38,84,5],[44,81,2],[46,77,2],[48,79,5],[54,74,2],[56,76,2],[58,74,5]]);
  b.n[5]=n([[0,72,6],[8,69,2],[10,67,2],[12,69,4],[16,68,6],[24,65,2],[26,62,2],[28,65,4],[32,67,6],[40,64,2],[42,62,2],[44,59,4],[48,62,3],[51,65,3],[54,69,2],[56,67,8]]);
  for(const p of[a,b]){p.n[1]=fillPart('strum',s,p,r);p.n[2]=fillPart('root5',s,p,r);p.n[7]=fillPart('shuf',s,p,r)}
  a.n[3]=fillPart('twink',s,a,r);b.n[4]=fillPart('guide',s,b,r);b.n[6]=fillPart('roll',s,b,r,69);return s}
const MOOD=[
 {h:[5,9],bpm:[86,98],sw:60,mt:[4,4,3],lead:'ocarina flute clar',comp:'nylon felt harp',cs:'strum roll',bs:'root5',dr:'light',A:[['I','vi','ii','V'],['I','iii','IV','Vs']],w:'morning'},
 {h:[9,17],bpm:[104,122],sw:61,mt:[4],lead:'whistle melod marimba critter ocarina',comp:'uke nylon accord',cs:'strum',bs:'root5 walk',dr:'shuf',A:[['I6','dim','ii','V'],['I','VI','ii','V'],['I','iii','IV','V']],w:'afternoon'},
 {h:[17,22],bpm:[96,112],sw:51,mt:[4],lead:'vibes flute clar critter',comp:'nylon epiano',cs:'bossa',bs:'bossab',dr:'bosd',A:[['I','II','ii','V'],['IV','iii','ii','I'],['ii','V','I','VI']],w:'evening'},
 {h:[22,29],bpm:[64,78],sw:59,mt:[4,3],lead:'mbox vibes epiano ocarina',comp:'felt epiano harp',cs:'roll hold',bs:'root5',dr:'light',A:[['I','bVII','IV','iv'],['IV','iv','iii','vi']],w:'late night'},
 {h:[99,99],bpm:[118,156],sw:54,mt:[4],lead:'xylo mtpt brass marimba pulseL',comp:'epiano organ',cs:'stab',bs:'funkb',dr:'funk',A:[['I','VI','ii','7:13'],['0:9','5:9','2:9','7:9'],['IV','V','iii','VI'],['I','III','vi','IV']],w:'game show'}],
 BP=[['IV','iv','iii','Vs'],['IV','III','vi','II'],['ii','iii','IV','V'],['bVI','bVII','I','V']];
// ── reading typed chords: names (Dm7, Bb/D) or numerals (ii V I)
const ROM=['I','II','III','IV','V','VI','VII'],LET={C:0,D:2,E:4,F:5,G:7,A:9,B:11},acc=a=>/[#♯]/.test(a)?1:a?-1:0;
function qual(q){q=q.replace(/[()\s]/g,'').replace(/♭/g,'b').replace(/♯/g,'#').replace(/^(Δ7?|M7|Maj7|major7|ma7|j7)/,'maj7').replace(/^(M9|Maj9|ma9)/,'maj9').replace(/^(maj|M|Maj|major)$/,'').replace(/^(-|min|mi(?!n))/,'m').replace(/^(°|o)(7?)$/,'dim$2').replace(/^ø7?$|^m7-5$|^h7?$/,'m7b5').replace(/^\+$/,'aug').replace(/^\+7$|^7\+$|^aug7$/,'7#5').replace(/^sus$/,'sus4').replace(/^7sus$/,'7sus4').replace(/^(9sus|11)$/,'9sus4').replace(/^6\/9$/,'69').replace(/^2$|^add2$/,'add9').replace(/^mM7$|^m\/?maj7$|^mΔ7?$/,'mmaj7').replace(/^m13$/,'m11').replace(/^maj1[13].*$/,'maj9').replace(/^m69$/,'m6');return Object.hasOwn(Q,q)?q:null}
function parse(txt){const out=[];for(const t of txt.split(/[\s,|→>–—]+|-(?=[b♭#♯]?[A-GIViv])/)){if(!t||t==='-')continue;let m,q;
  if(m=/^([b♭#♯]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(?![a-zA-Z]*[VI])(.*)$/.exec(t)){const low=m[2]===m[2].toLowerCase();let x=m[3];q=qual(x);
    if(q!==null&&low&&!/^(m|dim|sus|aug)/.test(q))q=q===''?'m':q==='7'&&/^7/.test(x)?'m7':q==='maj7'?'mmaj7':q==='add9'?'madd9':Object.hasOwn(Q,'m'+q)?'m'+q:q;
    if(q===null){out.bad=t;return out}out.push({d:ROM.indexOf(m[2].toUpperCase()),a:m[1]?acc(m[1]):null,q});continue}
  if(m=/^([A-G]|[ac-g])([#♯b♭]?)(.*?)(?:\/([A-Ga-g])([#♯b♭]?))?$/.exec(t)){q=qual(m[3]);if(q!==null){out.push({r:(LET[m[1].toUpperCase()]+acc(m[2])+12)%12,q,b:m[4]?(LET[m[4].toUpperCase()]+acc(m[5])+12)%12:undefined});continue}}
  out.bad=t;return out}return out}
const place=(t,k,sc)=>{const o=t.r!==undefined?(t.r-k+12)%12:t.a!==null?(SC.maj[1][t.d]+t.a+12)%12:degs(sc)[t.d];return o+':'+t.q+(t.b!==undefined&&t.b!==t.r?'/'+(t.b-k+12)%12:'')};
// best-fitting key for typed chord names
function guess(tk,ks,scs){let best=-1e9,w=[0,'maj'];for(const k of ks)for(const sc of scs){const P=SC[sc][1].map(i=>(i+k)%12);let v=0;tk.forEach((t,i)=>{for(const x of Q[t.q])v+=P.includes((x+t.r)%12)?1:-1.5;const mi=/^m(?!aj)/.test(t.q);if(t.r===k){v+=.5;if(i===0)v+=mi===!P.includes((k+4)%12)?1.5:-1;if(i===tk.length-1)v+=.8}if(t.r===(k+7)%12&&/^(7|9|13)/.test(t.q))v+=1.2});if(v>best){best=v;w=[k,sc]}}return w}
const PROG={maj:null,pent:null,hm:[['0:m','8:7','7:7','0:m'],['0:m','5:m6','2:7','7:7'],['0:m','11:dim7','0:m','7:7']],phr:[['0:m','1:maj7','0:m','1:maj7'],['0:m','10:m7','1:maj7','0:m']],lyd:[['I','2:','iii','2:'],['I','2:','vi','V'],['I','2:','I','iii']],mix:[['I','bVII','IV','I'],['I','v','bVII','IV'],['I','IV','bVII','I']],min:[['i','bVI','bIII','bVII'],['i','5:m7','v','bVI'],['i','bVII','bVI','7:7'],['5:m7','bVII','bIII','bVI']],dor:[['i','5:7','i','5:7'],['i','2:m7','bIII','5:7'],['i','bVII','5:7','i']]};
const NAMED=[['Cozy classic','Imaj7 vi7 ii7 V7'],['Sunny pop','I V vi IV'],['Royal road','IVmaj7 V7 iii7 vi7'],['Bossa stroll','Imaj7 II7 ii7 V7'],['Bittersweet','IVmaj7 ivm6 iii7 vi7'],['Village walk','I6 #Idim7 ii7 V7'],['Rainy minor','i bVI bIII bVII'],['Moonlit minor','i7 ivm7 vm7 bVImaj7'],['Stepping down, 8 chords','I V vi iii IV I IV V'],['Around the circle, 8 chords','iii7 vi7 ii7 V7 Imaj7 IVmaj7 ii7 V7'],['Long afternoon, 8 chords','Imaj7 vi7 ii7 V7 iii7 VI7 ii7 V9sus4']];
const RC0={mood:'',key:'',scale:'',bpm:'',meter:'',form:'AABA',len:'4',keep:false,c:['','','','']};
const form=t=>[...t.toUpperCase()].filter(x=>'ABCD'.includes(x)).map(x=>'ABCD'.indexOf(x)).slice(0,32);
function plan(q){const o=form(q.form),order=o.length?o:[0,0,1,0],used=[...new Set(order)].sort(),tk=q.c.map((t,i)=>used.includes(i)?parse(t):[]),nm=tk.flat().filter(t=>t.r!==undefined);
  let key=q.key===''?null:+q.key,scale=q.scale||null;if(nm.length&&(key===null||!scale)){const g=guess(nm,key===null?[...Array(12).keys()]:[key],scale?[scale]:['maj','min']);key=g[0];scale=g[1]}
  return{order,used,tk,key,scale,named:nm.length>0}}
const pad4=c=>{const o=c.slice(0,8);if(o.length&&o.length<4){const b=o.slice();while(o.length<4)o.push(...b)}return o};
function write(h,seed,q=RC0){const r=rngOf(seed),pk=a=>{a=typeof a==='string'?a.split(' '):a;return a[r()*a.length|0]},M=q.mood!==''?MOOD[+q.mood]:MOOD.find(m=>(h>=m.h[0]&&h<m.h[1])||(h+24<m.h[1]&&h+24>=m.h[0])),X=plan(q);
  const scale=X.scale||(X.tk.some(t=>t.length)?'maj':pk(M===MOOD[3]?'maj maj min dor':M===MOOD[2]?'maj maj maj dor':'maj maj maj pent'));
  const s=fresh({name:pk(['Pond','Orchard','Lantern','Bakery','Clover','Harbor','Acorn','Rainy','Porch','Market'])+' '+M.w+(q.mood===''?', '+hrs(h):''),key:X.key??pk([0,2,3,5,7,8,10]),scale,bpm:q.bpm?cl(R(+q.bpm),50,180):R(M.bpm[0]+r()*(M.bpm[1]-M.bpm[0])),swing:M.sw,meter:+q.meter||pk(M.mt),hour:h,grit:S.grit,spk:S.spk,order:X.order,set:S.set});
  if(M===MOOD[4])s.set='tv';
  const W=s.meter===3,l=pk(M.lead);let l2=pk('flute clar vibes whistle melod epiano critter');if(l2===l)l2='horn';
  if(q.keep)s.tracks=clone(S.tracks);else{s.tracks[0].i=l;s.tracks[5].i=l2;s.tracks[1].i=pk(M.comp);s.tracks[3].i=pk('mbox glock kalimba');s.tracks[4].i=pk('warm strings choir');s.tracks[6].i=pk('kalimba harp marimba')}
  if(M===MOOD[4]&&!q.keep){s.tracks[2].i='slap';s.tracks[7].i='snap';s.tracks[4].i='brass';s.tracks[5].i=l==='xylo'?'mtpt':'xylo'}
  const pool=PROG[scale],any=x=>pool?pk(pool):x%2?pk(BP):pk(M.A);let prev='';
  const cs=pk(M.cs),bs=pk(M.bs),dr=W?'wal':M.dr;
  X.used.forEach(x=>{const p=s.parts[x];if(X.tk[x].length)p.c=pad4(X.tk[x].map(t=>place(t,s.key,scale)));else{let c;for(let i=0;i<6;i++){c=any(x).slice();if(q.len==='8')c=c.concat(any(x+1));if(c.join()!==prev)break}prev=c.join();p.c=c}
    const alt=x%2;(s.ld||=[]).push({p:x,t:alt?5:0,d:[],x:[]});p.n[alt?5:0]=fillPart('mel',s,p,r);p.n[1]=fillPart(cs,s,p,r);p.n[2]=fillPart(bs,s,p,r);p.n[7]=fillPart(dr,s,p,r);if(!alt)p.n[3]=fillPart('twink',s,p,r);if(x)p.n[4]=fillPart('guide',s,p,r);if(alt&&cs!=='roll')p.n[6]=fillPart('roll',s,p,r,69)});
  return s}
/* ───────── Game show soundtrack ─────────
   Written out as note:length in sixteenths ("-" rests). "@name" uses a pattern, "=0" copies track 0, "^0" harmonises under it.
   Every cue grows from one five-note hook: C E G C B. */
// n name, d use, i instruments for tracks 0-7, v track volumes, o loop order, f full-song form (see secs), p parts
const CUES=[
{n:'Welcome to the Show!',d:'Main theme',bpm:148,sw:54,lf:['C','A crisp','B','A crisp'],i:'mtpt epiano slap glock brass flute horn snap',o:'CABA',v:{4:72,5:90,6:52},g:{0:65},
 f:['C hit fill','A off=3,6 hit solo crisp','A off=6 fill crisp','B','A hit off=6 fill crisp','D e=0 off=0,4 rise cut=4','B hit k=1','A hit k=1 e=2 fill crisp','A hit k=1 e=2 end crisp'],p:{
 A:['Cmaj7 A7 Dm7 G13 Cmaj7 A7 Dm7 G13',{0:'C5:2:58 E5:2:68 G5:2:80 C6:4:100 B5:6:84 | -:4 G5:2:56 A5:2:68 G5:2:60 E5:2:52 C#5:4:64 | D5:2:60 F5:2:70 A5:2:83 D6:4:100 C6:6:86 | -:4 A5:2:58 B5:2:72 A5:2:62 F5:2:54 D5:4:62 | C5:2:62 E5:2:72 G5:2:85 C6:4:100 B5:6:88 | E6:3:100 D6:1:68 C#6:2:86 B5:2:72 A5:4:80 -:4 | D6:3:95 C6:1:62 A5:2:80 G5:2:66 F5:4:72 -:4 | G5:2:74 -:2 A5:2:83 -:2 B5:2:92 -:2 D6:4:100',3:'=0',6:'E5:8 G5:8 | G5:8 E5:8 | F5:8 A5:8 | F5:8 B4:8 | E5:8 G5:8 | C#5:8 E5:8 | F5:8 D5:8 | D5:4 E5:4 F5:4 B5:4',1:'@stab',2:'@funkb',4:'@punch',7:'@funk'}],
 B:['Fmaj7 Fm6 Em7 A7 Dm7 G13 C6 G9sus4',{5:'A5:6 C6:2 E6:8 | D6:6 C6:2 Ab5:8 | G5:6 B5:2 D6:8 | C#6:6 B5:2 A5:4 G5:4 | F5:2 A5:2 D6:4 D6:2 E6:2 F6:4 | E6:4 D6:2 B5:6 -:4 | C5:2 E5:2 G5:2 C6:4 A5:6 | G5:2 A5:2 C6:2 D6:2 C6:2 D6:2 F6:4',3:'-:10 C6:1 A5:1 F5:1 A5:1 C6:2 | -:10 C6:1 Ab5:1 F5:1 Ab5:1 C6:2 | -:10 B5:1 G5:1 E5:1 G5:1 B5:2 | -:32 | -:12 D6:1 B5:1 G5:2 | -:32',6:'^5',1:'@stab',2:'@funkb',4:'@guide',7:'@funk'}],
 C:['C Abmaj7 Bb G13',{0:'C5:2 C5:1 C5:1 E5:2 G5:2 C6:8 | C6:2 Bb5:2 C6:2 Eb6:10 | D6:4 C6:2 D6:6 Bb5:4 | B5:2 -:2 D6:2 -:2 G6:8',4:'^0',2:'@root5',3:'-:8 C6:1 E6:1 G6:1 C6:1 E6:1 G6:1 C7:2 | -:48',7:'@droll'}],
 D:['Am7 Em7 Fmaj7 C/E Dm7 Em7 Fmaj7 G9sus4',{5:'C5:4 E5:4 G5:8 | B5:12 G5:4 | A5:4 C6:4 E6:8 | D6:4 C6:4 G5:8 | F5:4 A5:4 D6:8 | E6:4 D6:4 B5:8 | C6:4 D6:4 F6:4 E6:4 | D6:16',1:'@roll',2:'@root5',6:'@guide',3:'@twink',7:'@light'}]}},
{n:'Meet the Contestants',d:'Lobby and introductions',bpm:112,sw:62,i:'vibes epiano upright glock warm clar kalimba brush',o:'AB',g:{5:35},sh:[5],
 f:['C off=3 f e=0','A off=3,4','A fill','B','A','D e=0 fill','B','A e=2 end'],p:{
 A:['C6 Am7 Dm9 G13 C6 Am7 Dm9 G13',{0:'C5:3 E5:1 G5:4 C6:2 B5:6 | -:4 C6:2 B5:2 A5:2 G5:2 E5:4 | D5:3 F5:1 A5:4 E6:2 D6:6 | -:4 D6:2 C6:2 B5:2 A5:2 E5:4 | C5:3 E5:1 G5:4 C6:2 B5:6 | -:4 C6:2 D6:2 E6:4 C6:4 | F6:3 E6:1 D6:4 A5:2 C6:6 | B5:3 A5:1 G5:4 -:8',1:'@strum',2:'@walk',3:'-:112 | -:8 D6:2 E6:2 G6:4',4:'@guide',7:'@snap'}],
 B:['Fmaj7 Fm6 C6 A7 Dm9 G13 C6 G13',{5:'A5:6 G5:2 A5:4 C6:4 | Ab5:6 G5:2 Ab5:4 D5:4 | G5:6 E5:2 G5:4 C6:4 | B5:2 Bb5:2 A5:2 G5:2 E5:4 C#5:4 | D5:4 F5:2 A5:4 C6:2 E6:4 | D6:2 B5:2 A5:4 F5:2 E5:6 | C5:3 E5:1 G5:4 C6:2 B5:6 | -:4 A5:2 G5:2 D5:4 F5:4',1:'@strum',2:'@walk',4:'@guide',3:'@twink',7:'@snap'}],
 C:['C6 Am7 Dm9 G13',{1:'@strum',2:'@walk',7:'@snap'}],
 D:['Ebmaj7 Abmaj7 Dm9 G13',{0:'G5:2 Bb5:2 D6:4 Bb5:2 G5:2 F5:4 | C6:4 Eb6:2 C6:2 Bb5:2 G5:6 | A5:2 C6:2 E6:4 D6:2 A5:6 | F5:2 A5:2 B5:2 E6:6 -:4',1:'@hold',2:'@walk',4:'@guide',7:'@snap'}]}},
{n:'Pick a Category',d:'Choosing screen',bpm:120,sw:58,i:'marimba pizz upright glock clar flute epiano brush',o:'AAB',
 f:['A off=3,4 f','A','B','A','D e=0 rise','B hit','A','A k=1 e=2 end'],p:{
 A:['Fmaj7 G7 Em7 A7 Dm7 G7 Cmaj7 C7',{0:'F5:2 A5:2 C6:2 E6:4 D6:6 | -:4 G5:2 B5:2 D6:2 B5:2 F5:4 | E5:2 G5:2 B5:2 D6:4 C6:2 B5:4 | -:4 A5:2 C#6:2 E6:2 C#6:2 G5:4 | F5:2 -:2 A5:2 -:2 C6:2 -:2 A5:2 -:2 | F5:2 -:2 B5:2 -:2 D6:2 -:2 B5:2 -:2 | E6:3 D6:1 C6:2 B5:2 G5:4 E5:4 | G5:2 -:2 Bb5:2 -:2 E6:4 -:4',1:'@strum',2:'@root5',3:'-:112 | -:10 E6:1 G6:1 Bb6:4',4:'@guide',7:'@light'}],
 B:['Bbmaj7 A7 Dm7 G7 Bbmaj7 A7 Dm7 G7',{5:'D6:4 C6:2 Bb5:4 A5:2 F5:4 | E5:2 G5:2 Bb5:2 C#6:4 A5:6 | D6:2 C6:2 A5:2 F5:4 E5:2 D5:4 | -:4 G5:2 A5:2 B5:2 C6:2 D6:4 | D6:4 C6:2 Bb5:4 A5:2 F5:4 | E5:2 G5:2 C#6:2 E6:4 C#6:6 | D6:4 F6:4 E6:2 D6:2 A5:4 | B5:2 -:2 B5:2 -:2 C6:2 -:2 D6:4',0:'-:12 F5:1 -:1 D5:1 -:1 | -:12 E5:1 -:1 G5:1 -:1 | -:12 F5:1 -:1 A5:1 -:1 | G5:2 -:14 | -:12 F5:1 -:1 D5:1 -:1 | -:12 E5:1 -:1 G5:1 -:1 | -:32',6:'@roll',2:'@root5',7:'@shuf'}],
 D:['Abmaj7 Gm7 Fmaj7 G7',{5:'C6:6 Eb6:2 G6:8 | Bb5:6 D6:2 F6:8 | A5:6 C6:2 E6:8 | D6:4 B5:4 G5:8',6:'@roll',2:'@root5',3:'@twink',7:'@light'}]}},
{n:'Ready, Set, Go!',d:'Active minigame',bpm:155,sw:51,i:'xylo organ slap glock brass pulseL mtpt snap',o:'AB',
 f:['C off=1 rise fill','A hit off=4','A fill','B hit','A hit fill','D e=0 off=4 rise cut=2','A hit k=1','B k=1 fill','A hit k=2 e=2 end'],p:{
 A:['C9 F9 D9 G9 C9 F9 D9 G9',{0:'C5:1 E5:1 G5:2 Bb5:2 C6:2 -:2 Bb5:2 G5:4 | F5:1 A5:1 C6:2 Eb6:2 F6:2 -:2 Eb6:2 C6:4 | D5:1 F#5:1 A5:2 C6:2 D6:2 -:2 C6:2 A5:4 | G5:2 G5:2 -:2 A5:2 Bb5:2 B5:2 D6:4 | C5:1 E5:1 G5:2 Bb5:2 C6:2 -:2 Bb5:2 G5:4 | F5:1 A5:1 C6:2 Eb6:2 F6:2 -:2 Eb6:2 C6:4 | F#6:2 E6:2 D6:2 C6:2 A5:2 F#5:2 E5:2 D5:2 | G5:2 -:2 B5:2 -:2 D6:2 F6:2 G6:4',5:'=0',1:'@stab',2:'@funkb',4:'@punch',7:'@funk'}],
 B:['F9 F#dim7 C/G A7 D9 G9 C9 G9',{6:'C6:2 -:2 C6:2 A5:4 -:2 Eb6:4 | C6:2 -:2 C6:2 A5:4 -:2 Eb6:4 | G5:2 -:2 C6:2 E6:4 D6:2 C6:4 | C#6:2 -:2 E6:2 C#6:4 A5:2 G5:4 | F#5:2 A5:2 C6:2 E6:4 D6:6 | F6:2 D6:2 B5:2 A5:4 G5:6 | C5:1 E5:1 G5:2 Bb5:2 C6:2 -:2 Bb5:2 G5:4 | -:4 B5:2 B5:2 D6:2 D6:2 F6:4',4:'^6',1:'@stab',2:'@funkb',5:'@arp16',7:'@funk'}],
 C:['C9 C9 C9 G9',{1:'@stab',2:'@funkb',7:'@funk'}],
 D:['Am7 D9 Am7 D9 Fmaj7 Fm6 G9 G9',{6:'E6:6 C6:2 A5:8 | F#5:6 A5:2 C6:8 | E6:6 C6:2 A5:4 C6:4 | D6:4 E6:4 F#6:8 | A5:4 C6:4 E6:8 | Ab5:4 C6:4 D6:8 | B5:2 D6:2 B5:2 D6:2 F6:2 D6:2 F6:2 G6:2 | G6:1 F6:1 D6:1 B5:1 G6:1 F6:1 D6:1 B5:1 G6:1 F6:1 D6:1 B5:1 G6:2 -:2',1:'@hold',2:'@root5',5:'@arp16',7:'@tick'}]}},
{n:'What’s Your Answer?',d:'Thinking timer',bpm:100,sw:50,sc:'min',i:'pizz epiano upright mbox strings clar bassoon brush',o:'AB',v:{0:88,4:58},
 f:['C','A off=6','B','A','D e=2 rise','B e=0 off=5','A end'],p:{
 A:['Cm Abmaj7 Fm G7 Cm Abmaj7 Fm G7b9',{0:'C5:2 Eb5:2 G5:2 C6:2 -:2 B5:2 -:4 | -:4 C6:2 -:2 Ab5:2 -:2 G5:2 -:2 | F5:2 Ab5:2 C6:2 Eb6:2 -:2 D6:2 -:4 | -:4 B5:2 -:2 Ab5:2 -:2 G5:2 -:2 | C5:2 Eb5:2 G5:2 C6:2 -:2 B5:2 C6:2 -:2 | Eb6:2 -:2 C6:2 -:2 Ab5:2 -:2 C6:2 -:2 | Ab5:2 G5:2 F5:2 Eb5:2 -:2 F5:2 Ab5:2 -:2 | G5:2 -:2 Ab5:2 G5:2 F5:2 D5:2 B4:4',6:'-:10 C4:1 -:1 G3:2 -:2 | -:16 | -:10 F3:1 -:1 C4:2 -:2 | -:16 | -:10 C4:1 -:1 G3:2 -:2 | -:16 | -:10 F3:1 -:1 C4:2 -:2 | -:16',2:'@pulse',4:'@guide',7:'@tick'}],
 B:['Cm Cm/B Cm/Bb F/A Abmaj7 G7',{0:'C5:2 -:2 G5:2 -:2 Eb5:2 -:2 G5:2 -:2 | B4:2 -:2 G5:2 -:2 Eb5:2 -:2 G5:2 -:2 | Bb4:2 -:2 G5:2 -:2 Eb5:2 -:2 G5:2 -:2 | A4:2 -:2 F5:2 -:2 C5:2 -:2 F5:2 -:2 | Ab4:2 -:2 G5:2 -:2 Eb5:2 -:2 C5:2 -:2 | G4:2 B4:2 D5:2 F5:2 Ab5:2 G5:2 -:4',5:'G5:12 F5:2 G5:2 | Ab5:4 G5:12 | G5:12 F5:2 G5:2 | A5:4 C6:12 | C6:4 Bb5:4 Ab5:4 G5:4 | B5:12 -:4',2:'@pulse',4:'@guide',3:'@twink',7:'@tick'}],
 C:['Cm Cm Abmaj7 G7',{2:'@pulse',7:'@tick',3:'@twink'}],
 D:['Abmaj7 Bb Gm7 Cm Fm7 Dm7b5 G7 G7',{5:'C6:6 D6:2 Eb6:8 | D6:6 C6:2 Bb5:8 | Bb5:6 C6:2 D6:8 | C6:6 D6:2 Eb6:8 | Ab5:4 C6:4 Eb6:4 C6:4 | Ab5:4 C6:4 D6:8 | B5:6 D6:2 F6:8 | D6:4 B5:4 G5:8',4:'^5',1:'@roll',2:'@pulse',7:'@march'}]}},
{n:'Final Ten Seconds',d:'Lasts exactly 10 seconds',bpm:144,sw:50,sc:'min',i:'pulseL epiano slap xylo brass strings pizz snap',o:'A',f:['A rise end'],v:{0:84,3:46,4:78},p:{
 A:['Cm Db/C Cm Db/C Cm G7b9',{0:'C5:1 Eb5:1 G5:1 C6:1 B5:1 G5:1 Eb5:1 G5:1 C5:1 Eb5:1 G5:1 C6:1 B5:1 G5:1 Eb5:1 G5:1 | Db5:1 F5:1 Ab5:1 Db6:1 C6:1 Ab5:1 F5:1 Ab5:1 Db5:1 F5:1 Ab5:1 Db6:1 C6:1 Ab5:1 F5:1 Ab5:1 | Eb5:1 G5:1 C6:1 Eb6:1 D6:1 C6:1 G5:1 C6:1 Eb5:1 G5:1 C6:1 Eb6:1 D6:1 C6:1 G5:1 C6:1 | F5:1 Ab5:1 Db6:1 F6:1 Eb6:1 Db6:1 Ab5:1 Db6:1 F5:1 Ab5:1 Db6:1 F6:1 Eb6:1 Db6:1 Ab5:1 Db6:1 | G5:1 C6:1 Eb6:1 G6:1 F#6:1 Eb6:1 C6:1 Eb6:1 G5:1 C6:1 Eb6:1 G6:1 F#6:1 Eb6:1 C6:1 Eb6:1 | Ab6:1 F6:1 D6:1 B5:1 Ab6:1 F6:1 D6:1 B5:1 G6:1 -:1 G6:1 -:1 G6:4',3:'=0',4:'C5:2 -:10 Eb5:2 -:2 | Db5:2 -:10 F5:2 -:2 | Eb5:2 -:10 G5:2 -:2 | F5:2 -:10 Ab5:2 -:2 | G5:2 -:4 G5:2 -:4 C6:2 -:2 | B5:2 -:6 D6:2 F6:2 G6:4',5:'@hold',2:'@pulse',7:'@count'}]}},
{n:'And the Winner Is…',d:'Drumroll before the reveal',bpm:85,sw:50,sc:'min',i:'horn harp fretless glock strings brass pizz snap',o:'A',f:['A off=5,7 e=0','A rise cut=3'],p:{
 A:['Cm Fm G7sus4 G7',{0:'C5:4 Eb5:4 G5:8 | C6:6 Ab5:2 F5:8 | G5:4 C6:4 D6:8 | B5:14 -:2',1:'@roll',2:'@pulse',4:'@hold',5:'-:48 | D5:2 -:2 F5:2 -:2 G5:2 B5:2 D6:4',7:'@droll'}]}},
{n:'Jackpot!',d:'Victory',bpm:145,sw:53,i:'brass epiano slap glock mtpt flute horn snap',o:'AB',v:{0:94,4:70,5:84,6:52},
 f:['C hit rise fill','A hit','B fill','A hit fill','D e=0 rise cut=4','B hit k=1 fill','A hit k=2 fill','A hit k=2 e=2 end'],p:{
 A:['C E7 Am7 F C/G G C69 G7',{0:'C5:2 E5:2 G5:2 C6:4 B5:2 C6:4 | B5:2 G#5:2 B5:2 E6:4 D6:6 | E6:3 D6:1 C6:2 B5:2 A5:8 | A5:2 C6:2 F6:4 E6:2 D6:2 C6:4 | G5:2 C6:2 E6:4 G6:2 E6:2 C6:4 | B5:2 D6:2 G6:4 F6:2 E6:2 D6:4 | E6:3 D6:1 C6:8 -:4 | G5:2 A5:2 B5:2 D6:2 G5:2 A5:2 B5:2 D6:2',4:'^0',1:'@stab',2:'@funkb',3:'@arp16',7:'@funk'}],
 B:['F G Em7 Am7 Dm7 G7 C69 C69',{5:'A5:4 G5:2 A5:4 C6:6 | B5:4 A5:2 B5:4 D6:6 | G5:2 B5:2 E6:4 D6:2 B5:6 | C6:2 B5:2 A5:4 E5:2 A5:6 | F5:2 A5:2 D6:2 C6:2 -:2 A5:2 D6:4 | B5:2 D6:2 F6:2 D6:2 -:2 G6:6 | E6:4 C6:2 E6:4 G6:6 | C6:2 -:2 C6:2 -:2 C6:2 -:6',6:'^5',0:'-:12 F5:2 C6:2 | -:12 G5:2 D6:2 | -:12 E5:2 B5:2 | -:12 C5:2 A5:2 | -:32 | C5:2 E5:2 G5:2 C6:4 B5:2 C6:4 | G5:2 -:2 E5:2 -:2 C5:2 -:6',1:'@stab',2:'@funkb',3:'@twink',7:'@funk'}],
 C:['C F Am7 G7',{0:'G5:1 G5:1 G5:2 C6:4 G5:2 C6:2 E6:4 | F6:6 E6:2 C6:8 | E6:2 D6:2 C6:2 D6:4 E6:2 C6:4 | D6:4 B5:4 G6:8',4:'^0',2:'@root5',3:'@arp16',7:'@droll'}],
 D:['Abmaj7 Bb C G7',{0:'C6:4 Eb6:4 Ab5:8 | D6:4 F6:4 Bb5:8 | E6:4 G6:4 C6:8 | D6:2 D6:2 -:2 D6:2 F6:4 G6:4',4:'^0',6:'@guide',1:'@hold',2:'@pulse',7:'@droll'}]}},
{n:'Better Luck Next Time',d:'Defeat',bpm:95,sw:62,i:'bassoon epiano upright glock clar mtpt warm brush',o:'AB',f:['A off=4','A','B e=0','A end'],p:{
 A:['Cmaj7 Ebdim7 Dm7 G7 Cmaj7 Ebdim7 G7 C7',{0:'G4:3 F#4:1 G4:2 E4:4 C4:6 | Gb4:3 F4:1 Gb4:2 Eb4:4 C4:6 | F4:3 E4:1 F4:2 D4:4 A3:6 | B3:4 D4:2 F4:4 E4:2 D4:4 | C4:2 E4:2 G4:2 C5:4 B4:6 | A4:2 -:2 Gb4:2 -:2 Eb4:2 -:2 C4:4 | D4:2 C4:2 B3:4 G3:2 -:2 B3:4 | C4:2 B3:2 Bb3:8 -:4',4:'-:12 E5:2 G5:2 | -:12 Eb5:2 Gb5:2 | -:12 D5:2 F5:2 | -:16 | -:12 E5:2 G5:2 | C6:2 -:2 A5:2 -:2 Gb5:2 -:2 Eb5:4 | -:32',5:'-:96 | -:16 | -:4 E5:3 Eb5:3 D5:2 Db5:4',1:'@strum',2:'@walk',7:'@shuf'}],
 B:['Fmaj7 Fm6 Em7 A7 Dm7 G7 C6 G7',{4:'A5:4 G5:2 A5:4 E5:6 | Ab5:4 G5:2 Ab5:4 D5:6 | G5:4 F#5:2 G5:4 B5:6 | A5:2 G5:2 E5:4 C#5:8 | D5:2 F5:2 A5:4 C6:2 A5:6 | B5:4 A5:2 F5:4 D5:6 | C5:3 E5:1 G5:4 C6:2 B5:6 | -:8 D5:4 B4:4',6:'@guide',3:'@twink',1:'@strum',2:'@walk',7:'@snap'}]}},
{n:'Results Screen',d:'Scores and wind-down',bpm:104,sw:50,i:'flute nylon upright vibes warm clar epiano brush',o:'AB',
 f:['C f','A','B','A','D e=0','B','A e=2 end'],p:{
 A:['Cmaj7 D7 Dm7 G7 Cmaj7 D7 Dm7 G7',{0:'C5:3 E5:3 G5:4 C6:2 B5:4 | A5:6 F#5:2 A5:4 E5:4 | D5:3 F5:3 A5:4 D6:2 C6:4 | G5:6 F5:2 E5:4 D5:4 | C5:3 E5:3 G5:4 C6:2 B5:4 | A5:6 C6:2 B5:4 A5:4 | F5:3 A5:3 C6:4 E6:2 D6:4 | B5:8 G5:4 -:4',1:'@bossa',2:'@bossab',3:'@twink',4:'@guide',7:'@bosd'}],
 B:['Fmaj7 Fm6 Em7 A7 Dm7 G7 Cmaj7 G9sus4',{5:'E6:6 D6:2 C6:8 | D6:6 C6:2 Ab5:8 | B5:6 A5:2 G5:8 | C#6:3 B5:3 A5:4 G5:6 | F5:3 A5:3 C6:4 E6:6 | D6:3 B5:3 A5:4 F5:6 | E5:3 G5:3 B5:4 D6:2 C6:4 | -:16',3:'-:112 | G5:2 A5:2 C6:2 D6:2 F6:4 D6:4',1:'@bossa',2:'@bossab',4:'@guide',7:'@bosd'}],
 C:['Cmaj7 D7 Dm7 G7',{1:'@bossa',2:'@bossab',7:'@bosd'}],
 D:['Am7 D7 Gmaj7 G7',{3:'C6:3 E6:3 D6:2 C6:2 A5:6 | F#6:6 E6:2 D6:2 C6:6 | B5:3 D6:3 F#6:4 E6:2 D6:4 | F6:4 E6:4 D6:4 B5:4',1:'@bossa',2:'@bossab',4:'@guide',7:'@light'}]}},
{n:'Sting: Correct!',d:'Right answer',bpm:150,sw:50,i:'glock epiano slap xylo brass mtpt pizz snap',o:'A',p:{A:['C69',{0:'C5:1 E5:1 G5:1 C6:1 B5:2 C6:6 -:4',3:'=0',4:'-:4 G5:2 G5:4 -:6',5:'-:4 E5:2 E5:4 -:6',2:'-:4 G2:2 C3:4 -:6'}]}},
{n:'Sting: Wrong',d:'Wrong answer',bpm:100,sw:50,i:'mtpt epiano slap glock bassoon brass pizz snap',o:'A',p:{A:['Cdim7',{0:'B4:2 -:1 Bb4:2 -:1 A4:2 Ab4:6 -:2',4:'D4:2 -:1 Db4:2 -:1 C4:2 B3:6 -:2'}]}},
{n:'Sting: Hot streak',d:'Combo or multiplier',bpm:160,sw:50,i:'xylo epiano slap glock brass pulseL pizz snap',o:'A',p:{A:['C E',{0:'C5:1 E5:1 G5:1 C6:1 Db5:1 F5:1 Ab5:1 Db6:1 D5:1 F#5:1 A5:1 D6:1 Eb5:1 G5:1 Bb5:1 Eb6:1 | E6:2 B5:1 E6:1 G#6:6 -:6',5:'=0',4:'-:16 | E5:2 -:2 E5:6 -:6',6:'-:16 | B5:2 -:2 G#5:6 -:6'}]}},
{n:'Sting: Spin the wheel',d:'Whole-tone roulette, loops',bpm:132,sw:50,sc:'chr',i:'kalimba epiano slap glock strings flute pizz snap',o:'A',p:{A:['Caug Daug',{0:'C5:1 D5:1 E5:1 F#5:1 G#5:1 A#5:1 C6:1 D6:1 E6:1 D6:1 C6:1 A#5:1 G#5:1 F#5:1 E5:1 D5:1 | D5:1 E5:1 F#5:1 G#5:1 A#5:1 C6:1 D6:1 E6:1 F#6:1 E6:1 D6:1 C6:1 A#5:1 G#5:1 F#5:1 E5:1',6:'=0',4:'@hold',7:'@tick'}]}}];
const secs=f=>f.map(t=>{const[p,...r]=t.split(' '),o={};for(const x of r){const[k,v]=x.split('=');o[k]=k==='off'?v.split(',').map(Number):v===undefined?1:+v}return['ABCD'.indexOf(p),o]});
let VER='full';
const withForm=(s,f,lf)=>{if(VER!=='full'){if(lf){const q=secs(lf);s.order=q.map(x=>x[0]);s.sec=q.map(x=>x[1])}return s}if(!f)return s;const q=secs(f);s.order=q.map(x=>x[0]);s.sec=q.map(x=>x[1]);s.once=1;return s};
// loudness the way a singer shapes a line: soft pickups, lean into the peak, let the end go
function phrase(L){const N=[...L].sort((a,b)=>a[0]-b[0]),out=[];let g=[];const done=()=>{if(!g.length)return;const P=g.map(n=>n[1]),hi=Math.max(...P),lo=Math.min(...P);g.forEach((n,i)=>{const t=g.length>1?i/(g.length-1):.5,q=g[i-1];let v=.5+.18*Math.sin(Math.PI*(.12+.72*t))+.2*(hi>lo?(n[1]-lo)/(hi-lo):.5)+(n[2]>=4?.07:0)+(n[0]%4===2&&n[2]>=4?.05:0)-(i===g.length-1&&n[2]<4?.08:0)-(q&&q[1]===n[1]?.06:0);out.push([n[0],n[1],n[2],+cl(v,.4,1).toFixed(2)])});g=[]};
  for(const n of N){const q=g[g.length-1];if(q&&n[0]-q[0]-q[2]>=2)done();g.push(n)}done();return out}
const readN=t=>{let a=0;const o=[];for(const w of t.split(/[\s|]+/)){if(!w)continue;const[n,l,v]=w.split(':');if(n!=='-'){const m=/^([A-G])([#b]?)(\d)$/.exec(n);o.push([a,LET[m[1]]+acc(m[2])+12*(+m[3]+1),+l,v?v/100:a%4?.8:.88])}a+=+l}o.len=a;return o};
function relate(s,p,k,L){if(k==='=')return L.map(n=>[n[0],n[1],n[2],.55]);return L.flatMap(n=>{const pc=chPcs(p.c[Math.min(p.c.length-1,n[0]/spb(s)|0)],s.key),o=[];for(let y=n[1]-3;y>n[1]-13&&o.length<2;y--)if(pc.includes(y%12))o.push([n[0],y,n[2],.62]);return o})}
function cue(x,ov){const s=fresh({name:x.n,bpm:x.bpm,swing:x.sw,scale:ov?ov.sc:x.sc||'maj',hour:19,set:'tv',grit:S.grit,spk:S.spk,order:form(x.o)}),q=rngOf(x.bpm);x.i.split(' ').forEach((k,i)=>s.tracks[i].i=k);
  s.tracks[4].v=/brass|mtpt/.test(s.tracks[4].i)?58:50;s.tracks[4].p=18;s.tracks[1].v=66;s.tracks[2].v=80;s.tracks[3].v=56;s.tracks[6].v=62;s.tracks[7].v=70;
  s.tracks[1].p=-58;s.tracks[3].p=58;s.tracks[4].p=50;s.tracks[6].p=-46;
  if(x.g)for(const i in x.g)s.tracks[i].g=x.g[i];
  if(x.v)for(const i in x.v)s.tracks[i].v=x.v[i];
  if(/^Sting/.test(x.n)){s.tracks.forEach(t=>t.v=/Wrong/.test(x.n)?112:98);if(!/loops/.test(x.d))s.once=1}
  s.ld=[];
  for(const k in x.p){const[c,T]=x.p[k],pi='ABCD'.indexOf(k),p=s.parts[pi];p.c=ov?ov[k]:parse(c).map(t=>place(t,0,'maj'));
    const lit=Object.keys(T).filter(i=>!/^[@=^]/.test(T[i]));for(const i of lit)p.n[i]=readN(T[i]).slice();
    for(const i in T)if(T[i][0]==='@')p.n[i]=fillPart(T[i].slice(1),s,p,q,T[i]==='@punch'?66:T[i]==='@arp16'?76:undefined);
    for(const i in T)if(/^[=^]/.test(T[i]))p.n[i]=relate(s,p,T[i][0],p.n[T[i][1]]);
    const L=lit.filter(i=>i!=='2').sort((a,b)=>p.n[b].length-p.n[a].length)[0];
    if(L)s.ld.push({p:pi,t:+L,d:Object.keys(T).filter(i=>/^[=^]/.test(T[i])&&T[i][1]===L).map(i=>[+i,T[i][0]]),x:lit.filter(i=>i!==L).map(Number)})}
  if(x.sh)for(const e of s.ld)if(x.sh.includes(e.t))s.parts[e.p].n[e.t]=phrase(s.parts[e.p].n[e.t]);
  if(x.m0)s.mx=0;return withForm(s,x.f,x.lf)}

/* ───────── Motifs ─────────
   A motif is one bar: [start, length, scale steps from its first note, semitone nudge]. Because it is stored as
   scale steps it bends to fit any chord or scale and still keeps its shape. Rhythms: numbers are sixteenths, minus is a rest.
   rh rhythms, mv allowed moves, st starting scale steps, end lowest/highest finishing step, h [scale, part A, part B] */
const FEEL={
 show:{n:'Game show',who:'Host Emcee Lucky Dazzling',col:['#c93b4c','#3d2b78'],rh:['2 2 2 4 6','3 3 2 4 4','2 1 1 4 2 6','2 -2 2 2 4 4','3 1 2 2 2 6'],mv:[2,2,2,3,-1,-1,1,-2],st:[0,0,4],end:[2,8],bpm:[128,146],sw:54,lead:'mtpt xylo brass vibes',comp:'epiano',cs:'stab',bass:'slap',bs:'funkb',pad:'brass',ps:'punch',dr:'funk',kit:'snap',h:[['maj','Cmaj7 A7 Dm7 G13 Cmaj7 A7 Dm7 G13','Fmaj7 Fm6 Em7 A7 Dm7 G13 C6 G9sus4'],['maj','C6 C#dim7 Dm7 G7 Em7 A7 Dm7 G13','F6 F#dim7 C/G A7 D9 D9 G13 G9sus4']]},
 hero:{n:'Heroic',own:1,who:'Captain Sir Brave Mighty',col:['#2f62b8','#1d3f7a'],rh:['3 1 4 8','6 2 4 4','4 2 2 8','3 1 2 2 8','4 4 3 1 4','2 2 4 8'],mv:[4,3,4,1,1,2,-1,-2],st:[0,0,4,-3],end:[3,8],leap:3,bpm:[116,134],sw:50,lead:'brass horn mtpt',comp:'strings',cs:'strum',bass:'upright',bs:'root5',pad:'horn',ps:'guide',dr:'march',kit:'snap',h:[['maj','C G/B Am F C G/B F G','Am F C G Am F Dm7 Gsus4'],['mix','C Bb F C C Bb F G','Ab Bb C C Ab Bb G G'],['maj','C Em F G C Em F Gsus4','F G Em Am F G Ab Bb']]},
 evil:{n:'Evil',own:1,who:'Baron Count Madame Lord',col:['#5b2a86','#143d33'],rh:['4 4 2 2 4','6 2 8','3 3 2 8','2 2 2 2 8','4 2 2 4 4','3 1 4 3 1 4'],mv:[1,-1,1,-1,4,-3,2,3,-2],st:[0,0,4],end:[-3,4],chr:.45,bpm:[90,108],sw:50,lead:'bassoon brass organ choir',comp:'pizz',cs:'strum',bass:'upright',bs:'root5',pad:'choir',ps:'guide',dr:'march',kit:'snap',h:[['hm','Cm Cm Ab7 G7 Cm Cm Db G7','Fm Cm G7 Cm Fm Cm D7 G7'],['hm','Cm F#dim7 Cm G7 Ab G7 Cm G7','Ab Eb Fm G7 Ab Db Dm7b5 G7'],['hm','Cm Db Cm Bdim7 Cm Fm6 D7 G7','Fm6 Cm Ab7 G7 Fm6 Cm D7 G7']]},
 silly:{n:'Silly',who:'Wobbly Bonky Professor Giggly',col:['#ef7d3c','#1f8f8a'],rh:['2 -2 2 -2 1 1 2 4','1 1 2 -2 2 2 -2 4','3 1 3 1 2 -2 4','2 2 -2 2 -2 2 4','2 1 1 2 -2 2 -2 4'],mv:[4,-4,5,-3,1,-1,2,-2,1],st:[0,4,2],end:[-4,6],leap:4,chr:.35,bpm:[118,140],sw:62,lead:'xylo clar bassoon critter',comp:'accord',cs:'strum',bass:'upright',bs:'root5',pad:'',ps:'',dr:'shuf',kit:'brush',h:[['maj','C C#dim7 Dm7 G7 C Ebdim7 Dm7 G7','F F#dim7 C/G A7 D7 D7 G7 G7'],['maj','C6 A7 D7 G7 C6 A7 D7 G7','E7 E7 A7 A7 D7 D7 G7 G7']]},
 sneaky:{n:'Sneaky',own:1,who:'Shifty Agent Tiptoe Slippery',col:['#3f4a68','#26304d'],rh:['2 -2 2 -2 2 2 -4','-2 2 2 2 -2 2 4','2 2 -2 2 -4 4','1 1 2 -4 1 1 2 -4','2 -2 1 1 2 -2 2 4'],mv:[1,1,-1,2,-2,1,-1,3],st:[0,0,4],end:[-3,5],chr:.5,bpm:[96,114],sw:62,lead:'pizz clar vibes bassoon',comp:'epiano',cs:'strum',bass:'upright',bs:'walk',pad:'',ps:'',dr:'snap',kit:'brush',h:[['hm','Cm6 Cm6 D7 G7 Cm6 Ab7 G7 Cm6','Fm6 Fm6 Cm6 Cm6 D7 D7 G7 G7'],['hm','Cm Cm/B Cm/Bb F/A Abmaj7 G7 Cm G7','Fm Fm/E Fm/Eb Bb/D Ab7 Ab7 G7 G7']]},
 myst:{n:'Mysterious',own:1,who:'Hooded Silent Veiled Curious',col:['#2a6f8e','#2a2560'],rh:['6 2 8','4 4 8','3 3 10','6 6 4','4 2 2 8'],mv:[2,2,-1,3,4,-2,1],st:[0,2,4],end:[-1,7],bpm:[82,98],sw:50,lead:'flute vibes ocarina mbox',comp:'harp',cs:'roll',bass:'fretless',bs:'root5',pad:'choir',ps:'guide',dr:'light',kit:'brush',h:[['lyd','Cmaj7 D/C Cmaj7 D/C Am7 D Cmaj7 Bm7','Em7 D Cmaj7 Bm7 Em7 F#m7b5 Cmaj7 D'],['dor','Cm9 F9 Cm9 F9 Ebmaj7 Dm7 Cm9 Bb','Abmaj7 Bb Cm9 Cm9 Abmaj7 Bb Gm7 Gm7']]},
 cozy:{n:'Cozy',who:'Neighbor Sleepy Granny Gentle',col:['#d98a5b','#6f9f6a'],rh:['3 3 6 4','6 2 4 4','4 2 6 4','2 2 4 2 6','-2 2 4 4 4'],mv:[1,-1,2,-2,1,-1,3],st:[2,4,0],end:[-3,4],bpm:[88,106],sw:60,lead:'ocarina clar flute whistle',comp:'nylon',cs:'strum',bass:'upright',bs:'root5',pad:'warm',ps:'guide',dr:'shuf',kit:'brush',h:[['maj','Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7','Fmaj7 Fm6 Em7 Am7 Dm7 G7 C6 G9sus4'],['maj','Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 Em7 D7 G7','Am7 D7 Gm7 C7 Fmaj7 Fm6 Cmaj7 G7']]},
 sad:{n:'Sad',own:1,who:'Lonely Rainy Poor Forgotten',col:['#54709c','#2c3a5e'],rh:['6 2 8','4 4 2 6','6 6 4','4 2 2 8','8 4 4'],mv:[-1,-1,-2,1,2,-1,3],st:[4,2,4],end:[-6,-1],bpm:[66,80],sw:50,lead:'clar flute horn whistle',comp:'felt',cs:'roll',bass:'fretless',bs:'root5',pad:'strings',ps:'guide',dr:'light',kit:'brush',h:[['min','Cm Gm7 Abmaj7 Eb Fm7 Cm Dm7b5 G7','Abmaj7 Bb Gm7 Cm Fm7 Bb Ebmaj7 G7'],['maj','C G/B Am Em F C/E Dm7 G7','F Fm C/E A7 Dm7 Fm6 C G7']]},
 tri:{n:'Triumphant',who:'Champion Golden Grand Shining',col:['#d9a21b','#a83248'],rh:['2 2 2 2 8','3 1 2 2 8','2 1 1 4 8','4 2 2 4 4','2 2 4 2 6'],mv:[2,2,2,3,1,-1,-1],st:[0,0,-3],end:[4,9],bpm:[134,150],sw:53,lead:'brass mtpt xylo',comp:'epiano',cs:'stab',bass:'slap',bs:'funkb',pad:'horn',ps:'guide',dr:'funk',kit:'snap',h:[['maj','C E7 Am7 F C/G G7 C6 G7','F G Em7 Am7 Dm7 G7 C69 G7'],['maj','C F G C C F D7 G7','Ab Bb C C F G C G7']]},
 frantic:{n:'Frantic',own:1,who:'Panicky Speedy Turbo Runaway',col:['#d8432f','#24306e'],rh:['1 1 1 1 2 2 1 1 2 4','2 1 1 2 1 1 2 2 4','1 1 2 1 1 2 2 2 4','2 2 1 1 2 2 1 1 4'],mv:[1,1,-1,2,-2,-1,3],st:[0,4,0],end:[-3,6],bpm:[150,168],sw:50,lead:'pulseL xylo mtpt',comp:'organ',cs:'stab',bass:'slap',bs:'funkb',pad:'brass',ps:'punch',dr:'funk',kit:'snap',h:[['dor','Cm7 Cm7 F7 F7 Cm7 Ebmaj7 F7 G7','Ab7 Ab7 G7 G7 Cm7 F7 Ab7 G7'],['min','Cm Bb Ab G7 Cm Bb Ab G7','Fm Cm Db G7 Fm Cm D7 G7']]},
 spooky:{n:'Spooky',own:1,who:'Ghostly Creaky Midnight Moaning',col:['#3d7a4f','#241a45'],rh:['4 4 4 4','6 2 6 2','2 2 4 8','4 2 2 4 4','8 4 4'],mv:[1,-1,3,-2,2,-1,4],st:[0,4,2],end:[-4,4],chr:.4,bpm:[84,102],sw:50,lead:'mbox choir whistle glock',comp:'pizz',cs:'roll',bass:'fretless',bs:'pulse',pad:'choir',ps:'guide',dr:'tick',kit:'brush',h:[['hm','Cm Bdim7 Cm Bdim7 Cm Ab7 G7 G7','Fm6 Cm Fm6 Cm Ab7 Db7 G7 G7'],['phr','Cm Db Cm Db Cm Bbm7 Db Cm','Fm Cm Db Cm Fm Ebm Db G7']]}};
const NOUN='Turnip Button Pickle Biscuit Thimble Pebble Muffin Radish Waffle Noodle Pudding Acorn Bramble Dumpling Mitten Crumpet Teapot Marble'.split(' ');
const words=t=>t.split(' '),toks=t=>{let a=0;const o=[];for(const w of t.split(' ')){const l=+w;if(l>0)o.push([a,l]);a+=Math.abs(l)}return o};
function motif(f,r,near){const F=FEEL[f],pk=a=>a[r()*a.length|0];let best=null,bs=-1e9;
  for(let k=0;k<40;k++){let n;
    if(near&&r()<.75){n=near.n.map(x=>x.slice());if(r()<.4){const c=F.rh.map(toks).filter(t=>t.length===n.length);if(c.length)pk(c).forEach((t,i)=>{n[i][0]=t[0];n[i][1]=t[1]})}const i=1+(r()*(n.length-1)|0),d=pk([-2,-1,1,2]);if(r()<.5)n[i][2]+=d;else for(let j=i;j<n.length;j++)n[j][2]+=d}
    else{let d=0;n=toks(pk(F.rh)).map(([a,l],i)=>{if(i)d+=pk(F.mv);return[a,l,d,F.chr&&i&&l<=2&&r()<F.chr?-1:0]})}
    const D=n.map(x=>x[2]),e=D[D.length-1],lo=Math.min(...D),hi=Math.max(...D),st=near?near.st:pk(F.st);if(hi-lo>10||new Set(D).size<3)continue;
    let v=r()*2;v-=e<F.end[0]?(F.end[0]-e)*2:e>F.end[1]?(e-F.end[1])*2:0;v+=[0,2,4].includes(((st+e)%7+7)%7)?1.5:0;if(F.leap)v+=D.some((x,i)=>i&&Math.abs(x-D[i-1])>=F.leap)?2:-1;
    for(let i=1;i<D.length;i++){if(D[i]===D[i-1])v-=1.2;if(i>1){const a=D[i-1]-D[i-2],b=D[i]-D[i-1];if(Math.abs(a)>=4&&Math.abs(b)>=3&&a*b>0)v-=3}}
    if(v>bs){bs=v;best={n,st}}}
  const id='m'+(r()*1e9|0).toString(36)+(r()*1e6|0).toString(36);return{id,f,nm:pk(words(F.who))+' '+pk(NOUN),n:best.n,st:best.st,seed:r()*1e9|0}}
const goodM=m=>m&&Object.hasOwn(FEEL,m.f)&&typeof m.nm==='string'&&Array.isArray(m.n)&&m.n.length>1&&m.n.length<=12&&m.n.every(x=>x.length===4&&x.every(Number.isInteger)&&x[0]>=0&&x[0]<16&&x[1]>0&&Math.abs(x[2])<12)&&Number.isInteger(m.st)&&Number.isInteger(m.seed);
// scale around one chord: chord notes bend their neighbours, so A7 in C gets its C sharp
function ladder(c,k,sc,lo,hi){const cp=chPcs(c,k),P=degs(sc).map(i=>(i+k)%12);for(const x of cp)if(!P.includes(x)){const j=P.findIndex(y=>!cp.includes(y)&&((y+1)%12===x||(y+11)%12===x));if(j>=0)P[j]=x;else P.push(x)}const o=[];for(let p=lo;p<=hi;p++)if(P.includes(p%12))o.push(p);return[o,cp]}
// slide a shape up or down the scale to where it suits the chord best
function fit(n,c,s,ctr,prev,home,end){const[L,cp]=ladder(c,s.key,s.scale,ctr-15,ctr+15),D=n.map(x=>x[2]),lo=Math.min(...D),hi=Math.max(...D);let ba=-1,bc=1e9;
  const sour=p=>!cp.includes(p%12)&&cp.includes((p+11)%12);
  for(let a=-lo;a+hi<L.length;a++){const P=n.map(x=>L[a+x[2]]);let v=Math.abs(P.reduce((t,p)=>t+p,0)/P.length-ctr)*.4+(prev?Math.abs(P[0]-prev)*.12:0);P.forEach((p,i)=>{const w=n[i][1]*(n[i][0]%8===0?1.5:n[i][0]%4===0?1.2:1);if(!cp.includes(p%12))v+=w*.45;if(sour(p))v+=w*.6});if(home!==undefined&&L[a]%12===home)v-=4;if(v<bc){bc=v;ba=a}}
  if(ba<0)return[];
  const snap=p=>{for(let d=0;d<7;d++)for(const q of[p-d,p+d])if(cp.includes(q%12))return q;return p};
  return n.map(([a,l,d,x],i)=>{let p=L[ba+d];if((l>=4&&sour(p))||(end&&i===n.length-1))p=snap(p);else if(l<=2&&x&&i<n.length-1)p+=x;return[a,p,l,a%4?.8:.88]})}
const RH={3:[6,6,4],4:[3,3,6,4],5:[3,3,4,2,4],6:[3,3,2,2,2,4],7:[2,1,3,2,2,2,4],8:[2,2,2,2,2,2,2,2]};
const lay=(D,l)=>{let a=0;return D.map((d,i)=>{const o=[a,l[i],d,0];a+=l[i];return o})};
function shape(n,tm){const D=n.map(x=>x[2]);
  if(tm==='soft'){const o=[];for(const x of n){const q=o[o.length-1];if(x[1]<2&&q)q[1]=x[0]+x[1]-q[0];else o.push(x.slice())}return o}
  if(tm==='stac')return n.map(x=>[x[0],Math.min(2,x[1]),x[2],x[3]]);
  if(tm==='bossa'){const d=D.length>8?D.slice(0,8):D;return lay(d,RH[d.length]||[8,8])}
  if(tm==='dim'){const d=D.slice(0,6),l=d.map(()=>1);l[l.length-1]=8-(d.length-1);const h=lay(d,l);h[h.length-1][1]=Math.min(3,h[h.length-1][1]);return h.concat(h.map((x,i)=>[x[0]+8,x[1],x[2]+(i===h.length-1?1:0),0]))}
  if(tm==='slow'){const m=D.length>>1;return lay([D[0],D[m]===D[0]?D[m]+1:D[m],D[D.length-1]],[4,4,8])}
  if(tm==='ost'){const c=D.slice(0,5);while(c.length<5)c.push(D[c.length%D.length]);while(c.length<8)c.push(c[Math.max(0,3-(c.length-5))]);return lay([...c,...c],Array(16).fill(1))}
  if(tm==='down'){const f=D[D.length-1]>0?-1:1;return n.map(x=>[x[0],x[1],x[2]*f,x[3]])}
  return n}
function compose(s,p,m,tm,ctr,r,B){const pk=a=>a[r()*a.length|0],W=spb(s),N=p.c.length,o=[],home=(degs(s.scale)[((m.st%7)+7)%7]+s.key)%12;let prev=0;
  let base=m.n;if(B)base=r()<.5?m.n.map(x=>[x[0],x[1],-x[2],x[3]]):m.n.map((x,i)=>[x[0],x[1],m.n[m.n.length-1-i][2]-m.n[m.n.length-1][2],0]);
  base=shape(base,tm);const last=base[base.length-1][2],dir=last>0?-1:1,stac=tm==='stac';
  const run=(t,d)=>{let v=0,j=1;return toks(t).map(([a,l],i)=>{if(i)v+=(j++%3===2?-d:d)*(r()<.2?2:1);return[a,stac?Math.min(l,2):l,v,0]})};
  for(let b=0;b<N;b++){let k=N===1?'M':b===N-1?'c':b%4===3?'h':b%4===1?(b>4?'T':'a'):b%4===2&&b>4?'F':'M',n=base,c=ctr;
    if(tm==='ost'){k='M';c=ctr-5+R(b*12/N)}else if(tm==='slow')k=b===N-1?'z':'M';
    const lively=tm==='dim',bo=tm==='bossa';
    if(k==='a')n=run(lively?pk(['2 1 1 2 2 -2 2 2 2','-2 2 1 1 2 2 2 4']):bo?pk(['6 2 4 4','-2 2 2 2 4 4']):pk(['-2 2 2 2 4 4','-4 4 2 2 4','4 2 2 4 -4','-2 2 4 2 2 4']),dir);
    if(k==='h')n=run(lively?'2 -1 1 2 2 2 2 4':pk(['4 2 2 8','2 2 4 8','-2 2 2 2 8']),-dir);
    if(k==='c')n=run(lively?'2 2 -2 2 2 2 4':pk(['2 2 2 2 4 -4','4 2 2 4 -4','3 1 2 2 4 -4']),-1);
    if(k==='z')n=[[0,14,0,0]];
    if(k==='T')n=base.map((x,i)=>i>=base.length-2?[x[0],x[1],x[2]+pk([-2,-1,1,2]),0]:x);
    if(k==='F'){const h=base.filter(x=>x[0]<8).map(x=>[x[0],Math.min(x[1],8-x[0]),x[2],x[3]]);n=h.concat(h.map(x=>[x[0]+8,x[1],x[2]+dir*-1,x[3]]))}
    if(W===12)n=n.filter(x=>x[0]<12).map(x=>[x[0],Math.min(x[1],12-x[0]),x[2],x[3]]);
    const q=fit(n,p.c[b],s,c,prev,b===0||(b===4&&N>5)?home:undefined,k==='c'||k==='h'||k==='z');q.forEach(x=>o.push([x[0]+b*W,x[1],x[2],x[3]]));if(q.length)prev=q[q.length-1][1]}
  return o}
const CTR={bassoon:55,horn:67,brass:71,choir:69,organ:70,mtpt:73,vibes:74,pizz:71,glock:82,mbox:81,xylo:79,whistle:79,strings:70,clar:71,critter:70},ctrOf=i=>CTR[i]||75;
const TM=['norm','soft','norm','dim','stac','ost','slow','norm','down','bossa','ok','no','streak'];
// swap the tune, keep the band
function newTune(s,m,r,byIns){const tm=s.tm||'norm';for(const e of s.ld){const p=s.parts[e.p],old=p.n[e.t],mean=old.length?old.reduce((t,n)=>t+n[1],0)/old.length:75,ctr=R(byIns?ctrOf(s.tracks[e.t].i):cl(mean,50,81)),D=m.n.map(x=>x[2]);let n;
    if(tm==='ok'||tm==='streak'){const d=D.slice(0,4);while(d.length<4)d.push(d[d.length-1]+2);if(tm==='ok')n=fit(lay([...d,d[3]+1,d[3]+2],[1,1,1,1,2,6]),p.c[0],s,78,0,undefined,1);
      else{const q=fit(lay(d,[1,1,1,1]),p.c[0],s,74,0);n=[0,1,2,3].flatMap(i=>q.map(x=>[x[0]+i*4,x[1]+i,1,.6+i*.09])).concat(old.filter(x=>x[0]>=16))}}
    else if(tm==='no'){const d=[...new Set(D)].sort((a,b)=>b-a).slice(0,4);while(d.length<4)d.push(d[d.length-1]-1);n=fit(lay(d,[3,3,2,6]),p.c[0],s,64,0,undefined,1)}
    else n=compose(s,p,m,tm,ctr,r,e.p%2===1);if(!/^(ok|no|streak|ost)$/.test(tm))n=phrase(n);
    p.n[e.t]=n.map(x=>[x[0],cl(x[1],28,96),x[2],+x[3].toFixed(2)]);for(const[i,k]of e.d)p.n[i]=relate(s,p,k,p.n[e.t]);
    if(tm!=='streak')for(const i of e.x){const L=p.n[i],ok=L.filter(n=>chPcs(p.c[Math.min(p.c.length-1,n[0]/spb(s)|0)],s.key).includes(n[1]%12)).length;if(L.length&&ok<L.length*.85){p.n[i]=[];if(tm==='no')p.n[i]=relate(s,p,'^',p.n[e.t])}}}
  s.mot=m;return s}
const prog=t=>parse(t).map(x=>place(x,0,'maj'));
function showTune(ci,m){const F=FEEL[m.f],x=CUES[ci],r=rngOf(m.seed+ci*977),free=[0,1,2,3,9].includes(ci);let ov;
  if(free&&F.own){const h=F.h[m.seed%F.h.length],A=prog(h[1]),B=prog(h[2]);ov={sc:h[0]};for(const k in x.p){const n=parse(x.p[k][0]).length,q=k==='B'?B:A;ov[k]=Array.from({length:n},(_,i)=>q[(k==='A'||k==='B'?i+q.length-Math.min(n,q.length):i)%q.length]);if(k==='C')ov[k][n-1]='7:7'}}
  const s=cue(x,ov);s.name=m.nm+': '+x.n.replace('Sting: ','');s.tm=TM[ci];s.fl=m.f;
  if(free&&m.f!=='show'){const l=words(F.lead),k=l[r()*l.length|0];s.ld.forEach((e,i)=>s.tracks[e.t].i=i?l[(l.indexOf(k)+1)%l.length]:k)}
  return newTune(s,m,r,free)}
function ownTheme(m){const F=FEEL[m.f],r=rngOf(m.seed),pk=a=>a[r()*a.length|0],h=F.h[m.seed%F.h.length],l=words(F.lead),a=pk(l),b=l[(l.indexOf(a)+1)%l.length];
  const s=fresh({name:m.nm+': theme',bpm:R(F.bpm[0]+r()*(F.bpm[1]-F.bpm[0])),swing:F.sw,scale:h[0],hour:19,set:'tv',grit:S.grit,spk:S.spk,order:[0,0,1,0]});s.fl=m.f;s.tm='norm';
  s.tracks[0].i=a;s.tracks[1].i=F.comp;s.tracks[1].v=66;s.tracks[2].i=F.bass;s.tracks[2].v=80;s.tracks[3].i='glock';s.tracks[3].v=52;s.tracks[4].i=F.pad||'warm';s.tracks[4].v=52;s.tracks[5].i=b;s.tracks[6].i=/brass|horn|mtpt/.test(b)?'horn':'strings';s.tracks[6].v=54;s.tracks[7].i=F.kit;s.ld=[];
  [0,1].forEach(x=>{const p=s.parts[x];p.c=prog(h[x+1]);p.n[1]=fillPart(F.cs,s,p,r);p.n[2]=fillPart(F.bs,s,p,r);p.n[7]=fillPart(F.dr,s,p,r);if(F.ps)p.n[4]=fillPart(F.ps,s,p,r,F.ps==='punch'?66:undefined);if(!x&&/show|cozy|tri|silly|myst/.test(m.f))p.n[3]=fillPart('twink',s,p,r);s.ld.push({p:x,t:x?5:0,d:x?[[6,'^']]:[],x:[]})});
  withForm(s,['A off=3,5,6','A hit','B','A','B off=1,7 e=0 rise cut=4','A hit k=1','A k=1 e=2 end']);return newTune(s,m,r,true)}
const hrs=h=>(h%12||12)+(h<12?' am':' pm');

/* ───────── State ───────── */
const COL=['#f0604f','#f0932b','#3f9d5a','#12999a','#3b82dd','#8461dc','#dd5aa4','#94694a'];
const MOVES='play',FLOAT=false,mode='song',tr=-1,pt=0;
let S=fresh({}),os=0,CARD=false;
const psteps=p=>spb(S)*S.parts[p].c.length;

/* ───────── Player ───────── */
let ac,G,on=false,pos,nt,vis=[],now=null,tick,endT;
const gk=()=>[S.grit,S.spk,S.mx,S.tracks.map(t=>t.i),S.ld?.map(e=>e.t)].join();
function reG(){if(!ac)return;graph.k=gk();const o=G;o.out.gain.setTargetAtTime(0,ac.currentTime,.015);setTimeout(()=>{o.live.forEach(s=>{try{s.stop()}catch{}});o.out.disconnect()},120);G=graph(ac)}
const sw=(k,s=S)=>{const f=k/4,r=s.swing/100;return f<=.5?f*2*r:r+(f-.5)*2*(1-r)};
const sdur=k=>(sw(k%4+1)-sw(k%4))*60/S.bpm;
const nlen=(st,l)=>{let d=0;for(let i=0;i<l;i++)d+=sdur(st+i);return Math.max(.05,d*.96)};
const partSec=p=>psteps(p)*15/S.bpm,songSec=()=>S.order.reduce((t,p)=>t+partSec(p),0);
function wake(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'balanced'});G=graph(ac)}if(ac.state!=='running')ac.resume()}
function step(){if(!on||ac.state!=='running')return;while(nt<ac.currentTime+(document.hidden?1.3:.18)){
  pos.p=S.order[pos.o];const sc=secOf(pos.o),len=psteps(pos.p);if(!pos.s)open(G,sc,nt,partSec(pos.p),S.parts[pos.p]);
  vis.push({t:nt,p:pos.p,s:pos.s,o:pos.o,hit:emit(G,S.parts[pos.p],sc,pos.s,len,nt),d:sdur(pos.s)});nt+=sdur(pos.s);
  if(++pos.s>=len){pos.s=0;if(++pos.o>=S.order.length){const end=nt,e=secOf(S.order.length-1);if(e.end)lastChord(G,end,e.k);nt=1e9;last=end+(e.end?3.4:.9);return}}}}
let last=0,clock;try{clock=new Worker(URL.createObjectURL(new Blob(['let t;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),25)}'])));clock.onmessage=step;clock.onerror=()=>{clock=null}}catch{clock=null}
// make every sample the song needs, a few at a time so the curtains stay smooth
async function warm(id){const seen=new Set();let t=performance.now();for(const pi of new Set(S.order))for(let ti=0;ti<8;ti++){const i=S.tracks[ti].i;for(const n of S.parts[pi].n[ti]){const k=isD(ti)?n[1]:cl(R(n[1]/12)*12,24,96),q=i+k;if(seen.has(q))continue;seen.add(q);for(let v=0;v<(I[i]?.vow?4:1);v++)buf(isD(ti)?'d':'i',i,k,v);if(performance.now()-t>14){await new Promise(r=>setTimeout(r));if(id!==turn)return false;t=performance.now()}}}return id===turn}
function start(){on=true;last=0;pos={o:0,p:0,s:0};nt=ac.currentTime+.35;vis=[];clearInterval(tick);clock?.postMessage(1);tick=setInterval(step,clock?200:25);step();for(const a of mlog){a.lo=99;a.hi=0}}
function halt(){on=false;clearInterval(tick);clock?.postMessage(0);reG();vis=[];now=null}

/* Section settings for a slot in the song order:
   off tracks left out, e 0 quiet 2 big, k semitones up, f filter opening, rise, hit, fill, cut (silent last steps), end (closing chord), solo spotlight on the melody, crisp quicker melody attacks, no overhang into rests */
const NOSEC={},secOf=i=>S.sec?.[i]||NOSEC;
const FILL=[[8,1,.6],[7,1,.35],[6,7,.7],[5,7,.5],[4,8,.8],[3,8,.55],[2,15,.8],[1,1,.95]];
function emit(g,P,sc,s,len,t){const hit=[],k=sc.k||0,cut=sc.cut?len-sc.cut:1e9;if(s>=cut)return hit;const ev=sc.e===0?.8:sc.e===2?1.08:1;
  P.n.forEach((L,ti)=>{if(sc.off?.includes(ti)||(sc.fill&&ti===7&&s>=len-8))return;const lead=S.ld?.some(e=>e.t===ti&&S.parts[e.p]===P),spot=(sc.solo?(lead?1.1:isD(ti)?.94:.87):1),sg=isD(ti)?0:Math.min(1,(S.tracks[ti].g||0)/100+(sc.solo&&lead?.35:0));
    for(const n of L)if(n[0]===s){let l=n[2],voice;if(sg&&!L.some(m=>m!==n&&m[0]===s)){let gap=len-s-l,from;for(const m of L){if(m[0]>s)gap=Math.min(gap,m[0]-s-l);if(m[0]+m[2]===s)from=m[1]+k}const qk=lead&&sc.crisp;if(gap>=4&&!qk&&sg>.5)l+=2;voice={a:sg,from,tie:gap===0,quick:qk?1:0}}
      l=Math.min(l,cut-s);sound(g,ti,isD(ti)?n[1]:n[1]+k,Math.min(lead?1.25:1,n[3]*ev*spot),t,nlen(s,l)*(voice?.tie?1.05:1)*(voice?.quick||1),undefined,voice);hit.push(ti)}});
  if(sc.fill&&!sc.off?.includes(7))for(const[b,p,v]of FILL)if(s===len-b){sound(g,7,p,v,t,.1);hit.push(7)}
  return hit}
let hiss;function open(g,sc,t,D,P){const f=g.sf.frequency,q=g.sg.gain;f.setValueAtTime(sc.f?450:20000,t);if(sc.f)f.exponentialRampToValueAtTime(19000,t+D*.94);q.setTargetAtTime(sc.e===0?.7:sc.e===2?1.08:1,t,.02);if(g.mx)g.wet.gain.setTargetAtTime(WET[sc.e??1]*MK.v,t,.05);
  if(sc.hit){sound(g,7,14,g.mx?.4:.75,t,.1);if(!P?.n[7].some(n=>!n[0]&&!n[1]))sound(g,7,0,.8,t,.1)}
  if(sc.rise){const cx=g.cx,w=Math.min(D,480/S.bpm),a=t+D-w-(sc.cut||0)*15/S.bpm;if(!hiss){hiss=new AudioBuffer({length:SR,numberOfChannels:1,sampleRate:SR});const d=hiss.getChannelData(0),r=rngOf(9);for(let i=0;i<SR;i++)d[i]=r()*2-1}
    const n=cx.createBufferSource(),b=fx(cx,['bandpass',500,1.4]),v=gn(cx,0);n.buffer=hiss;n.loop=true;b.frequency.setValueAtTime(450,a);b.frequency.exponentialRampToValueAtTime(7500,a+w);v.gain.setValueAtTime(.0008,a);v.gain.exponentialRampToValueAtTime(.2,a+w-.02);v.gain.linearRampToValueAtTime(0,a+w);n.connect(b);b.connect(v);v.connect(g.m);n.start(a);n.stop(a+w+.05);g.live.add(n)}}
function lastChord(g,t,k=0){const mi=/^(min|hm|phr|dor)$/.test(S.scale),c=mi?'0:m':'0:69',e=S.ld?.find(e=>e.p===S.order[S.order.length-1]),lt=e?e.t:0,l=near(S.key,74);
  voic(c,S.key,62).forEach((p,i)=>{sound(g,1,p+k,.75,t+i*.012,1.5)});voic(c,S.key,68).forEach(p=>sound(g,4,p+k,.7,t,1.5));sound(g,2,near(S.key,38)+k,.95,t,1.4);sound(g,lt,l+k,.95,t,1.5);sound(g,3,l+k+12>96?l+k:l+k+12,.6,t+.03,1);
  for(const[p,v]of[[0,.85],[14,.5],[1,.6],[9,.5]])sound(g,7,p,v,t,.1)}

/* ───────── The band ───────── */
const sc=$('scene');let X=sc.getContext('2d');const hopT=Array(8).fill(-9),fly=[];let sW=300,sH=100,sS=3;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mlog=Array.from({length:8},()=>({t:-9e9,ps:[60],dur:0,n:0,lo:99,hi:0,d:{}}));
const hop=(i,ps,dur=260)=>{const a=mlog[i],T0=performance.now();a.t=T0;a.dur=dur;a.n++;if(ps?.length){a.ps=ps;for(const p of ps){a.lo=Math.min(a.lo,p);a.hi=Math.max(a.hi,p);a.d[p]=T0}}hopT[i]=T0;if(FLOAT)fly.push({i,t:performance.now(),d:(fly.length%3)-1});if(fly.length>40)fly.shift()};
const px=(x,y,w,h,c)=>{X.fillStyle=c;X.fillRect(R(x),R(y),w,h)};
const el=(cx,cy,rx,ry,c)=>{X.fillStyle=c;cx=R(cx);cy=R(cy);for(let y=-Math.floor(ry);y<=ry;y++){const w=Math.floor(rx*Math.sqrt(Math.max(0,1-(y/(ry+.35))**2)));X.fillRect(cx-w,cy+y,w*2+1,1)}};
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mx=(a,b,t)=>{a=hx(a);b=hx(b);return'#'+a.map((v,i)=>R(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const SKY=[[0,'#17204f','#3b4a8a'],[4.5,'#1d2659','#5a5a9c'],[6,'#6f8fd0','#ffc3a0'],[8,'#74c6f5','#e6f7ff'],[15,'#62bdf4','#d8f3ff'],[17.5,'#6aa6e8','#ffd9a0'],[19,'#7a62b5','#ff9d7d'],[20.5,'#2c2f73','#7a5aa5'],[24,'#17204f','#3b4a8a']];
const FUR=[['#f7efe6','#ffffff'],['#f3b562','#fff0d6'],['#8a5f45','#e7c7a3'],['#7cc46b','#d9f3c4'],['#ffe07a','#fff6cf'],['#e27b45','#fff3e6'],['#a9adc2','#eceef7'],['#7d6a94','#e6daf2']];
/* the score: scrolls past a marker in time with the music, one line for the tune and, with room, one for the bass */
const CLEF={t:['...##..','..#..#.','..#..#.','..#.##.','..###..','.##....','##.....','#..##..','#.####.','#.#.#.#','#...#.#','.#..#.#','..####.','....#..','.##.#..','.##.#..','..##...'],b:['.###...','#...#.#','##..#..','##..#.#','....#..','...#...','..#....','##.....'],s:['#.#','###','#.#','###','#.#'],f:['#..','#..','##.','#.#','##.'],e:['###','#.#','###','#.#','###'],r:['#..','.#.','##.','#..','.#.'],q:['##','.#','#.','#.']};
const bmp=(b,x,y,c)=>b.forEach((l,j)=>{for(let i=0;i<l.length;i++)if(l[i]==='#')px(x+i,y+j,1,1,c)}),DIA=[0,0,1,2,2,3,3,4,5,5,6,6],ACC=[0,1,0,-1,0,0,1,0,-1,0,-1,0],dia=p=>7*Math.floor(p/12)+DIA[p%12];
const PAPER='#fff4d2',INK='#43344f';
function voiceOf(P,pi,sc){const ok=i=>!sc.off?.includes(i)&&P.n[i].length,e=S.ld?.find(e=>e.p===pi&&ok(e.t));if(e)return e.t;for(const i of[0,5,6,3])if(ok(i)&&P.n[i].length>3&&new Set(P.n[i].map(n=>n[0])).size===P.n[i].length)return i;let b=-1,n=0;for(const i of[0,5,6,3,1,4])if(ok(i)&&P.n[i].length>n){n=P.n[i].length;b=i}return b}
function stave(L,X0,rel,SP,yb,low,shift,k,col,cur,x1,x2){const pos=n=>dia(n[1]+k-shift)-low,Y=d=>R(yb-cl(d,-5,15)*1.5),done=new Set(),W=spb(S);
  const N=L.map(n=>({n,x:R(X0+(rel+n[0])*SP),d:cl(pos(n),-5,15)})).filter(o=>o.x>x1-10&&o.x<x2+90).sort((a,b)=>a.n[0]-b.n[0]);
  const ink=o=>{const a=rel+o.n[0];return x1<30&&CARD?mx(INK,col,.35):a<=.02&&-a<o.n[2]?col:a<0?mx(col,PAPER,.5):INK},live=o=>on&&rel+o.n[0]<=.02&&-(rel+o.n[0])<Math.min(2.5,o.n[2]);
  N.forEach((o,i)=>{const[a,p,l]=o.n,c=ink(o),y=Y(o.d)-(live(o)?1:0),x=o.x,ac=ACC[(p+k)%12];
    if(live(o)){X.globalAlpha=.35;el(x+1,y,4,3,col);X.globalAlpha=1}
    for(let q=10;q<=o.d;q+=2)px(x-1,Y(q),6,1,'#b08a5c');for(let q=-2;q>=o.d;q-=2)px(x-1,Y(q),6,1,'#b08a5c');
    px(x+1,y-1,3,1,c);px(x,y,4,1,c);px(x,y+1,3,1,c);if(l>=8)px(x+1,y,2,1,PAPER);
    if(ac)bmp(ac>0?CLEF.s:CLEF.f,x-4,y-(ac>0?2:3),c);if([3,6,7,12,14].includes(l))px(x+5,y+(o.d%2?0:-1),1,1,c);
    if(l>=16||done.has(i))return;
    let g=[o];if(l<4)for(let j=i+1;j<N.length&&N[j].n[2]<4&&(N[j].n[0]>>2)===(a>>2);j++){if(N[j].n[0]!==a)g.push(N[j]);done.add(j)}
    const up=g.reduce((t,q)=>t+q.d,0)/g.length<4,ys=g.map(q=>Y(q.d)),tip=up?Math.min(...ys)-8:Math.max(...ys)+8;
    for(const q of g){const qx=q.x+(up?3:0),qy=Y(q.d);px(qx,Math.min(qy,tip),1,Math.abs(qy-tip)+1,ink(q))}
    if(g.length>1){const a0=g[0].x+(up?3:0),b0=g[g.length-1].x+(up?3:0);px(a0,tip-(up?0:1),b0-a0+1,2,ink(g[g.length-1]));for(let j=1;j<g.length;j++)if(g[j].n[2]===1&&g[j-1].n[2]===1){const u=g[j-1].x+(up?3:0);px(u,tip+(up?3:-3),g[j].x+(up?3:0)-u+1,1,ink(g[j]))}}
    else if(l<4){const fx0=x+(up?3:0);for(let f=0;f<(l===1?2:1);f++){const fy=tip+(up?f*2:-f*2);px(fx0+1,fy,1,1,c);px(fx0+2,fy+(up?1:-1),1,2,c)}}});
  // rests
  let at=0;const len=L.len,ends=[...L].sort((a,b)=>a[0]-b[0]);const rest=(a,b)=>{while(a<b){let z=16;while(z>1&&(a%z||a+z>b||z>W))z/=2;const x=R(X0+(rel+a+(z>=8?z/2-.5:0))*SP);if(x>x1-6&&x<x2+6){const c=mx(INK,PAPER,rel+a<0?.6:.25);if(z===16)px(x,yb-9,4,2,c);else if(z===8)px(x,yb-8,4,2,c);else if(z===4)bmp(CLEF.r,x,yb-8,c);else if(z===2)bmp(CLEF.q,x,yb-7,c)}a+=z}};
  for(const n of ends){if(n[0]>at)rest(at,n[0]);at=Math.max(at,n[0]+n[2])}rest(at,len)}
function score(x,y,w,h,hang,card){if(h<24)return;const grand=!card&&h>=50,song=true,SP=card?4.4:5,run=!card&&on&&now&&ac,fr=run?now.s+cl((ac.currentTime-now.t)/now.d,0,1):0,cur=still?Math.floor(fr/spb(S))*spb(S):fr;
  let o=run?now.o:cl(os,0,S.order.length-1);const at=i=>song?{p:S.order[i],sc:secOf(i)}:{p:run?now.p:pt,sc:NOSEC},nxt=i=>song?i+1<S.order.length?i+1:S.once?-1:0:i,prv=i=>song?i-1:run?i:-1;if(song&&o>=S.order.length)o=0;
  for(const c of[x+9,x+w-10])for(let j=hang;j<y;j+=2)px(c,j,1,1,'#ffd34d');
  px(x+2,y+3,w,h,'#00000038');px(x,y,w,h,PAPER);px(x,y,w,1,'#fffbe9');px(x,y+h-1,w,1,'#dcc08a');
  const tb=y+(grand?R(h*.3)+6:R(h*.5)+2),bb=y+R(h*.77)+6,cx0=x+14,ph=x+14+(card?7:R((w-14)*.2));
  for(const b of grand?[tb,bb]:[tb])for(let j=0;j<5;j++)px(x,b-j*3,w,1,'#d9bd8a');
  X.save();X.beginPath();X.rect(cx0,y,x+w-cx0,h);X.clip();
  if(!card)px(ph+1,y+1,1,h-2,'#f6b9a9');
  const one=(i,start)=>{const{p,sc}=at(i),P=S.parts[p],len=psteps(p),rel=start-cur,k=sc.k||0,v=voiceOf(P,p,sc);
    for(let b=0;b<len;b+=spb(S)){const bx=R(ph+(rel+b)*SP)-3;if(bx>cx0&&bx<x+w){for(const l of grand?[tb,bb]:[tb])px(bx,l-12,1,13,b?'#b08a5c':INK)}}
    if(v>=0){const L=P.n[v].filter(n=>n[0]<len-(sc.cut||0));L.len=len;const m=L.reduce((t,n)=>t+n[1],0)/(L.length||1)+k,sh=R((m-72)/12)*12;if(i===o&&start===0)one.sh=sh;stave(L,ph,rel,SP,tb,37,sh,k,COL[v],cur,cx0,x+w)}
    if(grand&&!sc.off?.includes(2)&&P.n[2].length){const L=P.n[2].slice();L.len=len;const m=L.reduce((t,n)=>t+n[1],0)/L.length+k;stave(L,ph,rel,SP,bb,25,R((m-50)/12)*12,k,COL[2],cur,cx0,x+w)}return len};
  const b=card?-1:prv(o);if(b>=0){const l=psteps(at(b).p);one(b,-l)}
  let i=o,t=0;for(let q=0;q<5&&i>=0&&(t-cur)*SP<w;q++){t+=one(i,t);i=nxt(i)}
  X.restore();
  if(!card)for(const d of[0,1,2])px(ph-1+d,y+1+(d===1?1:0),1,1,'#e8503f');if(!card){px(ph-1,y,5,1,'#e8503f');px(ph,y+1,3,1,'#e8503f');px(ph+1,y+2,1,1,'#e8503f')}
  bmp(CLEF.t,x+4,tb-14,INK);if(one.sh>0)bmp(CLEF.e,x+6,tb-20,mx(INK,PAPER,.3));if(one.sh<0)bmp(CLEF.e,x+6,tb+4,mx(INK,PAPER,.3));if(grand)bmp(CLEF.b,x+4,bb-12,INK);
  for(const q of[x-4,x+w]){px(q,y-3,4,h+6,'#b86f2b');px(q+1,y-3,1,h+6,'#ffd98a');px(q,y-4,4,2,'#ffd34d');px(q,y+h+2,4,2,'#ffd34d')}}
function studio(W,H,ms,tm){const fl=R(Math.max(H*.7,H-38)),[CU,BK]=(FEEL[S.fl]||FEEL.show).col,C2=mx(CU,'#1d1030',.25),C3=mx(CU,'#ffffff',.18),K2=mx(BK,'#ffffff',.09),K3=mx(BK,'#ffffff',.17),beat=now?now.s>>2:R(tm*2);
  for(let x=0;x<W;x+=8){const e=Math.abs(x-W/2)/W;px(x,0,8,fl,e>.33?CU:BK);if(e>.33){px(x,0,2,fl,C2);px(x+5,0,2,fl,C3)}}
  for(let i=0;i<9;i++){const a=i/8*Math.PI,cx=W/2,cy=fl;for(let j=14;j<H;j+=2){const x=cx+Math.cos(a)*j*1.5,y=cy-Math.sin(a)*j;if(Math.abs(x-cx)<W*.33&&y>0)px(x-1,y,3,2,(i+beat)%2?K3:K2)}}
  const sw=Math.min(118,W*.5),sx=R(W/2-sw/2),sy=H>190?R(fl*.42):12;px(sx,sy,sw,22,'#8a2338');px(sx+2,sy+2,sw-4,18,'#ffd34d');px(sx+4,sy+4,sw-8,14,'#e8503f');
  [0,1,2,3].forEach((_,i)=>{const g=['01111000011000011110','10011001111110011001','01101001100110010110','10011001101111111001'][i],k=sw<90?1:2;for(let q=0;q<20;q++)if(g[q]==='1')px(W/2-(k*19)/2+i*k*5+(q%4)*k,sy+11-k*2.5+(q>>2)*k,k,k,'#fff6d8')});
  for(let x=0;x<=sw;x+=6)for(const y of[sy,sy+21])px(sx+x-1,y-1,2,2,(x/6+beat)%2?'#fff6c9':'#d98a1f');
  for(const d of[-1,1])for(let y=0;y<fl;y++){const w=(y/fl)*26;X.globalAlpha=.1;px(W/2+d*W*.4-d*y*.5-w/2,y,w,1,'#fff6c9');X.globalAlpha=1}
  const pw=R(Math.max(W*.64,Math.min(W-22,176))),py=sy+26;score(R(W/2-pw/2),py,pw,R(Math.min(66,H-46-py)),sy+22);
  px(0,fl,W,H-fl,'#f3b65a');for(let x=-H;x<W+H;x+=14)for(let y=fl;y<H;y+=1)if(((y-fl)>>3)%2^(((x/14)|0)&1))px(W/2+(x-W/2)*(1+(y-fl)/H*.8),y,8,1,'#e89f43');px(0,fl,W,2,'#fff1c4');px(0,fl+2,W,1,'#b86f2b')}
function band(ms){
  places();const W=sW,H=sH,h=S.hour,k=SKY.findIndex(s=>s[0]>h)-1,a=SKY[k],b=SKY[k+1],f=(h-a[0])/(b[0]-a[0]),c1=mx(a[1],b[1],f),c2=mx(a[2],b[2],f),gy=R(Math.max(H*.62,H-48)),TV=S.set==='tv',nite=TV?0:h<5||h>=20?1:h<7||h>=18.5?.45:0,tm=still?0:ms/1000;
  if(TV)studio(W,H,ms,tm);else{
  for(let i=0;i<9;i++)px(0,i*gy/8,W,Math.ceil(gy/8)+1,mx(c1,c2,i/8));
  if(nite===1)for(let i=0;i<46;i++){const x=(i*73.7)%W,y=(i*37.3)%(gy*.8);px(x,y,1,1,(i+R(tm*1.5))%7?'#dfe6ff':'#8b97d6')}
  const day=h>=6&&h<19,q=day?(h-6)/13:((h+24-19)%24)/11,sx=W*(.08+.84*q),sy=gy*.75-Math.sin(q*Math.PI)*gy*.55;
  if(day){el(sx,sy,9,9,'#fff3b8');el(sx,sy,7,7,'#ffd95c')}else{el(sx,sy,8,8,'#fff6d8');el(sx+4,sy-2,7,7,mx(c1,c2,cl(sy/gy,0,1)))}
  for(let i=0;i<4;i++){const x=((i*W/3.2+tm*(2+i*.6))%(W+50))-25,y=8+(i*17)%(gy*.4),c=mx('#ffffff',c1,nite*.75);el(x,y,11,3,c);el(x-4,y-3,5,4,c);el(x+4,y-2,4,3,c)}
  const L=(c)=>mx(c,'#1b2458',nite*.55);
  for(let x=0;x<W;x+=2){const y=gy-13-Math.sin(x*.028+1)*8-Math.sin(x*.061)*3;px(x,y,2,H-y,L('#8fd49a'))}
  for(let x=0;x<W;x+=2){const y=gy-3-Math.sin(x*.02+4)*5;px(x,y,2,H-y,L('#66bf74'))}
  // cottage
  const cx=R(W*.14),cy=gy+3,lit=nite?'#ffe27a':'#a9e2f2';px(cx-15,cy-17,30,17,L('#fff1d8'));px(cx-15,cy-4,30,4,L('#e2c7a4'));for(let i=0;i<11;i++)px(cx-19+i*1.4,cy-18-i,38-i*2.8,1,L(i%3?'#e8664f':'#c94d3b'));px(cx+7,cy-31,5,8,L('#b98d6c'));if(!still)for(let i=0;i<3;i++){const t=(tm*.35+i/3)%1;el(cx+9+Math.sin(t*6)*2,cy-33-t*13,1+t*2,1+t*2,mx('#ffffff',c1,.3+t*.6))}px(cx-3,cy-11,7,11,L('#8f5b3c'));px(cx+1,cy-6,1,1,'#ffd95c');for(const wx of[cx-12,cx+7]){px(wx,cy-13,6,6,L('#8f5b3c'));px(wx+1,cy-12,4,4,lit)}
  // trees
  for(const[tx,s,fr]of[[.3,1,'#ff6b57'],[.44,.75,'#ffb03a'],[.7,.8,'#ff6b57'],[.93,1.1,'#ffb03a']]){const x=W*tx,y=gy+4-(1-s)*8;px(x-2,y-10*s,4,10*s,L('#8f5b3c'));el(x,y-18*s,12*s,10*s,L('#2f9457'));el(x-1,y-20*s,10*s,8*s,L('#45b069'));el(x-4*s,y-23*s,4*s,2.5*s,L('#7bd188'));for(const[u,v]of[[-6,-15],[5,-20],[2,-12]])px(x+u*s,y+v*s,2,2,L(fr))}
  // pond
  const pY=gy+9,pX=W*.84;el(pX,pY,W*.13,6,L('#4da35c'));el(pX,pY,W*.125,5,L('#58b9e8'));for(let i=0;i<5;i++)px(pX-W*.09+((i*23+tm*4)%(W*.17)),pY-3+i*1.4,5,1,L('#bdeaff'));el(pX+W*.05,pY+2,4,1.5,L('#6fd06b'));
  px(0,gy+13,W,H,L('#7ed07a'));for(let i=0;i<W/5;i++){const x=(i*31.7)%W,y=gy+15+(i*13)%(H-gy-14);px(x,y,1,2,L('#5bb661'));px(x+2,y+1,1,1,L('#5bb661'))}
  for(let i=0;i<9;i++){const x=(i*61+17)%W,y=H-3-(i*7)%12;px(x-1,y,3,1,i%2?'#ffffff':'#ffd9ec');px(x,y-1,1,3,i%2?'#ffffff':'#ffd9ec');px(x,y,1,1,'#ffd95c')}
  }
  // lantern string, one bulb per track
  for(let x=0;x<W;x++)px(x,3+Math.sin(x/W*Math.PI*4)**2*5,1,1,mx('#43344f',c1,.3));
  for(let i=0;i<8;i++){const x=(i+.5)*W/8,g=cl(1-(ms-hopT[i])/350,0,1),y=5+Math.sin(x/W*Math.PI*4)**2*5;if(g>0||nite){X.globalAlpha=.18+g*.35;el(x,y+2,5+g*3,5+g*3,COL[i]);X.globalAlpha=1}el(x,y+2,2,2,g>.05?'#fff6c9':COL[i])}
  if(!TV){const w=R(Math.max(W*.64,Math.min(W-22,176))),y=H>190?R(H*.34):19;for(const q of[-1,1])for(let j=9;j<y;j++)if(j%3)px(W/2+q*(w/2-8),j,1,1,'#ffd34d');score(R(W/2-w/2),y,w,R(Math.min(62,H-46-y)),y)}
  if(star>=0){const u=R(W/2);if(TV){px(u-14,H-5,29,5,'#8a2338');px(u-14,H-6,29,2,'#ffd34d')}else{el(u,H-5,12,2,'#c99a63');px(u-12,H-5,25,5,'#a8744a')}}
  for(const i of[...Array(8).keys()].filter(i=>i!==star).sort((a,b)=>by(a)-by(b)))critter(i,bx(i),by(i),ms);
  // the singer is drawn last and a quarter bigger once they reach the middle
  if(star>=0){const x=R(bx(star)),k=Math.abs(x-W/2)<W*.1?1.25:1;X.save();X.translate(x,R(by(star)));X.scale(k,k);critter(star,0,0,ms);X.restore()}
  for(let i=fly.length-1;i>=0;i--){const p=fly[i],t=(ms-p.t)/900;if(t>1||t<0){if(t>1)fly.splice(i,1);continue}const x=bx(p.i)+p.d*6+Math.sin(t*7)*2,y=by(p.i)-(p.i===star?(TV?35+t*5:40+t*21):TV?29+t*7:32+t*22);X.globalAlpha=1-t*t;px(x,y,1,6,'#fff');px(x-2,y+5,3,2,'#fff');px(x+1,y,2,2,COL[p.i]);px(x-2,y+5,2,1,COL[p.i]);X.globalAlpha=1}}
const home=i=>(i+1)*sW/9,pos2=[];let star=-1;
// who has the tune now; looks a moment ahead so the next singer is already walking when the section turns
function singer(){if(!on||!now)return-1;let p=now.p,o=now.o,sc=mode==='song'?secOf(o):NOSEC;if(mode==='song'&&psteps(p)-now.s<=4){const n=o+1<S.order.length?o+1:S.once?-1:0;if(n>=0){o=n;p=S.order[n];sc=secOf(n)}}return S.parts[p]?voiceOf(S.parts[p],p,sc):-1}
function places(){star=singer();const rest=[...Array(8).keys()].filter(i=>i!==star),nl=star<0?0:rest.filter(i=>i<4).length,SL=[0,0,0,[.08,.2,.32],[.06,.155,.25,.345]];
  for(let i=0;i<8;i++){let x=home(i),y=sH-(i%2?5:15);if(star>=0){if(i===star){x=sW/2;y=sH-6}else{const k=rest.indexOf(i);x=sW*(k<nl?SL[nl][k]:1-SL[7-nl][6-k])}}
    const q=pos2[i];if(!q||still||q.w!==sW)pos2[i]={x,y,w:sW,m:0};else{const dx=x-q.x;q.x+=Math.abs(dx)<.6?dx:dx*.17;q.y+=(y-q.y)*.17;q.m=Math.min(1,Math.abs(dx)/14)}}}
const bx=i=>pos2[i]?pos2[i].x:home(i),by=i=>pos2[i]?pos2[i].y:sH-(i%2?5:15);
/* How the critters move: 'play' has them really play, 'hop' is the original hop and sing */
const seg=(x0,y0,x1,y1,w,c)=>{const n=Math.max(1,R(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));for(let j=0;j<=n;j++)px(x0+(x1-x0)*j/n,y0+(y1-y0)*j/n,w,w,c)};
function perform(i,n,x,y,ms,A,held,fu,sh,c){
  const dk='#33263f',gold='#f2c13c',wd='#a8683c',wd2='#7c4a2b',since=ms-A.t,k=still?0:cl(1-since/190,0,1),lp=(a,b,t)=>a+(b-a)*t,rg=Math.max(5,A.hi-A.lo),at=p=>cl((p-A.lo)/rg,0,1),lo=Math.min(...A.ps),hi=Math.max(...A.ps),two=A.ps.length>1,odd=A.n%2,wob=still?0:Math.sin(ms/45);
  const arm=(sd,hx,hy)=>{seg(x+sd*5-(sd>0?1:0),y-10,hx,hy,2,sh);px(hx,hy,3,2,fu)};
  if(isD(i)){ // sticks go to whichever drum was hit
    const D=(...p)=>still?0:Math.max(0,...p.map(q=>cl(1-(ms-(A.d[q]??-9e9))/170,0,1))),kick=D(0),sn=D(1,2,10,13,15),hat=D(3,4,5,9,12,14),tom=D(6,7,8,11);
    px(x+10,y-12,1,12,'#8f8aa3');px(x+7,y-13+(hat>.5?1:0),7,1,gold);px(x+7,y-11,7,1,'#d9a21b');
    px(x-12,y-8+(sn>.6?1:0),7,4,'#e8e4f2');px(x-12,y-8+(sn>.6?1:0),7,1,'#fff');px(x-12,y-5,7,1,c);px(x-9,y-4,1,4,'#8f8aa3');
    px(x+2,y-10+(tom>.6?1:0),5,3,c);px(x+2,y-10+(tom>.6?1:0),5,1,'#fff7e6');
    el(x,y-3,6,4,mx(c,dk,.25));el(x,y-3,kick>.4?5:4,3,'#fff7e6');px(x-1,y-4,3,2,kick>.3?gold:c);
    const lx=lp(x-11,x-9,sn),ly=lp(y-17,y-9,sn),R0=hat>=tom?[x+9,y-14,hat]:[x+4,y-11,tom],rx=lp(x+10,R0[0],R0[2]),ry=lp(y-19,R0[1],R0[2]);
    seg(x-7,y-11,lx-2,ly-2,1,'#6b3f22');px(lx-3,ly-3,2,2,'#fff1c4');px(x-8,y-12,3,2,fu);seg(x+7,y-11,rx+1,ry-1,1,'#6b3f22');px(rx+1,ry-2,2,2,'#fff1c4');px(x+6,y-12,3,2,fu);return}
  if(/^(epiano|felt|toy|organ|warm)$/.test(n)){ // paws press the keys they play, low notes left
    const b={felt:wd2,toy:'#e8503f',organ:wd,warm:'#5f6fb0'}[n]||'#4a4358';px(x-9,y-3,1,4,dk);px(x+9,y-3,1,4,dk);px(x-10,y-6,21,4,b);px(x-10,y-6,21,1,mx(b,'#ffffff',.3));px(x-9,y-8,19,2,'#fff');for(let j=-8;j<9;j+=2)px(x+j,y-8,1,1,dk);
    const X=p=>R(x-9+at(p)*15),L=two||!odd,Rt=two||odd,lx=L?X(lo):x-7,rx=Rt?Math.max(X(hi),two?X(lo)+4:-99):x+5;
    if(k>.05){if(L)px(lx,y-8,3,2,gold);if(Rt)px(rx,y-8,3,2,gold)}
    arm(-1,lx,y-(L?lp(13,9,k):12));arm(1,rx,y-(Rt?lp(13,9,k):12));return}
  if(n==='accord'){const w=still?5:R(5+3*Math.sin(held?since/Math.max(200,A.dur)*Math.PI:0));px(x-w-4,y-11,4,8,c);px(x+w+1,y-11,4,8,c);for(let j=-w;j<=w;j++)px(x+j,y-10+(Math.abs(j)%2),1,6,j%2?'#e8503f':'#fff1c4');px(x+w+2,y-10+(A.n%3)*2,2,2,'#fff');arm(-1,x-w-5,y-8);arm(1,x+w+3,y-8);return}
  if(/^(xylo|marimba|vibes|glock|steel)$/.test(n)){ // mallets land on the right bar
    const B=7,hitB=A.ps.map(p=>R(at(p)*(B-1))),cols=n==='marimba'?Array(7).fill(wd):n==='vibes'?Array(7).fill('#b9c4dc'):n==='steel'?Array(7).fill('#9fb0c8'):['#ff7a6b','#ffa94d','#ffd34d','#7bd188','#58b9e8','#7f8cf0','#c39bf0'],bx=b=>x-10+b*3;
    px(x-9,y-3,1,4,dk);px(x+9,y-3,1,4,dk);px(x-10,y-5,21,1,wd2);
    for(let b=0;b<B;b++){const on=k>.05&&hitB.includes(b);px(bx(b),y-9+(on&&k>.5?1:0),2,5-(b>>1),on?'#fff6c9':cols[b])}
    const m=(sd,b,go)=>{const hx=x+sd*7,tx=lp(x+sd*13,bx(b)+.5,go),ty=lp(y-21,y-11,go);seg(hx,y-11,tx,ty,1,'#6b3f22');px(tx-1,ty-2,3,4,'#6b3f22');px(tx-2,ty-1,5,2,'#6b3f22');px(tx-1,ty-1,3,2,n==='glock'?'#ffd34d':n==='vibes'?'#8fd0ff':'#ff6b57');px(hx-1,y-12,3,2,fu)};
    m(-1,two?Math.min(...hitB):hitB[0],two||!odd?k:0);m(1,two?Math.max(...hitB):hitB[0],two||odd?k:0);return}
  if(n==='kalimba'||n==='mbox'){px(x-5,y-10,11,7,wd);px(x-5,y-10,11,1,mx(wd,'#ffffff',.3));if(n==='kalimba'){const b=R(at(hi)*4);for(let j=0;j<5;j++)px(x-4+j*2,y-10,1,j===b&&k>.1?3:5-Math.abs(j-2),j===b&&k>.1?'#fff':'#d5dcea');arm(-1,x-6,y-(!odd&&k>.4?7:9));arm(1,x+4,y-(odd&&k>.4?7:9))}
    else{const a=still?0:(held||since<700?ms/110:0),cx=x+8,cy=y-7;px(x-3,y-8,7,3,gold);for(let j=0;j<3;j++)px(x-2+j*2+(R(ms/90)+j)%2,y-7,1,1,wd2);px(x+6,cy,2,1,'#d5dcea');const hx=cx+Math.cos(a)*3,hy=cy+Math.sin(a)*3;seg(cx,cy,hx,hy,1,'#d5dcea');arm(-1,x-6,y-7);arm(1,hx,hy-1)}return}
  if(n==='upright'){ // big double bass, plucked at the side
    px(x+9,y-27,2,17,wd2);px(x+8,y-29,4,3,wd2);el(x+10,y-10,4,3,wd);el(x+10,y-4,5,4,wd);px(x+6,y-7,9,1,mx(wd,dk,.3));for(const q of[0,1])px(x+9+q+(k>.1&&q===0?R(wob):0),y-24,1,21,'#ffe9b0');px(x+8,y-4,5,1,dk);
    arm(-1,lp(x+4,x+10,k),y-6);px(x+8,R(y-25+at(hi)*9),3,2,fu);seg(x+5,y-10,x+7,y-18+R(at(hi)*5),1,sh);return}
  if(/^(nylon|uke|banjo|fretless|slap)$/.test(n)){ // one paw frets, the other strums down then up
    const bass=/fretless|slap/.test(n),nl=bass?14:n==='uke'?8:11,bc=n==='banjo'?'#fff1dc':n==='slap'?'#d8432f':n==='fretless'?'#3b82dd':n==='uke'?'#d99a5b':wd,bw=n==='uke'?3:4;
    el(x-3,y-6,bw+1,bw,mx(bc,dk,.35));el(x-3,y-6,bw,bw-1,bc);if(!bass&&n!=='uke')el(x+1,y-7,2,2,bc);px(x-4,y-7,2,2,bass?'#fff1c4':dk);
    seg(x,y-8,x+nl,y-11,2,wd2);px(x+nl,y-13,2,4,bc);seg(x-6,y-5,x+nl-1,y-10+(k>.1?R(wob*.6):0),1,'#fff1c4');
    const f=1-at(hi);arm(1,R(x+3+f*(nl-5)),R(y-9-f*2));
    const dir=odd?1:-1,sy=n==='slap'?lp(y-9,y-6,k):lp(y-6+dir*4,y-6-dir*3,k);seg(x-6,y-10,x-5,sy,2,sh);px(x-5,R(sy),3,2,fu);return}
  if(n==='harp'){px(x+4,y-23,1,21,gold);seg(x+4,y-23,x+12,y-19,2,gold);seg(x+12,y-18,x+6,y-2,2,mx(gold,dk,.25));for(let j=0;j<4;j++){const on=k>.1&&R(at(hi)*3)===j;px(x+6+j*2+(on?R(wob):0),y-20+j,1,14-j*3,on?'#fff':'#fff1c4')}arm(-1,lp(x+3,x+5,!odd?k:0),y-10);arm(1,lp(x+10,x+7,odd?k:0),y-13);return}
  if(n==='koto'){px(x-11,y-6,23,3,wd);px(x-11,y-6,23,1,mx(wd,'#ffffff',.35));for(let j=0;j<6;j++)px(x-9+j*4,y-8,1,2,'#fff1dc');px(x-10,y-7+(k>.2?R(wob*.5):0),21,1,'#fff1c4');px(x-9,y-3,2,3,wd2);px(x+8,y-3,2,3,wd2);const q=R(x-8+at(hi)*14);arm(-1,odd?x-8:q,y-(!odd&&k>.4?8:11));arm(1,odd?q:x+6,y-(odd&&k>.4?8:11));return}
  if(n==='strings'||n==='pizz'){ // fiddle under the chin, bow across or a plucking paw
    el(x+7,y-11,3,2,wd);el(x+4,y-11,2,2,wd);seg(x+9,y-11,x+15,y-10,1,wd2);px(x+15,y-12,1,3,wd2);seg(x+3,y-12,x+14,y-11,1,'#fff1c4');px(R(x+11+(1-at(hi))*2),y-10,3,2,fu);
    if(n==='strings'){const t=held?cl(since/Math.max(180,A.dur),0,1):1,b=R((odd?t:1-t)*10-5);seg(x+5+b-7,y-4+0,x+5+b+4,y-16,1,'#f4ead8');px(x+5+b-8,y-4,3,2,dk);arm(-1,x+5+b-8,y-4)}else arm(-1,lp(x+4,x+6,k),lp(y-7,y-12,k));return}
  if(n==='critter'||n==='choir'){const w=held&&!still?R(Math.sin(ms/160)):0;px(x+4,y-13,3,3,'#cfd4e6');px(x+5,y-10,1,4,dk);arm(1,x+4,y-8);arm(-1,x-10,held?y-13+w:y-6);return}
  if(n==='pulseL'||n==='chipB'){px(x-7,y-10,15,7,'#dfe3f0');px(x-7,y-4,15,1,'#aeb4cc');px(x-3,y-9,7,4,'#5f8f6a');if(held)px(x-2+R(at(hi)*4),y-8+(A.n%3),2,1,'#d9f3c4');px(x-6,y-7,2,2,dk);px(x+5,y-7,2,2,'#e8503f');arm(-1,x-8,y-(!odd&&k>.4?7:9));arm(1,x+5,y-(odd&&k>.4?7:9));return}
  // everything blown: the instrument lifts while the note lasts, paws work the keys
  const up=held&&!still?R(1+Math.min(1,since/250)):0,f=odd&&k>.2?1:0,air=(ax,ay)=>{if(held&&!still)for(let q=0;q<2;q++){const t=((ms/260+q*.5)%1);X.globalAlpha=.75*(1-t);px(ax+t*6,ay-1-q,1,2+q,'#fff');X.globalAlpha=1}};
  if(n==='flute'){const b=y-13;seg(x-2,b,x+12,b-up+1,1,'#e9edf7');seg(x-2,b+1,x+12,b-up+2,1,'#aeb8cf');arm(1,x+8,b-R(up*.6)+(f?1:2));arm(-1,x+3,b+(f?2:1));air(x-1,b-3);return}
  if(n==='mtpt'){const e=y-13-up*2;seg(x+2,y-13,x+11,e,2,gold);px(x+4,y-10-up,5,1,mx(gold,dk,.25));px(x+11,e-1,1,4,gold);px(x+12,e-2,2,6,gold);px(x+14,e-1,2,4,'#8f5a34');for(let j=0;j<3;j++)px(x+5+j*2,y-15-up+(k>.2&&(A.ps[0]+j)%3===0?1:0),1,2,'#fff6c9');arm(1,x+6,y-13-up+(f?1:0));arm(-1,x+4,y-9-up);air(x+16,e);return}
  if(n==='brass'){const e=y-13-up,sl=R((1-at(hi))*5);const B1='#a86a10',B2='#f7c948';seg(x+2,y-13,x+9,e,2,B1);seg(x+2,y-13,x+9,e,1,B2);px(x+9,e-4,2,6,B1);px(x+11,e-5,2,8,B1);px(x+11,e-4,1,6,B2);seg(x+2,y-10,x+9+sl,e+3,1,B1);px(x+9+sl,e+3,2,3,B2);seg(x+3,y-8,x+9+sl,e+5,1,B1);arm(1,x+8+sl,e+3);arm(-1,x+2,y-11);air(x+12,e);return}
  if(n==='horn'){const cy=y-10-up;el(x+7,cy,5,4,gold);el(x+7,cy,3,2,mx(c,dk,.1));el(x+7,cy,2,1,gold);seg(x+2,y-13,x+5,cy-3,1,gold);px(x+11,cy+1,2,5,gold);px(x+13,cy,1,7,'#ffe08a');arm(-1,x+4,cy-(f?1:0));arm(1,x+11,cy+3);air(x+14,cy+2);return}
  if(n==='ocarina'){el(x+1,y-12,4,2,'#3f9fb0');px(x-1,y-13+(f?0:1),1,1,dk);px(x+2,y-12,1,1,dk);px(x+4,y-13+(f?1:0),1,1,dk);arm(-1,x-5,y-12+(f?0:1));arm(1,x+4,y-12+(f?1:0));air(x+1,y-15);return}
  if(n==='whistle'){px(x-1,y-14,3,2,'#8c2f3d');if(!held)px(x-1,y-14,3,1,dk);arm(-1,x-6,y-6);arm(1,x+4,y-6);air(x+3,y-14);return}
  if(n==='melod'){seg(x,y-12,x+3,y-9,1,'#fff1c4');px(x-7,y-9,17,2,'#fff');for(let j=-6;j<9;j+=2)px(x+j,y-9,1,1,dk);px(x-7,y-7,17,3,'#12999a');const q=R(x-6+at(hi)*12);if(k>.05)px(q,y-9,3,2,gold);arm(1,q,y-(k>.35?10:12));arm(-1,x-8,y-6);return}
  { // clarinet and bassoon: held in front, bell swings up on a note
    const bn=n==='bassoon',b=bn?'#a3472f':dk,ex=x+(bn?7:8)+up,ey=y-(bn?1:3)-up*2;if(bn){seg(x+5,y-24+up,ex-1,ey,2,b);px(x+4,y-26+up,3,2,'#f4ead8');seg(x+1,y-13,x+5,y-14,1,'#d5dcea')}else{seg(x+1,y-13,ex,ey,2,b);px(ex-1,ey,5,2,b);for(let j=0;j<3;j++)px(x+3+j*2,y-11+j*2-up+(k>.2&&(A.ps[0]+j)%3===0?1:0),1,1,'#e9edf7')}
    arm(-1,x+2,y-11-(f?1:0));arm(1,x+5,y-7-up+(f?1:0));air(ex+3,ey-1)}}
const WIND=/^(flute|ocarina|whistle|clar|bassoon|melod|mtpt|brass|horn)$/;
function critter(i,x,g,ms){x=R(x);const t=S.tracks[i],d=(ms-hopT[i])/200,A=mlog[i],real=MOVES==='play',up=still||real?0:d<1?R(Math.sin(d*Math.PI)*4):0,bob=on&&!still&&now?now.s%4<2?0:1:0,wk=pos2[i]?.m>.12?R(Math.abs(Math.sin(ms/70))*3):0,dip=!real||still?0:ms-A.t<A.dur&&WIND.test(t.i)?-1:/^(epiano|felt|toy|organ|warm|xylo|marimba|vibes|glock|steel)$/.test(t.i)||isD(i)?ms-A.t<110?1:0:0,y=R(g)-up+bob-wk+dip,[fu,li]=FUR[i],sh=mx(fu,'#43344f',.22),c=COL[i],held=ms-A.t<A.dur,voc=/^(critter|choir)$/.test(t.i),blow=real&&ms-A.t<A.dur&&WIND.test(t.i),sing=real?voc&&held:d<1.2,nap=blow&&A.dur>520,dk='#33263f';
  X.globalAlpha=.22;el(x,R(g)+1,8,1.6,'#1d3a2a');X.globalAlpha=1;
  if(i===0){for(const e of[-5,3]){px(x+e,y-33+(e>0&&sing?2:0),3,12,fu);px(x+e+1,y-31,1,8,'#ffb3b3')}}
  if(i===1||i===5)for(const e of[-1,1]){for(let j=0;j<6;j++)px(x+e*6-(e<0?2:0)-(e<0?0:1)+(e<0?0:-j/2|0),y-27+j,3+(j/2|0),1,fu);px(x+e*6-(e<0?1:1),y-24,2,2,i===5?dk:'#ffb3b3')}
  if(i===2||i===6)for(const e of[-7,7]){const r=i===6?5:3;el(x+e,y-22,r,r,fu);el(x+e,y-22,r-2,r-2,i===6?'#ffb8c6':li)}
  if(i===3)for(const e of[-5,5]){el(x+e,y-23,3,3,fu)}
  if(i===7)for(const e of[-1,1])for(let j=0;j<4;j++)px(x+e*6-1,y-27+j,3,1,sh);
  if(i===5){el(x+9,y-6,4,3,fu);px(x+11,y-7,2,2,li)}
  px(x-4,y-3,3,4,i===4?'#f0932b':sh);px(x+2,y-3,3,4,i===4?'#f0932b':sh);
  el(x,y-7,6,5,c);px(x-4,y-11,9,1,mx(c,'#ffffff',.4));px(x-5,y-5,11,1,mx(c,'#33263f',.25));
  el(x,y-17,9,7,sh);el(x,y-18,9,6,fu);
  if(i===3){for(const e of[-5,5]){px(x+e-1,y-25,3,3,'#fff');px(x+e,y-24,1,2,dk)}}
  else if(i===7){for(const e of[-4,4]){el(x+e,y-18,3,3,li);px(x+e-(e>0?1:0),y-19,2,3,dk)}}
  else for(const e of[-5,4]){if(nap)px(x+e-1,y-18,4,1,dk);else{px(x+e,y-20,2,4,dk);px(x+e,y-20,1,1,'#fff')}}
  if(i===4){px(x-3,y-17,7,2,'#f0932b');px(x-2,y-15+(sing?1:0),5,1,'#c96f16');px(x-1,y-26,1,2,fu);px(x+1,y-27,1,3,fu)}
  else if(i===7)px(x-1,y-16,2,2,'#f0a33b');
  else{if(i!==3){el(x,y-15,3,2,li);px(x-1,y-17,2,1,i===0?'#ff8d8d':dk)}else px(x-4,y-15,9,1,'#4d8f43');if(sing)px(x-1,y-14,3,2,'#8c2f3d')}
  if(blow){el(x-8,y-15,2,2,fu);el(x+8,y-15,2,2,fu);px(x-9,y-15,3,2,'#ff9b93');px(x+7,y-15,3,2,'#ff9b93')}else{px(x-8,y-15,2,1,'#ff9b93');px(x+7,y-15,2,1,'#ff9b93')}
  // what they're holding
  const n=t.i,G4=GR.findIndex(q=>q[1].includes(n)),wd='#a8683c',st='#ffe9b0';
  if(real)perform(i,n,x,y,ms,A,held,fu,sh,c);
  else if(isD(i)){el(x,y-2,7,1.5,'#fff');px(x-7,y-2,15,5,c);px(x-7,y+2,15,1,st);el(x,y-2,7,1.2,'#fff7e6');px(x-6,y-7+(sing?3:0),1,5,wd);px(x+6,y-7+(sing?0:3),1,5,wd)}
  else if(G4===1||G4===5){const B=G4===5?1:0;el(x-3,y-5,4+B,3+B,wd);px(x-3,y-6,2,2,dk);px(x,y-7,8,2,mx(wd,'#33263f',.3));px(x+8,y-8,2,3,wd);px(x-5,y-5,6,1,st)}
  else if(G4===0){px(x-7,y-7,15,5,'#fff');px(x-7,y-3,15,1,dk);for(let j=-6;j<7;j+=2)px(x+j,y-7,1,2,dk)}
  else if(G4===2){for(let j=0;j<5;j++)px(x-6+j*3,y-7+(j>>1),2,5-(j>>1),['#ff7a6b','#ffd34d','#7bd188','#58b9e8','#c39bf0'][j])}
  else if(G4===3){for(let j=0;j<9;j++)px(x+j,y-12+(j*.6|0),2,2,n==='clar'?dk:/horn|mtpt|brass/.test(n)?'#f2c13c':n==='bassoon'?'#a3472f':'#e9edf7');if(/horn|mtpt|brass/.test(n))el(x+9,y-6,2,3,'#f2c13c')}
  else if(G4===4){if(n==='critter'||n==='choir'){px(x+5,y-13,3,3,'#cfd4e6');px(x+5,y-10,1,8,dk)}else{el(x+3,y-7,3,4,wd);px(x+3,y-14,1,6,dk);px(x-3,y-9,12,1,'#f4ead8')}}
  else{px(x-4,y-8,9,6,'#dfe3f0');px(x-2,y-7,5,3,'#5f8f6a');px(x-3,y-3,1,1,dk);px(x+3,y-3,1,1,'#e8503f')}
  if(t.m){px(x+6,y-30,5,1,'#fff');px(x+6,y-26,5,1,'#fff');for(let j=0;j<3;j++)px(x+9-j,y-29+j,1,1,'#fff')}
  if(i===tr&&i!==star){const v=y-(i===0?39:33)+(still?0:R(Math.sin(ms/250)));for(let j=0;j<4;j++)px(x-3+j,v+j,7-j*2,1,'#ffd34d')}}
function sizeS(){const w=sc.clientWidth,h=sc.clientHeight;sS=Math.max(2,Math.min(h/145,w/180));sW=Math.max(120,R(w/sS));sH=R(h/sS);sc.width=sW*4;sc.height=sH*4;X.setTransform(4,0,0,4,0,0)}
// house curtains: 1 closed, 0 open
let shut=1,want=1;
function curtains(k,ms){const W=sW,H=sH,half=Math.ceil(W/2*k)+(k>.02?2:0),sway=still?0:Math.sin(ms/900);if(half<=0)return;
  for(const d of[0,1]){for(let x=0;x<half;x+=20){const w=Math.min(20,half-x),at=(o,n,c)=>{const q=Math.min(n,w-o);if(q>0)px(d?W-x-o-q:x+o,0,q,H,c)};at(0,20,'#a62c40');at(3,9,'#b13349');at(5,4,'#ba3b52');at(17,3,'#922338')}
    const e=d?W-half:half-(k>.99?1:3)+R(sway*k*(1-k)*4);px(e,0,k>.99?1:3,H,k>.99?'#d9a21b':'#ffd34d')}
  for(const x0 of[0,W-half]){px(x0,H-7,half,3,'#ffd34d');for(let x=0;x<half;x+=3)px(x0+x,H-4,1,3,'#d9a21b')}}
let lastF=0;
function frame(ms){requestAnimationFrame(frame);
  if(on&&ac){let c;while(vis.length&&vis[0].t<=ac.currentTime){now=c=vis.shift();c.hit.forEach(i=>{const q=S.parts[c.p].n[i].filter(n=>n[0]===c.s);hop(i,q.map(n=>n[1]),Math.max(0,...q.map(n=>n[2]))*c.d*960)})}
    if(last&&ac.currentTime>last)lobby()}
  if(ms-lastF<32)return;lastF=ms;
  shut=still?want:cl(shut+Math.sign(want-shut)*.045,0,1);
  if(shut<.999)band(ms);if(shut>.001)curtains(shut<.5?2*shut*shut:1-2*(1-shut)**2,ms);
  if(want&&!still&&ms-lastDice>900){lastDice=ms;dice()}}

/* ───────── The picker ───────── */
VER='full';
const mins=t=>Math.floor(t/60)+':'+String(R(t%60)).padStart(2,'0');
const secsOf=s=>{const k=S;S=s;const t=s.order.reduce((a,p)=>a+partSec(p),0)+(s.sec?.[s.order.length-1]?.end?2.5:0);S=k;return t};
// the opening bars of a song, drawn by the same code as the big score
function card(cv,s){const kS=S,kX=X,ko=os;cv.width=128*4;cv.height=46*4;S=s;X=cv.getContext('2d');X.setTransform(4,0,0,4,0,0);X.clearRect(0,0,128,46);
  const i=s.order.findIndex(p=>s.ld?.some(e=>e.p===p&&s.parts[p].n[e.t].length));os=Math.max(0,s.hook??i);CARD=true;score(5,5,118,36,5,true);CARD=false;S=kS;X=kX;os=ko}
const SONGS=CUES.filter(c=>!/^Sting/.test(c.n)).map(c=>{const s=cue(c);const a=s.order.indexOf(0);s.hook=a<0?0:a;return{s,n:c.n,d:c.d}});
$('list').innerHTML=SONGS.map((x,i)=>`<li><button type="button" data-i="${i}"><canvas></canvas><b>${x.n}</b><span>${x.d.replace(/^Lasts.*/,'Countdown')}, ${mins(secsOf(x.s))}</span></button></li>`).join('')+'<li class="any"><button type="button" data-i="any"><canvas id="dice"></canvas><b>Surprise me</b><span>A brand new song, written the moment you click</span></button></li>';
const pics=()=>document.querySelectorAll('#list [data-i]:not([data-i=any]) canvas').forEach((c,i)=>card(c,SONGS[i].s));
// a whole new song: usually a character with its own hook, sometimes a tune for an hour of the day by the pond
const any=()=>Math.random()*2**31|0;
function invent(){for(let k=0;k<20;k++){const r=rngOf(any()),pk=a=>a[r()*a.length|0];let s,d;
    if(r()<.72){const f=pk(Object.keys(FEEL)),m=motif(f,r);s=ownTheme(m);s.name=m.nm+(/s$/.test(m.nm)?'’ theme':'’s theme');d=FEEL[f].n}
    else{const h=r()*24|0;s=withForm(write(h,any(),{...RC0,c:['','','',''],len:'8'}),['A off=3,4','A','B','A','B e=0 rise','A k=1','A k=1 e=2 end']);s.set='';s.name=s.name.replace(/,.*/,'');if(h>=9&&h<12)s.name=s.name.replace('afternoon','morning');d=hrs(h)+' by the pond'}
    if(s.parts.every(p=>p.n.every(L=>L.every(n=>n[1]>=0&&n[1]<=96&&n[2]>0)))&&s.order.length)return{s,n:s.name,d}}
  return SONGS[0]}
let lastDice=0;function dice(){const f=Object.keys(FEEL),m=motif(f[Math.random()*f.length|0],Math.random),q=ownTheme(m);card($('dice'),q)}

let turn=0,busy=false,cur=null;
const B=document.body;
async function show(x,fresh){const id=++turn;if(on)halt();wake();if(ac.state==='suspended')ac.resume();cur=x;S=x.s;reG();
  $('nm').textContent=x.n;$('sub').textContent=fresh?x.d+', written just now':x.d;$('again').hidden=!fresh;$('hold').textContent='Pause';B.className='tune';$('live').textContent='Now playing: '+x.n;
  const ok=await warm(id);if(!ok||id!==turn)return;want=0;B.className='live';sc.focus({preventScroll:true});start();peek()}
function lobby(){turn++;if(on)halt();ac?.resume();last=0;want=1;B.className='pick';const b=cur&&document.querySelector(`#list [data-i="${SONGS.includes(cur)?SONGS.indexOf(cur):'any'}"]`);setTimeout(()=>B.className==='pick'&&b?.focus({preventScroll:true}),80)}
function pause(){if(!on)return;const p=ac.state==='running';(p?ac.suspend():ac.resume()).catch(()=>{});$('hold').textContent=p?'Play':'Pause';peek()}
$('list').addEventListener('click',e=>{const i=e.target.closest('button')?.dataset.i;if(i===undefined)return;i==='any'?show(invent(),true):show(SONGS[+i])});
$('back').onclick=lobby;$('hold').onclick=pause;$('again').onclick=()=>show(invent(),true);
const fsEl=document.documentElement,canFull=document.fullscreenEnabled&&fsEl.requestFullscreen;$('full').hidden=!canFull;
$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():fsEl.requestFullscreen()).catch(()=>{})};
document.addEventListener('fullscreenchange',()=>$('full').textContent=document.fullscreenElement?'Exit full screen':'Full screen');
addEventListener('keydown',e=>{if(B.className==='pick'||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Space'&&!e.target.closest?.('button')){e.preventDefault();if(!e.repeat)pause()}else if(e.key==='Escape'&&!document.fullscreenElement)lobby()});
// the buttons fade while the band plays
let idle;function peek(){B.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>{if(on&&ac.state==='running'&&!$('bar').matches(':focus-within:has(:focus-visible)'))B.classList.add('idle')},2800)}
for(const t of['pointermove','pointerdown','keydown'])addEventListener(t,()=>{if(B.classList.contains('live'))peek()});
if(window.top===window)$('site').hidden=false;
new ResizeObserver(sizeS).observe(sc);sizeS();pics();dice();requestAnimationFrame(frame);
}
