/* ---- the ear: decides what a sound is and writes down everything the arranger needs to know ---- */
function makeEar(D,NET,LNET){
const{clamp}=D,r3=v=>Math.round(v*1000)/1000,cut=(x,sr,a,b)=>x.slice(Math.max(0,Math.floor(a*sr)),Math.min(x.length,Math.ceil(b*sr)));
function guess(f){
 const v=D.vec(f).map((x,i)=>clamp((x-NET.mu[i])/NET.sd[i],-3,3)),n=v.length,k=NET.c.length,out=new Float64Array(k);
 for(const m of NET.m){const h=new Float64Array(m.h);for(let j=0;j<m.h;j++){let s=m.b[j];for(let i=0;i<n;i++)s+=v[i]*m.a[i*m.h+j];h[j]=Math.max(0,s)}const o=[];for(let c=0;c<k;c++){let s=m.e[c];for(let j=0;j<m.h;j++)s+=h[j]*m.d[j*k+c];o.push(s)}const mx=Math.max(...o);let z=0;for(let c=0;c<k;c++){o[c]=Math.exp(o[c]-mx);z+=o[c]}for(let c=0;c<k;c++)out[c]+=o[c]/z/NET.m.length}
 const r={};NET.c.forEach((c,i)=>r[c]=out[i]);return r;
}
/* how much of the sound is steady notes rather than hits and noise */
function tonality(x,sr){
 const N=4096,hop=2048,re=new Float64Array(N),im=new Float64Array(N),w=D.tab(N).w,lo=Math.ceil(90*N/sr),hi=Math.floor(5000*N/sr);let prev=null,a=0,b=0;const st=Math.max(hop,Math.floor((x.length-N)/70));
 for(let p=0;p+N<=x.length||p==0;p+=st){let pr=null;for(const o of[0,hop]){for(let i=0;i<N;i++){re[i]=(x[p+o+i]||0)*w[i];im[i]=0}D.fft(re,im);const mg=new Float64Array(hi+3);let t=0,mx=0;for(let k=lo-2;k<hi+2;k++){mg[k]=Math.hypot(re[k],im[k]);t+=mg[k];mx=Math.max(mx,mg[k])}const pk=[];for(let k=lo;k<hi;k++)if(mg[k]>mx*.05&&mg[k]>mg[k-1]&&mg[k]>=mg[k+1]&&mg[k]>=mg[k-2]&&mg[k]>=mg[k+2])pk.push([k,mg[k-1]+mg[k]+mg[k+1]]);
   if(o){let j=0;for(const[k,m]of pk){while(j<pr.length&&pr[j][0]<k-1)j++;if(j<pr.length&&Math.abs(pr[j][0]-k)<=1&&pr[j][1]>m*.4&&pr[j][1]<m*2.5)a+=m}b+=t}else pr=pk}}
 return b?a/b:0;
}
/* drum loop, melodic loop, voice or background? a second small model, fed with how it moves rather than what it hits */
function loopVec(f,tn,ch,T,den){return[tn,ch?ch.tun:0,ch?ch.still:0,ch?ch.kconf:0,f.pc,f.pn,Math.min(12,f.ps),f.pv,T?T.gf:0,T?T.rh:0,T&&T.tight?1:0,f.flat,Math.log2(f.cen+50),f.cv,f.fill,Math.log2(den+.3),f.sub,f.low,f.hi]}
function guessLoop(v){const N=LNET,n=v.length,k=N.c.length,out={};const z=v.map((x,i)=>clamp((x-N.mu[i])/N.sd[i],-3,3)),r=new Float64Array(k);for(const m of N.m){const h=[];for(let j=0;j<m.h;j++){let s=m.b[j];for(let i=0;i<n;i++)s+=z[i]*m.a[i*m.h+j];h.push(Math.max(0,s))}const o=[];for(let c=0;c<k;c++){let s=m.e[c];for(let j=0;j<m.h;j++)s+=h[j]*m.d[j*k+c];o.push(s)}const mx=Math.max(...o);let q=0;for(let c=0;c<k;c++){o[c]=Math.exp(o[c]-mx);q+=o[c]}for(let c=0;c<k;c++)r[c]+=o[c]/q/N.m.length}N.c.forEach((c,i)=>out[c]=r[i]);return out}
/* energy that climbs all the way to a peak near the end */
function rising(x,sr){const e=D.rmsBlocks(x,Math.round(sr*.05)),n=e.length;if(n<14)return 0;let s=0,t=0,m=0,ip=0;const sm=e.map((v,i)=>(v+(e[i-1]??v)+(e[i+1]??v))/3);sm.forEach((v,i)=>{s+=v*v;t+=v*v*i;if(v>m){m=v;ip=i}});const q=Math.max(2,ip>>2);let up=0,a=0;for(let i=q;i<=ip;i+=1){up+=sm[i]>=sm[i-q]*.98?1:0;a++}return ip>n*.5&&t/s/n>.55&&a&&up/a>.8&&sm[0]+sm[1]+sm[2]<m*1.1?1+(t/s/n-.55)*8:0}
/* several separate hits recorded into one file */
function splits(x,sr,bd){
 const e=D.rmsBlocks(x,Math.round(sr*.005)),n=e.length,th=Math.max(bd.pk*.006,bd.pk*10**(bd.floor/20)*1.8),seg=[];let s=-1,q=0;
 for(let i=0;i<=n;i++){const on=i<n&&e[i]>th;if(on){if(s<0)s=i;q=0}else if(s>=0){q++;if(q>=12||i==n){seg.push([s*.005,(i-q+1)*.005]);s=-1;q=0}}}
 const pks=seg.map(([a,b])=>{let m=0;for(let i=Math.round(a/.005);i<b/.005&&i<n;i++)m=Math.max(m,e[i]);return m}),mx=Math.max(...pks);
 return seg.filter((g,i)=>pks[i]>mx*.05&&g[1]-g[0]>.012);
}
function excerpt(x,sr,bpm,on,rhythmic){
 const D0=x.length/sr,L=rhythmic?Math.min(D0*.9,240/bpm*(240/bpm*8<D0*.9?8:4)):Math.min(16,D0*.8),b=D.rmsBlocks(x,sr>>1),w=Math.max(1,Math.round(L*2));let best=-1e9,st=0;
 for(let i=0;i+w<=b.length;i++){let m=0,v=0;for(let j=i;j<i+w;j++)m+=b[j];m/=w;for(let j=i;j<i+w;j++)v+=(b[j]-m)**2;const s=rhythmic?m-Math.sqrt(v/w)*.8:-Math.sqrt(v/w)/(m+1e-6)+Math.min(m*3,.3);if(s>best){best=s;st=i/2}}
 if(rhythmic&&on.length){const c=on.filter(o=>o.t>=st-.05&&o.t<st+240/bpm*1.02&&o.t+L<=D0);if(c.length){c.sort((a,b)=>(b.w+2*b.lo)-(a.w+2*a.lo));st=c[0].t}}
 return[Math.max(0,st),Math.min(D0,st+L)];
}
const ONE=['kick','clap','hat','ohat','ride','perc','crash'],DRUMN={kick:1,clap:1,hat:1,ohat:1,ride:1,perc:1,crash:1};
function oneShot(x,sr,nm,tg,floorB){
 const R=D.features(x,sr),f=R.f,p=guess(f),s={},dur=f.dur;
 for(const k of['kick','clap','hat','ohat','ride','perc','crash','inst','bass','vox','stab','tex','riser','impact'])s[k]=-6;
 const L=v=>Math.log(v+.004);s.kick=L(p.kick);s.clap=L(p.clap);s.perc=L(p.perc);s.crash=L(p.crash);s.inst=L(p.inst);s.bass=L(p.bass);s.vox=L(p.vox);if(p.stab)s.stab=L(p.stab);const open=f.d20>.2;s.hat=L(p.hat)+(open?-1.6:0);s.ohat=L(p.hat)+(open?0:-1.6);if(f.d40<.75)s.crash-=.9;s.ride=s.crash-1.2;
 /* shapes over time that the drum model never saw */
 const up=rising(x,sr);if(up)s.riser=.8+Math.min(2.4,up);
 const ton=tonality(x,sr),dense=f.no/Math.max(.3,dur);
 if(dur>3.2&&f.fill>.25&&!up&&dense<3)s.tex=Math.min(2.6,(dur-3)*.4)-(p.vox>.6?1.2:0)-(f.pc>.7&&f.pn>.75&&dur<14?3:0);
 if(dur>1.1&&f.att<.35&&!up&&(f.sub>-6||f.cen<1800)&&f.d20>.5&&!(f.pc>.7&&f.pn>.7))s.impact=.2+Math.min(1.4,(f.d20-.5))-p.vox*3.5;
 const vq=R.voiced,q4=vq.length>>2;if(q4>0){const g=a=>D.med(a.map(p=>p.m)),fall=g(vq.slice(0,q4+1))-g(vq.slice(-q4-1));if(fall>1.2&&f.pm<62)s.bass-=1.4}
 const ch=ton>.22||f.pc>.5?D.chroma(x,sr,Math.min(.02,dur*.1),Math.min(dur,Math.max(.25,f.d20*1.2+.1)),24):null;
 let poly=0;if(ch){const c=ch.c.slice().sort((a,b)=>b-a);poly=ch.c.filter(v=>v>c[0]*.45).length;if(poly>=3&&ton>.3&&f.pc<.82&&Math.max(s.inst,s.bass,s.tex)>-3.5)s.stab=Math.max(s.stab,Math.max(s.inst,s.bass)+.3)}
 /* what the file calls itself: strong evidence, unless the sound plainly disagrees */
 const bump=(list,w)=>{for(const k of list)s[k]=Math.max(s[k],-4)+w};
 const own=nm.role.length?nm.role:[];bump(own,own.length>1?3.2:4.6);bump(nm.dir.filter(k=>!own.includes(k)),own.length?1:nm.dir.length==1?4.8:3);
 if(nm.oct!=null||tg.root)for(const k of['inst','bass'])s[k]+=1.6;
 if(own.includes('bass')&&f.pm>58)s.inst+=1;
 const rk=Object.entries(s).sort((a,b)=>b[1]-a[1]),z=rk.reduce((a,b)=>a+Math.exp(b[1]),0);let role=rk[0][0],conf=Math.exp(rk[0][1])/z;
 return{R,f,ton,ch,poly,role,conf,up,ranks:rk.slice(0,3)};
}
/* pitch of a single note: the steady part, checked against the name and the file's own tag */
function noteOf(R,ch,nm,tg){
 let root=null,ok=0;const v=R.voiced;if(v.length){const em=Math.max(...v.map(p=>p.e)),h={};for(const p of v){const k=Math.round(p.m*4);const w=Math.sqrt(p.e/em)*p.c**4*(p.t>.04?1:.4);for(let d=-1;d<=1;d++)h[k+d]=(h[k+d]||0)+w*(d?.5:1)}const b=+Object.entries(h).sort((a,b)=>b[1]-a[1])[0][0]/4,c=v.filter(p=>Math.abs(p.m-b)<.45);let s=0,w=0;for(const p of c){const q=p.e*p.c;s+=p.m*q;w+=q}root=w?s/w:b;ok=R.f.pc*(c.length/v.length)}
 if(tg.root!=null&&(root==null||Math.abs(((tg.root-root)%12+18)%12-6)<1.2||ok<.45)){root=root==null||ok<.45?tg.root:root;ok=Math.max(ok,.9)}
 if(nm.pc!=null){const d=root==null?9:((nm.pc-root)%12+18)%12-6;if(Math.abs(d)<=.6)ok=Math.max(ok,.95);else if(root!=null&&(nm.oct!=null||ok<.7)){let q=nm.pc;while(q<root-6)q+=12;root=q;ok=Math.max(ok,.8)}else if(root==null){root=nm.oct!=null?nm.pc+12*(nm.oct+1):nm.pc+60;ok=.6}}
 return root==null?null:{root,ok};
}
/* a stretch of held sound that can repeat without a bump, so short notes can sustain */
function holdLoop(x,sr,f,tg){
 if(tg.loop&&tg.loop[1]-tg.loop[0]>.01&&tg.loop[1]*sr<=x.length+2)return tg.loop;
 const n=x.length,D0=n/sr;if(D0<.45||f.d20<D0*.5)return null;const a=Math.floor(n*.3),b=Math.floor(Math.min(n*.86,f.d10*sr||n)),W=Math.floor(sr*.03);if(b-a<sr*.2)return null;
 let e0=0,e1=0;for(let i=0;i<W;i++){e0+=x[a+i]**2;e1+=x[b-W+i]**2}if(e1<e0*.18||e0<e1*.18)return null;
 const end=b-W;let best=0,bl=0;for(let L=Math.floor(sr*.12);L<end-a;L+=3){let c=0,p=0,q=0;for(let i=0;i<W;i+=4){const u=x[end+i],v=x[end-L+i];c+=u*v;p+=u*u;q+=v*v}const r=c/Math.sqrt(p*q+1e-12)+L/n*.03;if(r>best){best=r;bl=L}}
 for(let L=bl-3;L<=bl+3;L++){let c=0,p=0,q=0;for(let i=0;i<W;i++){const u=x[end+i],v=x[end-L+i];c+=u*v;p+=u*u;q+=v*v}const r=c/Math.sqrt(p*q+1e-12)+L/n*.03;if(r>best){best=r;bl=L}}
 return best>.9?[(end-bl)/sr,end/sr]:null;
}
function pack(o){if(o.fix&&!/vox|inst|stab|bass/.test(o.role))o.fix=o.fix.filter(k=>k!='noise');const q={};for(const k in o){const v=o[k];q[k]=typeof v=='number'?r3(v):Array.isArray(v)&&typeof v[0]=='number'?v.map(r3):v}return q}
function describe(m,sr,a,b,nm,tg,fix,parent){
 const x=cut(m,sr,a,b);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));const y=x.map(v=>v/(pk||1)*.891),O=oneShot(y,sr,nm,tg),f=O.f;if(tg.force){O.role=tg.force;O.conf=1}const o={role:O.role,conf:O.conf,crop:[a,b],dur:b-a,pk,loud:D.loud(y,sr),fix:fix.slice(),dec:f.d20,d40:f.d40,att:f.att,cen:f.cen,sub:f.sub,flat:f.flat,ton:O.ton};
 if(o.role=='riser'){const e=D.rmsBlocks(y,Math.round(sr*.01)),s=e.map((v,i)=>{let q=0;for(let j=Math.max(0,i-4);j<=Math.min(e.length-1,i+4);j++)q+=e[j];return q/9});let mx=0,ip=0;s.forEach((v,i)=>{if(v>mx){mx=v;ip=i}});let q=ip;while(q<s.length-1&&s[q]>mx*.6)q++;o.top=q*.01}
 if(['inst','bass','stab','tex','vox','perc','kick'].includes(o.role)){
  const nt=noteOf(O.R,O.ch,nm,tg);if(nt&&o.role!='stab'){o.root=nt.root;o.rok=nt.ok;if(nm.oct!=null&&Math.abs(((nm.pc-nt.root)%12+18)%12-6)<.6)o.lab=nm.lab}
  if(O.ch){o.chr=O.ch.c;o.cents=O.ch.cents;o.tun=O.ch.tun}
  if((o.role=='inst'||o.role=='bass'))o.hold=holdLoop(y,sr,f,tg);
  if(o.role=='inst')o.kind=f.att>.09?'pad':f.d20>Math.min(.9,o.dur*.6)?'lead':'pluck';
 }
 if(o.role=='vox'){const v=O.R.voiced;let st=0;for(let i=1;i<v.length;i++)if(Math.abs(v[i].m-v[i-1].m)<.35)st++;o.sung=v.length>6&&st/v.length>.72&&o.dur>.35&&!!O.ch&&O.ch.tun>.2;o.first=O.R.O.on.length?O.R.O.on.find(q=>q.w>=.3*Math.max(...O.R.O.on.map(z=>z.w))).t:0}
 if(nm.role.includes('clap')&&/snare|snr|\bsd\b|\bsn\b/i.test(nm.raw||''))o.snare=1;
 if(!tg.force&&DRUMN[o.role]&&f.no>=4&&o.dur>1.1&&o.role!='crash'&&O.R.O.on[1].t>.09){const c=a+O.R.O.on[1].t-.006,n=describe(m,sr,a,c,nm,tg,fix,1);n.fix.push('first');return n}
 o.why=O.ranks;return pack(o);
}
function listen(chs0,sr,name,path,tg){
 tg=tg||{};const C=D.clean(chs0),m=D.mono(C.chs),nm=D.names(name,path),bd=D.bounds(m,sr);nm.raw=name;if(!bd)return[{role:'none',bad:'silent'}];
 const dur=m.length/sr,fix=C.fix;if(bd.a>.03)fix.push('lead');if(bd.hiss)fix.push('noise');
 if(bd.b-bd.a<.004)return[{role:'none',bad:'short'}];
 /* the listener said what it is: describe it as that */
 if(tg.force&&!/loop/.test(tg.force)&&!(tg.bpm&&/tex|vox/.test(tg.force))&&bd.b-bd.a<45)return[describe(m,sr,bd.a,bd.b,nm,tg,fix)];
 const body=bd.b-bd.a,longRec=body>45;
 let seg=longRec?cut(m,sr,Math.max(0,dur*.35-1),Math.min(dur,dur*.35+30)):m;const F=D.frames(seg,sr,256),O=D.onsets(F,seg,sr);
 const hint={bpm:tg.bpm||nm.bpm,soft:nm.soft},T=O.on.length>1||hint.bpm?D.tempo(O,F,sr,seg.length/sr,longRec?{a:0,b:seg.length/sr}:bd,hint,longRec):null;
 const up=!longRec&&body<20?rising(cut(m,sr,bd.a,bd.b),sr):0;
 const oneName=nm.role.some(k=>DRUMN[k]||k=='riser'||k=='impact')&&!nm.loop;
 let lp=(nm.loop?2.2:nm.tune?.9:0)+(!nm.loop&&nm.dirLoop?1.2:0)+(tg.beats||tg.bpm?2.5:0)-(tg.oneshot?3:0)-(nm.shot?2:0)+(nm.bpm?1.2:0);
 if(T){lp+=(O.on.length>=4&&T.gf>.6?1:0)+(T.rh>.32?1.4:T.rh>.18?.6:0)+(T.tight&&dur>1.6?1.9:0)+(dur>3&&O.on.length/dur>2.5&&T.gf>.3&&!nm.role.includes('vox')?1:0)}else lp-=2;
 if(dur>1.3)lp+=.4;if(dur<.7)lp-=3;if(O.on.length<3&&!nm.loop&&!tg.beats&&!nm.bpm)lp-=T&&T.tight&&dur>3?.8:2.5;if(oneName&&dur<2)lp-=2;if(nm.role.some(k=>k=='riser'||k=='impact'))lp-=3;if(up&&!nm.loop&&!(T&&T.gf>.75&&O.on.length>6))lp-=3;
 /* separate hits with real silence between them are a set, not a groove */
 const sg=body>.5&&!longRec?splits(m,sr,bd):[];
 if(sg.length>1&&!tg.force){const gaps=sg.slice(1).map((g,i)=>g[0]-sg[i][1]),st=sg.slice(1).map((g,i)=>g[0]-sg[i][0]),gm=D.med(gaps),exact=T&&T.kind=='len'&&T.s>1.7,sm=D.med(st),even=st.every(v=>Math.abs(v-sm)<.02)&&T&&T.tight&&sg[0][0]>.2;
  if((gm>.22&&D.med(st)>.4||sg.length==2&&gm>.3)&&!nm.loop&&!tg.beats&&!nm.bpm&&!(exact&&T.gf>.85&&gm<.45)&&!even&&!nm.role.includes('vox')){
   const v=sg.slice(0,48).map(([a,b],i)=>describe(m,sr,Math.max(0,a-.004),Math.min(dur,b+.01),nm,tg,fix.filter(k=>k!='lead'),1)).filter(o=>o.role!='none');
   if(!(v.filter(o=>o.role=='vox').length>v.length*.6)){v.forEach((o,i)=>{o.part=[i+1,v.length]});return v}}}
 if(tg.force)lp+=9;if(lp>=1.4&&T||longRec){
  const tn=tonality(seg,sr),span=longRec?[0,seg.length/sr]:[bd.a,bd.b],ch=D.chroma(seg,sr,span[0],span[1],90),fb=D.features(cut(seg,sr,span[0],Math.min(span[1],span[0]+16)),sr).f,den=O.on.length/(seg.length/sr),lv=loopVec(fb,tn,ch,T,den),pl=LNET?guessLoop(lv):{dloop:.25,mloop:.25,vox:.25,tex:.25};
  const rhythmic=T&&(T.gf>.45&&T.rh>.12||nm.loop&&den>1.2||(tg.beats||tg.bpm||nm.bpm)&&den>1||T.tight&&den>2.5&&fb.fill<.62||T.gf>.3&&den>4&&!longRec||longRec&&T.gf>.3&&T.rh>.2);let bars=T?T.bars:4,t0=T?T.t0:0,bpm=T?T.bpm:0,a=t0,b=t0+(T?bars*240/bpm:0),ex=0;
  if(longRec||bars>16){const base=longRec?Math.max(0,dur*.35-1):0;const on=O.on.map(o=>({...o,t:o.t+base}));if(rhythmic){const F2=longRec?D.onsets(D.frames(m,sr,512),m,sr).on:on;[a,b]=excerpt(m,sr,bpm,F2,true)}else[a,b]=excerpt(m,sr,0,[],false);ex=1;bars=rhythmic?Math.max(1,Math.round((b-a)*bpm/240)):0;t0=a}
  const nmT=nm.role.concat(nm.dir),says=k=>nmT.includes(k),dr=says('kick')||says('clap')||says('hat')||says('ohat')||says('perc')||says('ride')||says('crash')||nm.drum,mel=says('inst')||says('bass')||says('stab')||says('tex');
  const LG=v=>Math.log(v+.01),sc={dloop:LG(pl.dloop)+(dr?2.6:0),mloop:LG(pl.mloop)+(mel?2.6:0)+(nm.pc!=null||tg.pc!=null?1.4:0),vox:LG(pl.vox)+(says('vox')?4:0),tex:LG(pl.tex)+(says('tex')&&!nm.loop?2:0)};
  if(longRec&&tn>.15&&ch&&ch.tun>.3)sc.mloop+=2;
  if(rhythmic)sc.tex-=nm.loop||tg.beats?3:1.2;else{sc.dloop-=2;sc.mloop-=T&&T.tight?.4:1.6}
  if(tg.force&&tg.force in sc)sc[tg.force]+=20;const rk=Object.entries(sc).sort((a,b)=>b[1]-a[1]),role=rk[0][0],marg=rk[0][1]-rk[1][1];
  if(b>dur+.004&&b-dur<240/bpm*.3)fix.push('short');
  if(a<.03&&fix.includes('lead'))fix.splice(fix.indexOf('lead'),1);
  const x=cut(m,sr,a,Math.min(dur,b)),o={role,conf:clamp(.5+marg*.14+(T?T.conf*.1:0),0,1),crop:[a,Math.min(dur,b)],dur:Math.min(dur,b)-a,fix,ex,ton:tn,lv,why:rk.slice(0,2),cen:fb.cen,sub:fb.sub,low:fb.low,flat:fb.flat,dens:O.on.length/(seg.length/sr)};
  let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));o.pk=pk;o.loud=D.loud(x.map(v=>v/(pk||1)*.891),sr);
  if(rhythmic||T&&T.tight){o.bpm=bpm;o.bars=bars;o.trip=T.trip?1:0;o.gf=T.gf;o.tc=T.conf;o.how=hint.bpm&&Math.abs(bpm/hint.bpm-1)<.02?'tag':T.kind;let on=O.on;if(ex)on=D.onsets(D.frames(x,sr,256),x,sr).on.map(q=>({...q,t:q.t+a}));const mw=Math.max(1e-6,...on.map(q=>q.w));o.on=on.filter(q=>q.t>=a-.006&&q.t<b-.01&&q.w>mw*.12).slice(0,400).map(q=>r3(Math.max(0,q.t-a)))}
  if(role=='dloop'&&rhythmic&&o.on.length){ /* an all-hats or all-claps loop that lost its opening rest goes back on the off-beat or the backbeat */
   const st=o.on.map(t=>Math.round(t*bpm/15)),W=st.length,sh=r=>st.filter(v=>((v%4)+4)%4==r).length/W,cp=guess(fb);
   if(fb.sub<-16&&fb.low<-12){if(fb.cen>5200&&sh(0)>.9&&W<=bars*4+1)o.rot=2;else if(fb.cen<5200&&W<=bars*2+1&&st.every(v=>v%8==0))o.rot=4}}
  if(ch&&role!='dloop'){const c2=ex?D.chroma(x,sr,0,x.length/sr,60)||ch:ch;o.chr=c2.c;o.cents=c2.cents;o.tun=c2.tun;o.still=c2.still;const hk=nm.kmode&&nm.pc!=null;o.key=hk?nm.pc:c2.key;o.kmode=hk?nm.kmode:c2.kmode;o.kconf=c2.kconf;
   if(!hk&&(tg.pc!=null||nm.pc!=null)){const p=tg.pc??nm.pc;o.key=p;const e=t=>c2.c[(p+t)%12];o.kmode=e(3)>=e(4)*.9?'min':'maj';o.kconf=.8}
   if(role=='mloop'&&fb.sub>-4&&fb.cen<700){o.lowl=1;if(o.on&&o.on.length>2){const st=o.on.map(t=>((Math.round(t*bpm/15)%4)+4)%4),sh=r=>st.filter(v=>v==r).length/st.length;if(sh(2)==0&&sh(0)>.45)o.rot=2}}}
  if(role=='vox'){o.sung=!!ch&&ch.tun>.25&&fb.pc>.45;const w=Math.max(0,...O.on.map(q=>q.w)),z=O.on.find(q=>q.t>=a-.01&&q.w>=.3*w);o.first=z&&!ex?Math.max(0,z.t-a):0}
  return[pack(o)];
 }
 return[describe(m,sr,bd.a,bd.b,nm,tg,fix)];
}
return{listen,guess,tonality,loopVec};
}
