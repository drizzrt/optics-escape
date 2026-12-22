/* ===== ZAPFX：時間到 → 夜鴞飛進來用雷射把學徒轟成一堆灰（卡通風）=====
   共用模組，由 prototype/apply_zapfx.py 插入各關 script 結尾。改這裡後重跑 apply_zapfx.py 與 build_levelN.py。 */
const ZAP={on:false,sil:{},t0:0,box:null,parts:[],smoke:[],sfxDone:{},after:null};
const ZAP_DUR=3.4;
(function(){
  const _drawChar=drawChar,_render=render,_timeUp=timeUp;
  // 量出角色這一幀畫在哪（攔截 drawChar 裡畫角色圖的那一次 drawImage）
  drawChar=function(){
    if(ZAP.on&&state==='play'){ZAP.on=false;ZAP.parts=[];ZAP.smoke=[]}
    const d=ctx.drawImage,cm=IMG[charMood];let box=null;
    ctx.drawImage=function(img,...a){if(img===cm&&a.length>=4&&!box){const m=ctx.getTransform();box={img,x:a[0]+m.e,y:a[1]+m.f,w:a[2],h:a[3]}}return d.call(ctx,img,...a)};
    try{
      if(ZAP.on&&ZAP.box&&zapT()>1.25){return}   // 被轟之後由 ZAP 自己畫
      _drawChar.apply(this,arguments);
    }finally{ctx.drawImage=d}
    if(box&&!ZAP.on)ZAP.box=box;
  };
  render=function(){_render.apply(this,arguments);if(ZAP.on&&state==='zap')zapDraw()};
  timeUp=function(){
    if(ZAP.on)return;
    ['quiz','hintBox','cam','codePanel','codeBoxOv','dlg'].forEach(i=>{const e=document.getElementById(i);if(e)e.classList.remove('show')});
    try{drag=null}catch(e){}
    try{bubble=null}catch(e){}
    state='zap';charMood='panic';ZAP.on=true;ZAP.t0=performance.now();ZAP.parts=[];ZAP.smoke=[];ZAP.sfxDone={};
    ZAP.after=()=>{_timeUp()};
    try{document.getElementById('owlPop').classList.remove('show')}catch(e){}
  };
  // 測試按鈕
  const ref=document.getElementById('btnSolve')||document.getElementById('btnHintNow');
  if(ref&&ref.parentNode){const b=ref.cloneNode(false);b.id='btnZap';b.textContent='⏩ 測試：直接時間到';b.onclick=()=>{if(state==='play'||state==='quiz'){timeLeft=0;timeUp()}};ref.parentNode.appendChild(b)}
})();
function zapSil(img,w,h,col){const k=col+w+'x'+h;if(ZAP.sil[k]&&ZAP.sil[k].src===img)return ZAP.sil[k].c;
  const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);const o=c.getContext('2d');o.drawImage(img,0,0,w,h);o.globalCompositeOperation='source-atop';o.fillStyle=col;o.fillRect(0,0,w,h);ZAP.sil[k]={src:img,c};return c}
function zapT(){return ZAP.freeze!=null?ZAP.freeze:(performance.now()-ZAP.t0)/1000}
function zapOnce(k,f){if(!ZAP.sfxDone[k]){ZAP.sfxDone[k]=1;try{f()}catch(e){}}}
function zapNoise(d,v){if(!ac)return;const n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=(Math.random()*2-1)*(1-i/c.length);n.buffer=b;const g=ac.createGain();g.gain.value=v;n.connect(g).connect(ac.destination);n.start()}
function zapDraw(){
  const t=zapT(),B=ZAP.box||{x:100,y:340,w:110,h:225,img:IMG[charMood]};
  const cx=B.x+B.w/2,cy=B.y+B.h*.42,feet=B.y+B.h;
  // 夜鴞位置：從右上飛進來，停在畫面上方
  const fly=Math.min(1,t/.6),e=1-Math.pow(1-fly,3);
  const ox=W+120-(W+120-(W*.6))*e,oy=-60+(215+60)*e+Math.sin(t*5)*4;
  const owl=IMG.owlFull||IMG.owl,oh=IMG.owlFull?210:150,ow=owl&&owl.width?owl.width*oh/owl.height:120;
  const eyeX=IMG.owlFull?ox+ow*.08:ox,eyeY=IMG.owlFull?oy-oh*.38:oy-oh*.18;   // 光束從瓷面具的眼睛射出
  ctx.save();
  // 全畫面變暗
  ctx.fillStyle=`rgba(10,0,25,${Math.min(.45,t*.8)})`;ctx.fillRect(0,0,W,H);
  if(owl&&owl.width){ctx.save();ctx.shadowColor='rgba(160,90,255,.9)';ctx.shadowBlur=25;ctx.drawImage(owl,ox-ow/2,oy-oh/2,ow,oh);ctx.restore()}
  if(t>.5&&t<2.9){ctx.font='bold 17px "PingFang TC","Noto Sans TC",sans-serif';const tx=/(?:^|[#&])gw=1(?:&|$)/.test(location.hash)?'時間到。格式化吧，格物者！':'時間到。再見了，小學徒！',tw=ctx.measureText(tx).width,bx=ox+ow/2+6,by=oy-oh*.42;
    ctx.fillStyle='rgba(22,16,38,.94)';ctx.strokeStyle='#9d6bff';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect?ctx.roundRect(bx,by,tw+26,36,12):ctx.rect(bx,by,tw+26,36);ctx.fill();ctx.stroke();
    ctx.fillStyle='#e9ddff';ctx.fillText(tx,bx+13,by+24)}
  // 1) 蓄能 0.6–1.0
  if(t>.55&&t<1.05){zapOnce('charge',()=>tone(200,.5,'sawtooth',.12,0,1600));
    const k=(t-.55)/.5,r=6+22*k;ctx.globalCompositeOperation='lighter';
    const g=ctx.createRadialGradient(eyeX,eyeY,0,eyeX,eyeY,r*2);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.3,'rgba(200,140,255,.9)');g.addColorStop(1,'rgba(120,40,255,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(eyeX,eyeY,r*2,0,7);ctx.fill();
    for(let i=0;i<6;i++){const a=Math.random()*7,d=40*(1-k)+10;ctx.strokeStyle='rgba(210,170,255,.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(eyeX+Math.cos(a)*d*2,eyeY+Math.sin(a)*d*2);ctx.lineTo(eyeX+Math.cos(a)*d,eyeY+Math.sin(a)*d);ctx.stroke()}
    ctx.globalCompositeOperation='source-over'}
  // 2) 發射 1.0–1.55
  if(t>=1.0&&t<1.6){zapOnce('fire',()=>{tone(1400,.55,'sawtooth',.16,0,90);zapNoise(.6,.35);shake=18});
    const k=t<1.1?(t-1)/.1:1,tx=eyeX+(cx-eyeX)*k,ty=eyeY+(cy-eyeY)*k,wob=Math.sin(t*80)*3;
    ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    [[34,'rgba(120,40,255,.25)'],[18,'rgba(170,90,255,.6)'],[8,'rgba(230,200,255,.95)'],[3,'#fff']].forEach(([w,c])=>{ctx.strokeStyle=c;ctx.lineWidth=w+wob;ctx.beginPath();ctx.moveTo(eyeX,eyeY);ctx.lineTo(tx,ty);ctx.stroke()});
    if(k>=1){const g=ctx.createRadialGradient(cx,cy,0,cx,cy,90);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(210,160,255,.8)');g.addColorStop(1,'rgba(120,40,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,90,0,7);ctx.fill()}
    ctx.globalCompositeOperation='source-over';
    if(t>1.08&&t<1.2){ctx.fillStyle=`rgba(255,255,255,${.7*(1-(t-1.08)/.12)})`;ctx.fillRect(0,0,W,H)}}
  // 角色：1.1–1.25 發白閃爍；1.25–2.05 焦黑剪影冒煙；2.05 起碎成灰
  if(t>=1.1&&t<2.05&&B.img){
    const jit=t<1.6?(Math.random()-.5)*6:0;
    if(t<1.25)ctx.drawImage(zapSil(B.img,B.w,B.h,'#ffffff'),B.x+jit,B.y);
    else{const a=Math.max(0,1-(t-1.25)/.8);ctx.save();ctx.shadowColor=`rgba(255,120,30,${a})`;ctx.shadowBlur=18*a;ctx.drawImage(zapSil(B.img,B.w,B.h,'#15110f'),B.x+jit,B.y);ctx.restore()}
    // 頭頂冒煙、眼睛眨兩下（卡通）
    if(t>1.3&&Math.random()<.5)ZAP.smoke.push({x:cx+(Math.random()-.5)*B.w*.5,y:B.y+B.h*.15,vx:(Math.random()-.5)*15,vy:-30-Math.random()*30,r:6+Math.random()*6,life:1.2});
    if(t>1.45&&t<1.95){const blink=((t-1.45)%.25)<.06;if(!blink){ctx.fillStyle='#fff';[-.09,.09].forEach(dx=>{ctx.beginPath();ctx.arc(cx+dx*B.w,B.y+B.h*.17,3.2,0,7);ctx.fill()})}}
  }
  if(t>=2.05&&!ZAP.parts.length&&B.img){zapOnce('crumble',()=>{zapNoise(.5,.18);tone(90,.4,'sine',.3)});
    for(let i=0;i<160;i++){const py=B.y+B.h*(.05+.9*Math.random());ZAP.parts.push({x:B.x+B.w*(.25+.5*Math.random()),y:py,vx:(Math.random()-.5)*40,vy:-Math.random()*20,s:2+Math.random()*4,c:Math.random()<.15?'#5a3a2a':'#1a1614',rest:false})}}
  // 灰堆
  if(t>=2.05){const k=Math.min(1,(t-2.05)/.6);ctx.fillStyle='#1e1a18';ctx.beginPath();ctx.ellipse(cx,feet-2,B.w*.32*k+2,14*k+1,0,Math.PI,0);ctx.fill();
    // 護目鏡掉在灰堆上
    if(k>=1){ctx.strokeStyle='#b88f45';ctx.lineWidth=2.5;[-9,9].forEach(dx=>{ctx.beginPath();ctx.arc(cx+dx,feet-16,6,0,7);ctx.stroke()});ctx.beginPath();ctx.moveTo(cx-3,feet-16);ctx.lineTo(cx+3,feet-16);ctx.stroke()}}
  const dt=1/60;
  ZAP.parts.forEach(p=>{if(!p.rest){p.vy+=500*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y>feet-4-Math.random()*10){p.y=feet-3-Math.random()*8;p.rest=true}}ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,p.s,p.s)});
  ZAP.smoke=ZAP.smoke.filter(s=>(s.life-=dt)>0);ZAP.smoke.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;s.r+=10*dt;ctx.fillStyle=`rgba(90,85,90,${.5*s.life})`;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill()});
  if(t>2.1&&t<2.6&&Math.random()<.6)ZAP.smoke.push({x:cx+(Math.random()-.5)*B.w*.4,y:feet-10,vx:(Math.random()-.5)*10,vy:-25,r:5,life:1});
  ctx.restore();
  if(t>=ZAP_DUR&&ZAP.after){const f=ZAP.after;ZAP.after=null;f()}
}
/* ===== /ZAPFX ===== */
