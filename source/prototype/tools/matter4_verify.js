// 驗證物質域第4關題庫：node prototype/tools/matter4_verify.js
// 1) 每一種鎖孔組合（5 陽 × 3 陰）× 每一種幫手組合 × 每一種干擾原子 都用 BFS 解得開；
// 2) makeBench 隨機 20000 局全部解得開，8 種離子都出現；3) 觀念題每題 4 個選項不重複、恰好一個正解（第一個）。
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../src/matter4.body.html'),'utf8');
const code=src.slice(src.indexOf('/*__LOGIC__*/'),src.indexOf('/*__/LOGIC__*/'));
const L=new Function(code+';return {ELEM,CATIONS,ANIONS,ALL_EL,QUIZ_EXTRA,helperOptions,makeBench,solveBench,quizFor,ionStr,shellsOf,loE,hiE};')();
let combos=0,fail=[];
for(const ca of L.CATIONS)for(const an of L.ANIONS)for(const h of L.helperOptions(ca,an)){
  const fills=h.length===2?[[]]:h.length===1?L.ALL_EL.map(x=>[x]):L.ALL_EL.flatMap(x=>L.ALL_EL.map(y=>[x,y]));
  for(const f of fills){const els=[ca,an,...h,...f];combos++;if(!L.solveBench(els,ca,an))fail.push(els.join(' '));}
  // 幫手真的必要：拿掉幫手（只留兩把鑰匙）時，差額不為 0 就解不開
  if(h.length&&L.solveBench([ca,an],ca,an))fail.push('helper-unneeded '+ca+an);
}
console.log('組合',combos,'無解',fail.length,fail.slice(0,5));
let st=0;for(const ca of L.CATIONS)for(const an of L.ANIONS)for(const h of L.helperOptions(ca,an))for(const x of L.ALL_EL)for(const y of L.ALL_EL){const els=[ca,an,...h,x,y].slice(0,4);if(L.solveBench(els,ca,an,true))st++}
console.log('（參考）剩下的原子也能全部穩定的組合比例',st,'/',L.CATIONS.length*0+ [].concat(...L.CATIONS.map(ca=>L.ANIONS.map(an=>L.helperOptions(ca,an).length))).reduce((a,b)=>a+b,0)*64);
let R=0x9e3779b9;const rnd=()=>{R^=R<<13;R>>>=0;R^=R>>>17;R^=R<<5;R>>>=0;return R/4294967296};
const seen={};let bad=0;for(let k=0;k<20000;k++){const b=L.makeBench(rnd);seen[L.ionStr(b.ca,L.ELEM[b.ca].v)]=1;seen[L.ionStr(b.an,-L.ELEM[b.an].v)]=1;if(b.els.length!==4||!L.solveBench(b.els,b.ca,b.an))bad++}
console.log('隨機 20000 局 無解',bad,'出現的離子',Object.keys(seen).join(' '));
const qs=L.ALL_EL.map(L.quizFor).concat(L.QUIZ_EXTRA);let qbad=0;
for(const q of qs){if(q.opts.length!==4||new Set(q.opts).size!==4)qbad++;}
// 正解檢查：自動題的正解＝電荷符號正確、得失方向正確、質子數不變
for(const el of L.ALL_EL){const q=L.quizFor(el),E=L.ELEM[el],M=E.kind==='M',ion=L.ionStr(el,M?E.v:-E.v);
  const ok=q.opts.map(o=>o.startsWith(M?'失去':'得到')&&o.includes(`${E.v} 個電子`)&&o.includes(`質子仍是 ${E.Z} 個`)&&o.includes(ion));
  if(ok.filter(Boolean).length!==1||!ok[0]){qbad++;console.log('bad',el,ok)}
  console.log(' ',el,L.shellsOf(E.Z).join(','),'→',ion,L.shellsOf(M?E.Z-E.v:E.Z+E.v).join(','))}
console.log('觀念題',qs.length,'題，有問題',qbad);
process.exit(fail.length||bad||qbad?1:0);
