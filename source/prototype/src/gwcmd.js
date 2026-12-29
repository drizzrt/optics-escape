/* ===== GWCMD：格物境外殼 → 關卡指令（2026-12-23，規格 web/gw/LEVEL_API.md §12）=====
   插入位置：光域七關由 web/tools/build_levels.py 插在 bridge.js 之後；mech1／lightboss 由 build_mech1.py／build_lightboss.py
   插在關卡主程式結尾（並先寫 window.__GWID='mech1'／'lightboss'）。
   只在「iframe 內且網址 #…&gw=1」時作用；單獨開檔、舊光之學徒模式完全不受影響。
   外殼 → 關卡：parent→iframe.postMessage({type:'gw-cmd', cmd, ...})
     pause   {on:true|false}  整個遊戲迴圈停止（計時不走），恢復時不補時間；音效暫停
     hint    讓目前關卡（魔王＝目前階段）的筆記立即可開：把觸發提示的計時推到 HINT_AT，由關卡原本的流程點亮筆記
     addTime {sec:60}         本關剩餘時間 +sec（只在計時中有效）
     thumb   {big:false}      回傳一張縮圖（小 192×107、big 640×357 JPEG）
     hp      {hp, max}        外殼目前血量（12-30 生命值系統）；血量 < 30 時關卡用自己的 sfx.beat 播心跳（剩 60 秒的倒數心跳已在播就不重複）
   生命值系統（12-30，LEVEL_API.md §13）：
     - gw 模式下 penalty() 改成不扣時間，只跳「－15 生命」（扣血由外殼收到 wrong 後處理）。
     - window.__gwGate(key, ok, label, failMsg)：防亂按閘門。拖曳型關卡把「碰到正確就自動過關」的條件包一層：
         if(gwGate('lens', lensHit, '⚡ 啟動感光鎖', '光沒有打中感光鎖……')){…原本的過關流程…}
       每一幀呼叫時閘門會顯示「測試」按鈕；按下時 ok 為真 → 之後回傳 ok（原流程接續）；ok 為假 → 試錯一次（wrongs+1、
       失敗提示、扣血）。單獨開檔／非 gw 模式由關卡自己的 gwGate 包裝直接回傳 ok（原手感）。
     - window.__gwFail(msg)：關卡自己判定的試錯（例：水族箱第 2 次起夾空）＝wrongs+1＋失敗回饋。
     - 光域七關的 wrong 由 GWPORT 輪詢 wrongs 送出；沒有 GWPORT 的關卡（魔王）由這裡直接送 wrong。
   關卡 → 外殼（type:'gw-level'）：
     status  每秒一次 {state, timed, timeLeft, elapsed, wrongs, hints, paused}
     assist  回覆 hint/addTime：{cmd, ok, adj}；adj＝hint 為了點亮筆記多推進的 elapsed 秒數（外殼從成績扣回）
     thumb   {img, big}
   跳關（skip）不需要關卡支援：外殼直接記「協助通過」並關閉 iframe。 */
(function(){
  if(window.parent===window)return;
  const HP=new URLSearchParams((location.hash||'').replace(/^#/,''));if(HP.get('gw')!=='1')return;
  const ID=window.__GWID||('light'+(window.__LVN||1));
  const post=(event,data)=>{try{parent.postMessage({type:'gw-level',event,level:ID,data},'*')}catch(e){}};
  const G=k=>{try{return eval(k)}catch(e){return undefined}};
  const TIMED=['play','quiz','code','cam','hitfx'];
  let P=false;
  try{const _loop=loop;loop=function(now){if(P){try{lastT=now}catch(e){}requestAnimationFrame(loop);return}return _loop.apply(this,arguments)}}catch(e){}
  function setPause(on){P=!!on;try{const a=G('ac');if(a)P?a.suspend():a.resume()}catch(e){}}
  function hint(){
    const s=G('state');if(!TIMED.includes(s))return{ok:false};
    if(G('hintReady'))return{ok:true,adj:0,already:true};
    const HA=G('HINT_AT');if(typeof HA!=='number')return{ok:false};
    if(G('phaseT')!==undefined&&ID==='lightboss'){eval('phaseT=Math.max(phaseT,HINT_AT)');return{ok:true,adj:0}}   // 魔王：每階段自己的提示計時
    const adj=Math.max(0,HA-(G('elapsed')||0));eval('elapsed+='+adj);return{ok:true,adj:Math.round(adj*10)/10};
  }
  function addTime(sec){
    const s=G('state');if(!TIMED.includes(s))return{ok:false};
    sec=Math.max(0,Math.min(600,+sec||60));eval('timeLeft+='+sec);
    try{document.getElementById('timerPill').classList.remove('danger')}catch(e){}
    try{say('老師幫你多爭取了 '+sec+' 秒！',4)}catch(e){}
    return{ok:true,sec};
  }
  const tc=document.createElement('canvas'),tx=tc.getContext('2d');
  function thumb(big){
    const B=window.__bridge;
    if(B&&B.thumb)return big?B.bigThumb():B.thumb();
    const w=big?640:192,h=big?357:107;tc.width=w;tc.height=h;
    try{tx.drawImage(G('cv'),0,0,w,h)}catch(e){tx.fillStyle='#0b1112';tx.fillRect(0,0,w,h)}
    return tc.toDataURL('image/jpeg',big?.6:.5);
  }

  /* ---------- 生命值系統（12-30）：扣血顯示、防亂按閘門、低血量心跳 ---------- */
  let HPV=100,HPM=100,lastHB=0;
  try{const pe=document.getElementById('penalty');if(pe)pe.textContent='－15 生命'}catch(e){}
  try{penalty=function(){const p=document.getElementById('penalty');if(!p)return;p.textContent='－15 生命';p.classList.remove('go');void p.offsetWidth;p.classList.add('go')}}catch(e){}
  function fail(msg){
    try{eval('wrongs++');const w=document.getElementById('wrongs');if(w)w.textContent=G('wrongs')}catch(e){}
    try{sfx.wrong()}catch(e){}
    try{penalty()}catch(e){}
    if(msg){try{say(msg,3)}catch(e){try{owlSay(msg,3)}catch(e2){}}}
    if(!window.__gw)post('wrong',{gate:1});   // 光域七關由 GWPORT 輪詢 wrongs 送出，避免重複
  }
  window.__gwFail=fail;
  const gates={};let gateKey=null,gateAt=0;
  const gst=document.createElement('style');
  gst.textContent='#gwTest{position:absolute;left:1.6%;bottom:3%;z-index:6;display:none;pointer-events:auto;cursor:pointer;font:inherit;font-weight:800;font-size:1.1em;color:#1a1208;background:linear-gradient(#ffe08a,#d9a640);border:2px solid #fff1c0;border-radius:999px;padding:.45em 1.1em;box-shadow:0 0 14px rgba(255,210,122,.55),0 3px 0 rgba(0,0,0,.5)}#gwTest:active{transform:translateY(2px)}#gwTest.br{left:auto;right:1.6%}#gwTest.bc{left:50%;transform:translateX(-50%)}#gwTest.tl{bottom:auto;top:12%}#gwTest.on{display:block}#gwTest.busy{opacity:.6}';
  document.head.appendChild(gst);
  const gbtn=document.createElement('button');gbtn.id='gwTest';
  (document.getElementById('stage')||document.body).appendChild(gbtn);
  gbtn.addEventListener('pointerdown',e=>e.stopPropagation());
  gbtn.onclick=()=>{
    try{au()}catch(e){}
    const g=gates[gateKey];if(!g||P)return;
    if(g.armed)return;
    if(g.ok){g.armed=true;g.tries++;try{sfx.click()}catch(e){}}
    else{g.tries++;fail(g.fail||'測試失敗……再檢查一次器材。')}
  };
  window.__gwGate=function(k,ok,label,failMsg,pos){
    const g=gates[k]||(gates[k]={armed:false,tries:0});
    g.ok=!!ok;g.label=label||'⚡ 測試';g.fail=failMsg;g.pos=pos||'';gateKey=k;gateAt=performance.now();
    if(g.armed){if(!ok)g.armed=false;return !!ok}
    return false;
  };
  setInterval(()=>{
    const g=gates[gateKey],live=g&&performance.now()-gateAt<300&&!P;
    if(live){if(gbtn.textContent!==(g.armed?'測試中…':g.label))gbtn.textContent=g.armed?'測試中…':g.label;gbtn.className='on'+(g.pos?' '+g.pos:'')+(g.armed?' busy':'')}
    else if(gbtn.className)gbtn.className='';
    // 低血量心跳（剩 60 秒的倒數心跳在播時不重複）
    const s=G('state');
    if(HPV<30&&HPV>0&&!P&&TIMED.includes(s)&&!((G('timeLeft')||99)<=60)){const now=performance.now();if(now-lastHB>(HPV<15?650:950)){lastHB=now;try{sfx.beat()}catch(e){}}}
  },100);
  addEventListener('message',e=>{
    if(e.source!==window.parent)return;const m=e.data||{};if(m.type!=='gw-cmd')return;
    if(m.cmd==='pause')setPause(m.on);
    else if(m.cmd==='hint')post('assist',Object.assign({cmd:'hint'},hint()));
    else if(m.cmd==='addTime')post('assist',Object.assign({cmd:'addTime'},addTime(m.sec)));
    else if(m.cmd==='thumb')post('thumb',{img:thumb(!!m.big),big:!!m.big});
    else if(m.cmd==='hp'){HPV=+m.hp||0;HPM=+m.max||100}
  });
  setInterval(()=>{
    const s=G('state'),B=window.__bridge;
    const hints=B&&B.hints!=null?B.hints:(G('hintsOpened')||0);
    post('status',{state:s,timed:TIMED.includes(s),timeLeft:Math.max(0,Math.round((G('timeLeft')||0)*10)/10),elapsed:Math.round((G('elapsed')||0)*10)/10,wrongs:G('wrongs')||0,hints,paused:P});
  },1000);
  window.__gwcmd={setPause,hint,addTime,thumb,fail,gates,get paused(){return P},get hp(){return HPV}};
})();
/* ===== /GWCMD ===== */
