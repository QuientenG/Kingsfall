// Characters: skinned models posed by a small solver (spine + two-bone arms and legs), plus gaits and poses.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),D=Math.PI/180;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const e_=new THREE.Euler(),m_=new THREE.Matrix4(),a_=V(),b_=V(),c_=V();
const eul=(q,x,y,z)=>q.setFromEuler(e_.set(x*D,y*D,z*D,'YXZ'));
function basis(q,x,y){ // orthonormal frame from a main axis x and a helper y
  a_.copy(x).normalize();c_.crossVectors(a_,y).normalize();b_.crossVectors(c_,a_);m_.makeBasis(a_,b_,c_);return q.setFromRotationMatrix(m_)}
// ---------- geometry decoding
const raw=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
export function decode(d){
  const g=new THREE.BufferGeometry(),q=raw(d.p,Uint16Array),p=new Float32Array(q.length),s=d.hi.map((h,i)=>(h-d.lo[i])/65535);
  for(let i=0;i<q.length;i++)p[i]=q[i]*s[i%3]+d.lo[i%3];g.setAttribute('position',new THREE.BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(raw(d.n,Int8Array),x=>x/127),3));
  if(d.uv)g.setAttribute('uv',d.nv?new THREE.BufferAttribute(raw(d.uv,Uint16Array),2,true):new THREE.BufferAttribute(raw(d.uv,Float32Array),2));
  if(d.si){g.setAttribute('skinIndex',new THREE.BufferAttribute(raw(d.si,Uint8Array),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(raw(d.sw,Uint8Array),4,true))}
  g.setIndex(new THREE.BufferAttribute(raw(d.ix,d.big?Uint32Array:Uint16Array),1));return g}
// ---------- rig
class Rig{
  constructor(data,geo,mat){
    this.h={};this.b={};this.q={};this.w={};this.order=[];const list=[];
    for(const o of data.bones){const b=new THREE.Bone();b.name=o.n;this.h[o.n]=V(...o.h);this.b[o.n]=b;this.q[o.n]=new THREE.Quaternion();this.w[o.n]=V(...o.h);this.order.push([o.n,o.p]);list.push(b);
      if(o.p){b.position.copy(this.h[o.n]).sub(this.h[o.p]);this.b[o.p].add(b)}else{b.position.copy(this.h[o.n]);this.root=b}}
    this.mesh=new THREE.SkinnedMesh(geo,mat);this.mesh.add(this.root);this.mesh.updateMatrixWorld(true);this.mesh.bind(new THREE.Skeleton(list));
    this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false}
  at(n,p){return this.w[n].copy(this.h[n]).sub(this.h[p]).applyQuaternion(this.q[p]).add(this.w[p])}
  apply(){for(const [n,p] of this.order){const b=this.b[n];if(p)b.quaternion.copy(this.q[p]).invert().multiply(this.q[n]);else b.quaternion.copy(this.q[n])}}
}
// ---------- human pose vector
const F=['pel',3,'pelR',3,'sp',3,'hd',3,'hR',3,'wR',3,'hL',3,'wL',3,'two',1,'gd',1,'fL',3,'fR',3,'tL',1,'tR',1,'cape',1],O={};{let i=0;for(let k=0;k<F.length;k+=2){O[F[k]]=[i,F[k+1]];i+=F[k+1]}O.n=i}
export function pose(o,base){const p=base?Float32Array.from(base):new Float32Array(O.n);for(const k in o){const [i,n]=O[k];if(n===1)p[i]=o[k];else p.set(o[k],i)}return p}
const BASE=pose({hR:[-.33,.02,.2],wR:[0,1,.08],hL:[.24,.04,.28],wL:[0,1,.06],fL:[.15,.075,.07],fR:[-.16,.075,-.08],gd:-.13});
const IDLE={
  p:pose({hR:[-.34,.02,.2],wR:[.02,1,.05],hL:[.2,.05,.31],wL:[-.05,1,.05]},BASE),
  n:pose({hR:[-.33,.0,.2],wR:[-.08,1,.22],hL:[.2,.1,.27],wL:[0,1,0],fL:[.40,.30,.16],fR:[-.40,.30,.16],tL:-8,tR:-8},BASE),
  b:pose({hR:[-.36,.06,.22],wR:[0,1,.03],hL:[.20,.02,.27],wL:[-.6,.5,.6]},BASE),
  q:pose({hR:[-.36,-.17,.15],wR:[-.16,-.62,.76],hL:[.36,-.17,.15],wL:[.16,-.62,.76],fL:[.12,.07,.12],fR:[-.13,.07,-.08],pelR:[0,-6,0],hd:[0,6,0]},BASE),
  k:pose({hR:[-.02,.05,.40],wR:[0,-1,.03],two:1,gd:-.12,fL:[.21,.075,.03],fR:[-.21,.075,.0]},BASE)};
const DEADB=pose({pel:[0,-.80,-.35],pelR:[-86,0,0],sp:[-2,0,4],hd:[-8,25,0],hR:[-.52,.18,-.02],wR:[-.8,.25,.5],hL:[.5,.05,-.03],wL:[.8,.3,.4],fL:[.26,.12,.44],fR:[-.2,.10,.46],tL:-50,tR:-55});
const DEADF=pose({pel:[0,-.78,.25],pelR:[82,8,0],sp:[6,0,0],hd:[-16,40,0],hR:[-.36,.42,.06],wR:[-.6,.9,.1],hL:[.42,.36,.04],wL:[.6,.9,.0],fL:[.2,.12,-.55],fR:[-.18,.12,-.52],tL:60,tR:62});
const KNEEL={pel:[0,-.46,.05],pelR:[6,0,0],sp:[16,0,0],hd:[22,0,0],fL:[.17,.12,-.38],fR:[-.18,.12,-.36],tL:62,tR:62,hR:[-.38,-.25,.12],wR:[-.5,-.3,.8],hL:[.32,-.22,.2],wL:[.3,.6,.6],two:0};
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),v1=V(),v2=V(),v3=V(),v4=V(),v5=V(),n1=V(),Y=V(0,1,0),X=V(1,0,0),Z=V(0,0,1);
class Human{
  constructor(rig,type){this.r=rig;this.type=type;const h=rig.h;this.lim={};
    for(const [a,b,c,s] of[['uaL','faL','haL',1],['uaR','faR','haR',-1],['thL','shL','ftL',1],['thR','shR','ftR',-1]]){const u=v1.copy(h[b]).sub(h[a]).clone(),f=h[c].clone().sub(h[b]),n=V().crossVectors(u,f).normalize();if(a[0]==='t'){n.set(1,0,0)}
      this.lim[a]={L1:u.length(),L2:f.length(),r1:basis(new THREE.Quaternion(),u,n).clone().invert(),r2:basis(new THREE.Quaternion(),f,n).clone().invert(),b,c}}
    this.arm=(this.lim.uaL.L1+this.lim.uaL.L2)/.51;this.leg=(this.lim.thL.L1+this.lim.thL.L2)/.86;
    this.side={};for(const S of'LR'){const hd=h['ha'+S].clone().sub(h['fa'+S]).normalize(),sd=Z.clone().addScaledVector(hd,-hd.z).normalize();this.side[S]={hd,sd,ri:basis(new THREE.Quaternion(),sd,hd).clone().invert(),c:hd.clone().multiplyScalar(.055)}}}
  limb(a,T,pole){const r=this.r,l=this.lim[a],S=r.w[a];v1.copy(T).sub(S);let d=v1.length();const mx=(l.L1+l.L2)*.998;if(d>mx){d=mx;v1.setLength(d)}if(d<.12){d=.12;v1.setLength(d)}
    v2.copy(v1).divideScalar(d);const c=(l.L1*l.L1+d*d-l.L2*l.L2)/(2*l.L1*d),s=Math.sqrt(Math.max(0,1-c*c));
    v3.copy(pole).addScaledVector(v2,-pole.dot(v2)).normalize();v4.copy(v2).multiplyScalar(c*l.L1).addScaledVector(v3,s*l.L1); // elbow offset
    v5.copy(v1).sub(v4);n1.crossVectors(v4,v5);if(n1.lengthSq()<1e-8)n1.crossVectors(v3,v2);n1.normalize();
    if(a[0]==='t'&&n1.x<0&&false)n1.negate();
    r.q[a].copy(basis(q1,v4,n1)).multiply(l.r1);r.q[l.b].copy(basis(q1,v5,n1)).multiply(l.r2);r.w[l.b].copy(S).add(v4);r.w[l.c].copy(S).add(v1)}
  solve(p,t,wind){
    const r=this.r,h=r.h,g=k=>O[k][0];let i=g('pel');r.w.hips.set(h.hips.x+p[i]*this.leg,h.hips.y+p[i+1]*this.leg,h.hips.z+p[i+2]*this.leg);r.root.position.copy(r.w.hips);
    i=g('pelR');eul(r.q.hips,p[i],p[i+1],p[i+2]);i=g('sp');r.q.chest.copy(r.q.hips).multiply(eul(q1,p[i],p[i+1],p[i+2]));r.q.spine.copy(r.q.hips).slerp(r.q.chest,.5);
    i=g('hd');r.q.head.copy(r.q.hips).multiply(eul(q1,p[i],p[i+1],p[i+2]));r.q.neck.copy(r.q.chest).slerp(r.q.head,.5);
    r.at('spine','hips');r.at('chest','spine');r.at('neck','chest');r.at('head','neck');
    const C=r.q.chest,cp=r.w.chest,A=this.arm;for(const s of'LR'){r.at('ua'+s,'chest');r.at('th'+s,'hips')}
    const wR=V(),hR=V(),hL=V(),wL=V();i=g('hR');hR.set(p[i],p[i+1],p[i+2]).multiplyScalar(A).applyQuaternion(C).add(cp);i=g('wR');wR.set(p[i],p[i+1],p[i+2]).normalize().applyQuaternion(C);
    i=g('hL');hL.set(p[i],p[i+1],p[i+2]).multiplyScalar(A).applyQuaternion(C).add(cp);i=g('wL');wL.set(p[i],p[i+1],p[i+2]).normalize().applyQuaternion(C);
    const tw=p[g('two')];if(tw>0){v1.copy(hR).addScaledVector(wR,p[g('gd')]);hL.lerp(v1,tw);wL.lerp(wR,tw).normalize()}
    const pl=V(-.55,-.75,-.45).applyQuaternion(C);this.limb('uaR',hR,pl);pl.set(.55,-.75,-.45).applyQuaternion(C);this.limb('uaL',hL,pl);
    for(const [s,w] of[['R',wR],['L',wL]]){v1.copy(r.w['ha'+s]).sub(r.w['fa'+s]).normalize();if(Math.abs(v1.dot(w))>.985)v1.addScaledVector(Y,.2);r.q['ha'+s].copy(basis(q1,w,v1)).multiply(this.side[s].ri)}
    if(this.shield){v2.copy(wL);v3.set(.42,.05,1).normalize().applyQuaternion(C);c_.copy(v3).addScaledVector(v2,-v3.dot(v2)).normalize();a_.crossVectors(v2,c_);m_.makeBasis(a_,v2,c_);this.shield.quaternion.setFromRotationMatrix(m_);this.shield.position.copy(r.w.haL).addScaledVector(c_,.07).addScaledVector(v2,.06)}
    const lg=this.leg;for(const s of'LR'){i=g('f'+s);const T=v1.set(p[i]*lg,p[i+1],p[i+2]*lg).clone();eul(q2,0,p[g('pelR')+1],0);pl.set(s==='L'?.18:-.18,0,1).applyQuaternion(q2);
      if(Math.abs(p[g('pelR')])>50)pl.set(s==='L'?.3:-.3,p[g('pelR')]<0?1:-1,.1);this.limb('th'+s,T,pl);eul(q3,p[g('t'+s)],p[g('pelR')+1]+(s==='L'?14:-14),0);r.q['ft'+s].copy(q3)}
    const cb=p[g('cape')],lean=Math.asin(clamp(v1.copy(Z).applyQuaternion(C).y,-1,1))/D;for(let k=1;k<4;k++){const a=clamp(cb*(.5+k*.22)+wind*(k*3.4)*(1+.5*Math.sin(t*2.6-k*.9))+(lean<0?-lean*.8*0:0),0,78);r.q['cape'+k].copy(C).slerp(eul(q1,0,0,0).multiply(eul(q2,0,Math.atan2(v1.x,v1.z)/D||0,0)),this.flat?0:.6).multiply(eul(q1,a,Math.sin(t*1.7+k)*2.5*k,Math.sin(t*1.3+k*.8)*1.6*k))}
    r.apply()}
}
// ---------- horse
const HP=['y','z','pitch','yaw','roll','n1','n2','hd','t1','t2','sway','la','lb','lc','ld','ra','rb','rc','rd','ta','tb','tc','td','ua','ub','uc','ud'],HI={};HP.forEach((k,i)=>HI[k]=i); // l/r hind (thigh,gaskin,cannon,hoof), t/u front L/R
export const hpose=(o,b)=>{const p=b?Float32Array.from(b):new Float32Array(HP.length);for(const k in o)p[HI[k]]=o[k];return p};
export const REAR=hpose({pitch:-44,n1:8,n2:8,hd:18,t1:-10,la:-24,lb:22,lc:-26,ld:8,ra:-14,rb:16,rc:-20,rd:8,ta:-82,tb:8,tc:50,ua:-66,ub:34,uc:70});
const HFALL=hpose({roll:84,pitch:4,n1:20,n2:14,hd:-12,la:-20,lb:18,lc:-10,ra:16,rb:26,rc:4,ta:-30,tb:24,tc:50,ua:12,ub:60,uc:90,t1:20});
class Horse{
  constructor(rig){this.r=rig;const t=this.tip={};for(const n of['hoofL','hoofR','fhoofL','fhoofR'])t[n]=V(rig.h[n].x,0,rig.h[n].z+.08)}
  solve(p,t,free){const r=this.r,q=r.q,h=r.h,g=k=>p[HI[k]];eul(q.root,g('pitch'),g('yaw'),g('roll'));
    v1.copy(h.root).sub(h.pelvis).applyQuaternion(q.root).add(h.pelvis);r.w.root.copy(v1);r.w.root.z+=g('z');
    q.pelvis.copy(q.root);q.chest.copy(q.root);r.at('pelvis','root');r.at('chest','root');const R=(n,b,x,z=0)=>{q[n].copy(q[b]).multiply(eul(q1,x,0,z))};
    R('neck','chest',g('n1'));R('neck2','neck',g('n2'));R('head','neck2',g('hd'));const s=g('sway')+Math.sin(t*1.9)*5;R('tail','pelvis',g('t1'),s*.4);R('tail2','tail',g('t2')*.5+Math.sin(t*2.3)*3,s*.7);R('tail3','tail2',g('t2')*.4,s);
    eul(q2,0,g('yaw'),g('roll'));const L=[['l','L',0],['r','R',0],['t','L',1],['u','R',1]];let lo=9;
    for(const [k,S,f] of L){const n=f?['arm','fcan','fhoof']:['thigh','gask','cann','hoof'],a=f?['a','b','c']:['a','b','c','d'];n.forEach((m,i)=>q[m+S].copy(q2).multiply(eul(q1,g(k+a[i]),0,0)));r.at(n[0]+S,f?'chest':'pelvis');for(let i=1;i<n.length;i++)r.at(n[i]+S,n[i-1]+S);
      const e=n[n.length-1]+S;v1.copy(this.tip[e]).sub(h[e]).applyQuaternion(q[e]).add(r.w[e]);lo=Math.min(lo,v1.y)}
    if(!free)r.w.root.y-=lo;r.w.root.y+=g('y');r.root.position.copy(r.w.root);r.apply()}
}
function gallop(p,ph,k,walk){ // write a gait into a horse pose; k = strength
  const T=Math.PI*2,off=walk?[0,.5,.75,.25]:[0,.12,.5,.62],A=walk?17:36,FX=walk?.55:1;
  ['l','r','t','u'].forEach((L,i)=>{const f=(ph+off[i])*T,s=Math.sin(f),c=Math.max(0,Math.cos(f)),fr=i>1; // moving forward while cos>0
    const a=-A*s,fx=c*FX;if(fr){p[HI[L+'a']]+=k*(a-16*fx);p[HI[L+'b']]+=k*(a*.8+62*fx);p[HI[L+'c']]+=k*(a*.5+95*fx)}
    else{p[HI[L+'a']]+=k*(a*.85-16*fx);p[HI[L+'b']]+=k*(a+34*fx);p[HI[L+'c']]+=k*(a*.9-12*fx);p[HI[L+'d']]+=k*(a*.5+55*fx)}});
  const s=Math.sin(ph*T+.6);p[HI.pitch]+=k*(walk?1:6)*s;p[HI.y]+=k*(walk?.0:.10)*Math.max(0,Math.sin(ph*T+2));p[HI.n1]+=k*(walk?3:12)*(walk?Math.sin(ph*2*T):.6-.5*s);p[HI.n2]-=k*(walk?0:4);p[HI.t1]-=k*(walk?0:24);p[HI.t2]-=k*(walk?0:22)}
// ---------- unit
const HEADING=[Math.PI,0];let uid=0;
export const RAD={p:.35,n:.95,b:.38,r:1.0,q:.45,k:.42},HGT={p:1.8,n:2.7,b:2.1,r:4.1,q:1.75,k:1.95};
const SPEED={p:2.3,n:6.6,b:2.0,r:1.9,q:2.7,k:1.7},FILE={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
export class Unit{
  constructor(kit,type,color){
    this.kit=kit;this.type=type;this.color=color;this.g=new THREE.Group();this.ph=Math.random();this.t0=Math.random()*20;this.gait=0;this.speed=0;this.track=null;this.htrack=null;this.over=0;this.cur=null;this.id=uid++;this.extra={ram:0,roll:0,tx:0,tz:0,y:0};this.heading=HEADING[color];this.g.rotation.y=this.heading;this.mats=new Set();this.scale=type==='k'?1.08:type==='q'?1.06:1;
    const mk=n=>{const d=kit.data[n],m=kit.mat(n,color),r=new Rig(d,kit.geo[n],m);r.mesh.userData.unit=this;return r};
    if(type==='r'){this.tower=mk('rook');this.g.add(this.tower.mesh)}
    else{this.hr=mk(FILE[type]);this.hu=new Human(this.hr,type);
      if(type==='n'){this.horse=mk('horse');this.ho=new Horse(this.horse);this.g.add(this.horse.mesh);const h=this.horse.h.root,hp=this.hr.h.hips;this.hr.mesh.position.set(-hp.x,1.67-h.y-hp.y,.05-h.z-hp.z);this.horse.root.add(this.hr.mesh)}else this.g.add(this.hr.mesh);
      this.arm();this.hu.shield=this.shield}
    this.g.scale.setScalar(this.scale);this.g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}})}
  hold(S,o,q){const b=this.hr.b['ha'+S],s=this.hu.side[S];o.position.copy(s.c);const y=s.sd,x=s.hd;m_.makeBasis(x.clone(),y.clone(),V().crossVectors(x,y));o.quaternion.setFromRotationMatrix(m_);if(q)o.quaternion.multiply(q);b.add(o);return o}
  arm(){const k=this.kit,c=this.color,t=this.type;
    if(t==='p')this.weapon=this.hold('R',k.spear(c));if(t==='n')this.weapon=this.hold('R',k.lance(c));if(t==='b')this.weapon=this.hold('R',k.staff(c));
    if(t==='q'){this.weapon=this.hold('R',k.weapon('antique_estoc',c,.80));this.weapon2=this.hold('L',k.weapon('antique_estoc',c,.80))}if(t==='k')this.weapon=this.hold('R',k.weapon('antique_estoc',c,.97));
    if(t==='p'||t==='n'){this.shield=k.shield(c,t==='p'?.74:.66);this.hr.mesh.add(this.shield)}
  }
  get pos(){return this.g.position}
  // play a list of [time, partial pose]; returns when finished, then eases back to idle unless hold is set
  play(keys,{hold=false,horse=false,events=[]}={}){const base=horse?new Float32Array(HP.length):IDLE[this.type],mk=horse?hpose:pose,from=horse?(this.hcur||base):(this.cur||base);let last=base;
    const K=[[0,Float32Array.from(from)],...keys.map(([t,o,ez])=>[t,o instanceof Float32Array?o:mk(o,o.rel?last:base),ez])];
    return new Promise(res=>{this[horse?'htrack':'track']={K,t:0,hold,res,events:events.slice().sort((a,b)=>a[0]-b[0])}})}
  sample(tr,dt,out){tr.t+=dt;while(tr.events.length&&tr.events[0][0]<=tr.t)tr.events.shift()[1]();const K=tr.K;let i=1;while(i<K.length-1&&K[i][0]<tr.t)i++;const a=K[i-1],b=K[i],x=clamp((tr.t-a[0])/Math.max(1e-3,b[0]-a[0])),e=b[2]==='in'?x*x*x:b[2]==='lin'?x:b[2]==='out'?1-(1-x)**3:smooth(x);
    for(let j=0;j<out.length;j++)out[j]=lerp(a[1][j],b[1][j],e);if(tr.t>=K[K.length-1][0]&&!tr.done){tr.done=true;tr.res()}return tr.done&&!tr.hold}
  update(dt,t,wind){
    const tt=t+this.t0;this.vis=(this.vis??0)+(this.speed-(this.vis??0))*Math.min(1,dt*7);const v=this.vis,k=this.k_||=0;this.k_=lerp(this.k_,this.speed>.05?1:0,Math.min(1,dt*7));
    if(this.tower){const x=this.extra,r=this.tower;x.roll+=v*dt/.385;eul(r.q.base,x.tx+(v>.1?Math.sin(t*9)*.35:0),0,x.tz+(v>.1?Math.sin(t*7)*.5:0));r.w.base.set(0,x.y+(v>.1?Math.abs(Math.sin(t*8))*.012:0),0);r.root.position.copy(r.w.base);
      const wq=q1.setFromAxisAngle(X,x.roll);for(const w of['wheelF','wheelB'])r.b[w].quaternion.copy(wq);r.b.base.quaternion.copy(r.q.base);r.b.ram.position.set(0,1.02,x.ram);return}
    this.ph=(this.ph+dt*v/(this.type==='n'?(v>3?3.6:1.5):this.type==='p'||this.type==='b'||this.type==='k'?1.45:1.55))%1;
    // human base
    const id=IDLE[this.type];let p=this.buf||=new Float32Array(O.n);p.set(id);const w=this.k_,br=Math.sin(tt*1.5),g=(n,i=0)=>O[n][0]+i;
    p[g('sp')]+=br*1.1;p[g('hR',1)]+=br*.006;p[g('hL',1)]+=br*.006;p[g('hd',1)]+=Math.sin(tt*.37)*9+Math.sin(tt*.9)*3;p[g('hd')]+=Math.sin(tt*.5)*2;p[g('pelR',2)]+=Math.sin(tt*.6)*1.1;p[g('pel',0)]+=Math.sin(tt*.6)*.012;
    if(this.type==='n'){const f=clamp(v/6);p[g('sp')]+=w*(8+10*f);p[g('pel',1)]+=w*Math.abs(Math.sin(this.ph*Math.PI*2))*.06*f;p[g('hR',1)]+=w*Math.sin(this.ph*12.56)*.015}
    else if(w>.001){const T=Math.PI*2,run=clamp((v-1.6)/1.6),st=lerp(.27,.42,run);
      for(const [s,o,x] of[['L',0,.105],['R',.5,-.105]]){const f=(this.ph+o)*T,sn=Math.sin(f),c=Math.cos(f);const i=g('f'+s);p[i]=lerp(p[i],x,w);p[i+1]=lerp(p[i+1],.075+Math.max(0,c)*lerp(.13,.24,run),w);p[i+2]=lerp(p[i+2],sn*st-.02,w);p[g('t'+s)]=lerp(p[g('t'+s)],(sn<0?-sn*28:-sn*16)+Math.max(0,c)*14,w)}
      p[g('pel',1)]+=w*(-.035-.03*run+.028*Math.cos(this.ph*2*T));p[g('pelR',1)]+=w*Math.sin(this.ph*T)*7;p[g('sp',1)]-=w*Math.sin(this.ph*T)*11;p[g('sp')]+=w*(4+9*run);p[g('hd')]-=w*2;const sw=Math.sin(this.ph*T)*.05*w;p[g('hR',2)]+=sw;p[g('hL',2)]-=sw;p[g('cape')]+=w*(9+12*run);
      if(this.type==='k'){const c=IDLE.k;const m={hR:[-.3,-.1,.22],wR:[-.35,.75,-.75]};p[g('hR')]=lerp(p[g('hR')],m.hR[0],w);p[g('hR',1)]=lerp(p[g('hR',1)],m.hR[1],w);p[g('hR',2)]=lerp(p[g('hR',2)],m.hR[2],w);for(let j=0;j<3;j++)p[g('wR',j)]=lerp(c[g('wR',j)],m.wR[j],w)+(j===2?-.8*w*(1-w)*2:0);p[g('two')]=1-w}}
    if(this.track){const o=this.tb||=new Float32Array(O.n),end=this.sample(this.track,dt,o);p.set(o);if(end){this.back={p:Float32Array.from(o),t:0};this.track=null}}
    else if(this.back){this.back.t+=dt/.38;const e=smooth(this.back.t);for(let i=0;i<p.length;i++)p[i]=lerp(this.back.p[i],p[i],e);if(e>=1)this.back=null}
    (this.cur||=new Float32Array(O.n)).set(p);
    if(this.horse){let h=this.hb||=new Float32Array(HP.length);h.fill(0);h[HI.n1]=Math.sin(tt*.7)*3+4;h[HI.n2]=Math.sin(tt*.7-.5)*2;h[HI.hd]=Math.sin(tt*1.1)*3;h[HI.sway]=Math.sin(tt*.8)*10;const pw=Math.max(0,Math.sin(tt*.31)-.86)*7;h[HI.ta]-=pw*26*(.6+.4*Math.sin(tt*6));h[HI.tb]+=pw*34;h[HI.tc]+=pw*60;
      if(w>.001)gallop(h,this.ph,w,v<3);if(this.air)h.set(hpose({pitch:this.air*-20+0,ta:-60*this.airK,tb:20*this.airK,tc:70*this.airK,ua:-52*this.airK,ub:34*this.airK,uc:80*this.airK,la:28*this.airK,lb:40*this.airK,lc:44*this.airK,ld:60*this.airK,ra:24*this.airK,rb:36*this.airK,rc:40*this.airK,rd:60*this.airK,n1:14*this.airK,t1:-24*this.airK},h));
      if(this.htrack){const o=this.htb||=new Float32Array(HP.length),end=this.sample(this.htrack,dt,o);h.set(o);if(end){this.hback={p:Float32Array.from(o),t:0};this.htrack=null}}
      else if(this.hback){this.hback.t+=dt/.4;const e=smooth(this.hback.t);for(let i=0;i<h.length;i++)h[i]=lerp(this.hback.p[i],h[i],e);if(e>=1)this.hback=null}
      (this.hcur||=new Float32Array(HP.length)).set(h);this.ho.solve(h,tt,this.hfree)}
    this.hu.solve(p,tt,wind)}
  tip(out=V()){this.g.updateMatrixWorld(true);const y=this.type==='p'?1.2:this.type==='n'?1.9:this.type==='b'?1.12:1.15;return this.weapon.localToWorld(out.set(0,y,0))}
  dissolve(on){ // give this unit its own fading materials
    this.dis={value:0};this.g.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.material=this.kit.dying(o.material,this.dis)}});if(on)this.dis.value=on}
  dispose(){this.g.removeFromParent();if(this.dis)this.g.traverse(o=>o.isMesh&&o.material.dispose&&o.material.userData.dying&&o.material.dispose());this.g.traverse(o=>o.isSkinnedMesh&&o.skeleton.dispose())}
}
export {IDLE,DEADB,DEADF,KNEEL,HFALL,SPEED,HEADING};
// ---------- shared models, materials and hand-made weapons
export class Kit{
  constructor(data,tex,aniso){this.data=data;this.geo={};this.tex=tex;this.m={};this.g_={};for(const k of['pawn','knight','bishop','queen','king','rook','horse'])this.geo[k]=decode(data[k]);for(const k in data.weapons)this.geo[k]=decode(data.weapons[k]);
    const S=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
    this.steel=[S(0xb9bcc2,.3,1),S(0x4a4b52,.36,1)];this.gold=[S(0xf0b452,.28,1),S(0xa5602c,.34,1)];
    this.wood=[0xffffff,0x6b5a4e].map(c=>new THREE.MeshStandardMaterial({color:c,map:tex.wood_d,normalMap:tex.wood_n,roughness:.75}));this.cloth=[0x274a9a,0x6d0f12].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9,side:2}));
    this.gem=[new THREE.MeshStandardMaterial({color:0x224488,emissive:0x6fb4ff,emissiveIntensity:3.2,roughness:.1}),new THREE.MeshStandardMaterial({color:0x661100,emissive:0xff4a14,emissiveIntensity:3.2,roughness:.1})]}
  mat(n,c){const k=n+c;return this.m[k]||=new THREE.MeshStandardMaterial({map:this.tex[n+(c?'_b':'_w')],normalMap:this.tex[n+'_n'],aoMap:this.tex[n+'_orm'],roughnessMap:this.tex[n+'_orm'],metalnessMap:this.tex[n+'_orm'],roughness:1,metalness:1,aoMapIntensity:1})}
  weapon(n,c,s){const k='w'+n+c;const m=this.m[k]||=new THREE.MeshStandardMaterial({color:c?0x9a8f8c:0xffffff,map:this.tex[n+'_d'],normalMap:this.tex[n+'_n'],aoMap:this.tex[n+'_a'],roughnessMap:this.tex[n+'_a'],metalnessMap:this.tex[n+'_a'],roughness:n==='antique_estoc'?.75:1,metalness:1}),o=new THREE.Mesh(this.geo[n],m);o.scale.setScalar(s);return o}
  shield(c,s){const o=this.weapon('kite_shield',c,s);o.material.color.set(c?0xb02a22:0xf4efe2);return o}
  shape(k,f){return this.g_[k]||=f()}
  spear(c){const g=new THREE.Group(),M=(geo,m,y)=>{const o=new THREE.Mesh(geo,m);o.position.y=y;g.add(o);return o};
    M(this.shape('shaft',()=>new THREE.CylinderGeometry(.0135,.016,2.15,8)),this.wood[c],-.03);const h=M(this.shape('head',()=>{const s=new THREE.CylinderGeometry(0,.034,.27,4);s.scale(1,1,.36);return s}),this.steel[c],1.2);h.rotation.y=Math.PI/4;const h2=M(this.shape('neck',()=>new THREE.CylinderGeometry(.036,.017,.085,8)),this.steel[c],1.03);h2.scale.z=.6;M(this.shape('butt',()=>new THREE.ConeGeometry(.018,.09,8).rotateX(Math.PI)),this.steel[c],-1.14);return g}
  lance(c){const g=new THREE.Group(),M=(geo,m,y)=>{const o=new THREE.Mesh(geo,m);o.position.y=y;g.add(o);return o};
    M(this.shape('lance',()=>new THREE.LatheGeometry([[0,-.72],[.03,-.7],[.034,-.5],[.026,-.12],[.026,.1],[.055,.16],[.05,.4],[.03,1.2],[.017,1.85]].map(p=>new THREE.Vector2(...p)),12)),this.wood[c],0);M(this.shape('vamp',()=>new THREE.LatheGeometry([[.028,.12],[.12,.09],[.135,.10],[.07,.17],[.045,.24]].map(p=>new THREE.Vector2(...p)),18)),this.steel[c],0);M(this.shape('ltip',()=>new THREE.ConeGeometry(.026,.2,6)),this.steel[c],1.94);
    const f=new THREE.Mesh(this.shape('pennon',()=>{const s=new THREE.PlaneGeometry(.62,.24,10,2);s.translate(.31,0,0);const p=s.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/.62;p.setY(i,p.getY(i)*(1-x*.75));p.setZ(i,Math.sin(x*8)*.035*x)}s.computeVertexNormals();return s}),this.cloth[c]);f.position.y=1.66;f.rotation.y=Math.PI;g.add(f);return g}
  staff(c){const g=new THREE.Group(),M=(geo,m,y)=>{const o=new THREE.Mesh(geo,m);o.position.y=y;g.add(o);return o};
    M(this.shape('stf',()=>new THREE.CylinderGeometry(.017,.02,1.95,10)),this.wood[c],-.1);for(const y of[.86,.5,-.3,-1.04])M(this.shape('ring',()=>new THREE.CylinderGeometry(.03,.03,.05,12)),this.gold[c],y);
    M(this.shape('crook',()=>{const p=[];for(let i=0;i<=60;i++){const a=i/60,r=.17*(1-a*.72),w=a*Math.PI*3.1;p.push(V(Math.cos(w)*-r+.17-.17*0,.24+Math.sin(w)*r,0))}p.unshift(V(0,0,0),V(0,.12,0));return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),90,.017,8)}),this.gold[c],.87).position.x=-.0;const o=M(this.shape('orb',()=>new THREE.IcosahedronGeometry(.05,2)),this.gem[c],1.11);o.position.x=.17;return g}
  dying(m,u){const d=m.clone();d.userData.dying=1;d.side=2;d.onBeforeCompile=s=>{s.uniforms.uDis=u;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uDis;varying vec3 vRP;float dh(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}
float dn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float dv=dn(vRP*9.)*.6+dn(vRP*31.)*.4-uDis*1.15+.05;if(uDis>0.&&dv<0.)discard;if(uDis>0.){float ed=smoothstep(.13,0.,dv);diffuseColor.rgb*=mix(1.,.12,smoothstep(0.,.35,uDis));totalEmissiveRadiance+=vec3(5.,1.25,.18)*ed*ed;}`)};d.customProgramCacheKey=()=>'dying';return d}
}
