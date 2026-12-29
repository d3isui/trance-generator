/* ---------- helpers ---------- */
const NOTE=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
function rng(a){a>>>=0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const wpick=(r,a)=>{let t=0;for(const x of a)t+=x[x.length-1];let v=r()*t;for(const x of a){v-=x[x.length-1];if(v<=0)return x}return a[0]};
const shuffle=(r,a)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mtof=m=>440*2**((m-69)/12);
const fmt=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const hash=(seed,a,b)=>{let h=Math.imul(seed^Math.imul(a+1,374761393)^Math.imul(b+7,668265263),1274126177);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return(h>>>0)/4294967296};

/* ---------- styles ---------- */
const MIN=[0,2,3,5,7,8,10],MAJ=[0,2,4,5,7,9,11],DOR=[0,2,3,5,7,9,10],PHR=[0,1,3,5,7,8,10];
const BKIT={kick:['kick_909','kick_haus','kick_punch'],hat:['hat_909','hat_tight','hat_gem'],ohat:['ohat_909','ohat_bright'],clap:['clap_909','clap_808'],snare:['snare_a','snare_b'],ride:['ride_909'],crash:['crash_909','crash_long','crash_synth']};
const MOOD={
 euphoric:{c:'E',name:'Euphoric',mode:'minor',sc:MIN,bpm:[136,140],
  lead:[['saw','gate',3],['saw','anthem',2],['saw','pedal',1.5],['pluck','pedal',1],['saw','stab',1]],
  bass:[['off',3],['roll',1],['oct',1],['gallop',1]],perc:[['none',2],['shk',2],['rim',1]],hatP:[['a',3],['e',2],['b',1]],
  cb:[[2,4],[1,1]],tpl:{A:3,A2:3,B:2,C:0},acid:.2,bell:.22,sk:'ss',bd:[['piano',2],['bell',2],['pluck',1]],gate:.75,ride:.6,rev:.5,duck:.35,
  mixes:['Original Mix','Extended Mix','Anthem Mix','Club Mix']},
 uplifting:{c:'U',name:'Uplifting',mode:'major',sc:MAJ,bpm:[138,141],
  lead:[['saw','anthem',3],['saw','gate',2.5],['saw','pedal',1],['piano','pedal',1]],
  bass:[['off',2],['roll',2],['gallop',1]],perc:[['none',2],['shk',2]],hatP:[['a',3],['e',2]],
  cb:[[2,3],[1,1.5]],tpl:{A:3,A2:3,B:1.5,C:0},acid:0,bell:.26,sk:'ss',bd:[['piano',3],['bell',1]],gate:.6,ride:.8,rev:.56,duck:.33,
  mixes:['Uplifting Mix','Extended Mix','Original Mix','Sunrise Mix']},
 dreamy:{c:'D',name:'Dreamy',mode:'minor',sc:MIN,bpm:[132,137],color:'add9',
  lead:[['piano','pedal',3],['piano','gate',1.5],['pluck','gate',2],['pulse','anthem',1],['pluck','pedal',1.5]],
  bass:[['off',3],['oct',1],['long',1]],perc:[['none',1],['shk',2],['rim',1]],hatP:[['a',2],['e',1],['b',2]],
  kit:{kick:['kick_punch','kick_haus','kick_909'],hat:['hat_gem','hat_bdu','hat_909'],clap:['clap_808','clap_short']},
  cb:[[2,4],[4,.5]],tpl:{A:3,A2:2,B:1,C:1},acid:0,bell:.34,sk:'ss',bd:[['piano',3],['bell',2]],gate:.5,ride:.2,rev:.62,duck:.42,
  mixes:['Dream Mix','Original Mix','Sunrise Mix','Extended Mix']},
 balearic:{c:'B',name:'Balearic sunset',mode:'major',sc:MAJ,bpm:[126,130],color:'7th',
  lead:[['piano','pedal',2],['piano','gate',2],['pluck','pedal',1.5],['pluck','gate',1],['pulse','anthem',.7]],
  bass:[['off',2],['long',2],['oct',1]],perc:[['bongo',4],['shk',1]],hatP:[['b',2],['a',2],['d',1]],
  kit:{kick:['kick_punch','kick_haus'],hat:['hat_ac','hat_bdu','hat_gem'],ohat:['ohat_ac','ohat_909'],clap:['clap_short','clap_808'],ride:['ride_ac'],crash:['crash_long','crash_synth']},
  cb:[[2,4],[4,1]],tpl:{A:3,A2:1,B:1,C:2},acid:0,bell:.34,sk:'ss',bd:[['piano',3],['bell',1],['pluck',1]],gate:.3,ride:.3,rev:.62,duck:.5,swing:.08,
  mixes:['Balearic Mix','Sunset Mix','Original Mix','Chill Mix']},
 progressive:{c:'P',name:'Progressive',mode:'dorian',sc:DOR,bpm:[128,132],color:'7th',
  lead:[['pluck','pedal',2.5],['pluck','gate',2],['saw','stab',2],['pulse','gate',1.5]],
  bass:[['long',2],['roll',2],['gallop',1.5],['off',1]],perc:[['rim',2],['bongo',1.5],['shk',1]],hatP:[['b',2],['e',2],['a',1],['d',1]],
  kit:{kick:['kick_deep','kick_punch','kick_haus'],hat:['hat_bdu','hat_gem','hat_tight'],clap:['clap_short','clap_909']},
  cb:[[2,2],[4,2]],tpl:{A:1,A2:1,B:.5,C:4},acid:.3,bell:.14,sk:'st',bd:[['pluck',2],['bell',1],['piano',1]],gate:.4,ride:.2,rev:.46,duck:.45,swing:.05,
  mixes:['Progressive Mix','Deep Mix','Dub Mix','Original Mix']},
 dark:{c:'K',name:'Dark and acid',mode:'minor',sc:MIN,bpm:[138,142],
  lead:[['acid','gate',2.5],['saw','stab',2],['pulse','gate',1.5],['pluck','pedal',1],['acid','pedal',1.5]],
  bass:[['roll',2.5],['off',2],['gallop',1.5]],perc:[['none',1],['rim',1.5],['shk',1.5]],hatP:[['a',2],['e',2],['b',1]],
  kit:{kick:['kick_tek','kick_909','kick_deep']},
  cb:[[2,3],[4,1.5],[1,.5]],tpl:{A:2,A2:2,B:1,C:2},acid:1,acidA:1,bell:.1,sk:'st',bd:[['bell',2],['pluck',2]],gate:.6,ride:.4,rev:.42,duck:.38,
  mixes:['Acid Mix','Club Mix','Original Mix','Dub Mix']},
 goa:{c:'G',name:'Goa',mode:'phrygian',sc:PHR,bpm:[142,146],
  lead:[['acid','pedal',2.5],['pulse','gate',2],['acid','gate',2],['pulse','pedal',1.5]],
  bass:[['roll',4],['gallop',1]],perc:[['tabla',4],['shk',1]],hatP:[['a',2],['e',2],['c',1]],
  kit:{kick:['kick_tek','kick_909'],hat:['hat_tight','hat_bdu'],clap:['snare_a','clap_short']},
  cb:[[4,3],[2,2]],tpl:{A:1.5,A2:1.5,B:.5,C:3},acid:1,acidA:1,bell:.1,sk:'st',bd:[['bell',2],['pluck',2]],gate:.3,ride:.2,rev:.46,duck:.4,padBd:1,
  mixes:['Goa Mix','Psychedelic Mix','Full On Mix','Original Mix']},
 hard:{c:'H',name:'Hard trance',mode:'minor',sc:MIN,bpm:[145,150],
  lead:[['saw','stab',3],['saw','gate',2.5],['pulse','anthem',1],['saw','pedal',1]],
  bass:[['roll',2.5],['off',2],['gallop',2]],perc:[['none',2],['shk',1],['tom',1.5]],hatP:[['a',2],['e',3]],
  kit:{kick:['kick_hard','kick_tek'],hat:['hat_909','hat_tight'],ohat:['ohat_bright','ohat_909'],clap:['clap_909','snare_b']},
  cb:[[2,2],[1,3]],tpl:{A:3,A2:3,B:2,C:0},acid:.7,acidA:1,bell:.08,sk:'st',bd:[['bell',1],['piano',1],['pluck',1]],gate:.7,ride:.9,rev:.42,duck:.3,
  mixes:['Hard Mix','Club Mix','Hard Dance Mix','Original Mix']}
};
const MOODL={};for(const k in MOOD)MOODL[MOOD[k].c]=k;
const LEADN={saw:'Supersaw',pluck:'Pluck',piano:'Piano',acid:'Acid',pulse:'Pulse'},STYLEN={gate:'riff',anthem:'melody',pedal:'arpeggio',stab:'stabs'};
const BASSN={off:'offbeat',roll:'rolling',oct:'octave',gallop:'galloping',long:'long-note'};

const PROG={
 euphoric:[[[8,1],[10,1],[0,0],[0,0]],[[0,0],[8,1],[3,1],[10,1]],[[8,1],[3,1],[10,1],[0,0]],[[0,0],[10,1],[8,1],[10,1]],[[5,0],[8,1],[10,1],[0,0]],[[0,0],[8,1],[5,0],[10,1]],[[0,0],[3,1],[10,1],[8,1]],[[0,0],[7,0],[8,1],[10,1]]],
 uplifting:[[[9,0],[5,1],[0,1],[7,1]],[[0,1],[7,1],[9,0],[5,1]],[[5,1],[7,1],[9,0],[9,0]],[[5,1],[7,1],[4,0],[9,0]],[[9,0],[7,1],[5,1],[7,1]],[[5,1],[0,1],[7,1],[9,0]]],
 dreamy:[[[0,0],[8,1],[3,1],[10,1]],[[0,0],[5,0],[8,1],[10,1]],[[8,1],[0,0],[10,1],[5,0]],[[0,0],[3,1],[8,1],[7,0]],[[3,1],[10,1],[8,1],[0,0]],[[0,0],[10,1],[8,1],[3,1]]],
 balearic:[[[0,1],[5,1],[9,0],[7,1]],[[0,1],[4,0],[5,1],[7,1]],[[5,1],[0,1],[2,0],[7,1]],[[9,0],[2,0],[7,1],[0,1]],[[0,1],[9,0],[5,1],[7,1]]],
 progressive:[[[0,0],[5,1],[0,0],[5,1]],[[0,0],[10,1],[5,1],[0,0]],[[0,0],[3,1],[5,1],[10,1]],[[0,0],[7,0],[5,1],[3,1]],[[0,0],[0,0],[10,1],[5,1]]],
 dark:[[[0,0],[10,1],[8,1],[10,1]],[[0,0],[1,1],[0,0],[10,1]],[[0,0],[8,1],[5,0],[7,0]],[[0,0],[0,0],[8,1],[10,1]],[[0,0],[5,0],[1,1],[0,0]]],
 goa:[[[0,0],[1,1],[0,0],[1,1]],[[0,0],[0,0],[1,1],[10,0]],[[0,0],[8,1],[1,1],[0,0]],[[0,0],[3,1],[1,1],[0,0]],[[0,0],[10,0],[1,1],[0,0]]],
 hard:[[[0,0],[0,0],[8,1],[10,1]],[[0,0],[10,1],[8,1],[7,1]],[[0,0],[5,0],[8,1],[7,1]],[[0,0],[1,1],[10,1],[0,0]],[[0,0],[8,1],[3,1],[10,1]],[[0,0],[3,1],[8,1],[10,1]]]};
const RH=[[0,3,6,8,11,14],[0,3,6,9,12,14],[0,3,6,10,12,14],[0,2,3,6,8,10,11,14],[0,3,4,6,8,11,12,14],[0,3,6,8,10,12,14],[0,2,4,6,8,11,14],[0,3,6,7,10,13,14]];
const ST=[[2,6,10,14],[0,3,6,10,14],[3,6,10,13],[2,5,8,11,14],[0,3,6,8,11,14],[4,7,10,12,15],[0,3,6,10,12]];
const AT=[[0,12,16,28],[0,8,12,16],[0,6,12,16,24],[0,8,16,22,28],[0,4,8,16,24],[0,6,8,16,22,24],[0,12,14,16,28,30],[0,8,16,24],[0,6,12,16,22,28]];
const AC=[[0,1,2,1],[2,1,0,-1],[0,1,2,3],[0,2,1,3],[2,2,1,2],[0,-1,0,1],[2,3,2,0],[0,2,4,2],[3,2,1,0]];
const CELL=[[0,1,0],[0,-1,0],[0,1,2],[0,-1,-2],[0,2,1],[0,-2,-1],[0,0,1],[0,0,-1],[0,2,0],[0,1,-1],[0,-1,1],[0,2,4]];
const ARP=[[0,1,2,3,4,3,2,1],[0,2,1,3,2,4,3,5],[0,1,2,0,1,2,3,4],[0,2,4,2,1,3,5,3],[5,3,1,4,2,0,2,4],[0,1,3,2,4,3,5,4],[0,2,3,2,0,2,3,4]];
const GATE=[[1,0,1,1,0,1,1,0,1,0,1,1,0,1,1,0],[1,1,0,1,1,0,1,1,0,1,1,0,1,1,0,1],[1,0,1,0,1,1,0,1,1,0,1,0,1,1,1,0],[1,1,0,1,1,0,1,0,1,1,0,1,1,0,1,1],[1,0,0,1,1,0,1,0,0,1,1,0,1,0,1,1]];
const PP=[[3,10],[6,11,14],[1,7,13],[3,6,12],[2,9,15],[7,15],[4,11],[5,13],[3,9,14],[6,10]];
const W1=['Solar','Crystal','Silver','Eternal','Stellar','Ocean','Midnight','Northern','Liquid','Infinite','Golden','Arctic','Lunar','Velvet','Distant','Electric','Blue','Celestial','Frozen','Burning','Endless','Silent'];
const W2=['Horizon','Dreams','Skies','Motion','Velocity','Tides','Light','Waves','Odyssey','Signal','Echoes','Flight','Orbit','Memory','Shores','Gravity','Rain','Atlantis','Sunrise','Paradise','Voyage','Heart'];
const AP=['Astral','Velo','Lumi','Kyro','Solis','Aeri','Zephyr','Halcy','Nimbus','Polar','Vega','Aurel','Cirrus','Novae'];
const AS=['sphere',' Project',' Collective',' State','nauts',' System',' Unit','tronic',' & Lux'];
const KIND={intro:['Intro','#3657e8','#fff',.38],groove:['Groove','#5b8cff','#04103f',.62],lift:['Lift','#8fc4ff','#04103f',.74],bd:['Breakdown','#2a3aa6','#fff',.3],build:['Build','#b9f6ff','#04103f',.55],anthem:['Anthem','linear-gradient(180deg,#fff,#ffb3ec)','#04103f',1],after:['Afterburn','#79a9ff','#04103f',.78],outro:['Outro','#3657e8','#fff',.4]};
const TPL={
 A:[['intro',16,48,1],['groove',16,48,2],['lift',8,32,1.5],['bd',16,48,1.5],['build',8,16,1],['anthem',32,64,3],['after',16,48,1.2],['outro',16,32,.8]],
 A2:[['intro',16,48,1],['groove',16,48,2],['lift',8,16,1],['bd',8,16,.8],['build',8,8,0],['anthem',16,32,1.5],['after',16,32,1.2],['bd',16,48,2],['build',8,16,1],['anthem',32,64,3],['outro',16,48,.8]],
 B:[['intro',16,32,1],['groove',16,32,1.5],['bd',8,16,.5],['build',8,8,0],['anthem',16,32,2],['after',16,32,1.5],['bd',16,48,2],['build',8,16,1],['anthem',32,64,3],['outro',16,32,1]],
 C:[['intro',16,48,1.5],['groove',32,64,3],['lift',16,32,1.5],['bd',16,48,1.5],['build',8,16,1],['anthem',32,64,3],['after',16,64,2],['outro',16,48,1]]};
const TRANGE={};for(const k in TPL)TRANGE[k]=[TPL[k].reduce((a,s)=>a+s[1],0),TPL[k].reduce((a,s)=>a+s[2],0)];

/* ---------- harmony ---------- */
const near=(pc,t)=>t+((pc-t%12+18)%12)-6;
function mkChord(sg,d,q,M){
 const rp=(sg.K+d)%12,ct=[rp,(rp+(q?4:3))%12,(rp+7)%12],sc=sg.scale.slice();
 for(const c of ct)if(!sc.includes(c)){const j=sc.findIndex(x=>!ct.includes(x)&&((x-c+12)%12==1||(c-x+12)%12==1));if(j>=0)sc[j]=c;else sc.push(c)}
 const ch={d,q,rp,ct,sc,name:NOTE[rp]+(q?'':'m'),b:d>7?d-12:d};
 const pad=[near(rp,53),near(ct[1],64),near(ct[2],63),near(rp,71)];
 const sev=sc.includes((rp+10)%12)?10:sc.includes((rp+11)%12)?11:12;ch.iv=[0,7,12,q?4:3,sev,sc.includes((rp+1)%12)?1:sev];
 if(M.color=='add9'&&sc.includes((rp+2)%12))pad.push(near((rp+2)%12,69));else if(M.color=='7th'&&sev<12)pad.push(near((rp+sev)%12,67));
 ch.pad=[...new Set(pad)];ch.str=ch.pad.slice().sort((a,b)=>b-a).slice(0,2).map(m=>m+12);
 const C=sg.center;ch.lad=[];
 for(let m=C-13;m<=C+15;m++)if(sc.includes(m%12))ch.lad.push({m,ct:ct.includes(m%12)});
 ch.cti=ch.lad.map((x,i)=>x.ct?i:-1).filter(i=>i>=0);
 ch.arp=[];for(let m=C-6;m<=C+15;m++)if(ct.includes(m%12))ch.arp.push(m);
 ch.bell=[];for(let m=C+11;m<=C+26;m++)if(ct.includes(m%12))ch.bell.push(m);
 return ch;
}
function anchor(ch,prev,C){
 let best=2,bs=1e9;
 for(let p=2;p<ch.cti.length-1;p++){const m=ch.lad[ch.cti[p]].m,s=Math.abs(m-prev)+.3*Math.abs(m-C);if(s<bs-1e-9){bs=s;best=p}}
 ch.an=ch.cti[best];ch.an2=ch.cti[Math.min(best+1,ch.cti.length-1)];ch.ped=[ch.cti[best-1],ch.cti[best-2]];
 return ch.lad[ch.an].m;
}

/* ---------- melody ---------- */
function line(r,n,start,lo,hi){let o;for(let k=0;k<14;k++){o=[];let cur=start;while(o.length<n){const c=pick(r,CELL);for(const d of c)if(o.length<n)o.push(clamp(cur+d,lo,hi));cur=clamp(o[o.length-1]+pick(r,[-1,0,1,1,-2,2]),lo+1,hi-1)}if(n<5||(new Set(o).size>=4&&Math.max(...o)-Math.min(...o)>=3))break}return o}
function mkMotif(r,style){
 const N=(s,len,deg,o)=>Object.assign({s,len,deg,strong:s%8==0,vel:s%4==0?1:.84},o);
 if(style=='anthem'){
  const T=pick(r,AT),Cn=pick(r,AC),base=pick(r,[0,0,1,2]);
  const all=T.map((s,i)=>({s,deg:base+Cn[i%Cn.length]+(i>=Cn.length?pick(r,[-1,0,1]):0),len:Math.min(12,(T[i+1]??32)-s)}));
  const b1=all.filter(n=>n.s<16).map(n=>N(n.s,n.len,n.deg)),b2=all.filter(n=>n.s>=16).map(n=>N(n.s-16,n.len,n.deg));
  if(!b2.length)b2.push(N(0,12,base));
  const cad=b2.map(n=>({...n}));const l=cad[cad.length-1];l.deg=0;l.strong=true;l.len=Math.min(12,16-l.s);
  return{bars:[b1,b2],cad};
 }
 if(style=='stab'){
  const R=pick(r,ST),t1=line(r,R.length,0,-1,2),t2=t1.slice(0,Math.ceil(R.length/2)).concat(line(r,R.length,pick(r,[0,1]),-1,2)).slice(0,R.length);
  const mk=(tops,last)=>R.map((s,i)=>({s,len:last&&i==R.length-1?3:1.6,cti:last&&i==R.length-1?0:tops[i],chord:true,vel:i%2?.85:1}));
  return{bars:[mk(t1),mk(t2)],cad:mk(t2,1)};
 }
 if(style=='pedal'){
  const Ac=pick(r,RH.slice(0,6)),h=Ac.filter(s=>s<8).length,d1=line(r,Ac.length,pick(r,[2,2,3,4]),0,6);
  const d2=d1.slice(0,h).concat(line(r,Ac.length-h,clamp(d1[h-1]+pick(r,[-1,1,2]),0,6),0,6)),d3=d2.slice();d3[d3.length-1]=0;
  const gapP=r()<.35,alt=r()<.55;
  const bar=degs=>{const o=[];let pp=0;for(let s=0;s<16;s++){const ai=Ac.indexOf(s);if(ai>=0)o.push(N(s,1,degs[ai],{vel:1}));else if(!(gapP&&Ac.includes(s-1)))o.push({s,len:1,ped:1+(alt?(pp++&1):0),vel:.5,strong:false})}return o};
  return{bars:[bar(d1),bar(d2)],cad:bar(d3)};
 }
 const R1=pick(r,RH),R2=r()<.6?R1:pick(r,RH),h1=R1.filter(s=>s<8).length,h2=R2.filter(s=>s<8).length,h=Math.min(h1,h2);
 const d1=line(r,R1.length,pick(r,[0,0,2,3]),-3,5),tail=line(r,R2.length-h,clamp(d1[h-1]+pick(r,[-1,1]),-3,5),-3,5),d2=d1.slice(0,h).concat(tail);
 const mk=(R,degs)=>R.map((s,i)=>N(s,Math.min(4,(R[i+1]??16)-s),degs[i]));
 const b2=mk(R2,d2),cad=b2.filter(n=>n.s<8).concat([N(8,6,0,{strong:true})]);
 return{bars:[mk(R1,d1),b2],cad};
}
function compileBar(sg,ch,src,lift){
 const base=lift?ch.an2:ch.an;
 return src.map(n=>{
  if(n.ped)return{s:n.s,len:n.len,m:ch.lad[ch.ped[n.ped-1]].m,vel:n.vel,ped:1};
  if(n.chord){const p=clamp(ch.cti.indexOf(base)+n.cti,2,ch.cti.length-1);return{s:n.s,len:n.len,m:ch.lad[ch.cti[p]].m,chord:[ch.lad[ch.cti[p-1]].m,ch.lad[ch.cti[p-2]].m],vel:n.vel}}
  let i=clamp(base+n.deg,0,ch.lad.length-1);
  if(n.strong&&!ch.lad[i].ct)i+=(ch.lad[i-1]&&ch.lad[i-1].ct)?-1:1;
  i=clamp(i,0,ch.lad.length-1);
  return{s:n.s,len:sg.cb==1?Math.min(n.len,16-n.s):n.len,m:ch.lad[i].m,vel:n.vel};
 });
}
function compile(sg,mo){
 const out=[];
 for(let b=0;b<sg.cyc;b++){const ci=Math.floor(b/sg.cb)%sg.ch.length;out.push(compileBar(sg,sg.ch[ci],b==sg.cyc-1?mo.cad:mo.bars[b&1],sg.lift[ci]))}
 return out;
}

/* ---------- arrangement ---------- */
function arrange(tk,total,r){
 const secs=TPL[tk].map(([k,n,mx,w])=>({k,n,mx,w}));
 let left=total-secs.reduce((a,s)=>a+s.n,0);
 while(left>=8){
  const c=secs.filter(s=>s.n+8<=s.mx&&s.w>0);if(!c.length)break;
  let x=r()*c.reduce((a,s)=>a+s.w,0),ch=c[0];
  for(const s of c){x-=s.w;if(x<=0){ch=s;break}}
  ch.n+=8;left-=8;
 }
 const la=secs.map(s=>s.k).lastIndexOf('anthem');secs.forEach((s,i)=>{s.final=i==la;s.pre=i==la-1});
 return secs;
}
/* where the long arcs start: everything before the first breakdown is one run-up */
function plan(sg){
 const S=sg.secs,fb=S.findIndex(s=>s.k=='bd'),R=S[fb].start,g=S.find(s=>s.k=='groove'),lf=S.find((s,j)=>s.k=='lift'&&j<fb),r8=x=>Math.round(x/8)*8,IN=S[0].n;
 sg.R=R;sg.gs=g.start;sg.ls=lf?lf.start:Math.max(g.start,R-16);
 sg.ob=sg.opening=='atmos'?(IN>=24?8:4):sg.opening=='riff'?4:0;
 sg.teaseAt=sg.teaseMode=='long'?(sg.opening=='riff'?0:sg.gs):sg.teaseMode=='late'?sg.ls:1e9;
 sg.arpAt=sg.gs+r8((R-sg.gs)*.3);sg.acidAt=sg.gs+r8((R-sg.gs)*(sg.hasArp?.5:.25));sg.bellAt=sg.gs+r8((R-sg.gs)*.5);
 sg.padAt=sg.groovePad?sg.gs+r8((sg.ls-sg.gs)*.5):sg.ls;
 sg.topStep=Math.max(4,Math.round((IN-sg.ob)/(sg.entry.length+1)/4)*4);
}
function layers(sec,i,sg){
 const k=sec.k,n=sec.n,p=i/n,b=sec.start+i,L={},on=(...a)=>a.forEach(x=>L[x]=1),E=sg.entry,M=MOOD[sg.mood],R=sg.R,ob=sg.ob;
 if(b<R){
  if(sg.reveal||k=='intro')L.home=1;
  if(b>=ob)on('kick');
  E.forEach((e,j)=>{if(b>=ob+j*sg.topStep)L[e]=1});
  L.hv=.62+.38*Math.min(1,b/R*1.6);
  if(b<ob&&sg.opening=='atmos'){on('pad','theme','bell');L.pc=.2+.2*b/ob;L.pv=.5+.5*b/ob;L.air=b==0}
  else if(sg.opening=='atmos'&&b<sg.padAt&&!M.padBd){on('pad');L.pc=Math.max(.1,.36-.26*(b-ob)/Math.max(8,sg.gs-ob))}
  else if(sg.bed&&b<sg.padAt&&!M.padBd){on('pad');L.pc=.1+.04*b/sg.padAt;L.pv=.8}
  if(b>=sg.gs){on('bass');L.bo=.85*(b-sg.gs)/(R-sg.gs)}
  if(sg.hasArp&&b>=sg.arpAt){on('arp');L.ao=.1+.6*((b-sg.arpAt)/(R-sg.arpAt))**1.2}
  if(sg.acid&&b>=sg.acidAt){on('acid');L.ac=.12+.7*(b-sg.acidAt)/(R-sg.acidAt)}
  if(b>=sg.bellAt)on('bell');
  if(b>=sg.padAt&&!M.padBd){on('pad');L.pc=.14+.36*(b-sg.padAt)/(R-sg.padAt);L.pv=1;if(sg.padGate&&b>=sg.ls)L.gate=1}
  if(b>=sg.teaseAt){on('lead');const u=(b-sg.teaseAt)/(R-sg.teaseAt);L.lc=.04+.4*u**1.3;L.lv=.4+.35*u;if(u<.34&&sg.style!='anthem'&&sg.opening!='riff')L.frag=1}
  if(sg.opening=='riff'&&b<ob){L.lc=.3-.2*b/ob;L.lv=.8}
  if(ob&&b==ob-1)L.up=1;
  L.crash=b==0?.6:b==ob||i==0?1:0;L.mg=.72+.14*b/R;
 }else if(k=='bd'){
  on('pad','bell');L.pc=.16+.6*p**1.3;L.pv=.4+.6*p;L.down=i==0;L.crash=i==0?.7:0;L.mg=.62+.22*p;
  if(i>=(n>=32?8:n>=16?4:0))on('theme');
  if(p>=.25||n<=8)L.sub=1;
  if(p>=.5&&n>=16){L.str=1;L.ghost=1}
  if(sg.hasArp&&p>=.5){on('arp');L.ao=.12+.66*(p-.5)}
  if(p>=.66&&n>=16){on('lead');L.lc=.03+.09*(p-.66)/.34;L.lv=.6}
 }else if(k=='build'){
  on('pad','bell','lead','sub');L.str=1;L.ghost=1;L.pc=.76+.14*p;L.lc=.12+.88*p**1.5;L.lv=.65+.35*p;L.riser=i==0;L.rem=n-i;L.mg=.84+.1*p;
  if(sg.hasArp){on('arp');L.ao=.45+.5*p}
  if(n-i<=8)on('roll');
  if(p>=.5)on('hc');else on('theme');
  if(sg.kb&&n-i<=4&&n-i>1)L.kb=1;
  if(i==n-1)L.gap=sec.pre&&sg.longGap?8:12;
 }else if(k=='anthem'){
  const fin=sec.final;
  on('kick','bass',...E,'bell','lead');L.bo=1;L.hv=1;if(!M.padBd){on('pad');L.pc=.86+.06*Math.min(1,p*2);if(sg.anthemGate)L.gate=1}
  if(sg.ride&&(i>=16||n<32))on('ride');
  if(sg.hasArp&&sg.style!='pedal'){on('arp');L.ao=.9}
  if(sg.acid&&M.acidA){on('acid');L.ac=.8}
  L.mg=fin?1:.94;L.lc=fin?1:.86;L.lv=fin?(i>=n/2?1.1:1):.92;L.oct=fin&&i>=n/2?1:0;if(fin&&n>=32&&i>=n-16)on('shk');
  L.crash=i%8==0?1:0;L.impact=i==0;
 }else if(k=='after'){
  on('kick','bass',...E,'bell');L.mg=.92-.07*p;L.bo=.9-.3*p;L.hv=1-.2*p;if(!M.padBd){on('pad');L.pc=.62-.3*p;if(sg.padGate)L.gate=1}
  if(sg.hasArp){on('arp');L.ao=.8-.45*p}
  if(sg.acid){on('acid');L.ac=.75-.3*p}
  if(sg.teaseMode!='none'&&p<.6){on('lead');L.lc=.62-.9*p;L.lv=.9}
  if(sg.ride&&p<.25)on('ride');
  L.crash=i==0?1:0;
 }else{
  on('kick');E.forEach((e,j)=>{if(i<Math.max(4,Math.round((E.length-j)/E.length*(n-4)/4)*4))L[e]=1});L.hv=.9-.3*p;L.mg=.85-.15*p;
  if(i<n/2){on('bass');L.bo=.6-.5*p;if(sg.hasArp){on('arp');L.ao=.45-.6*p}}
  if(i<Math.min(8,n/2)&&!M.padBd){on('pad');L.pc=.42-.28*i/8}
  if(n>=16&&i<n/2&&!M.padBd)on('theme');
  L.crash=i==0?1:0;
 }
 if(L.kick){
  L.fill=i%8==7&&b>=ob+8&&!(k=='outro'&&i>=n-8)?1:0;
  if(i%16==15&&i<n-1&&n>=32&&k!='intro'&&k!='outro'&&hash(sg.seed,b,7)<.6)L.breath=1;
  if(i%16==15&&i<n-1)L.sw=1;
  if(!L.crash&&i>0&&i%16==0)L.crash=.6;
 }
 L.e=(L.kick?.2:0)+(L.bass?.08+.06*(L.bo??1):0)+(L.hc?.05*(L.hv??1):0)+(L.ho?.05:0)+(L.clap?.05:0)+(L.perc?.03:0)+(L.shk?.03:0)+(L.ride?.05:0)+(L.pad?.03+.07*(L.pc||0)*(L.pv??1):0)+(L.arp?.02+.05*(L.ao||0):0)+(L.acid?.02+.04*(L.ac??.5):0)+(L.lead?.03+.22*(L.lc||0)*(L.lv||1)+(L.oct?.04:0):0)+(L.theme?.04:0)+(L.roll?.06:0)+(L.str?.03:0)+(L.sub?.03:0)+(L.kb?.08:0);
 return L;
}

/* ---------- song ---------- */
function makeSong(seed,mood,bpm,minutes){
 const M=MOOD[mood],r=rng(seed),rn=rng((seed^0x9e3779b9)>>>0),K=Math.floor(r()*12),sg={seed,mood,bpm,minutes,K};
 sg.scale=M.sc.map(x=>(K+x)%12);sg.center=69+((K+3)%12);sg.bassRoot=33+((K+3)%12);sg.sk=M.sk;
 const P=pick(r,PROG[mood]),ld=wpick(r,M.lead);sg.lead=ld[0];sg.style=ld[1];
 sg.cb=wpick(r,M.cb)[0];if(sg.style=='anthem'&&sg.cb==4)sg.cb=2;sg.cyc=P.length*sg.cb;
 let prev=sg.center+pick(r,[0,0,3,-2]);
 sg.ch=P.map(([d,q])=>{const ch=mkChord(sg,d,q,M);prev=anchor(ch,prev,sg.center);return ch});
 sg.lift=pick(r,[[0,0,0,0],[0,0,0,0],[0,0,1,0],[0,1,1,0],[0,0,1,1]]);
 const mo=mkMotif(r,sg.style),thm=b=>{const mel=b.filter(n=>!n.ped),keep=sg.style=='anthem'?mel:mel.filter((n,j)=>j%2==0);return keep.map((n,j)=>({s:n.s,m:n.m,len:(keep[j+1]?keep[j+1].s:16)-n.s,vel:n.vel}))};
 sg.riff=compile(sg,mo);sg.theme=sg.riff.map(thm);
 sg.home=sg.ch.find(c=>c.d==0)||sg.ch[sg.ch.length-1];
 sg.riffH=[mo.bars[0],mo.bars[1],mo.cad].map(src=>compileBar(sg,sg.home,src,0));sg.themeH=sg.riffH.map(thm);
 sg.pluckW=pick(r,['st','pw','st']);sg.acidW=pick(r,['sawtooth','sawtooth','square']);
 sg.bdInst=sg.lead=='piano'?'piano':wpick(r,M.bd)[0];
 // arp, pads, extras
 sg.hasArp=r()<(sg.style=='pedal'?.45:.85);sg.arpP=pick(r,ARP);if(r()<.5)sg.arpP=sg.arpP.concat(sg.arpP.slice().reverse());
 const am=pick(r,['16','16','syn','8']),ar=pick(r,RH);sg.arpM=Array.from({length:16},(_,s)=>am=='16'?1:am=='8'?(s%2==0?1:0):(ar.includes(s)?1:0));
 sg.arpW=pick(r,['pw','st']);sg.gateP=pick(r,GATE);sg.padGate=r()<M.gate;sg.anthemGate=r()<.3;sg.groovePad=r()<.5;
 sg.acid=sg.lead!='acid'&&r()<M.acid;
 const AI=M.mode=='phrygian'?[0,0,0,2,2,1,5,4]:[0,0,0,2,2,1,4,3];
 sg.acidP=Array.from({length:16},(_,s)=>({on:s%4==0||r()<.6,iv:pick(r,AI),acc:r()<.3,sl:r()<.22}));
 sg.bellD=M.bell;sg.ride=r()<M.ride;sg.reveal=r()<.6;sg.teaseMode=wpick(r,[['long',2],['late',1.7],['none',1.3]])[0];sg.opening=wpick(r,[['dj',2],['atmos',1.5],['riff',sg.teaseMode=='none'?0:1.3]])[0];if(sg.opening=='riff')sg.teaseMode='long';sg.bed=r()<.5;sg.kb=r()<.4;sg.longGap=r()<.4;sg.pr=r()<.6;sg.swing=M.swing||0;sg.duck=M.duck;
 // bass
 const bs=wpick(r,M.bass)[0],B=(s,len,iv,vel)=>({s,len,iv:iv||0,vel:vel||1});sg.bassStyle=bs;
 const mkB=()=>bs=='off'?[2,6,10,14].map(s=>B(s,1.7)):bs=='oct'?[2,6,10,14].map((s,i)=>B(s,1.6,i%2?12:0)):bs=='roll'?[1,2,3,5,6,7,9,10,11,13,14,15].map(s=>B(s,.85,0,s%4==2?1:.78)):bs=='gallop'?[2,3,6,7,10,11,14,15].map(s=>B(s,s%2?.8:.95,0,s%2?.75:1)):[1,5,9,13].map(s=>B(s,2.7));
 const b1=mkB(),b2=mkB(),bv=r();if(bv<.4)b2[b2.length-1].iv=12;else if(bv<.6)b2[b2.length-1].iv=7;else if(bv<.75&&bs!='roll')b2[b2.length-2].iv=12;
 sg.bassPat=[b1,b2];
 const fast=bs=='roll'||bs=='gallop';
 sg.bp={wave:pick(r,['sawtooth','sawtooth','square']),cut:(fast?230:280)+(fast?170:260)*r(),env:2.5+3*r(),dec:.045+.05*r(),q:1.5+2.5*r(),sub:.6+.3*r()};
 // drums
 const kit={};for(const k in BKIT)kit[k]=pick(r,(M.kit&&M.kit[k])||BKIT[k]);sg.kit=kit;
 const cell={a:[.55,.3,0,.35],b:[0,.4,0,.5],c:[.6,0,0,.3],d:[0,0,.7,0],e:[.5,.28,.5,.3]}[wpick(r,M.hatP)[0]],rep=c=>Array.from({length:16},(_,i)=>c[i%4]);
 const D=sg.dr={kick:rep([1,0,0,0]),clap:Array(16).fill(0),hat:rep(cell),oh:rep([0,0,1,0]),ride:rep(pick(r,[[1,0,0,0],[1,0,.6,0],[0,0,1,0]])),shk:rep([.5,.25,.7,.25]),pv:[]};
 D.clap[4]=1;D.clap[12]=1;const gv=r();if(gv<.3)D.clap[15]=.3;else if(gv<.45)D.clap[7]=.25;
 if(r()<.4)D.hat[15]=.6;
 const pk=wpick(r,M.perc)[0],mkv=(smp,g,pan,id)=>{const p=Array(16).fill(0);for(const s of pick(r,PP))p[s]=.6+.4*r();return{smp,pat:p,g,pan,id}};
 if(pk=='bongo')D.pv=[mkv('bongo_hi',.8,.35,11),mkv('bongo_mid',.8,-.3,12),mkv('bongo_lo',.7,.1,13)];
 if(pk=='tabla')D.pv=[mkv('tabla_na',.8,.3,11),mkv('tabla_te',.9,-.35,12),mkv('tabla_ke',.9,.15,13),mkv('tabla_ghe',.45,-.1,14)];
 if(pk=='rim')D.pv=[mkv('rim',.8,.3,11),mkv('clave',.6,-.35,12)];
 if(pk=='tom')D.pv=[mkv('tom_hi',.5,.3,11),mkv('tom_mid',.5,-.3,12)];
 sg.percKind=pk;sg.shk=pk=='shk'||r()<.3;sg.fills=[pick(r,[1,2,3,4]),pick(r,[1,2,3,4])];
 sg.entry=shuffle(r,['hc','ho','clap',D.pv.length?'perc':0,sg.shk?'shk':0].filter(Boolean));
 // names
 const a1=pick(rn,AP),a2=pick(rn,AP.filter(x=>x!=a1));
 sg.artist=rn()<.2?a1+pick(rn,AS)+' vs. '+a2+pick(rn,AS):a1+pick(rn,AS);
 sg.title=rn()<.15?pick(rn,W2)+' '+pick(rn,['2000','99','Rising','Reprise']):pick(rn,W1)+' '+pick(rn,W2);
 sg.mix=pick(rn,M.mixes);sg.leadName=LEADN[sg.lead]+' '+STYLEN[sg.style];
 // structure
 const bd=240/bpm;let bars=Math.round(minutes*60/bd/8)*8;while(bars*bd<240)bars+=8;while(bars*bd>600)bars-=8;
 const cand=Object.keys(TPL).filter(k=>M.tpl[k]>0&&bars>=TRANGE[k][0]&&bars<=TRANGE[k][1]);
 const tk=cand.length?wpick(r,cand.map(k=>[k,M.tpl[k]]))[0]:bars>=160?'A2':'A';
 let st=0;sg.secs=arrange(tk,bars,r).map(s=>{const o={...s,start:st};st+=s.n;return o});
 sg.bars=st;sg.bi=[];plan(sg);
 sg.secs.forEach((s,si)=>{const nx=sg.secs[si+1]?sg.secs[si+1].k:null;for(let i=0;i<s.n;i++)sg.bi.push({k:s.k,i,n:s.n,si,nx,up:nx=='groove'||nx=='lift'||nx=='anthem'||nx=='after',L:layers(s,i,sg)})});
 sg.emax=Math.max(...sg.bi.map(x=>x.L.e));sg.bd=bd;sg.dur=st*bd;
 sg.plan=[{dj:'drum intro',atmos:'beatless opening',riff:'opens on the riff'}[sg.opening],{long:sg.opening=='riff'?'riff swells from the first bar':'riff swells in from the groove',late:'riff teased before the breakdown',none:'melody held back for the breakdown'}[sg.teaseMode],sg.reveal?'chords arrive at the breakdown':'chords from the groove'];
 sg.code=M.c+bpm+'-'+Math.round(minutes*2)+'-'+seed.toString(36).toUpperCase();
 return sg;
}
function fromCode(str){
 const m=/^([EDKUBPGH])(\d{3})-(\d{1,2})-([0-9A-Z]{1,7})$/.exec(String(str).trim().toUpperCase());
 if(!m)return null;const bpm=+m[2],h=+m[3],seed=parseInt(m[4],36)>>>0;
 if(bpm<110||bpm>160||h<8||h>20)return null;
 return makeSong(seed,MOODL[m[1]],bpm,h/2);
}
function wtNeeds(sg){
 const S=new Map(),add=(k,m,long)=>{const key=k+(long?'L':'')+':'+m;if(!S.has(key))S.set(key,[k,m,long])};
 const lk=sg.lead=='saw'?sg.sk:sg.lead=='pulse'?'pw':sg.lead=='pluck'?sg.pluckW:null;
 if(lk)for(const b of sg.riff.concat(sg.riffH))for(const n of b){add(lk,n.m);if(sg.lead=='saw'){if(!n.ped)add(lk,n.m+12);if(n.chord)n.chord.forEach(c=>add(lk,c))}}
 if(sg.bdInst=='pluck')for(const b of sg.theme.concat(sg.themeH))for(const n of b)add(sg.pluckW,n.m);
 for(const c of sg.ch){c.pad.forEach(m=>add(sg.sk,m,1));c.str.forEach(m=>add(sg.sk,m));if(sg.hasArp)for(const m of c.arp){add(sg.arpW,m);add(sg.arpW,m+12)}}
 return[...S.values()];
}
