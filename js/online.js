/* オンライン対戦（部屋主のブラウザが進行役になる） */

/* ============ オンライン ============ */
/* 参加者iに見せてよい情報だけを抜き出す。役職の秘密はここで守る */
function viewFor(g,i){
  if(g.mode==='long') return longView(g,i);
  const P=g.p[i], hide=(a,ok)=>a.map((x,j)=>ok(j)?x:null), S=g.screen, open=['open','pick'].includes(S);
  const v={me:i,screen:S,step:'',init:hide(g.init,j=>j===i),p:g.p.map((x,j)=>j===i?x:null),total:C.names.length,off:N.players.flatMap((x,j)=>j&&!x.conn?[j]:[])};
  if(S==='night'){v.step=P.ready?'wait':P.done?'done':'act';v.count=g.p.filter(x=>x.ready).length;if(!P.done)v.p[i]={...P,mail:[]}}
  if(S==='day'){v.left=remain(g);v.paused=g.pausedLeft!=null}
  if(S==='vote'){v.step=g.votes[i]==null?'act':'wait';v.count=g.votes.filter(x=>x!=null).length}
  if(open) Object.assign(v,{votes:g.votes,got:g.got,executed:g.executed,dead:g.dead,peace:g.peace,double:g.double,queue:g.queue,cur:hide(g.cur,j=>g.executed.includes(j))});
  if(S==='result') Object.assign(v,{votes:g.votes,got:g.got,executed:g.executed,dead:g.dead,init:g.init,cur:g.cur,grave:g.grave,graveInit:g.graveInit,log:g.log,result:g.result});
  return v;
}
function setView(v){
  if(v&&v.screen==='day'){v.deadline=Date.now()+v.left;v.pausedLeft=v.paused?v.left:null}
  G=v;
}
function sync(){                                                // ホスト: 全員の画面を更新
  const g=N.g; C.names=N.players.map(p=>p.name);
  const totals=g?undefined:N.players.map((_,i)=>scoreOf(i));     // 待機画面に出す通算得点
  N.players.forEach((p,i)=>{if(p.conn?.open)p.conn.send({t:'view',i,cfg:C,totals,view:g?viewFor(g,i):null})});
  setView(g?viewFor(g,0):null);
  store('sessionStorage','onw-net',{role:'host',code:N.code,key:N.key,players:N.players.map(p=>({name:p.name,token:p.token})),g,score:N.score});
  render();
}
function hostDo(i,a,v){                                         // ホスト: 参加者iの操作を検証して反映
  const g=N.g, P=g?.p[i]; if(!g) return;
  if(g.mode==='long'){longDo(g,i,a,v);return sync()}
  if(g.screen==='night'){
    if(a==='act'&&!P.done&&nightOK(g,i,v)) doNight(g,i,v);
    if(a==='next'&&P.done) P.ready=true;
    if(g.p.every(x=>x.ready)) toDay(g);
  }else if(g.screen==='vote'&&a==='vote'&&g.votes[i]==null&&(v===-1||isPlayer(i,v))){
    g.votes[i]=v; if(g.votes.every(x=>x!=null)) openVotes(g);
  }else if(g.screen==='pick'&&a==='take'&&g.queue[0].i===i){
    const q=g.queue[0]; if((v===-1&&q.k==='hunter')||(isPlayer(i,v)&&!g.dead.includes(v))) doPick(g,v);
  }
  sync();
}
function skipWaiting(){
  const g=N.g; if(g.mode==='long') return longSkip(g);
  if(g.screen==='night'){g.p.forEach(x=>{x.done=x.ready=true});toDay(g)}
  else if(g.screen==='vote'){g.votes=g.votes.map(v=>v??-2);openVotes(g)}
  else if(g.screen==='pick') doPick(g,-1);
}
const loadPeer = ()=>SERVER_URL||window.Peer?Promise.resolve():new Promise((ok,ng)=>{const s=document.createElement('script');s.src=PEER_JS;s.integrity=PEER_SRI;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{s.remove();ng()};document.head.append(s)});
const ABC='abcdefghjkmnpqrstuvwxyz23456789', word=n=>Array.from({length:n},()=>ABC[rnd(ABC.length)]).join('');
/* サーバー経由か直接通信かは、ここで切り替わる */
const newPeer = (id,key)=>SERVER_URL?new RelayPeer(id,key):id?new Peer(id,PEER_OPTIONS):new Peer(PEER_OPTIONS);
const peerId = code=>'onw-jinro-'+code;
const cleanName = s=>String(s??'').replace(/\s+/g,' ').trim().slice(0,12)||'ななし';
function freeName(s,list){let x=s,k=2;while(list.includes(x))x=s.slice(0,10)+k++;return x}

function leave(error){
  const n=N; N=null; clearTimeout(n?.timer); try{n?.peer?.destroy()}catch{}
  store('sessionStorage','onw-net',null); C=base; G=null;
  entry={name:n?.name??entry?.name??'',code:n?.role==='guest'?n.code:'',error}; render();
}
async function host(saved){
  const n=N={role:'host',status:'部屋を作っています',key:saved?.key||word(32),code:saved?.code||word(6),name:saved?.players[0].name||cleanName(entry.name),g:saved?.g?.mode==='long'&&saved.g.v!==4?null:saved?.g||null,score:saved?.score||{}};
  n.players=saved?saved.players.map(p=>({...p,conn:null})):[{name:n.name,token:word(20),conn:null}];
  C={...base,names:n.players.map(p=>p.name)}; entry=null; render();
  try{await loadPeer()}catch{if(N===n)leave('通信部品を読み込めませんでした。ネット接続を確認してください。');return}
  if(N!==n) return;
  let tries=0;
  const openPeer=()=>{
    if(N!==n) return;
    const p=n.peer=newPeer(peerId(n.code),n.key); let ok=false;
    n.timer=setTimeout(()=>{if(!ok&&N===n)leave(netWhy())},20000);
    p.on('open',()=>{ok=true;clearTimeout(n.timer);n.status='';sync()});
    p.on('connection',accept);
    p.on('replaced',()=>{if(N===n)leave('この部屋は、別のタブで開き直されました。')});
    p.on('disconnected',()=>{if(N===n&&ok&&!p.destroyed)setTimeout(()=>{try{N===n&&p.disconnected&&!p.destroyed&&p.reconnect()}catch{}},3000)});
    p.on('error',e=>{
      if(N!==n||ok) return; clearTimeout(n.timer); p.destroy();
      if(e.type==='unavailable-id'&&tries++<20){if(!saved)n.code=word(6);setTimeout(openPeer,saved?3000:0)}
      else leave('部屋を作れませんでした。'+netWhy(e.type));
    });
  };
  openPeer();
}
function accept(conn){
  const n=N; let who=null; conn.last=Date.now();
  conn.on('data',m=>{
    if(N!==n||!m||typeof m!=='object') return; conn.last=Date.now();
    if(m.t==='hello'&&!who&&typeof m.token==='string'&&m.token.length>=16){
      who=n.players.slice(1).find(p=>p.token===m.token);
      if(who){const old=who.conn;who.conn=conn;if(old&&old!==conn)old.close()}
      else if(n.g) return conn.send({t:'busy'});
      else if(n.players.length>=maxP()) return conn.send({t:'full'});
      else{who={token:m.token,name:freeName(cleanName(m.name),n.players.map(p=>p.name)),conn};n.players.push(who)}
      sync();
    }else if(m.t==='do'&&who&&who.conn===conn){const i=n.players.indexOf(who);if(i>0)hostDo(i,m.a,m.v)}
  });
  conn.on('close',()=>drop(n,who,conn));
}
function drop(n,who,conn){
  if(N!==n||!who||who.conn!==conn) return; who.conn=null;
  if(!n.g) n.players=n.players.filter(p=>p!==who);
  sync();
}
async function join(saved){
  const code=(saved?.code||entry.code).toLowerCase().replace(/[^a-z0-9]/g,'');
  if(code.length!==6){entry.error='部屋コードは6文字です。';return render()}
  const n=N={role:'guest',status:'部屋に接続しています',code,name:saved?.name||cleanName(entry.name),token:saved?.token||word(20),joined:!!saved,fails:0};
  entry=null; store('sessionStorage','onw-net',{role:'guest',code,name:n.name,token:n.token}); render();
  try{await loadPeer()}catch{if(N===n)leave('通信部品を読み込めませんでした。ネット接続を確認してください。');return}
  dial(n);
}
/* つながらないとき、どこで止まったかがわかるように原因ごとに文を分ける */
const P2P_NG='部屋主と直接つながりませんでした。VPNや拡張機能を切るか、別の回線やブラウザで試してください。（原因：P2P）';
const netWhy = t=>t==='browser-incompatible'?'このブラウザは、WebRTCが使えない設定になっています。設定や拡張機能を確認してください。（原因：WebRTC）'
  :t==='webrtc'?P2P_NG:t==='room-full'?'この部屋は満員です。':`仲介サーバーにつながりません。拡張機能やVPNが止めているかもしれません。（原因：${String(t||'timeout')}）`;
function dial(n){
  if(N!==n) return;
  let over=false, linked=false; const p=n.peer=newPeer();
  const again=(why,ms=3000)=>{
    if(over||N!==n) return; over=true; clearTimeout(n.timer); n.conn=null; setTimeout(()=>p.destroy(),0);
    if(!n.joined) return leave(why);
    if(++n.fails>100) return leave('部屋に戻れませんでした。');
    n.status=why; render(); n.timer=setTimeout(()=>dial(n),ms);
  };
  n.lost=()=>again('接続が切れました。つなぎ直しています');
  n.timer=setTimeout(()=>again(p.open&&!SERVER_URL?P2P_NG:netWhy()),20000);
  p.on('error',e=>again(e.type==='peer-unavailable'?(n.joined?'部屋主の復帰を待っています':'その部屋は見つかりません。コードを確認してください。'):netWhy(e.type)));
  p.on('open',()=>{
    if(over||N!==n) return;
    const c=n.conn=p.connect(peerId(n.code),{reliable:true}); c.last=Date.now();
    c.on('open',()=>{linked=true;c.send({t:'hello',token:n.token,name:n.name})});
    c.on('close',()=>linked?n.lost():again(SERVER_URL?netWhy():P2P_NG));
    c.on('data',m=>{
      if(over||N!==n||!m) return; c.last=Date.now(); clearTimeout(n.timer);
      if(m.t==='view'){n.joined=true;n.fails=0;n.status='';n.me=m.i;n.totals=m.totals;C=m.cfg;setView(m.view);render()}
      else if(m.t==='busy'){n.joined=true;again('いまゲーム中です。終わったら自動で入ります',5000)}
      else if(m.t==='full'){over=true;leave('この部屋は満員です。')}
      else if(m.t==='bye'){over=true;leave(m.k?'部屋から外されました。':'部屋が閉じられました。')}
    });
  });
}
setInterval(()=>{                                               // 生存確認
  if(!N) return; const old=Date.now()-25000;
  if(isHost()) N.players.forEach(p=>{const c=p.conn;if(!c)return;if(c.last<old){drop(N,p,c);c.close()}else if(c.open)c.send({t:'ping'})});
  else if(N.conn&&!N.status){if(N.conn.last<old)N.lost();else if(N.conn.open)N.conn.send({t:'ping'})}
},5000);
const send = (a,v)=>isHost()?hostDo(0,a,v):N.conn?.open&&N.conn.send({t:'do',a,v});
