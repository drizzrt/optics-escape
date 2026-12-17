// 統計第4關各種擺法的可解比例：node tools/level4_solvability.js [版圖數=200] [步距px=10]
// 直接取 src/level4.body.html 裡 /*PHYS_BEGIN*/…/*PHYS_END*/ 的物理程式碼，確保和遊戲一致。
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../src/level4.body.html'),'utf8');
const phys=src.split('/*PHYS_BEGIN*/')[1].split('/*PHYS_END*/')[0];
const N=+process.argv[2]||200,STEP=+process.argv[3]||10;
const run=new Function(phys+`
return function(N,STEP){
  const cats={'火L_冷R':{f:'L',c:'R'},'火R_冷L':{f:'R',c:'L'},'火L_冷L(兩把都在左，火靠牆)':{f:'L',c:'L',o:'f'},'火L_冷L(兩把都在左，冷靠牆)':{f:'L',c:'L',o:'c'},'火R_冷R(兩把都在右，火靠牆)':{f:'R',c:'R',o:'f'},'火R_冷R(兩把都在右，冷靠牆)':{f:'R',c:'R',o:'c'},
    '只開火L':{f:'L',c:null},'只開火R':{f:'R',c:null},'只開冷L':{f:null,c:'L'},'只開冷R':{f:null,c:'R'}};
  const res={};for(const k in cats)res[k]={layouts:0,combos:0,hits:0,lv:{}};
  let allSolvable=0,leftCount=0,rightCount=0;
  for(let n=0;n<N;n++){
    newLayout();
    const cx=(wall.x1+wall.x2)/2,xs={L:[],R:[]};
    for(let x=RAIL_MIN;x<=RAIL_MAX;x+=STEP)if(legalX(x))xs[x<cx?'L':'R'].push(x);
    leftCount+=xs.L.length;rightCount+=xs.R.length;
    let any=false;
    for(const k in cats){const {f,c,o}=cats[k],r=res[k];let ok=false,h0=r.hits,c0=r.combos;
      const fxs=f?xs[f]:[null],cxs=c?xs[c]:[null],fls=f?[1,2,3]:[0],cls=c?[1,2,3]:[0];
      for(const fx of fxs)for(const ccx of cxs){
        if(fx!==null&&ccx!==null&&Math.abs(fx-ccx)<SEP)continue;
        if(o){const fNear=Math.abs(fx-cx)<Math.abs(ccx-cx);if((o==='f')!==fNear)continue}
        for(const fl of fls)for(const cl of cls){
          fire.x=fx??-9999;fire.lv=fl;cold.x=ccx??-9999;cold.lv=cl;r.combos++;
          if(trace()){r.hits++;ok=true;const key='火'+LVN[fl]+'/冷'+LVN[cl];r.lv[key]=(r.lv[key]||0)+1}
        }}
      if(ok){r.layouts++;any=true}const fr=(r.hits-h0)/(r.combos-c0);r.min=Math.min(r.min??1,fr);
    }
    if(any)allSolvable++;
  }
  return {res,allSolvable,avgLeft:leftCount/N,avgRight:rightCount/N};
}`)();
const t0=Date.now(),{res,allSolvable,avgLeft,avgRight}=run(N,STEP);
console.log(`隨機版圖 ${N} 個，槍的位置每 ${STEP}px 取一點（牆左平均 ${avgLeft.toFixed(1)} 點、牆右平均 ${avgRight.toFixed(1)} 點），強度 小/中/大，耗時 ${(Date.now()-t0)/1000}s`);
console.log('擺法\t有解的版圖\t所有組合中打中感光鎖的比例\t打中時的強度分布');
for(const k in res){const r=res[k];
  console.log(`${k}\t${r.layouts}/${N} (${(100*r.layouts/N).toFixed(1)}%)\t${r.hits}/${r.combos} (${(100*r.hits/r.combos).toFixed(2)}%)\t${JSON.stringify(r.lv)}	單一版圖最低命中比例 ${(100*r.min).toFixed(2)}%`)}
console.log(`至少有一種擺法可解的版圖：${allSolvable}/${N}`);
