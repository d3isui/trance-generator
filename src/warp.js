/* ---- retiming, retuning and tidying: turns a raw recording into something that sits in the track ---- */
function makeWarp(D){
const{clamp}=D;
const peak=x=>{let m=0;for(const c of x)for(const v of c){const a=v<0?-v:v;if(a>m)m=a}return m};
/* waveform-similarity stretch of one hit's tail; the attack itself is copied untouched */
function hitStretch(src,mid,i0,i1,len,sr,out,o0,atk){
 const n=i1-i0,L=out[0].length,fi=Math.min(48,n>>2),W=1024,H=W/2;if(n<8||len<8)return;
 const put=(c,o,v)=>{const k=((o0+o)%L+L)%L;out[c][k]+=v};
 const fo=Math.min(Math.round(sr*.004),len>>2),env=o=>(o<fi?o/fi:1)*(o>len-fo?Math.max(0,(len-o)/fo):1);
 if(len<=n*1.004||n<W*2.5){const m=Math.min(n,len),fe=len>m?Math.min(Math.round(sr*.006),m>>2):0;for(let c=0;c<src.length;c++)for(let o=0;o<m;o++)put(c,o,src[c][i0+o]*env(o)*(fe&&o>m-fe?(m-o)/fe:1));return}
 const A=Math.min(atk,n>>1),S=Math.round(sr*.007);let prev=i0+A-H;
 for(let c=0;c<src.length;c++)for(let o=0;o<A;o++)put(c,o,src[c][i0+o]*env(o));
 const w=D.tab(W).w,rest=len-A,rs=n-A;
 for(let c=0;c<src.length;c++)for(let j=0;j<H&&A+j<len;j++)put(c,A+j,src[c][Math.min(i1-1,i0+A+j)]*(1-w[j])*env(A+j));
 let cont=i0+A;
 for(let p=0;p<rest;p+=H){
  const t=i0+A+Math.round(p*(rs-W)/Math.max(1,rest-W*.5)),nat=cont;let b=t,bs=-2;
  for(let d=-S;d<=S;d+=2){const q=t+d;if(q<i0+(A>>1)||q+W>i1)continue;let x=0,y=0,z=0;for(let j=0;j<H;j+=4){const u=mid[nat+j]||0,v=mid[q+j];x+=u*v;y+=u*u;z+=v*v}const r=x/Math.sqrt(y*z+1e-9);if(r>bs){bs=r;b=q}}
  b=clamp(b,i0,Math.max(i0,i1-W));
  for(let c=0;c<src.length;c++)for(let j=0;j<W&&A+p+j<len;j++)put(c,A+p+j,(src[c][b+j]||0)*w[j]*env(A+p+j));
  cont=b+H;
 }
}
/* how to count a loop against the track: its own tempo, half or double, whichever needs least bending */
function fitTempo(bpm,bars,target){let m=1,b=9;for(const k of[1,.5,2]){const e=Math.abs(Math.log(target/(bpm*k)))+(k==1?0:.05);if(e<b){b=e;m=k}}let ob=bars*m,src=1;const p2=2**Math.floor(Math.log2(ob+.01));if(p2<ob-.01){src=p2/ob;ob=p2}return{mult:m,ratio:bpm*m/target,bars:ob,use:src}}
/* drum loops: cut at every hit, put each hit on the track's grid, keep the swing, keep the pitch */
function drums(chs,sr,o,target){
 const f=fitTempo(o.bpm,o.bars,target),s16=15/(o.bpm*f.mult),t16=15/target,rep=f.bars<1?Math.round(1/f.bars):1,L=Math.round(f.bars*240/target*sr),srcEnd=Math.min(chs[0].length,Math.round(f.bars*16*s16*sr)),out=chs.map(()=>new Float32Array(L)),mid=D.mono(chs);
 let on=(o.on||[]).filter(t=>t*sr<srcEnd-sr*.012);if(!on.length||on[0]>.02)on=[0,...on];
 const pos=on.map(t=>t/s16),odd=pos.map((p,i)=>[p,Math.round(p)]).filter(q=>q[1]&1&&Math.abs(q[0]-q[1])<.42).map(q=>q[0]-q[1]),sw=o.trip?0:clamp(D.med(odd),0,.36),dev=[];
 const tp=pos.map((p,i)=>{if(i==0&&on[0]==0&&!(o.on&&o.on[0]<.02))return 0;if(o.trip)return p;const q=Math.round(p),b=q+(q&1?sw:0),d=p-b;dev.push(Math.abs(d)*s16*1000);return Math.abs(d)<.3?b+d*.3:p});
 const rot=o.rot||0,atk=Math.round(sr*.035);
 for(let i=0;i<on.length;i++){const a=Math.max(0,Math.round(on[i]*sr)-(i||on[0]>0?24:0)),b=i+1<on.length?Math.round(on[i+1]*sr)-24:srcEnd,p0=tp[i],p1=i+1<on.length?tp[i+1]:f.bars*16+tp[0];hitStretch(chs,mid,a,b,Math.max(16,Math.round((p1-p0)*t16*sr)),sr,out,Math.round((p0+rot)*t16*sr)-(a?24:0),atk)}
 let r=out;if(rep>1)r=out.map(c=>{const y=new Float32Array(L*rep);for(let k=0;k<rep;k++)y.set(c,k*L);return y});
 return{chs:r,bars:f.bars*rep,ratio:f.ratio,mult:f.mult,swing:sw,loose:D.med(dev)};
}
/* phase-locked vocoder: longer or shorter without changing pitch; circular for loops, attacks kept crisp */
function stretch(chs,sr,outLen,circ,on){
 const N=4096,H=N/4,h2=N/2,n=chs[0].length,w=D.tab(N).w,st=chs.length>1,X=circ?1024:0,T=outLen+X,out=chs.map(()=>new Float32Array(T+N*2)),ratio=outLen/n;
 const g=(c,i)=>circ?c[((i%n)+n)%n]:i>=0&&i<n?c[i]:0,ar=new Float64Array(N),ai=new Float64Array(N),br=new Float64Array(N),bi=new Float64Array(N),Sr=new Float64Array(h2+1),Si=new Float64Array(h2+1),Mr=new Float64Array(h2+1),Mi=new Float64Array(h2+1),mg=new Float64Array(h2+3);
 const ons=on||[];let first=true;
 for(let k=circ?-3:0;k*H<T+h2;k++){
  const c=Math.round(k*H/ratio),s=c-h2,hit=ons.some(t=>{let d=t*sr-c;if(circ){if(d>n/2)d-=n;if(d<-n/2)d+=n}return d>-H*.5/ratio&&d<=H*.5/ratio});
  for(let i=0;i<N;i++){ar[i]=g(chs[0],s+i)*w[i];ai[i]=st?g(chs[1],s+i)*w[i]:0;br[i]=g(chs[0],s-H+i)*w[i];bi[i]=st?g(chs[1],s-H+i)*w[i]:0}
  D.fft(ar,ai);D.fft(br,bi);
  const mix=(xr,xi,j)=>{const q=(N-j)&(N-1),lr=(xr[j]+xr[q])/2,li=(xi[j]-xi[q])/2,rr=(xi[j]+xi[q])/2,ri=(xr[q]-xr[j])/2;return[lr+rr,li+ri]};
  for(let j=0;j<=h2;j++){const m=mix(ar,ai,j);Mr[j]=m[0];Mi[j]=m[1];mg[j]=m[0]*m[0]+m[1]*m[1]}
  const pk=[];for(let j=2;j<h2-2;j++)if(mg[j]>mg[j-1]&&mg[j]>=mg[j+1]&&mg[j]>mg[j-2]&&mg[j]>=mg[j+2])pk.push(j);if(!pk.length)pk.push(2);
  for(let q=0;q<pk.length;q++){
   const p=pk[q],lo=q?((pk[q-1]+p)>>1)+1:0,hi=q+1<pk.length?(p+pk[q+1])>>1:h2;let cr=1,ci=0;
   if(!first&&!hit){const b=mix(br,bi,p),bm=Math.hypot(b[0],b[1]),sm=Math.hypot(Sr[p],Si[p]);if(bm>1e-9&&sm>1e-9){const ur=Sr[p]/sm,ui=Si[p]/sm,vr=b[0]/bm,vi=-b[1]/bm;cr=ur*vr-ui*vi;ci=ur*vi+ui*vr}}
   for(let j=lo;j<=hi;j++){
    const z=(N-j)&(N-1),xr=ar[j],xi=ai[j],yr=ar[z],yi=ai[z];
    const a=Mr[j],b=Mi[j];Sr[j]=a*cr-b*ci;Si[j]=a*ci+b*cr;
    const lr=(xr+yr)/2,li=(xi-yi)/2,rr=(xi+yi)/2,ri=(yr-xr)/2,Lr=lr*cr-li*ci,Li=lr*ci+li*cr,Rr=rr*cr-ri*ci,Ri=rr*ci+ri*cr;
    br[j]=Lr-Ri;bi[j]=Li+Rr;if(z!=j){br[z]=Lr+Ri;bi[z]=-Li+Rr}
   }
  }
  first=false;D.ifft(br,bi);const o0=k*H-h2;for(let i=0;i<N;i++){const o=o0+i;if(o<0||o>=T)continue;const v=w[i]*2/3;out[0][o]+=br[i]*v;if(st)out[1][o]+=bi[i]*v}
 }
 return out.map(y=>{const r=y.slice(0,outLen);if(X)for(let i=0;i<X;i++){const u=i/X;r[i]=y[i]*u+y[outLen+i]*(1-u)}return r});
}
function toLen(x,len,circ){if(x.length==len)return x;if(circ){const P=64,y=new Float32Array(x.length+2*P);y.set(x,P);y.set(x.subarray(0,P),x.length+P);y.set(x.subarray(x.length-P),0);const r=len/x.length,z=D.sinc(y,r),a=Math.round(P*r),o=new Float32Array(len);o.set(z.subarray(a,Math.min(z.length,a+len)));return o}const z=D.sinc(x,len/x.length),o=new Float32Array(len);o.set(z.subarray(0,len));return o}
/* change length and key together */
function bend(chs,sr,outLen,semi,circ,on){
 const n=chs[0].length,k=2**(semi/12),mid=Math.round(outLen*k);
 if(Math.abs(Math.log(mid/n))<.0035)return chs.map(c=>toLen(c,outLen,circ));
 return stretch(chs,sr,mid,circ,on).map(c=>Math.abs(semi)<1e-3?c:toLen(c,outLen,circ));
}
function expand(chs,sr,fl){const m=D.mono(chs),h=Math.round(sr*.01),e=D.rmsBlocks(m,h),pk=Math.max(...e),th=pk*10**(fl/20)*2.4;let g=1;for(let b=0;b<e.length;b++){const t=e[b]>=th?1:Math.max(.06,(e[b]/th)**2),g0=g;g=t>g?t:g+(t-g)*.12;for(const c of chs)for(let i=b*h,z=Math.min(c.length,i+h),s=i;i<z;i++)c[i]*=g0+(g-g0)*(i-s)/h}}
function fades(chs,a,b){for(const c of chs){const n=c.length;for(let i=0;i<a&&i<n;i++)c[i]*=i/a;for(let i=0;i<b&&i<n;i++)c[n-1-i]*=i/b}}
/* one job per sample per track */
/* ---- shaping: the listener's own settings, or the small changes each track makes ---- */
function biq(x,b0,b1,b2,a0,a1,a2,circ){ b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0;let p=0,q=0,u=0,v=0;const n=x.length,o=new Float32Array(n),run=(a,w)=>{for(let i=a;i<n;i++){const s=x[i],y=b0*s+b1*p+b2*q-a1*u-a2*v;q=p;p=s;v=u;u=y;if(w)o[i]=y}};if(circ)run(Math.max(0,n-8192),false);run(0,true);return o}
const filt=(x,sr,type,f,g,circ)=>{const w=2*Math.PI*Math.min(f,sr*.45)/sr,c=Math.cos(w),al=Math.sin(w)/1.414;if(type=='lp')return biq(x,(1-c)/2,1-c,(1-c)/2,1+al,-2*c,1-al,circ);if(type=='hp')return biq(x,(1+c)/2,-1-c,(1+c)/2,1+al,-2*c,1-al,circ);
 const A=10**(g/40),k=2*Math.sqrt(A)*al;return biq(x,A*((A+1)+(A-1)*c+k),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-k),(A+1)-(A-1)*c+k,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-k,circ)};
function shape(x,sr,w,role,bars){
 const circ=!!bars,drum=/kick|clap|hat|ride|perc|crash|riser|impact/.test(role),low=role=='kick'||role=='bass',l0=D.loud(D.mono(x),sr);let pk0=peak(x);
 if(w.rev&&!low){if(!circ&&drum){const m=Math.min(x[0].length,Math.round(sr*(role=='crash'?.9:.24)));x=x.map(c=>c.slice(0,m))}x=x.map(c=>c.slice().reverse())}
 if(w.crush){const st=2**(15-11*w.crush),h=1/(1+w.crush**1.6*11);x=x.map(c=>{const y=new Float32Array(c.length);let p=1,v=0;for(let i=0;i<c.length;i++){p+=h;if(p>=1){p-=1;v=Math.round(c[i]*st)/st}y[i]=v}return y})}
 if(w.drv){const k=1+w.drv**2*22,b=.06*w.drv,p=peak(x)||1,t=Math.tanh(k*b);x=x.map(c=>{const y=c.map(v=>Math.tanh(k*(v/p+b))-t);return low?y:filt(y,sr,'hp',28,0,circ)})}
 if(w.tone<0)x=x.map(c=>filt(c,sr,'lp',15500*2**(w.tone*5.4),0,circ));else if(w.tone>0)x=x.map(c=>{const y=filt(c,sr,'hs',2600,10*w.tone,circ);return low?y:filt(y,sr,'hp',50*2**(w.tone*2.8),0,circ)});
 const n=x[0].length;
 if(w.len<1){if(circ){const s=n/(bars*16),on=.12+.88*w.len;for(const c of x)for(let i=0;i<n;i++){const u=(i%s)/s;if(u>on)c[i]*=Math.max(0,1-(u-on)/Math.min(.12,1-on+.01))}}
  else if(role=='inst'||role=='bass'||role=='stab'){const t=.045*2**(w.len*5.6)*sr;for(const c of x)for(let i=0;i<n;i++)c[i]*=Math.exp(-i/t)}
  else{const L=Math.max(sr*.012,n*w.len),a=L*.45;x=x.map(c=>{const y=c.slice(0,Math.ceil(L));for(let i=Math.floor(a);i<y.length;i++)y[i]*=(1-(i-a)/(L-a))**1.6;return y})}}
 if(w.att&&!circ){const a=Math.min(x[0].length*.6,sr*(drum?.06*w.att:.7*w.att**1.7));for(const c of x)for(let i=0;i<a;i++)c[i]*=(i/a)**1.4}
 /* a shaped sound sits exactly as loud as the original did */
 const l1=D.loud(D.mono(x),sr),g=clamp(10**((l0-l1)/20),.12,drum?1.7:3),p=peak(x)*g,m=p>pk0*1.35?pk0*1.35/p:1;for(const c of x)for(let i=0;i<c.length;i++)c[i]*=g*m;
 return x;
}
const shaped=w=>w&&(w.crush||w.drv||w.tone||w.len<1||w.att||w.rev);
function prepare(j){
 const w=j.tw||{},P=w.p||0;let r=null;
 /* pitching a hit or a beat moves it like a record; the beat is then put back in time */
 if(P&&j.role=='dloop'){const k=2**(P/12);j={...j,chs:j.chs.map(c=>D.sinc(c,1/k)),an:{...j.an,crop:j.an.crop.map(q=>q/k),on:(j.an.on||[]).map(q=>q/k),bpm:j.an.bpm*k}}}
 r=prepare0(j);if(!r)return r;
 if(P&&!/dloop|mloop|vox|inst|bass|tex/.test(j.role))r.chs=r.chs.map(c=>D.sinc(c,2**(-P/12)));
 return r;
}
function prepare0(j){
 const sw=j.tw,fin=r=>{if(r&&shaped(sw))r.chs=shape(r.chs,r.sr,sw,j.role,r.bars);return r};
 const sr=j.sr,o=j.an,C=D.clean(j.chs),fx=o.fix||[];let a=Math.floor(o.crop[0]*sr),b=Math.ceil(o.crop[1]*sr);
 let x=C.chs.map(c=>c.slice(a,b));if(!x[0].length)return null;const g=.891/(o.pk||1);for(const c of x)for(let i=0;i<c.length;i++)c[i]*=g;
 const tonal=/inst|vox|mloop|tex|stab|bass/.test(j.role);if(tonal&&fx.includes('clip')){D.declip(x,peak(x));const p=peak(x);if(p>1)for(const c of x)for(let i=0;i<c.length;i++)c[i]/=p}
 if(fx.includes('noise')&&/vox|inst|stab|bass/.test(j.role))expand(x,sr,-40);
 if(j.role=='dloop'&&o.bpm&&o.on&&o.on.length){const n=Math.round(o.bars*240/o.bpm*sr);if(x[0].length<n)x=x.map(c=>{const y=new Float32Array(n);y.set(c);return y});const r=drums(x,sr,o,j.bpm);return fin({...r,sr})}
 if((j.role=='mloop'||j.role=='tex'&&j.tight||j.role=='dloop')&&o.bpm){
  const f=fitTempo(o.bpm,o.bars,j.bpm),n=Math.round(o.bars*f.use*240/o.bpm*sr);x=x.map(c=>{const y=new Float32Array(n);y.set(c.subarray(0,n));return y});if(o.crop[1]-o.crop[0]<o.bars*240/o.bpm-.003){const q=Math.min(n,Math.round((o.crop[1]-o.crop[0])*sr)),h=Math.round(sr*.004);for(const c of x)for(let i=0;i<h;i++)c[q-1-i]*=i/h}
  let z=bend(x,sr,Math.round(f.bars*240/j.bpm*sr),j.semi||0,true,(o.on||[]).filter(t=>t*sr<n)),bars=f.bars;if(o.rot){const k=Math.round(o.rot*15/j.bpm*sr);z=z.map(c=>{const L=c.length,y=new Float32Array(L);y.set(c.subarray(0,L-k),k);y.set(c.subarray(L-k),0);return y})}while(bars<1){z=z.map(c=>{const y=new Float32Array(c.length*2);y.set(c);y.set(c,c.length);return y});bars*=2}
  return fin({chs:z,bars,ratio:f.ratio,mult:f.mult,sr});
 }
 if(j.role=='vox'){fades(x,Math.round(sr*.002),Math.round(sr*.02));const r=j.ratio||1;if(Math.abs(r-1)>.004||j.semi)x=bend(x,sr,Math.round(x[0].length*r),j.semi||0,false,o.on);return fin({chs:x,sr,ratio:r})}
 if(j.role=='tex'){const n=x[0].length,X=Math.min(n>>1,Math.round(sr*Math.min(2.5,n/sr*.3))),L=n-X;x=x.map(c=>{const y=c.slice(0,L);for(let i=0;i<X;i++){const u=i/X;y[i]=c[i]*Math.sin(u*Math.PI/2)+c[L+i]*Math.cos(u*Math.PI/2)}return y});if(shaped(sw)){/* a bed loops from end to start */x=shape(x,sr,{...sw,len:1,att:0},j.role,1)}return{chs:x,sr}}
 if(shaped(sw))x=shape(x,sr,sw,j.role,0);
 let hold=null;if(o.hold&&!(sw&&(sw.len<1||sw.rev))&&o.hold[1]*sr<x[0].length){const p=Math.round(o.hold[0]*sr),q=Math.round(o.hold[1]*sr),xf=o.hold[2]||0,W=Math.min(p,q-p,Math.round(sr*(xf||.03)));for(const c of x)for(let i=0;i<W;i++){const u=i/W,a=xf?Math.cos(u*Math.PI/2):1-u,b=xf?Math.sin(u*Math.PI/2):u;c[q-W+i]=c[q-W+i]*a+c[p-W+i]*b}hold=[p/sr,q/sr]}
 fades(x,24,Math.min(x[0].length>>2,Math.round(sr*.008)));return{chs:x,sr,hold};
}
return{drums,stretch,bend,fitTempo,prepare,toLen,expand};
}
