/* ---------- sample library: storage, listening queue, rotation and per-track preparation ---------- */
const ROLE={kick:['Kick','Drums'],clap:['Clap or snare','Drums'],hat:['Closed hat','Drums'],ohat:['Open hat','Drums'],ride:['Ride','Drums'],perc:['Percussion','Drums'],crash:['Crash','Drums'],dloop:['Drum loop','Loops'],mloop:['Melodic loop','Loops'],inst:['Instrument note','Notes'],bass:['Bass note','Notes'],stab:['Chord stab','Notes'],vox:['Vocal','Vocals'],tex:['Background','Effects'],riser:['Riser or fill','Effects'],impact:['Impact or fall','Effects']};
const WANT={kick:1,clap:2,hat:2,ohat:2,ride:1,perc:4,crash:3,dloop:3,mloop:2,bass:1,inst:2,stab:1,tex:2,vox:3,riser:3,impact:2};
const LIB=new Map(),RAWM=new Map();let KIT={},KITSG=null,SEQ=0;
/* background workers do the heavy listening so the music never stutters */
const DSPX=makeDSP(),earSrc=()=>makeDSP+';'+makeEar+';'+makeWarp+';const D=makeDSP(),E=makeEar(D,'+JSON.stringify(EARNET)+','+JSON.stringify(LOOPNET)+'),W=makeWarp(D);onmessage=e=>{const{id,op,a}=e.data;let r=null,x=null;try{if(op=="hear")r=E.listen(a.chs,a.sr,a.name,a.path,a.tags);else{r=W.prepare(a);if(r)x=r.chs.map(c=>c.buffer)}}catch(q){r={error:String(q)}}postMessage({id,r},x||[])}';
function mkWorker(){
 let w=null,n=0,local=null;const wait=new Map();
 try{w=new Worker(URL.createObjectURL(new Blob([earSrc()],{type:'text/javascript'})));w.onmessage=e=>{const f=wait.get(e.data.id);wait.delete(e.data.id);f&&f(e.data.r)};w.onerror=()=>{w=null;for(const f of wait.values())f({error:'worker'});wait.clear()}}catch(e){w=null}
 return(op,a)=>{if(w)return new Promise(res=>{const id=++n;wait.set(id,res);w.postMessage({id,op,a},a.chs.map(c=>c.buffer))});if(!local){const E=makeEar(DSPX,EARNET,LOOPNET),W=makeWarp(DSPX);local={hear:a=>E.listen(a.chs,a.sr,a.name,a.path,a.tags),prep:a=>W.prepare(a)}}return new Promise(res=>setTimeout(()=>{try{res(local[op](a))}catch(e){res({error:String(e)})}},0))};
}
const earW=mkWorker(),prepW=mkWorker();

/* ---- storage in this browser ---- */
let DBP=null;
const ldb=()=>DBP||(DBP=new Promise((res,rej)=>{const q=indexedDB.open('trance-library',1);q.onupgradeneeded=()=>{q.result.createObjectStore('items');q.result.createObjectStore('raw')};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}));
const dbDo=async(st,md,f)=>{const d=await ldb();return new Promise((res,rej)=>{const t=d.transaction(st,md),q=f(t.objectStore(st));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error)})};
async function putRaw(id,ab){try{await dbDo('raw','readwrite',s=>s.put(ab,id));return true}catch(e){RAWM.set(id,ab);return false}}
async function getRaw(id){if(id.startsWith('f:'))return facRaw(id).catch(()=>null);if(RAWM.has(id))return RAWM.get(id);try{return await dbDo('raw','readonly',s=>s.get(id))}catch(e){return null}}
const saveItem=it=>dbDo('items','readwrite',s=>s.put(it,it.id)).catch(()=>{});
let SVT=0;const dirty=new Set(),saveSoon=it=>{dirty.add(it);clearTimeout(SVT);SVT=setTimeout(()=>{const a=[...dirty];dirty.clear();dbDo('items','readwrite',s=>{let q;for(const i of a)q=s.put(i,i.id);return q}).catch(()=>{})},400)};
async function dropItem(it){LIB.delete(it.id);dbDo('items','readwrite',s=>s.delete(it.id)).catch(()=>{});if(![...LIB.values()].some(o=>o.raw==it.raw)){RAWM.delete(it.raw);dbDo('raw','readwrite',s=>s.delete(it.raw)).catch(()=>{})}}

/* ---- decoding: whatever the browser can read, plus AIFF, which most cannot ---- */
let OAC=null;
async function decodeAny(ab,tg){
 if(tg.type=='aiff'){const r=DSPX.decodeAIFF(ab,tg);if(r)return{chs:r.sr==44100?r.chs:r.chs.map(c=>DSPX.sinc(c,44100/r.sr)),sr:44100}}
 OAC=OAC||new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,44100);
 const b=await new Promise((res,rej)=>{const p=OAC.decodeAudioData(ab.slice(0),res,rej);if(p&&p.catch)p.catch(rej)}),o=[];for(let c=0;c<Math.min(2,b.numberOfChannels);c++)o.push(Float32Array.from(b.getChannelData(c)));return{chs:o,sr:b.sampleRate};
}
/* zip packs are opened here in the page */
async function unzip(file){
 const n=file.size,tail=new DataView(await file.slice(Math.max(0,n-66000)).arrayBuffer());let p=tail.byteLength-22;while(p>=0&&tail.getUint32(p,true)!=0x06054b50)p--;if(p<0)throw new Error('zip');
 const cnt=tail.getUint16(p+10,true),cs=tail.getUint32(p+12,true),co=tail.getUint32(p+16,true),d=new DataView(await file.slice(co,co+cs).arrayBuffer()),td=new TextDecoder(),out=[];
 for(let i=0,q=0;i<cnt&&q+46<=d.byteLength&&d.getUint32(q,true)==0x02014b50;i++){const m=d.getUint16(q+10,true),z=d.getUint32(q+20,true),u=d.getUint32(q+24,true),a=d.getUint16(q+28,true),b=d.getUint16(q+30,true),c=d.getUint16(q+32,true),o=d.getUint32(q+42,true),name=td.decode(new Uint8Array(d.buffer,q+46,a));q+=46+a+b+c;
  if(isAudio(name)&&!/(^|\/)(\.|__MACOSX)/.test(name))out.push({name:name.split('/').pop(),path:file.name.replace(/\.zip$/i,'')+'/'+name.split('/').slice(0,-1).join('/'),size:u,get:async()=>{const h=new DataView(await file.slice(o,o+30).arrayBuffer()),s=o+30+h.getUint16(26,true)+h.getUint16(28,true),bl=file.slice(s,s+z);if(m==0)return bl.arrayBuffer();if(m!=8||typeof DecompressionStream=='undefined')throw new Error('zip');return new Response(bl.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()}})}
 return out;
}
const isAudio=n=>/\.(wav|wave|mp3|ogg|oga|opus|flac|m4a|aac|aiff?|aifc|webm)$/i.test(n);
function stamp(ab){const u=new Uint8Array(ab),n=u.length,st=Math.max(1,Math.floor(n/4096));let h=2166136261^n;for(let i=0;i<n;i+=st){h^=u[i];h=Math.imul(h,16777619)}return n.toString(36)+'-'+(h>>>0).toString(36)}

/* ---- adding sounds ---- */
const Q={todo:[],run:0,done:0,total:0,added:0,dup:0,bad:[],mem:0};
async function addSounds(list){
 let files=[];
 for(const f of list){if(/\.zip$/i.test(f.name)){try{files.push(...await unzip(f.file))}catch(e){Q.bad.push([f.name,'couldn\u2019t be opened'])}}else if(isAudio(f.name)||/^audio\//.test(f.file.type))files.push({name:f.name,path:f.path||'',size:f.file.size,get:()=>f.file.arrayBuffer()});else if(list.length<4)Q.bad.push([f.name,'isn\u2019t an audio file'])}
 if(!Q.run&&!Q.todo.length)Q.done=Q.total=Q.added=Q.dup=0;
 Q.todo.push(...files);Q.total+=files.length;libStatus();if(!files.length)return finishAdd();
 while(Q.run<2&&Q.todo.length){Q.run++;(async()=>{while(Q.todo.length){const f=Q.todo.shift();try{await addOne(f)}catch(e){Q.bad.push([f.name,e&&e.say||'couldn\u2019t be read'])}Q.done++;libStatus();if(Q.done%6==0)renderLib()}Q.run--;if(!Q.run)finishAdd()})()}
}
const say=t=>Object.assign(new Error(t),{say:t});
async function addOne(f){
 if(f.size>150e6)throw say('is over 150 MB');
 const ab=await f.get(),raw=stamp(ab);if([...LIB.values()].some(i=>i.raw==raw)){Q.dup++;return}
 const tg=DSPX.tags(ab);let d;try{d=await decodeAny(ab,tg)}catch(e){throw say('is in a format this browser can\u2019t read')}
 if(d.chs[0].length/d.sr>900)throw say('is longer than 15 minutes');
 const r=await earW('hear',{chs:d.chs,sr:d.sr,name:f.name,path:f.path,tags:tg});if(!r||r.error)throw say('couldn\u2019t be read');
 if(r[0].role=='none')throw say(r[0].bad=='silent'?'is silent':'is too short to use');
 if(!await putRaw(raw,ab))Q.mem++;
 const nm=DSPX.names(f.name,f.path);
 r.forEach((an,i)=>{const it={id:raw+(r.length>1?'.'+(i+1):''),raw,name:f.name.replace(/\.[a-z0-9]{2,4}$/i,'')+(r.length>1?' ('+(i+1)+')':''),path:f.path,role:an.role,an,on:true,pin:false,vol:1,ov:{},used:0,last:0,stem:an.role=='inst'||an.role=='bass'?nm.stem&&f.path+'|'+nm.stem:'',at:Date.now()+i/100};LIB.set(it.id,it);saveItem(it)});Q.added+=r.length;
}
function finishAdd(){renderLib();libStatus(true);if(Q.added&&A.sg)rekit(true)}

/* ---- the built-in library: public-domain recordings, loaded only when a track calls for them ---- */
const FAC=new Map(),CORE=new Map(),FRAW=new Map(),FOFF=new Set();let READY=0;
const MADE={fsa:['Fugue State Audio'],sg:['Stargate'],ml2:['Microlag'],fs:['Freesound'],spi:['Sonic Pi'],ml:['Meadowlark'],vcsl:['Versilian Studios'],core:['Stargate and Sonic Pi'],obxf:['OB-Xf patch'],surge:['Surge XT patch'],js80p:['Attila Magyar'],fp:['FreePats'],mck:['Mck Audio'],uzu:['uzu drumkit'],sa:['Switch Angel'],bo:['bokk3'],lf:['loopfall'],fl:['Frank Wen, FluidR3'],gs:['Greg Sullivan'],jl:['Jeff Learman'],hm:['Matt Tytel'],ho:['Cris Owl Alvarez'],hs:['SF, Helm'],hk:['Mikolis'],hz:['Ones & Zeros']};
async function openFac(){
 try{const r=await fetch('lib/library.json');if(!r.ok)return;const l=await r.json();for(const k of Array.isArray(P.facOff)?P.facOff:[])FOFF.add(k);for(const o of l){const it={id:'f.'+o.i,fac:1,raw:'f:'+o.f+(o.b?'#'+o.b:''),name:o.n,path:o.w||(MADE[o.c]||[''])[0],cr:o.c,ln:o.l||'',core:o.k||'',role:o.r,an:o.a,m:o.m,gp:o.g||'',len:o.s,vol:1,tr:o.t||1,ov:{},pin:false,used:0,last:0,at:0,stem:/inst|bass/.test(o.r)?o.g||'':''};it.key=it.stem?'g.'+it.stem:it.id;it.sh=[...it.id].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261)>>>8;FAC.set(it.id,it);if(it.core)CORE.set(it.core,it)}
  /* notes of one instrument, or one percussion set, travel together */
  const g=new Map(),end=new Map();for(const it of FAC.values()){const[f,b]=it.raw.slice(2).split('#');if(!b)continue;const[x,y]=b.split(',').map(Number),k=f+'|'+(it.gp||it.id),e=g.get(k)||{f,x,y,l:[]};e.x=Math.min(e.x,x);e.y=Math.max(e.y,y);e.l.push(it.raw);g.set(k,e);end.set(f,Math.max(end.get(f)||0,y))}
  for(const e of g.values())for(const r of e.l)SPAN.set(r,[e.x,e.y,e.x>0||e.y<end.get(e.f)])}catch(e){}
}
/* short sounds share a file, so ask for just the stretch that holds this one; if the host sends the whole file, keep it */
let RANGED=true;const SPAN=new Map();
async function facRaw(id){
 const[f,b]=id.slice(2).split('#'),get=(k,h,ok)=>{let p=FRAW.get(k);if(!p){p=fetch('lib/'+f,h?{headers:{Range:h}}:undefined).then(ok);FRAW.set(k,p);p.catch(()=>FRAW.delete(k));if(FRAW.size>64)FRAW.delete(FRAW.keys().next().value)}return p},
  whole=()=>get(f,'',async r=>{if(!r.ok)throw new Error(f);return{at:0,ab:await r.arrayBuffer()}});
 if(!b)return(await whole()).ab;
 const[x,y]=b.split(',').map(Number),sp=SPAN.get(id)||[x,y,0];let q;
 if(sp[2]&&RANGED&&!FRAW.has(f))q=await get(f+'|'+sp[0],'bytes='+sp[0]+'-'+(sp[1]-1),async r=>{if(!r.ok)throw new Error(f);const ab=await r.arrayBuffer();if(r.status==206&&ab.byteLength==sp[1]-sp[0])return{at:sp[0],ab};RANGED=false;if(ab.byteLength<sp[1])throw new Error(f);FRAW.set(f,Promise.resolve({at:0,ab}));return{at:0,ab}}).catch(()=>null);
 if(!q)q=await whole();return q.ab.slice(x-q.at,y-q.at);
}
/* a decoder may leave the encoder's lead-in on the front; put the first sample back where it was */
async function audioOf(it){
 const ab=await getRaw(it.raw);if(!ab)return null;const d=await decodeAny(ab,DSPX.tags(ab));
 if(it.len){const x=d.chs[0].length-it.len;if(x!=0)d.chs=d.chs.map(c=>{const s=x>200?Math.min(x,1105):0,y=new Float32Array(it.len);y.set(c.subarray(s,s+it.len));return y})}
 return d;
}
/* which built-in recordings a track uses follows from its code, so a code sounds the same everywhere */
const FGATE={kick:.87,clap:.87,hat:.87,ohat:.84,ride:.75,perc:.86,crash:.82,dloop:.48,tex:.62,riser:.66,impact:.5,bass:.42,stab:.15,vox:.1},
 LANES=[['p',.62],['t',.62],['a',.52],['l',.38]],LANE={p:'pad',t:'theme',a:'arp',l:'lead'},strH=q=>[...q].reduce((h,c)=>h*31+c.charCodeAt(0)|0,7);
function builtIn(sg,kit,salt){
 const out={},L=sg.code[0],sd=(sg.seed^Math.imul((salt||0)+1,0x3c6ef35f))>>>0,mine=['inst','mloop','stab','bass','vox'].some(r=>kit[r]);
 Object.keys(FGATE).forEach((role,ri)=>{
  if(kit[role])return;let g=FGATE[role];if(mine&&/stab|bass|vox/.test(role))g*=.4;
  /* the sound the arrangement asks for by default is part of the library too */
  const cn=sg.kit[role],ci=cn&&CORE.get(cn);if(hash(sd,ri,401)>g){if(ci&&!FOFF.has(ci.key))out[role]=[{it:ci,s:{f:.6}}];return}
  const seen=new Set(),c=[];for(const it of FAC.values()){if(it.role!=role||FOFF.has(it.key)||it.m&&!it.m.includes(L))continue;const k=role=='perc'||it.gp&&role=='bass'?it.gp:'';if(k&&seen.has(k))continue;const s=suits(it,role,sg);if(!s)continue;if(k)seen.add(k);c.push({it,s,v:-Math.log(hash(sd,k?strH(k):it.sh,402)+1e-9)/((it.m?1.6:1)*Math.max(.2,s.f))})}
  if(!c.length)return;c.sort((a,b)=>a.v-b.v);const h=n=>hash(sd,ri,410+n);let n=1;
  if(role=='perc'){const f=[...FAC.values()].filter(i=>i.role=='perc'&&i.gp==c[0].it.gp&&!FOFF.has(i.key)).map(i=>({it:i,s:{f:.6}})).sort((a,b)=>hash(sd,a.it.sh,403)-hash(sd,b.it.sh,403));out.perc=f.slice(0,4);return}
  if(role=='riser'){const t=q=>q.it.an.top||q.it.an.dur,a=c.find(q=>t(q)<sg.bd*1.35),b=c.find(q=>t(q)>2.9);out.riser=[a,b].filter(Boolean);return}
  if(role=='hat'||role=='dloop'||role=='tex')n=h(1)<.45?2:1;if(role=='crash')n=2;
  out[role]=c.slice(0,n);
 });
 /* one recorded instrument for each musical part: pads, breakdown tune, arpeggio, and a layer under the lead */
 if(!kit.inst){const used=new Set(),I=[];LANES.forEach(([ln,g0],i)=>{let g=g0;if(ln=='t')g={D:.75,B:.78,G:.45,K:.45,H:.4}[L]||g;if(ln=='p'&&(L=='D'||L=='B'))g=.75;if(mine)g*=.4;if(hash(sd,i,431)>g)return;
  let best=null,bv=1e9;const seen=new Set();for(const it of FAC.values()){if(it.role!='inst'||!it.ln.includes(ln)||seen.has(it.stem)||used.has(it.stem)||FOFF.has(it.key)||it.m&&!it.m.includes(L))continue;seen.add(it.stem);const v=-Math.log(hash(sd,strH(it.stem),440+i)+1e-9)/(it.m?1.6:1);if(v<bv){bv=v;best=it}}
  if(best){used.add(best.stem);I.push({it:best,s:{f:1},lane:LANE[ln]})}});if(I.length)out.inst=I}
 return out;
}

/* ---- does it fit this track? ---- */
const mod12=x=>((Math.round(x)%12)+12)%12;
function keyFit(chr,sg,lim){let b=-9,bs=0;const K=sg.K,w=Array(12).fill(-.75);sg.scale.forEach((p,i)=>{w[p]=i==0?1:i==4?.95:i==2?.92:.72});for(let s=-lim;s<=lim;s++){let v=0;for(let p=0;p<12;p++)v+=chr[mod12(p-s)]*w[p];v-=Math.abs(s)*.012;if(v>b){b=v;bs=s}}return{s:bs,v:b}}
const chordFit=(chr,s,ch)=>{let v=0;for(let p=0;p<12;p++)v+=chr[mod12(p-s)]*(ch.ct.includes(p)?1:ch.sc.includes(p)?.5:-.7);return v};
function eff(it){const a=it.an,o=it.ov;if(!o||!Object.keys(o).length)return a;const e={...a};if(o.bpm&&a.bpm){const D=a.dur,b=Math.max(.5,2**Math.round(Math.log2(Math.max(.4,D*o.bpm/240))));e.bpm=o.bpm;e.bars=b}else if(o.bpm){e.bpm=o.bpm;e.bars=Math.max(1,2**Math.round(Math.log2(Math.max(.6,a.dur*o.bpm/240))));e.on=a.on||[]}if(o.root!=null){e.root=o.root;e.rok=1}if(o.key!=null){const m=o.key>=12,k=o.key%12;e.key=k;e.kmode=m?'maj':'min';const sc=m?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10];if(a.chr){const c=a.chr.map((v,i)=>sc.includes(mod12(i-k))?v+.04:v*.15),t=c.reduce((x,y)=>x+y,0);e.chr=c.map(v=>v/t)}}return e}
const roleOf=it=>it.ov.role||it.role;
function tempoFit(bpm,t){let e=9;for(const k of[1,.5,2])e=Math.min(e,Math.abs(Math.log(t/(bpm*k))));return e}
function suits(it,role,sg){
 const a=eff(it);
 if(role=='dloop'||role=='mloop'){if(!a.bpm)return null;const t=tempoFit(a.bpm,sg.bpm);if(t>(role=='dloop'?.36:.26))return null;if(role=='dloop')return{f:1-t*2};if(!a.chr)return null;const k=keyFit(a.chr,sg,5);if(k.v<.4)return null;return{f:k.v-t,semi:k.s,kv:k.v}}
 if(role=='inst'||role=='bass')return a.root!=null&&a.rok>.3?{f:Math.min(1,a.rok)}:null;
 if(role=='stab'){if(!a.chr)return null;const all=[sg.home,...sg.ch].map(c=>{let b=-9,bs=0;for(let s=-6;s<=6;s++){const v=chordFit(a.chr,s,c)-Math.abs(s)*.015;if(v>b){b=v;bs=s}}return{s:bs,v:b}});return all[0].v<.4?null:{f:all[0].v,sh:all}}
 if(role=='tex'){if(!a.chr||!(a.tun>.3)||a.ton<.25)return{f:.6,semi:0};const k=keyFit(a.chr,sg,3);return k.v<.38?null:{f:k.v,semi:k.s}}
 if(role=='vox'){if(!a.sung||!a.chr)return{f:.6,semi:0};const k=keyFit(a.chr,sg,4);return{f:k.v,semi:k.v>.4?k.s:0}}
  return{f:.6};
}
/* least recently heard first, so a big library works its way round */
function chooseKit(sg,saved){
 const kit={},r=rng((sg.seed^0x51ed270b)>>>0),mine=P.smode||'mine';if(mine=='off')return kit;
 for(const role in WANT){
  const pool=[...LIB.values()].filter(i=>i.on&&roleOf(i)==role);const jit=r(),gate=r();if(!pool.length)continue;
  if(saved&&saved[role]){if(!saved[role].length)continue;const g=saved[role].map(id=>LIB.get(id)).filter(i=>i&&i.on&&roleOf(i)==role).map(i=>({it:i,s:suits(i,role,sg)})).filter(o=>o.s);if(g.length){kit[role]=g;continue}}
  const seen=new Set(),c=[];pool.sort((a,b)=>a.last-b.last||a.at-b.at);
  pool.forEach((it,i)=>{const s=suits(it,role,sg);if(!s)return;const st=it.stem;if(st){if(seen.has(st))return;seen.add(st)}c.push({it,s,v:(it.pin?100:0)+(1-i/pool.length)*1.6+(it.last?0:.8)+s.f*.8+hash(sg.seed,i,role.length*7+role.charCodeAt(0))*.7})});
  if(!c.length)continue;c.sort((a,b)=>b.v-a.v);
  /* the sounds that define a track take turns with the built-in ones when the pool is small */
  const core=role=='inst'||role=='bass'||role=='mloop'||role=='stab',fresh=c[0].it.pin||!c[0].it.last,p=mine=='blend'?.5:core?c.length/(c.length+1)+.15:1;
  if(!fresh&&gate>p)continue;
  kit[role]=c.slice(0,WANT[role]);
 }
 /* restraint: two featured ideas per track is plenty, the rest wait their turn */
 if(!saved){const ft=['mloop','inst','stab','bass'].filter(r=>kit[r]&&!kit[r][0].it.pin).sort((a,b)=>kit[a][0].it.last-kit[b][0].it.last||hash(sg.seed,a.length,5)-hash(sg.seed,b.length,5)),pn=['mloop','inst','stab','bass'].filter(r=>kit[r]&&kit[r][0].it.pin).length;for(const r of ft.slice(Math.max(0,2-pn)))delete kit[r]}
 return kit;
}
/* ---- sound shaping ----
   p pitch, len length, att softer start, tone, drv drive, crush lo-fi, rev backwards, sp reverb, ec echo, v level.
   A sound you have shaped keeps your settings in every track. The rest get small changes that follow from the track code. */
const twKey=it=>it.fac?(it.role=='perc'&&it.gp?'p.'+it.gp:it.key):it.stem?'u.'+it.stem:it.id,TWN={p:0,len:1,att:0,tone:0,drv:0,crush:0,rev:0,sp:0,ec:0,v:1};
const tonal=(role,a)=>role=='inst'||role=='bass'||role=='mloop'||role=='stab'||(role=='vox'||role=='tex')&&!!a.chr&&(a.sung||a.tun>.3);
function autoTw(it,role,sg){
 const lv=P.vary==null?1:P.vary;if(!it.fac||!lv)return null;const k=twKey(it),z=strH(k)>>>4,B=lv>1?1.9:1,h=n=>hash(sg.seed,z,600+n),r=(n,a,b)=>a+(b-a)*h(n),on=(n,p)=>h(n)<Math.min(.95,p*(lv>1?1.5:1)),w={},c=(v,a,b)=>Math.round(clamp(v,a,b)*100)/100;
 const D=/kick|clap|hat|ride|perc|crash|riser|impact/.test(role);
 if(role=='kick'){if(on(1,.5))w.len=c(1-r(2,0,.3)*B,.45,1);if(on(3,.45))w.drv=c(r(4,.06,.26)*B,0,.6);if(on(5,.4))w.tone=c(r(6,-.16,.16)*B,-.35,.35)}
 else if(D||role=='dloop'){if(on(1,.7)&&!/impact/.test(role))w.p=Math.round(clamp(r(2,-2.6,2.6)*(role=='dloop'?.9:1.2)*B,-7,7));if(on(3,.5)&&!/riser|dloop/.test(role))w.len=c(1-r(4,.05,.42)*B,.25,1);if(on(5,.55))w.tone=c(r(6,-.24,.3)*B,-.55,.6);if(on(7,.35))w.drv=c(r(8,.08,.32)*B,0,.65);if(on(9,.16))w.crush=c(r(10,.1,.3)*B,0,.55);if(/perc|clap/.test(role)){if(on(11,.35))w.ec=c(r(12,.08,.3)*B,0,.6);if(on(13,.35))w.sp=c(r(14,.08,.3)*B,0,.6)}if(lv>1&&/perc|hat/.test(role)&&h(15)<.14)w.rev=1}
 else if(role=='inst'||role=='stab'){if(on(1,.6))w.tone=c(r(2,-.42,.26)*B,-.75,.5);if(on(3,.35))w.len=c(1-r(4,.1,.45)*B,.3,1);else if(on(5,.3)&&role=='inst')w.att=c(r(6,.08,.3)*B,0,.55);if(on(7,.3))w.drv=c(r(8,.06,.28)*B,0,.6);if(on(9,.12))w.crush=c(r(10,.08,.24)*B,0,.5);if(on(11,.35))w.ec=c(r(12,.08,.32)*B,0,.6);if(on(13,.3))w.sp=c(r(14,.08,.3)*B,0,.6)}
 else if(role=='bass'){if(on(1,.5))w.tone=c(r(2,-.2,.2)*B,-.4,.4);if(on(3,.45))w.drv=c(r(4,.06,.34)*B,0,.65);if(on(5,.3))w.len=c(1-r(6,.1,.4)*B,.4,1)}
 else if(role=='tex'){if(on(1,.6))w.tone=c(r(2,-.45,.2)*B,-.7,.4);if(h(3)<.3)w.rev=1;if(on(4,.35))w.sp=c(r(5,.1,.4)*B,0,.7)}
 else if(role=='vox'){if(on(1,.6))w.ec=c(r(2,.15,.45)*B,0,.8);if(on(3,.5))w.sp=c(r(4,.1,.4)*B,0,.7);if(on(5,.3))w.tone=c(r(6,-.3,.2)*B,-.5,.4)}
 for(const q in w)if(w[q]===TWN[q])delete w[q];return Object.keys(w).length?w:null;
}
const twOf=(it,role,sg)=>(P.tw&&P.tw[twKey(it)])||autoTw(it,role,sg)||null;
const PREP=new Map();
async function prepOne(pk,role,sg){
 const it=pk.it,a=eff(it),w=twOf(it,role,sg),vo=/vox|mloop|tex/.test(role)&&w&&w.p||0,j0=w?{len:w.len??1,att:w.att||0,tone:w.tone||0,drv:w.drv||0,crush:w.crush||0,rev:w.rev||0,p:/inst|bass/.test(role)||vo?0:w.p||0}:null,semi=(pk.s.semi||0)+vo,key=[it.id,role,/loop/.test(role)||role=='tex'?sg.bpm:0,semi,JSON.stringify(it.ov),JSON.stringify(j0)].join('|');let e=PREP.get(key);
 if(!e){
  const d=await audioOf(it);if(!d)return null;const j={role,an:a,chs:d.chs,sr:d.sr,bpm:sg.bpm,semi,tw:j0};
  if(role=='tex'){j.tight=!!a.bpm&&tempoFit(a.bpm,sg.bpm)<.2}
  if(role=='vox'&&a.bpm&&a.gf>.5&&tempoFit(a.bpm,sg.bpm)<.14){let m=1,b=9;for(const k of[1,.5,2]){const q=Math.abs(Math.log(sg.bpm/(a.bpm*k)));if(q<b){b=q;m=k}}j.ratio=a.bpm*m/sg.bpm}
  const r=await prepW('prep',j);if(!r||r.error)return null;
  /* loops get a few extra milliseconds copied from their start so bars join without a click */
  const loop=r.bars&&/loop|tex/.test(role),n=r.chs[0].length,ex=loop?Math.round(.012*r.sr):0,b=new AudioBuffer({numberOfChannels:r.chs.length,length:n+ex,sampleRate:r.sr});
  r.chs.forEach((c,i)=>{const o=b.getChannelData(i);o.set(c);if(ex)o.set(c.subarray(0,ex),n)});
  e={key,buf:b,dur:n/r.sr,bars:r.bars||0,ratio:r.ratio||1,mult:r.mult||1,swing:r.swing,loose:r.loose,hold:r.hold||null,semi:j.semi};PREP.set(key,e);
 }
 const ref=role=='inst'||role=='bass'?-11.5:role=='dloop'?-17:role=='mloop'||role=='vox'||role=='stab'?-15:role=='tex'?-20:-14;let g=clamp(10**((ref-a.loud)/20),.2,2.6);if(ROLE[role][1]=='Drums')g=clamp(g,.35,2.6)**.5;g*=it.tr||1;
 return{...e,it,role,a,s:pk.s,tw:w,lane:pk.lane,g:g*it.vol*(w?w.v??1:1),v0:it.vol,name:it.name};
}
/* several notes of the same instrument become one playable instrument */
async function zones(pk,role,sg){
 const sib=pk.it.stem?[...(pk.it.fac?FAC:LIB).values()].filter(i=>(i.on||i.fac)&&i.stem==pk.it.stem&&roleOf(i)==role&&suits(i,role,sg)):[pk.it],byR=new Map();for(const i of sib){const k=Math.round(eff(i).root);if(!byR.has(k)||i.id==pk.it.id)byR.set(k,i)}
 const C=role=='bass'?sg.bassRoot+3:sg.center,near=[...byR.values()].sort((a,b)=>Math.abs(eff(a).root-C)-Math.abs(eff(b).root-C)).slice(0,10),out=[];
 for(const i of near){const z=await prepOne({it:i,s:suits(i,role,sg),lane:pk.lane},role,sg);if(z)out.push({...z,root:z.a.root})}
 if(!out.length)return null;out.sort((a,b)=>a.root-b.root);const h=out.find(z=>z.it.id==pk.it.id)||out[0];return{...h,zones:out,kind:h.a.kind||'lead'};
}
const pcD=(a,b)=>{const d=((a-b)%12+18)%12-6;return d};
function arrangeKit(K,sg){
 const h=k=>hash(sg.seed,k,811);
 if(K.dloop){K.dloop.sort((a,b)=>a.a.dens*(a.mult||1)-b.a.dens*(b.mult||1));K.dloop.forEach(l=>{l.low=l.a.sub>-14||l.a.low>-7;l.top=l.a.cen>5200;l.busy=l.a.dens*l.mult/l.ratio})}
 if(K.mloop)K.mloop.forEach(l=>{l.prog=Math.min(...sg.ch.map(c=>chordFit(l.a.chr,l.s.semi,c)))>.5});
 if(K.kick){const k=K.kick[0],a=k.a;k.rate=1;if(!(k.tw&&k.tw.p)&&a.root!=null&&a.rok>.45&&a.root<46){const s=[sg.K,sg.K+7].map(p=>pcD(p,a.root)).sort((x,y)=>Math.abs(x)-Math.abs(y))[0];if(Math.abs(s)<=1.6&&Math.abs(s)>.08){k.rate=2**(s/12);k.tuned=s}}k.thin=a.sub<-7}
 const lane={};K.lane=lane;
 for(const e of K.inst||[]){
  const med=e.lane=='pad'?60:e.lane=='arp'?71:sg.center+3;let o=0,b=99;for(const k of[0,-12,12,-24]){const q=Math.min(...e.zones.map(z=>Math.abs(med+k-z.root)))+Math.abs(k)*.35;if(q<b){b=q;o=k}}e.oct=o;
  /* built-in instruments play the part they were chosen for */
  if(e.it.fac){lane[e.lane||'theme']=e;continue}
  if(e.kind=='pad'&&!lane.pad)lane.pad=e;else if(!lane.lead&&(e.it.pin||e.first||h(3)<.62))lane.lead=e;else if(!lane.theme)lane.theme=e;else if(!lane.arp&&e.kind=='pluck')lane.arp=e;else if(!lane.lead)lane.lead=e}
 if(K.perc){const pl=sg.dr.pv.length?sg.dr.pv:[0,1,2].map(i=>{const p=Array(16).fill(0);for(const s of PP[Math.floor(h(20+i)*PP.length)])p[s]=.6+.4*h(30+i*16+s);return{pat:p,g:.8,pan:[.35,-.35,.1][i],id:11+i}});K.pv=pl.slice(0,Math.max(2,Math.min(pl.length,K.perc.length+1)))}
 if(K.vox){
  const at={},ph=K.vox.filter(v=>v.dur>1),sh=K.vox.filter(v=>v.dur<=1);let p=0,q=0;K.voxAt=at;
  const fits=(v,n)=>v.dur<=n*sg.bd+.3,put=(bar,v,o)=>{if(v&&bar<sg.bars&&!at[bar])at[bar]={v,...o}},nextP=n=>{for(let i=0;i<ph.length;i++){const v=ph[(p+i)%ph.length];if(fits(v,n)){p=p+i+1;return v}}return null},nextS=()=>sh.length?sh[q++%sh.length]:null;
  sg.secs.forEach(s=>{
   if(s.k=='bd'){const a=s.n>=16?4:Math.min(2,s.n>>2);put(s.start+a,nextP(s.n-a)||nextS(),{lvl:1});if(s.n>=24)put(s.start+(s.n>>1)+2,nextP(s.n/2-2)||nextS(),{lvl:.9});if(s.n>=40)put(s.start+s.n-8,nextP(8)||nextS(),{lvl:.9})}
   if(s.k=='build'){const v=sh.find(v=>v.dur<sg.bd*.8)||null;if(v)at['gap'+(s.start+s.n-1)]={v,lvl:1};const c=v||ph[p%(ph.length||1)];if(c&&h(5)<.75)at['chop'+s.start]={v:c}}
   if(s.k=='anthem'){if(s.n>=32)put(s.start+16,nextP(8)||nextS(),{lvl:.85});else put(s.start+8,nextS(),{lvl:.8});if(s.final&&sh.length)put(s.start,nextS(),{lvl:.8})}
   if(s.k=='groove'&&s.n>=24)put(s.start+s.n-9,nextS(),{lvl:.5,wet:1});
   if(s.k=='after')put(s.start+8,nextS(),{lvl:.55,wet:1})})}
 return K;
}
let KTOK=0;
async function buildKit(sg,saved,onPart,salt,warm){
 const tok=warm?KTOK:++KTOK,own=LIB.size?chooseKit(sg,saved):{},ch={...own,...builtIn(sg,own,salt)},K={ids:{}},order=['kick','hat','clap','ohat','perc','dloop','crash','ride','tex','inst','bass','mloop','vox','riser','impact','stab'];
 for(const i of LIB.values())if(i.on)K.ids[roleOf(i)]=[];for(const r in own)K.ids[r]=own[r].map(p=>p.it.id);for(const r in ch)for(const p of ch[r])if(p.it.fac)getRaw(p.it.raw);
 let last=performance.now();
 for(const role of order)if(ch[role]){for(const p of ch[role]){let e=null;try{e=role=='inst'||role=='bass'?await zones(p,role,sg):await prepOne(p,role,sg)}catch(x){console.error(x)}if(tok!=KTOK)return null;if(e){e.first=!p.it.last;(K[role]=K[role]||[]).push(e)}}if(onPart&&performance.now()-last>900){last=performance.now();onPart(arrangeKit({...K},sg))}}
 const keep=new Set();for(const r in ch)for(const e of K[r]||[])for(const z of e.zones||[e])keep.add(z.key);if(!warm&&PREP.size>110)for(const k of[...PREP.keys()])if(!keep.has(k)&&PREP.size>70)PREP.delete(k);
 return arrangeKit(K,sg);
}
/* (re)choose sounds for the track that is loaded; a playing track picks them up at the next bar */
async function rekit(swap){
 const sg=A.sg,c=crate.find(q=>q.code==sg.code),saved=swap==='same'?KIT.ids:swap?null:c&&c.kit;if(!LIB.size&&!FAC.size){KTOK++;KIT={};KITSG=sg;renderUse();return}
 if(swap==='swap'&&c){c.fs=(c.fs||0)+1;save()}const salt=c&&c.fs||0;
 KBUSY=true;renderUse();const K=await buildKit(sg,saved,k=>{if(A.sg===sg){KIT=k;KITSG=sg}},salt);if(!K||A.sg!==sg)return;KBUSY=false;KIT=K;KITSG=sg;
 if(!saved&&LIB.size){SEQ++;for(const r in K.ids)for(const id of K.ids[r]){const i=LIB.get(id);if(i){i.used++;i.last=SEQ;saveSoon(i)}}if(c){c.kit=K.ids;save()}}
 renderUse();renderLib();
}
let KBUSY=false;
/* what was done to each sound, in plain words */
const FIXW={dc:'removed an off-centre offset',side:'was on one side only, now centred',phase:'fixed a flipped channel',clip:'rebuilt clipped peaks',quiet:'raised a very low level',lead:'trimmed silence at the start',noise:'cleaned up background noise',short:'filled a loop cut short',first:'using the first hit only'};
const keyName=a=>NOTE[a.key]+(a.kmode=='maj'?' major':' minor'),noteName=m=>NOTE[mod12(m)]+(Math.floor(Math.round(m)/12)-1);
function useLine(e,sg){
 const a=e.a,w=[];if(a.bpm&&/loop/.test(e.role)){const b=Math.round(a.bpm*10)/10;w.push(Math.abs(e.ratio-1)<.004?'already at '+b+' BPM':b+(e.mult!=1?' (felt as '+Math.round(b*e.mult)+')':'')+' → '+sg.bpm+' BPM')}
 if(e.role=='mloop'||e.role=='vox'&&a.sung||e.role=='tex'&&e.semi)w.push(e.semi?'moved '+Math.abs(e.semi)+' semitone'+(Math.abs(e.semi)>1?'s':'')+(e.semi>0?' up':' down')+' into key':'already fits the key');
 if(e.role=='kick'){if(e.tuned)w.push('tuned to the track');if(e.thin)w.push('doubled with a deeper kick')}if(e.role=='dloop'){if(e.low)w.push('lows cut under the kick');if(e.loose>9)w.push('timing tightened')}
 if(e.zones)w.push(e.zones.length>1?'played from '+e.zones.length+' sampled notes':'played from one '+(a.lab||noteName(a.root)));if(e.hold)w.push('held notes sustain');
 return w.join(', ');
}
function placeLine(e,K,sg){
 const L=K.lane||{};switch(e.role){case'kick':return'Kick all the way through';case'clap':return'Backbeat';case'hat':case'ohat':return'Hats';case'ride':return'Ride in the anthem';case'perc':return'Percussion groove';case'crash':return'Section openings';case'dloop':return'Drum loop layer';case'mloop':return a_low(e)?'Bassline in the run-up':'Run-up and afterburn';case'bass':return'Bassline';case'inst':return L.lead===e?(e.it.fac?'Under the lead':'Lead melody'):L.theme===e?'Breakdown melody':L.arp===e?'Arpeggio':L.pad===e?'Pads':'';case'stab':return'Chord stabs';case'tex':return'Under the intro and breakdown';case'riser':return'Lands on the drop';case'impact':return'Hits on the drop';case'vox':return'Breakdown and anthem'}return''}
const a_low=e=>!!e.a.lowl;
/* bring over sounds saved with the older eight-slot version */
async function migrate(){
 let old={};try{const d=await new Promise((res,rej)=>{const q=indexedDB.open('trance-samples',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});old=await new Promise(res=>{const o={},q=d.transaction('s').objectStore('s').openCursor();q.onsuccess=e=>{const c=e.target.result;if(c){o[c.key]=c.value;c.continue()}else res(o)};q.onerror=()=>res(o)});
  const map={kick:'kick',clap:'clap',hat:'hat',ohat:'ohat',crash:'crash',loop:'dloop',vox:'vox',lead:'inst'};
  for(const k in old){const v=old[k];if(!map[k]||!(v.raw instanceof ArrayBuffer))continue;try{const tg=DSPX.tags(v.raw),d2=await decodeAny(v.raw,tg),r=await earW('hear',{chs:d2.chs,sr:d2.sr,name:String(v.name||k),path:'',tags:tg});if(!r||r.error||r[0].role=='none')continue;const raw=stamp(v.raw),an=r[0],it={id:raw,raw,name:String(v.name||k).replace(/\.[a-z0-9]{2,4}$/i,''),path:'',role:an.role,an,on:true,pin:true,vol:clamp(+v.vol/.8||1,0,1.6),ov:{},used:0,last:0,stem:'',at:Date.now()};if(an.role!=map[k])it.ov.role=map[k];if(k=='lead'&&v.opt&&+v.opt.root)it.ov.root=+v.opt.root;if(!LIB.has(raw)){LIB.set(raw,it);await putRaw(raw,v.raw);await saveItem(it)}d.transaction('s','readwrite').objectStore('s').delete(k)}catch(e){}}
 }catch(e){}
}
async function openLib(){try{const a=await dbDo('items','readonly',s=>s.getAll());for(const i of a||[]){i.ov=i.ov||{};LIB.set(i.id,i);SEQ=Math.max(SEQ,i.last||0)}}catch(e){}await migrate()}
/* a sound was reshaped: rebuild just that one and drop it into the running track */
const RSH=new Map();
function reshape(key,ms){clearTimeout(RSH.get(key));RSH.set(key,setTimeout(async()=>{const sg=A.sg;let hit=0;A.next=null;for(const r in ROLE)for(const e of KIT[r]||[])if(twKey(e.it)==key){const pk={it:e.it,s:e.s,lane:e.lane},n=r=='inst'||r=='bass'?await zones(pk,r,sg):await prepOne(pk,r,sg);if(!n||A.sg!==sg)return;const f=e.first;Object.assign(e,n);e.first=f;hit=1}if(hit)arrangeKit(KIT,sg);shapeNote(key)},ms==null?110:ms))}
/* get the next track's sounds ready while this one plays out */
async function warm(sg){try{await prepSong(sg);await buildKit(sg,null,null,0,true)}catch(e){}}
const LIBREADY=Promise.all([openLib(),openFac()]).then(()=>{READY=1;if(!LIB.size)LV='fac';renderLib();return A.sg?rekit(false):0});
