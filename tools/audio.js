/* ===== GAME AUDIO：背景音樂＋角色配音 =====
   由 web/tools/build_levels.py 插到各關 script 的最後（bridge 之前）。不要直接改 web/levels/*.html。
   音檔放在 web/audio/（bgm/、voice/），關卡用相對路徑 ../audio/ 讀取。
   VOICE_MAP 由 build_levels.py 從 prototype/audio/voice/lines.json 產生：'角色|原始台詞' → 檔名。
   背景音樂（12-17 定案）：解謎＝sample 小聲當底；最後一分鐘疊 B 滴答＋C 心跳；夜鴞說話／時間到／被轟＝A 音樂盒；
   過關、開門、結局淡出。配音播放時底音自動壓低；配音唸完自動下一句（點一下可跳過）；左下角靜音鍵（記在這台裝置）。
   iOS 的 <audio> 不能調音量，所以全部用 Web Audio。 */
(function(){
  const VMAP=/*__VOICE_MAP__*/{};
  const BASE='../audio/',MKEY='optics_mute';
  const BGM={base:'bgm/sample.mp3',A:'bgm/A_musicbox.mp3',B:'bgm/B_clock.mp3',C:'bgm/C_heartbeat.mp3'};
  const VOL={base:.2,A:.24,B:.16,C:.22};
  let muted=false;try{muted=localStorage.getItem(MKEY)==='1'}catch(e){}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  let C,master,bgmBus,voiceBus;
  try{C=new AC();}catch(e){return}
  master=C.createGain();master.gain.value=muted?0:1;master.connect(C.destination);
  bgmBus=C.createGain();bgmBus.connect(master);voiceBus=C.createGain();voiceBus.gain.value=1;voiceBus.connect(master);
  const isPaused=()=>!!(window.__bridge&&window.__bridge.paused);
  const OFF=/(^|[#&])off=1/.test(location.hash||'');   // 離線單檔版：音檔向外層要（外層把音檔嵌在自己裡面）
  function getBuf(url){if(!OFF)return fetch(BASE+url).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()});
    return new Promise((res,rej)=>{const id=url+':'+Math.random();const h=e=>{const m=e.data||{};if(m.__offAudio!==id)return;removeEventListener('message',h);m.buf?res(m.buf):rej(new Error('missing'))};
      addEventListener('message',h);parent.postMessage({__offReq:id,url},'*')})}
  function load(url){return getBuf(url)
    .then(a=>new Promise((res,rej)=>C.decodeAudioData(a,res,rej)))}
  const track={};
  if(!window.__NOBGM)Object.keys(BGM).forEach(  // __NOBGM：魔王／機械域只接配音（voice_inject.py）
  k=>load(BGM[k]).then(b=>{const s=C.createBufferSource();s.buffer=b;s.loop=true;
    const g=C.createGain();g.gain.value=0;s.connect(g);g.connect(bgmBus);s.start();track[k]={s,g,v:0}}).catch(()=>{}));

  /* ---------- 配音 ---------- */
  const vbuf={};let curWho=null,curSrc=null,voicePlaying=false,seq=0,pending=null;
  // 2026-12-22 林博士換回舊男聲（Sadaltager）。舊光之學徒劇情的第6、7關句子（救博士、光牢、證書）與文字已改的句子不播，只留字幕（清單 design/voice-rerecord.md）
  const VMUTE=new Set(['linS_04','linS_05','linS_06','linS_07','linS_08','linS_09','lin_04','lin_06','lin_07','lin_08','lin_09','lin_10']);
  const vid=l=>{const i=l&&VMAP[l.who+'|'+l.text];return i&&!VMUTE.has(i)?i:undefined};
  const vload=id=>vbuf[id]||(vbuf[id]=load('voice/'+id+'.mp3').catch(e=>{delete vbuf[id];throw e}));
  function stopVoice(){if(curSrc){try{curSrc.onended=null;curSrc.stop()}catch(e){}curSrc=null}voicePlaying=false}
  function dlgShown(){const d=document.getElementById('dlg');return !!(d&&d.classList.contains('show'))}
  function playLine(l){
    stopVoice();pending=null;curWho=l?l.who:null;const my=++seq;if(!l)return;
    try{(typeof dlgQ!=='undefined'?dlgQ:[]).slice(0,2).forEach(n=>{const i=vid(n);if(i)vload(i).catch(()=>{})})}catch(e){}
    const id=vid(l);if(!id||muted)return;
    if(C.state!=='running'){pending={l,my};vload(id).catch(()=>{});return}
    vload(id).then(b=>{if(my!==seq||muted||C.state!=='running')return;
      const s=C.createBufferSource();s.buffer=b;s.connect(voiceBus);s.start();curSrc=s;voicePlaying=true;
      s.onended=()=>{if(my!==seq)return;voicePlaying=false;curSrc=null;autoNext(my)}}).catch(()=>{});
  }
  function autoNext(my){setTimeout(()=>{if(my!==seq||muted)return;if(isPaused()||(typeof typing!=='undefined'&&typing))return autoNext(my);
    if(dlgShown())try{nextLine()}catch(e){}},900)}
  if(typeof nextLine==='function'){
    const _nl=nextLine;
    nextLine=function(){const wasTyping=typeof typing!=='undefined'&&!!typing;const peek=typeof dlgQ!=='undefined'?dlgQ[0]:null;
      _nl.apply(this,arguments);if(wasTyping)return;playLine(dlgShown()?peek:null)};
  }
  /* ---------- 泡泡台詞配音（學生 say＝meB、夜鴞 owlSay＝owlS）：對話框配音播放中就不播；泡泡停留到唸完 ---------- */
  let bSrc=null;
  function playBubble(key,onDur){
    const id=VMAP[key];if(!id||muted||voicePlaying||bSrc||C.state!=='running')return; // 已有泡泡在唸：新泡泡只顯示字幕、不出聲（不打斷）
    vload(id).then(b=>{if(muted||voicePlaying||bSrc||C.state!=='running')return;
      const s=C.createBufferSource();s.buffer=b;s.connect(voiceBus);s.start();bSrc=s;s.onended=()=>{if(bSrc===s)bSrc=null};
      try{onDur&&onDur(b.duration)}catch(e){}}).catch(()=>{});
  }
  if(typeof say==='function'){
    const _say=say;
    say=function(text,sec){_say.apply(this,arguments);playBubble('meB|'+text,d=>{
      try{if(typeof bubble==='object'&&bubble&&bubble.text===text&&typeof nowS==='number')bubble.until=Math.max(bubble.until,nowS+d+.6)}catch(e){}})};
  }
  if(typeof owlSay==='function'){
    const _os=owlSay;
    owlSay=function(t,sec){_os.apply(this,arguments);playBubble('owlS|'+t,d=>{
      try{const need=(d+.8)*1000;if(need>(sec||4)*1000&&typeof owlT!=='undefined'){clearTimeout(owlT);const el=document.getElementById('owlPop');
        owlT=setTimeout(()=>el&&el.classList.remove('show'),need)}}catch(e){}})};
  }
  try{if(typeof sfx==='object'&&sfx&&sfx.type){const t=sfx.type;sfx.type=function(){if(!voicePlaying)return t.apply(this,arguments)}}}catch(e){}

  /* ---------- 解鎖（iPad 要點一下才能出聲）、暫停、混音 ---------- */
  function unlock(){if(isPaused())return;if(C.state!=='running')C.resume().then(()=>{if(pending&&pending.my===seq){const p=pending;pending=null;seq--;playLine(p.l)}}).catch(()=>{})}
  ['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,unlock,{capture:true,passive:true}));
  unlock();
  function tick(){
    if(isPaused()||document.hidden){if(C.state==='running')C.suspend().catch(()=>{});return}
    let st='';try{st=typeof state!=='undefined'?state:''}catch(e){}
    let tl=99;try{if(typeof timeLeft==='number')tl=timeLeft}catch(e){}
    const t={base:0,A:0,B:0,C:0};
    const owlTalk=dlgShown()&&curWho&&curWho.indexOf('owl')===0;
    if(st==='lock'||st==='zap'||owlTalk)t.A=VOL.A;
    else if(st==='door'||st==='win'||st==='ending'||st==='login'){}
    else{t.base=VOL.base;
      if((st==='play'||st==='quiz')&&tl>0&&tl<=60){const k=1-tl/60;t.B=VOL.B*(.55+.45*k);t.C=VOL.C*(.35+.65*k)}}
    if(voicePlaying){t.base*=.5;t.B*=.5;t.C*=.5;t.A*=.6}
    const now=C.currentTime;
    for(const k in track){const tr=track[k];if(Math.abs(tr.v-t[k])>.001){tr.v=t[k];tr.g.gain.cancelScheduledValues(now);tr.g.gain.setTargetAtTime(t[k],now,k==='A'?.25:.6)}}
  }
  setInterval(tick,200);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(C.state==='running')C.suspend().catch(()=>{})}else if(!isPaused())C.resume().catch(()=>{})});

  /* ---------- 靜音鍵 ---------- */
  const b=document.createElement('button');b.id='muteBtn';b.type='button';
  b.style.cssText='position:fixed;left:10px;bottom:10px;z-index:99999;width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,230,170,.55);background:rgba(20,16,28,.72);color:#ffe9b0;font-size:20px;line-height:40px;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent';
  const lab=()=>{b.textContent=muted?'🔇':'🔊';b.title=muted?'開啟聲音':'靜音'};lab();
  b.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();muted=!muted;lab();try{localStorage.setItem(MKEY,muted?'1':'0')}catch(err){}
    master.gain.setTargetAtTime(muted?0:1,C.currentTime,.05);if(muted)stopVoice();unlock()});
  (document.body?Promise.resolve():new Promise(r=>addEventListener('DOMContentLoaded',r))).then(()=>document.body.appendChild(b));
  window.__gameAudio={get muted(){return muted},tracks:track,ctx:C,playLine,stopVoice,map:VMAP};
})();
