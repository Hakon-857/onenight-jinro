/* BGMと効果音 */

/* ============ 音（BGMと効果音は、その場で合成している） ============
   scene(場面, 絵柄) で曲を切り替え、se(名前) で効果音を鳴らす。最初に画面を押すまでは鳴らない（ブラウザの決まり） */
const Sound = (()=>{
  const cfg = {on:true,bgm:40,se:60,...load('localStorage','onw-sound')};
  const hz = m=>440*2**((m-69)/12);
  /* 曲: bpm / bar=1小節の8分音符の数 / ch=小節ごとの和音 / arp=分散和音の並び（-1は休み） / mel=旋律（1小節に4つ、0は休み） */
  const SONG = {
    title:{bpm:76,bar:8,ch:[[50,57,62,65],[46,58,62,65],[53,57,60,65],[48,55,60,64],[43,55,58,62],[50,57,62,65],[45,57,61,64],[45,55,61,64]],arp:[0,1,2,3,2,1,2,3],
      mel:[74,0,77,76, 74,0,70,0, 69,0,72,77, 76,0,72,0, 70,0,74,79, 77,0,74,0, 73,0,76,0, 69,0,0,0]},
    night:{bpm:54,bar:8,ch:[[45,52,59,60],[41,52,57,60],[50,53,57,64],[40,52,56,59]],arp:[0,-1,2,-1,3,-1,1,-1],mel:[0,0,0,76, 0,72,0,0, 0,0,0,77, 0,71,0,0]},
    day:{bpm:82,bar:8,ch:[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62],[45,57,60,64],[50,57,62,65],[41,57,60,65],[43,55,59,62]],arp:[0,2,1,3,-1,2,1,2],
      mel:[0,0,0,0, 0,0,72,0, 76,0,0,0, 74,0,0,0, 0,0,0,0, 0,0,74,0, 72,0,0,0, 71,0,0,0]},
    vote:{bpm:92,bar:8,beat:1,ch:[[38,50,57,62],[38,50,57,62],[34,50,58,62],[33,49,57,61]],arp:[1,1,2,1,3,1,2,1],mel:[0,0,0,0, 0,0,69,70, 0,0,0,0, 0,0,69,68]},
    result_vil:{bpm:96,bar:8,ch:[[53,57,60,65],[48,55,60,64],[50,57,62,65],[46,58,62,65],[53,57,60,65],[48,55,60,64],[46,58,62,65],[48,58,60,64]],arp:[0,2,3,2,1,2,3,2],
      mel:[77,0,81,79, 76,0,72,0, 74,0,77,81, 82,0,81,0, 81,0,77,79, 76,0,79,0, 77,0,74,77, 76,0,72,0]},
    result_wolf:{bpm:62,bar:8,beat:1,ch:[[36,51,55,60],[32,51,56,60],[41,53,56,60],[43,53,59,62]],arp:[0,-1,1,2,-1,3,2,1],mel:[75,0,74,72, 0,0,68,0, 72,0,68,0, 71,0,0,0]},
    result_third:{bpm:108,bar:6,ch:[[40,55,59,64],[46,58,62,65],[40,55,59,66],[47,57,63,66]],arp:[0,2,3,1,3,2],mel:[79,0,78,0, 77,0,74,0, 76,0,78,0, 75,0,71,0]},
  };
  /* 絵柄ごとの音色: タロット=オルゴールと弦 / ポップ=チップ音とドラム / 宵闇=オルガンとチェンバロ */
  const INST = {
    tarot:{speed:1,shift:0,pad:'triangle',cut:900,pluck:[[1,'sine',1],[4,'sine',.18]],len:1.6,wet:.5},
    pop:  {speed:1.28,shift:0,pad:'square',cut:620,pluck:[[1,'square',.32],[2,'triangle',.4]],len:.32,wet:.16,drum:1},
    dusk: {speed:.92,shift:-2,pad:'sawtooth',cut:700,pluck:[[1,'sawtooth',.34],[2,'sawtooth',.16]],len:.9,wet:.6},
  };
  let ctx, bgm, ses, room, noise, cur=null, want=null, file=null;
  function tone(c,out,o){                                       // 音1つ: f=高さ to=すべらせる先 at=開始 a=立ち上がり d=長さ v=大きさ
    const s=c.createOscillator(), g=c.createGain(), {t,f,to,w='sine',a=.005,d=.3,v=.2,cut,det=0}=o;
    s.type=w; s.detune.value=det; s.frequency.setValueAtTime(f,t); if(to) s.frequency.exponentialRampToValueAtTime(to,t+(o.slide||d));
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+a);
    if(o.hold){g.gain.setValueAtTime(v,t+Math.max(a,d-o.hold));g.gain.linearRampToValueAtTime(0,t+d)} else g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(d,a+.02));
    let n=s; if(cut){const q=c.createBiquadFilter();q.type='lowpass';q.frequency.value=cut;n.connect(q);n=q}
    if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=o.vib;lg.gain.value=f*.018;l.connect(lg).connect(s.frequency);l.start(t+.5);l.stop(t+d+.1)}
    n.connect(g).connect(out); s.start(t); s.stop(t+d+.1);
  }
  function hiss(c,out,buf,{t,d,v,type='lowpass',f=800,to}){     // ざらついた音（紙・打撃・風）
    const s=c.createBufferSource(), q=c.createBiquadFilter(), g=c.createGain(); s.buffer=buf; s.loop=true;
    q.type=type; q.frequency.setValueAtTime(f,t); if(to) q.frequency.exponentialRampToValueAtTime(to,t+d);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+Math.min(.02,d/3)); g.gain.exponentialRampToValueAtTime(.0001,t+d);
    s.connect(q).connect(g).connect(out); s.start(t); s.stop(t+d+.05);
  }
  function step(c,out,buf,song,I,n,t,q){                        // 8分音符1つぶんを予約
    const b=song.bar, bar=Math.floor(n/b)%song.ch.length, k=n%b, ch=song.ch[bar].map(x=>x+I.shift), pluck=(m,v,len)=>I.pluck.forEach(([h,w,g])=>tone(c,out,{t,f:hz(m)*h,w,d:len/(h>1?1.6:1),v:v*g,cut:w==='sine'?0:2600}));
    if(!k){
      const d=q*b*1.06;
      ch.slice(1).forEach((m,i)=>[-6,6].forEach(det=>tone(c,out,{t,f:hz(m),w:I.pad,det,d,a:d*.25,hold:d*.4,v:I.pad==='triangle'?.045:.02,cut:I.cut})));
      tone(c,out,{t,f:hz(ch[0]),w:'triangle',d,a:.04,hold:d*.5,v:.13,cut:420});
    }
    const a=song.arp[k]; if(a>=0) pluck(ch[a]+12,.085,I.len);
    const e=k*4/b, m=Number.isInteger(e)&&song.mel[bar*4+e]; if(m) pluck(m+I.shift,.15,I.len*1.7);
    if(song.beat&&(k===0||k===1)) tone(c,out,{t,f:78,to:38,d:.24,v:k?.2:.32});
    if(I.drum){if(k%4===0)tone(c,out,{t,f:120,to:44,d:.14,v:.22});if(k%2)hiss(c,out,buf,{t,d:.04,v:.05,type:'highpass',f:7000});if(k%8===4)hiss(c,out,buf,{t,d:.12,v:.09,type:'bandpass',f:1900})}
  }
  const bell=(c,o,t,f,v,d)=>[[1,1],[2.01,.5],[2.76,.35],[5.4,.15]].forEach(([h,g])=>tone(c,o,{t,f:f*h,d:d/(h>1?h*.7:1),v:v*g}));
  const seq=(c,o,t,a,gap,v,d,w='triangle')=>a.forEach((m,i)=>[].concat(m).forEach(x=>tone(c,o,{t:t+i*gap,f:hz(x),w,d:i===a.length-1?d*2.2:d,v})));
  const SE = {
    tap:(c,o,b,t)=>tone(c,o,{t,f:880,to:620,d:.07,v:.16,w:'triangle'}),
    decide:(c,o,b,t)=>seq(c,o,t,[69,76],.07,.17,.22),
    flip:(c,o,b,t)=>{hiss(c,o,b,{t,d:.22,v:.3,type:'bandpass',f:900,to:4200});tone(c,o,{t:t+.62,f:190,to:90,d:.12,v:.22});seq(c,o,t+.66,[81,88],.09,.06,.5,'sine')},
    night:(c,o,b,t)=>{[[0,1],[.32,.55]].forEach(([dt,g],i)=>{tone(c,o,{t:t+dt,f:i?250:215,to:i?470:430,slide:.7,d:2.7,a:.35,hold:1.3,v:.15*g,vib:5});tone(c,o,{t:t+dt,f:i?500:430,to:i?940:860,slide:.7,d:2.4,a:.4,hold:1.3,v:.035*g,vib:5})});hiss(c,o,b,{t,d:3,v:.06,f:500,to:260})},
    morning:(c,o,b,t)=>[[0,72],[.16,76],[.32,79],[.52,84]].forEach(([dt,m])=>bell(c,o,t+dt,hz(m),.08,1.8)),
    toll:(c,o,b,t)=>[0,1.15].forEach(dt=>bell(c,o,t+dt,147,.2,3)),
    vote:(c,o,b,t)=>[[0,.32],[.17,.22],[.34,.42]].forEach(([dt,v])=>{tone(c,o,{t:t+dt,f:120,to:46,d:.4,v});hiss(c,o,b,{t:t+dt,d:.07,v:v*.4,f:1400})}),
    strike:(c,o,b,t)=>{hiss(c,o,b,{t,d:.3,v:.24,type:'bandpass',f:5200,to:900});tone(c,o,{t:t+.26,f:105,to:32,d:1.1,v:.5});hiss(c,o,b,{t:t+.26,d:.45,v:.3,f:900,to:160})},
    calm:(c,o,b,t)=>seq(c,o,t,[69,72,76],.13,.12,.5,'sine'),
    tick:(c,o,b,t)=>tone(c,o,{t,f:1250,to:900,d:.05,v:.15,w:'square',cut:2400}),
    timeup:(c,o,b,t)=>[0,.38,.76].forEach(dt=>bell(c,o,t+dt,660,.13,1)),
    result_vil:(c,o,b,t)=>seq(c,o,t,[65,69,72,[69,72,77]],.15,.13,.5),
    result_wolf:(c,o,b,t)=>{seq(c,o,t,[[48,54],[47,53],[36,43,51]],.34,.15,.8,'sawtooth');SE.night(c,o,b,t+.9)},
    result_third:(c,o,b,t)=>seq(c,o,t,[76,82,79,85,[64,70,76]],.12,.12,.6,'sine'),
  };
  function setup(c,dest){                                       // 出口: リミッター → スピーカー。残響は全部で1つ
    const lim=c.createDynamicsCompressor(); lim.threshold.value=-10; lim.ratio.value=12; lim.attack.value=.004; lim.connect(dest);
    const buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate), x=buf.getChannelData(0); for(let i=0;i<x.length;i++) x[i]=Math.random()*2-1;
    const ir=c.createBuffer(2,c.sampleRate*2.6,c.sampleRate);
    for(let h=0;h<2;h++){const y=ir.getChannelData(h);for(let i=0;i<y.length;i++)y[i]=(Math.random()*2-1)*(1-i/y.length)**3}
    const rev=c.createConvolver(); rev.buffer=ir;
    return {lim,buf,rev};
  }
  const vol=()=>{if(!ctx)return;const t=ctx.currentTime,b=cfg.on&&!document.hidden?(cfg.bgm/100)**1.5:0;bgm.gain.setTargetAtTime(b,t,.15);ses.gain.setTargetAtTime(cfg.on?(cfg.se/100)**1.5*1.3:0,t,.03);if(file)file.volume=b};
  function start(){                                             // 画面が押されたら音を出せるようにする
    const A=window.AudioContext||window.webkitAudioContext; if(!A||!cfg.on) return;
    if(!ctx){
      ctx=new A(); const s=setup(ctx,ctx.destination); noise=s.buf; room=s.rev;
      bgm=ctx.createGain(); ses=ctx.createGain(); bgm.gain.value=ses.gain.value=0; bgm.connect(s.lim); ses.connect(s.lim); room.connect(bgm);
      const r2=ctx.createConvolver(), g=ctx.createGain(); r2.buffer=room.buffer; g.gain.value=.25; ses.connect(g).connect(r2).connect(s.lim); vol();
    }
    if(ctx.state!=='running') ctx.resume().catch(()=>{});
    if(want&&!cur) play();
  }
  function play(){
    const t=ctx.currentTime, old=cur;
    if(old){old.out.gain.setTargetAtTime(0,t,.35);old.wet.gain.setTargetAtTime(0,t,.35);setTimeout(()=>{old.out.disconnect();old.wet.disconnect()},4000)}
    if(file){file.pause();file=null}
    const I=INST[want.th]||INST.tarot, out=ctx.createGain(), wet=ctx.createGain();
    out.connect(bgm); wet.gain.value=I.wet; out.connect(wet).connect(room);
    cur={...want,I,out,wet,song:SONG[want.sc]||SONG.title,n:0,t:t+(old?.7:.1)};
    if(BGM_FILES[want.sc]){file=new Audio(BGM_FILES[want.sc]);file.loop=true;cur.song=null;vol();file.play().catch(()=>{})}
  }
  setInterval(()=>{                                             // 少し先まで予約しておく
    if(!cur?.song||!cfg.on||!cfg.bgm||document.hidden||ctx.state!=='running') return;
    const q=60/(cur.song.bpm*cur.I.speed)/2; if(cur.t<ctx.currentTime) cur.t=ctx.currentTime+.05;
    while(cur.t<ctx.currentTime+.6){step(ctx,cur.out,noise,cur.song,cur.I,cur.n++,cur.t,q);cur.t+=q}
  },150);
  ['pointerup','click','keydown'].forEach(e=>addEventListener(e,start,true));
  document.addEventListener('visibilitychange',vol);
  return {cfg,SONG,INST,SE,setup,step,
    scene(sc,th){if(want?.sc===sc&&want.th===th)return;want={sc,th};if(ctx)play()},
    se(k){if(ctx&&cfg.on&&cfg.se&&ctx.state==='running')SE[k]?.(ctx,ses,noise,ctx.currentTime+.02)},
    set(o){Object.assign(cfg,o);store('localStorage','onw-sound',cfg);start();vol()}};
})();
