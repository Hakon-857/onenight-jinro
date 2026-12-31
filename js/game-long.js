/* 普通の人狼の進行と勝敗判定 */

/* ============ 普通の人狼（夜と昼をくり返す） ============ */
/* g.role=今の役職 g.init=最初の役職 g.day=0が最初の夜。画面名は先頭にlが付く（昼だけ共通の day）
   g.p[i].kind=夜の行動 opts=選べる相手（どちらも夜の始めに決まる） news=その日だけの本人への知らせ */
const isPack = r=>r==='werewolf'||r==='bigwolf';
const isVamp = r=>r==='vampire'||r==='batvamp';
const living = g=>g.alive.flatMap((a,i)=>a?[i]:[]);
const nightName = g=>g.day?`${+g.day}日目の夜`:'最初の夜';
const pickOne = a=>a[rnd(a.length)];
const PAIRS = ['lover','fated'];

/* ランダムな配役。人狼側と第3陣営が多くなりすぎないように引き直す */
function randomDeck(n){
  const w=n<7?1:n<12?2:3, side=(a,t)=>a.filter(r=>teamOf(r)===t).length;
  for(;;){
    const a=['werewolf']; while(a.length<w) a.push(['werewolf','bigwolf'][rnd(2)]);
    if(n>7&&rnd(3)===0){const r=pickOne(PAIRS);a.push(r,r)}
    const rest=Object.keys(LONG).filter(r=>!isPack(r)&&!PAIRS.includes(r)&&r!=='villager'), v=rnd(Math.ceil(n/4)+1);
    a.push(...shuffle(rest).slice(0,Math.max(0,n-a.length-v))); while(a.length<n) a.push('villager');
    const human=a.filter(r=>!isPack(r)&&!isVamp(r)).length;
    if(side(a,'wolf')<=Math.max(w,Math.floor(n*.4))&&side(a,'third')<=(n<6?0:n<10?1:2)&&human-w>=2&&(a.includes('seer')||a.includes('dreamer'))) return a;
  }
}
function longGame(){
  const cards=isSecret()?randomDeck(C.names.length):Object.keys(LONG).flatMap(r=>Array(D()[r]||0).fill(r)); let lost=null;
  if(C.reduce&&!isSecret()){                                                 // 人狼・吸血鬼・恋人以外の1枚が村人に変わる
    const k=cards.flatMap((r,i)=>isPack(r)||isVamp(r)||PAIRS.includes(r)?[]:[i]);
    if(k.length){const i=pickOne(k);lost=cards[i];cards[i]='villager'}
  }
  const role=shuffle(cards);
  const g={mode:'long',v:4,day:0,role,init:[...role],alive:role.map(()=>true),fate:role.map(()=>''),log:[],fresh:[],victims:[],bread:'',baking:role.includes('baker'),
    haunt:false,revenge:null,first:null,morning:role.map(()=>0),result:null,
    p:role.map(()=>({hist:[],news:[],info:[],mates:[],opts:[],kind:null,lastGuard:null,mark:null,grief:false}))};
  if(lost&&lost!=='villager') g.log.push(`開始前：「${R[lost].name}」が1枚、村人に変わった`);
  startNight(g); return g;
}
function nightKind(g,i){                                        // その夜に使える行動
  const r=g.role[i], lethal=g.day>0||C.firstKill, look=g.day>0||C.firstSeer==='choose';
  if(isPack(r)) return lethal?'attack':null;
  return {seer:look&&'divine',dreamer:look&&'dream',paparazzi:look&&'probe',hunter:lethal&&'guard',cosplayer:lethal&&'guard',
    bomber:lethal&&!g.p[i].bombed&&'bomb',fixer:'mark',thief:!g.day&&'steal',greatmedium:'channel'}[r]||null;
}
function nightOpts(g,i,k){
  const P=g.p[i], o=living(g).filter(j=>j!==i);
  if(k==='attack') return o.filter(j=>!isPack(g.role[j]));
  if(k==='guard') return o.filter(j=>C.reguard||P.lastGuard!==j);
  if(k==='steal') return [...o,'none'];
  if(k==='bomb') return ['bomb','none'];
  if(k==='channel'){const d=g.alive.flatMap((a,j)=>!a?[j]:[]);return d.length?[...d,'none']:[]}
  return o;
}
function startNight(g){
  g.screen='lnight'; g.step='gate'; g.turn=living(g)[0];
  const nm=a=>a.map(j=>C.names[j]).join('、'), who=(i,f)=>g.role.flatMap((x,j)=>j!==i&&g.alive[j]&&f(x)?[j]:[]);
  g.p.forEach((P,i)=>{
    const r=g.role[i], a=g.alive[i];
    Object.assign(P,{done:!a,ready:!a,pick:null,msg:'',info:[],news:[],kind:null,opts:[],mates:[]}); if(!a) return;
    if(isPack(r)){P.mates=who(i,isPack);P.info.push(P.mates.length?['仲間の人狼',nm(P.mates)]:['仲間はいません。一匹狼です。'])}
    if(PAIRS.includes(r)){P.mates=who(i,x=>x===r);P.info.push(P.mates.length?['あなたの恋人',nm(P.mates)]:['あなたの恋人は、もういません。'])}
    if(isVamp(r)){const m=who(i,isVamp);if(m.length)P.info.push(['ほかの吸血鬼',nm(m)])}
    if(r==='mentalist') P.info.push(['人狼',nm(who(i,isPack))||'もういません']);
    if(!g.day&&(r==='oracle'||(r==='seer'&&C.firstSeer==='random'))){
      const o=who(i,x=>!isPack(x)&&!isVamp(x)&&!(r==='seer'&&x==='cosplayer')), w='「人間」';
      if(o.length){const t=C.names[pickOne(o)];P.info.push([`${t}さんは${w}です。`]);P.hist.push(`最初の夜：${t}さんは${w}`)}
    }
    if(['medium','greatmedium','darkmedium'].includes(r)&&g.day){
      if(!g.fresh.length) P.info.push(['直前の昼に、処刑された人はいません。']);
      g.fresh.forEach(j=>{const w=isPack(g.role[j]);P.info.push([`処刑された${C.names[j]}さんは人狼${w?'でした':'ではありませんでした'}。`]);P.hist.push(`${nightName(g)}：${C.names[j]}さんは人狼${w?'だった':'ではなかった'}`)});
    }
    if(r==='fixer'&&P.mark!=null&&g.alive[P.mark]) P.info.push(['いまの印',C.names[P.mark]]);
    const k=nightKind(g,i), o=k?nightOpts(g,i,k):[]; if(o.length){P.kind=k;P.opts=o}
  });
  g.fresh=[];
}
const longNightOK = (g,i,v)=>!g.p[i].kind||g.p[i].opts.includes(v);
function longNight(g,i,v){
  const P=g.p[i], k=P.kind; P.done=true; P.msg='夜の行動はこれで終わりです。'; if(!k) return; P.pick=v;
  const n=nightName(g), t=C.names[v], r=g.role[v], me=`${R[g.role[i]].name}の${C.names[i]}`, rec=x=>P.hist.push(`${n}：${x}`), log=x=>g.log.push(`${n}：${me}が${x}`);
  if(v==='none'){P.msg={steal:'何も盗みませんでした。',bomb:'今夜は爆弾を仕掛けません。',channel:'今夜は降霊しません。'}[k];return}
  if(k==='divine'){
    const x=isPack(r)||r==='cosplayer'?'「人狼」':r==='vampire'?'「吸血鬼」':'「人間」';
    P.msg=`${t}さんは${x}です。`; rec(`${t}さんは${x}`); log(`${t}を占った（${x}）`);
  }
  if(k==='dream'){
    const lie=rnd(3)===0, w=isPack(r)!==lie;
    const x=w?'「人狼」':'「人間」'; P.msg=`夢の中で、${t}さんは${x}でした。3回に1回は、間違った夢を見ます。`; rec(`夢では、${t}さんは${x}`); log(`${t}の夢を見た（${x}${lie?'／間違い':''}）`);
  }
  if(k==='probe'){const x=isPack(r)||r==='cosplayer'?'人狼':r==='seer'?'占い師':'人狼でも占い師でもない人';P.msg=`${t}さんは${x}です。`;rec(`${t}さんは${x}`);log(`${t}を調べた（${x}）`)}
  if(k==='attack') P.msg=`${t}さんを襲うと決めました。人狼が複数いるときは多数決です（同数なら抽選）。`;
  if(k==='guard'){P.msg=`今夜は${t}さんを守ります。`;rec(`${t}さんを護衛`);log(`${t}を守った`)}
  if(k==='mark'){P.mark=v;P.msg=`${t}さんに印をつけました。`;rec(`${t}さんに印をつけた`);log(`${t}に印をつけた`)}
  if(k==='bomb'){P.bombed=true;P.msg='部屋に爆弾を仕掛けました。今夜、あなたに近づいた人は命を落とします。';rec('爆弾を仕掛けた');log('爆弾を仕掛けた')}
  if(k==='steal'){P.msg=`${t}さんから「${R[r].name}」のカードを盗みました。朝から、あなたは${R[r].name}になります。`;rec(`${t}さんの「${R[r].name}」を盗んだ`);log(`${t}の「${R[r].name}」を盗もうとした`)}
  if(k==='channel'){P.msg=`${t}さんの霊を降ろしました。朝から、あなたは${R[r].name}になります。`;rec(`${t}さんを降霊した`);log(`${t}（${R[r].name}）を降霊しようとした`)}
}
const packPicks = (g,i)=>isPack(g.role[i])?g.p[i].mates.filter(j=>g.p[j].pick!=null).map(j=>[C.names[j],C.names[g.p[j].pick]]):[];
/* 命を落としたときの共通処理。運命の恋人は、次の朝に後を追う */
function kill1(g,i,fate){
  g.alive[i]=false; g.fate[i]=fate; g.lastDead=i;
  if(g.role[i]==='fated') g.role.forEach((r,j)=>{if(r==='fated'&&g.alive[j])g.p[j].grief=true});
}
function dawn(g){
  const n=nightName(g), live=living(g), lethal=g.day>0||C.firstKill, dead=new Map(), nm=j=>C.names[j];
  const die=(j,why)=>{if(g.alive[j]&&!dead.has(j)){dead.set(j,why);g.log.push(`${n}：${nm(j)}は${why}`)}};
  const acts=k=>live.filter(i=>g.p[i].kind===k&&g.p[i].pick!=null&&g.p[i].pick!=='none').map(i=>[i,g.p[i].pick]);
  const bombs=acts('bomb').map(a=>a[0]), guards=acts('guard'), packs=live.filter(i=>isPack(g.role[i]));
  live.forEach(i=>{if(g.p[i].grief)die(i,'恋人の後を追った')});
  if(g.haunt) live.forEach(i=>{if(['hunter','cosplayer'].includes(g.role[i]))die(i,'闇の霊媒師の亡霊に襲われた')});
  if(g.revenge!=null) die(g.revenge,'フィクサーの組織に報復された');
  g.haunt=false; g.revenge=null;
  const steal=acts('steal')[0], caught=steal&&isPack(g.role[steal[1]]);   // 人狼は、カードを盗まれると命を落とす（第1夜の殺害なしでも、1人だけでも）
  if(caught) die(steal[1],'怪盗にカードを盗まれ、始末された');
  if(lethal) [...acts('divine'),...acts('probe'),...guards].forEach(([i,v])=>{
    if(g.role[v]==='killer') die(i,'シリアルキラーに近づいて返り討ちにあった');
    if(g.role[v]==='bigwolf') die(i,'大狼に近づいて食い殺された');
    if(bombs.includes(v)) die(i,'ボマーの爆弾に巻き込まれた');
  });
  if(lethal) acts('divine').forEach(([,v])=>{if(g.role[v]==='batvamp')die(v,'占われて灰になった')});
  const hits=acts('attack').map(a=>a[1]);
  if(hits.length&&caught) g.log.push(`${n}：人狼がカードを盗まれたので、襲撃は中止になった`);
  else if(hits.length){
    const c=tally(hits), m=Math.max(...Object.values(c)), t=+pickOne(Object.keys(c).filter(x=>c[x]===m)), r=g.role[t];
    const by=packs.filter(i=>g.p[i].pick===t), low=packs.filter(i=>g.role[i]==='werewolf'), wolf=pickOne([by.filter(i=>low.includes(i)),low,by].find(a=>a.length));   // 返り討ちにあうのは、大狼より人狼が先
    if(guards.some(a=>a[1]===t)) g.log.push(`${n}：人狼が${nm(t)}を襲ったが、護衛に阻まれた`);
    else if(bombs.includes(t)) die(wolf,'ボマーの爆弾に巻き込まれた');
    else if(r==='batvamp'||r==='escapee') g.log.push(`${n}：人狼が${nm(t)}を襲ったが、逃げられた`);
    else{
      die(t,'人狼に襲われた'); if(g.first==null) g.first=t;
      if(r==='killer') die(wolf,'シリアルキラーと相打ちになった');
      if(r==='fixer'&&g.p[t].mark!=null) die(g.p[t].mark,'フィクサーの組織に報復された');
    }
  }
  live.forEach(i=>{if(['hunter','cosplayer'].includes(g.role[i]))g.p[i].lastGuard=g.p[i].kind==='guard'?g.p[i].pick:null});
  if(steal&&!dead.has(steal[0])){
    const [i,v]=steal, r=g.role[v]; g.role[i]=r; g.role[v]='villager'; Object.assign(g.p[i],{mark:null,lastGuard:null,bombed:false});
    g.p[i].news.push(`今日から、あなたは${R[r].name}です。`);
    if(!dead.has(v)){const x=`怪盗に「${R[r].name}」のカードを盗まれました。今日から、あなたは村人です。`;g.p[v].news.push(x);g.p[v].hist.push(`最初の夜：怪盗にカードを盗まれ、村人になった`)}
  }
  acts('channel').forEach(([i,v])=>{if(!dead.has(i)){g.role[i]=g.role[v];g.p[i].bombed=false;g.p[i].news.push(`今日から、あなたは${R[g.role[v]].name}です。`)}});
  g.day++; g.victims=shuffle([...dead.keys()]); g.victims.forEach(j=>kill1(g,j,`${g.day}日目の朝に死亡`));
  living(g).forEach(i=>g.morning[i]++);
  // パン屋: 生きている朝は毎回、全員いなくなった朝は1度だけ知らせる
  const had=g.baking; g.baking=living(g).some(i=>g.role[i]==='baker'); g.bread=g.baking?'yes':had?'no':'';
  if(longEnd(g)) return;
  toDay(g);
}
function longWin(g){
  const L=living(g), a=L.map(i=>g.role[i]), w=a.filter(isPack).length, h=a.filter(r=>!isPack(r)&&!isVamp(r)).length;
  if(w&&w<h) return null;
  const win=t=>g.role.flatMap((r,i)=>teamOf(r)===t?[i]:[]), v=L.filter(i=>isVamp(g.role[i]));
  if(v.length) return {side:'third',title:'吸血鬼の勝ち',why:'決着がついたとき、吸血鬼がひっそり生き残っていた。',win:g.role.flatMap((r,i)=>isVamp(r)?[i]:[])};
  return w?{side:'wolf',title:'人狼陣営の勝ち',why:'人狼の数が、残った人間の数に追いついた。',win:win('wolf')}
    :{side:'vil',title:'村人陣営の勝ち',why:'すべての人狼がいなくなった。',win:win('vil')};
}
function finish(g,res){                                         // 決着。得点もここで計算
  const double=living(g).some(i=>g.role[i]==='rich'), P=C.pt;
  g.result={...res,double}; g.screen='lresult';
  g.pts=g.role.map((_,i)=>{const win=res.win.includes(i)?P[res.side]*(double?2:1):0,live=g.morning[i]*P.live,first=g.first===i?P.first:0;return {win,live,first,sum:win+live+first}});
  addScore(g);
}
function longEnd(g){const r=longWin(g);if(r)finish(g,r);return !!r}
/* 投票スタイル same=いっせい（開票で公開） seat=席順 free=自由 anon=匿名。choose=処刑するかどうかの多数決 */
const voteStyle = g=>g.choose?'same':C.vstyle, openVote = g=>['seat','free'].includes(voteStyle(g));
function longVote(g,runoff=null,choose=false){
  const L=living(g), at=g.lastDead==null?0:Math.max(0,L.findIndex(j=>j>g.lastDead));
  Object.assign(g,{screen:'lvote',runoff,choose,tied:null,ask:null,choice:null,how:'',order:[...L.slice(at),...L.slice(0,at)],votes:g.alive.map(a=>a?null:-2)});
  g.turn=g.order[0]; g.step={seat:'act',free:'who'}[voteStyle(g)]||'gate';
}
const nominees = (g,i)=>(g.runoff||living(g)).filter(j=>j!==i);
const nextVoter = g=>g.order.find(j=>g.votes[j]===null);
const canVote = (g,i)=>g.votes[i]===null&&(voteStyle(g)!=='seat'||nextVoter(g)===i);
const ballotOK = (g,i,v)=>g.choose?['random','none'].includes(v):nominees(g,i).includes(v);
function longOpen(g){                                           // -1=棄権（飛ばされた人） -2=脱落者
  g.screen='lopen'; g.executed=null; g.tied=g.ask=null;
  if(g.choose){
    const n=x=>g.votes.reduce((a,v,i)=>a+(v===x?(g.role[i]==='mayor'?2:1):0),0);   // ここでも村長は2票
    g.choice={random:n('random'),none:n('none')}; g.choose=false;
    return settle(g,g.choice.none>g.choice.random?null:pickOne(g.runoff),'random');
  }
  g.weight=g.role.map(r=>r==='mayor'?2:1);
  g.got=g.alive.map(()=>0); g.votes.forEach((t,i)=>{if(t>=0)g.got[t]+=g.weight[i]}); g.pool=g.runoff||living(g);
  g.weight=g.weight.map((w,i)=>g.votes[i]>=0?w:1);
  const max=Math.max(...g.got), top=max?g.got.flatMap((v,i)=>v===max?[i]:[]):[];
  if(top.length===1) return settle(g,top[0]);
  if(top.length>1&&!g.runoff) return void(g.tied=top);
  if(top.length>1&&C.tie==='choose') return void(g.ask=top);
  if(top.length>1&&C.tie==='random') return settle(g,pickOne(top),'random');
  settle(g,null);
}
function settle(g,e,how=''){                                    // 処刑する人（いなければnull）を確定
  g.executed=e; g.how=how;
  if(e==null) return void g.log.push(`${g.day}日目：処刑なし`);
  kill1(g,e,`${g.day}日目に処刑`); g.fresh=[e];                 // 霊媒師にわかるのは、処刑された人だけ
  g.log.push(`${g.day}日目：${how?'くじ引き':'投票'}で${C.names[e]}を処刑した`);
  if(g.role[e]==='fixer') g.revenge=g.p[e].mark;
  if(g.role[e]==='darkmedium') g.haunt=true;
}
function longAfter(g){
  if(g.tied) return longVote(g,g.tied);
  if(g.ask) return longVote(g,g.ask,true);
  if(g.executed!=null&&g.role[g.executed]==='hanged') return finish(g,{side:'third',title:'吊人の勝ち',why:'処刑されることこそ、吊人の望みだった。',win:[g.executed]});
  if(!longEnd(g)) startNight(g);
}
function longDo(g,i,a,v){
  const P=g.p[i];
  if(g.screen==='lnight'){
    if(a==='act'&&!P.done&&longNightOK(g,i,v)) longNight(g,i,v);
    if(a==='next'&&P.done) P.ready=true;
    if(g.p.every(x=>x.ready)) dawn(g);
  }else if(g.screen==='lvote'&&a==='vote'&&canVote(g,i)&&ballotOK(g,i,v)){
    g.votes[i]=v; if(g.votes.every(x=>x!==null)) longOpen(g);
  }
}
function longSkip(g){
  if(g.screen==='lnight'){g.p.forEach(x=>{x.done=x.ready=true});dawn(g)}
  else if(g.screen==='lvote'){
    if(voteStyle(g)==='seat') g.votes[nextVoter(g)]=-1; else g.votes=g.votes.map(v=>v??-1);
    if(nextVoter(g)==null) longOpen(g);
  }
}
function longView(g,i){
  const S=g.screen, all=S==='lresult'||(C.ghost&&!g.alive[i]), P=g.p[i];
  const v={mode:'long',me:i,screen:S,day:g.day,step:'',alive:g.alive,fate:g.fate,victims:g.victims,bread:g.bread,runoff:g.runoff,total:living(g).length,
    role:g.role.map((r,j)=>all||j===i?r:null),p:g.p.map((x,j)=>j===i?x:null),off:N.players.flatMap((x,j)=>j&&!x.conn?[j]:[])};
  if(S==='lnight'){v.step=P.ready?'wait':P.done?'done':'act';v.count=living(g).filter(j=>g.p[j].ready).length;v.pack=g.alive[i]?packPicks(g,i):[]}
  if(S==='lvote'){v.step=canVote(g,i)?'act':'wait';v.count=living(g).filter(j=>g.votes[j]!==null).length;v.choose=g.choose;if(openVote(g)){v.votes=g.votes;v.order=g.order}}
  if(S==='day'){v.left=remain(g);v.paused=g.pausedLeft!=null}
  if(S==='lopen') {const a=C.vstyle==='anon';Object.assign(v,{votes:a?g.votes.map(x=>x===-1?-1:null):g.votes,got:g.got,weight:a?null:g.weight,pool:g.pool,executed:g.executed,tied:g.tied,ask:g.ask,choice:g.choice,how:g.how})}
  if(S==='lresult') Object.assign(v,{log:g.log,result:g.result,init:g.init,pts:g.pts,score:g.score});
  return v;
}
