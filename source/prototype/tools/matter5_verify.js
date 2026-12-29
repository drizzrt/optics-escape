// 物質域第5關 題庫驗證：node tools/matter5_verify.js
// 檢查：(1) 每題化學式＝電荷算出的最簡整數比且與題庫寫法相同 (2) 名稱唯一（任兩種離子組合不會同名）
// (3) 每題至少一種夜鴞錯式，錯式都不等於正解且放得進熔鑄台 (4) 隨機抽 2000 局：離子盤一定含正解、正解唯一（盤上其他組合拼不出同名化合物）
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../src/matter5.body.html','utf8');
const a=src.indexOf('const IONS='),b=src.indexOf('/*__ASSETS__*/');
const c1=src.indexOf('/* ========== 化學'),c2=src.indexOf('/* ========== 場景座標');
let code=src.slice(a,b)+src.slice(c1,c2).replace("$('owlImg')","//")+
 `\nconst rnd=a=>a[Math.floor(Math.random()*a.length)];function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}\n`;
const ms=src.indexOf('function makeTray'),me=src.indexOf('function nextQuestion');code+=src.slice(ms,me);
code+='\nmodule.exports={IONS,BANK,POOL,ratioOf,fStr,cName,owlErrors,makeTray,isCat,CAP};';
const m={exports:{}};new Function('module','console',code)(m,console);const X=m.exports;
let bad=0,log=[];
const tot=Object.values(X.BANK).reduce((s,x)=>s+x.length,0),ok=Object.values(X.POOL).reduce((s,x)=>s+x.length,0);
log.push(`題庫 ${tot} 題，通過自我檢查 ${ok} 題（A ${X.POOL.A.length}、B ${X.POOL.B.length}、C ${X.POOL.C.length}）`);if(tot!==ok)bad++;
// 名稱唯一
const names={};const K=Object.keys(X.IONS);
for(const c of K)if(X.isCat(c))for(const an of K)if(!X.isCat(an)){const n=X.cName(c,an);if(!n)continue;(names[n]=names[n]||[]).push(c+'+'+an)}
const dup=Object.entries(names).filter(([n,l])=>l.length>1);if(dup.length){bad++;log.push('同名：'+JSON.stringify(dup))}else log.push(`全部 ${Object.keys(names).length} 種陽陰組合名稱互不相同`);
// 每題
for(const s in X.POOL)for(const [c,an,f] of X.POOL[s]){
  const [n,mm]=X.ratioOf(c,an);const g=(x,y)=>y?g(y,x%y):x;if(g(n,mm)!==1||n*X.IONS[c].q!==mm*-X.IONS[an].q){bad++;log.push('非最簡/不中性 '+f)}
  if(n*X.IONS[c].q>X.CAP){bad++;log.push('超過熔鑄台 '+f)}
  const E=X.owlErrors(c,an);if(!E.length){bad++;log.push('沒有夜鴞錯式 '+f)}
  for(const e of E){const ef=X.fStr(e.c,e.n,e.a,e.m);if(ef===f||e.n*X.IONS[e.c].q>X.CAP||e.m*-X.IONS[e.a].q>X.CAP){bad++;log.push('錯式不合法 '+f+' '+ef)}}
  log.push(`${s} ${f.padEnd(10)} ${X.cName(c,an).padEnd(6,'　')} 夜鴞錯式：${E.map(e=>X.fStr(e.c,e.n,e.a,e.m)+'('+e.why+')').join(' ')}`);
}
// 隨機局
let runs=0;for(let r=0;r<2000;r++){for(const s in X.POOL){const [c,an]=X.POOL[s][Math.floor(Math.random()*X.POOL[s].length)];
  const E=X.owlErrors(c,an),e=E[Math.floor(Math.random()*E.length)],tray=X.makeTray(c,an,Math.random()<.5?[e.c,e.a]:null);
  if(!tray.includes(c)||!tray.includes(an)||tray.length!==6||new Set(tray).size!==6){bad++;log.push('盤錯 '+tray);break}
  const target=X.cName(c,an);for(const x of tray)for(const y of tray)if(X.isCat(x)&&!X.isCat(y)&&!(x===c&&y===an)&&X.cName(x,y)===target){bad++;log.push('盤上有同名 '+x+y)}
  runs++}}
log.push(`隨機抽題 ${runs} 次（每次產生離子盤＋夜鴞錯式）：${bad?'有錯':'全部正確'}`);
console.log(log.join('\n'));process.exit(bad?1:0);
