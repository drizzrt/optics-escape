// 電磁域第5關（電費帳單）出題驗證：node tools/elec5_verify.js [N]
// 從 src/elec5.body.html 取出 TYPES/genLevel，獨立暴力檢查每一局：唯一解、陷阱、開場會燒斷、度數範圍。
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','src','elec5.body.html'),'utf8');
const a=src.indexOf('const TYPES='),b=src.indexOf('let G=null;');
const code=src.slice(a,b);
const V=110;const {TYPES,genLevel,eWh10}=new Function('V',code+';return {TYPES,genLevel,eWh10}')(V);
const N=+process.argv[2]||1000;let bad=0,ms=0,sizes={},Fs={},Es=[];
for(let n=0;n<N;n++){
  const t0=Date.now(),G=genLevel();ms+=Date.now()-t0;
  if(!G){bad++;console.log('gen fail');continue}
  let ok=[],trap=0;
  for(let m=1;m<64;m++){let e=0,p=0,c=0;for(let j=0;j<6;j++)if(m>>j&1){e+=Math.round(G.apps[j].P*G.apps[j].t*10);p+=G.apps[j].P;c++}
    if(c>5)continue;                                  // 6 台全插另外檢查（下面）
    if(e===G.E10){if(p/V<=G.F)ok.push(m);else trap++}}
  // 6 台全插也算一種插法（插座排 6 孔）
  {let e=0,p=0;for(const x of G.apps){e+=Math.round(x.P*x.t*10);p+=x.P}if(e===G.E10&&p/V<=G.F)ok.push(63)}
  const c=[...Array(6).keys()].filter(j=>G.sol>>j&1).length;
  const Ib=G.intro.reduce((s,j)=>s+G.apps[j].P,0)/V;
  const errs=[];
  if(ok.length!==1||ok[0]!==G.sol)errs.push('not unique '+ok);
  if(trap<1)errs.push('no trap');
  if(c<2||c>4)errs.push('size '+c);
  if(Ib<=G.F)errs.push('intro no blow');
  if(G.E10%100)errs.push('E not 0.01');
  if(G.apps.some(x=>x.P%V))errs.push('I not integer');
  if(Math.abs(G.E*10000-G.E10)>1e-6)errs.push('E mismatch');
  if(errs.length){bad++;console.log(errs.join(';'),JSON.stringify(G))}
  sizes[c]=(sizes[c]||0)+1;Fs[G.F]=(Fs[G.F]||0)+1;Es.push(G.E);
}
Es.sort((x,y)=>x-y);
console.log(`N=${N} bad=${bad} avg gen ${(ms/N).toFixed(1)} ms  solution sizes ${JSON.stringify(sizes)}  fuse ${JSON.stringify(Fs)}  E min ${Es[0]} median ${Es[Es.length>>1]} max ${Es[Es.length-1]}`);
const ex=genLevel();console.log('例：',ex.apps.map(x=>`${x.name} ${x.P}W ${x.t}h`).join('、'),`｜保險絲 ${ex.F}A 帳單 ${ex.E} 度｜解 ${ex.apps.filter((x,j)=>ex.sol>>j&1).map(x=>x.name).join('+')}｜陷阱 ${ex.apps.filter((x,j)=>ex.trap>>j&1).map(x=>x.name).join('+')}`);
process.exit(bad?1:0);
