// 物質域第7關題庫驗證：node tools/matter7_verify.js（載入 src/matter7.bank.js＋src/matter7.chem.js）
const fs=require('fs'),vm=require('vm'),path=require('path');
const S=p=>fs.readFileSync(path.join(__dirname,'..','src',p),'utf8');
const ctx={console};vm.createContext(ctx);
vm.runInContext(S('matter7.bank.js').replace(/^const /gm,'var ')+'\n'+S('matter7.chem.js'),ctx);
let ok=0,owl=0,bad=0;const out=[];
ctx.BANK.forEach((b,i)=>{const r=ctx.checkEntry(b);
  if(!r.ok){bad++;out.push(`#${i+1} ✗ ${b.eq}：${r.err}`);return}ok++;
  const sols=ctx.allSols(r.fs,r.nl);
  let line=`#${i+1} ✓ ${b.eq}　唯一解 ${JSON.stringify(sols[0])}　左右質量 ${r.fs.slice(0,r.nl).reduce((s,f,k)=>s+r.sol[k]*ctx.massF(f),0)} ＝ ${r.fs.slice(r.nl).reduce((s,f,k)=>s+r.sol[r.nl+k]*ctx.massF(f),0)}`;
  if(b.owl){if(r.owl){owl++;line+=`　夜鴞版 ${b.owl}（改第 ${r.owl.idx+1} 個化學式 ${r.fs[r.owl.idx]}→${r.owl.fs[r.owl.idx]}，平衡 ✓）`}else{line+=`　夜鴞版 ✗ ${r.owlErr}`;bad++}}
  out.push(line)});
// 負面測試：故意錯的題目要被擋下
const neg=[{eq:'H2 + O2 -> H2O',words:'a ＋ b → c'},{eq:'4H2 + 2O2 -> 4H2O',words:'a ＋ b → c'},{eq:'2H2 + O2 -> 2H2O',words:'a ＋ b → c',owl:'H2 + O2 -> H2O3'},{eq:'2H2 + O2 -> 2H2O',words:'a ＋ b → c',owl:'H + O -> HO'},{eq:'2Xx + O2 -> 2XxO',words:'a ＋ b → c'}];
neg.forEach(b=>{const r=ctx.checkEntry(b);out.push(`負面測試 ${b.eq}${b.owl?' / owl '+b.owl:''} → ${!r.ok?'擋下：'+r.err:r.owl?'✗ 沒擋下':'owl 擋下：'+r.owlErr}`)});
out.push(`合計：${ok} 題可用（夜鴞版 ${owl} 題），不合格 ${bad}`);
console.log(out.join('\n'));
