/* ===== 化學核心（物質域第7關）：解析化學式、檢查配平、驗證題庫 =====
   build_matter7.py 把它插進關卡主程式；tools/matter7_verify.js 也直接載入它，用程式驗證整個題庫。
   需要全域的 BANK、ELEM（題庫區塊）。 */
function fTokens(f){return f.match(/[A-Z][a-z]?|\d+|\(|\)/g)||[]}
function parseF(f){                          // 'Ca(OH)2' → {Ca:1,O:2,H:2}；格式錯誤回傳 null
  if(!/^[A-Za-z0-9()]+$/.test(f))return null;
  const st=[{}];let last=null;const top=()=>st[st.length-1];
  const commit=n=>{if(last==null)return;if(typeof last==='string')top()[last]=(top()[last]||0)+n;else for(const k in last)top()[k]=(top()[k]||0)+last[k]*n;last=null};
  for(const t of fTokens(f)){
    if(t==='('){commit(1);st.push({})}
    else if(t===')'){commit(1);if(st.length<2)return null;last=st.pop()}
    else if(/^\d+$/.test(t)){if(last==null)return null;commit(+t)}
    else{commit(1);if(!ELEM[t])return null;last=t}
  }
  commit(1);return st.length===1?st[0]:null;
}
function massF(f){const c=parseF(f);let m=0;for(const e in c)m+=ELEM[e].m*c[e];return Math.round(m*10)/10}
function splitEq(eq){                         // '2H2 + O2 -> 2H2O' → {sp:[{c,f}], nl}
  const s=eq.split('->');if(s.length!==2)return null;
  const side=x=>x.split('+').map(t=>{const m=t.trim().match(/^(\d*)\s*([A-Za-z0-9()]+)$/);return m?{c:m[1]?+m[1]:1,f:m[2]}:null});
  const L=side(s[0]),Rr=side(s[1]);if(L.includes(null)||Rr.includes(null))return null;
  return {sp:L.concat(Rr),nl:L.length};
}
function gcdA(a){const g=(x,y)=>y?g(y,x%y):x;return a.reduce((x,y)=>g(x,y))}
function elemList(fs){const out=[];fs.forEach(f=>{for(const e in parseF(f))if(!out.includes(e))out.push(e)});return out}
function sideCount(fs,nl,co){                 // 每種元素 [左邊原子數, 右邊原子數]
  const res={};elemList(fs).forEach(e=>res[e]=[0,0]);
  fs.forEach((f,i)=>{const c=parseF(f);for(const e in c)res[e][i<nl?0:1]+=c[e]*co[i]});return res;
}
function isBal(fs,nl,co){const s=sideCount(fs,nl,co);return Object.keys(s).every(e=>s[e][0]===s[e][1])}
function allSols(fs,nl,M=6){                  // 係數 1–M 之內所有最簡整數比的解
  const n=fs.length,out=[],co=new Array(n).fill(1);
  (function rec(i){if(i===n){if(gcdA(co)===1&&isBal(fs,nl,co))out.push(co.slice());return}for(let c=1;c<=M;c++){co[i]=c;rec(i+1)}})(0);
  return out;
}
const stripSub=f=>f.replace(/\d+/g,'');
function checkEntry(b){                       // 驗證一題；回傳 {ok, err, sp, nl, sol, names, words, owl}
  const r={ok:false,err:''};const p=splitEq(b.eq||'');if(!p){r.err='反應式格式錯誤';return r}
  const fs=p.sp.map(s=>s.f),co=p.sp.map(s=>s.c);
  if(fs.some(f=>!parseF(f))){r.err='化學式無法解析或有未登錄的元素';return r}
  if(!isBal(fs,p.nl,co)){r.err='沒有配平';return r}
  if(gcdA(co)!==1){r.err='係數不是最簡整數比';return r}
  if(co.some(c=>c>6)){r.err='係數超過 6';return r}
  const sols=allSols(fs,p.nl);if(sols.length!==1){r.err='係數 1–6 之內有 '+sols.length+' 組解';return r}
  const names=(b.words||'').split(/[＋→]/).map(s=>s.trim());
  if(names.length!==fs.length){r.err='words 的物質數和反應式不一樣';return r}
  Object.assign(r,{ok:true,fs,nl:p.nl,sol:co,names,words:b.words,owl:null});
  if(b.owl){
    const q=splitEq(b.owl);let why='';
    if(!q||q.nl!==p.nl||q.sp.length!==fs.length)why='物質數不同';
    else{const of=q.sp.map(s=>s.f),diff=of.map((f,i)=>f!==fs[i]?i:-1).filter(i=>i>=0);
      if(diff.length!==1)why='要剛好改一個化學式';
      else if(stripSub(of[diff[0]])!==stripSub(fs[diff[0]]))why='只能改下標（元素不能換）';
      else if(!parseF(of[diff[0]]))why='改過的化學式無法解析';
      else if(!isBal(of,q.nl,q.sp.map(s=>s.c)))why='改過之後沒有平衡';
      else r.owl={fs:of,co:q.sp.map(s=>s.c),idx:diff[0],why:b.why||'下標被改過了！'}}
    if(why)r.owlErr=why;
  }
  return r;
}
