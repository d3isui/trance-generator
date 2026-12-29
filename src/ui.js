/* ---------- settings + state ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P={vary:1,tw:{},mood:'any',len:'any',bpm:138,lock:false,cont:true,vol:.8,mix:{drums:.8,bass:.8,pad:.8,arp:.8,lead:.8,spk:.8,vox:.8},mute:{},last:''};
let crate=[];
try{const s=JSON.parse(localStorage.getItem('trance-gen-v1')||'{}');Object.assign(P,s,{mix:{...P.mix,...(s.mix||{})},mute:{...(s.mute||{})}});crate=JSON.parse(localStorage.getItem('trance-crate-v1')||'[]');if(!Array.isArray(crate))crate=[]}catch(e){}
if(!P.tw||typeof P.tw!='object'||Array.isArray(P.tw))P.tw={};
const save=()=>{try{localStorage.setItem('trance-gen-v1',JSON.stringify(P));localStorage.setItem('trance-crate-v1',JSON.stringify(crate.slice(0,12)))}catch(e){}};

function generate(){
 const seed=Math.floor(Math.random()*2147483647)>>>0,rr=rng(seed^0x5bd1e995);
 const mood=MOOD[P.mood]?P.mood:pick(rr,['euphoric',...Object.keys(MOOD)]);
 const minutes=P.len=='any'?wpick(rr,[[4,.4],[4.5,.4],[5,.6],[5.5,.8],[6,1],[6.5,1.2],[7,1.4],[7.5,1.4],[8,1.4],[8.5,1.2],[9,1],[9.5,.8],[10,.8]])[0]:+P.len;
 const[lo,hi]=MOOD[mood].bpm;
 const bpm=P.lock?P.bpm:lo+Math.floor(rr()*(hi-lo+1));
 return makeSong(seed,mood,bpm,minutes);
}
function load(sg,autoplay){
 const was=A.on||A.want;if(A.on){A.on=false;timer(false);dropGraph()}
 A.tok++;A.sg=sg;A.pauseStep=0;P.last=sg.code;KIT={};KITSG=null;KTOK++;A.kit=null;const old=crate.find(c=>c.code===sg.code);
 crate=crate.filter(c=>c.code!==sg.code);crate.unshift({code:sg.code,artist:sg.artist,title:sg.title,dur:sg.dur,mood:sg.mood,kit:old&&old.kit,fs:old&&old.fs});crate=crate.slice(0,12);
 save();render();A.kit=READY?rekit(false):LIBREADY;renderUse();
 if((autoplay||was)&&C){A.want=true;setBtn();ensure().then(ok=>{if(ok&&A.want&&!A.on)startAt(0)})}else{A.want=false;A.busy=false;setBtn();status()}
}

/* ---------- UI ---------- */
function status(){const el=$('status');if(el)el.textContent=pkDone<pkTotal?'Loading sounds '+pkDone+' of '+pkTotal:A.busy&&A.want?'Preparing track\u2026':''}
function setBtn(){const on=A.on||A.want;$('play').setAttribute('aria-label',on?'Pause':'Play');$('picon').innerHTML=on?'<path d="M6 4.5h4.5v15H6zM13.5 4.5H18v15h-4.5z"/>':'<path d="M7 4.5v15l12.5-7.5z"/>'}
function render(){
 const sg=A.sg,M=MOOD[sg.mood];
 $('artist').textContent=sg.artist;$('title').textContent=sg.title;$('mix').textContent='('+sg.mix+')';
 $('facts').innerHTML=[NOTE[sg.K]+' '+M.mode,sg.bpm+' BPM',fmt(sg.dur),M.name,sg.leadName].map(x=>'<span>'+esc(x)+'</span>').join('');
 $('labs').innerHTML=sg.secs.map(s=>`<span style="flex:${s.n} 1 0">${KIND[s.k][0]}</span>`).join('');
 $('arr').innerHTML=sg.secs.map(s=>{const[l,bg]=KIND[s.k];let c='';for(let j=0;j<s.n;j+=8){let e=0,m=Math.min(8,s.n-j);for(let i=j;i<j+m;i++)e+=sg.bi[s.start+i].L.e;c+=`<i style="height:${Math.max(7,Math.round(e/m/sg.emax*100))}%;background:${bg}"></i>`}return`<div class="blk" style="flex:${s.n} 1 0" title="${l}, ${s.n} bars">${c}</div>`}).join('');
 $('arr').setAttribute('aria-valuemax',sg.bars);
 chordLine();
 $('plan').textContent='Arrangement: '+sg.plan.join(' · ');
 $('code').textContent=sg.code;
 document.title=sg.title+' · Trance generator';
 fitArr();renderCrate();
}
function chordLine(){
 const sg=A.sg;if(!sg)return;$('chords').innerHTML='Chords <b>'+sg.ch.map(c=>esc(c.name)).join(' → ')+'</b>, '+(sg.cb==1?'one bar':sg.cb==2?'two bars':'four bars')+' each · '+sg.bars+' bars · '+BASSN[sg.bassStyle]+' bass'+(sg.acid?' · acid line':'')+(sg.dr.pv.length&&!KIT.perc?' · '+({bongo:'bongos',tabla:'tabla',rim:'rim and claves',tom:'toms'}[sg.percKind]):'');
}
function fitArr(){
 const a=$('arr'),W=a.clientWidth;if(!A.sg||!W)return;
 for(const sp of $('labs').children)sp.style.visibility=sp.scrollWidth>sp.clientWidth?'hidden':'visible';
 const step=W<520?2:1,mins=A.sg.dur/60;let h='';
 for(let m=0;m<=mins-.35;m+=step)h+=`<span style="left:${m/mins*100}%">${m}:00</span>`;
 $('axis').innerHTML=h;
}
function renderCrate(){
 $('crate').innerHTML=crate.length?crate.map((c,i)=>`<li><button data-i="${i}" class="${A.sg&&c.code===A.sg.code?'cur':''}"><b>${esc(c.artist)}: ${esc(c.title)}</b><small>${fmt(c.dur)}</small><small>${esc(MOOD[c.mood]?.name||'')}</small><small>${esc(c.code)}</small></button></li>`).join(''):'<li class="empty">Tracks you generate will collect here.</li>';
}
const rv=el=>el.style.setProperty('--v',((el.value-el.min)/(el.max-el.min)*100)+'%');
function chips(id,list,key){
 const el=$(id);el.innerHTML=list.map(([v,l])=>`<button class="chip" data-v="${v}" aria-pressed="${String(P[key])===v}">${l}</button>`).join('');
 el.onclick=e=>{const b=e.target.closest('.chip');if(!b)return;P[key]=b.dataset.v;for(const c of el.children)c.setAttribute('aria-pressed',c===b);save()};
}
if(P.mood!='any'&&!MOOD[P.mood])P.mood='any';
chips('moods',[['any','Surprise me'],...Object.entries(MOOD).map(([k,m])=>[k,m.name])],'mood');
chips('lens',[['any','Any'],...[4,5,6,7,8,9,10].map(n=>[String(n),n+' min'])],'len');
const bpmI=$('bpm');bpmI.value=P.bpm;$('bpmv').textContent=P.bpm+' BPM';rv(bpmI);
bpmI.oninput=()=>{P.bpm=+bpmI.value;$('bpmv').textContent=P.bpm+' BPM';rv(bpmI);P.lock=true;$('lock').checked=true;save()};
$('lock').checked=P.lock;$('lock').onchange=e=>{P.lock=e.target.checked;save()};
$('cont').checked=P.cont;$('cont').onchange=e=>{P.cont=e.target.checked;save()};
const vI=$('vol');vI.value=P.vol;rv(vI);vI.oninput=()=>{P.vol=+vI.value;rv(vI);if(MV)MV.gain.setTargetAtTime(P.vol,C.currentTime,.03);save()};
$('mixer').innerHTML=CH.map(([c,l])=>`<label for="mx-${c}">${l}</label><input type="range" id="mx-${c}" data-c="${c}" min="0" max="1" step="0.01" value="${P.mix[c]}"><button class="mute" data-c="${c}" aria-pressed="${!!P.mute[c]}" aria-label="Mute ${l}">M</button>`).join('');
for(const r of $('mixer').querySelectorAll('input')){rv(r);r.oninput=()=>{P.mix[r.dataset.c]=+r.value;rv(r);applyMix();save()}}
$('mixer').onclick=e=>{const b=e.target.closest('.mute');if(!b)return;const c=b.dataset.c;P.mute[c]=!P.mute[c];b.setAttribute('aria-pressed',P.mute[c]);applyMix();save()};

const wake=()=>{initAudio();if(C.state!=='running')C.resume().catch(()=>{})};
const toggle=()=>{if(A.on||A.want)pause();else startPlay()};
$('play').onclick=toggle;
const skip=()=>{wake();load(upNext(),A.on||A.want)};
$('next').onclick=skip;
$('gen').onclick=()=>{wake();load(generate(),true)};
const arr=$('arr');
arr.onclick=e=>{const r=arr.getBoundingClientRect();seek(Math.floor((e.clientX-r.left)/r.width*A.sg.bars))};
arr.onkeydown=e=>{const b=Math.floor(curStep()/16);if(e.key=='ArrowRight'){seek(Math.floor(b/8)*8+8);e.preventDefault()}else if(e.key=='ArrowLeft'){seek(Math.ceil(b/8)*8-8);e.preventDefault()}else if(e.key=='Home'){seek(0);e.preventDefault()}};
document.addEventListener('keydown',e=>{if(e.target!==document.body)return;if(e.code=='Space'){e.preventDefault();toggle()}else if(e.key=='n'||e.key=='N')skip()});
const msg=t=>{$('msg').textContent=t};
$('copy').onclick=()=>{const c=A.sg.code;try{navigator.clipboard.writeText(c).then(()=>msg('Copied '+c),()=>msg('Select the code and copy it.'))}catch(e){msg('Select the code and copy it.')}};
$('loadf').onsubmit=e=>{e.preventDefault();const sg=fromCode($('loadi').value);if(!sg){msg('That code doesn\u2019t look right. Codes look like E138-14-K3J9QZ.');return}$('loadi').value='';msg('Loaded '+sg.title+'.');load(sg,A.on||A.want)};
$('crate').onclick=e=>{const b=e.target.closest('button[data-i]');if(!b)return;const c=crate[+b.dataset.i];const sg=c&&fromCode(c.code);if(sg)load(sg,A.on||A.want)};
const roA=new ResizeObserver(fitArr);roA.observe(arr);

/* ---------- your sample library ---------- */
const GRP=['Drums','Loops','Notes','Vocals','Effects'];let LF='All',LQ='',LMAX=40;const OPEN=new Set();
const ltell=t=>{$('lmsg').textContent=t};
function libStatus(done){
 const b=$('lbar');b.hidden=!Q.run&&!Q.todo.length;b.firstChild.style.width=(Q.total?Q.done/Q.total*100:0)+'%';
 if(!done){if(Q.total)ltell('Listening to '+Math.min(Q.total,Q.done+1)+' of '+Q.total+'\u2026');return}
 const w=[];if(Q.added)w.push(Q.added+' sound'+(Q.added>1?'s':'')+' added.');if(Q.dup)w.push(Q.dup+' already in your library.');if(Q.bad.length)w.push(Q.bad.slice(0,3).map(b=>b[0]+' '+b[1]).join('; ')+(Q.bad.length>3?'; and '+(Q.bad.length-3)+' more skipped':'')+'.');if(Q.mem)w.push('This browser is out of storage, so '+Q.mem+' will be gone when you close the page.');
 ltell(w.join(' ')||'No audio files found.');Q.bad=[];Q.mem=0;
}
const KEYS=[...Array(24)].map((_,i)=>[String(i),NOTE[i%12]+(i<12?' minor':' major')]),NOTES=[];for(let m=24;m<=96;m++)NOTES.push([String(m),noteName(m)]);
function facts(it){
 const a=eff(it),r=roleOf(it),w=[];
 if(/loop/.test(r)&&a.bpm)w.push((a.bars<1?'half a bar':a.bars+' bar'+(a.bars>1?'s':''))+' at '+Math.round(a.bpm*10)/10+' BPM');
 if(r=='mloop'&&a.key!=null)w.push(keyName(a));if((r=='inst'||r=='bass')&&a.root!=null)w.push(it.ov.root==null&&a.lab||noteName(a.root));if(r=='vox')w.push(a.sung?'sung':'spoken');
 if(!/loop/.test(r))w.push(a.dur<1?Math.round(a.dur*1000)+' ms':a.dur.toFixed(1)+' s');if(a.ex)w.push('best part of a long recording');
 for(const f of a.fix||[])if(FIXW[f])w.push(FIXW[f]);return w.join(', ');
}
const opts=(l,v)=>l.map(([k,n])=>`<option value="${k}"${String(v)===k?' selected':''}>${n}</option>`).join('');
function rowHTML(it){
 const a=eff(it),r=roleOf(it),o=OPEN.has(it.id),n=esc(it.name),sure=it.ov.role||a.conf>.55;let m='';
 if(o){m=`<div class="lm"><label>Type<select data-f="role">${opts(Object.entries(ROLE).map(([k,v])=>[k,v[0]]),r)}</select></label>`;
  if(/loop/.test(r))m+=`<label>Tempo<input type="number" inputmode="decimal" min="50" max="220" step="0.1" value="${a.bpm?Math.round(a.bpm*10)/10:''}" data-f="bpm"></label>`;
  if(r=='mloop')m+=`<label>Key<select data-f="key">${opts(KEYS,a.key!=null?a.key+(a.kmode=='maj'?12:0):'')}</select></label>`;
  if(r=='inst'||r=='bass')m+=`<label>Note<select data-f="root">${opts(a.root==null?[['','Unknown'],...NOTES]:NOTES,a.root==null?'':Math.round(a.root))}</select></label>`;
  m+=`<label class="chk"><input type="checkbox" data-f="pin"${it.pin?' checked':''}> Use in every track</label><button class="btn sm" data-a="rm">Remove</button></div>${shapePanel(it,r)}`}
 return`<li class="lr${it.on?'':' off'}" data-id="${it.id}"><button class="pv" data-a="pv" aria-label="Preview ${n}"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button><div class="ln"><b>${n}</b><small>${esc(facts(it))}${sure?'':' <em>Best guess, check the type</em>'}</small></div><label class="sw"><input type="checkbox" data-f="on"${it.on?' checked':''} aria-label="Use ${n}"><i></i></label><button class="more" data-a="more" aria-expanded="${o}" aria-label="Settings for ${n}"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>${m}</li>`;
}
let LV='mine';
/* a built-in instrument is many recorded notes but one row */
const facRows=()=>{const m=new Map();for(const i of FAC.values()){const o=m.get(i.key);if(!o)m.set(i.key,{...i,cnt:1,name:i.stem||i.name});else{o.cnt++;if(Math.abs(i.an.root-74)<Math.abs(o.an.root-74))Object.assign(o,{id:i.id,raw:i.raw,an:i.an,len:i.len})}}return[...m.values()]};
function facRow(i){const n=esc(i.name),on=!FOFF.has(i.key),a=i.an,w=i.cnt>1?i.cnt+' recorded notes':/loop/.test(i.role)?(a.bars<1?'half a bar':a.bars+' bars')+' at '+Math.round(a.bpm)+' BPM':a.dur<1?Math.round(a.dur*1000)+' ms':a.dur.toFixed(1)+' s';
 return`<li class="lr fac${on?'':' off'}" data-id="${esc(i.id)}"><button class="pv" data-a="pv" aria-label="Preview ${n}"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button><div class="ln"><b>${n}</b><small>${w}, ${esc(i.path)}${P.tw[twKey(i)]?' <em>shaped</em>':''}</small></div>${shapeBtn(n,LSO==i.id)}<label class="sw"><input type="checkbox" data-f="fon" data-k="${esc(i.key)}"${on?' checked':''} aria-label="Use ${n}"><i></i></label>${LSO==i.id?shapePanel(FAC.get(i.id),i.role):''}</li>`}
function renderLib(){
 $('shelf').hidden=!FAC.size;for(const b of $('shelf').children){b.setAttribute('aria-pressed',b.dataset.v==LV);b.textContent=b.dataset.v=='fac'?'Built-in '+facRows().length:'Yours '+LIB.size}$('smode').hidden=!LIB.size;
 const fac=LV=='fac',all=fac?facRows():[...LIB.values()],n=all.length,g=i=>ROLE[roleOf(i)][1];$('libbox').hidden=!n;$('libempty').hidden=!!n;$('lclear').hidden=fac;$('lall').hidden=!fac;$('lall').textContent=FOFF.size?'Turn all on':'Turn all off';if(!n){$('llist').innerHTML='';return}
 $('lfil').innerHTML=['All',...GRP].map(k=>[k,k=='All'?n:all.filter(i=>g(i)==k).length]).filter(k=>k[1]).map(([k,c])=>`<button class="chip" data-g="${k}" aria-pressed="${LF==k}">${k} ${c}</button>`).join('');$('lq').hidden=n<13;
 const q=LQ.toLowerCase(),l=all.filter(i=>(LF=='All'||g(i)==LF)&&(!q||(i.name+' '+i.path+' '+ROLE[roleOf(i)][0]).toLowerCase().includes(q))),rs=Object.keys(ROLE);l.sort((a,b)=>rs.indexOf(roleOf(a))-rs.indexOf(roleOf(b))||a.name.localeCompare(b.name,undefined,{numeric:true}));
 let h='',cur='';for(const i of l.slice(0,LMAX)){const r=roleOf(i);if(r!=cur){cur=r;h+=`<li class="lh">${ROLE[r][0]} <span>${l.filter(x=>roleOf(x)==r).length}</span></li>`}h+=fac?facRow(i):rowHTML(i)}
 $('llist').innerHTML=h||'<li class="empty">Nothing matches.</li>';$('lmore').hidden=l.length<=LMAX;$('lmore').textContent='Show '+Math.min(40,l.length-LMAX)+' more';
 for(const r of $('llist').querySelectorAll('input[type=range]'))rv(r);
}
function renderUse(){
 const el=$('uselist'),sg=A.sg,K=KIT;let h='';const rows=new Map();chordLine();
 if(KITSG===sg)for(const r in ROLE)for(const e of K[r]||[]){const pl=placeLine(e,K,sg);if(!pl)continue;const key=twKey(e.it),o=rows.get(key);if(o){if(e.it.fac&&r!='perc')o.n=o.n;continue}const w=useLine(e,sg);rows.set(key,{e,r,own:!e.it.fac,n:e.it.fac&&(e.it.stem||r=='perc'&&e.it.gp)||e.name,t:pl+(w?'. '+w[0].toUpperCase()+w.slice(1):'')})}
 for(const[k,o]of rows){const n=esc(o.n),op=USO==k;h+=`<li class="ur" data-id="${esc(o.e.it.id)}" data-r="${o.r}" data-k="${esc(k)}"><button class="pv" data-a="pv" aria-label="Preview ${n}"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button><div class="ln"><b>${n}${LIB.size&&o.own?' <em>yours</em>':''}</b><small>${esc(o.t)}</small><small class="wd">${esc(shapeWords(o.e.it,o.r))}</small></div>${shapeBtn(n,op)}${op?shapePanel(o.e.it,o.r):''}</li>`}
 el.innerHTML=h||'<li class="empty">'+(KBUSY||!READY?'Choosing sounds for this track\u2026':'The core drum kit and synths, nothing extra. Press Swap samples for a different set.')+'</li>';$('swap').disabled=!LIB.size&&!FAC.size;$('swap').textContent=KBUSY?'Choosing\u2026':'Swap samples';$('vary').parentNode.hidden=!FAC.size;for(const b of $('vary').children)b.setAttribute('aria-pressed',+b.dataset.v==P.vary);const c=Object.keys(P.tw).length;$('wclr').hidden=!c;$('wclr').textContent=c==1?'Clear my 1 shaped sound':'Clear my '+c+' shaped sounds';
}
/* ---- shaping controls ---- */
let USO='',LSO='',PVT=0;
const SHP=[['p','Pitch'],['len','Length',.05,1,.01],['att','Soft start',0,1,.01],['tone','Tone',-1,1,.01],['drv','Drive',0,1,.01],['crush','Lo-fi',0,1,.01],['sp','Reverb',0,1,.01],['ec','Echo',0,1,.01],['v','Level',0,1.6,.01]],
 SPRE={Dark:{tone:-.55},Bright:{tone:.55},Crunchy:{drv:.6,tone:.1},'Lo-fi':{crush:.5,tone:-.15},Distant:{sp:.75,tone:-.35,v:.8},Echoing:{ec:.65},Short:{len:.35}},
 HAS=(k,r)=>k=='len'?!/tex|riser|vox/.test(r):k=='att'?/inst|bass|vox|crash|perc|clap/.test(r):k=='rev'?!/kick|bass|inst|riser/.test(r):true,
 shapeBtn=(n,op)=>`<button class="more shb" data-a="shape" aria-expanded="${op}" aria-label="Shape ${n}"><svg viewBox="0 0 24 24"><path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.4"/><circle cx="8.5" cy="17" r="2.4"/></svg></button>`;
const swTxt=(k,v,ton)=>k=='p'?(!v?'As is':ton?(v>0?'Up ':'Down ')+Math.abs(v/12)+(Math.abs(v)>12?' octaves':' octave'):(v>0?'+':'\u2212')+Math.abs(v)+' st'):k=='tone'?(Math.abs(v)<.02?'As is':(v<0?'Darker ':'Brighter ')+Math.round(Math.abs(v)*100)):k=='len'?(v>=1?'Full':Math.round(v*100)+'%'):k=='v'?Math.round(v*100)+'%':v<.01?'Off':Math.round(v*100)+'%';
function shapeWords(it,role){
 const own=P.tw[twKey(it)],w=own||(A.sg?autoTw(it,role,A.sg):null);if(!w)return'';const t=tonal(role,eff(it)),o=[];
 if(w.p)o.push(t?'octave '+(w.p>0?'up':'down'):(w.p>0?'higher':'lower'));if(w.len<1)o.push('shorter');if(w.att)o.push('softer start');if(w.tone)o.push(w.tone<0?'darker':'brighter');if(w.drv)o.push('driven');if(w.crush)o.push('lo-fi');if(w.rev)o.push('backwards');if(w.sp)o.push('more reverb');if(w.ec)o.push('echo');
 return own?(o.length?'Your shape: '+o.join(', '):'Kept as recorded'):o.length?'This track: '+o.join(', '):'';
}
function shapePanel(it,role){
 const own=P.tw[twKey(it)],w={...TWN,...(own||(A.sg?autoTw(it,role,A.sg):null)||{})},ton=tonal(role,eff(it)),n=esc(it.fac&&(it.stem||it.role=='perc'&&it.gp)||it.name);let h='';
 for(const[k,l,a,b,s]of SHP){if(!HAS(k,role))continue;const vol=k=='v'&&!it.fac,v=vol?it.vol:w[k],mn=k=='p'?(ton?/inst|bass/.test(role)?-24:-12:-12):a,mx=k=='p'?-mn:b,st=k=='p'?(ton?12:1):s;h+=`<label class="sl"><span>${l}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${v}" ${vol?'data-f="vol"':`data-w="${k}"`} style="--v:${(v-mn)/(mx-mn)*100}%"><output>${swTxt(k,v,ton)}</output></label>`}
 return`<div class="sp" role="group" aria-label="Shape ${n}"><div class="chips">${Object.keys(SPRE).map(k=>`<button class="chip" data-a="wpre" data-p="${k}">${k}</button>`).join('')}<button class="chip" data-a="wrand">Surprise me</button></div><div class="sls">${h}</div>${HAS('rev',role)?`<label class="chk"><input type="checkbox" data-w="rev"${w.rev?' checked':''}> Play it backwards</label>`:''}<div class="lt"><button class="btn sm" data-a="wpv">Play</button><button class="btn sm" data-a="wrec">As recorded</button>${own?`<button class="btn sm" data-a="wdel">${it.fac&&P.vary?'Back to automatic':'Clear my shape'}</button>`:''}</div><p class="hint">Your shape is used in every track that plays this sound.</p></div>`;
}
/* start from what is playing now, so the first touch never jumps */
const shapeOf=(it,role)=>{const k=twKey(it);return P.tw[k]||(P.tw[k]={...((A.sg&&autoTw(it,role,A.sg))||{})})};
const roleIn=(el,it)=>el.closest('[data-r]')?.dataset.r||(it.fac?it.role:roleOf(it));
function shapeIn(t,it){
 const role=roleIn(t,it);if(t.type=='range')rv(t);
 if(t.dataset.f=='vol'){it.vol=+t.value;for(const r in KIT)if(Array.isArray(KIT[r]))for(const x of KIT[r]||[]){for(const z of[x,...(x.zones||[])])if(z.it===it){z.g=(z.g0??(z.g0=z.g/(z.v0||1)))*it.vol}}t.nextElementSibling.textContent=swTxt('v',it.vol);saveSoon(it);return}
 const k=t.dataset.w;if(!k)return;const w=shapeOf(it,role),v=k=='rev'?+t.checked:+t.value;if(v===TWN[k])delete w[k];else w[k]=v;if(t.type=='range')t.nextElementSibling.textContent=swTxt(k,v,tonal(role,eff(it)));save();reshape(twKey(it));
}
function shapeEnd(t,it){if(t.dataset.w=='rev'&&t.type=='checkbox')shapeIn(t,it);if(!A.on)preview(it,roleIn(t,it)).catch(()=>{});if(t.dataset.w)renderShape(it)}
function shapeAct(b,it){
 const role=roleIn(b,it),k=twKey(it),a=b.dataset.a;if(a=='wpv'){preview(it,role).catch(()=>{});return}
 if(a=='wdel')delete P.tw[k];else if(a=='wrec')P.tw[k]={};
 else if(a=='wpre'){const w={};for(const[q,v]of Object.entries(SPRE[b.dataset.p]))if(HAS(q,role))w[q]=role=='kick'&&/sp|ec/.test(q)?v*.5:v;if(b.dataset.p=='Short'&&!w.len)w.tone=-.2;P.tw[k]=w}
 else{const R=Math.random,w={},ton=tonal(role,eff(it));if(R()<.6)w.p=ton?[-12,12][R()*2|0]:Math.round(R()*14-7);if(HAS('len',role)&&R()<.55)w.len=+(.2+R()*.7).toFixed(2);if(HAS('att',role)&&R()<.25)w.att=+(R()*.5).toFixed(2);if(R()<.75)w.tone=+(R()*1.3-.75).toFixed(2);if(R()<.5)w.drv=+(.15+R()*.6).toFixed(2);if(R()<.3)w.crush=+(.12+R()*.45).toFixed(2);if(HAS('rev',role)&&R()<.2)w.rev=1;if(role!='kick'&&R()<.4)w.sp=+(.15+R()*.55).toFixed(2);if(role!='kick'&&R()<.4)w.ec=+(.15+R()*.5).toFixed(2);if(!w.p)delete w.p;P.tw[k]=w}
 save();reshape(k,0);renderShape(it,1);if(!A.on)preview(it,role).catch(()=>{});
}
/* redraw one open panel in place, leaving the slider that has focus alone */
function renderShape(it,all){
 const k=twKey(it);for(const li of document.querySelectorAll('.ur,.lr')){const q=LIB.get(li.dataset.id)||FAC.get(li.dataset.id);if(!q||twKey(q)!=k)continue;const p=li.querySelector('.sp');if(p&&(all||!p.contains(document.activeElement)||document.activeElement.type!='range')){const f=document.activeElement&&p.contains(document.activeElement)?document.activeElement.dataset:null,t=document.createElement('div');t.innerHTML=shapePanel(q,roleIn(li,q));p.replaceWith(t.firstChild);if(f){const s=f.p?`[data-p="${f.p}"]`:f.a?`[data-a="${f.a}"]`:f.w?`[data-w="${f.w}"]`:'';const n=s&&li.querySelector('.sp '+s);n&&n.focus({preventScroll:true})}}}
 shapeNote(k);
}
function shapeNote(k){for(const li of document.querySelectorAll('.ur'))if(li.dataset.k==k){const it=LIB.get(li.dataset.id)||FAC.get(li.dataset.id),d=li.querySelector('.wd');if(it&&d)d.textContent=shapeWords(it,li.dataset.r)}const c=Object.keys(P.tw).length;$('wclr').hidden=!c;$('wclr').textContent=c==1?'Clear my 1 shaped sound':'Clear my '+c+' shaped sounds'}
function smode(){for(const c of $('smode').children)c.setAttribute('aria-pressed',c.dataset.v==(P.smode||'mine'))}
$('smode').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;P.smode=b.dataset.v;smode();save();rekit(true)};smode();
$('swap').onclick=()=>rekit('swap');
$('shelf').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;LV=b.dataset.v;LF='All';LQ=$('lq').value='';LMAX=40;renderLib()};
const facSave=()=>{P.facOff=[...FOFF];save();renderLib();A.next=null;again()};
$('lall').onclick=()=>{if(FOFF.size)FOFF.clear();else for(const i of FAC.values())FOFF.add(i.key);facSave()};
$('lfil').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;LF=b.dataset.g;LMAX=40;renderLib()};
$('lq').oninput=e=>{LQ=e.target.value;LMAX=40;renderLib()};$('lmore').onclick=()=>{LMAX+=40;renderLib()};
let RMT=0;$('lclear').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Remove all '+LIB.size+'?';clearTimeout(RMT);RMT=setTimeout(()=>{delete b.dataset.sure;b.textContent='Remove all'},4000);return}delete b.dataset.sure;b.textContent='Remove all';for(const i of[...LIB.values()])dropItem(i);OPEN.clear();renderLib();rekit(true);ltell('Library emptied.')};
let PV=null;
async function preview(it,role){
 wake();const tk=++PVT;try{PV&&PV.stop()}catch(e){}const d=await audioOf(it);if(!d){ltell(it.fac?it.name+' couldn\u2019t be loaded. Check your connection.':'The audio for '+it.name+' is no longer stored. Add it again.');return}
 role=role||(it.fac?it.role:roleOf(it));const a=eff(it),w=A.sg?twOf(it,role,A.sg):P.tw[twKey(it)],lp=/loop/.test(role),r=await prepW('prep',{role:lp?'perc':role=='tex'?'riser':role,an:lp?{...a,bpm:0}:a,chs:d.chs,sr:d.sr,bpm:A.sg?A.sg.bpm:138,semi:/vox|mloop|tex/.test(role)&&w&&w.p||0,tw:w?{...w,p:/inst|bass|vox/.test(role)?0:w.p||0,len:lp?1:w.len??1}:null});if(!r||r.error||tk!=PVT)return;const b=new AudioBuffer({numberOfChannels:r.chs.length,length:r.chs[0].length,sampleRate:r.sr});r.chs.forEach((c,i)=>b.getChannelData(i).set(c));
 const s=C.createBufferSource(),g=gn(clamp(10**((-15-a.loud)/20),.2,1.6)*it.vol*.55*(w?w.v??1:1));s.buffer=b;if(w&&w.p&&/inst|bass/.test(role))s.playbackRate.value=2**(w.p/12);chain(s,g,PRE);
 if(w&&w.sp){const cv=C.createConvolver();cv.buffer=IR;chain(g,gn(w.sp*.8),cv,PRE)}
 if(w&&w.ec){const q=C.createDelay(1),f=gn(.42);q.delayTime.value=(A.sg?A.sg.bd:1.74)*3/16;chain(g,gn(w.ec*.6),q,PRE);chain(q,f,q)}
 s.start();s.stop(C.currentTime+12);PV=s;
}
const ll=$('llist'),itOf=e=>{const k=e.target.closest('.lr')?.dataset.id;return LIB.get(k)||FAC.get(k)};let RKT=0;const again=()=>{clearTimeout(RKT);RKT=setTimeout(()=>rekit('same'),250)};
ll.addEventListener('click',e=>{const b=e.target.closest('button[data-a]'),it=itOf(e);if(!b||!it)return;if(b.dataset.a=='pv')preview(it).catch(()=>{});else if(b.dataset.a=='shape'){LSO=LSO==it.id?'':it.id;renderLib()}else if(b.dataset.a[0]=='w')shapeAct(b,it);else if(b.dataset.a=='more'){OPEN.has(it.id)?OPEN.delete(it.id):OPEN.add(it.id);renderLib()}else{dropItem(it);OPEN.delete(it.id);renderLib();again();ltell(it.name+' removed.')}});
ll.addEventListener('input',e=>{const it=itOf(e);if(it)shapeIn(e.target,it)});
ll.addEventListener('change',e=>{const it=itOf(e),f=e.target.dataset.f,v=e.target.value;if(it&&(e.target.dataset.w||f=='vol')){shapeEnd(e.target,it);return}if(!it||!f)return;if(f=='fon'){const k=e.target.dataset.k;e.target.checked?FOFF.delete(k):FOFF.add(k);return facSave()}if(f=='on')it.on=e.target.checked;else if(f=='pin')it.pin=e.target.checked;else if(f=='role'){it.ov.role=v;reHear(it,v).then(()=>{renderLib();again()});return}else if(f=='bpm'){if(+v>=50&&+v<=220)it.ov.bpm=+v;else delete it.ov.bpm}else if(f=='key')it.ov.key=+v;else if(f=='root'){if(v)it.ov.root=+v}saveItem(it);if(f!='vol')renderLib();if(f=='pin'&&it.pin)rekit(true);else again()});
/* told a different type: listen again with that in mind, so its pitch or tempo is known too */
async function reHear(it,role){saveItem(it);try{const ab=await getRaw(it.raw);if(!ab)return;const tg=DSPX.tags(ab),d=await decodeAny(ab,tg),c=it.an.part?d.chs.map(x=>x.slice(Math.floor(it.an.crop[0]*d.sr),Math.ceil(it.an.crop[1]*d.sr))):d.chs,r=await earW('hear',{chs:c,sr:d.sr,name:it.name,path:it.path,tags:{...tg,bpm:tg.bpm||/tex|vox|loop/.test(role)&&it.an.bpm||0,force:role}});if(r&&!r.error&&r[0]&&r[0].role==role){const n=r[0];if(it.an.part){n.part=it.an.part;const s=Math.floor(it.an.crop[0]*d.sr)/d.sr;n.crop=n.crop.map(q=>q+s)}it.an=n;saveItem(it)}}catch(e){}}
{const ul=$('uselist'),of=e=>{const k=e.target.closest('.ur')?.dataset.id;return LIB.get(k)||FAC.get(k)};
 ul.addEventListener('click',e=>{const b=e.target.closest('button[data-a]'),it=of(e);if(!b||!it)return;const li=b.closest('.ur');if(b.dataset.a=='pv')preview(it,li.dataset.r).catch(()=>{});else if(b.dataset.a=='shape'){USO=USO==li.dataset.k?'':li.dataset.k;renderUse();const n=[...ul.querySelectorAll('.ur')].find(x=>x.dataset.k==li.dataset.k);n&&n.querySelector('.shb').focus({preventScroll:true})}else shapeAct(b,it)});
 ul.addEventListener('input',e=>{const it=of(e);if(it)shapeIn(e.target,it)});ul.addEventListener('change',e=>{const it=of(e);if(it)shapeEnd(e.target,it)});
 $('vary').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;P.vary=+b.dataset.v;save();A.next=null;renderUse();again()};
 $('wclr').onclick=()=>{const k=Object.keys(P.tw);P.tw={};save();for(const x of k)reshape(x,0);renderUse();renderLib()}}
const fromInput=i=>{const l=[...i.files].map(f=>({file:f,name:f.name,path:(f.webkitRelativePath||'').split('/').slice(0,-1).join('/')}));i.value='';if(l.length)addSounds(l)};
$('addf').onchange=e=>fromInput(e.target);$('addd').onchange=e=>fromInput(e.target);
async function walk(en,path,out){if(out.length>3000)return;if(en.isFile){const f=await new Promise((a,b)=>en.file(a,b)).catch(()=>null);if(f)out.push({file:f,name:f.name,path})}else if(en.isDirectory){const rd=en.createReader();for(;;){const b=await new Promise((a,q)=>rd.readEntries(a,q)).catch(()=>[]);if(!b.length)break;for(const c of b)await walk(c,(path?path+'/':'')+en.name,out)}}}
let DGT=0;const dz=$('dz');
document.addEventListener('dragover',e=>{if(![...(e.dataTransfer?.types||[])].includes('Files'))return;e.preventDefault();dz.classList.add('over');clearTimeout(DGT);DGT=setTimeout(()=>dz.classList.remove('over'),300)});
document.addEventListener('drop',async e=>{if(!e.dataTransfer?.files?.length)return;e.preventDefault();dz.classList.remove('over');const en=[...e.dataTransfer.items].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean),fl=[...e.dataTransfer.files],out=[];if(en.length){ltell('Reading\u2026');for(const x of en)await walk(x,'',out)}else for(const f of fl)out.push({file:f,name:f.name,path:''});addSounds(out)});
renderLib();renderUse();

/* ---------- visualizer ---------- */
const cv=$('viz'),cx=cv.getContext('2d');let VW=0,VH=0;const NB=56,peaks=new Float32Array(NB),bands=new Float32Array(NB);
const sizeViz=()=>{const d=Math.min(2,devicePixelRatio||1);VW=cv.clientWidth;VH=cv.clientHeight;cv.width=Math.round(VW*d);cv.height=Math.round(VH*d);cx.setTransform(d,0,0,d,0,0);peaks.fill(0)};
const roV=new ResizeObserver(sizeViz);roV.observe(cv);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const newStar=any=>({x:Math.random()*2-1,y:Math.random()*2-1,z:any?.05+Math.random()*.95:1});
const stars=Array.from({length:190},()=>newStar(true));
let glints=[],flare=0,lvl=0,last=performance.now();
function spawn(e){
 if(e.type=='lead')glints.push({x:VW*(.36+.6*Math.min(1,Math.max(0,(e.m-58)/30)))+(Math.random()-.5)*30,y:VH*(.14+Math.random()*.4),r:16+Math.random()*22,l:.45,mx:.45});
 else if(e.type=='bell')glints.push({x:VW*(.3+Math.random()*.68),y:VH*(.08+Math.random()*.55),r:7+Math.random()*12,l:.9,mx:.9});
 else{flare=1;glints.push({x:VW*.62,y:VH*.42,r:Math.min(VW,VH)*.32,l:1.1,mx:1.1})}
 if(glints.length>70)glints.shift();
}
function glint(x,y,r,a){
 const g=cx.createRadialGradient(x,y,0,x,y,r*.45);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.35,`rgba(180,245,255,${a*.45})`);g.addColorStop(1,'rgba(143,240,255,0)');
 cx.fillStyle=g;cx.beginPath();cx.arc(x,y,r*.45,0,7);cx.fill();
 cx.fillStyle=`rgba(255,255,255,${a})`;cx.beginPath();cx.moveTo(x-r,y);cx.lineTo(x,y-r*.05);cx.lineTo(x+r,y);cx.lineTo(x,y+r*.05);cx.closePath();cx.moveTo(x,y-r*.7);cx.lineTo(x+r*.05,y);cx.lineTo(x,y+r*.7);cx.lineTo(x-r*.05,y);cx.closePath();cx.fill();
}
function draw(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;
 let low=0,hi=0;
 if(C&&A.on&&AN){
  AN.getByteFrequencyData(FREQ);const ny=C.sampleRate/2,N=FREQ.length;
  for(let i=0;i<NB;i++){const f0=35*(16000/35)**(i/NB),f1=35*(16000/35)**((i+1)/NB);const a=Math.floor(f0/ny*N),b=Math.max(a+1,Math.floor(f1/ny*N));let m=0;for(let j=a;j<b&&j<N;j++)m=Math.max(m,FREQ[j]);bands[i]=m/255}
  low=(bands[2]+bands[3]+bands[4])/3;for(let i=36;i<NB;i++)hi+=bands[i];hi/=NB-36;
  const lat=C.outputLatency||C.baseLatency||0;
  while(A.fxq.length&&A.fxq[0].t<=C.currentTime-lat)spawn(A.fxq.shift());
 }else{const tt=now/1000;for(let i=0;i<NB;i++)bands[i]=.07+.05*Math.sin(tt*1.2+i*.33)}
 lvl+=(low-lvl)*.3;
 const fx0=VW*.62,fy0=VH*.42;
 const bg=cx.createRadialGradient(fx0,fy0,0,fx0,fy0,Math.max(VW,VH)*.8);
 bg.addColorStop(0,`rgb(${45+70*lvl|0},${90+80*lvl|0},255)`);bg.addColorStop(.38,'#0e2cb4');bg.addColorStop(1,'#030a3a');
 cx.fillStyle=bg;cx.fillRect(0,0,VW,VH);
 const sp=RM?0:(.06+.5*hi+.22*lvl)*(A.on?1:.45),k=Math.min(VW,VH)*.45;
 cx.lineCap='round';
 for(const s of stars){
  const pz=s.z;s.z-=sp*dt;if(s.z<=.03){Object.assign(s,newStar(false));continue}
  const x1=fx0+s.x/s.z*k,y1=fy0+s.y/s.z*k,x0=fx0+s.x/pz*k,y0=fy0+s.y/pz*k;
  if(x1<-20||x1>VW+20||y1<-20||y1>VH+20){Object.assign(s,newStar(false));continue}
  const b=1-s.z;cx.strokeStyle=`rgba(215,242,255,${.2+.8*b})`;cx.lineWidth=.6+2.4*b*b;cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1+.01,y1);cx.stroke();
 }
 const nb=VW<600?28:NB,sm=VW<600,gap=Math.max(2,VW/nb*.22),bw=(VW-gap*(nb+1))/nb,base=VH*(sm?.57:.8),maxH=VH*(sm?.22:.4);
 const ch=cx.createLinearGradient(0,base-maxH,0,base);ch.addColorStop(0,'#fff');ch.addColorStop(.48,'#c4ebff');ch.addColorStop(.5,'#5a7fe0');ch.addColorStop(.62,'#eef4ff');ch.addColorStop(1,'#8ff0ff');
 for(let i=0;i<nb;i++){
  const bv=sm?Math.max(bands[2*i],bands[2*i+1]):bands[i],h=Math.max(2,bv**1.4*maxH),x=gap+i*(bw+gap);
  cx.fillStyle=ch;cx.fillRect(x,base-h,bw,h);cx.globalAlpha=.2;cx.fillRect(x,base+3,bw,h*.3);cx.globalAlpha=1;
  peaks[i]=Math.min(maxH,Math.max(peaks[i]-dt*.45*maxH,h));cx.fillStyle='#ff6bd6';cx.fillRect(x,base-peaks[i]-5,bw,2.5);
 }
 cx.globalCompositeOperation='lighter';
 if(flare>0){const lg=cx.createLinearGradient(0,0,VW,0);lg.addColorStop(0,'rgba(143,240,255,0)');lg.addColorStop(.62,`rgba(255,255,255,${.5*flare})`);lg.addColorStop(1,'rgba(143,240,255,0)');cx.fillStyle=lg;cx.fillRect(0,fy0-2-5*flare,VW,4+10*flare);flare-=dt*.8}
 glints=glints.filter(g=>(g.l-=dt)>0);for(const g of glints){const p=g.l/g.mx;glint(g.x,g.y,g.r*(.6+.4*p),p)}
 cx.globalCompositeOperation='source-over';
 if(A.sg){
  const st=curStep(),bar=Math.min(A.sg.bars-1,Math.floor(st/16)),frac=Math.min(1,st/(A.sg.bars*16)),bi=A.sg.bi[bar];
  $('ph').style.left=frac*100+'%';$('played').style.width=frac*100+'%';
  $('clock').textContent=fmt(st*A.sg.bd/16)+' / '+fmt(A.sg.dur);
  $('sec').textContent=KIND[bi.k][0]+' · bar '+(bar+1)+' of '+A.sg.bars;
  arr.setAttribute('aria-valuenow',bar);arr.setAttribute('aria-valuetext',KIND[bi.k][0]+', '+fmt(st*A.sg.bd/16));
 }
 requestAnimationFrame(draw);
}

/* ---------- boot ---------- */
A.sg=(P.last&&fromCode(P.last))||generate();
load(A.sg,false);status();
requestAnimationFrame(draw);

/* offline render of a few bars, used to check the mix */
window.__tranceRender=async(code,b0,nb,mute,nolib)=>{
 const sg=fromCode(code),sr=44100;if(typeof b0=='string'){const k=b0.split('+'),ss=sg.secs.filter(x=>x.k==k[0]);b0=ss[ss.length-1].start+(+k[1]||0)}
 const oc=new OfflineAudioContext(2,Math.ceil((nb*sg.bd+2)*sr),sr);
 P.mute={};for(const c of mute||[])P.mute[c]=true;P.vol=1;
 setupCtx(oc);MV.connect(oc.destination);await packReady();await prepSong(sg);
 A.sg=sg;A.sd=sg.bd/16;KIT={};await LIBREADY;if(!nolib){const K=await buildKit(sg,null,null,window.__salt||0);KIT=K;KITSG=sg;renderUse()}A.fresh=true;A.ap=0;A.lp=0;G=buildGraph(sg);
 for(let st=b0*16;st<(b0+nb)*16;st++){A.step=st;play(st,.1+(st-b0*16)*A.sd)}
 const buf=await oc.startRendering(),l=buf.getChannelData(0),r=buf.getChannelData(1),out=new Int16Array(l.length*2);let pk=0;
 for(let i=0;i<l.length;i++){pk=Math.max(pk,Math.abs(l[i]),Math.abs(r[i]));out[2*i]=Math.max(-1,Math.min(1,l[i]))*32767;out[2*i+1]=Math.max(-1,Math.min(1,r[i]))*32767}
 const u=new Uint8Array(out.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));
 return{pk,b64:btoa(s),missing:Object.keys(PACK).filter(k=>!PK[k]||!PK[k].buf),info:[sg.artist+' - '+sg.title,sg.leadName,NOTE[sg.K]+' '+MOOD[sg.mood].mode,sg.bpm,sg.bassStyle,sg.kit.kick,'cb'+sg.cb,'b0='+b0].join(' | ')};
};
