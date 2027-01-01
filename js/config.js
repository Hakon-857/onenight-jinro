/* 設定: 絵柄、BGMファイル、オンラインの接続先、最大人数 */

/* ============================================================
   ★ 絵柄テーマの設定 ★
   画像は images/テーマ名/ に置く
     cards/役職id.webp   大きく表示するカード（枠と名前つき）
     thumbs/役職id.webp  一覧用の縮小版（横 約260px）
     scenes/             場面ごとの背景。wide=横長画面用 tall=縦長画面用
   役職idは下のROLES。カード裏面は back
   テーマを増やすときは、THEMESに足して、CSSに body.テーマ名 の配色を書く。
   画像が読めないときは、文字だけの仮カードになります。
   ============================================================ */
const USE_IMAGES = true;
const IMAGE_DIR  = 'images/';
const IMAGE_EXT  = '.webp';
/* title=準備・ロビー night=夜 day=議論 vote=投票・処刑・道連れ result_*=結果 */
const THEMES = {
  tarot: {name:'幻想タロット', note:'藍と金の夜', scenes:{
    title:       {wide:'title.webp',        tall:'title-tall.webp'},
    night:       {wide:'night.webp',        tall:'night-tall.webp'},
    day:         {wide:'day.webp',          tall:'day-tall.webp'},
    vote:        {wide:'vote.webp',         tall:'vote-tall.webp'},
    result_vil:  {wide:'result_vil.webp',   tall:'result_vil-tall.webp'},
    result_wolf: {wide:'result_wolf.webp',  tall:'result_wolf-tall.webp'},
    result_third:{wide:'result_third.webp', tall:'result_third-tall.webp'},
  }},
  pop: {name:'ポップコミック', note:'黒とネオンの夜', scenes:{
    title:       {wide:'title.webp',        tall:'title-tall.webp'},
    night:       {wide:'night.webp',        tall:'night-tall.webp'},
    day:         {wide:'day.webp',          tall:'day-tall.webp'},
    vote:        {wide:'vote.webp',         tall:'vote-tall.webp'},
    result_vil:  {wide:'result_vil.webp',   tall:'result_vil-tall.webp'},
    result_wolf: {wide:'result_wolf.webp',  tall:'result_wolf-tall.webp'},
    result_third:{wide:'result_third.webp', tall:'result_third-tall.webp'},
  }},
  dusk: {name:'宵闇ゴシック', note:'影と深紅の夜', scenes:{
    title:       {wide:'title.webp',        tall:'title-tall.webp'},
    night:       {wide:'night.webp',        tall:'night-tall.webp'},
    day:         {wide:'day.webp',          tall:'day-tall.webp'},
    vote:        {wide:'vote.webp',         tall:'vote-tall.webp'},
    result_vil:  {wide:'result_vil.webp',   tall:'result_vil-tall.webp'},
    result_wolf: {wide:'result_wolf.webp',  tall:'result_wolf-tall.webp'},
    result_third:{wide:'result_third.webp', tall:'result_third-tall.webp'},
  }},
};
/* BGMを自分の曲に差し替えるとき: 場面の名前（title night day vote result_vil result_wolf result_third）に、ファイルの場所を書く。
   例 {title:'sounds/title.mp3'}。書いていない場面は、合成の曲が流れます */
const BGM_FILES = {};
const LIGHT_SCENES = ['day','result_vil'];                            // 明るい配色にする場面

/* ============================================================
   オンライン対戦の設定
   SERVER_URL に中継サーバーの住所を書くと、サーバー経由でつなぐ（どの回線でもつながりやすい）。
   例: 'https://jinro-server.あなたの名前.workers.dev'　立て方は server/README.md
   空のままなら、下のPeerJSを使ってブラウザ同士を直接つなぐ。
   ============================================================ */
const SERVER_URL = '';

/* ============================================================
   直接通信（PeerJS）の設定。SERVER_URL が空のときだけ使う
   接続の仲介だけPeerJSの無料公開サーバーを使います。
   自前のPeerServerやTURNを使うときは PEER_OPTIONS に書く。
   例: {host:'example.com', port:443, path:'/', secure:true}
   ============================================================ */
const PEER_JS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const PEER_SRI = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
const PEER_OPTIONS = {};
const MAX_ONE = 12, MAX_LONG = 16;   // 最大人数（ワンナイト / 普通の人狼）
var missing = new Set();              // 読めなかった画像
