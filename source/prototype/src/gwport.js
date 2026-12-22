/* ===== GWPORT：光域七關移植到格物境（2026-12-22）=====
   由 web/tools/build_levels.py 插在 ZAPFX 之後、audio.js／bridge.js 之前（只進 web/levels/，prototype 單檔不含）。
   window.__LVN＝關卡編號（build_levels.py 寫入）。
   (1) 房間色彩：遊戲中背景＝灰階壓暗；過關（開門／finale）時從門口（或光源）一圈圈恢復顏色，燈一盞盞亮起、暖光。所有模式都有。
   (2) 格物境模式（網址 #...&gw=1）：
       - 自動登入由 bridge.js 的 go() 處理（#seat/#name）；bridge 在 gw 模式不送舊 __optics 訊息。
       - 結尾對話換成林博士「記憶碎片」2–3 句（延後 0.9 秒開始，先讓恢復色彩的畫面露出來）。
       - 過關畫面換成格物境版（法則修復＋記憶碎片，按鈕＝返回地圖）。
       - postMessage {type:'gw-level', event:'cleared'|'timeout'|'wrong'|'exit', level:'lightN', data} 給外殼（只在 iframe 內）。
   測試：window.__gw.win() 直接進入過關流程（工具列也有「⏩ 測試：直接過關」按鈕，線上版依 bridge 規則隱藏）。 */
(function(){
  const LVN=window.__LVN||1,ID='light'+LVN;
  const HP=new URLSearchParams((location.hash||'').replace(/^#/,''));
  const GW=HP.get('gw')==='1',EMB=window.parent!==window;
  const post=(event,data)=>{if(GW&&EMB)try{parent.postMessage({type:'gw-level',event,level:ID,data},'*')}catch(e){}};
  /* 每關：src＝顏色擴散與暖光的中心（門或光源）、lamps＝會亮起的燈（場景座標 1024×571）、delay＝顏色開始擴散前等幾秒 */
  const CFG={
    1:{src:[919,282],lamps:[[512,44],[224,176],[716,184]],delay:.3},
    2:{src:[919,272],lamps:[[512,40]],delay:.3},
    3:{src:[919,272],lamps:[[512,64]],delay:.3},
    4:{src:[919,287],lamps:[[224,178],[712,184]],delay:.3},
    5:{src:[919,272],lamps:[[512,48]],delay:.3},
    6:{src:[858,226],lamps:[[704,48],[248,60]],delay:1.4},
    7:{src:[956,300],lamps:[[512,66]],delay:1.2}
  }[LVN]||{src:[919,282],lamps:[],delay:.3};
  const INFO={  // 與 web/gw/levels.js 一致
    1:{title:'地下暗房',law:'光的直進',frag:'暗房裡的第一道光'},2:{title:'鏡子迴廊',law:'反射定律',frag:'鏡中倒影'},
    3:{title:'水族箱',law:'光的折射',frag:'水底的魚'},4:{title:'海市蜃樓實驗室',law:'蜃景',frag:'沙漠裡的海'},
    5:{title:'鎖孔暗房',law:'透鏡成像',frag:'倒立的窗'},6:{title:'彩虹門',law:'色光與色散',frag:'雨後的彩虹'},
    7:{title:'稜鏡工坊',law:'稜鏡與光速',frag:'稜鏡之心'}}[LVN];
  /* 林博士的記憶碎片（草稿；新台詞尚未配音，只有字幕） */
  const FRAG={
    1:['小時候停電，我在紙箱上戳了一個小洞對著窗外。箱子裡的白紙上，竟然出現一整片倒過來的街景。',
       '那天我才懂：光只走直線。上面來的光穿過小洞跑到下面，整個世界就翻了過來。'],
    2:['第一次去理髮店，前後兩面鏡子把我照成一長串，一個比一個小，怎麼數都數不完。',
       '老闆說：「光撞到鏡子，怎麼斜斜進來，就怎麼斜斜出去——入射角等於反射角。」'],
    3:['小時候在溪邊抓魚，我明明對準了，手一伸下去，魚卻在更深的地方。',
       '阿公笑我：「光從水裡跑出來會偏折，你看到的魚比真的淺。要往看到的位置下面一點抓。」'],
    4:['夏天的柏油路上，遠方總像有一灘水；騎腳踏車過去，卻什麼都沒有。',
       '那是天空的光。地面附近的熱空氣裡光跑得比較快，光一路彎上來，天空就被「搬」到了地上。'],
    5:['我的第一個透鏡，是爺爺的老花眼鏡。拿它對著窗戶，牆上浮出一扇小小的、倒立的窗。',
       '鏡片往前、往後移，窗子一下清楚一下模糊——凸透鏡把光聚起來，聚在對的距離，像才清楚。'],
    6:['雨剛停，我背對太陽拿水管往空中噴水，水霧裡忽然掛起一道彩虹。',
       '白光裡藏著好多顏色，每種顏色在水滴裡偏折得不一樣，就被一道一道分開了。'],
    7:['我做的第一顆稜鏡，是用壓克力一點一點磨出來的。光穿過去，往底邊彎了一下。',
       '光在玻璃裡跑得比在空氣中慢；跑得越慢的玻璃，彎得越多……那顆稜鏡，後來成了我最珍惜的東西。']}[LVN]||[];
  let PRE=[];try{if(Array.isArray(GW_STORY_END))PRE=GW_STORY_END}catch(e){}   // 第6、7關：格物境劇情（夜鴞奪走／逃走）先播，再接記憶碎片
  const GW_END=PRE.concat([{who:'sys',text:`【記憶碎片・${INFO.frag}】房間的顏色一點一點回來了，牆上浮出一段泛黃的畫面……`}].concat(FRAG.map(t=>({who:'lin',text:t}))));
  if(LVN===6&&!PRE.length)GW_END[0].fx=()=>{try{owlFly=1}catch(e){}};   // 彩虹門：夜鴞趁白光過載時離開（有 GW_STORY_END 時由劇情台詞處理）

  /* ---------- (1) 房間色彩 ---------- */
  const sv=(k)=>{try{return eval(k)}catch(e){return undefined}};
  let T0=null;
  function endT(){
    const s=sv('state');
    if(s==='door'||s==='finale'){if(T0==null)T0=performance.now();return (performance.now()-T0)/1000}
    if(s==='ending'||s==='win')return T0==null?99:(performance.now()-T0)/1000;
    T0=null;return -1;
  }
  function sweep(){const T=endT();return T<0?0:Math.min(1,Math.max(0,(T-CFG.delay)/2.2))}
  const greyC=new Map();
  function greyOf(img){
    let c=greyC.get(img);if(c)return c;
    const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;c=document.createElement('canvas');c.width=w;c.height=h;
    const o=c.getContext('2d');o.drawImage(img,0,0);
    try{const im=o.getImageData(0,0,w,h),a=im.data;
      for(let i=0;i<a.length;i+=4){const l=a[i]*.3+a[i+1]*.59+a[i+2]*.11;a[i]=l*.5;a[i+1]=l*.53;a[i+2]=l*.6}o.putImageData(im,0,0)}catch(e){}
    greyC.set(img,c);return c;
  }
  let mixC=null;
  const _di=ctx.drawImage;
  ctx.drawImage=function(img,...a){
    const isBg=img&&img===IMG.bg,isDoor=img&&img===IMG.door;
    if(!(isBg||isDoor))return _di.call(this,img,...a);
    const k=sweep();if(k>=1)return _di.call(this,img,...a);
    const g=greyOf(img);
    if(k<=0)return _di.call(this,g,...a);
    if(isDoor){_di.call(this,g,...a);const ga=this.globalAlpha;this.globalAlpha=ga*k;_di.call(this,img,...a);this.globalAlpha=ga;return}
    // 背景：彩色底圖上疊一張「中間挖空」的灰階圖，挖空的圓從光源往外擴大
    const w=g.width,h=g.height,sx=w/W,sy=h/H;
    if(!mixC){mixC=document.createElement('canvas');mixC.width=w;mixC.height=h}
    const m=mixC.getContext('2d');m.globalCompositeOperation='source-over';m.clearRect(0,0,w,h);m.drawImage(g,0,0);
    m.globalCompositeOperation='destination-out';const R=(40+k*1250)*sx,cx=CFG.src[0]*sx,cy=CFG.src[1]*sy;
    const rg=m.createRadialGradient(cx,cy,Math.max(0,R-170*sx),cx,cy,R);rg.addColorStop(0,'rgba(0,0,0,1)');rg.addColorStop(1,'rgba(0,0,0,0)');
    m.fillStyle=rg;m.fillRect(0,0,w,h);
    _di.call(this,img,...a);_di.call(this,mixC,...a);
  };
  const lampOn={};
  function overlay(t){
    const T=endT();if(T<0)return;const k=sweep(),[cx,cy]=CFG.src;
    ctx.save();ctx.globalCompositeOperation='lighter';
    if(k>0&&k<1){const R=40+k*1250,r=ctx.createRadialGradient(cx,cy,Math.max(0,R-150),cx,cy,R);   // 擴散的光環
      r.addColorStop(0,'rgba(255,200,120,0)');r.addColorStop(.75,'rgba(255,210,130,.3)');r.addColorStop(1,'rgba(255,200,120,0)');ctx.fillStyle=r;ctx.fillRect(0,0,W,H)}
    const amb=Math.min(1,k*1.4);if(amb>0){const g=ctx.createRadialGradient(cx,cy,10,cx,cy,520);   // 光源的暖光
      g.addColorStop(0,`rgba(255,215,150,${.30*amb})`);g.addColorStop(1,'rgba(255,190,110,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
    CFG.lamps.forEach((L,i)=>{const on=CFG.delay+.7+i*.35;if(T<on)return;const s=T-on;
      if(!lampOn[i]){lampOn[i]=1;try{tone(1900,.05,'square',.04);tone(420,.25,'sine',.06,.03)}catch(e){}}
      const amp=(s<.45?(Math.sin(s*70)>-.2?1:.15):1)*(.9+.1*Math.sin(t*11+i*2)),r=150;
      let g=ctx.createRadialGradient(L[0],L[1],2,L[0],L[1],r);g.addColorStop(0,`rgba(255,214,140,${.7*amp})`);g.addColorStop(.25,`rgba(255,172,84,${.28*amp})`);g.addColorStop(1,'rgba(255,150,60,0)');
      ctx.fillStyle=g;ctx.fillRect(L[0]-r,L[1]-r,2*r,2*r);
      g=ctx.createRadialGradient(L[0],L[1],1,L[0],L[1],14);g.addColorStop(0,`rgba(255,255,235,${amp})`);g.addColorStop(1,'rgba(255,230,160,0)');ctx.fillStyle=g;ctx.fillRect(L[0]-14,L[1]-14,28,28)});
    ctx.restore();
  }
  const _render=render;render=function(t){_render.apply(this,arguments);if(endT()<0){for(const k in lampOn)delete lampOn[k]}else overlay(t)};

  /* ---------- 測試：直接過關 ---------- */
  function win(){
    const s=sv('state');if(!['play','quiz','code','cam'].includes(s))return false;
    ['quiz','hintBox','cam','codePanel','codeBoxOv'].forEach(i=>{const e=document.getElementById(i);if(e)e.classList.remove('show')});
    try{drag=null}catch(e){}
    if(typeof startFinale==='function'){startFinale();return true}
    state='door';doorT=0;charMood='cheer';try{sfx.door()}catch(e){}return true;
  }
  const ref=document.getElementById('btnSolve');
  if(ref&&ref.parentNode){const b=ref.cloneNode(false);b.id='btnGwWin';b.textContent='⏩ 測試：直接過關';b.onclick=()=>win();ref.parentNode.appendChild(b)}
  window.__gw={win,get gw(){return GW},sweep,endT,level:ID};

  if(!GW)return;
  /* ---------- (2) 格物境模式 ---------- */
  /* 舊「光之學徒」字眼（12-22 gw-story-sweep）：提示卡標題、時間到卡片 */
  {const h=document.querySelector('#hintBox h2');if(h)h.textContent=h.textContent.replace('光之筆記','林博士的筆記');
   const lp=document.querySelector('#lock .card p:not(.help)');if(lp)lp.textContent='夜鴞：「時間到。這段記憶……格式化。」';}
  const st=document.createElement('style');st.textContent='#win.show,#cert.show{display:none!important}';document.head.appendChild(st);   // 舊的過關畫面/證書不顯示，改用 #gwWin
  const isEnd=l=>{try{if(l===ENDING)return true}catch(e){}try{if(l===ENDING_TO7)return true}catch(e){}return false};
  const _pd=playDialog;
  playDialog=function(lines,done){
    if(!isEnd(lines))return _pd.apply(this,arguments);
    setTimeout(()=>_pd(GW_END,done),900);
  };
  // 格物境版過關畫面
  const ov=document.createElement('div');ov.className='overlay';ov.id='gwWin';
  ov.innerHTML=`<div class="card"><h2>✦ 光域・${INFO.title} 修復！</h2>
    <div class="stat"><span>用時 <b id="gwT"></b></span><span>答錯 <b id="gwW"></b> 次</span></div>
    <div class="loot"><span class="ic">✦</span><p>修復法則「<b>${INFO.law}</b>」　＋　記憶碎片「<b>${INFO.frag}</b>」</p></div>
    <p>房間恢復了色彩。光域又亮了一點。</p>
    <button class="big" id="gwBack">返回地圖 ▶</button></div>`;
  document.body.appendChild(ov);
  document.getElementById('gwBack').onclick=()=>{if(EMB)post('exit');else ov.classList.remove('show')};
  const fmtS=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  let sentClear=false,sentTO=false,lastW=0;
  const shown=id=>{const e=document.getElementById(id);return !!(e&&e.classList.contains('show'))};
  setInterval(()=>{
    const w=sv('wrongs')||0;if(w>lastW){for(let i=lastW;i<w;i++)post('wrong',{});}lastW=w;
    if(sv('state')==='play'&&w===0){sentClear=false;sentTO=false}
    if(!sentClear&&(shown('win')||shown('cert'))){sentClear=true;
      ['win','cert'].forEach(i=>{const e=document.getElementById(i);if(e)e.classList.remove('show')});
      const el=sv('elapsed')||0;document.getElementById('gwT').textContent=fmtS(el);document.getElementById('gwW').textContent=w;ov.classList.add('show');
      post('cleared',{elapsed:Math.round(el*10)/10,wrongs:w,hints:(window.__bridge&&window.__bridge.hints)||0});
    }
    if(!sentTO&&shown('lock')){sentTO=true;post('timeout',{elapsed:Math.round((sv('elapsed')||0)*10)/10,wrongs:w})}
  },250);
})();
/* ===== /GWPORT ===== */
