// 電磁域第2關 可解性／唯一解驗證：node tools/elec2_verify.js
// 1) 每組參數（全部候選＋隨機 300 局）標準接法都過關、讀數四捨五入後剛好等於控制箱密碼，且常見錯誤接法都不過。
// 2) 隨機亂接 20 萬組導線：判定過關 ⇔ 結構上就是「電池、開關、路燈、安培計（＋端朝電池正極）串成一圈＋伏特計＋端接路燈高電位端、−端接低電位端」。
const EC=require('../src/elec2.circuit.js');
let fail=0;const bad=m=>{fail++;if(fail<20)console.log('FAIL',m)};
const P=EC.POSTS;
function structural(cfg){                     // 不經過數值計算，純看接法
  if(cfg.jumper||!cfg.sw||!cfg.meters)return false;
  const g=EC.groups(Object.assign({},cfg,{sw:false})),gs=EC.groups(cfg),el=[['B+','B-'],['S1','S2'],['L1','L2'],['A+','A-']];
  for(const [a,b] of el)if(g(a)===g(b))return false;
  const loopT=el.flat(),cnt={};loopT.forEach(t=>{cnt[g(t)]=(cnt[g(t)]||0)+1});
  const nodes=Object.keys(cnt);if(nodes.length!==4||nodes.some(k=>cnt[k]!==2))return false;
    // 沿著迴路走：從 B+ 出發，經過的元件順序
  let node=g('B+'),cur=el[0],seen=0,order=[];
  for(let k=0;k<3;k++){const nxt=el.find(e=>e!==cur&&(g(e[0])===node||g(e[1])===node));if(!nxt)return false;
    const enter=g(nxt[0])===node?nxt[0]:nxt[1],exit=enter===nxt[0]?nxt[1]:nxt[0];order.push(enter);node=g(exit);cur=nxt;seen++}
  if(node!==g('B-')||order.some(t=>t[0]==='B'))return false;              // 回到電池負極＝單一迴路
  if(!order.includes('A+'))return false;       // 電流（由正極流出）從安培計＋端流入
  const lEnter=order.includes('L1')?'L1':'L2',lExit=lEnter==='L1'?'L2':'L1';
  return gs('V+')===gs(lEnter)&&gs('V-')===gs(lExit);   // 合上的開關＝導線，所以伏特計跨「開關＋路燈」也等於跨路燈兩端
}
const pick=a=>a[Math.floor(Math.random()*a.length)];
// 1) 每組參數
const cases=EC.CANDS.slice();for(let i=0;i<300;i++)cases.push(pick(EC.CANDS));
const SOLS=[                                   // 兩種正確順序＋路燈反接（L2 接高電位）
  [['B+','S1'],['S2','A+'],['A-','L1'],['L2','B-'],['V+','L1'],['V-','L2']],
  [['B+','S1'],['S2','L1'],['L2','A+'],['A-','B-'],['V+','L1'],['V-','L2']],
  [['B+','A+'],['A-','S1'],['S2','L2'],['L1','B-'],['V+','L2'],['V-','L1']],
];
const WRONG={
  '安培計並聯路燈':[['B+','S1'],['S2','L1'],['L2','B-'],['A+','L1'],['A-','L2'],['V+','L1'],['V-','L2']],
  '伏特計串聯':[['B+','S1'],['S2','V+'],['V-','L1'],['L2','A+'],['A-','B-']],
  '安培計反接':[['B+','S1'],['S2','A-'],['A+','L1'],['L2','B-'],['V+','L1'],['V-','L2']],
  '伏特計反接':[['B+','S1'],['S2','A+'],['A-','L1'],['L2','B-'],['V+','L2'],['V-','L1']],
  '伏特計接電池兩端':[['B+','S1'],['S2','A+'],['A-','L1'],['L2','B-'],['V+','B+'],['V-','B-']],
  '伏特計跨路燈＋安培計':[['B+','S1'],['S2','A+'],['A-','L1'],['L2','B-'],['V+','A+'],['V-','L2']],
  '開關沒串在電路':[['B+','A+'],['A-','L1'],['L2','B-'],['V+','L1'],['V-','L2'],['S1','S2']],
  '安培計直接接電池':[['B+','A+'],['A-','B-']],
};
let readOK=0;
for(const G of cases){
  for(const w of SOLS){const c=EC.check({V:G.V,R:G.R,wires:w,sw:true,jumper:false,meters:true});
    if(!c.phaseB)bad('標準解不過 '+JSON.stringify(G)+JSON.stringify(w));
    const a=EC.readA(c.s.IA),v=EC.readV(c.s.VV);
    if(Math.abs(a-G.I)>1e-9||Math.abs(v-G.V)>1e-9)bad('讀數不等於密碼 '+JSON.stringify(G)+' '+a+' '+v);else readOK++;
    if(c.s.IA>EC.AMAX||c.s.VV>EC.VMAX)bad('超過量程');
    if(structural({wires:w,sw:true,jumper:false,meters:true})!==true)bad('結構判定不一致(標準解)');
    // 開關打開 → 路燈熄、不過
    if(EC.check({V:G.V,R:G.R,wires:w,sw:false,jumper:false,meters:true}).phaseB)bad('開關打開也過');
    // 銅片還在 → 短路
    const j=EC.check({V:G.V,R:G.R,wires:w,sw:true,jumper:true,meters:true});if(j.phaseB||!j.s.short)bad('銅片沒短路');}
  for(const k in WRONG){const c=EC.check({V:G.V,R:G.R,wires:WRONG[k],sw:true,jumper:false,meters:true});if(c.phaseB)bad('錯誤接法過關：'+k)}
  // 第一段：路燈亮＋開關控制
  const a=EC.check({V:G.V,R:G.R,wires:[['B+','S1'],['S2','L1'],['L2','B-']],sw:true,jumper:false,meters:false});if(!a.phaseA)bad('第一段標準解不過');
  const aj=EC.check({V:G.V,R:G.R,wires:[['B+','S1'],['S2','L1'],['L2','B-']],sw:true,jumper:true,meters:false});if(aj.phaseA||!aj.s.short)bad('第一段銅片沒短路');
  const ab=EC.check({V:G.V,R:G.R,wires:[['B+','L1'],['L2','B-']],sw:true,jumper:false,meters:false});if(ab.phaseA||!ab.lit)bad('繞過開關判定錯');
  const pa=EC.check({V:G.V,R:G.R,wires:WRONG['安培計並聯路燈'],sw:true,jumper:false,meters:true});if(!pa.s.burnA)bad('安培計並聯沒燒');
}
console.log('參數組數',EC.CANDS.length,'測試局數',cases.length,'讀數＝密碼',readOK+'/'+cases.length*SOLS.length);
// 2) 隨機亂接
let N=200000,pass=0,str=0,mis=0,shorts=0;
const pairs=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)pairs.push([P[i],P[j]]);
for(let t=0;t<N;t++){
  const G=pick(EC.CANDS),k=4+Math.floor(Math.random()*5),w=[];
  // 一半樣本從標準解出發做小變化（換一兩條線），一半完全亂接
  if(Math.random()<.5){const s=pick(SOLS).map(x=>x.slice());const m=1+Math.floor(Math.random()*2);for(let q=0;q<m;q++){const i=Math.floor(Math.random()*s.length);if(Math.random()<.3)s.splice(i,1);else s[i]=pick(pairs).slice()}if(Math.random()<.2)s.push(pick(pairs).slice());w.push(...s)}
  else for(let q=0;q<k;q++)w.push(pick(pairs).slice());
  const cfg={V:G.V,R:G.R,wires:w,sw:Math.random()<.9,jumper:Math.random()<.1,meters:true};
  const c=EC.check(cfg),sp=structural(cfg);if(c.s.short)shorts++;
  if(c.phaseB)pass++;if(sp)str++;if(c.phaseB!==sp){mis++;if(mis<6)console.log('不一致',c.phaseB,sp,JSON.stringify(cfg))}
}
console.log('隨機接線',N,'過關',pass,'結構正確',str,'不一致',mis,'短路',shorts);
if(mis)fail++;
console.log(fail?'有錯誤 '+fail:'全部通過');
