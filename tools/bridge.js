/* ===== WEB BRIDGE：線上版外層（index.html）與關卡 iframe 的溝通介面 =====
   由 web/tools/build_levels.py 插到各關 script 的最後（ZAPFX 之後）。不要直接改 web/levels/*.html。
   參數放在網址 # 後面（不放 ? 是為了讓瀏覽器快取同一個關卡檔）：
     #lv=2&seat=07&name=王小明&first=1&hold=1&debug=1&prevTime=123.4&prevWrong=3
   外層 → 關卡（postMessage）：{type:'go'} 開始（自動登入）、{type:'pause',on:true|false}、{type:'thumb'} 要一張縮圖、
                               {type:'debug',cmd:'timeup'|'quiz'|'fast'|'solve'|'hint'}（只在 debug=1 時有效）
   關卡 → 外層：ready、status（每 0.5 秒）、cleared（過關畫面出現）、next（按下前往下一關）、retreat（封鎖後退回）、thumb */
(function(){
  const HP=new URLSearchParams((location.hash||'').replace(/^#/,'')),QP=new URLSearchParams(location.search);
  const g=k=>HP.has(k)?HP.get(k):QP.get(k);
  const LV=parseInt(g('lv'))||window.__LVN||1,SEAT=(g('seat')||'').trim(),NAME=(g('name')||'').trim();
  const FIRST=g('first')!=='0',HOLD=g('hold')==='1',DEBUG=g('debug')==='1';
  const PREV_T=parseFloat(g('prevTime'))||0,PREV_W=parseInt(g('prevWrong'))||0;
  const NEXT=g('next')===null||g('next')===undefined||g('next')===''?(LV<7?LV+1:0):(parseInt(g('next'))||0),PREV=g('prev')===null||g('prev')===undefined||g('prev')===''?LV-1:(parseInt(g('prev'))||0);
  const EMB=window.parent!==window,GW=g('gw')==='1';   // GW＝格物境外殼（web/gw/）：舊 __optics 訊息、退回／下一關規則都不用，改由 GWPORT 回報 gw-level
  const post=m=>{if(EMB&&!GW)try{parent.postMessage(Object.assign({__optics:1,lv:LV},m),'*')}catch(e){}};
  const el=id=>document.getElementById(id);
  const shown=id=>{const e=el(id);return !!(e&&e.classList.contains('show'))};
  let paused=false,started=false,wrongTot=0,lastW=0,hints=0,hintCounted=false,sentClear=false,sentRetreat=false,cd=null;

  /* 1) 線上版隱藏「測試：…」按鈕（?debug=1 / #debug=1 時保留） */
  const tools=el('tools');let toolsVisible=true;
  if(tools){
    [...tools.querySelectorAll('button')].forEach(b=>{if(/測試/.test(b.textContent)&&!DEBUG)b.style.display='none'});
    toolsVisible=[...tools.querySelectorAll('button')].some(b=>b.style.display!=='none');
    if(!toolsVisible)tools.style.display='none';
  }
  /* 2) 舞台尺寸：沒有工具列時讓畫面盡量大（iPad 橫向） */
  function fitWeb(){
    const aw=innerWidth-(EMB?8:20),ah=innerHeight-(toolsVisible?62:(EMB?8:20)),s=Math.min(aw/W,ah/H);
    document.documentElement.style.setProperty('--w',Math.floor(W*s)+'px');document.documentElement.style.setProperty('--h',Math.floor(H*s)+'px');
    const dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  addEventListener('resize',fitWeb);fitWeb();

  /* 3) 暫停：外層暫停時整個遊戲迴圈不前進（計時停止），恢復時不補時間 */
  const _loop=loop;
  loop=function(now){if(paused){lastT=now;requestAnimationFrame(loop);return}return _loop(now)};

  /* 4) 看提示次數：每次進關只算第一次打開光之筆記 */
  const _openHint=openHint;
  openHint=function(){if(hintReady&&!hintCounted){hintCounted=true;hints++}return _openHint.apply(this,arguments)};
  if(el('hintPill'))el('hintPill').onclick=openHint;

  /* 5) 自動登入（用外層帶進來的座號姓名）；不是第一次進這關就跳過開場劇情 */
  function go(){
    if(started)return;started=true;
    el('seat').value=SEAT||'00';el('name').value=NAME||'學徒';
    if(!FIRST){const pd=playDialog;playDialog=function(lines,done){playDialog=pd;if(done)done()}}
    el('btnLogin').click();
    if(SEAT==='00'&&el('who'))el('who').textContent=NAME||'學徒';   // 單機版：不顯示座號
    requestAnimationFrame(()=>requestAnimationFrame(()=>post({type:'shown'})));   // 版面排好、開場已畫出 → 外層拉開換關黑幕
  }

  /* 6) 封鎖畫面：改成線上版規則（退回上一關／第 1 關重來），8 秒後自動執行 */
  function onLock(){
    if(sentRetreat)return;
    const card=el('lock').querySelector('.card'),help=card.querySelector('.help'),btn=el('btnRetry');
    if(help)help.textContent=PREV>0?`你被傳送回第 ${PREV} 關，房間佈局會換新。`:'本關重來，房間佈局會換新。';
    let n=8;const label=()=>btn.textContent=(PREV>0?`回到第 ${PREV} 關`:'重新挑戰')+`（${n}）`;label();
    const fire=()=>{if(sentRetreat)return;sentRetreat=true;clearInterval(cd);btn.disabled=true;post({type:'retreat',elapsed,wrongs:wrongTot,hints})};
    btn.onclick=fire;clearInterval(cd);cd=setInterval(()=>{if(paused)return;n--;label();if(n<=0)fire()},1000);
  }
  /* 7) 過關畫面：記錄成績、按鈕改成「前往下一關」；第 6 關證書顯示整場總用時 */
  function onWin(){
    if(sentClear)return;sentClear=true;
    post({type:'cleared',elapsed,wrongs:wrongTot,hints});
    if(!NEXT&&shown('cert')){
      if(el('cTime'))el('cTime').textContent=fmt(PREV_T+elapsed);
      if(el('cWrong'))el('cWrong').textContent=PREV_W+wrongTot;
      if(el('cNote'))el('cNote').textContent='';
      const b=el('btnAgain');if(b){b.textContent='查看我的成績';b.onclick=()=>post({type:'next'})}
      return;
    }
    const b=el('btnAgain');if(!b)return;let n=15;
    const label=()=>b.textContent=(NEXT?`前往第 ${NEXT} 關 ▶`:'查看我的成績 ▶')+`（${n}）`;label();
    const fire=()=>{clearInterval(cd);b.disabled=true;post({type:'next'})};
    b.onclick=fire;clearInterval(cd);cd=setInterval(()=>{if(paused)return;n--;label();if(n<=0)fire()},1000);
  }

  /* 8) 小縮圖（192×107 JPEG）：畫面＋目前狀態的字 */
  const TW=192,TH=107,tc=document.createElement('canvas');tc.width=TW;tc.height=TH;const tx=tc.getContext('2d');
  function label(){
    if(paused)return '暫停中';
    if(shown('cert'))return NEXT?'過關！':'🏅 大結局';if(shown('win'))return '過關！';if(shown('lock')||state==='zap'||state==='lock')return '封鎖！';
    if(shown('quiz'))return '觀念題';if(shown('cam')||shown('codePanel')||shown('codeBoxOv'))return '輸入密碼';
    if(shown('dlg'))return '劇情對話';if(shown('hintBox'))return '看筆記';return '';
  }
  function thumb(){
    try{tx.drawImage(cv,0,0,TW,TH)}catch(e){tx.fillStyle='#0b1112';tx.fillRect(0,0,TW,TH)}
    const l=label();if(l){tx.fillStyle='rgba(8,12,13,.72)';tx.fillRect(0,TH-22,TW,22);tx.fillStyle='#ffd98a';tx.font='bold 14px "PingFang TC","Noto Sans TC",sans-serif';tx.textAlign='center';tx.fillText(l,TW/2,TH-6);tx.textAlign='left'}
    return tc.toDataURL('image/jpeg',.5);
  }
  const BW=640,BH=357,bc=document.createElement('canvas');bc.width=BW;bc.height=BH;const bx=bc.getContext('2d');
  function bigThumb(){try{bx.drawImage(cv,0,0,BW,BH)}catch(e){bx.fillStyle='#0b1112';bx.fillRect(0,0,BW,BH)}return bc.toDataURL('image/jpeg',.6)}

  /* 9) 訊息 */
  addEventListener('message',e=>{
    if(e.source!==window.parent)return;const m=e.data||{};if(!m.__optics||GW)return;
    if(m.type==='go')go();
    else if(m.type==='pause'){paused=!!m.on;try{if(ac){paused?ac.suspend():ac.resume()}}catch(err){}}
    else if(m.type==='thumb')post({type:'thumb',data:thumb()});
    else if(m.type==='bigthumb')post({type:'bigthumb',data:bigThumb()});
    else if(m.type==='debug'&&DEBUG)debug(m.cmd);
  });
  function debug(cmd){
    const timed=['play','quiz','code','cam'].includes(state);
    if(cmd==='timeup'&&timed){timeLeft=0;timeUp()}
    else if(cmd==='quiz'&&state==='play')showQuiz();
    else if(cmd==='fast'&&el('btnFast'))el('btnFast').click();
    else if(cmd==='hint'&&el('btnHintNow'))el('btnHintNow').click();
    else if(cmd==='solve'&&el('btnSolve'))el('btnSolve').click();
  }
  window.__bridge={debug,go,get paused(){return paused},get hints(){return hints},thumb,bigThumb};

  /* 10) 狀態回報 */
  setInterval(()=>{
    if(wrongs>lastW)wrongTot+=wrongs-lastW;lastW=wrongs;
    if(!GW&&shown('lock'))onLock();
    if(!GW&&((state==='win'&&shown('win'))||shown('cert')))onWin();
    post({type:'status',state,timeLeft:Math.max(0,Math.round(timeLeft*10)/10),elapsed:Math.round(elapsed*10)/10,wrongs:wrongTot,hints,label:label()});
  },500);

  if(SEAT&&NAME&&!HOLD)setTimeout(go,50);       // 沒有 hold 就直接開始（單獨開關卡檔測試：#seat=07&name=王小明）
  if(!SEAT)document.documentElement.classList.remove('emb');   // 沒帶座號：照試作版顯示關卡內建登入
  post({type:'ready'});
})();
/* ===== /WEB BRIDGE ===== */
