// The carved pieces: a leaning gothic plaque on a stepped base, with an embossed emblem and rank on the front.
import * as THREE from 'three';
import {num} from './rules.js';
export function decode(d){const raw=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)},g=new THREE.BufferGeometry(),q=raw(d.p,Uint16Array),p=new Float32Array(q.length),s=d.hi.map((h,i)=>(h-d.lo[i])/65535);
  for(let i=0;i<q.length;i++)p[i]=q[i]*s[i%3]+d.lo[i%3];g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(raw(d.n,Int8Array),x=>x/127),3));g.setAttribute('uv',new THREE.BufferAttribute(raw(d.uv,Float32Array),2));g.setIndex(new THREE.BufferAttribute(raw(d.ix,d.big?Uint32Array:Uint16Array),1));return g}
const TW=384,TH=480,CO=5,RO=3; // emblem tiles: 0-11 ranks, 12 crest for the back, 13 blank front
// ---- emblems, drawn white on black around (0,0), about 220 px tall
const E=[
 x=>{x.fillRect(-78,-112,14,226);x.beginPath();x.arc(-71,-116,14,0,7);x.fill();x.beginPath();x.moveTo(-58,-98);x.bezierCurveTo(-10,-128,30,-66,96,-98);x.lineTo(66,-46);x.lineTo(96,8);x.bezierCurveTo(30,38,-10,-22,-58,8);x.fill();x.fillRect(-104,104,66,14)},
 x=>{x.beginPath();x.moveTo(0,118);x.lineTo(-22,60);x.lineTo(-17,-34);x.lineTo(17,-34);x.lineTo(22,60);x.fill();x.fillRect(-58,-50,116,17);x.fillRect(-9,-104,18,56);x.beginPath();x.arc(0,-108,17,0,7);x.fill();cut(x,()=>x.fillRect(-2.5,-26,5,112));for(const s of[-1,1]){x.beginPath();x.ellipse(s*66,14,30,15,0,0,7);x.fill();cut(x,()=>{x.beginPath();x.arc(s*66,14,9,0,7);x.fill()})}},
 x=>{x.lineWidth=36;x.lineCap='butt';x.beginPath();x.arc(0,-18,72,Math.PI*.80,Math.PI*2.20);x.stroke();for(const s of[-1,1])x.fillRect(s*62-22,42,44,26);x.lineCap='butt';cut(x,()=>{for(let i=0;i<7;i++){const a=Math.PI*(.92+i*.193);x.beginPath();x.arc(Math.cos(a)*72,-18+Math.sin(a)*72,6.5,0,7);x.fill()}})},
 x=>{for(const s of[-1,1]){x.save();x.rotate(s*.72);x.fillRect(-8,-70,16,186);if(s<0){x.beginPath();x.moveTo(-84,-52);x.quadraticCurveTo(0,-128,84,-52);x.lineTo(70,-50);x.quadraticCurveTo(0,-92,-70,-50);x.fill()}else{x.fillRect(-46,-104,92,42)}x.restore()}},
 x=>{x.save();x.rotate(.42);x.fillRect(-6,-70,12,190);x.beginPath();x.moveTo(0,-134);x.lineTo(20,-84);x.lineTo(0,-62);x.lineTo(-20,-84);x.fill();x.restore();cut(x,()=>{x.beginPath();x.arc(-14,26,71,0,7);x.fill()});x.beginPath();x.arc(-14,26,64,0,7);x.fill();cut(x,()=>{x.lineWidth=6;x.beginPath();x.arc(-14,26,47,0,7);x.stroke()});cut(x,()=>{x.beginPath();x.arc(-14,26,20,0,7);x.fill()});x.beginPath();x.arc(-14,26,14,0,7);x.fill()},
 x=>{x.lineWidth=15;x.beginPath();x.arc(-46,0,104,-1.12,1.12);x.stroke();x.lineWidth=4.5;x.beginPath();x.moveTo(-2,-94);x.lineTo(-44,0);x.lineTo(-2,94);x.stroke();x.fillRect(-52,-5,128,10);x.beginPath();x.moveTo(108,0);x.lineTo(68,-19);x.lineTo(68,19);x.fill();for(const s of[-1,1]){x.beginPath();x.moveTo(-52,0);x.lineTo(-88,s*22);x.lineTo(-56,s*20);x.lineTo(-28,0);x.fill()}},
 x=>{for(const s of[-1,1]){x.save();x.rotate(s*.66);sword(x,1);x.restore()}},
 x=>{for(let i=0;i<8;i++){x.save();x.rotate(i*Math.PI/4);const l=i%2?78:116;x.beginPath();x.moveTo(0,-l);x.lineTo(21,-32);x.lineTo(-21,-32);x.fill();x.restore()}x.beginPath();x.arc(0,0,44,0,7);x.fill();cut(x,()=>{x.lineWidth=6;x.beginPath();x.arc(0,0,31,0,7);x.stroke()})},
 x=>{x.beginPath();x.moveTo(-66,84);x.lineTo(-74,-18);x.bezierCurveTo(-72,-112,72,-112,74,-18);x.lineTo(66,84);x.lineTo(0,112);x.fill();cut(x,()=>{x.fillRect(-58,-20,50,15);x.fillRect(8,-20,50,15);x.fillRect(-4,-90,8,176);for(const s of[-1,1])for(let r=0;r<3;r++)for(let c=0;c<2;c++){x.beginPath();x.arc(s*(24+c*19),24+r*20,5,0,7);x.fill()}})},
 x=>{sword(x,1.08);for(const s of[-1,1])for(let i=0;i<7;i++){const a=1.35-i*.33;x.save();x.translate(s*Math.cos(a)*88,18+Math.sin(a)*88);x.rotate(s>0?a+.55-1.57:-(a+.55-1.57));x.beginPath();x.ellipse(0,0,10,23,0,0,7);x.fill();x.restore()}},
 x=>{x.beginPath();x.moveTo(-94,58);x.lineTo(-108,-58);x.lineTo(-52,0);x.lineTo(0,-94);x.lineTo(52,0);x.lineTo(108,-58);x.lineTo(94,58);x.fill();x.fillRect(-94,70,188,24);for(const[a,b,r]of[[-108,-66,14],[0,-104,17],[108,-66,14]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}cut(x,()=>{for(const a of[-56,0,56]){x.beginPath();x.moveTo(a,18);x.lineTo(a+13,35);x.lineTo(a,52);x.lineTo(a-13,35);x.fill()}})},
 x=>{for(const s of[-1,1]){x.save();x.scale(1,s);x.beginPath();x.moveTo(-104,-10);x.bezierCurveTo(-92,-112,92,-112,104,-10);x.lineTo(84,-10);for(let i=0;i<5;i++){x.lineTo(84-i*33.6-16.8,-46+(-1)**i*6+34);x.lineTo(84-(i+1)*33.6,-56+Math.abs(i-2)*7)}x.lineTo(-84,-10);x.fill();x.restore()}x.beginPath();x.arc(0,0,13,0,7);x.fill();for(const s of[-1,1]){x.beginPath();x.arc(s*106,0,16,0,7);x.fill()}}];
function cut(x,f){x.save();x.globalCompositeOperation='destination-out';f();x.restore()}
function sword(x,k){x.save();x.scale(k,k);x.beginPath();x.moveTo(0,-122);x.lineTo(13,-98);x.lineTo(11,54);x.lineTo(-11,54);x.lineTo(-13,-98);x.fill();x.fillRect(-42,52,84,14);x.fillRect(-7,64,14,36);x.beginPath();x.arc(0,106,13,0,7);x.fill();cut(x,()=>x.fillRect(-2,-92,4,134));x.restore()}
const arch=(o,w,h,s)=>{o.moveTo(-w,0);o.lineTo(-w,s);o.quadraticCurveTo(-w*.96,h*.86,0,h);o.quadraticCurveTo(w*.96,h*.86,w,s);o.lineTo(w,0);o.lineTo(-w,0);return o};
export const TALL=1.72;
export class Kit{
  constructor(t){const S=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});this.tex=t;
    this.gold=[S(0xf0b452,.3,1),S(0xa5602c,.34,1)];this.wood=[0xffffff,0x6b5a4e].map(c=>new THREE.MeshStandardMaterial({color:c,map:t.wood_d,normalMap:t.wood_n,roughness:.75}));
    const st=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,map:t.stone_d,normalMap:t.stone_n,normalScale:new THREE.Vector2(.55,.55),roughness:r,metalness:m});
    this.body=[st(0xfff4e2,.55,.1),st(0x6a5a58,.42,.55)];this.body[0].color.multiplyScalar(1.75);this.shard=st(0xc9b8a4,.7,.1);
    const m2=.62,ex=arch(new THREE.Shape(),m2,TALL-.2,.82),g=new THREE.ExtrudeGeometry(ex,{depth:.20,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:4,curveSegments:20});g.translate(0,0,-.10);
    const lean=new THREE.Matrix4().makeRotationX(-.36).setPosition(0,.17,.16);this.lean=lean;g.applyMatrix4(lean);
    const base=[];for(const[w,h,d,y]of[[1.5,.11,.86,.055],[1.36,.10,.66,.155]]){const s=new THREE.Shape(),r=.09,a=w/2-.02,b=d/2-.02;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.lineTo(a,-b+r);s.lineTo(a,b-r);s.lineTo(a-r,b);s.lineTo(-a+r,b);s.lineTo(-a,b-r);s.lineTo(-a,-b+r);const q=new THREE.ExtrudeGeometry(s,{depth:h-.04,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2});q.rotateX(-Math.PI/2);q.translate(0,y-h/2+.02,0);base.push(q)}
    this.geo=merge([g,...base]);{const u=this.geo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.45,u.getY(i)*.45)}
    // raised metal rim around both faces
    const rs=arch(new THREE.Shape(),.60,TALL-.23,.80),hole=arch(new THREE.Path(),.525,TALL-.335,.745);{const p=hole.getPoints(20);rs.holes.push(new THREE.Path(p.map(v=>new THREE.Vector2(v.x,v.y+.055))))}
    const rim=z=>{const q=new THREE.ExtrudeGeometry(rs,{depth:.022,bevelEnabled:true,bevelThickness:.014,bevelSize:.012,bevelSegments:2,curveSegments:20});q.translate(0,0,z);q.applyMatrix4(lean);return q};this.rim=merge([rim(.146),rim(-.168)]);
    // the face plate, one geometry per emblem tile
    const fs=arch(new THREE.Shape(),.535,TALL-.33,.75);this.face=[];for(let k=0;k<14;k++){const q=new THREE.ShapeGeometry(fs,20),u=q.attributes.uv,c=k%CO,r=k/CO|0;for(let i=0;i<u.count;i++){const a=(u.getX(i)+.56)/1.12,b=1-(u.getY(i)+.02)/1.42;u.setXY(i,(c+a)/CO,(r+b)/RO)}q.translate(0,.055,.149);if(k===12)q.rotateY(Math.PI);q.applyMatrix4(lean);this.face.push(q)}
    this.paint()}
  paint(){const W=TW*CO,H=TH*RO,mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},A=mk(),x=A.getContext('2d',{willReadFrequently:true});x.fillStyle=x.strokeStyle='#fff';
    for(let k=0;k<14;k++){const c=document.createElement('canvas');c.width=TW;c.height=TH;const y=c.getContext('2d');y.fillStyle=y.strokeStyle='#fff';y.lineJoin='round';y.save();
      if(k<12){y.translate(TW/2,k===11||k===0?262:168);y.scale(k===11||k===0?1.2:.74,k===11||k===0?1.2:.74);E[k](y);y.restore();if(k&&k<11){y.font='700 250px "Grenze Gotisch",Georgia,serif';y.textAlign='center';y.textBaseline='alphabetic';y.fillText(String(num(k)),TW/2,450)}}
      else{y.translate(TW/2,262);if(k===12){for(let i=0;i<16;i++){y.save();y.rotate(i*Math.PI/8);y.beginPath();y.moveTo(0,-66);y.lineTo(9,-128-(i%2?0:22));y.lineTo(-9,-128-(i%2?0:22));y.fill();y.restore()}y.lineWidth=11;y.beginPath();y.arc(0,0,56,0,7);y.stroke();y.beginPath();y.moveTo(0,-38);y.lineTo(26,0);y.lineTo(0,38);y.lineTo(-26,0);y.fill()}y.restore()}
      y.lineWidth=5;x.drawImage(c,(k%CO)*TW,(k/CO|0)*TH)}
    const bl=mk(),b=bl.getContext('2d',{willReadFrequently:true});b.filter='blur(3px)';b.drawImage(A,0,0);let h=b.getImageData(0,0,W,H).data;const a=x.getImageData(0,0,W,H).data;
    if(b.filter===undefined){const f=new Float32Array(W*H);for(let i=0;i<W*H;i++)f[i]=a[i*4+3];for(let n=0;n<3;n++)for(const d of[1,W])for(let i=W;i<W*H-W;i++)f[i]=(f[i-d]+f[i]*2+f[i+d])/4;h=new Uint8ClampedArray(W*H*4);for(let i=0;i<W*H;i++)h[i*4+3]=f[i]}
    const nc=mk(),oc=mk(),nx=nc.getContext('2d'),ox=oc.getContext('2d'),nd=nx.createImageData(W,H),od=ox.createImageData(W,H),cc=[mk(),mk()],cx=cc.map(c=>c.getContext('2d')),cd=cx.map(q=>q.createImageData(W,H)),g=(X,Y)=>h[(Math.min(H-1,Math.max(0,Y))*W+Math.min(W-1,Math.max(0,X)))*4+3];
    const en=[[10,92,66],[84,32,124]],go=[[255,206,120],[232,160,92]];let s=1;
    for(let Y=0;Y<H;Y++)for(let X=0;X<W;X++){const i=(Y*W+X)*4;s=(s*16807)%2147483647;const r=s/2147483647-.5,dx=(g(X-1,Y)-g(X+1,Y))/255*3.4+r*.10,dy=(g(X,Y-1)-g(X,Y+1))/255*3.4+r*.08,l=Math.hypot(dx,dy,1),m=a[i+3]/255,e=1-Math.abs(h[i+3]/255-m)*.9;
      nd.data[i]=(dx/l*.5+.5)*255;nd.data[i+1]=(dy/l*.5+.5)*255;nd.data[i+2]=(1/l*.5+.5)*255;nd.data[i+3]=255;od.data[i]=e*255;od.data[i+1]=(m*.34+(1-m)*.62+r*.08)*255;od.data[i+2]=m*245;od.data[i+3]=255;
      const wv=1+.10*Math.sin(X*.05+Math.sin(Y*.033)*2)*(1-m);for(let q=0;q<2;q++){for(let k=0;k<3;k++)cd[q].data[i+k]=(go[q][k]*m+en[q][k]*(1-m)*wv)*(.5+.5*e);cd[q].data[i+3]=255}}
    nx.putImageData(nd,0,0);ox.putImageData(od,0,0);cx.forEach((q,i)=>q.putImageData(cd[i],0,0));const T=(c,srgb)=>{const t=new THREE.CanvasTexture(c);t.flipY=false;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t},n=T(nc),o=T(oc);
    this.plate=cc.map(c=>new THREE.MeshPhysicalMaterial({map:T(c,1),normalMap:n,normalScale:new THREE.Vector2(1.15,1.15),aoMap:o,roughnessMap:o,metalnessMap:o,roughness:1,metalness:1,clearcoat:.12,clearcoatRoughness:.3}))}
}
function merge(L){const o=new THREE.BufferGeometry(),P=[],N=[],U=[];for(let g of L){if(g.index)g=g.toNonIndexed();P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);U.push(...g.attributes.uv.array)}o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return o}
export class Piece{
  constructor(kit,side){this.kit=kit;this.side=side;this.g=new THREE.Group();const M=(g,m,sh)=>{const o=new THREE.Mesh(g,m);o.castShadow=sh;o.receiveShadow=true;this.g.add(o);return o};M(kit.geo,kit.body[side],true);M(kit.rim,kit.gold[side],false);this.front=M(kit.face[13],kit.plate[side],false);M(kit.face[12],kit.plate[side],false);this.home=side?Math.PI:0;this.g.rotation.y=this.home;this.k=null}
  show(k){this.k=k;this.front.geometry=this.kit.face[k===null?13:k]}
  get pos(){return this.g.position}
  dispose(){this.g.removeFromParent()}
}
