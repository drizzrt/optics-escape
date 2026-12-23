/* ===== GWCMD：格物境外殼 → 關卡指令（2026-12-23，規格 web/gw/LEVEL_API.md §12）=====
   插入位置：光域七關由 web/tools/build_levels.py 插在 bridge.js 之後；mech1／lightboss 由 build_mech1.py／build_lightboss.py
   插在關卡主程式結尾（並先寫 window.__GWID='mech1'／'lightboss'）。
   只在「iframe 內且網址 #…&gw=1」時作用；單獨開檔、舊光之學徒模式完全不受影響。
   外殼 → 關卡：parent→iframe.postMessage({type:'gw-cmd', cmd, ...})
     pause   {on:true|false}  整個遊戲迴圈停止（計時不走），恢復時不補時間；音效暫停
     hint    讓目前關卡（魔王＝目前階段）的筆記立即可開：把觸發提示的計時推到 HINT_AT，由關卡原本的流程點亮筆記
     addTime {sec:60}         本關剩餘時間 +sec（只在計時中有效）
     thumb   {big:false}      回傳一張縮圖（小 192×107、big 640×357 JPEG）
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
  addEventListener('message',e=>{
    if(e.source!==window.parent)return;const m=e.data||{};if(m.type!=='gw-cmd')return;
    if(m.cmd==='pause')setPause(m.on);
    else if(m.cmd==='hint')post('assist',Object.assign({cmd:'hint'},hint()));
    else if(m.cmd==='addTime')post('assist',Object.assign({cmd:'addTime'},addTime(m.sec)));
    else if(m.cmd==='thumb')post('thumb',{img:thumb(!!m.big),big:!!m.big});
  });
  setInterval(()=>{
    const s=G('state'),B=window.__bridge;
    const hints=B&&B.hints!=null?B.hints:(G('hintsOpened')||0);
    post('status',{state:s,timed:TIMED.includes(s),timeLeft:Math.max(0,Math.round((G('timeLeft')||0)*10)/10),elapsed:Math.round((G('elapsed')||0)*10)/10,wrongs:G('wrongs')||0,hints,paused:P});
  },1000);
  window.__gwcmd={setPause,hint,addTime,thumb,get paused(){return P}};
})();
/* ===== /GWCMD ===== */
