// Chess rules and AI. Works as a module and, with "export" stripped, as a worker script.
// Squares use 0x88 numbering: sq = rank*16 + file. White is 0, black is 1.
const P=1,N=2,B=3,R=4,Q=5,K=6;                       // piece codes; black adds 8
const VAL=[0,100,325,335,500,975,0];
const DIR={[N]:[31,33,14,18,-31,-33,-14,-18],[B]:[15,17,-15,-17],[R]:[16,-16,1,-1],[Q]:[15,17,-15,-17,16,-16,1,-1],[K]:[15,17,-15,-17,16,-16,1,-1]};
const PST={
 1:[0,0,0,0,0,0,0,0, 5,10,10,-22,-22,10,10,5, 5,-5,-10,2,2,-10,-5,5, 0,0,2,24,24,2,0,0, 5,5,12,27,27,12,5,5, 12,12,22,32,32,22,12,12, 50,50,50,50,50,50,50,50, 0,0,0,0,0,0,0,0],
 2:[-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,5,5,0,-20,-40, -30,5,12,15,15,12,5,-30, -30,2,16,20,20,16,2,-30, -30,5,16,20,20,16,5,-30, -30,2,11,15,15,11,2,-30, -40,-20,0,0,0,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
 3:[-20,-10,-12,-10,-10,-12,-10,-20, -10,8,0,2,2,0,8,-10, -10,10,10,10,10,10,10,-10, -10,0,12,12,12,12,0,-10, -10,5,6,12,12,6,5,-10, -10,0,5,10,10,5,0,-10, -10,0,0,0,0,0,0,-10, -20,-10,-10,-10,-10,-10,-10,-20],
 4:[0,0,2,6,6,2,0,0, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 8,12,12,12,12,12,12,8, 0,0,0,0,0,0,0,0],
 5:[-20,-10,-10,-3,-3,-10,-10,-20, -10,0,2,0,0,0,0,-10, -10,3,4,4,4,4,0,-10, -3,0,4,5,5,4,0,-3, -5,0,4,5,5,4,0,-5, -10,0,4,4,4,4,0,-10, -10,0,0,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
 6:[20,32,12,0,0,12,34,20, 15,18,-4,-6,-6,-4,18,15, -12,-20,-20,-22,-22,-20,-20,-12, -20,-30,-30,-40,-40,-30,-30,-20, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30],
 7:[-50,-30,-25,-20,-20,-25,-30,-50, -30,-15,0,0,0,0,-15,-30, -25,0,20,28,28,20,0,-25, -20,5,28,38,38,28,5,-20, -20,5,28,38,38,28,5,-20, -25,5,20,28,28,20,5,-25, -30,-10,0,5,5,0,-10,-30, -50,-35,-25,-20,-20,-25,-35,-50]};
const CR=new Uint8Array(128).fill(15);CR[0]=13;CR[7]=14;CR[4]=12;CR[112]=7;CR[119]=11;CR[116]=3; // castling: 1 K, 2 Q, 4 k, 8 q
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export class Chess{
  constructor(fen=START){this.load(fen)}
  load(fen){
    const [b,t,c,e,h]=fen.split(' ');this.b=new Uint8Array(128);this.k=[0,0];let r=7,f=0;
    for(const ch of b){if(ch==='/'){r--;f=0}else if(ch>='1'&&ch<='8')f+=+ch;else{const lo=ch.toLowerCase(),p='.pnbrqk'.indexOf(lo),s=r*16+f++;this.b[s]=p|(ch===lo?8:0);if(p===K)this.k[ch===lo?1:0]=s}}
    this.t=t==='b'?1:0;this.c=[...'KQkq'].reduce((a,x,i)=>a|(c.includes(x)?1<<i:0),0);
    this.e=e&&e!=='-'?(+e[1]-1)*16+e.charCodeAt(0)-97:-1;this.h=+h||0;this.st=[];this.keys=[this.key()];return this}
  key(){let s='';for(let i=0;i<128;i+=i%16===7?9:1)s+=String.fromCharCode(97+this.b[i]);return s+this.t+this.c+(this.e<0?'':'e'+this.e%16)}
  attacked(s,by){
    const b=this.b,o=by<<3,d=by?16:-16;
    let q=s+d-1;if(!(q&136)&&b[q]===(P|o))return true;q=s+d+1;if(!(q&136)&&b[q]===(P|o))return true;
    for(const x of DIR[N]){q=s+x;if(!(q&136)&&b[q]===(N|o))return true}
    for(let i=0;i<8;i++){const x=DIR[Q][i],sl=i<4?B:R;q=s+x;if(!(q&136)&&b[q]===(K|o))return true;
      while(!(q&136)){const p=b[q];if(p){if(p===(sl|o)||p===(Q|o))return true;break}q+=x}}
    return false}
  check(c=this.t){return this.attacked(this.k[c],c^1)}
  pseudo(caps){
    const m=[],b=this.b,t=this.t,o=t<<3,add=(f,to,fl=0,pr=0)=>m.push({f,t:to,p:b[f]&7,c:fl===2?P:b[to]&7,fl,pr});
    for(let s=0;s<128;s++){if(s&136){s+=7;continue}const p=b[s];if(!p||p>>3!==t)continue;const k=p&7;
      if(k===P){const d=t?-16:16,last=t?0:7,pw=(to,fl)=>{if(to>>4===last)for(const q of caps?[Q]:[Q,R,B,N])add(s,to,fl,q);else add(s,to,fl)};
        let q=s+d;if(!b[q]&&(!caps||q>>4===last)){pw(q,0);if(!caps&&s>>4===(t?6:1)&&!b[q+d])add(s,q+d,1)}
        for(const x of[-1,1]){q=s+d+x;if(q&136)continue;if(b[q]&&b[q]>>3!==t)pw(q,0);else if(q===this.e)add(s,q,2)}}
      else{const sl=k!==N&&k!==K;for(const x of DIR[k]){let q=s+x;while(!(q&136)){const v=b[q];if(v){if(v>>3!==t)add(s,q);break}if(!caps)add(s,q);if(!sl)break;q+=x}}
        if(k===K&&!caps&&!this.check()){const r=t?112:0,cr=t?this.c>>2:this.c;
          if(cr&1&&!b[r+5]&&!b[r+6]&&!this.attacked(r+5,t^1))add(s,r+6,3);
          if(cr&2&&!b[r+3]&&!b[r+2]&&!b[r+1]&&!this.attacked(r+3,t^1))add(s,r+2,3)}}}
    return m}
  make(m){
    const b=this.b,t=this.t;this.st.push([this.c,this.e,this.h,b[m.t]]);
    b[m.t]=m.pr?m.pr|(t<<3):b[m.f];b[m.f]=0;if(m.fl===2)b[m.t+(t?16:-16)]=0;
    if(m.fl===3){const r=m.t&112;if((m.t&7)===6){b[r+5]=b[r+7];b[r+7]=0}else{b[r+3]=b[r];b[r]=0}}
    if(m.p===K)this.k[t]=m.t;this.c&=CR[m.f]&CR[m.t];this.e=m.fl===1?(m.f+m.t)/2:-1;this.h=m.p===P||m.c?0:this.h+1;this.t^=1}
  undo(m){
    const b=this.b;this.t^=1;const t=this.t,[c,e,h,cp]=this.st.pop();this.c=c;this.e=e;this.h=h;
    b[m.f]=m.p|(t<<3);b[m.t]=cp;if(m.fl===2)b[m.t+(t?16:-16)]=P|((t^1)<<3);
    if(m.fl===3){const r=m.t&112;if((m.t&7)===6){b[r+7]=b[r+5];b[r+5]=0}else{b[r]=b[r+3];b[r+3]=0}}
    if(m.p===K)this.k[t]=m.f}
  moves(){return this.pseudo(false).filter(m=>{this.make(m);const ok=!this.check(this.t^1);this.undo(m);return ok})}
  play(m){this.make(m);this.keys.push(this.key())}
  back(m){this.undo(m);this.keys.pop()}
  status(){ // '' while the game goes on
    if(!this.moves().length)return this.check()?'mate':'stalemate';
    if(this.h>=100)return'fifty';const k=this.keys[this.keys.length-1];if(this.keys.filter(x=>x===k).length>=3)return'repetition';
    const l=[];for(let s=0;s<128;s++)if(!(s&136)&&this.b[s]&&(this.b[s]&7)!==K)l.push([this.b[s]&7,((s>>4)+s)&1]);
    if(!l.length||(l.length===1&&(l[0][0]===N||l[0][0]===B))||(l.every(x=>x[0]===B&&x[1]===l[0][1])))return'material';return''}
  eval(){
    let s=0,ph=0;const b=this.b,bi=[0,0];
    for(let i=0;i<128;i++){if(i&136){i+=7;continue}const p=b[i]&7;if(p>1&&p<6)ph+=[0,0,1,1,2,4][p]}
    const end=1-Math.min(1,ph/24);
    for(let i=0;i<128;i++){if(i&136){i+=7;continue}const p=b[i];if(!p)continue;const k=p&7,c=p>>3,r=c?7-(i>>4):i>>4,j=r*8+(i&7);let v=VAL[k];
      if(k===K)v+=PST[6][j]*(1-end)+PST[7][j]*end;else v+=PST[k][j];
      if(k===P&&end>.3)v+=r*r*1.6*end;if(k===B&&++bi[c]===2)v+=30;
      if(k===R){let open=1;for(let y=(i&7);y<128;y+=16)if(b[y]===(P|(c<<3))){open=0;break}v+=open*18}
      s+=c?-v:v}
    return this.t?-s:s}
}
// ---- search
let nodes,stop,tt,killers,hist;
function order(ms,best,ply){for(const m of ms)m.s=best&&m.f===best.f&&m.t===best.t&&m.pr===best.pr?1e9:m.c?1e6+VAL[m.c]*10-VAL[m.p]:m.pr?9e5:killers[ply]===m.f*128+m.t?8e5:hist[m.f*128+m.t]||0;return ms.sort((a,b)=>b.s-a.s)}
function quies(g,a,b,d){
  if((++nodes&1023)===0&&Date.now()>stop)throw 0;const e=g.eval();if(e>=b)return b;if(e>a)a=e;if(d<=0)return a;
  for(const m of order(g.pseudo(true),null,0)){if(e+VAL[m.c]+200+(m.pr?800:0)<a)continue;g.make(m);if(g.check(g.t^1)){g.undo(m);continue}let s;try{s=-quies(g,-b,-a,d-1)}finally{g.undo(m)}if(s>=b)return b;if(s>a)a=s}
  return a}
function search(g,d,a,b,ply,nul){
  if((++nodes&1023)===0&&Date.now()>stop)throw 0;const ck=g.check();if(ck&&ply<30)d++;if(d<=0)return quies(g,a,b,8);if(g.h>=100)return 0;
  const key=g.key(),h=tt.get(key),a0=a;if(ply>1&&g.keys.includes(key))return 0;
  if(h&&h.d>=d&&ply){if(h.f===0)return h.s;if(h.f===1&&h.s>=b)return h.s;if(h.f===2&&h.s<=a)return h.s}
  if(nul&&!ck&&d>=3&&ply&&g.eval()>=b){const e=g.e;g.e=-1;g.t^=1;let s;try{s=-search(g,d-3,-b,-b+1,ply+1,false)}finally{g.t^=1;g.e=e}if(s>=b)return b}
  let best=null,bs=-1e9,n=0;
  for(const m of order(g.pseudo(false),h&&h.m,ply)){g.make(m);if(g.check(g.t^1)){g.undo(m);continue}n++;let s;
    try{if(n===1)s=-search(g,d-1,-b,-a,ply+1,true);else{const r=d>=3&&n>4&&!m.c&&!m.pr&&!ck?1:0;s=-search(g,d-1-r,-a-1,-a,ply+1,true);if(s>a&&(r||s<b))s=-search(g,d-1,-b,-a,ply+1,true)}}finally{g.undo(m)}
    if(s>bs){bs=s;best=m}if(s>a)a=s;if(a>=b){if(!m.c){killers[ply]=m.f*128+m.t;hist[m.f*128+m.t]=(hist[m.f*128+m.t]||0)+d*d}break}}
  if(!n)return ck?-1e6+ply:0;
  if(tt.size>3e5)tt.clear();tt.set(key,{d,s:bs,m:best,f:bs>=b?1:bs<=a0?2:0});return bs}
export function think(state,level){ // level 0..2
  const g=new Chess(state.fen);for(const m of state.moves)g.play(m);
  const root=g.moves();if(!root.length)return null;
  const time=[250,1100,2600][level],maxD=[2,4,30][level];nodes=0;stop=Date.now()+time;tt=new Map();killers=[];hist={};
  let best=root[Math.random()*root.length|0],scored=new Map();
  try{for(let d=1;d<=maxD;d++){let a=-1e9,b=null;const now=new Map(),list=root.slice().sort((x,y)=>(x===best?-1:y===best?1:(scored.get(y)??0)-(scored.get(x)??0)));
    for(const m of list){g.make(m);let s;try{const k=g.key();s=g.keys.filter(x=>x===k).length>=2?0:-search(g,d-1,-1e9,level<2?1e9:-a,1,true)}finally{g.undo(m)}now.set(m,s);if(s>a){a=s;b=m;if(level===2&&d>1)best=m}}
    best=b;scored=now;if(a>9e5)break}}catch(e){if(e!==0)throw e} // only finished depths count
  if(level<2){const top=Math.max(...scored.values()),win=[90,22][level],c=[...scored].filter(([,s])=>s>=top-win);if(c.length&&top<9e5)best=c[Math.random()*c.length|0][0]}
  delete best.s;return best}
