// 第7關「稜鏡工坊」可解性驗證：node prototype/tools/level7_verify.js  → 印出結果並寫 prototype/level7-solvability.txt
// 用的是遊戲裡同一份光學核心與隨機佈局（src/level7.physics.js）。
// 縮光鎖（2026-12-19 起取代聚光鎖＋散光鎖）：稜鏡夾四格（前排上/下、後排上/下），夾子只能左右滑動（整數像素 HX0..HX1）。
// 窮舉：每格 5 種（空／甲尖朝上／甲尖朝下／乙尖朝上／乙尖朝下，甲乙各最多 2 片）× 夾子每個 x 位置。
const path=require('path'),fs=require('fs');
const C=require(path.join(__dirname,'../src/level7.physics.js'));const {OPT,LK,SLOTS7}=C;
function rng(seed){let s=Math.imul(seed,2654435761)>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const OPTS=[null,{mat:'c',up:true},{mat:'c',up:false},{mat:'f',up:true},{mat:'f',up:false}];
const NAME={c:'甲',f:'乙'};
// 所有合法擺法
const PL=[];
for(const a of OPTS)for(const b of OPTS)for(const c of OPTS)for(const d of OPTS){
  const P={fu:a,fl:b,bu:c,bl:d},arr=[a,b,c,d].filter(Boolean);
  if(arr.filter(p=>p.mat==='c').length>2||arr.filter(p=>p.mat==='f').length>2)continue;PL.push(P)}
// 一邊的分類：inward＝前排底朝光軸、後排同玻璃尖朝光軸
function sideKind(P,s){const F=P['f'+s],B=P['b'+s];if(!F||!B)return 'missing';if(F.mat!==B.mat)return 'mixed';
  const fIn=s==='u'?F.up:!F.up,bOut=s==='u'?!B.up:B.up;return (fIn&&bOut)?'in:'+F.mat:'dir'}
function category(P,L){const u=sideKind(P,'u'),l=sideKind(P,'l');
  if(u==='missing'||l==='missing')return '少放（有一邊不到兩片）';
  if(u==='mixed'||l==='mixed')return '混用玻璃（同一邊前後不同玻璃）';
  if(u==='dir'||l==='dir')return '方向不對（同一邊同玻璃，但不是前聚後散）';
  const want=L.fTop?['in:f','in:c']:['in:c','in:f'];if(u===want[0]&&l===want[1])return '正解';return '甲乙放反邊（結構對，玻璃上下對調）'}
// 快取：每個 (D, 擺法, x) 的三條光終點
const cache={};
function rays(D,pi,x){const k=D+'|'+pi+'|'+x;let v=cache[k];if(!v){const rs=C.traceBeams7(C.scene7(1,null,{x,d:D},PL[pi],[]));v=cache[k]=rs.map(r=>({end:r.end,y:r.hit.y,a:C.endAngle7(r)}))}return v}
const N=200,lines=[];const log=s=>{console.log(s);lines.push(s)};
const stat={};let genFail=0,solAll=0,solAtLayoutX=0,solMaxDy=0,solMaxA=0,l3ok=0,l3min=1e9,oneMirror=0,oneMirrorChecked=0,fTopN=0;const Dn={};
for(let i=0;i<N;i++){
  const L=C.genLayout7(rng(1000+i));if(!L.sol){genFail++;continue}
  if(L.fTop)fTopN++;Dn[L.D]=(Dn[L.D]||0)+1;const S=C.sensors7(L);
  // 正解在佈局給的夾子位置（完整場景＋遊戲的判定函式）
  if(C.lock1Ok(C.traceBeams7(C.scene7(1,L,{x:L.holderX,d:L.D},C.solution7(L),[])),L))solAtLayoutX++;
  for(let pi=0;pi<PL.length;pi++){
    const cat=category(PL[pi],L);const st=stat[cat]=stat[cat]||{n:0,lit:0,layoutsLit:0,best:99};
    let anyLit=false,allX=true;
    for(let x=OPT.HX0;x<=OPT.HX1;x++){
      const R=rays(L.D,pi,x);
      // 每個感應器的「最小誤差」：位置差/容許 與 角度差/容許 取大者（≤1 才亮）
      const err=Math.max(...S.map(sy=>Math.min(...R.map(r=>r.end==='col'?Math.max(Math.abs(r.y-sy)/LK.RS,Math.abs(r.a)/LK.ANG):99))));
      st.best=Math.min(st.best,err);
      if(err<=1){
        // 用遊戲的判定函式在完整場景再確認一次
        const ok=C.lock1Ok(C.traceBeams7(C.scene7(1,L,{x,d:L.D},PL[pi],[])),L);if(ok){anyLit=true;st.lit++}else allX=false}
      else allX=false;
      if(cat==='正解')for(const sy of S){const r=R.reduce((b,r)=>Math.abs(r.y-sy)<Math.abs(b.y-sy)?r:b);solMaxDy=Math.max(solMaxDy,Math.abs(r.y-sy));solMaxA=Math.max(solMaxA,Math.abs(r.a))}
    }
    st.n++;if(anyLit)st.layoutsLit++;if(cat==='正解'&&allX)solAll++;
  }
  // 繞路鎖：佈局產生器挑的那組兩面鏡解，用完整場景重追一次
  const rs=C.traceBeams7(C.scene7(3,L,{x:OPT.HX0,d:L.D},C.EMPTY7,L.sol));const st3=C.lock3State(rs);
  if(st3.exit&&!st3.eye)l3ok++;l3min=Math.min(l3min,L.nSol);
  if(i<3){for(let x=280;x<=LK.WX-12;x+=6)for(let y=64;y<=500;y+=6)for(let a=0;a<360;a+=2){
      const r2=C.traceBeams7(C.scene7(3,L,{x:OPT.HX0,d:L.D},C.EMPTY7,[{x,y,a:a*Math.PI/180}]));oneMirrorChecked++;if(C.lock3State(r2).exit)oneMirror++}}
}
log(`第7關 稜鏡工坊　可解性驗證（${N} 個隨機佈局，種子 1000..${999+N}）`);
log(`參數：頂角 ${OPT.PA}°、稜鏡高 ${OPT.PH}、甲 n=${OPT.N.c}（光速 20 萬 km/s）/ 乙 n=${OPT.N.f}（光速約 17.6 萬 km/s）、三條光間距 ${OPT.BS}、`);
log(`　　　前後排中心距 D=${OPT.D0}..${OPT.D1}（本次分布 ${JSON.stringify(Dn)}）、夾子 x=${OPT.HX0}..${OPT.HX1}（不能傾斜）、感應器容許 ±${LK.RS} px 且光要幾乎水平（±${LK.ANG}°）`);
log(`佈局產生失敗：${genFail}；乙玻璃那一邊在上方的佈局 ${fTopN}/${N}`);
log('\n【縮光鎖】三個感應器同時亮（窮舉 '+PL.length+' 種擺法 × '+(OPT.HX1-OPT.HX0+1)+' 個夾子位置）');
log(`  正解在佈局給的夾子位置：全亮 ${solAtLayoutX}/${N}`);
log(`  正解在夾子每一個位置都全亮的佈局：${solAll}/${N}（最大落點誤差 ${solMaxDy.toFixed(3)} px、最大角度 ${solMaxA.toFixed(4)}°）`);
for(const k of ['正解','甲乙放反邊（結構對，玻璃上下對調）','混用玻璃（同一邊前後不同玻璃）','方向不對（同一邊同玻璃，但不是前聚後散）','少放（有一邊不到兩片）']){const st=stat[k];if(!st)continue;
  log(`  ${k}：擺法×佈局 ${st.n} 組，有任何位置全亮的 ${st.layoutsLit} 組；最接近時的誤差倍數 ${st.best.toFixed(2)}（≤1 才算亮）`)}
log('\n【繞路鎖】');
log(`  兩面鏡子：產生器給的解重追後成功 ${l3ok}/${N}；每個佈局在搜尋網格裡至少有 ${l3min} 組解（避開三顆夜鴞之眼）`);
log(`  只用一面鏡子：抽樣 ${oneMirrorChecked} 種擺法，碰到主鎖 ${oneMirror} 次（主鎖比牆頂低，一次反射的直線越不過牆）`);
fs.writeFileSync(path.join(__dirname,'../level7-solvability.txt'),lines.join('\n')+'\n');
