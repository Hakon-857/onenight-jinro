/* ワンナイト人狼の進行と勝敗判定 */

/* ---------- 判定ロジック（画面に依存しない） ---------- */
/* votes[i] = 投票先の番号 / -1 = 平和村 / -2 = 棄権（飛ばされた人）。平和村が単独で最多なら処刑なし */
function countVotes(cur, votes){
  const got = cur.map(()=>0);
  let peace = 0;
  votes.forEach((t,i)=>{ const w = cur[i]==='mayor' ? 2 : 1; if(t>=0) got[t] += w; else if(t===-1) peace += w; });
  const max = Math.max(...got), same = got.every(v=>v===got[0]);
  return {got, peace, executed: same || peace>max ? [] : got.flatMap((v,i)=>v===max?[i]:[])};
}
/* dead = 処刑+道連れ / taken = 人狼に道連れにされた人（吊人でも勝てない） / redHit = 人狼の道連れが赤ずきんに当たったか */
function judge({cur, got, executed, dead, redHit, taken}){
  const who = f => cur.flatMap((r,i)=>f(r,i)?[i]:[]);
  const vil = r => R[r].team==='vil', wolfTeam = r => R[r].team==='wolf';
  const hung = who((r,i)=>r==='hanged'&&dead.includes(i)&&i!==taken);
  if(hung.length)
    return {title:'吊人の勝ち', why:'吊人が処刑か狩人の道連れで命を落としたので、吊人の単独勝利。', win:hung};
  if(cur.some((r,i)=>r==='killer'&&got[i]>0))
    return {title:'シリアルキラーの勝ち', why:'シリアルキラーに票が入ったので、シリアルキラーの単独勝利。', win:who((r,i)=>r==='killer'&&got[i]>0)};
  if(redHit)
    return {title:'人狼陣営の勝ち', why:'処刑された人狼が、赤ずきんを見抜いて道連れにした。', win:who(wolfTeam)};
  if(!cur.some(r=>R[r].wolf)){
    if(executed.length)
      return {title:'処刑された人の勝ち', why:'人狼のいない平和村で処刑が出たので、処刑された人だけが勝利。', win:[...executed]};
    return {title:'村人陣営の勝ち', why:'場に人狼はいなかった。誰も処刑しなかったので村人陣営の勝利（狂人もこちら側）。', win:who(r=>vil(r)||r==='madman')};
  }
  if(dead.some(i=>R[cur[i]].wolf))
    return {title:'村人陣営の勝ち', why:'人狼を仕留めた。', win:who(vil)};
  return {title:'人狼陣営の勝ち', why:'人狼は生き残った。', win:who(wolfTeam)};
}
/* ---------- ここまで判定 ---------- */

/* ============ ゲーム進行（g = 全情報を持つ状態） ============ */
const seenAs = r=>r==='madman'&&C.disguise?'villager':r;
function newGame(){
  const deck=shuffle(ROLES.flatMap(r=>Array(C.roles[r.id]||0).fill(r.id))), n=C.names.length;
  const init=deck.slice(0,n), graveInit=deck.slice(n);
  const p=init.map(()=>({info:[],mail:[],seen:[],msg:'',done:false,ready:false}));
  init.forEach((r,i)=>{
    const o=others(i), t=o[rnd(o.length)], k=R[r].night, info=p[i].info;
    if(r==='whitethief') p[t].mail.push('予告状が届きました。この村には白怪盗がいます。');
    if(r==='mob'){p[t].mail.push(`${C.names[i]}さんが訪ねてきました。モブおじさんです。`);info.push(['訪問した相手',C.names[t]])}
    if(k==='wolves'||k==='big'){
      const s=o.filter(j=>R[init[j]].seen).map(j=>C.names[j]), mate=R[r].wolf;
      info.push(s.length?[mate?'仲間の人狼':'人狼に見える人',s.join('、')]:[mate?'仲間はいません。一匹狼です。':'人狼に見える人はいません。']);
    }
    if(k==='big') info.push(['墓地の2枚',graveInit.map(x=>R[x].name).join('、')]);
    if(k==='prof'){const s=o.filter(j=>init[j]==='killer').map(j=>C.names[j]);info.push(s.length?['シリアルキラー',s.join('、')]:['シリアルキラーは場にいません。'])}
  });
  return {screen:'night',turn:0,step:'gate',init,cur:[...init],graveInit,grave:[...graveInit],p,votes:[],log:[],result:null};
}
const isPlayer = (i,v)=>Number.isInteger(v)&&v>=0&&v<C.names.length&&v!==i;
function nightOK(g,i,v){
  const k=R[g.init[i]].night;
  return k==='seer'?isPlayer(i,v)||v==='grave':k==='peek'?isPlayer(i,v):k==='swap'?isPlayer(i,v)||v==='none'
    :k==='vamp'?isPlayer(i,v)||['none','g0','g1'].includes(v):true;
}
function doNight(g,i,v){
  const k=R[g.init[i]].night, P=g.p[i], my=R[g.init[i]].name, my2=`${C.names[i]}（${my}）`;
  P.msg='夜の行動はこれで終わりです。'; P.done=true;
  if((k==='seer'&&v!=='grave')||k==='peek'){const r=seenAs(g.init[v]);P.seen=[{r,t:C.names[v]}];P.msg=`${C.names[v]}さんは「${R[r].name}」でした。`;g.log.push(`${my2}が${C.names[v]}を占った`)}
  else if(k==='seer'){P.seen=g.graveInit.map((r,x)=>({r:seenAs(r),t:x?'墓地の右':'墓地の左'}));P.msg='墓地のカードを確認しました。';g.log.push(`${my2}が墓地を見た`)}
  else if(k==='swap'||k==='vamp'){
    if(v==='none'){P.msg='交換しませんでした。';g.log.push(`${my2}は交換しなかった`);return}
    const x=v==='g0'?0:v==='g1'?1:-1, label=x<0?C.names[v]:x?'墓地の右':'墓地の左', mine=g.cur[i];
    const shown=C.show==='init'?(x<0?g.init[v]:g.graveInit[x]):(x<0?g.cur[v]:g.grave[x]);
    if(x<0){g.cur[i]=g.cur[v];g.cur[v]=mine}else{g.cur[i]=g.grave[x];g.grave[x]=mine}
    P.seen=[{r:shown,t:label}];
    P.msg=`${label}${x<0?'さん':''}と交換しました。`+(C.show==='init'?`相手の最初の役職は「${R[shown].name}」です。先に別の交換があった場合、受け取ったカードとは違うことがあります。`:`あなたのカードは「${R[shown].name}」（${TEAM[R[shown].team]}）になりました。新しい役職の夜の力は使えません。`);
    g.log.push(`${my2}が${label}と交換した`);
  }
}
function toDay(g){g.screen='day';g.turn=0;g.pausedLeft=null;g.deadline=Date.now()+C.minutes*6e4}
function toVote(g){if(g.mode==='long')return longVote(g);g.screen='vote';g.turn=0;g.step='gate';g.votes=C.names.map(()=>null)}
const remain = g=>Math.max(0,g.pausedLeft??g.deadline-Date.now());
function pauseDay(g){if(g.pausedLeft==null)g.pausedLeft=remain(g);else{g.deadline=Date.now()+g.pausedLeft;g.pausedLeft=null}}
function plusDay(g){if(g.pausedLeft==null)g.deadline=Date.now()+remain(g)+6e4;else g.pausedLeft+=6e4}
function openVotes(g){
  Object.assign(g,countVotes(g.cur,g.votes)); g.dead=[...g.executed]; g.redHit=false; g.taken=null; g.screen='open'; g.queue=[]; g.wolfPicks=[];
  g.double=g.cur.flatMap((r,i)=>r==='mayor'?[i]:[]);
  if(g.executed.length<C.names.length){
    if(g.cur.includes('redhood')) g.executed.filter(i=>R[g.cur[i]].wolf).forEach(i=>g.queue.push({i,k:'wolf'}));
    g.executed.filter(i=>g.cur[i]==='hunter').forEach(i=>g.queue.push({i,k:'hunter'}));
  }
}
/* v = 相手の番号 / -1 = 道連れなし（人狼の-1は切断などで飛ばされたとき） */
function doPick(g,v){
  const q=g.queue.shift();
  if(q.k==='wolf'){
    if(v>=0) g.wolfPicks.push(v);
    if(!g.queue.some(x=>x.k==='wolf')&&g.wolfPicks.length){      // 人狼全員が選んだら多数決（同数は抽選）
      const c=tally(g.wolfPicks), m=Math.max(...Object.values(c)), top=Object.keys(c).filter(x=>c[x]===m), t=+top[rnd(top.length)];
      g.dead.push(t); g.taken=t; g.redHit=g.cur[t]==='redhood'; g.log.push(`処刑された人狼が${C.names[t]}を道連れにした`);
    }
  }else if(v>=0){g.dead.push(v);g.log.push(`${C.names[q.i]}（狩人）が${C.names[v]}を道連れにした`)}
  advance(g);
}
function advance(g){
  if(g.queue.length&&g.dead.length<C.names.length){g.screen='pick';return}
  g.result=judge({cur:g.cur,got:g.got,executed:g.executed,dead:g.dead,redHit:g.redHit,taken:g.taken}); g.screen='result';
}
