// Veiled Armies: rules and computer opponent. Plain script with exports, so it also runs in a worker.
// Strength inside the code: 10 Warlord ... 1 Assassin, 11 Trap, 0 Banner. null means "not known to this player".
// Players see num(k): 1 is the strongest (Warlord) and 10 the weakest, so the lower number wins.
export const num=k=>11-k;
export const NAMES=['Banner','Assassin','Rider','Sapper','Spearman','Archer','Swordsman','Captain','Knight','Champion','Warlord','Trap'];
export const COUNT=[1,1,7,5,5,5,4,3,2,1,1,5]; // 40 pieces
export const ABOUT=['Lose it and you lose the war. It cannot move.','Kills the Warlord if it strikes first.','Rides any distance in a straight line.','The only piece that can clear a Trap.','Beats 8, 9 and 10.','Beats 7, 8, 9 and 10.','Beats 6 to 10.','Beats 5 to 10.','Beats 4 to 10.','Only the Warlord beats it.','Beats every number. Fears Traps and the Assassin.','Destroys any attacker except a Sapper. It cannot move.'];
export const N=10,WATER=[44,45,54,55],RUIN=[42,52,47,57],SOLID=new Set([...WATER,...RUIN]);
const WORTH=[900,14,5,11,5,7,10,15,24,38,55,8],DIRS=[1,-1,10,-10];
const step=(s,d)=>{const t=s+d;if(t<0||t>99||SOLID.has(t))return -1;if((d===1||d===-1)&&(t/10|0)!==(s/10|0))return -1;return t};
export const fight=(a,d)=>d===0?1:d===11?(a===3?1:-1):a===1&&d===10?1:a===d?0:a>d?1:-1; // 1 attacker wins, -1 defender, 0 both fall
export const place=(side,i)=>side?99-i:i; // i counts from your own back row
export class Game{
  constructor(a,b){this.b=Array(100).fill(null);this.t=0;this.quiet=0;this.hist=[];this.lost=[[],[]];this.win=null;let id=0;[a,b].forEach((set,s)=>{for(let i=0;i<40;i++)this.b[place(s,i)]={id:id++,s,k:set?set[i]:null,mv:0,kn:false}})}
  // the same piece may not shuttle between two squares more than three turns running
  shuttle(f,t){const h=this.hist,n=h.length,a=h[n-2],b=h[n-4],c=h[n-6];return !!(a&&b&&c&&a.f===t&&a.t===f&&b.f===f&&b.t===t&&c.f===t&&c.t===f)}
  from(s){const p=this.b[s],o=[];if(!p||p.k===0||p.k===11)return o;const far=p.k===2||p.k===null;
    for(const d of DIRS){let t=step(s,d);while(t>=0){const q=this.b[t];if(q){if(q.s!==p.s&&!this.shuttle(s,t))o.push(t);break}if(!this.shuttle(s,t))o.push(t);if(!far)break;t=step(t,d)}}return o}
  moves(side=this.t){const o=[];for(let s=0;s<100;s++)if(this.b[s]&&this.b[s].s===side)for(const t of this.from(s))o.push({f:s,t});return o}
  // play a move whose ranks are known; returns the battle result or null
  apply(f,t,ak,dk){const p=this.b[f],q=this.b[t];let r=null;if(ak!=null)p.k=ak;if(Math.abs(f-t)>1&&Math.abs(f-t)!==10){p.k=2;p.kn=true}p.mv++;
    if(q){if(dk!=null)q.k=dk;p.kn=q.kn=true;r=fight(p.k,q.k);this.b[f]=null;if(r>=0)this.lost[q.s].push(q.k);if(r<=0)this.lost[p.s].push(p.k);if(r===1)this.b[t]=p;if(r===0)this.b[t]=null;if(r===1&&q.k===0)this.win=p.s;this.quiet=0}else{this.b[t]=p;this.b[f]=null;this.quiet++}
    this.hist.push({f,t,r});this.t^=1;return r}
  // '' while the war goes on. Only call with every rank of the side to move known.
  status(){if(this.win!==null)return'banner';if(this.quiet>=160)return'draw';if(!this.moves().length){this.win=this.t^1;return'stuck'}return''}
}
const rnd=n=>Math.random()*n|0,shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
export function arrange(){ // a sensible random setup: guarded banner, strength spread forward
  const o=Array(40).fill(null),left=COUNT.slice(),put=(i,k)=>{o[i]=k;left[k]--};const b=rnd(10);put(b,0);for(const i of shuffle([b-1,b+1,b+10]))if(i>=0&&i<40&&(i>=10||(i/10|0)===0)&&o[i]===null&&Math.random()<.85)put(i,11);
  const row=k=>k===11?[5,5,3,0]:k===3?[5,4,2,.4]:k===2?[2,2,3,5]:k===1?[3,5,2,0]:k===10?[1,4,3,.6]:k===9?[0,2,4,3]:k===8?[1,3,4,3]:[1,2,4,5];
  for(const k of[11,1,10,3,9,8,2,7,6,4,5])while(left[k]>0){const w=[];let T=0;for(let i=0;i<40;i++)if(o[i]===null){let x=row(k)[i/10|0]+.05;if(k===11&&i>=30)x=.01;T+=x;w.push([i,x])}let r=Math.random()*T;for(const[i,x]of w){r-=x;if(r<=0||i===w[w.length-1][0]){put(i,k);break}}}
  return o}
// ---- computer: guesses the hidden ranks fairly many times, then picks the move that works best on average
function guess(v,me){ // v: visible board; fills unknown enemy ranks consistently with what has been seen
  const left=COUNT.slice(),un=[];for(const k of v.lost)left[k]--;v.b.forEach((p,s)=>{if(p&&p.s!==me){if(p.k!==null)left[p.k]--;else un.push(s)}});
  const out=new Map(),still=shuffle(un.filter(s=>!v.b[s].mv)),moved=shuffle(un.filter(s=>v.b[s].mv)),depth=s=>me?s/10|0:9-(s/10|0); // 0 = enemy back row
  const take=(k,s)=>{out.set(s,k);left[k]--};
  if(left[0]>0&&still.length){const w=still.map(s=>[14,3,.6,.15][depth(s)]??.05);let r=Math.random()*w.reduce((a,b)=>a+b,0),i=0;while(i<w.length-1&&(r-=w[i])>0)i++;take(0,still.splice(i,1)[0])}
  while(left[11]>0&&still.length){const w=still.map(s=>[5,4,2,.4][depth(s)]??.1);let r=Math.random()*w.reduce((a,b)=>a+b,0),i=0;while(i<w.length-1&&(r-=w[i])>0)i++;take(11,still.splice(i,1)[0])}
  const bag=[];for(let k=1;k<11;k++)for(let i=0;i<left[k];i++)bag.push(k);shuffle(bag);for(const s of[...moved,...still])out.set(s,bag.length?bag.pop():4);return out}
const dist=(a,b)=>Math.abs((a/10|0)-(b/10|0))+Math.abs(a%10-b%10);
export function think(v,level){ // v: {b,lost,hist,me}
  const g=new Game();g.b=v.b.map(p=>p&&{...p});g.hist=v.hist;g.t=v.me;const me=v.me,ms=g.moves(me);if(!ms.length)return null;
  const S=[4,16,46][level],noise=[9,1.6,.25][level],sc=ms.map(()=>0),last=v.hist.slice(-16).filter((_,i,a)=>(a.length-i)%2===0);
  for(let n=0;n<S;n++){const gs=guess(v,me),k=s=>g.b[s].k??gs.get(s);const foes=[],mine=[];g.b.forEach((p,s)=>{if(p)(p.s===me?mine:foes).push(s)});
    ms.forEach((m,i)=>{const a=g.b[m.f],ak=a.k,q=g.b[m.t];let x=0,alive=true;
      if(q){const dk=k(m.t),r=fight(ak,dk),hid=q.k===null;if(r>=0)x+=WORTH[dk]*(dk===0?1:1.05);if(r<=0){x-=WORTH[ak];alive=false}if(hid)x+=1.6;if(!a.kn)x-=WORTH[ak]*.10}
      if(m.t!==m.f+1&&m.t!==m.f-1&&Math.abs(m.t-m.f)!==10&&!a.kn)x-=.8;
      if(alive){let threat=0;for(const s of foes){if(s===m.t)continue;const fk=k(s);if(fk===0||fk===11)continue;let near=dist(s,m.t)===1;if(!near&&fk===2&&(s%10===m.t%10||(s/10|0)===(m.t/10|0))){const d=s%10===m.t%10?(m.t>s?10:-10):(m.t>s?1:-1);let c=s+d;while(c!==m.t&&!SOLID.has(c)&&(!g.b[c]||c===m.f))c+=d;near=c===m.t}
            if(near&&fight(fk,ak)>=0){const w=WORTH[ak]*(a.kn||q?.9:.45);threat=Math.max(threat,fight(fk,ak)===0?w-WORTH[fk]*.8:w)}}x-=threat;
        // was it in danger where it stood?
        for(const s of foes){const fk=k(s);if(fk===0||fk===11||s===m.t||g.b[s].k===null)continue;if(dist(s,m.f)===1&&fight(fk,ak)>0){x+=WORTH[ak]*(a.kn?.75:.35);break}}
        // pull toward pieces it can beat
        let pull=0;for(const s of foes){if(s===m.t)continue;const fk=k(s),r=fight(ak,fk);if(r<=0)continue;const val=fk===0?26:WORTH[fk]*(g.b[s].k===null?.55:1);pull=Math.max(pull,val/(1+dist(m.t,s))-0);pull-=0}
        let was=0;for(const s of foes){const fk=k(s);if(fight(ak,fk)<=0)continue;const val=fk===0?26:WORTH[fk]*(g.b[s].k===null?.55:1);was=Math.max(was,val/(1+dist(m.f,s)))}x+=(pull-was)*.55;x+=((m.t/10|0)-(m.f/10|0))*(me?-1:1)*.16}
      sc[i]+=x/S})}
  let best=null,bs=-1e9;ms.forEach((m,i)=>{let x=sc[i]+Math.random()*noise;for(const l of last)if(l.f===m.t&&l.t===m.f)x-=1.1;else if(l.t===m.t&&!g.b[m.t])x-=.12;if(x>bs){bs=x;best=m}});return best}
// what one player is allowed to see
export const view=(g,me)=>({me,b:g.b.map(p=>p&&{...p,k:p.s===me||p.kn?p.k:null}),lost:g.lost[me^1].slice(),hist:g.hist.slice(-20).map(h=>({f:h.f,t:h.t}))});
