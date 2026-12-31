/* 共通の小さな関数と、ゲーム全体の状態 */

const $ = s=>document.querySelector(s), app = $('#app');
const esc = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd = n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n};
const shuffle = a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const load = (st,k)=>{try{return JSON.parse(window[st].getItem(k))}catch{return null}};
const store = (st,k,v)=>{try{window[st].setItem(k,JSON.stringify(v))}catch{}};
const tally = list=>{const c={};list.forEach(r=>c[r]=(c[r]||0)+1);return c};

let base = {names:['プレイヤー1','プレイヤー2','プレイヤー3','プレイヤー4'], roles:tally(PRESETS.basic.slice(0,6)), minutes:3, disguise:true, show:'now', auto:false,
  mode:'one', lroles:null, secret:false, firstSeer:'random', firstKill:false, reguard:false, ghost:false, reduce:false, vstyle:'same', tie:'none', pt:{vil:10,wolf:15,third:20,live:1,first:3}, ...load('localStorage','onw-config')};
if(JSON.stringify(base.pt)==='{"vil":10,"wolf":15,"third":20,"live":1,"first":5}') base.pt.first=3;      // 旧バージョンの初期値を本家に合わせる
base.roles=Object.fromEntries(Object.entries(base.roles).filter(([k])=>R[k]&&!R[k].long));   // ワンナイトから外した役職を取り除く
if(base.lroles) base.lroles=Object.fromEntries(Object.entries(base.lroles).map(([k,v])=>[{mason:'lover',fox:'batvamp'}[k]||k,v]).filter(([k])=>LONG[k]));   // 旧バージョンの配役を引き継ぐ
let C = base;                                  // 今の設定
let G = load('sessionStorage','onw-game');     // 画面に出すゲーム状態。nullなら準備画面
if(G?.mode==='long'&&G.v!==4) G=null;          // 旧バージョンの途中のゲームは破棄
let N = null;                                  // オンライン接続。nullなら1台モード
let entry = null;                              // オンライン入口の入力 {name,code,error}
let cover = !!G && !G.result, pick = null, lastView = '';

const name = i=>esc(C.names[i]);
const isLong = ()=>C.mode==='long';
const D = ()=>isLong()?(C.lroles||={...tally(longSet(C.names.length))}):C.roles;      // 今のルールの配役
const setD = list=>{C[isLong()?'lroles':'roles']=tally(list);if(isLong())C.secret=false};
const isSecret = ()=>isLong()&&!!C.secret;            // シークレット: 配役は開始時に決め、設定（C）には書かない
const roleList = ()=>isLong()?Object.keys(LONG).map(id=>R[id]):ROLES.filter(r=>!r.long);
const teamOf = id=>isLong()&&LONG_TEAM[id]||R[id].team;
const textOf = id=>isLong()?LONG[id]??R[id].text:R[id].text;
const maxP = ()=>isLong()?MAX_LONG:MAX_ONE, minP = ()=>isLong()?4:3;
const need = ()=>C.names.length+(isLong()?0:2);
const total = ()=>Object.values(D()).reduce((a,b)=>a+b,0);
const others = i=>C.names.map((_,j)=>j).filter(j=>j!==i);
const me = ()=>N?G.me:G.turn;
const isHost = ()=>N?.role==='host';
