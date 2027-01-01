/* 画面の組み立て */

/* ============ 部品 ============ */
const themeId = ()=>Object.hasOwn(THEMES,C.theme)?C.theme:'tarot';
const img = (id,big,th)=>{
  const u=`${IMAGE_DIR}${th||themeId()}/${big?'cards':'thumbs'}/${id+IMAGE_EXT}`;
  return USE_IMAGES&&!missing.has(u)?`<img src="${u}" alt="" decoding="sync" onerror="missing.add(this.getAttribute('src'));this.remove()">`:'';
};
function card(id, cls=''){
  const big=cls.includes('big');
  if(id==='back') return `<div class="card back ${cls}"><div class="glyph"><span>？</span></div>${img('back',big)}</div>`;
  const r=R[id]; return `<div class="card ${cls}" style="--c:var(--${teamOf(id)})"><div class="glyph"><span>${r.glyph}</span></div><b>${r.name}</b>${img(isLong()&&LONG_TEAM[id]?id+'_long':id,big)}</div>`;
}
/* 新しい画面に切り替わったときだけ、裏面からめくれる */
let fresh=false;
const reveal = id=>`<div class="reveal"><button type="button" class="cardbtn" data-a="zoom" data-v="${id}" aria-label="${R[id].name}のくわしい説明を見る">${fresh?`<div class="flip"><div class="in">${card(id,'big')}${card('back','big')}</div></div>`:card(id,'big')}</button><p class="small soft">カードを押すと、くわしい説明が見られます</p></div>`;
const zoomCard = id=>`<button type="button" class="cardbtn" data-a="zoom" data-v="${id}" aria-label="${R[id].name}の説明を見る">${card(id)}</button>`;
const fig = (r,t)=>`<figure>${zoomCard(r)}<figcaption>${R[r].name}<span>${esc(t)}</span></figcaption></figure>`;

function zoom(id){
  const r=R[id],d=$('#zoom');
  d.innerHTML=`<div class="z">${card(id,'big')}<div><h2>${r.name}</h2><p class="soft">${TEAM[teamOf(id)]}</p><dl class="detail"><dt>能力</dt><dd>${textOf(id)}</dd>${detailOf(id).map((x,i)=>x?`<dt>${['勝利条件','占い結果','注意'][i]}</dt><dd>${x}</dd>`:'').join('')}</dl><button type="button" id="zoom-x">閉じる</button></div></div>`;
  d.showModal(); d.scrollTop=0;
}
$('#zoom').addEventListener('click',e=>{if(e.target.id==='zoom'||e.target.id==='zoom-x')$('#zoom').close()});
const btn = (a,label,cls='',extra='')=>`<button type="button" id="b-${a}" data-a="${a}" class="${cls}" ${extra}>${label}</button>`;
const choice = (v,label)=>`<button type="button" id="c-${v}" data-a="pick" data-v="${v}" aria-pressed="${String(pick)===String(v)}">${label}</button>`;
const themePick = ()=>`<div class="themes" role="group" aria-label="絵柄">${Object.entries(THEMES).map(([k,t])=>`<button type="button" id="t-${k}" data-a="theme" data-v="${k}" ${N&&!isHost()?"disabled":""} aria-pressed="${k===themeId()}"><span class="two">${img('werewolf',0,k)}${img('seer',0,k)}</span><span><b>${t.name}</b><small>${t.note}</small></span></button>`).join('')}</div>`;
const reduceNote = ()=>C.reduce&&!isSecret()?'<p class="small soft">この中の1枚が、村人に変わっているかもしれません。</p>':'';
const RULES = {one:['ワンナイト人狼','一夜だけの短期決戦。3〜12人'],long:['普通の人狼','夜と昼をくり返す。4〜16人']};
const rulePick = ()=>`<div class="themes" role="group" aria-label="ルール">${Object.entries(RULES).map(([k,t])=>`<button type="button" id="r-${k}" data-a="mode" data-v="${k}" ${N&&!isHost()?"disabled":""} aria-pressed="${k===(isLong()?'long':'one')}"><span><b>${t[0]}</b><small>${t[1]}</small></span></button>`).join('')}</div>`;
const pickers = i=>others(i).map(j=>choice(j,name(j))).join('');
const recipe = ()=>isSecret()?'シークレットです。何がいるかは、ゲームが終わるまでわかりません。':roleList().filter(r=>D()[r.id]).map(r=>`${r.name}${D()[r.id]>1?'×'+(+D()[r.id]):''}`).join('、');
/* 役職の一覧。枚数ぶんのカードを、陣営ごとに並べる */
const deckCards = ()=>isSecret()?`<p>${recipe()}</p>`:`<div class="deck">${Object.keys(TEAM).flatMap(k=>roleList().filter(r=>teamOf(r.id)===k)).map(r=>`<figure>${zoomCard(r.id)}<figcaption>${r.name}</figcaption></figure>`.repeat(D()[r.id]||0)).join('')}</div>`;
/* 参加者の一覧（普通の人狼では、脱落した人も並べる） */
const roster = ()=>{const long=G.mode==='long',on=C.names.map((_,i)=>!long||G.alive[i]),live=on.filter(Boolean).length;
  return `<div class="info"><h3>${long&&live<on.length?`生き残り ${live}人 ／ 参加者 ${on.length}人`:`参加者 ${on.length}人`}</h3><ul class="members">${on.map((ok,i)=>{const t=[N&&i===G.me&&'あなた',!ok&&esc(G.fate[i]),N&&G.off.includes(i)&&'切断中'].filter(Boolean).join('・');return `<li class="${ok?'':'out'}"><b>${name(i)}</b>${t?`<small>${t}</small>`:''}</li>`}).join('')}</ul></div>`};
const book = only=>`<details id="book"><summary>役職の説明を見る</summary><p class="small soft">カードを押すと、勝利条件や注意点も見られます。</p><div class="book">${roleList().filter(r=>!only||isSecret()||D()[r.id]).map(r=>`<div>${zoomCard(r.id)}<div><h3>${r.name}</h3><p class="small soft">${TEAM[teamOf(r.id)]}</p><p>${textOf(r.id)}</p></div></div>`).join('')}</div></details>`;
const infoBox = P=>P.info.length?`<div class="info">${P.info.map(x=>`<p>${x[1]!=null?`${esc(x[0])}：<b>${esc(x[1])}</b>`:esc(x[0])}</p>`).join('')}</div>`:'';
const nightBox = P=>`${P.seen.length?`<div class="cards">${P.seen.map(s=>fig(s.r,s.t)).join('')}</div>`:''}<div class="info"><p>${esc(P.msg)}</p></div>
  <div class="info"><h3>朝の知らせ</h3>${P.mail.length?P.mail.map(m=>`<p>${esc(m)}</p>`).join(''):'<p>あなたへの知らせはありません。</p>'}</div>`;
/* オンライン中だけ: 自分の夜の情報を見返す欄 */
const memo = ()=>{if(!N||!G.p[G.me])return'';const P=G.p[G.me],r=R[G.init[G.me]];return `<details id="memo"><summary>自分のカードと夜の結果を見る</summary><div class="stack mid" style="padding-block:10px"><p>最初の役職は<b>${r.name}</b>（${TEAM[r.team]}）</p>${infoBox(P)}${P.done?nightBox(P):''}</div></details>`};
const waiting = (t,extra='')=>`<div class="stack mid"><h1 tabindex="-1">みんなを待っています</h1><p>${t}</p>${extra}<p><b>${+G.count} / ${+G.total}人が完了</b></p>${card('back','big')}${G.mode==='long'?longMemo():memo()}</div>`;
function hostBar(){
  if(!isHost()||!G||['result','lresult'].includes(G.screen)) return '';
  const stuck=(['night','vote','lnight','lvote'].includes(G.screen)&&G.step==='wait')||(G.screen==='pick'&&G.queue[0].i!==0);
  return `<div class="bar"><p class="small">${G.off.length?`<span class="warn">切断中：${G.off.map(name).join('、')}</span>`:'部屋主メニュー'}</p><div class="row">${stuck?btn('skip',N.sure==='skip'?'本当に飛ばす':'終わっていない人を飛ばす'):''}${btn('abort',N.sure==='abort'?'本当に中止する':'ゲームを中止')}</div></div>`;
}

/* ============ 画面 ============ */
const secretPanel = ()=>`<div class="secret"><div class="backs">${card('back').repeat(5)}</div><h3>何がいるかは、誰も知らない</h3><p>配役はゲーム開始時に決まり、<br>結果発表まで公開されません。</p></div>`;
/* 準備画面。1台・部屋主・参加者で共通。参加者（view）には同じ内容を、操作できない形で見せる */
function vSetup(){
  const n=C.names.length, t=total(), d=need()-t, w=[], on=isHost(), view=!!N&&!on, lock=view?'disabled':'';
  const deck=D(), wolves=(deck.werewolf||0)+(deck.bigwolf||0); let stop=n<minP()||n>maxP();
  if(isSecret()){}
  else if(isLong()){
    if(!wolves){w.push('人狼を1枚以上入れてください。');stop=true}
    else if(!d&&wolves>=n-wolves-(deck.vampire||0)-(deck.batvamp||0)){w.push('人狼が多すぎて、始まった瞬間に決着してしまいます。');stop=true}
    for(const r of LONG_PAIR) if(deck[r]%2){w.push(`${R[r].name}は2枚1組で入れてください。`);stop=true}
  }else{
    if(!ROLES.some(r=>r.wolf&&deck[r.id])) w.push('人狼が1枚も入っていません。');
    if(deck.profiler&&!deck.killer) w.push('シリアルキラーなしだと、プロファイラーの力は意味がありません。');
  }
  if(n>maxP()) w.push(`このルールは${maxP()}人までです。`);
  if(n<minP()) w.push(`${minP()}人から遊べます。あと${minP()-n}人必要です。`);
  const members=on?`<div class="info"><p>部屋コード</p><p class="code" id="code">${N.code}</p><p class="small soft">友達に同じHTMLを開いてもらい、「オンラインで遊ぶ」からこのコードを入れてもらってください。</p></div>
    ${btn('copy',N.copied?'コピーしました':location.protocol.startsWith('http')?'招待リンクをコピー':'コードをコピー')}
    ${C.names.map((x,i)=>`<div class="name"><p class="who">${esc(x)}${i?'':'（部屋主）'}</p>${i?`<button type="button" id="d-${i}" data-a="kick" data-v="${i}" aria-label="${esc(x)}さんを外す">×</button>`:''}</div>`).join('')}
    ${btn('leave','部屋を閉じる')}`
   :view?`<div class="info"><p>部屋コード</p><p class="code">${esc(N.code)}</p></div>
    ${C.names.map((x,i)=>`<div class="name"><p class="who">${esc(x)}${i===0?'（部屋主）':i===N.me?'（あなた）':''}</p></div>`).join('')}
    ${btn('leave','部屋を出る')}`
   :`${C.names.map((x,i)=>`<div class="name"><input id="n-${i}" data-n="${i}" maxlength="12" aria-label="${i+1}人目の名前" value="${esc(x)}"><button type="button" id="d-${i}" data-a="del" data-v="${i}" aria-label="${i+1}人目を外す" ${n<=3?'disabled':''}>×</button></div>`).join('')}
    ${btn('add','メンバーを追加','',n>=maxP()?'disabled':'')}`;
  return `${view?'<div class="view">':''}${view?`<div class="stack mid" style="margin-bottom:28px"><h1 tabindex="-1">部屋に入りました</h1><p>部屋主が決めている内容が、そのまま見えています。カードを押すと説明が読めます。何を入れるか、みんなで話しながら待とう。</p></div>`
  :on?`<div class="stack mid" style="margin-bottom:28px"><h1 tabindex="-1">オンラインの部屋</h1><p>メンバーがそろったら、配役を決めて始めよう。部屋主はこの画面を閉じないでね。</p></div>`
  :`<div class="hero"><div class="lead"><h1 tabindex="-1">${isLong()?'人狼<br>ゲーム':'ワンナイト<br>人狼'}</h1><p>${isLong()?'狼を見つけるまで、村の夜は明けない。':'月が沈むまでに、村にひそむ狼を探せ。'}</p><div class="row" style="justify-content:inherit">${btn('online','オンラインで遊ぶ','main')}</div><p class="small soft">下の設定からは、1台の端末を回して遊べます。</p></div>
  <div class="fan" aria-hidden="true">${(isLong()?['fated','medium','werewolf','dreamer','batvamp']:['redhood','seer','werewolf','thief','bigwolf']).map((x,i)=>card(x).replace('style="',`style="--i:${i-2};`)).join('')}</div></div>`}
  <section class="info stylebox">${on?'<p class="small soft">ここで選んだルールと絵柄が、参加者全員に反映されます。</p>':''}<h2>ルール</h2>${rulePick()}<h2>絵柄</h2>${themePick()}</section>
  <div class="setup"><section><h2>メンバー ${n}人</h2>${members}
  <h2 style="margin-top:16px">ルール設定</h2>
  <label class="opt">議論の時間<select ${lock} id="o-minutes" data-o="minutes">${[1,2,3,4,5,7,10].map(m=>`<option value="${m}" ${m===C.minutes?'selected':''}>${m}分</option>`).join('')}</select></label>
  <label class="opt"><input ${lock} type="checkbox" id="o-auto" data-o="auto" ${C.auto?'checked':''}>時間切れで自動的に投票へ</label>
  ${isLong()?`${[['firstSeer','第1夜の占い',{random:'人間を知る',choose:'自分で占う',none:'占いなし'},n<8?'少人数なら「占いなし」がおすすめ':'10人前後なら「人間を知る」推奨'],
    ['vstyle','投票スタイル',{same:'いっせい投票',seat:'席順投票',free:'自由投票',anon:'匿名投票'},{same:'全員でこっそり投票し、開票で公開',seat:'脱落者の次の席から順番に公開投票',free:'投票したい人から順に公開投票',anon:'誰が誰に入れたかは非公開'}[C.vstyle]],
    ['tie','決選も同数のとき',{none:'処刑なし',random:'ランダム処刑',choose:'選択式'},{none:'その日は誰も処刑しない',random:'対象者からくじ引きで1人を処刑',choose:'くじ引きか処刑なしかを多数決'}[C.tie]]
    ].map(([k,t,o,h])=>`<label class="opt">${t}<select ${lock} id="o-${k}" data-o="${k}">${Object.entries(o).map(([v,x])=>`<option value="${v}" ${C[k]===v?'selected':''}>${x}</option>`).join('')}</select></label><p class="small soft hint">${h}</p>`).join('')}
  ${[['firstKill','第1夜の殺害なし',1],['reduce','ランダムに役職を1枚減らす'],['ghost','脱落者の答え確認をスキップ',1],['reguard','狩人が同じ人を続けて守れる']].map(([k,t,inv])=>`<label class="opt"><input ${lock} type="checkbox" id="o-${k}" data-o="${k}" ${inv?'data-inv="1"':''} ${!!C[k]!==!!inv?'checked':''}>${t}</label>`).join('')}`:`<label class="opt">交換で見えるカード<select ${lock} id="o-show" data-o="show"><option value="now" ${C.show==='now'?'selected':''}>交換直前</option><option value="init" ${C.show==='init'?'selected':''}>最初の配役</option></select></label>
  <label class="opt"><input ${lock} type="checkbox" id="o-disguise" data-o="disguise" ${C.disguise?'checked':''}>狂人を占うと「村人」と出る</label>`}
  ${isLong()?`<h3 style="margin-top:8px">得点</h3>${Object.entries(PT).map(([k,t])=>`<label class="opt">${t}<input ${lock} type="number" class="num" inputmode="numeric" min="0" max="999" id="q-${k}" data-q="${k}" value="${+C.pt[k]}"></label>`).join('')}<p class="small soft">富豪が生き残ると勝利点が2倍</p>`:''}
  </section><section><h2>役職カード</h2>
  ${view?'':`<div class="row">${btn('basic','基本セット')}${btn('rich','にぎやかセット')}${btn('chaos','ランダム')}${isLong()?btn('secret','シークレット','',`aria-pressed="${isSecret()}"`):''}</div>`}
  ${isSecret()?secretPanel():Object.keys(TEAM).map(k=>`<h3 class="team" style="--t:var(--${k})">${TEAM[k]}</h3><div class="roles">${roleList().filter(r=>teamOf(r.id)===k).map(r=>{const c=deck[r.id]||0;return `<div class="role ${c?'':'off'}">${zoomCard(r.id)}<p class="n">${r.name}</p>${view?`<p class="held">${c?`×${c}`:"なし"}</p>`:`<div class="count"><button type="button" id="m-${r.id}" data-a="minus" data-v="${r.id}" aria-label="${r.name}を減らす" ${c?'':'disabled'}>−</button><output>${c}</output><button type="button" id="p-${r.id}" data-a="plus" data-v="${r.id}" aria-label="${r.name}を増やす">＋</button></div>`}</div>`}).join('')}</div>`).join('')}
  </section></div>${isLong()?scoreBox():''}<div style="margin-top:28px">${book()}</div>
  <div class="bar"><div><b>${isSecret()?'シークレット':`${t} / ${need()}枚`}</b> ${d&&!isSecret()?`<span class="warn">${d>0?`あと${d}枚足りません`:`${-d}枚多いです`}</span>`:''}${w.map(x=>`<p class="small warn">${x}</p>`).join('')}</div>${view?'<p class="small">部屋主の開始を待っています</p>':btn('start','ゲーム開始','main',d&&!isSecret()||stop?'disabled':'')}</div>${view?'</div>':''}`;
}
const vEntry = ()=>`<div class="stack mid"><h1 tabindex="-1">オンラインで遊ぶ</h1><p>それぞれの端末から参加します。会話はDiscordなどの通話でどうぞ。</p>
  ${entry.error?`<div class="info" role="alert"><p class="warn">${esc(entry.error)}</p></div>`:''}
  <label class="field">あなたの名前<input id="e-name" data-e="name" maxlength="12" autocomplete="off" value="${esc(entry.name)}"></label>
  <div class="info stack"><h2>部屋に入る</h2><label class="field">部屋コード（6文字）<input id="e-code" data-e="code" maxlength="6" autocapitalize="none" autocomplete="off" spellcheck="false" value="${esc(entry.code)}"></label>${btn('join','この部屋に入る','main')}</div>
  <div class="info stack"><h2>部屋を作る</h2><p>あなたが部屋主になって、コードを友達に送ります。ルールや絵柄は、部屋を作ったあとでも変えられます。</p>${themePick()}${btn('create','新しい部屋を作る','main')}</div>${btn('back','戻る')}</div>`;
const vStatus = ()=>`<div class="stack mid"><h1 tabindex="-1">${esc(N.status)}</h1><p>部屋コード <b>${esc(N.code)}</b></p>${card('back','big')}${btn('leave','やめる')}</div>`;
function gate(i,what){return `<div class="stack mid"><h1 tabindex="-1">${name(i)}さんの番</h1><p>${name(i)}さんに端末を渡してください。ほかの人は画面を見ないでね。</p>${card('back','big')}${btn('open',what,'main')}<p class="soft small">${G.mode==='long'?`${living(G).indexOf(i)+1} / ${living(G).length}`:`${G.turn+1} / ${C.names.length}`}人目</p></div>`}
function vNight(){
  const i=me(); if(G.step==='gate') return gate(i,'自分のカードを見る');
  if(G.step==='wait') return waiting('全員の夜の行動が終わると朝になります。');
  const r=R[G.init[i]], k=r.night, P=G.p[i];
  if(G.step==='done') return `<div class="stack mid"><h1 tabindex="-1">夜の結果</h1>${nightBox(P)}${btn('next',N?'確認した':'覚えた。画面を隠す','main')}</div>`;
  const act=k==='seer'?['誰を占う？',pickers(i)+choice('grave','墓地の2枚')]:k==='peek'?['誰を占う？',pickers(i)]
    :k==='swap'?['誰と交換する？',pickers(i)+choice('none','交換しない')]
    :k==='vamp'?['誰と交換する？',pickers(i)+choice('g0','墓地の左')+choice('g1','墓地の右')+choice('none','交換しない')]
    :N?null:['いちばん気になる人は？',pickers(i),1];
  return `<div class="stack mid"><h1 tabindex="-1">あなたは${r.name}</h1>${reveal(r.id)}<p><b>${TEAM[r.team]}</b><br>${r.text}</p>${infoBox(P)}
  ${act?`<h2>${act[0]}</h2>${act[2]?'<p class="soft small">操作の有無で役職がバレないための質問です。ゲームには影響しません。</p>':''}<div class="choices">${act[1]}</div>${btn('act','決定','main',pick===null?'disabled':'')}`:btn('act','次へ','main')}</div>`;
}
const mmss = ms=>{const s=Math.ceil(ms/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
const vDay = ()=>`<div class="stack mid"><h1 tabindex="-1">${G.mode==='long'?`${+G.day}日目の朝`:'朝になりました'}</h1>${G.mode==='long'?longMorning():''}<p>誰が人狼か、みんなで話し合おう。</p>
  <div id="clock" role="timer">${mmss(remain(G))}</div>
  ${!N||isHost()?`<div class="row">${btn('pause',G.pausedLeft==null?'一時停止':'再開する')}${btn('plus1','1分のばす')}${btn('tovote','投票へ進む','main')}</div>`:`<p class="soft">${G.paused?'一時停止中です。':'投票へは部屋主が進めます。'}</p>`}
  ${roster()}<div class="info"><h3>この村の役職${isSecret()?'':` ${total()}枚`}</h3>${deckCards()}${G.mode==='long'?reduceNote():'<p class="small soft">このうち2枚は墓地にあります。</p>'}</div>${G.mode==='long'?(N?longMemo():answerBtn()):memo()}${book(true)}</div>`;
function vVote(){
  const i=me(); if(G.step==='gate') return gate(i,'投票する');
  if(G.step==='wait') return waiting('全員の投票がそろうと開票します。');
  return `<div class="stack mid"><h1 tabindex="-1">${N?'投票の時間です':name(i)+'さんの投票'}</h1><p>処刑したい人を1人選んでください。人狼がいないと思うなら、平和村に投票しよう。平和村の票が一番多ければ、処刑はありません。</p>
  <div class="choices">${pickers(i)}${choice(-1,'平和村に投票する')}</div>${btn('vote','この内容で投票','main',pick===null?'disabled':'')}${memo()}</div>`;
}
function vOpen(){
  const max=Math.max(1,...G.got), order=G.got.map((v,i)=>i).sort((a,b)=>G.got[b]-G.got[a]);
  const from=t=>G.votes.flatMap((v,i)=>v===t?[name(i)+(G.double.includes(i)?'（2票）':'')]:[]);
  return `<div class="stack mid"><h1 tabindex="-1">${G.executed.length?`${G.executed.map(name).join('、')}さんを処刑`:'処刑される人はいません'}</h1>
  ${G.executed.length?`<div class="cards">${G.executed.map(i=>fig(G.cur[i],C.names[i])).join('')}</div>`:`<p>${G.peace>Math.max(...G.got)?'平和村の票が一番多くなりました。':'全員の票数が同じでした。'}</p>`}
  <div class="info"><ul class="tally">${order.map(i=>`<li><div class="t"><b>${name(i)}</b><span>${+G.got[i]}票</span></div><div class="track"><i style="width:${G.got[i]/max*100}%"></i></div><p class="small soft" style="text-align:left">${from(i).join('、')||'投票した人はいません'}</p></li>`).join('')}</ul></div>
  ${from(-1).length?`<p>平和村：<b>${+G.peace}票</b><br>${from(-1).join('、')}</p>`:''}${from(-2).length?`<p>棄権：${from(-2).join('、')}</p>`:''}
  ${!N||isHost()?btn('after',G.queue.length?'道連れへ進む':'結果を見る','main'):'<p class="soft">次へは部屋主が進めます。</p>'}</div>`;
}
function vPick(){
  const q=G.queue[0], w=q.k==='wolf', mine=!N||q.i===G.me;
  return `<div class="stack mid"><h1 tabindex="-1">${name(q.i)}さんの道連れ</h1>${reveal(G.cur[q.i])}
  ${!mine?`<p>${name(q.i)}さんが、道連れにする人を選んでいます。</p>`:`<p>${w?'赤ずきんだと思う人を1人選んでください。当たれば人狼陣営の逆転勝ちです。処刑された人狼が複数なら多数決で決まります。':'道連れにする人を1人選んでください。'}</p>
  <div class="choices">${C.names.map((_,j)=>j).filter(j=>!G.dead.includes(j)).map(j=>choice(j,name(j))).join('')}${w?'':choice(-1,'道連れにしない')}</div>${btn('take','決定','main',pick===null?'disabled':'')}`}</div>`;
}
function vResult(){
  const s=G.result;
  return `<div class="stack"><div class="stack mid"><h1 tabindex="-1">${esc(s.title)}</h1><p>${esc(s.why)}</p></div>
  <ul class="people">${C.names.map((_,i)=>`<li class="${s.win.includes(i)?'won':''}">${zoomCard(G.cur[i])}<div><h3>${name(i)}${N&&i===G.me?'（あなた）':''}</h3><p>${G.init[i]===G.cur[i]?R[G.cur[i]].name:`${R[G.init[i]].name} → <b>${R[G.cur[i]].name}</b>`}</p><p class="small soft">${G.executed.includes(i)?'処刑された':G.dead.includes(i)?'道連れになった':'生き残った'}</p></div><span class="r">${s.win.includes(i)?'勝ち':'負け'}</span></li>`).join('')}</ul>
  <div class="stack mid"><h2>墓地のカード</h2><div class="cards">${G.grave.map((r,x)=>fig(r,r===G.graveInit[x]?(x?'右':'左'):`最初は${R[G.graveInit[x]].name}`)).join('')}</div>
  ${G.log.length?`<div class="info"><h3>夜からの記録</h3>${G.log.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}
  ${!N||isHost()?`<div class="row">${btn('again','同じ設定でもう一回','main')}${btn('home',N?'部屋に戻る':'設定に戻る')}</div>`:`<p class="soft">次のゲームは部屋主が始めます。</p>${btn('leave','部屋を出る')}`}</div></div>`;
}
/* ---- 普通の人狼の画面 ---- */
const gone = ()=>N&&!G.alive[G.me];
const lines = a=>`<div class="info">${a.map(x=>`<p>${x}</p>`).join('')}</div>`;
const newsBox = P=>P?.news.length?`<div class="info"><h3>あなただけへの知らせ</h3>${P.news.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:'';
const histBox = P=>P.hist.length?`<div class="info"><h3>これまでの記録</h3>${P.hist.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:'';
const longMemo = ()=>{const i=G.me,P=G.p[i],r=R[G.role[i]];return `<details id="memo"><summary>自分の役職と記録を見る</summary><div class="stack mid" style="padding-block:10px"><p>あなたは<b>${r.name}</b>（${TEAM[teamOf(r.id)]}）</p><p>${LONG[r.id]}</p>${infoBox(P)}${histBox(P)}</div></details>${ghostBox()}`};
const ghostBox = ()=>gone()&&C.ghost?`<details id="ghost"><summary>全員の役職を見る（脱落者だけ）</summary><div class="info">${C.names.map((_,j)=>`<p>${name(j)}：<b>${R[G.role[j]].name}</b>${G.alive[j]?'':'（脱落）'}</p>`).join('')}</div></details>`:'';
const ASK = {attack:'誰を襲う？',divine:'誰を占う？',dream:'誰の夢を見る？',guard:'誰を守る？',probe:'誰を調べる？',steal:'誰のカードを盗む？',bomb:'爆弾を仕掛ける？',mark:'誰に印をつける？',channel:'誰の霊を降ろす？'};
const optLabel = (k,v)=>v==='none'?{steal:'盗まない',bomb:'今夜はやめておく',channel:'降ろさない'}[k]:v==='bomb'?'仕掛ける':name(v);
function vLnight(){
  const i=me(); if(G.step==='gate') return gate(i,G.day?'夜の行動へ':'自分のカードを見る');
  if(G.step==='wait') return waiting(gone()?'あなたは脱落しました。村のゆくえを見守りましょう。':'全員の夜の行動が終わると朝になります。');
  const r=R[G.role[i]], P=G.p[i], k=P.kind;
  if(G.step==='done') return `<div class="stack mid"><h1 tabindex="-1">${nightName(G)}</h1>${lines([esc(P.msg)])}${btn('next',N?'確認した':'覚えた。画面を隠す','main')}</div>`;
  const pk=k==='attack'?(G.pack||packPicks(G,i)):[];
  return `<div class="stack mid"><h1 tabindex="-1">${G.day?`${nightName(G)}：${r.name}`:`あなたは${r.name}`}</h1>${G.day?`<div style="width:136px">${zoomCard(r.id)}</div>`:reveal(r.id)}
  <p><b>${TEAM[teamOf(r.id)]}</b><br>${LONG[r.id]}</p>${infoBox(P)}${histBox(P)}
  ${pk.length?lines(pk.map(([a,b])=>`${esc(a)}さんは<b>${esc(b)}</b>さんを選びました。`)):''}
  ${k||!N?`<h2>${ASK[k]||'いちばん気になる人は？'}</h2>${k?'':'<p class="soft small">操作の有無で役職がバレないための質問です。ゲームには影響しません。</p>'}<div class="choices">${k?P.opts.map(v=>choice(v,optLabel(k,v))).join(''):living(G).filter(j=>j!==i).map(j=>choice(j,name(j))).join('')}</div>${btn('act','決定','main',pick===null?'disabled':'')}`:btn('act','眠りにつく','main')}</div>`;
}
const BREAD = {yes:'パン屋がおいしいパンを焼いてくれたそうです。',no:'今日からはもうおいしいパンが食べられません。'};
const longMorning = ()=>`${G.victims.length?`<p>${G.victims.map(name).join('さん、')}さんが、無残な姿で見つかりました。</p>`:G.day===1&&!C.firstKill?'<p>最初の夜は、何事もなく明けました。</p>':'<p>昨夜の犠牲者はいませんでした。</p>'}
  ${BREAD[G.bread]?`<p>${BREAD[G.bread]}</p>`:''}${gone()?'<p class="warn">あなたは脱落しています。発言や投票はできません。</p>':''}${N&&!gone()?newsBox(G.p[G.me]):''}`;
const soFar = ()=>openVote(G)?`<div class="info"><h3>ここまでの投票</h3>${G.order.filter(j=>G.votes[j]!==null).map(j=>`<p>${name(j)} → <b>${G.votes[j]===-1?'棄権':name(G.votes[j])}</b></p>`).join('')||'<p>まだ誰も投票していません。</p>'}</div>`:'';
function vLvote(){
  const i=me(), title=G.choose?'処刑するかを決めよう':G.runoff?'決選投票':'';
  if(G.step==='gate') return gate(i,G.choose?'多数決に参加する':G.runoff?'決選投票をする':'投票する');
  if(G.step==='wait') return waiting(gone()?'あなたは脱落しました。投票を見守りましょう。':C.vstyle==='seat'&&!G.choose&&G.votes[i]===null?`いまは${name(nextVoter(G))}さんの番です。席順に投票します。`:'全員の投票がそろうと開票します。',soFar());
  if(G.step==='who') return `<div class="stack mid"><h1 tabindex="-1">${title||'自由投票'}</h1><p>投票したい人から手をあげて、名前を押してください。</p>${soFar()}<div class="choices">${G.order.filter(j=>G.votes[j]===null).map(j=>`<button type="button" id="v-${j}" data-a="voter" data-v="${j}">${name(j)}</button>`).join('')}</div></div>`;
  if(G.choose) return `<div class="stack mid"><h1 tabindex="-1">${title}</h1><p>決選投票も同数でした。${G.runoff.map(name).join('さん、')}さんの中からくじ引きで処刑するか、今日は処刑しないかを選んでください。同数なら、くじ引きになります。</p>
  <div class="choices">${choice('random','くじ引きで処刑')}${choice('none','処刑しない')}</div>${btn('vote','決定','main',pick===null?'disabled':'')}</div>`;
  return `<div class="stack mid"><h1 tabindex="-1">${N?title||'投票の時間です':`${name(i)}さんの${title||'投票'}`}</h1>${!N&&openVote(G)?'':newsBox(G.p[i])}<p>${G.runoff?'同数だった人の中から、処刑する人を選び直します。':'処刑したい人を1人選んでください。'}${openVote(G)?'投票した相手は、すぐ全員に見えます。':C.vstyle==='anon'?'誰に入れたかは、公開されません。':''}</p>
  ${soFar()}<div class="choices">${nominees(G,i).map(j=>choice(j,name(j))).join('')}</div>${btn('vote','この内容で投票','main',pick===null?'disabled':'')}${!N&&C.vstyle==='free'?btn('revoter','投票する人を選び直す'):''}${N?longMemo():''}</div>`;
}
/* 1台モードで、脱落した人だけが答えを見るボタン */
const answerBtn = ()=>!N&&C.ghost&&!G.alive.every(Boolean)?btn('answer','脱落した人の答え確認'):'';
function answer(open){
  const d=$('#zoom');
  d.innerHTML=`<div class="stack"><h2>答え確認</h2>${open?`<div>${C.names.map((_,j)=>`<p>${name(j)}：<b>${R[G.role[j]].name}</b>${G.alive[j]?'':'（脱落）'}</p>`).join('')}</div>`:'<p>全員の役職が表示されます。脱落した人だけが見てください。</p><button type="button" id="answer-go" class="main">答えを見る</button>'}<button type="button" id="zoom-x">閉じる</button></div>`;
  if(open) return; d.showModal(); $('#answer-go').onclick=()=>answer(true);
}
function vLopen(){
  const e=G.executed, max=Math.max(1,...G.got), order=[...G.pool].sort((a,b)=>G.got[b]-G.got[a]), anon=C.vstyle==='anon', ab=G.votes.flatMap((v,i)=>v===-1?[name(i)]:[]);
  const from=t=>G.votes.flatMap((v,i)=>v===t?[name(i)+(G.weight[i]>1?`（${+G.weight[i]}票）`:'')]:[]);
  return `<div class="stack mid"><h1 tabindex="-1">${e!=null?`${name(e)}さんを処刑`:G.tied?'同数で決まりません':G.ask?'決選投票も同数':'今日の処刑はなし'}</h1>
  <p>${e!=null?(G.how?'同数だったため、くじ引きで選ばれました。':'')+'役職は、ゲームが終わるまで明かされません。':G.tied?`${G.tied.map(name).join('さん、')}さんで決選投票をします。`:G.ask?'くじ引きで処刑するか、処刑なしにするかを多数決で決めます。':G.choice?'多数決で、処刑しないと決まりました。':'票が割れたため、誰も処刑されませんでした。'}</p>
  ${G.choice?`<div class="info"><p>くじ引きで処刑：<b>${+G.choice.random}票</b></p><p>処刑しない：<b>${+G.choice.none}票</b></p></div>`:`<div class="info"><ul class="tally">${order.map(i=>`<li><div class="t"><b>${name(i)}</b><span>${+G.got[i]}票</span></div><div class="track"><i style="width:${G.got[i]/max*100}%"></i></div>${anon?'':`<p class="small soft" style="text-align:left">${from(i).join('、')||'投票した人はいません'}</p>`}</li>`).join('')}</ul></div>
  ${ab.length?`<p>棄権：${ab.join('、')}</p>`:''}`}
  ${!N||isHost()?btn('after',G.tied?'決選投票へ':G.ask?'多数決へ':'次へ進む','main'):'<p class="soft">次へは部屋主が進めます。</p>'}${answerBtn()}</div>`;
}
/* 通算得点。1台は名前ごと、オンラインは参加者ごとに部屋主が持つ */
let board = load('localStorage','onw-score')||{};
const scoreKey = i=>isHost()?N.players[i].token:C.names[i];
const scoreOf = i=>N&&!isHost()?N.totals?.[i]||0:(isHost()?N.score:board)[scoreKey(i)]||0;   // 参加者には、部屋主から届いた合計を見せる
function addScore(g){
  const b=isHost()?N.score:board; g.pts.forEach((p,i)=>{const k=scoreKey(i);b[k]=(b[k]||0)+p.sum});
  g.score=g.pts.map((_,i)=>b[scoreKey(i)]); if(!N) store('localStorage','onw-score',board);
}
function rank(list){                                            // [名前, 点] を順位つきで表示
  const a=[...list].sort((x,y)=>y[1]-x[1]);
  return `<ol class="rank">${a.map(x=>`<li><b>${a.findIndex(y=>y[1]===x[1])+1}位</b><span>${esc(x[0])}</span><b>${+x[1]}点</b></li>`).join('')}</ol>`;
}
const scoreBox = ()=>{const l=C.names.map((x,i)=>[x,scoreOf(i)]);return l.some(x=>x[1])?`<section class="info stylebox"><h2>通算得点</h2>${rank(l)}${N&&!isHost()?'':`<div>${btn('reset','得点をリセット')}</div>`}</section>`:''};
const PT = {vil:'村人陣営の勝ち',wolf:'人狼陣営の勝ち',third:'第3陣営の勝ち',live:'生きて朝を迎えるたび',first:'最初に人狼に殺された人'};
function vLresult(){
  const s=G.result, pt=i=>{const p=G.pts[i];return `${+p.sum}点（${[p.win&&`勝利${+p.win}`,p.live&&`生存${+p.live}`,p.first&&`最初の犠牲${+p.first}`].filter(Boolean).join('＋')||'加点なし'}）`};
  return `<div class="stack"><div class="stack mid"><h1 tabindex="-1">${esc(s.title)}</h1><p>${esc(s.why)}</p>${s.double?'<p class="warn">富豪が生き残ったので、勝った人の勝利点が2倍！</p>':''}</div>
  <ul class="people">${C.names.map((_,i)=>`<li class="${s.win.includes(i)?'won':''}">${zoomCard(G.role[i])}<div><h3>${name(i)}${N&&i===G.me?'（あなた）':''}</h3><p>${G.init[i]===G.role[i]?R[G.role[i]].name:`${R[G.init[i]].name} → <b>${R[G.role[i]].name}</b>`}</p><p class="small soft">${esc(G.fate[i])||'生き残った'}</p><p class="small">${pt(i)}</p></div><span class="r">${s.win.includes(i)?'勝ち':'負け'}</span></li>`).join('')}</ul>
  <div class="stack mid"><div class="info"><h3>通算得点</h3>${rank(C.names.map((x,i)=>[x,G.score[i]]))}</div>
  ${G.log.length?`<div class="info"><h3>村の記録</h3>${G.log.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}
  ${!N||isHost()?`<div class="row">${btn('again','同じ設定でもう一回','main')}${btn('home',N?'部屋に戻る':'設定に戻る')}</div>`:`<p class="soft">次のゲームは部屋主が始めます。</p>${btn('leave','部屋を出る')}`}</div></div>`;
}

const vCover = ()=>`<div class="stack mid"><h1 tabindex="-1">ゲームの途中です</h1><p>${['night','vote','lnight','lvote'].includes(G.screen)?`${name(G.turn)}さんの番から再開します。${name(G.turn)}さんに端末を渡してください。`:'続きから再開できます。'}</p>${card('back','big')}<div class="row">${btn('resume','続きから再開','main')}${btn('home','やめて設定に戻る')}</div></div>`;
