// 運動域第2關隨機驗證：node tools/motion2_verify.js [次數]
// 從 src/motion2.body.html 抽出 PHYS 區塊；每次隨機抽一組 (段A, 段B)，對撥桿每一格：
//   1) 公式判斷（judgeA/judgeB）  2) 固定步長模擬（h=1/120 s）算到達時刻再判斷 → 兩者必須一致
//   3) 段A、段B 都必須「剛好一格」能過，且就是 vA／avg；夜鴞陷阱 (v1+v2)/2 必須過不了
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','src','motion2.body.html'),'utf8');
const phys=src.split('/*PHYS_START*/')[1].split('/*PHYS_END*/')[0];
const P=new Function(phys+';return {DIAL,SYNC,gateOpenAt,judgeA,buildA,buildB,judgeB,simCross,stepConst,stepTwo};')();
const A=P.buildA(),B=P.buildB(),N=+process.argv[2]||500,h=1/120;
let fail=0,minGapA=9,minGapB=9;
for(let n=0;n<N;n++){
  const a=A[Math.floor(Math.random()*A.length)],b=B[Math.floor(Math.random()*B.length)];
  const okA=[],okB=[];
  for(const v of P.DIAL){
    const j=P.judgeA(a.d,a.T,v),ts=P.simCross(P.stepConst(v),a.d,h),simOk=P.gateOpenAt(ts,a.T);
    if(j.ok!==simOk||Math.abs(ts-j.t)>1e-6){fail++;console.log('A mismatch',a,v,j.t,ts)}
    if(j.ok)okA.push(v);
    // 離邊界多遠（看得出錯）
    const f=j.t-Math.floor(j.t/a.T)*a.T;if(j.t>=a.T)minGapA=Math.min(minGapA,Math.min(Math.abs(f),Math.abs(f-1),Math.abs(a.T-f)));
    const jb=P.judgeB(b,v),tr=P.simCross(P.stepTwo(b),b.D,h),tg=P.simCross(P.stepConst(v),b.D,h),simB=Math.abs(tg-tr)<=P.SYNC;
    if(jb.ok!==simB||Math.abs(tr-jb.tr)>1e-6){fail++;console.log('B mismatch',b,v,jb,tr,tg)}
    if(jb.ok)okB.push(v);else minGapB=Math.min(minGapB,Math.abs(jb.dt));
  }
  if(okA.length!==1||okA[0]!==a.vA){fail++;console.log('A not unique',a,okA)}
  if(okB.length!==1||okB[0]!==b.avg){fail++;console.log('B not unique',b,okB)}
  if(P.judgeB(b,b.mean).ok){fail++;console.log('trap passes',b)}
}
console.log(`段A 候選 ${A.length} 組、段B 候選 ${B.length} 組；隨機 ${N} 次，失敗 ${fail}`);
console.log(`段A 所有格子離開門/關門邊界最近 ${minGapA.toFixed(3)} 秒；段B 錯的格子兩車最少差 ${minGapB.toFixed(2)} 秒`);
// 全部候選也窮舉一次
let allFail=0;for(const a of A){const ok=P.DIAL.filter(v=>P.judgeA(a.d,a.T,v).ok);if(ok.length!==1)allFail++}
for(const b of B){const ok=P.DIAL.filter(v=>P.judgeB(b,v).ok);if(ok.length!==1||ok[0]!==b.avg)allFail++}
console.log('窮舉全部候選不唯一：',allFail);
process.exit(fail||allFail?1:0);
