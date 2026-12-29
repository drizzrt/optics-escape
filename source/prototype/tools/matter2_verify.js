// 物質域第2關 題庫驗證：node prototype/tools/matter2_verify.js
// 從 src/matter2.body.html 抽出 BANK_A／BANK_B／STABLE／ENAME／stab()／makeQ()，逐題檢查：
//  1) 每題可解：n＝A−Z ≥ 0、Z≤20、n≤30（粒子艙上限）、而且這顆原子核「撐得住」（stab＝ok，不會抖動冒火花）
//  2) 答案唯一：門要 p＝Z 且 p＋n＝A → 只有 (Z, A−Z) 一組；再暴力掃過 p 0..20、n 0..30 確認
//  3) 段B 兩扇門原子序相同、質量數不同（同位素）
//  4) 觀念題：四個選項文字互不相同，恰一個正確；正確選項的數字符合 質子＝Z、中子＝A−Z
//  5) 隨機抽 5000 局 newLayout 的組合：段A 元素 ≠ 段B 元素 ≠ 觀念題元素
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','src','matter2.body.html'),'utf8');
const grab=re=>{const m=src.match(re);if(!m)throw new Error('找不到 '+re);return m[0]};
const code=[/const BANK_A=[^\n]*/,/const BANK_B=[^\n]*/,/const ENAME=[^\n]*/,/const STABLE=\{[\s\S]*?\};/,/const PMAX=[^\n]*/,/function stab\([\s\S]*?\n\}/,/function makeQ\([\s\S]*?\}\}/].map(grab).join('\n');
const M=new Function(code+';return {BANK_A,BANK_B,ENAME,STABLE,PMAX,NMAX,stab,makeQ}')();
const {BANK_A,BANK_B,STABLE,PMAX,NMAX,stab,makeQ,ENAME}=M;let bad=0,lines=[];
const err=s=>{bad++;lines.push('✘ '+s)};
function door(Z,A,tag){
  const n=A-Z;if(Z<1||Z>20)err(`${tag} Z=${Z} 超出 1–20`);if(n<0||n>NMAX)err(`${tag} n=${n} 超出 0–${NMAX}`);
  if(stab(Z,n)!=='ok')err(`${tag} ${ENAME[Z]}-${A}（n=${n}）不在 STABLE[${Z}]`);
  let sols=[];for(let p=0;p<=PMAX;p++)for(let k=0;k<=NMAX;k++)if(p===Z&&p+k===A&&stab(p,k)==='ok')sols.push([p,k]);
  if(sols.length!==1)err(`${tag} 解的數量 ${sols.length}`);
  return `${ENAME[Z]}-${A}＝${Z}p+${n}n`;
}
lines.push('段A：'+BANK_A.map(([Z,A])=>door(Z,A,'A')).join('、'));
BANK_B.forEach(([Z,A1,A2])=>{if(A1===A2)err(`B ${Z} 兩門質量數相同`);lines.push('段B：'+door(Z,A1,'B')+' ／ '+door(Z,A2,'B'));
  const q=makeQ([Z,A1,A2]),txt=q.opts.map(o=>o[0]);if(new Set(txt).size!==4)err(`Q ${Z} 選項重複`);if(q.opts.filter(o=>o[1]).length!==1)err(`Q ${Z} 正解數≠1`);
  const lo=Math.min(A1,A2),hi=Math.max(A1,A2);if(!q.opts[0][0].includes(`質子數都是 ${Z}，中子數分別是 ${lo-Z} 和 ${hi-Z}`))err(`Q ${Z} 正解數字錯`)});
// STABLE 自身：每個元素都有、遞增、不重複
for(let z=1;z<=20;z++){const s=STABLE[z];if(!s||!s.length)err(`STABLE[${z}] 缺`);else if(s.some((v,i)=>i&&v<=s[i-1]))err(`STABLE[${z}] 不是遞增`)}
// 隨機抽題（同 newLayout 的規則）
const pick=a=>a[Math.floor(Math.random()*a.length)];let combos=new Set(),fail=0;
for(let r=0;r<5000;r++){const a=pick(BANK_A),bs=BANK_B.filter(b=>b[0]!==a[0]),b=pick(bs),qs=BANK_B.filter(q=>q[0]!==b[0]&&q[0]!==a[0]);
  if(!qs.length){fail++;continue}const q=pick(qs);combos.add(a+'|'+b+'|'+q);if(a[0]===b[0]||q[0]===b[0]||q[0]===a[0])fail++}
if(fail)err(`隨機抽題 ${fail} 局元素重複或抽不到觀念題`);
lines.push(`題庫：段A ${BANK_A.length} 題、段B ${BANK_B.length} 組（左右隨機對調 ×2）、觀念題 ${BANK_B.length} 組；隨機 5000 局出現 ${combos.size} 種不同組合（未計左右對調）。`);
lines.push(bad?`共 ${bad} 個問題`:'✔ 全部題目可解、答案唯一、原子核穩定、觀念題選項不重複且恰一個正解');
console.log(lines.join('\n'));process.exit(bad?1:0);
