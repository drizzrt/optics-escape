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
     - window.__gwLaser（12-30 09:10）：雷射關發射開關＋能量＋模擬光線眼鏡，見下方模組說明與 LEVEL_API.md §13「雷射關」。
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

  /* ---------- 雷射發射開關＋能量＋模擬光線眼鏡（12-30 09:10 用戶定，光域雷射關；LEVEL_API.md §13「雷射關」）----------
     關卡每幀呼叫 window.__gwLaser.frame(key,{hit,bad,badMsg,missMsg,pos})：
       hit＝此刻光路打中鎖；bad＝此刻光路打中 'eye'（監視眼）或 'grate'（雷射柵欄），沒有就 null。
     回傳 {beam, sim, ok, ev}：beam＝雷射正在發射（畫真光束）；sim＝戴著模擬眼鏡（畫虛線模擬光路）；
       ok＝發射打中鎖之後回傳真（關卡照原本 hitT 累積→解鎖流程）；ev＝按下發射後第一幀的結果 'lock'|'bad'|'miss'（只出現一幀）。
     平常雷射不出光；按「🔴 發射」才射出 FIRE_SEC 秒。打到眼睛／柵欄＝試錯一次（扣 15）＋受擊特效；空射只扣能量。
     能量每段 LZ_ENERGY 發；用完後每 LZ_REGEN 秒自動充 1 發；打中鎖（過一道鎖）回滿。
     模擬光線眼鏡每關 GLASS_USES 次、每次 GLASS_SEC 秒（重新進關＝iframe 重新載入才重置）。
     window.__gwLaser.drawSim(ctx, pts, bad, t)：畫虛線半透明模擬光路，bad 時最後一段與終點標紅。 */
  const LZ_ENERGY=5, LZ_REGEN=30, LZ_FIRE=1.8, GLASS_USES=3, GLASS_SEC=20;   // ← 能量／眼鏡常數（要調整改這裡）
  const LZ={energy:LZ_ENERGY,regen:LZ_REGEN,fireEnd:0,pending:false,armed:null,glass:GLASS_USES,glassT:0,key:null,at:0,intro:false,opt:{}};
  const lst=document.createElement('style');
  lst.textContent='#gwLz{position:absolute;left:1.6%;bottom:3%;z-index:6;display:none;gap:.5em;align-items:flex-end;pointer-events:none}#gwLz.on{display:flex}#gwLz.br{left:auto;right:1.6%}#gwLz.bc{left:50%;transform:translateX(-50%)}#gwLz.tl{bottom:auto;top:12%}'+
   '#gwLz button{pointer-events:auto;cursor:pointer;font:inherit;font-weight:800;border-radius:999px;padding:.35em 1em;line-height:1.15;display:flex;flex-direction:column;align-items:center;box-shadow:0 3px 0 rgba(0,0,0,.5)}#gwLz button:active{transform:translateY(2px)}'+
   '#gwFire{font-size:1.1em!important;color:#fff;background:linear-gradient(#ff6a55,#b31d12);border:2px solid #ffd0c4;box-shadow:0 0 14px rgba(255,80,60,.55),0 3px 0 rgba(0,0,0,.5)!important}#gwFire small{font-size:.68em;letter-spacing:.05em;color:#ffe9a8;white-space:nowrap}#gwFire small i{font-style:normal;opacity:.25;filter:grayscale(1)}#gwFire small b{font-style:normal}'+
   '#gwFire.busy,#gwFire.empty{opacity:.62;filter:saturate(.5)}#gwGlassBtn{font-size:.95em!important;color:#063038;background:linear-gradient(#bff6ff,#4cc3d9);border:2px solid #e8fdff}#gwGlassBtn small{font-size:.7em}#gwGlassBtn.used{opacity:.5;filter:grayscale(.8)}#gwGlassBtn.wear{background:linear-gradient(#e8fdff,#7fe3ff);box-shadow:0 0 16px rgba(127,227,255,.9),0 3px 0 rgba(0,0,0,.5)}'+
   '#gwGlass{position:absolute;inset:0;z-index:5;pointer-events:none;display:none;border-radius:inherit;box-shadow:inset 0 0 0 6px rgba(127,227,255,.75),inset 0 0 60px rgba(80,220,255,.35);background:radial-gradient(ellipse at center,rgba(0,0,0,0) 60%,rgba(40,160,200,.16) 100%)}#gwGlass.on{display:block}#gwGlass span{position:absolute;left:50%;top:13%;transform:translateX(-50%);font-weight:800;font-size:1em;color:#dffaff;background:rgba(6,40,50,.8);border:1.5px solid #7fe3ff;border-radius:999px;padding:.15em .8em;white-space:nowrap}'+
   '#gwHurt{position:absolute;inset:0;z-index:7;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(255,0,0,.12) 30%,rgba(255,0,0,.6) 100%)}#gwHurt.go{animation:gwhurt .9s ease-out}@keyframes gwhurt{0%{opacity:1}15%{opacity:.35}30%{opacity:.9}100%{opacity:0}}';
  document.head.appendChild(lst);
  const stg=document.getElementById('stage')||document.body;
  const lbox=document.createElement('div');lbox.id='gwLz';
  lbox.innerHTML='<button id="gwFire">🔴 發射<small></small></button><button id="gwGlassBtn">👓 模擬眼鏡<small></small></button>';
  stg.appendChild(lbox);
  const lglass=document.createElement('div');lglass.id='gwGlass';lglass.innerHTML='<span></span>';stg.appendChild(lglass);
  const lhurt=document.createElement('div');lhurt.id='gwHurt';stg.appendChild(lhurt);
  const fbtn=lbox.children[0],gbtn2=lbox.children[1];
  lbox.addEventListener('pointerdown',e=>e.stopPropagation());
  const firing=()=>performance.now()<LZ.fireEnd;
  const lzTone=(...a)=>{try{tone(...a)}catch(e){}};
  const lzSay=(m,s)=>{try{say(m,s)}catch(e){}};
  fbtn.onclick=()=>{
    try{au()}catch(e){}
    if(P||!LZ.key)return;
    if(firing()){lzSay('雷射還在發射中……',1.2);return}
    if(LZ.energy<=0){lzSay('能量用完了！'+Math.ceil(LZ.regen)+' 秒後充好 1 發。',2.5);lzTone(220,.15,'square',.06);return}
    LZ.energy--;if(LZ.energy<=0)LZ.regen=LZ_REGEN;
    LZ.fireEnd=performance.now()+LZ_FIRE*1000;LZ.pending=true;
    lzTone(1500,.35,'sawtooth',.09,0,300);lzTone(90,.3,'sine',.25);
    lupd();
  };
  gbtn2.onclick=()=>{
    try{au()}catch(e){}
    if(P||!LZ.key)return;
    if(LZ.glassT>0){lzSay('模擬眼鏡還戴著呢！',1.5);return}
    if(LZ.glass<=0){lzSay('模擬眼鏡已經用完了。',2);return}
    LZ.glass--;LZ.glassT=GLASS_SEC;lzTone(880,.12,'sine',.1);lzTone(1320,.18,'sine',.08,.08);
    lupd();
  };
  function hurt(msg){
    fail(msg||'啊！光打到監視眼了！');
    lhurt.classList.remove('go');void lhurt.offsetWidth;lhurt.classList.add('go');
    try{eval('shake=Math.max(shake||0,16)')}catch(e){}
    lzTone(140,.5,'sawtooth',.2,0,50);
  }
  function lupd(){
    const live=LZ.key&&performance.now()-LZ.at<300&&!P;
    if(!live){if(lbox.className)lbox.className='';lglass.className='';return}
    const pos=LZ.opt.pos||'';const cls='on'+(pos?' '+pos:'');if(lbox.className!==cls)lbox.className=cls;
    let e='';for(let i=0;i<LZ_ENERGY;i++)e+=i<LZ.energy?'⚡':'<i>⚡</i>';
    const fs=firing()?'發射中…':LZ.energy>0?e:'充能 '+Math.ceil(LZ.regen)+' 秒';
    const fh='🔴 發射<small>'+fs+'</small>';if(fbtn.innerHTML!==fh)fbtn.innerHTML=fh;
    fbtn.className=firing()?'busy':LZ.energy<=0?'empty':'';
    const gh='👓 模擬眼鏡<small>'+(LZ.glassT>0?'戴著 '+Math.ceil(LZ.glassT)+' 秒':'剩 '+LZ.glass+' 次')+'</small>';if(gbtn2.innerHTML!==gh)gbtn2.innerHTML=gh;
    gbtn2.className=LZ.glassT>0?'wear':LZ.glass<=0?'used':'';
    lglass.className=LZ.glassT>0?'on':'';
    if(LZ.glassT>0){const t='👓 模擬光路（不會觸發鎖）'+Math.ceil(LZ.glassT)+' 秒';if(lglass.firstChild.textContent!==t)lglass.firstChild.textContent=t}
  }
  let lzLast=performance.now();
  setInterval(()=>{const now=performance.now(),dt=Math.min(.5,(now-lzLast)/1000);lzLast=now;if(P)return;
    if(LZ.glassT>0){LZ.glassT=Math.max(0,LZ.glassT-dt);if(LZ.glassT<=0){lzSay('模擬眼鏡的效果結束了。',2)}}
    if(LZ.energy<=0&&LZ.key&&now-LZ.at<1500){LZ.regen-=dt;if(LZ.regen<=0){LZ.energy=1;LZ.regen=LZ_REGEN;lzSay('⚡ 雷射砲充好 1 發了。',2.5);lzTone(1200,.12,'triangle',.08)}}
    lupd();
  },100);
  window.__gwLaser={
    frame(key,o){
      o=o||{};LZ.opt=o;LZ.at=performance.now();
      if(LZ.key!==key){LZ.key=key;LZ.armed=null}
      if(!LZ.intro){LZ.intro=true;setTimeout(()=>lzSay('雷射砲平常不出光：調好器材再按「🔴 發射」！',4.5),900)}
      let ev=null;
      if(LZ.pending){LZ.pending=false;
        if(o.bad){ev='bad';hurt(o.badMsg)}
        else if(o.hit){ev='lock';LZ.armed=key;LZ.energy=LZ_ENERGY;LZ.regen=LZ_REGEN}
        else{ev='miss';if(o.missMsg!==false)lzSay(o.missMsg||('沒打中鎖……雷射能量剩 '+LZ.energy+' 發。'),2.5)}}
      const f=firing();
      if(LZ.armed===key&&!f&&!o.hit)LZ.armed=null;
      return {beam:f,fade:f?Math.min(1,(LZ.fireEnd-performance.now())/350):0,sim:LZ.glassT>0,ok:LZ.armed===key&&!!o.hit,ev,gw:true};
    },
    drawSim(c,pts,bad,t){
      if(!pts||pts.length<2)return;t=t==null?performance.now()/1000:t;
      c.save();c.globalCompositeOperation='source-over';c.lineCap='round';c.lineJoin='round';c.setLineDash([9,8]);c.lineDashOffset=-t*40;
      const n=pts.length,last=bad?n-2:n-1;
      c.lineWidth=5;c.strokeStyle='rgba(0,30,40,.35)';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
      c.lineWidth=2.4;c.strokeStyle='rgba(140,240,255,.85)';c.beginPath();for(let i=0;i<=last;i++){const p=pts[i];i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.stroke();
      const e=pts[n-1];
      if(bad){const a=pts[n-2];c.strokeStyle='rgba(255,70,70,.95)';c.lineWidth=3;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(e[0],e[1]);c.stroke();
        c.setLineDash([]);c.lineWidth=2.5;c.beginPath();c.arc(e[0],e[1],13,0,7);c.stroke();c.beginPath();c.moveTo(e[0]-7,e[1]-7);c.lineTo(e[0]+7,e[1]+7);c.moveTo(e[0]+7,e[1]-7);c.lineTo(e[0]-7,e[1]+7);c.stroke()}
      else{c.setLineDash([]);c.fillStyle='rgba(140,240,255,.8)';c.beginPath();c.arc(e[0],e[1],4,0,7);c.fill()}
      c.restore();
    },
    ff(sec){LZ.regen-=sec||30;LZ.glassT=Math.max(0,LZ.glassT-(sec||0))},   // 測試鉤子：快轉充能／眼鏡
    get st(){return {energy:LZ.energy,regen:LZ.regen,firing:firing(),glass:LZ.glass,glassT:LZ.glassT,key:LZ.key,armed:LZ.armed}},
    cfg:{LZ_ENERGY,LZ_REGEN,LZ_FIRE,GLASS_USES,GLASS_SEC},
    fire(){fbtn.onclick()},glasses(){gbtn2.onclick()}
  };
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
  window.__gwcmd={setPause,hint,addTime,thumb,fail,gates,laser:window.__gwLaser,get paused(){return P},get hp(){return HPV}};
})();
/* ===== /GWCMD ===== */
