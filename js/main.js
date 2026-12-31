/* 描画、ボタンの操作、起動。最後に読み込む */

/* ============ 描画と操作 ============ */
function saveC(){
  if(N?.role==='guest') return;
  if(N) base={...C,names:base.names}; else base=C;
  store('localStorage','onw-config',base);
}
const VIEW = {night:vNight,day:vDay,vote:vVote,open:vOpen,pick:vPick,result:vResult,lnight:vLnight,lvote:vLvote,lopen:vLopen,lresult:vLresult};
let sceneNow='', stageNow='', secNow=0;
/* 場面が変わったときの効果音 */
const stageSE = ()=>({night:'night',lnight:'night',vote:'vote',lvote:'vote',pick:'vote'})[G.screen]||(G.screen==='day'?(G.victims?.length?'toll':'morning'):(G.screen==='lopen'?G.executed!=null:G.executed?.length)?'strike':'calm');
const tallView = matchMedia('(max-aspect-ratio:1/1)');
function setScene(id){
  const th=themeId();
  document.body.className=th+(LIGHT_SCENES.includes(id)?' day':'');
  const f=USE_IMAGES?`${IMAGE_DIR}${th}/scenes/${THEMES[th].scenes[id][tallView.matches?'tall':'wide']}`:''; if(f===sceneNow) return; sceneNow=f;
  const box=$('#scene'), old=[...box.children], d=document.createElement('div');
  if(f) d.style.backgroundImage=`url("${f}")`;
  box.append(d); setTimeout(()=>old.forEach(x=>x.remove()),900);
}
tallView.addEventListener('change',()=>render());
function render(){
  const st=N&&N.status, key=st?'status':N&&!G?'lobby':entry?'entry':!G?'setup':cover?'cover':[G.screen,G.turn,G.step,G.queue?.length,G.day,!!G.runoff,!!G.choose].join();
  const sc=!G||cover||st?'title':['open','pick','lvote','lopen'].includes(G.screen)?'vote':G.screen==='lnight'?'night':!G.result?G.screen:'result_'+({'村人陣営の勝ち':'vil','人狼陣営の勝ち':'wolf'}[G.result.title]||'third');
  setScene(sc); fresh=key!==lastView;
  if(key!==lastView) pick=null;
  const f=document.activeElement?.id, open=[...app.querySelectorAll('details[open]')].map(x=>x.id);
  app.innerHTML=st?vStatus():N&&!G?(isHost()?vSetup():vLobby()):entry?vEntry():!G?vSetup():cover?vCover():VIEW[G.screen]()+hostBar();
  if(key!==lastView){if(lastView){scrollTo(0,0);app.querySelector('h1')?.focus({preventScroll:true})}}
  else{open.forEach(id=>{const x=document.getElementById(id);if(x)x.open=true});if(f)document.getElementById(f)?.focus({preventScroll:true})}
  const stage=st||!G||cover?'':[G.screen,G.day,!!G.runoff,!!G.choose].join();
  Sound.scene(sc,themeId());
  if(stage&&stage!==stageNow) Sound.se(G.result?sc:stageSE());
  if(fresh&&app.querySelector('.flip')) Sound.se('flip');
  stageNow=stage; lastView=key;
  if(!N) store('sessionStorage','onw-game',G);
}
setInterval(()=>{
  if(G?.screen==='day'&&!cover&&G.pausedLeft==null){const c=$('#clock'),m=remain(G);if(c){c.textContent=mmss(m);c.classList.toggle('end',m<=0)}
    const x=Math.ceil(m/1000); if(x!==secNow){if(x<secNow&&x<=10)Sound.se(x?'tick':C.auto?'':'timeup');secNow=x}}
  const g=N?(isHost()?N.g:null):G;
  if(g?.screen==='day'&&!cover&&C.auto&&g.pausedLeft==null&&remain(g)<=0){toVote(g);N?sync():render()}
},250);

const kill = (p,k)=>{const c=p.conn;if(!c)return;p.conn=null;if(c.open)c.send({t:'bye',k});setTimeout(()=>c.close(),500)};
const SETUP = {                                                 // 準備画面（1台・部屋主 共通）
  plus(v){const d=D(),n=d[v]||0;if(isLong())C.secret=false;if(!isLong())d[v]=n+1;else if(LONG_PAIR.includes(v))d[v]=2;else if(!(LONG_ONE.includes(v)&&n))d[v]=n+1},
  minus(v){const d=D();d[v]=isLong()&&LONG_PAIR.includes(v)?0:Math.max(0,(d[v]||0)-1)},
  secret(){C.secret=!C.secret},
  reset(){if(N)N.score={};else{board={};store('localStorage','onw-score',board)}},
  basic(){setD(isLong()?longSet(C.names.length):PRESETS.basic.slice(0,need()))},
  rich(){setD(isLong()?longSet(C.names.length,true):PRESETS.rich.slice(0,need()))},
  chaos(){
    if(!isLong()) return setD(['werewolf',...shuffle(ROLES.filter(r=>r.id!=='villager'&&!r.long).map(r=>r.id))].slice(0,need()));
    setD(randomDeck(C.names.length));
  },
};
const deal = ()=>isLong()?longGame():newGame();
const nextUp = ()=>{const n=living(G).find(j=>j>G.turn);if(n!=null)G.turn=n;return n!=null};
const begin = ()=>{C.names=C.names.reduce((a,x,i)=>[...a,freeName(x.trim()||`プレイヤー${i+1}`,a)],[]);G=deal()};
const LOCAL = {...SETUP,
  add(){C.names.push(`プレイヤー${C.names.length+1}`)}, del(v){C.names.splice(+v,1)},
  start:begin, again:begin, home(){G=null;cover=false}, resume(){cover=false}, open(){G.step='act'},
  act(){(G.mode==='long'?longNight:doNight)(G,G.turn,pick);G.step='done'},
  next(){G.step='gate';if(G.mode==='long'){if(!nextUp())dawn(G);return}if(++G.turn>=C.names.length)toDay(G)},
  pause(){pauseDay(G)}, plus1(){plusDay(G)}, tovote(){toVote(G)},
  vote(){G.votes[G.turn]=pick;G.step='gate';if(G.mode==='long'){const n=nextVoter(G);if(n==null)return longOpen(G);G.step={seat:'act',free:'who'}[voteStyle(G)]||'gate';if(G.step!=='who')G.turn=n;pick=null;return}if(++G.turn>=C.names.length)openVotes(G)},
  after(){(G.mode==='long'?longAfter:advance)(G)}, take(){doPick(G,pick);pick=null},
  revoter(){G.step='who'}, voter(v){if(canVote(G,+v)){G.turn=+v;G.step='act'}},
  online(){entry={name:load('localStorage','onw-name')||'',code:'',error:''}}, back(){entry=null},
};
const lobby = ()=>{N.g=null;N.players=N.players.filter((p,i)=>!i||p.conn)};
const HOST = {...SETUP,
  kick(v){const p=N.players[+v];if(p){N.players.splice(+v,1);kill(p,1)}},
  start(){if(C.names.length>=minP()&&C.names.length<=maxP()&&(isSecret()||total()===need()))N.g=deal()},
  again(){if(N.players.some((p,i)=>i&&!p.conn))lobby();else N.g=deal()}, home:lobby,
  pause(){pauseDay(N.g)}, plus1(){plusDay(N.g)}, tovote(){toVote(N.g)}, after(){(N.g.mode==='long'?longAfter:advance)(N.g)},
  skip(){if(N.sure==='skip'){N.sure='';skipWaiting()}else N.sure='skip'},
  abort(){if(N.sure==='abort'){N.sure='';lobby()}else N.sure='abort'},
  copy(){const n=N,t=location.protocol.startsWith('http')?location.href.split('#')[0]+'#room-'+n.code:n.code;
    navigator.clipboard?.writeText(t).then(()=>{n.copied=true;render();setTimeout(()=>{n.copied=false;if(N===n)render()},2000)}).catch(()=>getSelection().selectAllChildren($('#code')))},
};
app.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]'); if(!b||b.disabled) return; const a=b.dataset.a, v=b.dataset.v;
  /* 夜に相手を選ぶ音は、役職が音でバレるので鳴らさない */
  if(!(a==='pick'&&['night','lnight'].includes(G?.screen))) Sound.se(['act','vote','take','start'].includes(a)?'decide':'tap');
  if(a==='zoom') return zoom(v);
  if(a==='answer') return N?undefined:answer();
  if(a==='mode'){if(!Object.hasOwn(RULES,v)||N&&!isHost()||G) return; C.mode=v; D(); saveC(); return N?sync():render()}
  if(a==='theme'){if(!Object.hasOwn(THEMES,v)||N&&!isHost()||G) return; C.theme=v; saveC(); return N?sync():render()}
  if(a==='pick'){pick=/^-?\d+$/.test(v)?+v:v;return render()}
  if(a==='create'||a==='join'){store('localStorage','onw-name',entry.name);return a==='create'?host():join()}
  if(a==='leave'){if(isHost()){N.players.forEach(p=>kill(p,0));const n=N,p=n.peer;n.peer=null;setTimeout(()=>p?.destroy(),800)}return leave('')}
  if(N&&['act','next','vote','take'].includes(a)) return send(a,pick);
  if(N&&!isHost()) return;
  if(N&&a!=='skip'&&a!=='abort') N.sure='';
  (N?HOST:LOCAL)[a]?.(v); saveC(); N?sync():render();
});
app.addEventListener('input',e=>{const d=e.target.dataset;if(d.n!=null){C.names[d.n]=e.target.value;saveC()}if(d.e)entry[d.e]=e.target.value});
app.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.id==='e-code')$('#b-join').click()});
app.addEventListener('change',e=>{const o=e.target.dataset.o,q=e.target.dataset.q;if(q){C.pt={...C.pt,[q]:Math.min(999,Math.max(0,Math.round(+e.target.value)||0))};saveC();return N?sync():render()}if(!o)return;C[o]=e.target.type==='checkbox'?e.target.checked!==(e.target.dataset.inv==='1'):o==='minutes'?+e.target.value:e.target.value;saveC();N?sync():render()});

const soundUI = ()=>{const c=Sound.cfg;$('#s-on').checked=c.on;$('#s-bgm').value=c.bgm;$('#s-se').value=c.se;$('#s-label').textContent=c.on?'♪ 音：オン':'♪ 音：オフ'};
$('#sound').addEventListener('input',e=>{const t=e.target;Sound.set(t.type==='checkbox'?{on:t.checked}:{[t.id.slice(2)]:+t.value});soundUI()});
$('#sound').addEventListener('change',e=>{if(e.target.id!=='s-bgm')Sound.se('tap')});
addEventListener('click',e=>{if(!e.target.closest('#sound'))$('#sound').open=false});
soundUI();

/* 起動: 途中のオンラインゲーム → 招待リンク → 通常 */
const net=load('sessionStorage','onw-net'), inv=location.hash.match(/^#room-([a-z0-9]{6})$/);
if(net?.role==='host') host(net);
else if(net?.role==='guest') join(net);
else{ if(inv){G=null;cover=false;entry={name:load('localStorage','onw-name')||'',code:inv[1],error:''}} render() }
