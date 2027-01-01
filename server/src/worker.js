/* オンライン対戦の中継サーバー（Cloudflare Workers + Durable Objects）
   部屋コードごとに Room が1つできて、部屋主と参加者のあいだで手紙を届けるだけ。
   ゲームの進行や役職は知らないし、保存もしない。保存するのは「部屋主の合言葉」だけ。

   つなぎ方  /room/部屋コード?host=合言葉（部屋主） /room/部屋コード（参加者）
   部屋主 → サーバー  {to:番号,d:中身} 1人に届ける / {to:番号,x:1} 切る / {who:1} 生きている人を聞く / {bye:1} 部屋を閉じる
   サーバー → 部屋主  {in:番号} 来た / {out:番号} 出た / {from:番号,d:中身} 届いた / {alive:[番号]} / {ready:1}
   サーバー → 全員    {end:番号} これから切る（番号は CLOSE の理由）
   サーバー → 参加者  {ok:1} 部屋に入れた
   参加者 ⇔ サーバー  中身だけ。生存確認の 'ping' には、Roomを起こさずに 'pong' が返る */
import {DurableObject} from 'cloudflare:workers';

const CLOSE = {NO_ROOM:4404, TAKEN:4409, FULL:4429, AWAY:4001, REPLACED:4410, KICK:4000, BAD:4400};
const MAX_GUESTS = 24, MAX_GUEST_MSG = 4096, MAX_HOST_MSG = 262144, STALE = 25000, KEEP = 6*3600e3;

export default {
  async fetch(req, env){
    const url = new URL(req.url), m = url.pathname.match(/^\/room\/([a-z0-9]{6})$/);
    if(url.pathname==='/') return new Response('jinro-server ok');
    if(!m) return new Response('not found', {status:404});
    if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket') return new Response('websocket only', {status:426});
    const ok = env.ALLOWED_ORIGINS.split(',').map(x=>x.trim());
    if(!ok.includes(req.headers.get('Origin')??'')) return new Response('origin not allowed', {status:403});
    return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env){
    super(ctx, env);
    this.rate = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
  }
  hosts(){return this.ctx.getWebSockets('host').filter(w=>w.readyState===1)}
  guests(){return this.ctx.getWebSockets('guest').filter(w=>w.readyState===1)}
  toHost(o){for(const w of this.hosts()) try{w.send(typeof o==='string'?o:JSON.stringify(o))}catch{}}

  async fetch(req){
    const [client, ws] = Object.values(new WebSocketPair()), key = new URL(req.url).searchParams.get('host');
    // 断るときも、理由の番号をブラウザに伝えるために、一度つないでから切る
    const refuse = code=>{ws.accept();ws.close(code,'');return new Response(null,{status:101,webSocket:client})};
    if(key!==null){
      if(!/^[a-z0-9]{20,64}$/.test(key)) return refuse(CLOSE.BAD);
      const saved = await this.ctx.storage.get('key');
      if(saved&&saved!==key) return refuse(CLOSE.TAKEN);
      if(!saved) await this.ctx.storage.put('key',key);
      await this.ctx.storage.setAlarm(Date.now()+KEEP);
      // 部屋主がつなぎ直したときは、参加者にも名乗り直してもらう
      for(const w of this.hosts()){w.serializeAttachment({old:1});this.end(w,CLOSE.REPLACED)}
      for(const w of this.guests()){w.serializeAttachment({old:1});this.end(w,CLOSE.AWAY)}
      this.ctx.acceptWebSocket(ws,['host']); ws.serializeAttachment({host:1});
      ws.send('{"ready":1}');
    }else{
      if(!this.hosts().length) return refuse(CLOSE.NO_ROOM);
      if(this.guests().length>=MAX_GUESTS) return refuse(CLOSE.FULL);
      const id = crypto.randomUUID().slice(0,8);
      this.ctx.acceptWebSocket(ws,['guest',id]); ws.serializeAttachment({id,at:Date.now()});
      ws.send('{"ok":1}'); this.toHost({in:id});
    }
    return new Response(null,{status:101,webSocket:client});
  }
  /* 切断の完了を待たずに相手が気づけるよう、理由を手紙でも送ってから切る */
  end(ws, code){try{if(ws.readyState===1)ws.send(`{"end":${code}}`)}catch{} try{ws.close(code,'')}catch{}}
  flood(ws, max){                                               // 10秒間に送りすぎた相手は切る
    const t = Date.now(), r = this.rate.get(ws);
    if(!r||t-r.t>10000){this.rate.set(ws,{t,n:1});return false}
    return ++r.n>max;
  }
  async webSocketMessage(ws, msg){
    const a = ws.deserializeAttachment()||{}; if(a.old) return;
    if(typeof msg!=='string'||msg.length>(a.host?MAX_HOST_MSG:MAX_GUEST_MSG)||this.flood(ws,a.host?1500:80)) return this.end(ws,CLOSE.BAD);
    let m; try{m=JSON.parse(msg)}catch{return this.end(ws,CLOSE.BAD)}
    if(!a.host) return this.toHost({from:a.id,d:m});
    if(!m||typeof m!=='object') return;
    if(m.who){
      const now = Date.now(), alive = [];
      for(const w of this.guests()){
        const g = w.deserializeAttachment(), last = Math.max(g.at,+(this.ctx.getWebSocketAutoResponseTimestamp(w)||0));
        if(now-last>STALE) this.gone(w,CLOSE.AWAY); else alive.push(g.id);
      }
      return ws.send(JSON.stringify({alive}));
    }
    if(m.bye){
      await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
      for(const w of this.guests()) this.end(w,CLOSE.AWAY);
      return this.end(ws,1000);
    }
    const w = typeof m.to==='string'&&this.ctx.getWebSockets(m.to).find(x=>x.readyState===1&&x.deserializeAttachment()?.id===m.to);
    if(!w) return;
    if(m.x) this.gone(w,CLOSE.KICK); else try{w.send(JSON.stringify(m.d))}catch{}
  }
  gone(ws, code){                                               // 参加者がいなくなったことを、部屋主に1回だけ伝える
    const a = ws.deserializeAttachment()||{}; this.rate.delete(ws);
    if(a.old) return this.end(ws,code);
    ws.serializeAttachment({old:1}); this.end(ws,code);
    if(a.host) for(const w of this.guests()){w.serializeAttachment({old:1});this.end(w,CLOSE.AWAY)}
    else if(a.id) this.toHost({out:a.id});
  }
  async webSocketClose(ws){this.gone(ws,1000)}
  async webSocketError(ws){this.gone(ws,1011)}
  async alarm(){                                                // 使われなくなった部屋の合言葉を消す
    if(this.hosts().length) return this.ctx.storage.setAlarm(Date.now()+KEEP);
    await this.ctx.storage.deleteAll();
  }
}
