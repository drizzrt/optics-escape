/* ===== 電磁域第2關 電路計算（純函式；build_elec2.py 內嵌進關卡，tools/elec2_verify.js 也直接載入驗證） =====
   節點＝10 個接線柱。每個元件是兩柱之間的電導，電池用諾頓等效（電流源 V/r 並聯 1/r），再加極小漏電導讓浮接的柱子有解。
   導線、合上的開關、夜鴞銅片給一個很小的電阻（只為了算出每條導線上的電流，好畫流動光點）。 */
const EC={
  POSTS:['B+','B-','S1','S2','L1','L2','A+','A-','V+','V-'],
  r:0.01,      // 電池內電阻 Ω
  Ra:0.01,     // 安培計內電阻 Ω（很小）
  Rv:1e5,      // 伏特計內電阻 Ω（很大）
  Rw:0.0005,   // 導線、開關、銅片 Ω
  FUSE:3,      // 電池組保險絲：超過 3 A 熔斷
  AMAX:1, ABURN:1.5,   // 安培計量程 1 A，超過 1.5 A 燒壞
  VMAX:10,     // 伏特計量程 10 V
  ASTEP:0.05, VSTEP:0.5
};
EC.idx=p=>EC.POSTS.indexOf(p);
/* cfg：{V,R,wires:[[p,q]...],sw:bool,jumper:bool,meters:bool}
   回傳 {v:[各柱電位], Ib:電池輸出電流(由正極流出), IL:路燈電流(L1→L2), IA:安培計(＋→−), VV:伏特計(V+−V−), wI:[每條導線 p→q 電流], short, burnA} */
EC.solve=function(cfg){
  const n=10,G=[],I=new Array(n).fill(0);for(let i=0;i<n;i++){G.push(new Array(n).fill(0));G[i][i]=1e-9}
  const add=(a,b,g)=>{a=EC.idx(a);b=EC.idx(b);if(a===b)return;G[a][a]+=g;G[b][b]+=g;G[a][b]-=g;G[b][a]-=g};
  add('B+','B-',1/EC.r);const isrc=cfg.V/EC.r;I[EC.idx('B+')]+=isrc;I[EC.idx('B-')]-=isrc;
  add('L1','L2',1/cfg.R);
  if(cfg.meters){add('A+','A-',1/EC.Ra);add('V+','V-',1/EC.Rv)}
  if(cfg.sw)add('S1','S2',1/EC.Rw);
  if(cfg.jumper)add('L1','L2',1/EC.Rw);
  for(const [p,q] of cfg.wires)add(p,q,1/EC.Rw);
  // 高斯消去
  const A=G.map((r,i)=>r.concat([I[i]]));
  for(let c=0;c<n;c++){let piv=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[piv][c]))piv=r;[A[c],A[piv]]=[A[piv],A[c]];
    for(let r=0;r<n;r++){if(r===c)continue;const f=A[r][c]/A[c][c];if(f)for(let k=c;k<=n;k++)A[r][k]-=f*A[c][k]}}
  const v=A.map((r,i)=>r[n]/r[i]),V=p=>v[EC.idx(p)];
  const Ib=(cfg.V-(V('B+')-V('B-')))/EC.r,IL=(V('L1')-V('L2'))/cfg.R;
  const IA=cfg.meters?(V('A+')-V('A-'))/EC.Ra:0,VV=cfg.meters?V('V+')-V('V-'):0;
  const wI=cfg.wires.map(([p,q])=>(V(p)-V(q))/EC.Rw);
  return {v,Ib,IL,IA,VV,wI,short:Ib>EC.FUSE,burnA:cfg.meters&&Math.abs(IA)>EC.ABURN};
};
/* 只看「理想接通」（導線、合上的開關、銅片）的節點分組，用來判斷伏特計是不是直接並聯在路燈兩端 */
EC.groups=function(cfg){
  const par=EC.POSTS.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i])),u=(a,b)=>{a=f(EC.idx(a));b=f(EC.idx(b));if(a!==b)par[a]=b};
  for(const [p,q] of cfg.wires)u(p,q);if(cfg.sw)u('S1','S2');if(cfg.jumper)u('L1','L2');
  return p=>f(EC.idx(p));
};
/* 關卡判定 */
EC.check=function(cfg){
  const s=EC.solve(cfg),I0=cfg.V/cfg.R;
  const lit=!s.short&&!s.burnA&&Math.abs(s.IL)>=0.9*I0;
  let swCtrl=false;if(lit){const o=EC.solve(Object.assign({},cfg,{sw:false}));swCtrl=Math.abs(o.IL)<0.05*I0}
  let swOpenWouldLight=false;if(!cfg.sw&&!lit){const c=EC.solve(Object.assign({},cfg,{sw:true}));swOpenWouldLight=!c.short&&!c.burnA&&Math.abs(c.IL)>=0.9*I0}
  const ammOK=!!cfg.meters&&lit&&s.IA>0&&Math.abs(s.IA-Math.abs(s.IL))<0.01*Math.abs(s.IL);
  let voltOK=false;
  if(cfg.meters&&lit){const g=EC.groups(cfg),hi=s.IL>0?'L1':'L2',lo=hi==='L1'?'L2':'L1';voltOK=g('V+')===g(hi)&&g('V-')===g(lo)&&s.VV>0}
  return {s,lit,swCtrl,swOpenWouldLight,ammOK,voltOK,phaseA:lit&&swCtrl&&!cfg.jumper,phaseB:lit&&swCtrl&&ammOK&&voltOK};
};
/* 電表讀數（指針停在哪；控制箱要的「讀數」＝四捨五入到最近的小格） */
EC.readA=I=>Math.round(I/EC.ASTEP)*EC.ASTEP;
EC.readV=V=>Math.round(V/EC.VSTEP)*EC.VSTEP;
/* 本局參數：電池 3 或 4 節（4.5 V／6 V），路燈燈絲電阻讓電流剛好落在安培計的小格上（0.25–0.9 A） */
EC.CANDS=(function(){const out=[];
  for(const N of [3,4])for(const R of [5,6,7.5,8,9,10,12,15,18,20,24]){const V=1.5*N,I=V/R,k=I/EC.ASTEP;
    if(I<0.25-1e-9||I>0.9+1e-9)continue;if(Math.abs(k-Math.round(k))>1e-9)continue;out.push({N,V,R,I:Math.round(k)*EC.ASTEP})}
  return out})();
if(typeof module!=='undefined')module.exports=EC;
