/* ---------- audio engine ---------- */
let C=null,NZ,IR,G=null,PRE,MV,AN,FREQ;
const PK={},WT=new Map();
const A={on:false,want:false,sg:null,step:0,nt:0,sd:.1,anchorStep:0,anchorT:0,pauseStep:0,fresh:true,endAt:0,ap:0,lp:0,fxq:[],tok:0,busy:false};
const PNO=[38,43,48,52,55,59,62,65,69,72,76,79,83,86,89,93],PCENT={38:18,43:14,48:11,52:14,55:10,59:12,62:8,65:10,69:11,72:6,76:7,79:9,83:5,86:16,89:12,93:18};
const WK={ss:{n:7,det:26,wave:0},st:{n:7,det:13,wave:0},pw:{n:3,det:9,wave:1}};
const SP7=[-1,-.58,-.2,0,.19,.57,.98],PAN7=[-.9,.8,-.55,0,.55,-.8,.9],G7=[.78,.84,.9,1,.9,.84,.78];
const MIXG={kick:.6,tops:.44,perc:.27,bass:.2,pad:.45,lead:1.4,keys:1.1,arp:.85,acid:.5,spk:.5,fx:.6,rev:1.1,lp:.98,ml:.62,stb:.55,tex:.8,vox:.9};
const gn=v=>{const n=C.createGain();n.gain.value=v;return n};
const flt=(type,f,q)=>{const b=C.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!=null)b.Q.value=q;return b};
const osc=(type,f,det)=>{const o=C.createOscillator();o.type=type;o.frequency.value=f;if(det)o.detune.value=det;return o};
const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1])};
const nsrc=(t,dur)=>{const s=C.createBufferSource();s.buffer=NZ;s.loop=true;s.start(t,Math.random()*1.5);s.stop(t+dur);return s};
const perc=(g,t,v,tau)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.0015);g.gain.setTargetAtTime(0,t+.0015,tau)};
const drive=d=>{const c=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;c[i]=Math.tanh(d*x)/Math.tanh(d)}return c};

/* band-limited detuned oscillator stacks, rendered once per pitch into seamless loops */
function wtable(kind,m,long){
 const key=kind+(long?'L':'')+':'+m;let b=WT.get(key);if(b)return b;
 const sr=C.sampleRate,N=long?131072:65536,K=WK[kind],f0=mtof(m),L=new Float32Array(N),R=new Float32Array(N);
 let sd=(m*7919+kind.charCodeAt(1)*131+(long?7:3))%2147483646+1,sum=0;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
 for(let v=0;v<K.n;v++){
  const x=K.n==7?SP7[v]:v-1,pan=K.n==7?PAN7[v]:(v-1)*.6,gv=K.n==7?G7[v]:1;
  const f=Math.max(1,Math.round(f0*2**(x*K.det/1200)*N/sr))*sr/N,dt=f/sr,gl=Math.cos((pan+1)*Math.PI/4)*gv,gr=Math.sin((pan+1)*Math.PI/4)*gv;
  let p=rnd();sum+=gv*gv;
  if(!K.wave)for(let i=0;i<N;i++){let y=2*p-1;if(p<dt){const q=p/dt;y-=q+q-q*q-1}else if(p>1-dt){const q=(p-1)/dt;y-=q*q+q+q+1}L[i]+=y*gl;R[i]+=y*gr;p+=dt;if(p>=1)p-=1}
  else{const pw=.34;for(let i=0;i<N;i++){let y=(p<pw?1:-1)+1-2*pw;if(p<dt){const q=p/dt;y+=q+q-q*q-1}else if(p>1-dt){const q=(p-1)/dt;y+=q*q+q+q+1}
   let p2=p-pw;if(p2<0)p2+=1;if(p2<dt){const q=p2/dt;y-=q+q-q*q-1}else if(p2>1-dt){const q=(p2-1)/dt;y-=q*q+q+q+1}
   L[i]+=y*gl;R[i]+=y*gr;p+=dt;if(p>=1)p-=1}}
 }
 const sc=(K.wave?.3:.5)/Math.sqrt(sum);for(let i=0;i<N;i++){L[i]*=sc;R[i]*=sc}
 b=C.createBuffer(2,N,sr);b.getChannelData(0).set(L);b.getChannelData(1).set(R);WT.set(key,b);return b;
}
async function prepSong(sg){
 const need=wtNeeds(sg),keys=new Set(need.map(([k,m,l])=>k+(l?'L':'')+':'+m));
 if(WT.size+need.length>96)for(const k of[...WT.keys()])if(!keys.has(k))WT.delete(k);
 let n=0;for(const[k,m,l]of need)if(!WT.has(k+(l?'L':'')+':'+m)){wtable(k,m,l);if(++n%5==0)await new Promise(r=>setTimeout(r,0))}
}
function mkIR(){
 const sr=C.sampleRate,len=Math.floor(sr*3),pre=Math.floor(sr*.016),b=C.createBuffer(2,len,sr);
 for(let ch=0;ch<2;ch++){const o=b.getChannelData(ch);let lp=0;
  for(let i=pre;i<len;i++){const t=(i-pre)/sr,p=(i-pre)/(len-pre);lp+=(.22+.6*Math.exp(-t*2))*((Math.random()*2-1)-lp);o[i]=lp*Math.exp(-t*2.3)*(1-p)**1.2*Math.min(1,t/.01)}
  for(let k=0;k<6;k++)o[pre+Math.floor(sr*(.004+.06*Math.random()))]+=(Math.random()<.5?-1:1)*(.35-.04*k);
 }
 return b;
}
function clipCurve(){const n=4097,c=new Float32Array(n),T=.7;for(let i=0;i<n;i++){const x=(i/(n-1)*2-1)*2,a=Math.abs(x);c[i]=Math.sign(x)*(a<=T?a:T+(1-T)*Math.tanh((a-T)/(1-T)))*.985}return c}
function setupCtx(ctx){
 C=ctx;const sr=C.sampleRate;
 NZ=C.createBuffer(1,sr*2,sr);const d=NZ.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 IR=mkIR();
 PRE=gn(1);const cp=C.createDynamicsCompressor();cp.threshold.value=-12;cp.knee.value=10;cp.ratio.value=1.7;cp.attack.value=.02;cp.release.value=.18;
 const half=gn(.5*MASTER),sh=C.createWaveShaper();sh.curve=clipCurve();sh.oversample='2x';
 MV=gn(P.vol);chain(PRE,cp,half,sh,MV);
}
function initAudio(){
 if(C)return;
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 const AC=window.AudioContext||window.webkitAudioContext;let ctx;try{ctx=new AC({latencyHint:'playback'})}catch(e){ctx=new AC()}
 setupCtx(ctx);AN=C.createAnalyser();AN.fftSize=2048;AN.smoothingTimeConstant=.72;FREQ=new Uint8Array(AN.frequencyBinCount);
 MV.connect(AN);AN.connect(C.destination);
}
const CH=[['drums','Drums'],['bass','Bass'],['pad','Pads'],['arp','Arp and acid'],['lead','Lead'],['spk','Sparkle and FX'],['vox','Loops and vocals']];
const chVal=c=>P.mute[c]?0:P.mix[c]/.8;

function buildGraph(sg){
 const g={ch:{}},M=MOOD[sg.mood],now=C.currentTime;
 const bus=(c,v,dest)=>{const n=gn(chVal(c)*v);n.connect(dest);(g.ch[c]=g.ch[c]||[]).push([n,v]);return n};
 const send=(src,dest,a)=>{const s=gn(a);src.connect(s);s.connect(dest)};
 g.out=gn(0);g.mac=gn(sg.bi[A.step>>4]?.L.mg??1);chain(g.out,g.mac,PRE);g.out.gain.setTargetAtTime(1,now,.02);
 g.dM=gn(1);g.dB=gn(1);g.dR=gn(1);chain(g.dM,flt('highpass',150,.7),g.out);g.dB.connect(g.out);
 g.rv=gn(1);const cv=C.createConvolver();cv.buffer=IR;chain(g.rv,flt('highpass',300,.7),cv,g.dR,gn(M.rev*MIXG.rev),g.out);
 g.dl=gn(1);const dt=sg.bd*3/16,dL=C.createDelay(1.5),dR=C.createDelay(1.5),mg=C.createChannelMerger(2),dout=gn(.55),dhp=flt('highpass',350,.5);
 dL.delayTime.value=dt;dR.delayTime.value=dt;chain(g.dl,dhp,dL);chain(dL,gn(.42),dR,gn(.42),flt('lowpass',4200,.5),dL);dL.connect(mg,0,0);dR.connect(mg,0,1);chain(mg,dout,g.dM);send(dout,g.rv,.25);
 g.kick=bus('drums',MIXG.kick*(sg.mood=='hard'?.78:1),g.out);g.kickIn=gn(1);const ks=C.createWaveShaper();ks.curve=drive(sg.mood=='hard'?3.4:1.5);chain(g.kickIn,ks,g.kick);
 const tb=bus('drums',MIXG.tops,g.out);g.tops=flt('highpass',240,.7);g.tops.connect(tb);g.clap=gn(1);g.clap.connect(g.tops);send(g.clap,g.rv,.14);
 const pb=bus('drums',MIXG.perc,g.out);g.perc=flt('highpass',170,.7);g.perc.connect(pb);send(pb,g.rv,.1);
 g.dL=gn(1);g.lpA=flt('highpass',200,.6);g.lpB=flt('highpass',200,.6);const lpb=bus('drums',MIXG.lp,g.out);chain(g.lpA,g.lpB,g.dL,lpb);send(lpb,g.rv,.05);
 g.ml=gn(1);g.mlF=flt('lowpass',900,.9);const mb=bus('vox',MIXG.ml,g.dM);chain(g.ml,g.mlF,mb);send(mb,g.dl,.16);send(mb,g.rv,.18);
 g.mlLow=gn(1);g.mlLF=flt('lowpass',900,.8);const mlb=bus('vox',MIXG.ml,g.dB);chain(g.mlLow,g.mlLF,flt('highpass',32,.7),mlb);
 g.stb=gn(1);const sb=bus('vox',MIXG.stb,g.dM);chain(g.stb,sb);send(sb,g.dl,.4);send(sb,g.rv,.32);
 g.tex=flt('highpass',290,.7);const xb=bus('vox',MIXG.tex,g.dM);g.tex.connect(xb);send(xb,g.rv,.2);
 g.bass=bus('bass',MIXG.bass,g.dB);
 g.padIn=gn(1);g.padGate=gn(1);g.padF=flt('lowpass',1200,.6);g.padV=gn(1);const pdb=bus('pad',MIXG.pad,g.dM);chain(g.padIn,g.padGate,g.padF,g.padV,pdb);send(pdb,g.rv,.4);
 g.leadIn=gn(1);g.leadF=flt('lowpass',9000,.8);const lb=bus('lead',MIXG.lead,g.dM);g.rm1=gn(1);chain(g.leadIn,g.leadF,g.rm1,lb);send(lb,g.dl,.24);send(lb,g.rv,.34);
 g.acidLd=gn(1);const as=C.createWaveShaper();as.curve=drive(2.4);chain(g.acidLd,as,g.leadIn);
 g.keys=gn(1);const kb=bus('lead',MIXG.keys,g.dM);g.keys.connect(kb);send(kb,g.rv,.42);send(kb,g.dl,.22);
 g.arp=bus('arp',MIXG.arp,g.dM);send(g.arp,g.dl,.4);send(g.arp,g.rv,.2);
 g.acid=gn(1);const as2=C.createWaveShaper(),ab=bus('arp',MIXG.acid,g.dM);as2.curve=drive(2.2);chain(g.acid,as2,ab);send(ab,g.dl,.25);send(ab,g.rv,.12);
 g.spk=bus('spk',MIXG.spk,g.dM);send(g.spk,g.dl,.5);send(g.spk,g.rv,.55);
 g.fx=bus('spk',MIXG.fx,g.out);send(g.fx,g.rv,.25);
 g.vox=flt('highpass',140,.7);const vb=bus('vox',MIXG.vox,g.out);g.vox.connect(vb);send(vb,g.rv,.38);send(vb,g.dl,.24);
 return g;
}
function applyMix(){if(!G)return;for(const c in G.ch)for(const[n,v]of G.ch[c])n.gain.setTargetAtTime(chVal(c)*v,C.currentTime,.03)}
function pump(t,ghost){
 G.dM.gain.setTargetAtTime(ghost?.6:A.sg.duck,t,.005);G.dM.gain.setTargetAtTime(1,t+.06,.075);G.dL.gain.setTargetAtTime(ghost?.8:.62,t,.004);G.dL.gain.setTargetAtTime(1,t+.05,.05);
 if(ghost)return;
 G.dB.gain.setTargetAtTime(.06,t,.004);G.dB.gain.setTargetAtTime(1,t+.075,.045);
 G.dR.gain.setTargetAtTime(.5,t,.006);G.dR.gain.setTargetAtTime(1,t+.07,.09);
}

/* sample playback: the listener's library first, then the built-in pack, then a synth fallback */
const sends=(n,w,k)=>{if(w.sp){const g=gn(w.sp*k*1.25);n.connect(g);g.connect(G.rv)}if(w.ec){const g=gn(w.ec*k);n.connect(g);g.connect(G.dl)}};
function us(e,t,dest,v,o){
 o=o||{};const s=C.createBufferSource(),g=gn(0),vol=v*e.g,r=o.rate||1;s.buffer=e.buf;if(r!=1)s.playbackRate.value=r;s.connect(g);let last=g;
 if(o.pan){const p=C.createStereoPanner();p.pan.value=o.pan;last.connect(p);last=p}last.connect(dest);
 if(o.att){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+o.att)}else g.gain.setValueAtTime(vol,t);
 if(e.tw)sends(last,e.tw,.62);
 if(o.loop)s.loop=true;if(o.loopEnd)s.loopEnd=o.loopEnd;
 s.start(t,o.off||0);if(o.len){const z=t+o.len,f=o.fade||.04;g.gain.setValueAtTime(vol,Math.max(z,t+(o.att||0)));g.gain.linearRampToValueAtTime(0,z+f);s.stop(z+f+.02)}
 return g;
}
const secVar=si=>{const sg=A.sg;if(!sg.sv){let n=0;sg.sv=sg.secs.map(s=>{if(s.k=='anthem'||s.k=='after')n++;return n})}return sg.sv[si]};
const uPick=(role,k)=>{const a=KIT[role];return a&&a.length?a[k%a.length]:null};
const uVar=role=>uPick(role,secVar(A.sg.bi[Math.min(A.sg.bars-1,A.step>>4)].si));
/* play one note of a sampled instrument: nearest recorded note, smallest shift, held as long as needed */
function instNote(dest,e,m,t,dur,vel,o){
 o=o||{};m+=(e.oct||0)+(e.tw&&e.tw.p||0);let z=e.zones[0];for(const q of e.zones)if(Math.abs(q.root-m)<Math.abs(z.root-m))z=q;let sh=m-z.root;while(sh>14)sh-=12;while(sh<-20)sh+=12;
 const s=C.createBufferSource(),g=gn(0),r=2**(sh/12),v=vel*z.g*.29,rel=o.r||(e.kind=='pluck'?.22:.13),end=t+Math.max(dur,e.kind=='pluck'?.16:.06),a=o.a||.003;s.buffer=z.buf;s.playbackRate.value=r;
 if(z.hold&&(dur+rel)*r>z.hold[1]){s.loop=true;s.loopStart=z.hold[0];s.loopEnd=z.hold[1]}
 let last=g;if(o.cut){const f=flt('lowpass',Math.min(17000,o.cut*(o.env||1)),1.2);if(o.env)f.frequency.setTargetAtTime(o.cut,t+.002,.07);last=f;g.connect(f)}
 s.connect(g);last.connect(dest);if(e.tw)sends(last,e.tw,.8);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,Math.max(end,t+a));g.gain.setTargetAtTime(0,Math.max(end,t+a),rel/3);s.start(t);s.stop(end+rel*2.5);
}
function smp(name,t,dest,g,o){
 const b=PK[name];if(!b||!b.buf)return null;
 const s=C.createBufferSource(),v=g*b.g,gg=gn(v);s.buffer=b.buf;if(o&&o.rate)s.playbackRate.value=o.rate;s.connect(gg);
 if(o&&o.pan){const p=C.createStereoPanner();p.pan.value=o.pan;gg.connect(p);p.connect(dest)}else gg.connect(dest);
 s.start(t,o&&o.off||0);
 if(o&&o.len){const e=t+o.len,f=o.fade||.04;gg.gain.setValueAtTime(v,e);gg.gain.linearRampToValueAtTime(0,e+f);s.stop(e+f+.02)}
 return s;
}
function revSmp(name,tEnd,dest,g,maxDur){
 const b=PK[name];if(!b||!b.buf)return;
 if(!b.rev){const src=b.buf,r=C.createBuffer(src.numberOfChannels,src.length,src.sampleRate);for(let c=0;c<src.numberOfChannels;c++){const a=src.getChannelData(c),o=r.getChannelData(c);for(let i=0,n=a.length;i<n;i++)o[i]=a[n-1-i]}b.rev=r}
 const d=Math.min(b.rev.duration,maxDur),t0=tEnd-d,s=C.createBufferSource(),gg=gn(0),v=g*b.g;s.buffer=b.rev;chain(s,gg,dest);
 gg.gain.setValueAtTime(0,t0);gg.gain.linearRampToValueAtTime(v,t0+.08);gg.gain.setValueAtTime(v,tEnd-.012);gg.gain.linearRampToValueAtTime(0,tEnd+.004);
 s.start(t0,b.rev.duration-d);s.stop(tEnd+.02);
}
function kick(t,v,thin){
 pump(t);let dest=G.kickIn;if(thin){dest=flt('highpass',240,.7);dest.connect(G.kick)}
 const U=uPick('kick',0);if(U){const cr=U.it.core,o={rate:U.rate,len:Math.min(U.dur/U.rate,cr?.25:9,A.sd*4*(cr?.58:.6)),fade:cr?.06:.07};if(!U.thin||thin){us(U,t,dest,v,o);return}const h=flt('highpass',100,.7),l=flt('lowpass',100,.7);h.connect(dest);l.connect(dest);us(U,t,h,v,o);smp(A.sg.kit.kick,t,l,v,{len:Math.min(.25,A.sd*4*.58),fade:.06});return}
 if(smp(A.sg.kit.kick,t,dest,v,{len:Math.min(.25,A.sd*4*.58),fade:.06}))return;
 const o=osc('sine',170),g=gn(0);o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(55,t+.06);o.frequency.exponentialRampToValueAtTime(42,t+.3);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.7,t+.003);g.gain.setValueAtTime(v*.7,t+.07);g.gain.exponentialRampToValueAtTime(.001,t+.36);chain(o,g,dest);o.start(t);o.stop(t+.4);
}
function hat(t,v){
 const U=uVar('hat');if(U){us(U,t,G.tops,v,{pan:.18,rate:1+(Math.random()-.5)*.03,len:Math.min(U.dur,A.sd*1.7),fade:.03});return}
 if(smp(A.sg.kit.hat,t,G.tops,v,{pan:.18}))return;
 const n=nsrc(t,.12),h=flt('highpass',9000),g=gn(0);perc(g,t,v*.25,.014);chain(n,h,g,G.tops);
}
function ohat(t,v,hv){
 const U=uVar('ohat');if(U){us(U,t,G.tops,v*.62,{pan:-.15,len:Math.min(U.dur,A.sd*(1.2+.7*hv)),fade:.05});return}
 if(smp(A.sg.kit.ohat,t,G.tops,v*.62,{pan:-.15,len:A.sd*(1.2+.7*hv),fade:.05}))return;
 const n=nsrc(t,.5),h=flt('highpass',7500),g=gn(0);perc(g,t,v*.22,.07);chain(n,h,g,G.tops);
}
function clap(t,v){
 const U=uVar('clap');if(U){us(U,t,G.clap,v*.8,{len:Math.min(U.dur,A.sd*6),fade:.08});const bi=A.sg.bi[Math.min(A.sg.bars-1,A.step>>4)];if(bi.k=='anthem'&&bi.L.oct){const V=uPick('clap',secVar(bi.si)+1);if(V!==U)us(V,t,G.clap,v*.45,{len:A.sd*5});else if(U.it.core!=A.sg.kit.clap)smp(A.sg.kit.clap,t,G.clap,v*.4)}return}
 if(smp(A.sg.kit.clap,t,G.clap,v*.8))return;
 const n=nsrc(t,.5),b=flt('bandpass',1400,1.1),g=gn(0);g.gain.setValueAtTime(0,t);
 for(const d of[0,.011,.022]){g.gain.setValueAtTime(v*.5,t+d);g.gain.setTargetAtTime(v*.08,t+d+.001,.004)}
 g.gain.setValueAtTime(v*.45,t+.032);g.gain.setTargetAtTime(0,t+.033,.055);chain(n,b,g,G.clap);
}
function snare(t,v,rate){
 const U=(KIT.clap||[]).find(e=>e.a.snare);if(U){us(U,t,G.clap,v*.7,{rate,len:Math.min(U.dur,A.sd*3)});return}
 if(smp(A.sg.kit.snare,t,G.clap,v*.8,{rate}))return;
 const n=nsrc(t,.3),b=flt('bandpass',1800*(rate||1),.9),g=gn(0);perc(g,t,v*.4,.045);chain(n,b,g,G.clap);
}
const ride=(t,v)=>KIT.ride?us(KIT.ride[0],t,G.tops,v*.5,{pan:-.25,len:Math.min(KIT.ride[0].dur,A.sd*3.6),fade:.08}):smp(A.sg.kit.ride,t,G.tops,v*.5,{pan:-.25,len:A.sd*3.6,fade:.08});
function shaker(t,v,pan){if(smp('shaker',t,G.tops,v*.9,{pan}))return;const n=nsrc(t,.1),h=flt('highpass',7000),g=gn(0);perc(g,t,v*.1,.022);chain(n,h,g,G.tops)}
function crash(t,v){
 fx(t,'crash');const U=uPick('crash',A.step>>7);if(U){us(U,t,G.clap,v*1.15);return}
 if(smp(A.sg.kit.crash,t,G.clap,v*1.15))return;
 const n=nsrc(t,3.2),h=flt('highpass',5000),g=gn(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.3,t+.004);g.gain.setTargetAtTime(0,t+.01,.7);chain(n,h,g,G.clap);
}
function sweep(t,dur,f0,f1,v0,v1){
 const n=nsrc(t,dur+.05),b=flt('bandpass',f0,3),g=gn(0);
 b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+dur);
 g.gain.setValueAtTime(v0,t);g.gain.exponentialRampToValueAtTime(v1,t+dur);g.gain.setValueAtTime(0,t+dur);chain(n,b,g,G.fx);
}
function subdrop(t){const o=osc('sine',95),g=gn(0);o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(32,t+1.6);g.gain.setValueAtTime(.55,t);g.gain.setTargetAtTime(0,t+.4,.5);chain(o,g,G.fx);o.start(t);o.stop(t+3.2)}

/* pitched voices */
function wv(dest,kind,m,t,dur,o){
 const s=C.createBufferSource(),g=gn(0),a=o.a||.004,end=t+Math.max(dur,a),rel=o.r||.15;s.buffer=wtable(kind,m,o.long);s.loop=true;
 let last=s;
 if(o.cut){const f=flt('lowpass',o.cut,o.q||.7);if(o.env){f.frequency.setValueAtTime(Math.min(17000,o.cut*o.env),t);f.frequency.setTargetAtTime(o.cut,t+.002,o.fd||.1)}s.connect(f);last=f}
 last.connect(g);g.connect(dest);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v,t+a);
 if(o.s!=null&&o.s<1)g.gain.setTargetAtTime(o.v*o.s,t+a,(o.d||.2)/3);
 g.gain.setTargetAtTime(0,end,rel/3);
 if(o.vib&&s.detune){const lf=osc('sine',5.6),lg=gn(0);lg.gain.setValueAtTime(0,t+.12);lg.gain.linearRampToValueAtTime(13,t+.4);chain(lf,lg);lg.connect(s.detune);lf.start(t);lf.stop(end+rel*2)}
 s.start(t,Math.random()*1.2);s.stop(end+rel*2+.05);
}
function piano(dest,t,m,dur,vel){
 let best=PNO[0];for(const p of PNO)if(Math.abs(p-m)<Math.abs(best-m))best=p;
 const b=PK['pno_'+best];if(!b||!b.buf)return false;
 const s=C.createBufferSource(),f=flt('lowpass',1500+11000*vel*vel,.5),g=gn(0),pn=C.createStereoPanner(),v=vel*b.g*.42,rel=Math.max(dur,.12);pn.pan.value=clamp((m-72)/26,-.7,.7);
 s.buffer=b.buf;s.playbackRate.value=2**((m-best-PCENT[best]/100)/12);
 g.gain.setValueAtTime(v,t);g.gain.setTargetAtTime(0,t+rel,.16);chain(s,f,g,pn,dest);s.start(t);s.stop(t+rel+1.1);return true;
}
function bass(t,m,dur,vel,bo){
 const U=uPick('bass',0);if(U){let b=m,q=99;for(const k of[0,12,-12]){const e=m+k;if(e<26||e>54)continue;const w=Math.min(...U.zones.map(z=>Math.abs(z.root-e)))+Math.abs(k)*.3;if(w<q){q=w;b=e}}instNote(G.bass,{...U,oct:0},b,t,dur,vel*7,{r:.06,cut:260*2**(bo*5.2),env:1.6});if(U.a.sub<-5){const o=osc('sine',mtof(m)),g=gn(0);chain(o,g,G.bass);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5*vel,t+.006);g.gain.setTargetAtTime(0,t+dur,.016);o.start(t);o.stop(t+dur+.12)}return}
 const p=A.sg.bp,f=mtof(m),cut=p.cut*(.5+.5*bo),fl=flt('lowpass',cut,p.q),g=gn(0),o1=osc(p.wave,f,-5),o2=osc(p.wave,f,6),sub=osc('sine',f),v=.5*vel;
 fl.frequency.setValueAtTime(cut*p.env,t);fl.frequency.setTargetAtTime(cut,t+.004,p.dec);
 o1.connect(fl);o2.connect(fl);chain(sub,gn(p.sub*1.4),g);chain(fl,g,G.bass);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.setTargetAtTime(v*.78,t+.005,.08);g.gain.setTargetAtTime(0,t+dur,.016);
 for(const x of[o1,o2,sub]){x.start(t);x.stop(t+dur+.12)}
}
function pitchRise(t,dur,m){
 const f=flt('lowpass',700,2),g=gn(0);
 for(const d of[-8,8]){const o=osc('sawtooth',mtof(m),d);o.frequency.setValueAtTime(mtof(m),t);o.frequency.exponentialRampToValueAtTime(mtof(m+19),t+dur);o.connect(f);o.start(t);o.stop(t+dur+.06)}
 f.frequency.setValueAtTime(700,t);f.frequency.exponentialRampToValueAtTime(6000,t+dur);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+dur*.5);g.gain.linearRampToValueAtTime(.12,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.04);chain(f,g,G.fx);
}
function subBass(t,m,dur){
 const f=mtof(m),o=osc('sine',f),o2=osc('triangle',f*2),g=gn(0),fl=flt('lowpass',320,.5);
 chain(o2,gn(.3),fl);o.connect(fl);chain(fl,g,G.bass);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.2);g.gain.setTargetAtTime(0,t+Math.max(.25,dur-.15),.12);
 for(const x of[o,o2]){x.start(t);x.stop(t+dur+.8)}
}
function bell(t,m,v){
 const f=mtof(m),c=osc('sine',f),md=osc('sine',f*3.5),mg=gn(0),g=gn(0),p=C.createStereoPanner();
 p.pan.value=Math.random()*1.4-.7;mg.gain.setValueAtTime(f*1.6,t);mg.gain.setTargetAtTime(f*.08,t,.25);
 chain(md,mg);mg.connect(c.frequency);perc(g,t,v,.65);chain(c,g,p,G.spk);c.start(t);md.start(t);c.stop(t+3);md.stop(t+3);
}
function softKey(t,m,dur){
 const f=mtof(m),fl=flt('lowpass',2800,.7),g=gn(0),o1=osc('triangle',f),o2=osc('sawtooth',f,5),o2g=gn(.3);
 fl.frequency.setValueAtTime(2800,t);fl.frequency.setTargetAtTime(800,t,.5);
 chain(o2,o2g,fl);o1.connect(fl);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.15,t+.003);g.gain.setTargetAtTime(.035,t+.003,.45);g.gain.setTargetAtTime(0,t+dur,.15);
 chain(fl,g,G.keys);o1.start(t);o2.start(t);o1.stop(t+dur+1);o2.stop(t+dur+1);bell(t,m+12,.09);
}
function acidLine(t,m,a,sd,cut){
 const f=mtof(m),o=osc(A.sg.acidW,f),fl=flt('lowpass',cut,a.acc?16:11),g=gn(0);
 if(a.sl&&A.ap){o.frequency.setValueAtTime(A.ap,t);o.frequency.setTargetAtTime(f,t,.025)}A.ap=f;
 fl.frequency.setValueAtTime(cut*(a.acc?4:2.4),t);fl.frequency.setTargetAtTime(cut,t+.002,a.acc?.09:.05);
 const v=a.acc?.34:.22;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.setValueAtTime(v,t+sd*(a.sl?1:.7));g.gain.linearRampToValueAtTime(0,t+sd*(a.sl?1.05:.8));
 chain(o,fl,g,G.acid);o.start(t);o.stop(t+sd*1.2);
}
function acidLead(t,n,dur,vel){
 const f=mtof(n.m-12),fl=flt('lowpass',900,13),g=gn(0),acc=vel>.9&&!n.ped,sl=A.lp&&hash(A.sg.seed,n.s,n.m)<.3;
 for(const d of[-7,7]){const o=osc(A.sg.acidW,f,d),p=C.createStereoPanner();p.pan.value=d/12;if(sl){o.frequency.setValueAtTime(A.lp,t);o.frequency.setTargetAtTime(f,t,.022)}chain(o,p,fl);o.start(t);o.stop(t+dur+.1)}
 A.lp=f;
 const cut=n.ped?650:1050,hold=dur*(sl?1:.72),v=(acc?.115:.085)*(n.ped?.75:1);
 fl.frequency.setValueAtTime(cut*(acc?5:3),t);fl.frequency.setTargetAtTime(cut,t+.002,acc?.1:.06);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.setValueAtTime(v,t+hold);g.gain.linearRampToValueAtTime(0,t+hold+.03);
 chain(fl,g,G.acidLd);
}
function leadNote(n,t,sd,L,lc){
 const sg=A.sg,U=KIT.lane&&KIT.lane.lead;let len=n.len;if(L.gap){if(n.s>=L.gap)return;len=Math.min(len,L.gap-n.s)}
 const dur=len*sd*.94,k=sg.lead;let vel=n.vel*(n.ped?.58:1)*(L.lv||1);
 if(lc>.5&&!n.ped)fx(t,'lead',n.m);
 /* a built-in instrument colours the lead from underneath; the synth stays in front */
 if(U&&U.it.fac){instNote(G.leadIn,U,n.m,t,dur,vel*.5,{cut:7500});if(n.chord)for(const c of n.chord)instNote(G.leadIn,U,c,t,dur,vel*.32,{cut:7500});vel*=.88}
 else if(U){instNote(G.leadIn,U,n.m,t,dur,vel);if(n.chord)for(const c of n.chord)instNote(G.leadIn,U,c,t,dur,vel*.7);if(L.lc<1||!L.lc)return;vel*=.55}
 const pl={v:.85*vel,a:.003,d:.3,s:0,r:.1,cut:420,env:16,fd:.07,q:3};
 if(k=='saw'){
  const o={v:.5*vel,a:.005,d:.25,s:.72,r:.22,cut:5600,env:2.2,fd:.11,q:.9};wv(G.leadIn,sg.sk,n.m,t,dur,o);
  if(n.chord)for(const c of n.chord)wv(G.leadIn,sg.sk,c,t,dur,{...o,v:o.v*.75});
  if(L.oct&&!n.ped)wv(G.leadIn,sg.sk,n.m<=79?n.m+12:n.m-12,t,dur,{...o,v:o.v*.42});
 }else if(k=='pluck')wv(G.leadIn,sg.pluckW,n.m,t,sd*2,pl);
 else if(k=='pulse')wv(G.leadIn,'pw',n.m,t,dur,{v:.4*vel,a:.006,d:.2,s:.7,r:.14,cut:2600,env:2.2,fd:.1,q:2.5,vib:len>=3});
 else if(k=='acid')acidLead(t,n,dur,n.vel);
 else{
  if(!piano(G.leadIn,t,n.m,dur+.25,vel))wv(G.leadIn,'st',n.m,t,sd*2,pl);
  if(L.oct&&!n.ped)piano(G.leadIn,t,n.m+12,dur+.25,vel*.45);
 }
}
function themeNote(n,t,sd){
 const sg=A.sg,dur=n.len*sd,U=KIT.lane&&KIT.lane.theme;
 if(U){instNote(G.keys,U,n.m,t,dur+.15,1.05*n.vel,U.it.fac?{r:.5,cut:4800}:{r:.5});return}
 if(sg.bdInst=='piano'&&piano(G.keys,t,n.m,dur+.4,1.3*n.vel)){piano(G.keys,t,n.m-12,dur+.4,.6);return}
 if(sg.bdInst=='pluck'){wv(G.keys,sg.pluckW,n.m,t,sd*2.5,{v:.55,a:.003,d:.5,s:0,r:.15,cut:500,env:12,fd:.12,q:2});return}
 softKey(t,n.m,dur);
}
function padChord(t,dur,ch,L){
 const sk=A.sg.sk,U=KIT.lane&&KIT.lane.pad;if(U)for(const m of ch.pad.slice(0,4))instNote(G.padIn,U,m,t,dur,1.3,{a:L.gate?.02:.3,r:L.gate?.25:1.2});
 for(const m of ch.pad)wv(G.padIn,sk,m,t,dur,{v:U?.16:.3,a:L.gate?.02:.45,r:L.gate?.25:1.1,long:1});
 if(L.str)for(const m of ch.str)wv(G.padIn,sk,m,t,dur,{v:.12,a:.9,r:1.4});
}
/* ---- where the listener's loops, vocals and beds go in the arrangement ---- */
function drumLoop(bar,bi){
 const D=KIT.dloop;if(!D)return null;const n=D.length,k=bi.k,sg=A.sg,p=bi.i/bi.n;
 if(bar<sg.R){const st=Math.max(sg.ob+4,Math.round(sg.gs*.6/4)*4);if(bar<st)return null;return{e:D[n>2&&bar>=sg.ls?1:0],v:.5+.4*(bar-st)/(sg.R-st)}}
 if(k=='bd')return bi.n>=16&&p>=.75?{e:D[0],v:.45,hp:2200-1100*(p-.75)*4}:null;
 if(k=='build')return{e:D[0],v:.55,hp:1100-750*p};
 if(k=='anthem')return{e:D[bi.L.lc>=1?n-1:Math.min(1,n-1)],v:.92};
 if(k=='after')return{e:D[n>2?2-(secVar(bi.si)&1):0],v:.85-.3*p};
 return p<.5?{e:D[0],v:.6-.4*p}:null;
}
function melLoop(bar,bi){
 const M=KIT.mloop;if(!M)return null;const k=bi.k,sg=A.sg,p=bi.i/bi.n;
 if(bar<sg.R){const st=sg.arpAt;if(bar<st)return null;const u=(bar-st)/(sg.R-st);return{e:M[0],u:.16+.6*u,v:.7+.3*u}}
 if(k=='bd'&&bi.i<Math.min(8,bi.n/2)&&!M[0].a.lowl)return{e:M[0],u:.2,v:.6};
 if(k=='after')return{e:M[M.length-1],u:.8-.4*p,v:.85};
 if(k=='anthem'){const e=M.find(e=>e.prog&&!e.a.lowl);return e?{e,u:.85,v:.42}:null}
 if(k=='outro'&&p<.5)return{e:M[0],u:.45-.5*p,v:.6};
 return null;
}
/* one bar of a loop, joined to its neighbours by a tiny crossfade of identical audio */
function loopBar(e,bi,t,bd,end,dest,v){const o=(bi.i%e.bars)*bd,X=.004,s=C.createBufferSource(),g=gn(0),vol=v*e.g;s.buffer=e.buf;chain(s,g,dest);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+X);g.gain.setValueAtTime(vol,t+end);g.gain.linearRampToValueAtTime(0,t+end+X);s.start(t,o);s.stop(t+end+X+.002)}
function bedSpan(bar,bi){const sg=A.sg;if(bar<sg.gs)return[0,sg.gs,0];if(bi.k=='bd'||bi.k=='build'){let a=bi.si;if(bi.k=='build')a--;const S=sg.secs,n=S[a+1]&&S[a+1].k=='build'?S[a].n+S[a+1].n:S[a].n;return[S[a].start,S[a].start+n,secVar(bi.si)+1]}if(bi.k=='outro')return[sg.secs[bi.si].start,sg.bars,0];return null}
function makeRoom(t,dur){for(const n of[G.rm1,G.keys]){n.gain.setTargetAtTime(.48,t,.07);n.gain.setTargetAtTime(1,t+dur,.3)}}
function sing(q,t){
 const e=q.v,b=A.sd*4,f=e.a.first/(e.ratio?1/e.ratio:1)||0;let at=t-f;if(at<C.currentTime+.01)at=t+Math.ceil((f-.12)/b)*b-f;at=Math.max(at,C.currentTime+.005);
 us(e,at,G.vox,q.lvl);if(q.wet){const s=gn(.5*q.lvl);s.connect(G.dl);us(e,at,s,1)}if(e.dur>.7)makeRoom(at,e.dur);fx(t,'crash');
}
function fx(t,type,m){if(A.fxq.length<200)A.fxq.push({t,type,m})}

/* ---------- sequencer ---------- */
function play(st,t0){
 const sg=A.sg,bar=st>>4,s=st&15,bi=sg.bi[bar],L=bi.L,sd=A.sd,bd=sd*16,D=sg.dr,last=bi.i==bi.n-1,fr=A.fresh;
 const t=t0+((s&1)?sg.swing*sd:0),cbar=bi.i%sg.cyc,ci=Math.floor(cbar/sg.cb)%sg.ch.length;
 const dl=drumLoop(bar,bi),ml=melLoop(bar,bi),hm=L.home||ml&&!ml.e.prog,hb=bi.i%8==7?2:bi.i&1,ch=hm?sg.home:sg.ch[ci];
 const gap=L.gap||16,br=L.breath&&s>=8,hv=L.hv??1,V=KIT.voxAt;
 if(s==0){
  G.padF.frequency.setTargetAtTime(260+9000*(L.pc||0)**2,t,.25);G.padV.gain.setTargetAtTime(L.pv??1,t,.5);G.mac.gain.setTargetAtTime(L.mg*(1-(dl?.05:0)-(ml?.05:0)-(KIT.tex&&!L.kick?.09:0)-(KIT.vox&&!L.kick?.05:0)-(KIT.lane&&(KIT.lane.pad||KIT.lane.arp||KIT.lane.theme||KIT.lane.lead)?.05:0)-(bi.k=='groove'||bi.k=='after'?.04:0)),t,bi.i==0&&bi.k=='anthem'?.008:.5);
  if(L.crash)crash(t,L.crash);
  const im=k=>{const e=uPick('impact',secVar(bi.si)+k);if(e)us(e,t,G.fx,.95);return e};
  if(L.impact&&!im(0))smp('fx_impact',t,G.fx,.8);
  if(L.air&&!KIT.tex)smp('fx_air',t,G.fx,.45);
  if(L.down){const e=im(1);sweep(t,bd*2,6000,200,.2,.002);if(!e)subdrop(t);smp('fx_air',t,G.fx,.5)}
  if(L.riser){const d=bi.n*bd-sd*(16-(sg.bi[bar+bi.n-1].L.gap||12)),FR=(KIT.riser||[])[0],own=FR&&!FR.it.fac,U=own?uPick('riser',secVar(bi.si)):(KIT.riser||[]).find(e=>(e.a.top||e.dur)>2.5);
   if(U){const tp=U.a.top||U.dur,off=Math.max(0,tp-d);us(U,t+Math.max(0,d-tp),G.fx,1.1,{off,att:off?.6:.02,len:Math.min(d,tp)+Math.min(.35,Math.max(0,U.dur-tp)),fade:.03})}
   sweep(t,d,300,9000,.004,U?own?.09:.2:.26);if(sg.pr&&!(U&&own))pitchRise(t,d,sg.bassRoot+36)}
  if((last&&bi.up)||L.up){const U=(KIT.riser||[]).find(e=>(e.a.top||e.dur)<bd*1.35&&bi.k!='build');if(U){const tp=U.a.top||U.dur,off=Math.max(0,tp-bd);us(U,t+bd-tp+off,G.fx,.75,{off,att:off?.12:0})}else{revSmp(sg.kit.crash,t+bd,G.fx,.5,Math.min(bd,1.5));const w=PK.fx_swoosh;if(w&&w.buf)smp('fx_swoosh',t+Math.max(0,bd-w.pk),G.fx,.5)}}
  else if(L.sw&&!L.breath)revSmp(sg.kit.crash,t+bd,G.fx,.26,Math.min(bd,1.1));
  if(last&&bi.nx=='bd'){const b=PK.fx_boom;if(b&&b.buf){const at=t+bd-b.pk;smp('fx_boom',Math.max(t,at),G.fx,.8,{off:Math.max(0,t-at)})}}
  if(last&&(bi.nx=='outro'||bi.nx=='bd')){const w=PK.fx_woosh;if(w&&w.buf)smp('fx_woosh',t+Math.max(0,bd-w.pk),G.fx,.45)}
  if(!(L.pad&&L.gate))G.padGate.gain.setTargetAtTime(1,t,.01);
  if((L.pad||L.sub)&&(bi.i%sg.cb==0||fr)){const rem=Math.min(sg.cb-bi.i%sg.cb,bi.n-bi.i);let dur=rem*bd;const lb=sg.bi[bar+rem-1];if(lb&&lb.L.gap)dur-=sd*(16-lb.L.gap);if(L.pad)padChord(t,dur,ch,L);if(L.sub)subBass(t,sg.bassRoot+ch.b,dur)}
  const end=L.breath?8*sd:gap*sd;
  if(dl){const f=dl.hp||(L.kick?(dl.e.low?215:80):45);G.lpA.frequency.setTargetAtTime(f,t,.06);G.lpB.frequency.setTargetAtTime(f,t,.06);loopBar(dl.e,bi,t,bd,end,G.lpA,dl.v)}
  if(ml){const lo=ml.e.a.lowl,f=lo?G.mlLF:G.mlF;f.frequency.setTargetAtTime(lo?300+2600*ml.u**1.5:320*2**(ml.u*5.6),t,.3);loopBar(ml.e,bi,t,bd,end,lo?G.mlLow:G.ml,ml.v*(lo?2.4:1)*(L.lead&&(L.lc||0)>.2?.8:1))}
  const T=KIT.tex&&bedSpan(bar,bi);if(T&&(bar==T[0]||fr)){const U=uPick('tex',T[2]),rem=(T[1]-bar)*bd;us(U,t,G.tex,T[2]?.9:.7,{loop:true,loopEnd:U.dur,off:U.bars?((bar-T[0])%U.bars)*bd:Math.random()*U.dur*.5,att:fr?.3:1.6,len:Math.max(.5,rem-1.2),fade:1.4,rate:!U.bars&&U.semi?2**(U.semi/12):1})}
  if(V&&V[bar])sing(V[bar],t);
 }
 if(br&&s==8)revSmp(sg.kit.crash,t0+8*sd,G.fx,.4,8*sd);
 A.fresh=false;
 if(V){
  if(L.gap&&s==gap&&V['gap'+bar])us(V['gap'+bar].v,t,G.vox,1.05,{len:(16-gap)*sd-.03,fade:.03});
  if(bi.k=='build'&&V['chop'+(bar-bi.i)]&&s<gap){const r=bi.n-bi.i;if(r<=4&&r>1&&(r>2?s%4==0||r==3&&s%2==0:s%2==0||s>11)){const e=V['chop'+(bar-bi.i)].v,h=flt('highpass',300+350*(4-r)+20*s,.8);h.connect(G.vox);us(e,t,h,.6+.14*(4-r),{off:Math.max(0,(e.a.first||0)*e.ratio-.01),len:sd*(r>2?1.6:.8),fade:.02})}}
 }
 const lc=bi.k=='build'?.12+.88*((bi.i*16+s)/(bi.n*16))**1.5:(L.lc||0);
 if(L.lead)G.leadF.frequency.setTargetAtTime(Math.min(16000,240*65**lc),t,.03);
 if(L.pad&&L.gate)G.padGate.gain.setTargetAtTime(sg.gateP[s]?1:.05,t,.006);
 if(L.ghost&&s%4==0)pump(t,1);
 if(s>=gap)return;
 const fill=L.fill&&hash(sg.seed,bar,99)<.85?sg.fills[(bar>>3)&1]:0;
 if(L.kick&&D.kick[s]&&!br&&!(fill==3&&s>=12))kick(t,D.kick[s]);
 if(L.kb&&s%4==0)kick(t,.75,1);
 if(L.clap&&D.clap[s]&&!(fill==1&&s==12))clap(t,D.clap[s]);
 if(fill==1&&s>=12)snare(t,.4+.17*(s-12));
 if(fill==2&&(s==10||s>=12))smp(s<13?'tom_hi':s<15?'tom_mid':'tom_lo',t,G.perc,.9,{pan:(13-s)*.15});
 if(fill==3&&s>=14)snare(t,.75);
 if(fill==4&&s>=13)clap(t,.5+.17*(s-13));
 const busy=dl?dl.e.busy:0;
 if(L.hc&&D.hat[s])hat(t,D.hat[s]*hv*(dl&&dl.e.top&&busy>5?.6:1)*(.8+.4*hash(sg.seed,st,5)));
 if(L.ho&&D.oh[s])ohat(t,D.oh[s]*(.7+.3*hv),hv);
 if(L.ride&&D.ride[s])ride(t,D.ride[s]);
 if(L.shk&&busy<5)shaker(t,D.shk[s]*(.8+.4*hash(sg.seed,st,6)),s%2?.4:-.4);
 if(KIT.pv){if((L.perc||!D.pv.length&&L.hc&&L.clap)&&busy<8)KIT.pv.forEach((v,i)=>{if(v.pat[s]){const U=uPick('perc',i+secVar(bi.si));us(U,t,G.perc,v.pat[s]*v.g*(.8+.4*hash(sg.seed,st,v.id)),{pan:v.pan,len:Math.min(U.dur,sd*7)})}})}else if(L.perc&&busy<8)for(const v of D.pv)if(v.pat[s])smp(v.smp,t,G.perc,v.pat[s]*v.g*(.8+.4*hash(sg.seed,st,v.id)),{pan:v.pan});
 if(L.roll){const r=L.rem-s/16,dv=r>6?4:r>4?2:1,u=1-r/8,v=.3+.6*u,rate=1+.4*u;if(s%dv==0){snare(t,v,rate);if(r<=1)snare(t+sd/2,v*.8,rate)}}
 if(L.bass&&!br&&!(ml&&ml.e.a.lowl)){const root=sg.bassRoot+ch.b;for(const n of sg.bassPat[bi.i&1])if(n.s==s)bass(t,root+n.iv,n.len*sd,n.vel,L.bo??1)}
 if(L.arp&&sg.arpM[s]&&!(ml&&!ml.e.a.lowl&&bi.k!='anthem')){const tn=ch.arp,ix=sg.arpP[s%sg.arpP.length],ao=L.ao||0,U=KIT.lane&&KIT.lane.arp;if(U)instNote(G.arp,U,tn[ix%tn.length]+12*Math.floor(ix/tn.length),t,sd*1.2,(U.kind=='pluck'?.56:.68)*(s%4==0?1:.78),{cut:500+3500*ao,env:2+3*ao});else wv(G.arp,sg.arpW,tn[ix%tn.length]+12*Math.floor(ix/tn.length),t,sd*1.2,{v:.5*(s%4==0?1:.78),a:.003,d:.22,s:0,r:.08,cut:300+900*ao,env:3+12*ao,fd:.055,q:4})}
 const riff=hm?sg.riffH[hb]:sg.riff[cbar],thm=hm?sg.themeH[hb]:sg.theme[cbar];
 if(KIT.stab&&!br){const U=KIT.stab[0],sh=U.s.sh[hm?0:1+ci],on=bi.k=='lift'||bi.k=='after'||bi.k=='anthem'||bi.k=='groove'&&(bi.i>>3)%2==1,pt=ST[Math.floor(hash(sg.seed,4,77)*ST.length)];if(on&&sh.v>.3&&pt.includes(s))us(U,t,G.stb,bi.k=='anthem'?.5:.8,{rate:2**(sh.s/12),len:Math.min(U.dur,sd*3.5),fade:.09,pan:s%4==2?.2:-.2})}
 if(L.lead)for(const n of L.frag?thm:riff)if(n.s==s)leadNote(n,t,sd,L,lc);
 if(L.theme&&!(bi.k=='build'&&sg.lead=='piano'))for(const n of thm)if(n.s==s)themeNote(n,t,sd);
 if(L.bell&&s%2==0&&hash(sg.seed,bar,s)<sg.bellD*(L.lead&&lc>.5?.6:1)){const tn=ch.bell,m=tn[Math.floor(hash(sg.seed,bar,s+40)*tn.length)];bell(t,m,.2);fx(t,'bell',m)}
 if(L.acid){const a=sg.acidP[s];if(a.on){const w=(L.ac??.5)*(.7+.3*Math.sin(bar/8*Math.PI*2));acidLine(t,sg.bassRoot+12+ch.b+ch.iv[a.iv],a,sd,220+2100*w*w)}}
}
function finale(t){crash(t,1);kick(t,.9);fx(t,'flare')}

let TK=null,TI=0;
try{TK=new Worker(URL.createObjectURL(new Blob(['let i;onmessage=e=>{clearInterval(i);if(e.data)i=setInterval(()=>postMessage(0),25)}'],{type:'text/javascript'})));TK.onmessage=tick}catch(e){TK=null}
function timer(on){if(TK)TK.postMessage(on?1:0);else{clearInterval(TI);if(on)TI=setInterval(tick,25)}}
function tick(){
 if(!A.on||!G)return;
 const now=C.currentTime;
 if(A.nt<now-.05){const k=Math.ceil((now-A.nt)/A.sd);A.step+=k;A.nt+=k*A.sd}
 while(A.nt<now+.25){
  if(A.step>=(A.sg.bars-20)*16)lineUp();
  if(A.step>=A.sg.bars*16){if(!A.endAt){finale(A.nt);A.endAt=A.nt+4.5}break}
  try{play(A.step,A.nt)}catch(e){console.error(e)}
  A.step++;A.nt+=A.sd;
 }
 if(A.endAt&&now>A.endAt)ended();
}
function dropGraph(){const g=G;G=null;if(!g)return;g.out.gain.cancelScheduledValues(C.currentTime);g.out.gain.setTargetAtTime(0,C.currentTime,.03);setTimeout(()=>{try{g.out.disconnect()}catch(e){}},600)}
function startAt(step){
 dropGraph();G=buildGraph(A.sg);A.sd=A.sg.bd/16;A.step=step;A.nt=C.currentTime+.1;A.anchorStep=step;A.anchorT=A.nt;
 A.fresh=true;A.endAt=0;A.ap=0;A.lp=0;A.fxq.length=0;A.on=true;timer(true);setBtn();
}
function curStep(){if(!A.on||!C)return A.pauseStep;return Math.max(A.anchorStep,A.anchorStep+(C.currentTime-A.anchorT)/A.sd)}
async function ensure(){
 const tok=++A.tok,sg=A.sg;A.busy=true;status();
 try{await packReady();await prepSong(sg);if(A.kit)await Promise.race([A.kit,new Promise(r=>setTimeout(r,8000))])}catch(e){console.error(e)}
 if(tok!==A.tok)return false;A.busy=false;status();return true;
}
function startPlay(){
 initAudio();if(C.state!=='running')C.resume().catch(()=>{});
 A.want=true;setBtn();ensure().then(ok=>{if(ok&&A.want&&!A.on)startAt(A.pauseStep)});
}
function pause(){A.want=false;if(A.on){A.pauseStep=Math.min(A.sg.bars-1,Math.floor(curStep()/16))*16;A.on=false;timer(false);dropGraph()}setBtn()}
function ended(){A.on=false;A.want=false;timer(false);dropGraph();A.pauseStep=0;setBtn();if(P.cont)load(upNext(),true)}
/* the track after this one is chosen early, so it can start without a pause */
const genKey=()=>[P.mood,P.len,P.lock,P.bpm].join();
function upNext(){const n=A.next;A.next=null;return n&&n.k==genKey()?n.sg:generate()}
function lineUp(){if(P.cont&&!A.next){A.next={k:genKey(),sg:generate()};warm(A.next.sg)}}
function seek(bar){bar=Math.max(0,Math.min(A.sg.bars-1,bar));if(A.on)startAt(bar*16);else A.pauseStep=bar*16}

/* built-in sample pack */
let pkDone=0;const pkTotal=Object.keys(PACK).length;
const pkFetch=Promise.all(Object.entries(PACK).map(([k,o])=>fetch('samples/'+o[0]).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(raw=>{PK[k]={raw,g:o[1],pk:o[2]}}).catch(()=>{}).then(()=>{pkDone++;status()})));
function trimLead(b){
 let pk=0;const chs=[];for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);chs.push(d);for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>pk)pk=a}}
 let st=0;const th=pk*.02;outer:for(let i=0;i<b.length;i++)for(const d of chs)if(Math.abs(d[i])>th){st=Math.max(0,i-Math.floor(b.sampleRate*.001));break outer}
 if(st<32)return b;const nb=C.createBuffer(b.numberOfChannels,b.length-st,b.sampleRate);for(let c=0;c<chs.length;c++)nb.getChannelData(c).set(chs[c].subarray(st));return nb;
}
async function packReady(){
 await pkFetch;
 await Promise.all(Object.entries(PK).filter(([,p])=>p.raw).map(([k,p])=>{const raw=p.raw;p.raw=null;return new Promise((res,rej)=>C.decodeAudioData(raw,res,rej)).then(b=>{p.buf=k.startsWith('fx_')?b:trimLead(b)},()=>{})}));
}
