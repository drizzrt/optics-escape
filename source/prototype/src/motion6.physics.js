/* ===== motion6 物理（冰面推箱，F＝ma）：關卡與 tools/motion6_verify.js 共用 =====
   冰面忽略摩擦與空氣阻力。蒸汽推車用固定推力 F 推 TP 秒後煞車脫離，箱子之後等速滑行（第一定律）。
   a＝F/m（推的時候），v＝a·t；推完 v＝a·TP。位移＝v-t 圖下面積。
   模擬：固定時間步長 DT，每步加速度不變 → 用 x+=v·dt+½a·dt²、v+=a·dt（等加速度公式，和公式算的完全一致）；
   碰到擋板那一步再解二次方程求準確的到達時間與速度。 */
const M6={TP:2,DT:0.01,FMIN:10,FMAX:300,FSTEP:10,M0:10,BLK:[5,5,10,10,20,20],TOLV:0.03};
function m6sim(F,m,D,tEnd){
  const a=F/m,dt=M6.DT,NP=Math.round(M6.TP/dt),N=Math.ceil(tEnd/dt);
  let x=0,v=0;const T=[0],X=[0],V=[0];let tArr=null,vArr=null;
  for(let i=0;i<N;i++){
    const ac=i<NP?a:0,t=i*dt;
    const nx=x+v*dt+.5*ac*dt*dt,nv=v+ac*dt;
    if(nx>=D-1e-12){                            // 這一步裡碰到擋板：½ac·s²＋v·s＝D−x
      const r=D-x;let s;if(ac>0){s=(-v+Math.sqrt(v*v+2*ac*r))/ac}else s=v>0?r/v:dt;
      tArr=t+s;vArr=v+ac*s;T.push(tArr);X.push(D);V.push(vArr);break}
    x=nx;v=nv;T.push((i+1)*dt);X.push(x);V.push(v);
  }
  return {T,X,V,tArr,vArr,a};
}
/* 段A：已知箱子質量 m，選推力 F。要在 T 秒內到擋板（升降台 T 秒準時升起），而且到達速度 ≤ vmax（太快撞碎）。 */
function m6okA(F,g){const r=m6sim(F,g.m,g.D,g.T+.5);return r.tArr!=null&&r.tArr<=g.T+1e-9&&r.vArr<=g.vmax+1e-9}
/* 段B：推力被凍住在 FB，選配重（空箱 M0＋砝碼），到達速度要剛好 vB（±TOLV），速度鎖才轉得開。 */
function m6okB(m,g){const r=m6sim(g.FB,m,g.D,60);return r.vArr!=null&&Math.abs(r.vArr-g.vB)<M6.TOLV}
function m6masses(){const s=new Set();const B=M6.BLK;for(let k=0;k<64;k++){let t=M6.M0;for(let j=0;j<6;j++)if(k>>j&1)t+=B[j];s.add(t)}return [...s].sort((a,b)=>a-b)}
function m6cands(){
  const A=[],B=[];
  for(let m=30;m<=80;m+=10)for(let D=8;D<=20;D++)for(const T of [5,6,7,8,9]){
    const ok=[];for(let F=M6.FMIN;F<=M6.FMAX;F+=M6.FSTEP){const r=m6sim(F,m,D,T+.5);if(r.tArr!=null&&r.tArr<=T-.15)ok.push(F)}
    if(!ok.length)continue;const Fs=ok[0];if(Fs<80||Fs>250)continue;
    const lo=m6sim(Fs-M6.FSTEP,m,D,T+2);if(lo.tArr!=null&&lo.tArr<T+.25)continue;   // 小一格的推力要明顯遲到
    const v=2*Fs/m,vn=2*(Fs+M6.FSTEP)/m;
    for(let k=10;k<100;k++){const vm=k/10;if(vm>=v+.05-1e-9&&vm<=vn-.08+1e-9)A.push({m,D,T,vmax:vm,Fs})}
  }
  const MS=m6masses();
  for(let FB=60;FB<=240;FB+=10)for(const ms of MS){if(ms<30||ms>80)continue;
    const v10=2*FB*10/ms;if(Math.abs(v10-Math.round(v10))>1e-9)continue;const vB=Math.round(v10)/10;if(vB<2||vB>6)continue;
    if(MS.some(q=>q!==ms&&Math.abs(2*FB/q-vB)<M6.TOLV+.05))continue;              // 其他配重都差很遠
    B.push({FB,mB:ms,vB})}
  return {A,B};
}
if(typeof module!=='undefined')module.exports={M6,m6sim,m6okA,m6okB,m6masses,m6cands};
/* ===== /motion6 物理 ===== */
