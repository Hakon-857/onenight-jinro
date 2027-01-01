/* サーバー経由の通信。PeerJS と同じ呼び方で使えるようにした薄い部品（サーバー側は server/src/worker.js） */

class Emitter{
  constructor(){this.h={}}
  on(k,f){(this.h[k]||=[]).push(f);return this}
  emit(k,...a){(this.h[k]||[]).forEach(f=>f(...a))}
}
class RelayConn extends Emitter{                                // 相手1人とのつながり
  constructor(put,cut){super();this.open=false;this.last=Date.now();this.put=put;this.cut=cut}
  send(m){if(this.open)this.put(m)}
  close(){if(this.dead)return;this.cut();this.end()}
  start(){this.open=true;this.emit('open')}
  end(){if(this.dead)return;this.dead=true;this.open=false;this.emit('close')}
}
class RelayPeer extends Emitter{
  constructor(id,key){                                          // id あり=部屋主 / なし=参加者
    super(); this.key=key; this.open=false; this.destroyed=false; this.disconnected=false; this.conns=new Map();
    if(id) setTimeout(()=>this.listen(id),0); else setTimeout(()=>{if(!this.destroyed){this.open=true;this.emit('open')}},0);
  }
  url(id){return `${SERVER_URL.replace(/^http/,'ws').replace(/\/+$/,'')}/room/${id.slice(-6)}`}
  fail(type){if(!this.destroyed)this.emit('error',{type})}
  socket(url,onText,onEnd){
    let w; try{w=new WebSocket(url)}catch{setTimeout(()=>onEnd(0),0);return null}
    w.onmessage=e=>{if(this.ws!==w)return;this.seen=Date.now();if(e.data==='pong')return onText(null);let m;try{m=JSON.parse(e.data)}catch{return}if(m?.end)return end(m.end);onText(m)};
    const end=code=>{if(this.ws!==w)return;this.ws=null;try{w.close()}catch{}onEnd(code)};
    w.onclose=e=>end(e.code);
    this.ws=w; this.seen=Date.now(); return w;
  }
  put(m){if(this.ws?.readyState===1)this.ws.send(typeof m==='string'?m:JSON.stringify(m))}
  /* ---- 部屋主 ---- */
  listen(id){
    if(this.destroyed) return; this.id=id; this.disconnected=false; clearInterval(this.beat);
    this.socket(`${this.url(id)}?host=${this.key}`,m=>{
      if(!m) return;
      if(m.ready){this.open=true;this.fails=0;this.emit('open')}
      else if(m.in){const c=new RelayConn(d=>{if(d.t!=='ping')this.put({to:m.in,d})},()=>{this.conns.delete(m.in);this.put({to:m.in,x:1})});this.conns.set(m.in,c);this.emit('connection',c);c.start()}
      else if(m.out){const c=this.conns.get(m.out);this.conns.delete(m.out);c?.end()}
      else if(m.from) this.conns.get(m.from)?.emit('data',m.d);
      else if(m.alive) m.alive.forEach(k=>{const c=this.conns.get(k);if(c)c.last=Date.now()});
    },code=>{
      clearInterval(this.beat); if(this.destroyed) return;
      const was=this.open; this.disconnected=true; const all=[...this.conns.values()]; this.conns.clear(); all.forEach(c=>c.end());
      if(code===4410) this.emit('replaced');
      else if(!was) this.fail(code===4409?'unavailable-id':'network'); else this.emit('disconnected');
    });
    /* 10秒ごとに、参加者がまだいるかを聞く。返事が来なければ、自分の回線が切れている */
    this.beat=setInterval(()=>{if(Date.now()-this.seen>25000)this.drop();else this.put({who:1})},10000);
  }
  drop(){const w=this.ws;if(!w)return;this.ws=null;w.onclose=null;try{w.close()}catch{}if(this.id){clearInterval(this.beat);this.disconnected=true;const all=[...this.conns.values()];this.conns.clear();all.forEach(c=>c.end());this.emit('disconnected')}}
  reconnect(){if(!this.destroyed&&this.disconnected)this.listen(this.id)}
  /* ---- 参加者 ---- */
  connect(id){
    const c=new RelayConn(d=>this.put(d.t==='ping'?'ping':d),()=>{const w=this.ws;this.ws=null;try{w?.close(1000)}catch{}});
    this.socket(this.url(id),m=>{c.last=Date.now();if(m?.ok&&!c.open)c.start();else if(m)c.emit('data',m)},code=>{
      if(c.open) c.end(); else{c.dead=true;this.fail(code===4404?'peer-unavailable':code===4429?'room-full':'network')}
    });
    return c;
  }
  destroy(){
    if(this.destroyed) return; if(this.id&&this.open) this.put({bye:1});
    this.destroyed=true; this.open=false; clearInterval(this.beat); const w=this.ws; this.ws=null; try{w?.close(1000)}catch{}
  }
}
