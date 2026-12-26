// Live races for a site with no server. Each phone sends its own skier through three free public
// relays (MQTT over secure WebSockets), under a topic named after the race code. No accounts.
// Everything here is public to anyone who guesses the code, so only nicknames travel.
{
const APP='iand74-last-run-v1', CHARS='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const local=['localhost','127.0.0.1'].includes(location.hostname);
const RELAYS=local&&new URLSearchParams(location.search).get('relay')?[new URLSearchParams(location.search).get('relay')]
  :['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt',
   // ordinary web port, for networks that block the other two; public:public is its published guest login
   'wss://public:public@public.cloud.shiftr.io'];
const rnd=(n,s)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>s[b%s.length]).join('');
const me=rnd(10,'abcdefghijkmnpqrstuvwxyz23456789');
const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
let seq=Date.now(); // keeps rising, so late or doubled messages are ignored

async function join(code){
  const lib=await import('./vendor/mqtt.esm.js'),connect=lib.connect||lib.default.connect;
  const peers=new Map(),fns=new Set(),base=APP+'/'+code+'/';
  let mine={},dirty=false,last=0,open=true;
  const tell=()=>fns.forEach(f=>f());
  const clients=RELAYS.map((url,i)=>{
    const c=connect(url,{clientId:'lr_'+me+'_'+rnd(4,'abcdef')+i,clean:true,connectTimeout:8000,reconnectPeriod:2500,keepalive:20,queueQoSZero:false,
      will:{topic:base+me,payload:JSON.stringify({n:Number.MAX_SAFE_INTEGER-1,relayLost:1}),qos:0}});
    c.on('connect',()=>{c.subscribe(base+'+');dirty=true});
    c.on('error',()=>{});
    c.on('message',(topic,buf)=>{
      const id=topic.slice(base.length);if(id===me||!/^[a-z0-9]{10}$/.test(id)||buf.length>2048)return;
      let d;try{d=JSON.parse(buf.toString())}catch(e){return}
      if(!d||typeof d.n!=='number'||d.relayLost)return; // one relay dropping is normal: silence decides
      const was=peers.get(id);if(was&&d.n<=was.n)return;
      if(!was&&(d.gone||peers.size>=11))return;
      if(d.gone){peers.set(id,{...was,n:d.n,presence:{},updatedAt:0})}
      else if(d.p&&typeof d.p==='object')peers.set(id,{peer:id,kind:'viewer',sameTab:false,n:d.n,presence:d.p,updatedAt:Date.now()});
      if(!was)dirty=true; // someone new: tell them about us at once
      tell();
    });
    return c;
  });
  const pub=o=>{const s=JSON.stringify({n:++seq,...o});for(const c of clients)if(c.connected)c.publish(base+me,s,{qos:0})};
  const beat=setInterval(()=>{
    const t=Date.now();
    if((dirty&&t-last>75)||t-last>2000){dirty=false;last=t;pub({p:mine})}
    for(const [id,p] of peers)if(p.updatedAt&&t-p.updatedAt>9000){peers.set(id,{...p,presence:{},updatedAt:0});tell()}
  },25);
  const up=()=>clients.some(c=>c.connected);
  const t0=Date.now();
  while(!up()&&Date.now()-t0<10000)await new Promise(r=>setTimeout(r,80));
  const leave=()=>{if(!open)return;open=false;clearInterval(beat);pub({gone:1});fns.clear();setTimeout(()=>clients.forEach(c=>c.end(true)),300)};
  if(!up()){leave();throw new Error('offline')}
  addEventListener('pagehide',()=>{if(open)pub({gone:1})});
  addEventListener('pageshow',()=>{dirty=true});
  return {code,peers:()=>[...peers.values()],onPeers:f=>{fns.add(f)},connected:up,leave,
    presence:async o=>{mine={...mine,...o};for(const k in mine)if(mine[k]===null)delete mine[k];dirty=true}};
}
window.lastRunNet={join,clean,code:()=>rnd(5,CHARS)};
}
