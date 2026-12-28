// 隨機驗證 motion6：抽 N 局，段A 所有推力只有一個成功、段B 所有可湊出的配重只有一個質量成功
const {M6,m6sim,m6okA,m6okB,m6masses,m6cands}=require('../src/motion6.physics.js');
const {A,B}=m6cands();const MS=m6masses();
console.log('段A 候選',A.length,'段B 候選',B.length);
const N=+process.argv[2]||500;let bad=0;const fs=[],vs=[];
for(let i=0;i<N;i++){
  const a=A[Math.floor(Math.random()*A.length)],b=B[Math.floor(Math.random()*B.length)],g={...a,...b};
  const okF=[];for(let F=M6.FMIN;F<=M6.FMAX;F+=M6.FSTEP)if(m6okA(F,g))okF.push(F);
  const okM=MS.filter(m=>m6okB(m,g));
  // 公式核對：a=F/m、v=a·TP、到達時間
  const r=m6sim(g.Fs,g.m,g.D,g.T+1),v=g.Fs/g.m*M6.TP,xp=.5*g.Fs/g.m*M6.TP**2,tf=xp>=g.D?Math.sqrt(2*g.D*g.m/g.Fs):M6.TP+(g.D-xp)/v;
  if(Math.abs(r.vArr-Math.min(v,Math.sqrt(2*g.Fs/g.m*g.D)))>1e-6||Math.abs(r.tArr-tf)>1e-6){bad++;console.log('formula mismatch',g,r.tArr,tf)}
  if(okF.length!==1||okF[0]!==g.Fs||okM.length!==1||okM[0]!==g.mB){bad++;console.log('NOT UNIQUE',g,okF,okM)}
  fs.push(g.Fs);vs.push(g.vB);
}
console.log(`抽 ${N} 局，不合格 ${bad}；段A 推力解範圍 ${Math.min(...fs)}–${Math.max(...fs)} N；段B vB ${Math.min(...vs)}–${Math.max(...vs)} m/s`);
