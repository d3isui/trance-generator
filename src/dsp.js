/* ---------- sample listening: pure number crunching, shared by the page and its worker ---------- */
function makeDSP(){
const TAB={};
function tab(n){
 let t=TAB[n];if(t)return t;
 const c=new Float64Array(n/2),s=new Float64Array(n/2),w=new Float64Array(n),rv=new Uint32Array(n),lg=Math.log2(n);
 for(let i=0;i<n/2;i++){c[i]=Math.cos(2*Math.PI*i/n);s[i]=Math.sin(2*Math.PI*i/n)}
 for(let i=0;i<n;i++){w[i]=.5-.5*Math.cos(2*Math.PI*i/n);let r=0;for(let b=0;b<lg;b++)if(i>>b&1)r|=1<<(lg-1-b);rv[i]=r}
 return TAB[n]={c,s,w,rv};
}
function fft(re,im){
 const n=re.length,{c,s,rv}=tab(n);
 for(let i=0;i<n;i++){const j=rv[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let h=1,st=n>>1;h<n;h<<=1,st>>=1)for(let i=0;i<n;i+=h<<1)for(let j=0,k=0;j<h;j++,k+=st){
  const a=i+j,b=a+h,wr=c[k],wi=s[k],xr=re[b]*wr+im[b]*wi,xi=im[b]*wr-re[b]*wi;re[b]=re[a]-xr;im[b]=im[a]-xi;re[a]+=xr;im[a]+=xi}
}
const ifft=(re,im)=>{fft(im,re);const n=re.length;for(let i=0;i<n;i++){re[i]/=n;im[i]/=n}};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,db=x=>20*Math.log10(x+1e-9),med=a=>{if(!a.length)return 0;const b=Array.from(a).sort((x,y)=>x-y);return b[b.length>>1]};
const f2m=f=>69+12*Math.log2(f/440);
const mono=chs=>{if(chs.length<2)return chs[0];const n=chs[0].length,o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=(chs[0][i]+chs[1][i])/2;return o};
function rmsBlocks(x,hop){const n=Math.max(1,Math.ceil(x.length/hop)),o=new Float32Array(n);for(let b=0;b<n;b++){let s=0,k=0;for(let i=b*hop,e=Math.min(x.length,i+hop);i<e;i++,k++)s+=x[i]*x[i];o[b]=Math.sqrt(s/Math.max(1,k))}return o}

/* ---- file tags: tempo, key and loop points that sample makers store inside WAV and AIFF files ---- */
function tags(ab){
 const o={},d=new DataView(ab),n=d.byteLength,id=p=>p+4<=n?String.fromCharCode(d.getUint8(p),d.getUint8(p+1),d.getUint8(p+2),d.getUint8(p+3)):'';
 try{
  if(id(0)=='RIFF'&&id(8)=='WAVE'){
   o.type='wav';let p=12,sr=44100,al=4;
   while(p+8<=n){const k=id(p),z=d.getUint32(p+4,true),q=p+8;
    if(k=='fmt '){sr=d.getUint32(q+4,true);al=d.getUint16(q+12,true)||4;o.sr=sr}
    if(k=='data')o.frames=Math.min(z,n-q)/al;
    if(k=='acid'&&z>=24){const f=d.getUint32(q,true),beats=d.getUint32(q+12,true),bpm=d.getFloat32(q+20,true);o.oneshot=!!(f&1);if(f&2)o.pc=d.getUint16(q+4,true)%12;if(!(f&1)&&beats>0&&beats<1025)o.beats=beats;if(!(f&1)&&bpm>=50&&bpm<=220)o.bpm=bpm}
    if(k=='smpl'&&z>=36){const u=d.getUint32(q+12,true),nl=d.getUint32(q+28,true);if(u>0&&u<128)o.root=u+d.getUint32(q+16,true)/4294967296;if(nl>0&&z>=60)o.loop=[d.getUint32(q+44,true)/sr,(d.getUint32(q+48,true)+1)/sr]}
    p=q+z+(z&1)}
  }else if(id(0)=='FORM'&&(id(8)=='AIFF'||id(8)=='AIFC')){
   o.type='aiff';const aifc=id(8)=='AIFC';let p=12,mk={},ins=null;
   while(p+8<=n){const k=id(p),z=d.getUint32(p+4),q=p+8;
    if(k=='COMM'){o.ch=d.getUint16(q);o.frames=d.getUint32(q+2);o.bits=d.getUint16(q+6);const e=d.getUint16(q+8)&32767,m=d.getUint32(q+10);o.sr=m*2**(e-16383-31);o.comp=aifc?id(q+18):'NONE'}
    if(k=='SSND')o.data=q+8+d.getUint32(q);
    if(k=='MARK'){let c=d.getUint16(q),r=q+2;while(c-->0&&r+7<n){mk[d.getUint16(r)]=d.getUint32(r+2);const l=d.getUint8(r+6);r+=7+l+((l+1)&1)}}
    if(k=='INST')ins={note:d.getUint8(q),det:d.getInt8(q+1),pm:d.getUint16(q+8),a:d.getUint16(q+10),b:d.getUint16(q+12)};
    if(k=='basc'){const beats=d.getUint32(q+4),root=d.getUint16(q+8);if(beats>0&&beats<1025)o.beats=beats;if(root>0&&root<128)o.pc=root%12}
    p=q+z+(z&1)}
   if(ins){if(ins.note>0&&ins.note<128&&ins.note!=60)o.root=ins.note+ins.det/100;if(ins.pm&&mk[ins.b]>mk[ins.a])o.loop=[mk[ins.a]/o.sr,mk[ins.b]/o.sr]}
  }
 }catch(e){}
 if(o.beats&&!o.bpm&&o.frames&&o.sr){const b=60*o.beats/(o.frames/o.sr);if(b>=50&&b<=220)o.bpm=b}
 return o;
}
/* AIFF is common in sample packs and most browsers cannot decode it */
function decodeAIFF(ab,t){
 const c=t.comp,ok={NONE:1,sowt:1,twos:1,fl32:1,FL32:1};if(!ok[c]||!t.data||!t.ch)return null;
 const d=new DataView(ab),by=Math.ceil(t.bits/8),fl=/fl32/i.test(c),le=c=='sowt',nf=Math.min(t.frames,Math.floor((ab.byteLength-t.data)/(by*t.ch))),out=[];
 for(let k=0;k<Math.min(2,t.ch);k++){const o=new Float32Array(nf);for(let i=0;i<nf;i++){const p=t.data+(i*t.ch+k)*by;o[i]=fl?d.getFloat32(p):by==1?d.getInt8(p)/128:by==2?d.getInt16(p,le)/32768:by==3?(le?(d.getInt8(p+2)<<16|d.getUint8(p+1)<<8|d.getUint8(p)):(d.getInt8(p)<<16|d.getUint8(p+1)<<8|d.getUint8(p+2)))/8388608:d.getInt32(p,le)/2147483648}out.push(o)}
 return{chs:out,sr:Math.round(t.sr)};
}
function sinc(x,ratio){ /* resample: output length = input length * ratio */
 const n=Math.max(1,Math.round(x.length*ratio)),o=new Float32Array(n),fc=Math.min(1,ratio)*.96,hw=Math.ceil(12/fc),st=1/ratio;
 for(let i=0;i<n;i++){const p=i*st,c=Math.floor(p);let s=0,wS=0;for(let j=Math.max(0,c-hw+1),e=Math.min(x.length-1,c+hw);j<=e;j++){const u=p-j,a=Math.PI*u*fc,w=.5+.5*Math.cos(Math.PI*u/hw),h=(Math.abs(a)<1e-6?1:Math.sin(a)/a)*w;s+=x[j]*h;wS+=h}o[i]=Math.abs(wS)>.2?s/wS:s*fc}
 return o;
}

/* ---- repair ---- */
function clean(chs){
 const fix=[];let n=chs[0].length;chs=chs.slice(0,2).map(c=>Float32Array.from(c));
 const en=chs.map(c=>{let m=0,s=0;for(let i=0;i<n;i++){if(!(Math.abs(c[i])<64))c[i]=0;m+=c[i]}m/=n;if(Math.abs(m)>.004){for(let i=0;i<n;i++)c[i]-=m;fix.includes('dc')||fix.push('dc')}for(let i=0;i<n;i++)s+=c[i]*c[i];return s/n});
 if(chs.length==2){
  const a=en[0],b=en[1];
  if(a<b*1e-4||b<a*1e-4){if(Math.max(a,b)>0)fix.push('side');chs=[a>b?chs[0]:chs[1]]}
  else{let s=0,df=0;for(let i=0;i<n;i++){s+=chs[0][i]*chs[1][i];const d=chs[0][i]-chs[1][i];df+=d*d}const r=s/n/Math.sqrt(a*b);
   if(r<-.6){for(let i=0;i<n;i++)chs[1][i]=-chs[1][i];fix.push('phase')}
   if(df/n<1e-6*(a+b))chs=[chs[0]]}
 }
 let pk=0;for(const c of chs)for(let i=0;i<n;i++){const v=Math.abs(c[i]);if(v>pk)pk=v}
 let runs=0,cl=0;const th=pk*.995;for(const c of chs){let k=0;for(let i=0;i<n;i++){if(Math.abs(c[i])>=th)k++;else{if(k>=4){runs++;cl+=k}k=0}}}
 if(runs>=6&&cl/n/chs.length>2e-4)fix.push('clip');
 if(pk<.12&&pk>0)fix.push('quiet');
 return{chs,fix,peak:pk};
}
/* rebuild flat-topped peaks with a curve through the samples either side */
function declip(chs,pk){
 const th=pk*.99;for(const c of chs){const n=c.length;for(let i=2;i<n-2;i++)if(Math.abs(c[i])>=th){let j=i;while(j<n-2&&Math.abs(c[j])>=th&&c[j]*c[i]>0)j++;const L=j-i;if(L>=3&&L<=60){const a=c[i-1],b=c[j],h=L+1,m0=clamp((c[i-1]-c[i-2])*h,-3*pk,3*pk),m1=clamp((c[j+1]-c[j])*h,-3*pk,3*pk);for(let k=1;k<=L;k++){const t=k/h,t2=t*t,t3=t2*t,v=(2*t3-3*t2+1)*a+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b+(t3-t2)*m1;c[i-1+k]=Math.abs(v)>Math.abs(c[i-1+k])?v:c[i-1+k]}}i=j}}
 return chs;
}
/* where the sound really starts and stops, judged against the recording's own noise floor */
function bounds(x,sr){
 const hop=Math.round(sr*.002),e=rmsBlocks(x,hop),n=e.length;let pk=0;for(const v of e)if(v>pk)pk=v;
 if(!pk)return null;
 const s=Array.from(e).sort((a,b)=>a-b),fl=Math.min(s[Math.floor(n*.05)],pk*.05),a=Math.max(pk*.012,fl*3.2);
 /* the end is judged on a smoothed level, so a hissy tail does not count as sound */
 const q=new Float32Array(n);let r=0;for(let i=0;i<n;i++){r+=e[i]*e[i];if(i>=10)r-=e[i-10]*e[i-10];q[i]=Math.sqrt(Math.max(0,r)/Math.min(10,i+1))}
 const qs=Array.from(q).sort((x,y)=>x-y),f2=Math.min(qs[Math.floor(n*.08)],pk*.05),z=Math.max(pk*.002,f2*1.7);
 let i=0;while(i<n&&e[i]<a)i++;let j=n-1;while(j>i&&q[j]<z)j--;let ns=0;for(let k=0;k<n;k++)if(q[k]<f2*1.5)ns++;
 let p=i*hop;const lim=Math.max(0,p-hop*2);let g=p;while(g>lim&&Math.abs(x[g])>pk*.004)g--;
 return{a:g/sr,b:Math.min(x.length,(j+1)*hop)/sr,floor:db(fl/pk),pk,hiss:ns/n>.12&&n*.002>.35&&f2>pk*.003&&f2<pk*.045};
}

/* ---- spectral frames ---- */
const BE=[40,80,130,190,260,340,440,560,700,880,1100,1400,1750,2200,2800,3500,4400,5500,7000,9000,11500,15000];
function frames(x,sr,hop){
 const N=1024,w=tab(N).w,nf=Math.max(1,Math.floor((x.length-N/2)/hop)+1),K=BE.length-1,bi=new Int16Array(N/2+1).fill(-1);
 for(let k=1;k<=N/2;k++){const f=k*sr/N;for(let b=0;b<K;b++)if(f>=BE[b]&&f<BE[b+1])bi[k]=b}
 const re=new Float64Array(N),im=new Float64Array(N),B=new Float32Array(nf*K),E=new Float32Array(nf),Ce=new Float32Array(nf),Fl=new Float32Array(nf),tot=new Float64Array(K+3);
 for(let f=0;f<nf;f++){
  const o=f*hop-N/4;for(let i=0;i<N;i++){const j=o+i;re[i]=j>=0&&j<x.length?x[j]*w[i]:0;im[i]=0}
  fft(re,im);let s=0,cs=0,lg=0,ar=0;
  for(let k=1;k<=N/2;k++){const p=re[k]*re[k]+im[k]*im[k],fr=k*sr/N;s+=p;cs+=p*fr;if(fr>200&&fr<14000){lg+=Math.log(p+1e-14);ar+=p}const b=bi[k];if(b>=0)B[f*K+b]+=p}
  const m=Math.round(13800/(sr/N));E[f]=s;Ce[f]=s>0?cs/s:0;Fl[f]=ar>0?Math.exp(lg/m)/(ar/m):0;for(let b=0;b<K;b++)tot[b]+=B[f*K+b];
 }
 return{B,E,Ce,Fl,nf,K,hop,tot};
}
function onsets(F,x,sr){
 const{B,nf,K,hop,E}=F;let mx=0;for(let i=0;i<B.length;i++)if(B[i]>mx)mx=B[i];if(!mx)return{env:new Float32Array(nf),on:[]};
 const g=1e4/mx,L=new Float32Array(B.length);for(let i=0;i<B.length;i++)L[i]=Math.log10(1+g*B[i]);
 const env=new Float32Array(nf),lo=new Float32Array(nf);
 for(let f=0;f<nf;f++){let s=0,l=0;for(let b=0;b<K;b++){const p=f>1?L[(f-2)*K+b]:0,d=L[f*K+b]-p;if(d>0){s+=d;if(b<3)l+=d}}env[f]=s;lo[f]=l}
 let pk=0;for(const v of env)if(v>pk)pk=v;const W=Math.round(.08*sr/hop),on=[],gapF=Math.round(.045*sr/hop);
 for(let f=0;f<nf;f++){
  const v=env[f];if(v<pk*.1||v<1.1)continue;let ok=1,s=0,c=0;for(let j=Math.max(0,f-W);j<=Math.min(nf-1,f+W);j++){if(Math.abs(j-f)<=3&&(env[j]>v||(env[j]==v&&j<f)))ok=0;s+=env[j];c++}
  if(!ok||v<s/c*1.45+pk*.045)continue;
  if(on.length&&f-on[on.length-1].f<gapF){if(v>on[on.length-1].w)on.pop();else continue}
  /* pin the attack down to about a millisecond */
  const bl=Math.round(sr*.0012),st=Math.max(0,f*hop-Math.round(.014*sr)),nb=Math.round(.03*sr/bl);let best=-1,bp=Math.max(0,f*hop),pre=1e-7,eb=[];
  for(let k=0;k<nb;k++){let q=0;for(let i=st+k*bl,e=Math.min(x.length,i+bl);i<e;i++)q=Math.max(q,Math.abs(x[i]));eb.push(q)}
  const em=Math.max(...eb);for(let k=0;k<nb;k++){const a=k?Math.max(...eb.slice(Math.max(0,k-3),k)):0,r=(eb[k]-a)/(em+1e-9);if(r>best+.02){best=r;bp=st+k*bl}}
  on.push({f,t:Math.max(0,bp)/sr,w:v,lo:lo[f]});
 }
 return{env,on,lo};
}

/* ---- tempo: which length in bars makes the hits land on the grid ---- */
function gridFit(on,bpm,t0,div){let s=0,c=0,a=0;const q=bpm/60*(div||4);for(const o of on){const p=(o.t-t0)*q*2*Math.PI;s+=o.w*Math.sin(p);c+=o.w*Math.cos(p);a+=o.w}return a?c/a:0}
function acf(env,fps){
 const n=env.length,m=Math.min(n-1,Math.round(fps*9));let N=1;while(N<n+m)N<<=1;let av=0;for(const v of env)av+=v;av/=n;
 const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<n;i++)re[i]=env[i]-av;fft(re,im);for(let i=0;i<N;i++){re[i]=re[i]*re[i]+im[i]*im[i];im[i]=0}ifft(re,im);
 const z=re[0]||1,o=new Float32Array(m);for(let i=0;i<m;i++)o[i]=re[i]/z*n/(n-i);return o;
}
const at=(a,p)=>{const i=Math.floor(p),f=p-i;return i+1<a.length?a[i]*(1-f)+a[i+1]*f:0},atp=(a,p)=>Math.max(at(a,p-1),at(a,p),at(a,p+1));
function tempo(O,F,sr,dur,bd,hint,open){
 const on=O.on,fps=sr/F.hop,ac=acf(O.env,fps),first=on.length?on[0].t:bd.a,cand=[];
 const nE=O.env.length*.8,cp=q=>q<nE?Math.min(1,atp(ac,q)):null,rh=b=>{const q=60/b*fps,a=cp(q)??0,c=cp(2*q)??a,d=cp(4*q)??c;return(a+c+d*1.4)/3.4};
 const pri=b=>-.5*(Math.log2(b/132)/.42)**2*.42;
 const hb=b=>{let s=0;for(const h of[[hint.bpm,.9],[hint.soft,.35]]){if(!h[0])continue;let r=9;for(const m of[1,.5,2])r=Math.min(r,Math.abs(b/(h[0]*m)-1)+(m==1?0:.004));if(r<.006)s=Math.max(s,h[1]);else if(r<.02)s=Math.max(s,h[1]*.6)}return s};
 const put=(bpm,bars,t0,kind,extra,tight)=>{if(bpm<62||bpm>198)return;const gf=gridFit(on,bpm,t0),g8=gridFit(on,bpm,t0,2),tr=gridFit(on,bpm,t0,3);const v=Math.max(gf*.75+g8*.25,tr*.8);cand.push({bpm,bars,t0,kind,tight,gf:v,trip:tr>gf+.15,rh:rh(bpm),s:v*.9+rh(bpm)*.9+pri(bpm)+hb(bpm)+extra})};
 const ends=[[0,dur,0]];if(bd.a>.004)ends.push([bd.a,dur-bd.a,-.04]);if(dur-bd.b>.02)ends.push([0,bd.b,-.1],[bd.a,bd.b-bd.a,-.1]);if(Math.abs(first-bd.a)>.012)ends.push([first,dur-first,-.06]);
 if(!open)for(const[t0,D,pe]of ends)for(const bars of[.5,1,2,3,4,6,8,12,16,32,64]){
  const b=240*bars/D;if(b<62||b>198)continue;const dv=Math.min(Math.abs(b-Math.round(b)),Math.abs(b*2-Math.round(b*2))+.01),tight=.6*b/(D*1000);
  put(b,bars,t0,'len',pe+(dv<tight+.002?.32:dv<.03?.14:dv<.08?.05:0)+(bars==3||bars==6||bars==12?-.22:0)+(bars==.5?-.12:0),t0==0&&D==dur&&dv<tight+.002&&(bars&(bars-1))==0);
 }
 /* free tempo, for recordings that were never cut to length */
 if(dur>2.2||hint.bpm){
  const pk=[];for(let q=Math.floor(60/190*fps);q<Math.ceil(60/66*fps)&&q<ac.length-1;q++)if(ac[q]>ac[q-1]&&ac[q]>=ac[q+1])pk.push([ac[q]+.5*at(ac,2*q)+.5*at(ac,4*q),60*fps/q]);
  pk.sort((a,b)=>b[0]-a[0]);const seeds=pk.slice(0,4).map(p=>p[1]);if(hint.bpm)seeds.push(hint.bpm);
  for(const b0 of seeds)for(const m of[1,2,.5]){let b=b0*m;if(b<66||b>190)continue;let bs=-9,bb=b,t1=first;const w=b0===hint.bpm?.002:.03,sp=Math.min(.0015,.012/Math.max(1,dur));for(let r=-w;r<=w;r+=sp){const q=b*(1+r)/15*2*Math.PI;let S=0,c=0,A=0;for(const o of on){const p=(o.t-first)*q;S+=o.w*Math.sin(p);c+=o.w*Math.cos(p);A+=o.w}const v=Math.hypot(S,c)/A;if(v>bs){bs=v;bb=b*(1+r);t1=first+Math.atan2(S,c)/q}}
   if(Math.abs(bb-Math.round(bb))<.12)bb=Math.round(bb);if(hint.bpm&&Math.abs(bb/hint.bpm-1)<.01)bb=hint.bpm;
   {const q=bb/15*2*Math.PI;let S=0,c=0;for(const o of on){const p=(o.t-first)*q;S+=o.w*Math.sin(p);c+=o.w*Math.cos(p)}t1=first+Math.atan2(S,c)/q}if(t1<-.012)t1+=15/bb;t1=Math.max(0,t1);const D=dur-t1,nb=D*bb/240;let bars=.5;for(const k of[1,2,4,8,16,32,64,128])if(nb>=k-.06)bars=k;put(bb,bars,Math.max(0,t1),'free',-.12)}
 }
 if(!cand.length)return null;
 cand.sort((a,b)=>b.s-a.s);const w=cand[0];w.conf=clamp((w.s-.25)/1.2,0,1);w.n=on.length;w.alt=cand.slice(1,5).map(c=>[+c.bpm.toFixed(2),c.bars,c.kind,+c.s.toFixed(2)]);return w;
}

/* ---- pitch (normalised square difference) ---- */
function pitchTrack(x,sr,a,b,max){
 const W=sr>30000?4096:2048,N=W*2,re=new Float64Array(N),im=new Float64Array(N),out=[],s0=Math.floor(a*sr),s1=Math.min(x.length,Math.floor(b*sr)),span=Math.max(0,s1-s0-W),hop=Math.max(512,Math.floor(span/(max||60)));
 for(let p=s0;p<=Math.max(s0,s1-W*.6);p+=hop){
  let e=0;for(let i=0;i<W;i++){const v=p+i<s1?x[p+i]:0;re[i]=v;im[i]=0;e+=v*v}for(let i=W;i<N;i++)re[i]=im[i]=0;
  if(e<1e-9){if(out.length>400)break;continue}
  const sq=new Float64Array(W+1);for(let i=0;i<W;i++)sq[i+1]=sq[i]+re[i]*re[i];
  fft(re,im);for(let i=0;i<N;i++){re[i]=re[i]*re[i]+im[i]*im[i];im[i]=0}ifft(re,im);
  const mxL=Math.min(W*.7|0,Math.floor(sr/32)),nd=new Float64Array(mxL+1);for(let t=1;t<=mxL;t++){const m=sq[W-t]+sq[W]-sq[t];nd[t]=m>1e-12?2*re[t]/m:0}
  let t=1;while(t<mxL&&nd[t]>0)t++;const pk=[];let mx=0;while(t<mxL){while(t<mxL&&nd[t]<=0)t++;let q=t,v=0;while(t<mxL&&nd[t]>0){if(nd[t]>v){v=nd[t];q=t}t++}if(v>0){pk.push([q,v]);if(v>mx)mx=v}}
  if(!pk.length){out.push({t:p/sr,e,c:0,m:0});continue}
  const h=pk.find(k=>k[1]>=mx*.92)||pk[0],q=h[0],y0=nd[q-1],y1=nd[q],y2=nd[Math.min(mxL,q+1)],dl=(y0-y2)/(2*(y0-2*y1+y2)||1),f=sr/(q+clamp(dl,-1,1));
  out.push({t:p/sr,e,c:h[1],m:f2m(f)});if(!span)break;
 }
 return out;
}

/* ---- harmony: which of the twelve notes the sound holds ---- */
function chroma(x,sr,a,b,max){
 const N=8192,re=new Float64Array(N),im=new Float64Array(N),w=tab(N).w,s0=Math.floor(a*sr),s1=Math.min(x.length,Math.floor(b*sr)),hop=Math.max(2048,Math.floor((s1-s0-N)/(max||80))),pk=[];
 for(let p=s0,z=0;p<=Math.max(s0,s1-N*.5);p+=hop,z++){
  for(let i=0;i<N;i++){re[i]=p+i<s1?x[p+i]*w[i]:0;im[i]=0}fft(re,im);
  const lo=Math.ceil(65*N/sr),hi=Math.floor(2600*N/sr),mg=new Float64Array(hi+3);let mx=0,tot=0;for(let k=lo-2;k<hi+2;k++){mg[k]=Math.hypot(re[k],im[k]);tot+=mg[k];if(mg[k]>mx)mx=mg[k]}
  if(mx<1e-5)continue;let ps=0;
  for(let k=lo;k<hi;k++)if(mg[k]>mx*.06&&mg[k]>mg[k-1]&&mg[k]>=mg[k+1]&&mg[k]>mg[k-2]&&mg[k]>=mg[k+2]){const l0=Math.log(mg[k-1]+1e-12),l1=Math.log(mg[k]+1e-12),l2=Math.log(mg[k+1]+1e-12),d=.5*(l0-l2)/(l0-2*l1+l2);pk.push([f2m((k+clamp(d,-.5,.5))*sr/N),Math.sqrt(mg[k]),p/sr]);ps+=mg[k]}
 }
 if(!pk.length)return null;
 let sx=0,sy=0;for(const[m,v]of pk){const th=2*Math.PI*m;sx+=v*Math.cos(th);sy+=v*Math.sin(th)}let S=0;for(const p of pk)S+=p[1];
 const cents=Math.atan2(sy,sx)/(2*Math.PI),tun=Math.hypot(sx,sy)/S,acc=()=>new Float64Array(12),all=acc(),T=b-a,seg=[acc(),acc(),acc(),acc()];
 for(const[m,v,t]of pk){const sg=seg[clamp(Math.floor((t-a)/T*4),0,3)];for(const[h,wt]of[[0,1],[12,.5],[19.02,.3],[24,.2],[27.86,.1]]){const q=m-cents-h;if(q<36)break;const pc=((Math.round(q)%12)+12)%12;all[pc]+=v*wt;sg[pc]+=v*wt}}
 const nrm=c=>{let m=0;for(const v of c)m+=v;return Array.from(c,v=>m?v/m:0)},c=nrm(all),sn=seg.map(nrm);
 let st=1;for(let i=0;i<4;i++)for(let j=0;j<i;j++){let d=0,p=0,q=0;for(let k=0;k<12;k++){d+=sn[i][k]*sn[j][k];p+=sn[i][k]**2;q+=sn[j][k]**2}if(p&&q)st=Math.min(st,d/Math.sqrt(p*q))}
 return{c,cents:cents*100,tun,still:st,...keyOf(c)};
}
const KP={maj:[6.6,1.6,3.6,1.9,4.7,4.1,1.9,5.3,1.9,3.7,1.8,3.2],min:[6.8,1.9,3.5,5.4,1.9,3.9,1.8,5.1,3.6,1.9,3.8,2.2]};
function keyOf(c){
 const r=[];for(const md of['min','maj'])for(let k=0;k<12;k++){const p=KP[md];let mx=0,mp=0;for(let i=0;i<12;i++){mx+=c[i];mp+=p[i]}mx/=12;mp/=12;let a=0,b=0,d=0;for(let i=0;i<12;i++){const u=c[(i+k)%12]-mx,v=p[i]-mp;a+=u*v;b+=u*u;d+=v*v}r.push([b?a/Math.sqrt(b*d):0,k,md])}
 r.sort((a,b)=>b[0]-a[0]);return{key:r[0][1],kmode:r[0][2],kconf:r[0][0],kgap:r[0][0]-r[1][0]};
}

/* ---- perceived level: loudest 300 ms after ear-weighting ---- */
function loud(x,sr){
 const bq=(x,b,a)=>{let x1=0,x2=0,y1=0,y2=0;const o=new Float32Array(x.length);for(let i=0;i<x.length;i++){const y=b[0]*x[i]+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2;x2=x1;x1=x[i];y2=y1;y1=y;o[i]=y}return o};
 let K=Math.tan(Math.PI*1681.97/sr),Q=.7072;const V=10**.2,Vb=V**.4997,a0=1+K/Q+K*K;let y=bq(x,[(V+Vb*K/Q+K*K)/a0,2*(K*K-V)/a0,(V-Vb*K/Q+K*K)/a0],[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0]);
 K=Math.tan(Math.PI*38.135/sr);Q=.5003;const d=1+K/Q+K*K;y=bq(y,[1,-2,1],[1,2*(K*K-1)/d,(1-K/Q+K*K)/d]);
 const w=Math.floor(.3*sr);let s=0,m=0;for(let i=0;i<y.length;i++){s+=y[i]*y[i];if(i>=w)s-=y[i-w]*y[i-w];if(s>m)m=s}return 10*Math.log10(m/w+1e-12);
}

/* ---- names ---- */
const NN={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const pcOf=(l,a)=>(NN[l.toLowerCase()]+(/[#♯s]/.test(a||'')?1:/[b♭]/.test(a||'')?-1:0)+12)%12;
const RX=[
 ['vox',/vocals?|vox|voices?|acc?app?ell?as?|phrase|spoken|speech|chant|ad ?libs?|singing|singer|shout/],['riser',/reversed?|rev|rolls?|fills?|risers?|rises?|up ?lifters?|build ?ups?|up ?sweeps?|sweeps? ?up/],
 ['impact',/impacts?|down ?lifters?|downers?|booms?|sub ?drops?|down ?sweeps?|sweeps? ?down|falls?/],['ride',/rides?/],['crash',/crash(es)?|cymbals?|splash|china|cym/],
 ['ohat',/open ?(hi)? ?hats?|ohh?|hh ?o(pen)?|hats? ?open|opn|hat ?o/],['hat',/closed? ?(hi)? ?hats?|chh?|hh|hi ?hats?|hats?/],['clap',/claps?|clp|cp|snares?|snr|sd|sn|snaps?/],['kick',/kicks?|bd|bass ?drums?|kik|kck/],
 ['perc',/perc(ussions?)?|toms?|congas?|bongos?|shakers?|tamb(ourines?)?|rim(shots?)?|claves?|cow ?bells?|wood ?blocks?|tablas?|djembe|maracas?|triangles?|cabasa|agogo|guiro|timbales?/],
 ['stab',/stabs?|chords?|hoovers?/],['bass',/bass(es)?|subs?|808s?|reese/],['tex',/atmos?(phere)?s?|ambien(t|ce)|textures?|drones?|noises?|field|vinyl|rain|ocean|waves|backgrounds?|bed/],
 ['inst',/leads?|plucks?|synths?|keys|pianos?|organs?|strings?|pads?|bells?|rhodes|wurli|marimba|vibes|harp|violin|cello|sax|trumpet|guitars?|acid|flutes?|brass|saw|arps?|melod(y|ic|ies)|riffs?/]];
function names(name,path){
 const cut=s=>s.replace(/\.[a-z0-9]{2,4}$/i,'').replace(/([a-z])([A-Z][a-z])/g,'$1 $2').replace(/([A-Za-z]{3,})(\d)/g,'$1 $2'),raw=cut(name),o={};
 const tok=s=>' '+cut(s).toLowerCase().replace(/[^a-z0-9#♯♭.']+/g,' ')+' ',hit=(s,r)=>{const m=new RegExp('(?:^|[^a-z])(?:'+r.source+')(?=[^a-z]|$)').exec(s);return m?m.index:-1};
 const nm=tok(name),pt=tok((path||'').split('/').slice(-3).join(' ')),lp=/loops?|breaks?( ?beats?)?|grooves?|beats?(?! ?mach)/;
 const roles=s=>{const r=RX.map(([k,x])=>[k,hit(s,x)]).filter(q=>q[1]>=0);return r.map(q=>q[0])};
 o.role=roles(nm);o.dir=roles(pt);o.loop=hit(nm,lp)>=0;o.dirLoop=hit(pt,lp)>=0;o.shot=/one ?shots?|hits?\b|single/.test(nm+pt);o.tune=/melod|riffs?|arps?|acid ?line|sequence/.test(nm);o.drum=/drums?|top|break|beat|percussion/.test(nm);
 let m=/(\d{2,3}(?:\.\d+)?)[\s_-]*bpm|bpm[\s_-]*(\d{2,3}(?:\.\d+)?)/i.exec(name)||/(\d{2,3}(?:\.\d+)?)[\s_-]*bpm/i.exec(path||'');if(m){const b=+(m[1]||m[2]);if(b>=50&&b<=220)o.bpm=b}
 if(!o.bpm){m=(' '+raw+' ').match(/(?<![\d.])(\d{2,3})(?![\d.])/g);if(m)for(const v of m)if(+v>=70&&+v<=190)o.soft=+v}
 const T=' '+raw.replace(/[_\-.()[\],]+/g,' ')+' ';
 if(m=/ ([A-Ga-g])([#♯♭bs]?) ?(minor|major|min|maj|Min|Maj|Minor|Major|MIN|MAJ|m|M) /.exec(T)){o.pc=pcOf(m[1],m[2]);o.kmode=/^(min|m$)/.test(m[3]=='M'?'x':m[3].toLowerCase())?'min':'maj';if(m[1]=='a'&&!m[2]&&m[3]=='m')delete o.pc}
 else if(m=/ ([A-Ga-g])([#♯♭bs]?)(-?\d) /.exec(T)){o.pc=pcOf(m[1],m[2]);o.oct=+m[3];o.lab=m[1].toUpperCase()+m[2]+m[3]}
 else if(m=/ ([A-G])([#♯♭b]) /.exec(T))o.pc=pcOf(m[1],m[2]);
 else if(m=/(?:\d{2,3}(?: ?bpm)? ([A-G]) | ([A-G])(?: \d{2,3}(?: ?bpm)?)? $)/i.exec(T)){const l=m[1]||m[2];if(l==l.toUpperCase())o.pc=pcOf(l)}
 /* an instrument sampled note by note shares a stem once the note name is taken out */
 o.stem=raw.replace(/(^|[\s_\-.])[A-Ga-g][#♯♭bs]?-?\d(?=$|[\s_\-.])/,'$1*').replace(/(^|[\s_\-.])(v|vel|rr|vl)\d+(?=$|[\s_\-.])/gi,'').toLowerCase();if(!o.stem.includes('*'))o.stem='';
 return o;
}

/* ---- one summary per sound ---- */
function features(x,sr){
 const hop=256,F=frames(x,sr,hop),O=onsets(F,x,sr),D=x.length/sr,{E,Ce,Fl,nf,K,tot}=F;
 const e=rmsBlocks(x,Math.round(sr*.004)),ne=e.length;let pk=0,ip=0;const sm=new Float32Array(ne);for(let i=0;i<ne;i++){sm[i]=Math.max(e[i],(sm[i-1]||0)*.82);if(e[i]>pk){pk=e[i];ip=i}}
 const dec=d=>{const th=pk*10**(d/20);let j=ne-1;while(j>ip&&e[j]<th)j--;return(j-ip+1)*.004},att=()=>{let i=ip;while(i>0&&e[i]>pk*.1)i--;return(ip-i)*.004};
 let sE=0,tE=0;for(let i=0;i<ne;i++){const p=e[i]*e[i];sE+=p;tE+=p*i}
 let cs=0,fs=0,ws=0,c0=0,w0=0,c1=0,w1=0,zc=0;for(let f=0;f<nf;f++){cs+=Ce[f]*E[f];fs+=Math.log(Fl[f]+1e-6)*Math.sqrt(E[f]);ws+=Math.sqrt(E[f]);if(f*hop<sr*.03){c0+=Ce[f]*E[f];w0+=E[f]}if(f*hop>D*sr*.5){c1+=Ce[f]*E[f];w1+=E[f]}}
 let S=0;for(let f=0;f<nf;f++)S+=E[f];for(let i=1;i<x.length;i++)if(x[i]*x[i-1]<0)zc++;
 let ts=0;for(let b=0;b<K;b++)ts+=tot[b];const bd=(a,b)=>{let s=0;for(let k=0;k<K;k++)if(BE[k]>=a&&BE[k]<b)s+=tot[k];return 10*Math.log10(s/ts+1e-6)};
 const P=pitchTrack(x,sr,Math.min(.03,D*.1),D,60),v=P.filter(p=>p.c>.8),em=Math.max(1e-12,...P.map(p=>p.e)),vs=v.filter(p=>p.e>em*.003);let wv=0,wt=0;for(const p of P)wt+=Math.sqrt(p.e);for(const p of v)wv+=Math.sqrt(p.e);
 const mm=med(vs.map(p=>p.m)),near=vs.filter(p=>Math.abs(p.m-mm)<.6).length/Math.max(1,vs.length),qs=vs.map(p=>p.m).sort((a,b)=>a-b),spread=qs.length>3?qs[Math.floor(qs.length*.85)]-qs[Math.floor(qs.length*.15)]:0;
 let mv=0;for(let i=1;i<vs.length;i++)mv+=Math.min(3,Math.abs(vs[i].m-vs[i-1].m));mv/=Math.max(1,vs.length-1);
 let cv=0,cw=0,cm=S?cs/S:1000;for(let f=0;f<nf;f++){const w=Math.sqrt(E[f]);cv+=w*Math.log2((Ce[f]+50)/(cm+50))**2;cw+=w}
 let half=0,loA=0,loB=0;for(let i=0;i<ne;i++)if(e[i]>pk*.35)half++;
 return{F,O,P,voiced:vs,f:{dur:D,att:att(),d10:dec(-10),d20:dec(-20),d40:dec(-40),tc:sE?tE/sE/ne:0,cen:cm,cen0:w0?c0/w0:cm,cen1:w1?c1/w1:cm,flat:ws?fs/ws:0,zcr:zc/x.length*sr/2,sub:bd(0,130),low:bd(130,340),lm:bd(340,880),mid:bd(880,2200),pre:bd(2200,5500),hi:bd(5500,20000),pc:wt?wv/wt:0,pm:mm,pn:near,ps:spread,pv:mv,no:O.on.length,cv:Math.sqrt(cv/(cw||1)),fill:half/ne}};
}
const FN=['dur','att','d10','d20','d40','tc','cen','cen0','cen1','flat','zcr','sub','low','lm','mid','pre','hi','pc','pm','pn','ps','pv','no','cv','fill'];
const LOGF={dur:1,att:1,d10:1,d20:1,d40:1,cen:1,cen0:1,cen1:1,zcr:1,no:1};
const vec=f=>FN.map(k=>{const v=LOGF[k]?Math.log2(f[k]+.002):f[k];return Number.isFinite(v)?v:0});
return{fft,ifft,tab,clamp,db,med,f2m,mono,rmsBlocks,tags,decodeAIFF,sinc,clean,declip,bounds,frames,onsets,gridFit,tempo,pitchTrack,chroma,keyOf,loud,names,features,FN,vec,pcOf,acf};
}
