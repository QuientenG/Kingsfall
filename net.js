// Phone-to-phone play. A rank is only ever sent when its piece is in a battle. Each player keeps one small retained message (their full move list) on public MQTT
// relays, so a phone that sleeps or loses signal catches up by itself. Two relays are used at once as backup.
const RELAYS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'],ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const rand=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>ABC[x%ABC.length]).join('');
export const newCode=()=>rand(6),cleanCode=s=>(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const validMoves=a=>Array.isArray(a)&&a.length<1600&&a.every(m=>Array.isArray(m)&&m.length===3&&m.every(Number.isInteger));
const validRanks=r=>!!r&&typeof r==='object'&&Object.values(r).every(k=>Number.isInteger(k)&&k>=0&&k<=11);
export class Net{
  // role 'h' created the battle, 'g' joined it. on(event, peerState): 'link' | 'state' | 'full' | 'ping'
  constructor(code,role,id,on){this.code=code;this.role=role;this.id=id||rand(12);this.on=on;this.cl=[];this.peer=null;this.seen=0;this.linked=false;this.me={id:this.id,g:0,m:[],to:null,left:false,ready:false,lost:false,r:{}}}
  async open(){const {default:mqtt}=await import('./mqtt.js');if(this.dead)return;const base='kingsfall/va1/'+this.code+'/',list=window.KF_RELAYS||RELAYS;
    for(const u of list){const c=mqtt.connect(u,{clientId:'va_'+rand(14),keepalive:30,reconnectPeriod:2500,connectTimeout:9000,clean:true});this.cl.push(c);
      c.on('connect',()=>{c.subscribe(base+(this.role==='h'?'g':'h'),{qos:1});this.linked=true;this.send();this.on('link')});c.on('close',()=>{this.linked=this.cl.some(x=>x.connected);this.on('link')});c.on('error',()=>{});c.on('message',(t,b)=>this.got(b))}
    this.timer=setInterval(()=>{this.send();this.on('ping')},7000);this.vis=()=>{if(!document.hidden){for(const c of this.cl)if(!c.connected)c.reconnect();this.send()}};document.addEventListener('visibilitychange',this.vis)}
  got(b){let s;try{s=JSON.parse(b.toString())}catch{return}if(!s||typeof s.id!=='string'||!Number.isInteger(s.g)||s.g<0||!validMoves(s.m)||!validRanks(s.r))return;
    if(this.role==='g'&&s.to&&s.to!==this.id){this.on('full');return}
    if(!this.me.to){if(this.role==='h'&&s.left)return;this.me.to=s.id;this.send()}if(s.id!==this.me.to)return;
    if(Date.now()-(s.t||0)<20000||s.t>Date.now())this.seen=Date.now();if(this.peer&&(s.g<this.peer.g||s.g===this.peer.g&&s.m.length<this.peer.m.length&&!s.left))return;this.peer=s;this.on('state',s)}
  state(g,m){this.me.g=g;this.me.m=m;this.send()}
  set(o){Object.assign(this.me,o);this.send()}
  send(){const b=JSON.stringify({...this.me,t:Date.now()});for(const c of this.cl)if(c.connected)c.publish('kingsfall/va1/'+this.code+'/'+this.role,b,{qos:1,retain:true})}
  get away(){return Date.now()-this.seen>24000}
  close(leave){this.dead=true;clearInterval(this.timer);document.removeEventListener('visibilitychange',this.vis);if(leave){this.me.left=true;this.send()}const cl=this.cl;setTimeout(()=>cl.forEach(c=>c.end()),leave?700:0)}
}
