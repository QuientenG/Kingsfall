import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {load} from './assets.js';
import {Game,arrange,think,view,fight,num,NAMES,ABOUT,COUNT,place} from './rules.js';
import {Kit,Piece} from './pieces.js';
import {World,SQ,HALF,SUN} from './world.js';
import {FX,Snd} from './fx.js';
import {Net,newCode,cleanCode} from './net.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),store={get(k,d){try{return JSON.parse(localStorage.getItem('va_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('va_'+k,JSON.stringify(v))}catch{}}};
const touch=matchMedia('(pointer:coarse)').matches,opt=store.get('opt',{q:touch?1:2,cine:true,blood:true,sound:true,fast:false});
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
// ---------- renderer
const cv=$('view');let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:opt.q===0,powerPreference:'high-performance'})}catch(e){$('loadmsg').textContent='This device could not start 3D graphics. Try another browser or turn on hardware acceleration.';throw e}
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x8f705a,.0058);const cam=new THREE.PerspectiveCamera(42,1,.15,900);
const sun=new THREE.DirectionalLight(0xffcfa0,5.2);sun.position.copy(SUN).multiplyScalar(40);sun.castShadow=true;sun.shadow.mapSize.setScalar([1024,2048,4096][opt.q]);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:5,far:80});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun);
const fill=new THREE.DirectionalLight(0xb4c4e6,1.5);fill.position.set(-12,14,22);scene.add(fill);
let comp,bloom,grade;const Grade={uniforms:{tDiffuse:{value:null},t:{value:0},hit:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform float t,hit;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}
void main(){vec2 d=u-.5;float r=dot(d,d);vec3 c;float a=.0016*(1.+hit*5.)*r*4.;c.r=texture2D(tDiffuse,u+d*a).r;c.g=texture2D(tDiffuse,u).g;c.b=texture2D(tDiffuse,u-d*a).b;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.94);c=mix(c*c*(3.-2.*c),c,.68);c*=mix(vec3(.92,.99,1.09),vec3(1.03,1.,.96),smoothstep(.05,.7,l));c*=1.-r*.5;c+=(h(u*917.+t)-.5)*.028;gl_FragColor=vec4(c,1.);}`};
let dpr=1;const maxDpr=()=>Math.min(devicePixelRatio||1,[1,touch?1.6:1.5,2][opt.q]);
function setup(){dpr=maxDpr();if(opt.q>0){const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});comp=new EffectComposer(R,rt);comp.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.30,.6,1.25);comp.addPass(bloom);comp.addPass(new OutputPass());grade=new ShaderPass(Grade);comp.addPass(grade)}size()}
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(dpr);R.setSize(w,h,false);comp&&(comp.setPixelRatio(dpr),comp.setSize(w,h));cam.aspect=w/h;cam.fov=w<h?50:40;cam.updateProjectionMatrix();orb.fit=w<h?clamp(1.02/(w/h)/1.0,1,2.3):clamp(1.5/(w/h),.92,1.5)}
// ---------- time: tweens that follow game speed, with slow motion on impact
const Time={list:[],k:1,sl:0,rush:1,tween(d,f){return new Promise(r=>this.list.push({t:0,d,f,r}))},wait(d){return this.tween(d,()=>{})},slow(d,k){this.sl=d;this.k=k},step(dt){for(const o of this.list.slice()){o.t+=dt;const u=Math.min(1,o.t/o.d);o.f(u);if(u>=1){this.list.splice(this.list.indexOf(o),1);o.r()}}}};
// ---------- camera
const orb={yaw:0,pitch:.86,dist:26,fit:1,tx:0,tz:0,y:0,cy:0,cp:.5,cd:30,ctx:0,ctz:0,w:0,shot:null,title:true};const cPos=V(),cLook=V(),pA=V(),lA=V();
function camera(dt,t){const k=1-Math.exp(-dt*5);let dy=orb.yaw-orb.cy;orb.cy+=dy*k;orb.cp+=(orb.pitch-orb.cp)*k;orb.cd+=(orb.dist*orb.fit-orb.cd)*k;orb.ctx+=(orb.tx-orb.ctx)*k;orb.ctz+=(orb.tz-orb.ctz)*k;
  pA.set(orb.ctx+Math.sin(orb.cy)*Math.cos(orb.cp)*orb.cd,Math.sin(orb.cp)*orb.cd+.6,orb.ctz+Math.cos(orb.cy)*Math.cos(orb.cp)*orb.cd);lA.set(orb.ctx+Math.sin(orb.cy)*1.9,.3,orb.ctz+Math.cos(orb.cy)*1.9);
  if(orb.title){const a=.42+Math.sin(t*.05)*.55;pA.set(Math.sin(a)*14.5,3.6+Math.sin(t*.09)*.5,Math.cos(a)*14.5+1);lA.set(-1,1.0,1)}
  const go=orb.shot?1:0;orb.w+=(go-orb.w)*(1-Math.exp(-dt*(go?4.2:3)));if(orb.shot){const s=orb.shot;s.t+=dt;s.f(s.t,cPos,cLook);if(!s.in){s.in=1;if(orb.w<.02){}}orb.sp=cPos.clone();orb.sl=cLook.clone()}
  if(orb.w>.002&&orb.sp){const e=smooth(orb.w);pA.lerp(orb.sp,e);lA.lerp(orb.sl,e)}
  const sh=fx?fx.shake:0;cam.position.copy(pA).add(V((Math.random()-.5)*sh,(Math.random()-.5)*sh,(Math.random()-.5)*sh));if(cam.position.y<.5)cam.position.y=.5;cam.lookAt(lA)}
// ---------- game state
let A,kit,world,fx,snd=new Snd(),game=new Game(),tabs=new Map(),mode={kind:'ai',side:0,level:1},phase='title',busy=true,sel=null,opts=[],worker=null,token=0,eye=0,setups=[null,null],log=[],rev={},over=false;
// kind: 'ai' | 'pass' (one phone) | 'net'. eye: whose secret ranks this screen may show.
const sqPos=s=>V((s%10-4.5)*SQ,0,(4.5-(s/10|0))*SQ),foeOf=s=>s^1,yawOf=s=>s?Math.PI:0,label=k=>k===null?'Unknown':k===0||k===11?NAMES[k]:NAMES[k]+' '+num(k);
const marks=[],mTex={};
function markers(){const mk=f=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.translate(128,128);f(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t},glow=(x,b,c)=>{x.shadowBlur=b;x.shadowColor=c;x.strokeStyle=x.fillStyle=c};
  mTex.move=mk(x=>{glow(x,22,'#ffd58a');x.lineWidth=10;x.beginPath();x.arc(0,0,44,0,7);x.stroke();x.beginPath();x.arc(0,0,14,0,7);x.fill()});mTex.take=mk(x=>{glow(x,26,'#ff3b1f');x.lineWidth=12;x.strokeRect(-104,-104,208,208);for(let i=0;i<4;i++){x.rotate(Math.PI/2);x.beginPath();x.moveTo(-104,-104);x.lineTo(-50,-104);x.lineTo(-104,-50);x.fill()}});
  mTex.sel=mk(x=>{glow(x,26,'#ffc24d');x.lineWidth=12;x.strokeRect(-106,-106,212,212)});mTex.last=mk(x=>{const g=x.createRadialGradient(0,0,60,0,0,140);g.addColorStop(0,'rgba(255,214,140,.06)');g.addColorStop(1,'rgba(255,214,140,.5)');x.fillStyle=g;x.fillRect(-112,-112,224,224)});
  const g=new THREE.PlaneGeometry(SQ*.97,SQ*.97).rotateX(-Math.PI/2);for(let i=0;i<40;i++){const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:mTex.move,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));o.position.y=.05;o.visible=false;o.renderOrder=5;scene.add(o);marks.push(o)}}
function showMarks(){let i=0;const put=(s,k,b)=>{const o=marks[i++];if(!o)return;o.visible=true;o.material.map=mTex[k];o.material.color.setScalar(b);const p=sqPos(s);o.position.x=p.x;o.position.z=p.z;o.userData.k=k},h=game.hist[game.hist.length-1];if(phase==='play'&&h){put(h.f,'last',.8);put(h.t,'last',.8)}if(sel!==null){put(sel,'sel',1.8);for(const t of opts)put(t,game.b[t]?'take':'move',2)}while(i<marks.length)marks[i++].visible=false}
// a piece shows its rank to its owner, or once a battle has revealed it
const seen=p=>p.k!==null&&(p.kn||p.s===eye||over)?p.k:null;
function faces(){for(const[id,t]of tabs){const p=game.b.find(q=>q&&q.id===id);if(p)t.show(seen(p))}}
function build(){for(const t of tabs.values())t.dispose();tabs.clear();game.b.forEach((p,s)=>{if(!p)return;const t=new Piece(kit,p.s);t.g.position.copy(sqPos(s));t.show(seen(p));scene.add(t.g);tabs.set(p.id,t)})}
function info(t){$('info').textContent=t||'';$('info').hidden=!t}
let sayT;function say(t){$('say').textContent=t;$('say').classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>$('say').classList.remove('on'),1700)}
function hud(){const t=game.t,left=s=>40-game.lost[s].length;$('turn').dataset.c=phase==='setup'?eye:t;
  $('turn').textContent=over?'War over':phase==='setup'?'Hide your army':mode.kind==='net'?(net?.peer?.left?'Your friend left':t===mode.side?(net&&!net.linked?'Reconnecting':'Your move'):net?.away?'Waiting for your friend':"Your friend's move"):mode.kind==='ai'?(t===mode.side?'Your move':'The enemy is planning'):(t?'Violet to move':'Jade to move');
  $('l0').textContent=phase==='play'?left(0)+' left':'';$('l1').textContent=phase==='play'?left(1)+' left':'';$('setacts').hidden=phase!=='setup'||waiting;$('fallen').hidden=phase!=='play';$('skip').hidden=!fighting}
// ---------- moving and fighting
async function glide(t,to,{lift=.42,d}={}){const a=t.pos.clone(),L=a.distanceTo(to),dur=d||clamp(.22+L*.085,.3,.95);snd.whoosh(.25);await Time.tween(dur,u=>{const e=smooth(u);t.g.position.lerpVectors(a,to,e);t.g.position.y=lerp(a.y,to.y,e)+Math.sin(Math.PI*u)*lift;t.g.rotation.x=Math.sin(Math.PI*u)*-.10});t.g.rotation.x=0}
function land(t){snd.thud(.45);snd.noise('bandpass',1500,500,.06,.35,2);fx.dust(V(t.pos.x,.06,t.pos.z),5,.55,1.1)}
let fighting=false;
async function battle(at,dt,ak,dk,r,target){ // both pieces rise and turn to the viewer, then the stronger one strikes
  fighting=true;hud();const vy=yawOf(eye),right=V(Math.cos(vy),0,-Math.sin(vy)),fwd=V(Math.sin(vy),0,Math.cos(vy)),c=sqPos(target).setY(2.7),A0=c.clone().addScaledVector(right,-1.0),D0=c.clone().addScaledVector(right,1.0),por=innerWidth<innerHeight;
  if(opt.cine)orb.shot={t:0,f:(t,p,l)=>{const a=Math.sin(t*.5)*.12;p.copy(c).addScaledVector(fwd,(por?9.4:5.2)-t*.12).addScaledVector(right,a*4);p.y=c.y+1.75;l.copy(c);l.y+=por?.2:.62}};
  const turnTo=(t,y)=>{const a=t.g.rotation.y,k=((y-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return Time.tween(.55,u=>t.g.rotation.y=a+k*smooth(u))};
  await Promise.all([glide(at,A0,{lift:.5,d:.7}),glide(dt,D0,{lift:.3,d:.7})]);const hidA=at.k===null,hidD=dt.k===null;
  at.g.rotation.y+=hidA?0:0;await Promise.all([turnTo(at,vy+.16),turnTo(dt,vy-.16),Time.tween(.55,u=>{if(u>.3){if(at.k===null)at.show(ak);if(dt.k===null)dt.show(dk)}})]);snd.clang(.55);
  $('vs').innerHTML='';for(const[t,k]of[[at,ak],[dt,dk]]){const e=document.createElement('b');e.textContent=label(k);e.dataset.c=t.side;$('vs').append(e)}$('vs').hidden=false;await Time.wait(1.05);
  const W=r===1?at:dt,L=r===1?dt:at,wk=r===1?ak:dk,lk=r===1?dk:ak;
  const shatter=(t,k=1)=>{const p=t.pos.clone();p.y+=.8;kit.shard.color.set(t.side?0x6d5c78:0xe8d8c0);fx.debris(p,30,2.6*k);fx.sparks(p,30);fx.burst(0,p,9,{c:t.side?[.13,.07,.17]:[.42,.38,.32],sp:1.6,life:1.1,s0:.2,s1:.9,a:.5,g:-.6,dr:2});snd.crash();snd.clang(1);fx.shake=.26;Time.slow(.3,.25);t.g.visible=false};
  const ram=async(w,l,pull=.55,d=.13)=>{const a=w.pos.clone(),b=l.pos.clone(),dir=b.clone().sub(a).normalize(),tilt=dir.dot(right)>0?-1:1;await Time.tween(.34,u=>{w.g.position.copy(a).addScaledVector(dir,-pull*smooth(u));w.g.rotation.z=tilt*-.22*smooth(u)});snd.whoosh();await Time.tween(d,u=>{w.g.position.copy(a).addScaledVector(dir,-pull+(pull+1.15)*u*u);w.g.rotation.z=tilt*lerp(-.22,.42,u)});return()=>Time.tween(.4,u=>{w.g.position.copy(a).addScaledVector(dir,1.15*(1-smooth(u)));w.g.rotation.z=tilt*.42*(1-smooth(u))})};
  if(r===0){const a=at.pos.clone(),b=dt.pos.clone();await Time.tween(.34,u=>{at.g.position.copy(a).addScaledVector(right,-.5*smooth(u));dt.g.position.copy(b).addScaledVector(right,.5*smooth(u))});snd.whoosh();await Time.tween(.12,u=>{at.g.position.copy(a).addScaledVector(right,-.5+1.1*u*u);dt.g.position.copy(b).addScaledVector(right,.5-1.1*u*u)});shatter(at);shatter(dt)}
  else if(wk===11){for(let i=0;i<14;i++){fx.fire(W.pos.clone().add(V(0,.7,0)),1.6)}snd.thunder();fx.flash(W.pos.clone().add(V(0,1,1)),0xff8a3a,220);fx.burst(1,W.pos.clone().add(V(0,.8,0)),40,{c:[9,3,.6],sp:5,up:3,life:.9,s0:.05,s1:.01,st:2});shatter(L,1.7)}
  else if(lk===11){for(let i=0;i<3;i++){snd.clang(.45);fx.sparks(L.pos.clone().add(V(0,.9,.2)),12);await Time.tween(.2,u=>{W.g.rotation.x=Math.sin(u*Math.PI)*.35})}W.g.rotation.x=0;snd.creak(2);shatter(L,.5)}
  else if(lk===0){snd.horn();await Time.tween(.8,u=>{L.g.rotation.x=-1.3*u*u;W.g.position.y=2.7+.3*Math.sin(u*3);if(Math.random()<.6)fx.burst(1,L.pos.clone().add(V(0,1,0)),2,{c:[7,4,1],sp:1.5,up:2,life:1,s0:.04,s1:.01})});shatter(L)}
  else if(wk===1&&lk===10){const a=W.pos.clone();fx.burst(0,a.clone().add(V(0,.8,0)),16,{c:[.03,.03,.035],sp:1.2,life:1.1,s0:.35,s1:1.1,a:.8,g:.2,dr:2});W.g.visible=false;await Time.wait(.42);W.g.position.copy(L.pos).addScaledVector(fwd,-.75).setY(3.1);W.g.visible=true;fx.burst(0,W.pos.clone(),10,{c:[.03,.03,.035],sp:1,life:.8,s0:.3,s1:.8,a:.7,g:.2,dr:2});await Time.wait(.22);snd.whoosh();shatter(L);await Time.wait(.45)}
  else if(wk>=9){const a=W.pos.clone(),b=L.pos.clone();await Time.tween(.42,u=>{const e=smooth(u);W.g.position.lerpVectors(a,b.clone().setY(b.y+2.2),e);W.g.rotation.x=.5*e});snd.whoosh(1.2);await Time.tween(.13,u=>{W.g.position.y=b.y+2.2-2.2*u*u;W.g.rotation.x=.5-.5*u});snd.thunder();fx.shake=.4;shatter(L,1.5)}
  else if(wk===5){for(let i=0;i<3;i++){snd.whoosh(.7);const a=W.pos.clone().add(V(0,1,.15)),b=L.pos.clone().add(V(0,.9,.15));await Time.tween(.16,u=>{fx.add({k:1,p:a.clone().lerp(b,u),v:b.clone().sub(a).multiplyScalar(.8),l:.18,s0:.05,s1:.01,c:[8,5,1.5],al:1,g:0,dr:0,rot:0,rv:0,st:5})});snd.clang(.4);fx.sparks(b,10);L.g.rotation.z=(i%2?.12:-.12)}shatter(L)}
  else{const back=await ram(W,L,wk===2?1.1:.55,wk===2?.17:.13);shatter(L,wk>6?1.25:1);await back()}
  await Time.wait(.55);$('vs').hidden=true;orb.shot=null;
  if(r===0){at.dispose();dt.dispose()}else{L.dispose();W.g.rotation.x=W.g.rotation.z=0;const y0=W.g.rotation.y,y1=W.home,k=((y1-y0+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;await Promise.all([glide(W,sqPos(target),{lift:.2,d:.55}),Time.tween(.5,u=>W.g.rotation.y=y0+k*smooth(u))]);W.g.rotation.y=W.home;land(W)}
  fighting=false}
// ---------- turns
const isMine=()=>phase==='play'&&!over&&!busy&&(mode.kind==='pass'||game.t===mode.side);
async function play(m){const me=token;busy=true;sel=null;opts=[];info('');for(const o of marks)o.visible=false;const i=log.length,p=game.b[m.f],q=game.b[m.t],at=tabs.get(p.id),dt=q&&tabs.get(q.id);log.push([m.f,m.t,0]);let ak=p.k,dk=q?q.k:null;
  if(mode.kind==='net'){if(q)rev[i]=p.s===mode.side?ak:dk;share();if(q){if(p.s===mode.side)hud();const k=await reveal(i,me);if(me!==token)return;if(p.s===mode.side)dk=k;else ak=k}}hud();
  const fin=sqPos(m.t);if(q){await battle(at,dt,ak,dk,fight(ak,dk),m.t)}else{await glide(at,fin);land(at)}if(me!==token)return;
  const r=game.apply(m.f,m.t,ak,dk);if(r!==null){if(r>=0)tabs.delete(q.id);if(r<=0)tabs.delete(p.id)}faces();after(r)}
function after(){save();if(mode.kind==='net')keep();
  if(game.win!==null)return finish('banner');if(game.quiet>=160)return finish('draw');
  if(mode.kind!=='net'||game.t===mode.side){const s=game.status();if(s){if(mode.kind==='net'&&s==='stuck')net?.set({lost:true});return finish(s)}}
  busy=false;showMarks();hud();if(mode.kind==='ai'&&game.t!==mode.side)return ai();if(mode.kind==='pass')return setTimeout(((k)=>()=>k===token&&cover(game.t,()=>{busy=false;hud();showMarks()}))(token),busy=true&&900);if(mode.kind==='net')pump()}
function ai(){busy=true;hud();const me=token,t0=performance.now(),v=view(game,game.t),got=async m=>{const w=700-(performance.now()-t0);if(w>0)await new Promise(r=>setTimeout(r,w));if(me===token&&m)play(m)};if(worker){worker.onmessage=e=>got(e.data);worker.onerror=()=>{worker=null;got(think(v,mode.level))};worker.postMessage([v,mode.level])}else setTimeout(()=>got(think(v,mode.level)),30)}
async function boot(){try{const s=await(await fetch('rules.js')).text();worker=new Worker(URL.createObjectURL(new Blob([s.replace(/^export /gm,'')+'\nonmessage=e=>postMessage(think(e.data[0],e.data[1]))'],{type:'text/javascript'})))}catch{worker=null}}
function finish(why){over=true;busy=false;phase='over';store.set('game',null);faces();showMarks();hud();const w=game.win,you=mode.kind==='pass'?null:w===mode.side,me=token;setTimeout(()=>{if(me!==token)return;snd.horn();$('endt').textContent=w===null?'A draw':you===null?(w?'Violet wins the war':'Jade wins the war'):you?'Victory':'Defeat';
  $('endp').textContent=why==='draw'?'Eighty turns each passed without a battle.':why==='stuck'?(you===false?'You have no piece left that can move.':'The losing army has no piece left that can move.'):you===false?'The enemy took your Banner.':'The enemy Banner has fallen.';$('again').textContent=mode.kind==='net'?'Rematch':'Play again';$('end').hidden=false},900)}
function cover(s,then){const me=token;$('passt').textContent=s?'Violet':'Jade';$('pass').dataset.c=s;$('pass').hidden=false;eye=-1;faces();$('passgo').onclick=()=>{if(me!==token)return;$('pass').hidden=true;eye=s;faces();orb.yaw=yawOf(s);orb.cy=orb.yaw;then()}}
// ---------- setup
let waiting=false;
const orient=()=>{const po=innerWidth<innerHeight;orb.title=false;orb.shot=null;orb.yaw=yawOf(eye<0?0:eye);orb.pitch=po?.98:.84;orb.dist=po?23.5:26;orb.tx=orb.tz=0};
function begin(kind,side,level){token++;Time.list.length=0;fx.clear();mode={kind,side,level};phase='setup';over=false;fighting=waiting=false;busy=false;sel=null;opts=[];log=[];rev={};$('vs').hidden=true;$('title').hidden=$('end').hidden=$('pass').hidden=true;$('hud').hidden=false;eye=kind==='pass'?0:side;setups=[kind==='net'&&side?null:arrange(),kind==='net'&&!side?null:arrange()];game=new Game(...setups);build();orient();showMarks();info('Tap two of your pieces to swap them.');hud()}
function reshuffle(){if(phase!=='setup'||waiting)return;setups[eye]=arrange();sel=null;game=new Game(...setups);faces();for(const[id,t]of tabs)if(t.side===eye)Time.tween(.3,u=>t.g.position.y=Math.sin(u*Math.PI)*.4);snd.clang(.3);showMarks()}
function ready(){if(phase!=='setup'||waiting)return;sel=null;showMarks();snd.horn();if(mode.kind==='pass'&&eye===0){waiting=true;return cover(1,()=>{waiting=false;info('Tap two of your pieces to swap them.');hud()})}
  if(mode.kind==='net'){waiting=true;info('Waiting for your friend to finish hiding their army.');hud();net.set({ready:true,g:gno,m:[],r:{},lost:false});keep();return tryStart()}war()}
function war(ms){phase='play';waiting=false;busy=false;info('');say('To war');if(mode.kind==='pass'&&!ms){busy=true;hud();return cover(0,()=>{busy=false;hud();save()})}hud();save();if(mode.kind==='ai'&&game.t!==mode.side)ai();if(mode.kind==='net')pump()}
function save(){if(mode.kind!=='net'&&phase==='play')store.set('game',{mode,setups,m:log})}
function resume(g){begin(g.mode.kind,g.mode.side,g.mode.level);setups=g.setups;game=new Game(...setups);for(const m of g.m||[]){if(game.win!==null)break;game.apply(m[0],m[1]);log.push(m)}phase='play';if(mode.kind==='pass')eye=-1;build();info('');showMarks();const s=game.status();if(s)return finish(s);hud();if(mode.kind==='pass'){busy=true;cover(game.t,()=>{busy=false;hud()})}else if(game.t!==mode.side)ai()}
// ---------- picking
const ray=new THREE.Raycaster();
function pick(x,y){ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);const o=ray.ray.origin,d=ray.ray.direction;let best=null,bd=1e9;game.b.forEach((p,s)=>{if(!p)return;const c=sqPos(s);for(const[h,w]of[[.4,.62],[.9,.58],[1.4,.42]]){const t=o.clone().sub(c).setY(o.y-h).dot(d)*-1,q=o.clone().addScaledVector(d,t).sub(c);q.y-=h;const e=q.length();if(e<w&&t<bd){bd=t;best=s}}});const t=-o.y/d.y,gx=o.x+d.x*t,gz=o.z+d.z*t;let g=null;if(t>0&&Math.max(Math.abs(gx),Math.abs(gz))<HALF)g=Math.min(9,Math.floor(5-gz/SQ))*10+Math.min(9,Math.floor(gx/SQ+5));return{u:best,g}}
function tap(x,y){if(fighting){Time.rush=4;return}const{u,g}=pick(x,y);
  if(phase==='setup'){if(waiting)return;const s=[u,g].find(s=>s!==null&&game.b[s]?.s===eye);if(s===undefined)return;if(sel===null||sel===s){sel=sel===s?null:s;info(sel===null?'Tap two of your pieces to swap them.':label(game.b[s].k)+'. '+ABOUT[game.b[s].k]);snd.clang(.18);return showMarks()}
    const a=game.b[sel],b=game.b[s],ta=tabs.get(a.id),tb=tabs.get(b.id);game.b[sel]=b;game.b[s]=a;const i=place(eye,sel),j=place(eye,s),S=setups[eye];[S[i],S[j]]=[S[j],S[i]];glide(ta,sqPos(s)).then(()=>land(ta));glide(tb,sqPos(sel),{lift:.8});sel=null;info('Tap two of your pieces to swap them.');return showMarks()}
  if(phase!=='play')return;const own=s=>s!==null&&game.b[s]?.s===game.t,can=s=>s!==null&&sel!==null&&opts.includes(s);
  const tell=s=>{const p=game.b[s],k=p&&seen(p);info(!p?'':k===null?(p.mv?'Unknown enemy. It has moved, so it is not a Trap or the Banner.':'Unknown enemy. It has not moved yet.'):label(k)+'. '+ABOUT[k])};
  if(isMine()){if(can(u)||can(g))return play({f:sel,t:can(u)?u:g});const s=own(u)?u:own(g)?g:null;if(s!==null){sel=sel===s?null:s;opts=sel===null?[]:game.from(s);tell(s);if(sel===null)info('');snd.clang(.18);return showMarks()}}sel=null;opts=[];showMarks();u!==null?tell(u):info('')}
const pts=new Map();let moved=0,pinch=0;cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1)moved=0;pinch=0;if(opt.sound)snd.start()});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p){cv.style.cursor=phase==='setup'||isMine()?'pointer':'grab';return}const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);if(orb.title)return;
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)orb.dist=clamp(orb.dist*pinch/d,5,40);pinch=d;const k=orb.cd*.0008,c=Math.cos(orb.yaw),s=Math.sin(orb.yaw);orb.tx=clamp(orb.tx-(dx*c+dy*s)*k,-9,9);orb.tz=clamp(orb.tz-(-dx*s+dy*c)*k,-9,9)}else if(moved>8){if(e.shiftKey||e.buttons===2){const k=orb.cd*.0016,c=Math.cos(orb.yaw),s=Math.sin(orb.yaw);orb.tx=clamp(orb.tx-(dx*c+dy*s)*k,-9,9);orb.tz=clamp(orb.tz-(-dx*s+dy*c)*k,-9,9)}else{orb.yaw-=dx*.006;orb.pitch=clamp(orb.pitch+dy*.005,.10,1.5)}}});
const up=e=>{if(pts.delete(e.pointerId)&&e.type==='pointerup'&&moved<9&&!pts.size)tap(e.clientX,e.clientY);pinch=0};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('wheel',e=>{e.preventDefault();orb.dist=clamp(orb.dist*Math.exp(e.deltaY*.0011),5,40)},{passive:false});
addEventListener('keydown',e=>{if(e.target.matches('button,select,input'))return;if(e.key==='Escape'){sel=null;opts=[];showMarks()}if(e.key==='ArrowLeft')orb.yaw-=.2;if(e.key==='ArrowRight')orb.yaw+=.2;if(e.key==='ArrowUp')orb.pitch=clamp(orb.pitch+.1,.1,1.5);if(e.key==='ArrowDown')orb.pitch=clamp(orb.pitch-.1,.1,1.5)});
// ---------- online play
let net=null,gno=0;const share=()=>{if(net){net.set({g:gno,m:log,r:rev,ready:true});keep()}},sideOf=()=>(net.role==='h'?0:1)^(gno&1),link=()=>location.origin+location.pathname+'#join-'+net.code;
const pane=(k,t)=>{for(const x of['pick','wait'])$('on_'+x).hidden=x!==k;$('onmsg').textContent=t||''};
function keep(){store.set('net',net?{code:net.code,role:net.role,id:net.id,to:net.me.to,g:gno,set:setups[mode.side],me:net.me,pr:net.peer?.g===gno?net.peer.r:{}}:null)}
async function reveal(i,me){while(me===token){const p=net?.peer;if(p&&p.g===gno&&p.r&&p.r[i]!=null)return p.r[i];hud();await new Promise(r=>setTimeout(r,120))}}
function leave(){if(net){net.close(true);net=null}store.set('net',null);if(location.hash.startsWith('#join'))history.replaceState(null,'',location.pathname)}
function connect(code,role,old){net?.close();net=new Net(code,role,old?.id,onNet);gno=old?.g||0;if(old){Object.assign(net.me,old.me,{left:false});net.me.to=old.to}const n=net;$('online').hidden=false;$('oncode').textContent=code;$('oncode').parentElement.hidden=role!=='h';pane('wait',role==='h'?'Connecting':'Looking for the battle');n.open().catch(()=>{if(net===n)pane('pick','Could not reach the online service. Check your connection and try again.')});setTimeout(()=>{if(net===n&&!n.peer)$('onmsg').textContent=!n.linked?'Still trying to connect. Check your signal.':role==='h'?'Waiting for your friend to join':'No answer yet. Check the code, and keep this open while your friend opens the game.'},11000)}
const inNet=()=>mode.kind==='net'&&phase!=='title';
function onNet(ev,s){if(!net)return;if(ev==='link'){if(!net.peer&&net.linked&&net.role==='h')$('onmsg').textContent='Waiting for your friend to join';if(inNet())hud();return}if(ev==='full'){net.close();net=null;pane('pick','That battle already has two players. Ask for a new code.');return}if(ev==='ping'){if(inNet())hud();return}
  if(s.left){if(inNet()){hud();say('Your friend left')}else if(net.role==='g'){net.close();net=null;pane('pick','That battle is over. Ask for a new code.')}return}
  if(!inNet()){gno=Math.max(gno,s.g);return enter()}if(s.g>gno){gno=s.g;enter();return say('Rematch')}
  if(s.lost&&phase==='play'&&!busy){game.win=mode.side;return finish('stuck')}tryStart();pump();hud()}
function enter(){$('online').hidden=true;begin('net',sideOf(),0);net.set({g:gno,m:[],r:{},ready:false,lost:false});keep();snd.horn();say(mode.side?'You are Violet':'You are Jade')}
function tryStart(){if(phase==='setup'&&waiting&&net?.peer?.ready&&net.peer.g===gno){war()}}
function pump(){const p=net?.peer;if(!p||phase!=='play'||busy||over||p.g!==gno||game.t===mode.side||p.m.length<=log.length)return;const m=p.m[log.length],a=game.b[m[0]];if(!a||a.s===mode.side||!game.from(m[0]).includes(m[1]))return;play({f:m[0],t:m[1]})}
// after a reload: rebuild the war from both players' logs, then carry on from any battle still waiting for a rank
function rejoin(o){const me=o.me;$('online').hidden=true;begin('net',sideOf(),0);setups[mode.side]=o.set;game=new Game(...setups);if(!me.ready){build();return}log=[];rev=me.r||{};let i=0,wait=null;for(;i<me.m.length;i++){const[f,t]=me.m[i],p=game.b[f],q=game.b[t];if(q){const mine=p.s===mode.side,k=o.pr?.[i];if(k==null){wait={f,t};break}rev[i]=mine?p.k:q.k;game.apply(f,t,mine?p.k:k,mine?k:q.k)}else game.apply(f,t);log.push(me.m[i])}build();info('');
  if(!me.m.length){waiting=true;info('Waiting for your friend to finish hiding their army.');hud();return tryStart()}phase='play';hud();showMarks();if(wait)return play(wait);if(game.win!==null)return finish('banner');busy=false;pump()}
function rematch(){if(!net||net.peer?.left)return say('Your friend left');gno++;enter()}
const hosted=()=>!!window.KF_RELAYS||!/claude/.test(location.hostname+(window.claude?'claude':''));
function netUi(){$('friend').onclick=()=>{opt.sound&&snd.start();$('online').hidden=false;if(hosted())pane('pick');else{pane('',"Online battles run on the game's own website. Open it in your browser:");$('site').hidden=false}};
  $('host').onclick=()=>connect(newCode(),'h');$('join').onsubmit=e=>{e.preventDefault();const c=cleanCode($('code').value);if(c.length!==6)return pane('pick','The code has 6 letters and numbers.');$('code').blur();connect(c,'g')};
  $('onx').onclick=()=>{leave();$('online').hidden=true};$('send').onclick=async()=>{const u=link();try{if(navigator.share){await navigator.share({title:'Veiled Armies',text:'Fight me in Veiled Armies. Code '+net.code,url:u});return}}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(u);$('onmsg').textContent='Link copied. Send it to your friend.'}catch{$('onmsg').textContent=u}};
  if(!hosted())return;const h=/^#join-([A-Za-z0-9]{6})$/.exec(location.hash),o=store.get('net',null);if(o?.me&&(!h||cleanCode(h[1])===o.code)){connect(o.code,o.role,o);if(o.to&&o.set)rejoin(o)}else if(h)connect(cleanCode(h[1]),'g')}
// ---------- interface
function ui(){const seg=(id,k)=>{const el=$(id);el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;for(const x of el.children)x.setAttribute('aria-pressed',x===b);k(b.dataset.v)})};let lvl=1;seg('slvl',v=>{lvl=+v});const go=(k,s)=>{opt.sound&&snd.start();snd.horn();begin(k,s,lvl)};
  $('go').onclick=()=>go('ai',0);$('same').onclick=()=>go('pass',0);const g=store.get('game',null);if(g?.m?.length){$('cont').hidden=false;$('cont').onclick=()=>{opt.sound&&snd.start();resume(g)}}
  $('shuffle').onclick=reshuffle;$('ready').onclick=ready;$('skip').onclick=()=>{Time.rush=4};let vi=0;$('cam').onclick=()=>{vi=(vi+1)%3;const b=yawOf(eye<0?0:eye),po=innerWidth<innerHeight;[[b,po?.98:.84,po?23.5:26],[b+.5,.42,13],[b,1.5,po?22:23]][vi].forEach((x,i)=>orb[['yaw','pitch','dist'][i]]=x);orb.tx=orb.tz=0};
  const roll=()=>{const T=$('ranks');T.textContent='';const s=mode.kind==='pass'?0:mode.side;for(const k of[10,9,8,7,6,5,4,3,2,1,11,0]){const r=document.createElement('tr');const n=x=>COUNT[k]-game.lost[x].filter(y=>y===k).length;for(const v of[k&&k<11?num(k):'',NAMES[k],n(s),n(s^1)]){const d=document.createElement('td');d.textContent=v;r.append(d)}T.append(r)}$('hy').textContent=mode.kind==='pass'?'Jade':'Yours';$('ht').textContent=mode.kind==='pass'?'Violet':'Enemy'};
  $('fallen').onclick=()=>{$('roll').hidden=!$('roll').hidden;$('set').hidden=true;roll()};$('rollx').onclick=()=>$('roll').hidden=true;$('how').onclick=()=>$('rules').hidden=false;$('rulesx').onclick=()=>$('rules').hidden=true;
  $('menu').onclick=()=>{$('set').hidden=!$('set').hidden;$('roll').hidden=true};$('close').onclick=()=>$('set').hidden=true;const home=()=>{leave();token++;Time.list.length=0;for(const i of['set','end','pass','hud','roll','vs'])$(i).hidden=true;$('title').hidden=false;demo()};$('new').onclick=home;$('again').onclick=()=>mode.kind==='net'?rematch():home();$('look').onclick=()=>{$('end').hidden=true};
  for(const k of['cine','sound','fast']){const c=$('o_'+k);c.checked=opt[k];c.onchange=()=>{opt[k]=c.checked;store.set('opt',opt);if(k==='sound'){snd.set(c.checked);c.checked&&snd.start()}}}snd.on=opt.sound;const q=$('o_q');q.value=opt.q;q.onchange=()=>{opt.q=+q.value;store.set('opt',opt);save();$('qnote').hidden=false}}
function demo(){phase='title';orb.title=true;orb.shot=null;over=false;fighting=false;busy=true;sel=null;opts=[];mode={kind:'ai',side:0,level:1};eye=0;game=new Game(arrange(),arrange());build();showMarks()}
// ---------- loop
let shf=0,last=0,clock=0,slowF=0,frames=0,acc=0;
function frame(now){requestAnimationFrame(frame);const raw=now-last,dt=Math.min(.05,raw/1000||.016);last=now;tick(dt);frames++;acc+=raw;if(frames>=50){const ms=acc/frames;frames=acc=0;if(ms>31&&ms<400&&++slowF>1&&dpr>.75){dpr=Math.max(.75,dpr*.85);slowF=0;size()}}}
function tick(dt,draw=true){if(Time.sl>0){Time.sl-=dt;if(Time.sl<=0)Time.k=1}if(Time.rush>1&&!fighting)Time.rush=1;const g=dt*Time.k*Time.rush*(opt.fast?1.6:1);clock+=g;const n=Math.max(1,Math.ceil(g/.034));for(let i=0;i<n;i++)Time.step(g/n);world.update(clock);fx.cam=cam;fx.update(g,world);camera(dt,clock);for(const o of marks)if(o.visible&&o.userData.k!=='last')o.material.opacity=.78+.22*Math.sin(clock*4);
  if(draw){if(touch){R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=(shf=(shf+1)%2)===0}if(comp){grade.uniforms.t.value=clock%7;grade.uniforms.hit.value=Math.min(1,fx.shake*3);comp.render()}else R.render(scene,cam)}}
async function start(){addEventListener('resize',size);const fonts=document.fonts?.load?Promise.race([document.fonts.load('700 40px "Grenze Gotisch"','abcdefghij1234567890'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}):0;
  try{A=await load(p=>{$('bar').style.width=(p*100).toFixed(0)+'%';$('loadmsg').textContent=p<1?`Carving the pieces, ${Math.round(p*100)}%`:'Raising the banners'},touch&&opt.q<2)}catch(e){$('loadmsg').textContent='Some of the game files did not load. Check your connection and reload the page.';throw e}await fonts;
  const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromEquirectangular(A.tex.env).texture;scene.environmentIntensity=1.35;kit=new Kit(A.tex);fx=new FX(scene,kit,opt.q);world=new World(scene,A,kit,opt.q,touch);markers();setup();ui();boot();demo();netUi();await R.compileAsync(scene,cam).catch(()=>{});$('load').classList.add('gone');if(phase==='title')$('title').hidden=false;setTimeout(()=>$('load').remove(),900);requestAnimationFrame(t=>{last=t;frame(t)})}
start();
