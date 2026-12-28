// 機械域第5關 隨機參數驗證：node tools/mech5_verify.js [次數]
// 從 src/mech5.body.html 抽出參數產生器，隨機抽 N 局，逐塊木板／逐根螺桿用物理重算，檢查「剛好一個解」與畫面範圍。
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../src/mech5.body.html','utf8');
const code=src.slice(src.indexOf('const LSET='),src.indexOf('let G=null,SC=133;'))+src.slice(src.indexOf('const pick='),src.indexOf('/* ========== 狀態'));
const M=new Function(code+';return {CAND_A,CAND_B,makeG,okPlanks,okScrews,runOf};')();
const N=+process.argv[2]||500;let bad=0;const seen=new Set();
const FLOOR=522,XE=690,DOORH=188,KD=2.2;
for(let n=0;n<N;n++){const g=M.makeG();seen.add(JSON.stringify(g));
  // 段A：獨立重算
  const A=g.P.map(L=>({L,F:g.Wc*g.h/L,run:Math.sqrt(L*L-g.h*g.h)}));
  const okA=A.map((p,i)=>i).filter(i=>A[i].F<=g.S+1e-9&&A[i].run<=g.X+1e-9);
  const B=g.pit.map(p=>({p,F:g.Wd*p/g.C,max:g.K*p}));
  const okB=B.map((p,i)=>i).filter(i=>B[i].F<=g.S+1e-9&&B[i].max>=g.Hd-1e-9);
  const e=[];
  if(okA.length!==1||okA[0]!==g.k)e.push('A不唯一 '+okA);
  if(okB.length!==1||okB[0]!==g.kb)e.push('B不唯一 '+okB);
  if(M.okPlanks(g).join()!==okA.join()||M.okScrews(g).join()!==okB.join())e.push('遊戲判定和重算不同');
  // 兩種失敗都要出現（短的推不動、長的撞牆；細的升不夠、粗的轉不動）
  if(!(g.k>0&&g.k<3&&g.kb>0&&g.kb<3))e.push('解在邊上');
  // 功不變：正解 F×L＝W×h；F×(圈數×C)＝Wd×Hd
  const Fa=A[g.k].F,Fb=B[g.kb].F,n2=g.Hd/g.pit[g.kb];
  if(Math.abs(Fa*g.P[g.k]-g.Wc*g.h)>1e-9||Math.abs(Fb*n2*g.C-g.Wd*g.Hd)>1e-6)e.push('功不相等');
  if(Math.abs(n2-Math.round(n2))>1e-9||n2<3||n2>g.K)e.push('圈數不是整數或超出');
  if(Math.abs(Fa-g.S)>1e-9)e.push('正解推力不等於上限');
  // 邊界餘量
  if(A[g.k-1].F<g.S+1-1e-9)e.push('短板推力太接近');
  if(A[g.k+1].run<g.X+.1-1e-9||A[g.k].run>g.X-.1+1e-9)e.push('水平長太接近');
  if(B[g.kb+1].F<g.S+1-1e-9)e.push('粗螺桿推力太接近');
  if(B[g.kb-1].max>g.Hd-2+1e-9)e.push('細螺桿高度太接近');
  // 畫面
  const SC=Math.min(150,600/g.X,210/g.h),yT=FLOOR-g.h*SC,xw=XE-g.X*SC,doorTop=yT-4-DOORH,latch=yT-4-46-g.Hd*KD;
  if(xw<80)e.push('牆太左');if(doorTop<95)e.push('門太高');if(latch<doorTop+10)e.push('卡榫超出門');if(yT>412)e.push('平台太低擋到學生');
  if(e.length){bad++;if(bad<10)console.log(JSON.stringify(g),e)}
}
console.log(`段A候選 ${M.CAND_A.length} 組；段B候選 ${Object.values(M.CAND_B).reduce((s,a)=>s+a.length,0)} 組`);
console.log(`隨機 ${N} 局（不同參數 ${seen.size} 組）：失敗 ${bad} 局`);
// 全部候選窮舉
let allBad=0;for(const a of M.CAND_A){const bs=M.CAND_B[a.S];for(let j=0;j<bs.length;j+=7){const g=Object.assign({},a,bs[j]);if(M.okPlanks(g).length!==1||M.okScrews(g).length!==1)allBad++}}
console.log('窮舉（段A全部×段B每7取1）不唯一：',allBad);
