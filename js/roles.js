/* 役職の一覧、説明文、おまかせ配役 */

/* team: vil=村人陣営 / wolf=人狼陣営 / third=第3陣営
   wolf:true  … 処刑されたら人狼陣営の負けになるカード
   seen:true  … 仲間確認で「人狼」として見えるカード
   night      … 夜の行動  glyph … 仮イラストの文字 */
const ROLES = [
 {id:'villager', name:'村人', team:'vil', glyph:'村', text:'特別な力はなし。会話だけで人狼を探そう。'},
 {id:'seer', name:'占い師', team:'vil', glyph:'占', night:'seer', text:'プレイヤー1人、または墓地の2枚を確認できる。見えるのは、交換される前の役職。'},
 {id:'thief', name:'怪盗', team:'vil', glyph:'盗', night:'swap', text:'ほかの人と役職を交換できる。交換しなければ村人陣営のまま。相手は交換されたことに気づかない。'},
 {id:'whitethief', name:'白怪盗', team:'vil', glyph:'白', night:'swap', text:'ほかの人と役職を交換できる。交換しなければ村人陣営のまま。さらに、誰か1人へ自動で予告状が届き、白怪盗がいることが伝わる。'},
 {id:'hunter', name:'狩人', team:'vil', glyph:'狩', text:'処刑されたとき、1人を道連れにできる。道連れにしないことも選べる。'},
 {id:'cia', name:'CIA', team:'vil', glyph:'諜', night:'wolves', seen:true, text:'人狼が誰かわかる。ただし人狼たちからは仲間の人狼に見える。CIAだと明かすのは禁止。'},
 {id:'witch', name:'魔女っ子', team:'vil', glyph:'魔', night:'peek', text:'プレイヤー1人の役職を見られる。墓地は見られない。'},
 {id:'vampire', name:'吸血鬼', team:'vil', glyph:'血', night:'vamp', text:'ほかの人、または墓地の1枚と役職を交換できる。交換しなければ村人陣営のまま。相手は交換されたことに気づかない。'},
 {id:'mayor', name:'村長', team:'vil', glyph:'長', text:'投票が2票分になる。'},
 {id:'redhood', name:'赤ずきん', team:'vil', glyph:'赤', night:'wolves', text:'人狼が誰かわかる（CIAも人狼に見える）。処刑された人狼に正体を当てられると、人狼陣営の勝ち。'},
 {id:'baker', name:'パン屋', team:'vil', glyph:'麦', long:true},   // 普通の人狼だけ（ワンナイトではモブおじさんと役割が重なるため）
 {id:'mob', name:'モブおじさん', team:'vil', glyph:'叔', night:'mob', text:'誰か1人を自動で訪問する。相手には自分がモブおじさんだと伝わる。'},
 {id:'profiler', name:'プロファイラー', team:'vil', glyph:'析', night:'prof', text:'シリアルキラーが誰かわかる。いなければ「場にいません」と出る。'},
 {id:'werewolf', name:'人狼', team:'wolf', glyph:'狼', night:'wolves', wolf:true, seen:true, text:'仲間の人狼がわかる。人狼が1人も処刑されなければ勝ち。'},
 {id:'madman', name:'狂人', team:'wolf', glyph:'狂', text:'人狼の味方。ただし誰が人狼かはわからない。自分は処刑されてもOK。平和村では村人陣営になる。'},
 {id:'bigwolf', name:'大狼', team:'wolf', glyph:'大', night:'big', wolf:true, seen:true, text:'仲間の人狼に加えて、墓地の2枚もわかる。'},
 {id:'thiefwolf', name:'怪盗オオカミ', team:'wolf', glyph:'影', night:'swap', wolf:true, text:'ほかの人と役職を交換できる人狼。交換しなければ人狼陣営のまま。相手は交換されたことに気づかない。'},
 {id:'hanged', name:'吊人', team:'third', glyph:'吊', text:'処刑されるか、狩人の道連れで死ぬと単独勝利。'},
 {id:'killer', name:'シリアルキラー', team:'third', glyph:'殺', text:'1票でも入れられたら単独勝利。'},
];
/* 普通の人狼だけに出る役職 */
for(const [id,name,team,glyph] of [
 ['medium','霊媒師','vil','霊'],['greatmedium','偉大な霊媒師','vil','偉'],['darkmedium','闇の霊媒師','vil','闇'],
 ['oracle','神託者','vil','託'],['dreamer','夢師','vil','夢'],['cosplayer','コスプレイヤー','vil','装'],['fixer','フィクサー','vil','印'],
 ['bomber','ボマー','vil','爆'],['rich','富豪','vil','富'],['lover','恋人','vil','恋'],['fated','運命の恋人','vil','運'],
 ['mentalist','メンタリスト','wolf','心'],['paparazzi','パパラッチ','wolf','撮'],['escapee','脱獄犯','wolf','脱'],
 ['batvamp','変身した吸血鬼','third','蝠'],
]) ROLES.push({id,name,team,glyph,long:true});
/* 普通の人狼で使う役職と、その説明（並び順のまま表示） */
const LONG = {
 villager:'特別な力はなし。話し合いと投票で人狼を追い出そう。',
 seer:'毎晩1人を占い、「人間」「人狼」「吸血鬼」のどれかを知る。',
 medium:'直前に処刑された人が、人狼だったかどうかを知る。',
 greatmedium:'霊媒師の力に加えて、死者を1度だけ降霊し、その役職に変身できる。',
 darkmedium:'霊媒師の力を持つ。投票で処刑されると、その夜に亡霊となって狩人とコスプレイヤーを襲う。',
 oracle:'最初の夜に、人狼でも吸血鬼でもない人間を1人知る。',
 dreamer:'毎晩1人を選び、「人間」か「人狼」かを夢で見る。ただし、3回に1回は間違った夢を見る。',
 hunter:'毎晩、自分以外の1人を人狼の襲撃から守る。',
 cosplayer:'狩人と同じように毎晩1人を守れる。ただし、占われると「人狼」と出てしまう。',
 thief:'最初の夜に1人のカードを盗み、朝からその役職になる。盗まれた人は村人になるが、人狼だった場合は命を落とす。',
 fixer:'毎晩1人に印をつける。自分が処刑か襲撃で命を落とすと、最後に印をつけた人も朝に命を落とす。',
 bomber:'1度だけ部屋に爆弾を仕掛け、その夜は襲われない。近づいた人は、味方でも命を落とす。',
 rich:'最後まで生き残ると、勝った人たちの勝利点が2倍になる。',
 lover:'2人1組。お互いが誰かを知っている。',
 fated:'2人1組。お互いを知っている。片方が命を落とすと、もう1人も次の朝に後を追う。',
 baker:'生きているあいだ、毎朝おいしいパンを焼いたことがみんなに知らされる。パン屋が全員いなくなると、それも知らされる。',
 mayor:'昼の投票が2票分になる。',
 werewolf:'毎晩、仲間と1人を選んで襲う。人狼の数が人間と同数になれば勝ち。',
 bigwolf:'毎晩、仲間と1人を選んで襲う。夜に自分へ近づいた人は、みんな命を落とす。',
 madman:'人狼の味方をする人間。誰が人狼かは知らない。',
 mentalist:'人狼の味方をする人間。誰が人狼かを知っているが、人狼からは気づかれない。',
 paparazzi:'人狼の味方をする人間。毎晩1人を調べて、人狼か占い師かそれ以外かを知る。',
 escapee:'人狼の味方をする人間。人狼に襲われても逃げのびる。',
 killer:'人狼の味方をする人間。夜に近づいた占い師・狩人・コスプレイヤー・パパラッチは命を落とす。人狼に襲われたら相打ち。',
 vampire:'決着がついたときに生き残っていれば勝ち。占われると「吸血鬼」と出る。',
 batvamp:'吸血鬼の仲間。人狼や大狼に襲われても飛んで逃げられるが、占われると命を落とす。',
 hanged:'昼の投票で処刑されたら、その場で単独勝利。',
};
/* ワンナイトと陣営が変わる役職。カードの帯の色が違う画像（id_long）を使う */
const LONG_TEAM = {vampire:'third', killer:'wolf'};
/* 1枚までの役職と、2枚組の役職 */
const LONG_ONE = ['thief','greatmedium'], LONG_PAIR = ['lover','fated'];
/* 普通の人狼のおまかせ配役（人数ごと） */
function longSet(n,rich){
  const a=['seer'], add=(r,ok,k=1)=>{if(ok)for(;k--;)a.push(r)}, w=n<7?1:n<12?2:3;
  add('werewolf',true,rich&&w>1?w-1:w); add('bigwolf',rich&&w>1);
  if(rich) for(const r of ['hunter','baker','mentalist','thief','greatmedium','rich','fixer','batvamp','bomber','cosplayer','killer','villager']) add(r,a.length<n);
  else{add('madman',n===6||n>7);add('hunter',n>5);add('medium',n>6);add('baker',n>8);add('lover',n>10,2);add('batvamp',n>12)}
  add('villager',a.length<n,n-a.length); return a;
}
const TEAM = {vil:'村人陣営', wolf:'人狼陣営', third:'第3陣営'};
const R = Object.fromEntries(ROLES.map(r=>[r.id,r]));

/* おまかせ配役。先頭から「人数+2枚」を使う */
const PRESETS = {
 basic:['werewolf','werewolf','seer','thief','villager','villager','madman','hunter','hanged','villager','werewolf','mayor','villager','villager'],
 rich:['werewolf','bigwolf','seer','thief','hunter','hanged','madman','witch','mob','mayor','werewolf','vampire','whitethief','villager'],
};

/* ============ カードを押したときの詳しい説明 ============
   能力は上のtext / LONG。ここには [勝利条件, 占われると, 注意] を書く（設定で変わるものは、その場の設定に合わせる）
   役職の動きを変えたら、ここも直すこと */
function detailOf(id){
  if(!isLong()){
    const vil=`人狼・大狼・怪盗オオカミのうち、1人でも処刑する。\n場に人狼がいない平和村なら、平和村に投票して、誰も処刑しなければ勝ち（処刑が出たら、処刑された人だけの勝ち）。`;
    const wolf='人狼・大狼・怪盗オオカミが、1人も処刑されない。', own=R[id].name;
    const after=`交換後の役職の陣営で決まる。\n【村人陣営】${vil.replace('\n','')}\n【人狼陣営】${wolf}\n【第3陣営】吊人やシリアルキラーの勝利条件を満たす。`;
    const init=C.show==='init', peek=init?'交換で見えるのは、相手に最初に配られた役職。先に別の交換があると、もらった役職と違うことがある。':'交換すると、もらった役職がわかる。';
    const swap=peek+'もらった役職の夜の力は使えない。人狼や吊人を引くと、自分がその陣営になる。';
    return {
      villager:[vil,own,''],
      seer:[vil,own,`交換があっても、見えるのは最初に配られた役職。${C.disguise?'狂人は「村人」と出る。':''}`],
      thief:[after,own,swap+'墓地のカードとは交換できない。'],
      whitethief:[after,own,swap+'墓地のカードとは交換できない。予告状が誰に届いたかは、自分にはわからない。'],
      hunter:[vil,own,'道連れにした相手が吊人だと、吊人の単独勝利になる。自分が道連れで命を落としたときは使えない。'],
      cia:[vil,own,'自分がCIAだと明かすのは禁止。ほかのCIAも「人狼」に見える。怪盗オオカミと狂人は見つけられない。赤ずきんが誰かもわからないが、赤ずきんからは自分が「人狼」に見える。'],
      witch:[vil,own,`交換があっても、見えるのは最初に配られた役職。${C.disguise?'狂人は「村人」と出る。':''}`],
      vampire:[after,own,swap],
      mayor:[vil,own,'交換で村長のカードが移ると、2票の力も一緒に移る。'],
      redhood:[vil,own,'怪盗オオカミは見つけられない。CIAも人狼に見えるので注意。正体がバレると、処刑された人狼に狙われる。'],
      mob:[vil,own,'訪問した相手は自分にもわかるけれど、相手の役職はわからない。'],
      profiler:[vil,own,'わかるのは、最初に配られたときのシリアルキラー。墓地にあるときも「場にいません」と出て、墓地にあることまではわからない。'],
      werewolf:[wolf,own,'大狼とCIAも「人狼」に見える。怪盗オオカミと狂人は見えない。赤ずきんがいれば、処刑されても当てて逆転できる。'],
      madman:[`${wolf}自分は処刑されてもいい。\n平和村では、誰も処刑されなければ村人陣営として勝つ（処刑が出たら、処刑された人だけの勝ち）。`,C.disguise?'村人':own,'人狼からも、誰が狂人かはわからない。'],
      bigwolf:[wolf,own,'仲間からは、ふつうの「人狼」に見える。墓地にある役職は、名乗っても本物が出てこない。'],
      thiefwolf:[after,own,peek+'もらった役職の夜の力は使えない。墓地のカードとは交換できない。仲間の人狼が誰かはわからず、仲間・CIA・赤ずきんからも人狼だと気づかれない。'],
      hanged:['処刑されるか、狩人の道連れで命を落とす。\nほかのどの勝利よりも優先される。',own,'赤ずきんを探す人狼に道連れにされたときは、勝ちにならない。'],
      killer:['1票でも入れられる。\nただし、吊人が勝ったときは吊人が優先。',own,'処刑される必要はない。票が入らなければ負け。'],
    }[id];
  }
  const vil='処刑などで、人狼を全滅させる。\nただし、吸血鬼が生き残っていると吸血鬼の勝ちになる。';
  const wolf='人狼の数が、人間と同数以上になる。\nただし、吸血鬼が生き残っていると吸血鬼の勝ちになる。';
  const vamp='決着がついたときに生き残っている。\n自分が脱落していても、吸血鬼の仲間が1人でも生き残っていれば勝ち。';
  const no='人間', yes='人狼';
  const after=w=>`${w}の役職の陣営で決まる。\n【村人陣営】処刑などで、人狼を全滅させる。\n【人狼陣営】人狼の数が、人間と同数以上になる。\n【第3陣営】その役職の勝利条件を満たす。\n村人陣営と人狼陣営は、吸血鬼が生き残っていると勝てない。`;
  const night1=C.firstKill?'':'今の設定では、最初の夜だけは命を落とさない。', own1=C.firstSeer==='choose', look=own1?'':'今の設定では、最初の夜は使えない。';
  const risk='シリアルキラーや大狼、爆弾を仕掛けたボマーに近づくと、自分が命を落とす。', danger=risk+(own1?night1:'');   // 最初の夜に占えないなら、近づくこともない
  const guard=`自分は守れない。${C.reguard?'':'同じ人を2晩続けては守れない。'}防げるのは人狼の襲撃だけ。${C.firstKill?'':'今の設定では、最初の夜は使えない。'}${risk}`;
  return {
    villager:[vil,no,C.reduce&&!isSecret()?'役職が1枚減って村人に変わるので、配役より1人多いことがある。':''],
    seer:[vil,no,`「人間」と出ても、味方だとは限らない。人狼の味方も「人間」と出る。コスプレイヤーは「人狼」と出る。変身した吸血鬼を占うと、相手は命を落とす。${danger}${{random:'今の設定では、最初の夜は占う代わりに、「人間」と出る人を自動で1人知る。',none:'今の設定では、最初の夜は占えない。',choose:''}[C.firstSeer]}`],
    medium:[vil,no,'朝に命を落とした人のことはわからない。一度わかった結果は記録に残り、夜のあいだはいつでも見返せる。'],
    greatmedium:[after('降霊後'),no,'変身するのは朝からで、次の夜から霊媒師の力は使えなくなる。降霊するまで、相手の役職はわからない。どの陣営の人でも降霊でき、人狼を降霊すると自分が人狼になる。'],
    darkmedium:[vil,no,'処刑以外で命を落としたときは、亡霊にならない。亡霊の襲撃は、護衛でも防げない。'],
    oracle:[vil,no,'使えるのは最初の夜だけ。人狼の味方をする人間のこともある。'],
    dreamer:[vil,no,`吸血鬼は「人間」が正しい夢になる。夢に見るだけなので、誰も命を落とさない。${look}`],
    hunter:[vil,no,guard],
    cosplayer:[vil,yes,`パパラッチにも「人狼」と思われる。霊媒師には「人狼ではない」と出る。${guard}`],
    thief:[after('交換後'),no,'盗まなくてもいいが、チャンスは最初の夜の1回だけ。'+(C.firstKill?'人狼から盗むと、その夜の襲撃は中止になる。':'')],
    fixer:[vil,no,'印は最初の夜からつけられる。印をつけた相手は、守られていても命を落とす。処刑と襲撃以外で命を落としたときは、何も起きない。'],
    bomber:[vil,no,`襲われた夜に爆弾があれば、襲ってきた人狼の1人が命を落とす。占い師・狩人・コスプレイヤー・パパラッチも巻き込む。${C.firstKill?'':'今の設定では、最初の夜は仕掛けられない。'}`],
    rich:[vil,no,'自分の陣営が負けても、勝った側の勝利点は2倍になる。'],
    lover:[vil,no,'片方が命を落としても、もう1人は無事。'],
    fated:[vil,no,'処刑でも襲撃でも、あとを追うのは同じ。護衛でも防げない。'],
    baker:[vil,no,'自分から情報は得られない。パン屋が何人かいるときは、1人でも生きていればパンが焼ける。'],
    mayor:[vil,no,'2票は同じ人に入り、投票先を分けることはできない。'+(C.vstyle==='anon'?'匿名投票なので、村長だとバレにくい。':'開票のときに、2票入れたことがみんなにわかる。')],
    werewolf:[wolf,yes,`意見が割れたら多数決、同数なら抽選。変身した吸血鬼と脱獄犯には逃げられ、シリアルキラーと爆弾を仕掛けたボマーには返り討ちにされる。${C.firstKill?'':'今の設定では、最初の夜は襲えない。'}`],
    bigwolf:[wolf,yes,`命を落とすのは、自分に近づいた占い師・狩人・コスプレイヤー・パパラッチ。占い師とパパラッチは、結果を見てから朝に命を落とす。シリアルキラーとの相打ちやボマーの爆発では、人狼が先に巻き込まれる。${C.firstKill?'':'今の設定では、最初の夜は襲えず、近づいた人も命を落とさない。'}`],
    madman:[wolf,no,'人狼からも、誰が狂人かはわからない。'],
    mentalist:[wolf,no,''],
    paparazzi:[wolf,no,`コスプレイヤーも「人狼」と出る。${look}${danger}`],
    escapee:[wolf,no,'投票による処刑は避けられない。'],
    killer:[wolf,no,'襲われると、自分と襲ってきた人狼の1人が命を落とす。自分から夜に行動することはできない。'],
    vampire:[vamp,'吸血鬼','ほかの吸血鬼がいれば、お互いにわかる。吊人の勝利が優先される。'],
    batvamp:[vamp,`人間。ただし、占われると命を落とす。${own1?night1:''}`,'投票による処刑は避けられない。ほかの吸血鬼がいれば、お互いにわかる。吊人の勝利が優先される。'],
    hanged:['昼の投票で処刑される。\nその場でゲームが終わり、どの陣営の勝利よりも優先される。',no,(C.tie==='none'?'':'同数になって、くじ引きで処刑されたときも勝ち。')+'人狼や大狼の襲撃は避けられず、夜に命を落とすと勝てない。'],
  }[id];
}
