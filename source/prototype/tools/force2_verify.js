// 驗證 force2 題庫與關卡參數：node tools/force2_verify.js
const fs=require('fs');const s=fs.readFileSync(__dirname+'/../src/force2.body.html','utf8');
const a=s.indexOf('const rint='),b=s.indexOf('/* ==================== /題庫');eval(s.slice(a,b).replace('const BANK_Q','globalThis.BANK_Q').replace('const rint','globalThis.rint'));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const ml=s.slice(s.indexOf('function makeLayout(){'),s.indexOf('let stage=\'A\''));eval(ml.replace('function makeLayout','globalThis.makeLayout=function'));
let out=[],bad=0;
BANK_Q.forEach((f,qi)=>{let seen=new Set();for(let k=0;k<5000;k++){const q=f();const t=q.opts.map(o=>o[0]);const nOk=q.opts.filter(o=>o[1]).length;
  if(new Set(t).size!==4||nOk!==1){bad++;console.log('BAD',qi,t)}seen.add(q.text)}
  out.push(`Q${qi+1}: 5000 次，四選項皆不同且恰一正解；不同題目 ${seen.size} 種。例：${f().text}`)});
// 正解正確性檢查（重算）
for(let k=0;k<5000;k++){const q=BANK_Q[0]();const m=q.text.match(/東拉 (\d+) kgw、乙向西拉 (\d+)/);const d=+m[1]-+m[2];const ok=q.opts.find(o=>o[1])[0];if(ok!==`${Math.abs(d)} kgw，向${d>0?'東':'西'}`){bad++;console.log('Q1 wrong',q.text,ok)}}
for(let k=0;k<5000;k++){const q=BANK_Q[2]();const m=q.text.match(/(\d+) kgw 和 (\d+) kgw 兩力、向左受 (\d+)/);const n=+m[1]+ +m[2]-m[3];const ok=q.opts.find(o=>o[1])[0];if(n===0||ok!==`${Math.abs(n)} kgw，向${n>0?'右':'左'}`){bad++;console.log('Q3 wrong',q.text,ok)}}
for(let k=0;k<5000;k++){const q=BANK_Q[6]();const m=q.text.match(/向右 (\d+) kgw 和向左 F.*向右 (\d+) kgw/);const ok=q.opts.find(o=>o[1])[0];if(ok!==`${m[1]-m[2]} kgw`){bad++;console.log('Q7 wrong',q.text,ok)}}
// 關卡參數：唯一解且在範圍內
const lays=new Set();for(let k=0;k<20000;k++){const G=makeLayout();
  const chk=G.TA-G.R1===G.A&&G.A>=5&&G.A<=100&&G.A%5===0&&G.R1+G.B-G.FL===G.TB&&G.B>=5&&G.B<=100&&G.trap!==G.B&&G.R1+G.trap-G.FL!==G.TB&&G.hR!==G.hL0&&G.FC>=5&&G.FC<=100;
  if(!chk){bad++;console.log('layout bad',G)}lays.add([G.R1,G.TA,G.FL,G.TB,G.FC].join(','))}
out.push(`makeLayout: 20000 局全部有唯一解（右2 段A＝TA−R1、段B＝TB＋FL−R1；陷阱值≠答案；段C 左＝FC 且勾的高度＝右1）；不同組合 ${lays.size} 種`);
out.push(bad?`FAIL ${bad}`:'ALL OK');console.log(out.join('\n'));fs.writeFileSync(__dirname+'/../force2-solvability.txt',out.join('\n')+'\n');
