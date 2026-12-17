// 第7關「稜鏡工坊」可解性驗證：node prototype/tools/level7_verify.js  → 印出結果並寫 prototype/level7-solvability.txt
// 用的是遊戲裡同一份光學核心與隨機佈局（src/level7.physics.js）。
// 雙稜鏡夾的狀態空間是離散的（遊戲裡 x 取整數像素、傾角取整數度），所以聚光鎖、散光鎖是「窮舉」驗證，不是抽樣：
//   x = HX0..HX1（113 種）× 傾角 -15..15°（31 種）× 上格 5 種 × 下格 5 種（空／普通玻璃尖朝上／尖朝下／重火石尖朝上／尖朝下）。
const path=require('path'),fs=require('fs');
const C=require(path.join(__dirname,'../src/level7.physics.js'));const {OPT,LK}=C;
function rng(seed){let s=seed>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const OPTS=[null,{mat:'c',up:true},{mat:'c',up:false},{mat:'f',up:true},{mat:'f',up:false}];
const lab=p=>p?(p.mat==='c'?'普通':'重火石')+(p.up?'↑':'↓'):'空';
const comboName=(ui,li)=>`上格${lab(OPTS[ui])}／下格${lab(OPTS[li])}`;
// 窮舉快取：每個夾子狀態下三條光的折線（還沒放任何鎖）
const cache=[];
for(let ui=0;ui<5;ui++)for(let li=0;li<5;li++)for(let x=OPT.HX0;x<=OPT.HX1;x++)for(let t=-OPT.TILT;t<=OPT.TILT;t++){
  const rs=C.traceBeams7({polys:C.holderPolys({x,tilt:t},{u:OPTS[ui],l:OPTS[li]}),mirrors:[],segs:[],circles:[]});
  cache.push({ui,li,x,t,pl:rs.map(r=>r.pts)});
}
// 光線第一次越過 x=X 時的 y（越過鎖的位置之前不會碰到別的東西；所以「越過時在容許範圍內」是能解開的必要條件）
function cross(pts,X){for(let i=0;i<pts.length-1;i++){const [x1,y1]=pts[i],[x2,y2]=pts[i+1];if(x1<X&&x2>=X)return y1+(y2-y1)*(X-x1)/(x2-x1)}return null}
const kind=(ui,li)=>{const u=OPTS[ui],l=OPTS[li];if(!u||!l)return '少放一個';if(u.mat!==l.mat)return '混搭（1.50 配 1.70）';
  const m=u.mat==='c'?'普通玻璃一對':'重火石一對';if(u.up&&!l.up)return m+'・底對底';if(!u.up&&l.up)return m+'・尖對尖';return m+'・同向疊放'};
const N=200,lines=[];const log=s=>{console.log(s);lines.push(s)};
const L1={},L2={},M1={},M2={};let l3ok=0,l3min=1e9,genFail=0,oneMirror=0,oneMirrorChecked=0;
for(let i=0;i<N;i++){
  const L=C.genLayout7(rng(1000+i));if(!L.sol){genFail++;continue}
  // 聚光鎖
  const ok1=new Set(),best1={};
  for(const c of cache){const ys=c.pl.map(p=>cross(p,L.Xh));const k=kind(c.ui,c.li);
    const dev=ys.some(y=>y===null)?99:Math.max(...ys.map(y=>Math.abs(y-OPT.AY)));best1[k]=Math.min(best1[k]??99,dev);
    if(dev<=LK.RH&&!ok1.has(k)){ // 用完整場景再確認一次
      const rs=C.traceBeams7(C.scene7(1,L,{x:c.x,tilt:c.t},{u:OPTS[c.ui],l:OPTS[c.li]},[]));if(C.lock1Ok(rs,L))ok1.add(k)}}
  for(const k in best1){L1[k]=(L1[k]||0)+(ok1.has(k)?1:0);M1[k]=Math.min(M1[k]??99,best1[k])}
  // 散光鎖
  const ok2=new Set(),best2={},S=C.sensors7(L);
  for(const c of cache){const ys=c.pl.map(p=>cross(p,LK.XS)).filter(y=>y!==null);const k=kind(c.ui,c.li);
    const dev=ys.length?Math.max(...S.map(sy=>Math.min(...ys.map(y=>Math.abs(y-sy))))):99;best2[k]=Math.min(best2[k]??99,dev);
    if(dev<=LK.RS&&!ok2.has(k)){const rs=C.traceBeams7(C.scene7(2,L,{x:c.x,tilt:c.t},{u:OPTS[c.ui],l:OPTS[c.li]},[]));if(C.lock2Lit(rs,L).every(Boolean))ok2.add(k)}}
  for(const k in best2){L2[k]=(L2[k]||0)+(ok2.has(k)?1:0);M2[k]=Math.min(M2[k]??99,best2[k])}
  // 繞路鎖：佈局產生器挑的那組兩面鏡解，用完整場景重追一次
  const rs=C.traceBeams7(C.scene7(3,L,{x:OPT.HX0,tilt:0},{u:null,l:null},L.sol));const st=C.lock3State(rs);
  if(st.exit&&!st.eye)l3ok++;l3min=Math.min(l3min,L.nSol);
  // 只用一面鏡子：前 10 個佈局抽樣（位置每 6 像素、角度每 2°），應該都到不了牆後的主鎖
  if(i<10){for(let x=280;x<=LK.WX-12;x+=6)for(let y=64;y<=500;y+=6)for(let a=0;a<360;a+=2){
      const r2=C.traceBeams7(C.scene7(3,L,{x:OPT.HX0,tilt:0},{u:null,l:null},[{x,y,a:a*Math.PI/180}]));oneMirrorChecked++;if(C.lock3State(r2).exit)oneMirror++}}
}
log(`第7關 稜鏡工坊　可解性驗證（${N} 個隨機佈局，種子 1000..${999+N}）`);
log(`參數：頂角 ${OPT.PA}°、稜鏡高 ${OPT.PH}、n=${OPT.N.c}/${OPT.N.f}、三條光間距 ${OPT.BS}、光具座 x=${OPT.HX0}..${OPT.HX1}、傾角 ±${OPT.TILT}°、小孔半徑 ${LK.RH}、感應器半徑 ${LK.RS}`);
log(`佈局產生失敗：${genFail}`);
log('\n【聚光鎖】三條光都要穿過小孔（窮舉所有夾子狀態）');
for(const k of Object.keys(L1).sort())log(`  ${k}：可解 ${L1[k]}/${N}　最接近時的最大偏差 ${M1[k].toFixed(2)}（容許 ${LK.RH}）`);
log('\n【散光鎖】上中下三個感應器同時亮（窮舉所有夾子狀態）');
for(const k of Object.keys(L2).sort())log(`  ${k}：可解 ${L2[k]}/${N}　最接近時離感應器中心 ${M2[k].toFixed(2)}（容許 ${LK.RS}）`);
log('\n【繞路鎖】');
log(`  兩面鏡子：產生器給的解重追後成功 ${l3ok}/${N}；每個佈局在搜尋網格裡至少有 ${l3min} 組解（避開三顆夜鴞之眼）`);
log(`  只用一面鏡子：抽樣 ${oneMirrorChecked} 種擺法，碰到主鎖 ${oneMirror} 次（主鎖比牆頂低，一次反射的直線越不過牆）`);
fs.writeFileSync(path.join(__dirname,'../level7-solvability.txt'),lines.join('\n')+'\n');
