/* ===== 第7關 稜鏡工坊：光學核心（遊戲與驗證腳本共用；build_level7.py 會把這段插進 level7.body.html） =====
   單色雷射、二維、依司乃耳定律 n1·sinθ1 = n2·sinθ2 逐面追跡；遇全反射就照反射定律反射。
   座標：畫布 1024×571，x 向右、y 向下。
   ・三稜鏡：等腰三角形，頂角 40°、高 100（底邊約 73）。普通玻璃 n=1.50、重火石玻璃 n=1.70（真實值，沒有誇大折射率）。
     為了讓 1.50 / 1.70 的差異在畫面上看得出來，用的是 40° 頂角＋三條光間距 60（真實光學器材的光束會細很多），
     也就是把「幾何」放大，折射率本身是真的。
   ・兩個稜鏡裝在光具座上的「雙稜鏡夾」裡（上格、下格，中間留 8 的縫讓中間那條光直接通過），
     夾子可以沿光具座左右滑動、可以小角度傾斜（±15°）。這個限制是刻意的：如果稜鏡可以任意散放，
     單一個稜鏡就能把任何一條光送到任何地方，「同材質一對」就不再必要；夾在一起才像一片透鏡。 */
const OPT={
  AY:300,            // 中間那條雷射的高度（光軸）
  BS:60,             // 上下兩條雷射離光軸的距離
  EX:262,            // 雷射出光口 x
  PH:100,PA:40,      // 稜鏡高、頂角
  GAP:8,             // 夾子上下格之間的縫
  N:{c:1.50,f:1.70}, // c=普通（冕牌）玻璃，f=重火石玻璃
  HX0:600,HX1:712,   // 雙稜鏡夾中心可滑動範圍（光具座長度）
  TILT:15,           // 夾子最大傾角（度）
  CEIL:48,FLOOR:514,LEFT:8,RIGHT:1016,
  ML:36,             // 平面鏡半長
};
OPT.PB=2*OPT.PH*Math.tan(OPT.PA/2*Math.PI/180);   // 底邊長 ≈ 72.8
const D2R7=Math.PI/180;

// 稜鏡在夾子座標系（中心＝夾子中心，未傾斜）裡的三個頂點。slot:'u' 上格 / 'l' 下格；up:true 尖朝上、false 尖朝下
function prismLocal(slot,up){
  const g=OPT.GAP/2,h=OPT.PH,b=OPT.PB/2;
  if(slot==='u'){                       // 上格：佔 y<-g
    return up?[{x:-b,y:-g},{x:b,y:-g},{x:0,y:-g-h}]      // 尖朝上 → 底邊朝光軸
             :[{x:0,y:-g},{x:b,y:-g-h},{x:-b,y:-g-h}];   // 尖朝下 → 尖朝光軸
  }else{
    return up?[{x:-b,y:g+h},{x:b,y:g+h},{x:0,y:g}]            // 尖朝上 → 尖朝光軸
             :[{x:-b,y:g},{x:b,y:g},{x:0,y:g+h}];        // 尖朝下 → 底邊朝光軸
  }
}
function toWorld(pts,cx,cy,a){const c=Math.cos(a),s=Math.sin(a);return pts.map(p=>({x:cx+p.x*c-p.y*s,y:cy+p.x*s+p.y*c}))}
// holder:{x,tilt(度)}；inHolder:{u:{mat,up}|null, l:{...}|null} → 世界座標的三稜鏡多邊形
function holderPolys(holder,inHolder){
  const out=[];for(const s of ['u','l']){const p=inHolder[s];if(!p)continue;
    out.push({v:toWorld(prismLocal(s,p.up),holder.x,OPT.AY,holder.tilt*D2R7),n:OPT.N[p.mat],slot:s})}
  return out;
}
function segT7(px,py,dx,dy,a,b){const ex=b.x-a.x,ey=b.y-a.y,den=dx*ey-dy*ex;if(Math.abs(den)<1e-12)return null;
  const t=((a.x-px)*ey-(a.y-py)*ex)/den,u=((a.x-px)*dy-(a.y-py)*dx)/den;return (t>1e-7&&u>=-1e-9&&u<=1+1e-9)?{t,u}:null}
function circT7(px,py,dx,dy,cx,cy,r){const fx=px-cx,fy=py-cy,b=fx*dx+fy*dy,c=fx*fx+fy*fy-r*r,d=b*b-c;if(d<0)return null;const t=-b-Math.sqrt(d);return t>1e-6?t:null}
// 向量折射：d 入射方向（單位）、n 指向入射側的單位法線、eta=n1/n2；全反射回傳 null
function refract7(dx,dy,nx,ny,eta){const ci=-(dx*nx+dy*ny),k=1-eta*eta*(1-ci*ci);if(k<0)return null;const c=eta*ci-Math.sqrt(k);return {x:eta*dx+c*nx,y:eta*dy+c*ny}}
/* 追一條光。scene:{polys, mirrors:[{x,y,a}], segs:[{a,b,kind}], circles:[{x,y,r,kind}]}
   回傳 {pts:[[x,y]...], end:kind, hit:{x,y}, events:[...]}（events 記錄每一次在玻璃面上的折射/全反射，畫法線用） */
function traceRay7(x0,y0,dx,dy,scene){
  const pts=[[x0,y0]],events=[];let px=x0,py=y0,inside=-1,skipM=-1;
  for(let step=0;step<40;step++){
    let best=1e9,kind='wall',info=null;
    scene.polys.forEach((P,pi)=>{const v=P.v;for(let k=0;k<3;k++){const a=v[k],b=v[(k+1)%3],r=segT7(px,py,dx,dy,a,b);
      if(r&&r.t<best){best=r.t;kind='glass';info={pi,a,b}}}});
    scene.mirrors.forEach((m,mi)=>{if(mi===skipM)return;const c=Math.cos(m.a),s=Math.sin(m.a);
      const r=segT7(px,py,dx,dy,{x:m.x-c*OPT.ML,y:m.y-s*OPT.ML},{x:m.x+c*OPT.ML,y:m.y+s*OPT.ML});if(r&&r.t<best){best=r.t;kind='mirror';info={mi}}});
    if(inside<0){
      for(const S of scene.segs){const r=segT7(px,py,dx,dy,S.a,S.b);if(r&&r.t<best){best=r.t;kind=S.kind;info={S}}}
      for(const C of scene.circles){const t=circT7(px,py,dx,dy,C.x,C.y,C.r);if(t!==null&&t<best){best=t;kind=C.kind;info={C}}}
    }
    for(const t of [dx>0?(OPT.RIGHT-px)/dx:dx<0?(OPT.LEFT-px)/dx:1e9,dy>0?(OPT.FLOOR-py)/dy:dy<0?(OPT.CEIL-py)/dy:1e9])if(t>1e-7&&t<best){best=t;kind='wall';info=null}
    const hx=px+dx*best,hy=py+dy*best;pts.push([hx,hy]);
    if(kind==='glass'){
      const P=scene.polys[info.pi],ex=info.b.x-info.a.x,ey=info.b.y-info.a.y,L=Math.hypot(ex,ey);
      let nx=ey/L,ny=-ex/L;                                 // 某一側的法線
      const cxp=(P.v[0].x+P.v[1].x+P.v[2].x)/3,cyp=(P.v[0].y+P.v[1].y+P.v[2].y)/3;
      if((hx-cxp)*nx+(hy-cyp)*ny<0){nx=-nx;ny=-ny}          // 改成朝外
      const entering=(dx*nx+dy*ny)<0;
      const n1=entering?1:P.n,n2=entering?P.n:1;const fnx=entering?nx:-nx,fny=entering?ny:-ny; // 指向入射側
      const r=refract7(dx,dy,fnx,fny,n1/n2);
      const ci=-(dx*fnx+dy*fny);
      if(r){const l=Math.hypot(r.x,r.y);events.push({x:hx,y:hy,nx:fnx,ny:fny,i:Math.acos(Math.min(1,ci)),o:Math.acos(Math.min(1,-(r.x*fnx+r.y*fny)/l)),n1,n2,tir:false});
        dx=r.x/l;dy=r.y/l;inside=entering?info.pi:-1}
      else{events.push({x:hx,y:hy,nx:fnx,ny:fny,i:Math.acos(Math.min(1,ci)),tir:true});const dn=dx*fnx+dy*fny;dx-=2*dn*fnx;dy-=2*dn*fny}   // 全反射：留在玻璃裡
      px=hx;py=hy;skipM=-1;continue;
    }
    if(kind==='mirror'){
      const m=scene.mirrors[info.mi],nmx=Math.sin(m.a),nmy=-Math.cos(m.a),dn=dx*nmx+dy*nmy;
      if(dn>=0)return {pts,end:'back',hit:{x:hx,y:hy},events};   // 打到黃銅背面
      dx-=2*dn*nmx;dy-=2*dn*nmy;px=hx;py=hy;skipM=info.mi;events.push({x:hx,y:hy,mirror:info.mi});continue;
    }
    return {pts,end:kind,hit:{x:hx,y:hy},obj:info&&(info.S||info.C),events};
  }
  return {pts,end:'lost',hit:{x:px,y:py},events};
}
function traceBeams7(scene){return [-1,0,1].map(k=>traceRay7(OPT.EX,OPT.AY+k*OPT.BS,1,0,scene))}
// 讓光從 from 經 P 反射到 to 所需的鏡子角度（鏡面法線＝(sin a, -cos a)）
function mirrorAngle7(P,from,to){let ix=P.x-from.x,iy=P.y-from.y,l=Math.hypot(ix,iy);ix/=l;iy/=l;let ox=to.x-P.x,oy=to.y-P.y;l=Math.hypot(ox,oy);ox/=l;oy/=l;return Math.atan2(ox-ix,-(oy-iy))}

/* ===== 場景與隨機佈局（遊戲與驗證共用） ===== */
const LK={XS:880,COLT:78,RS:12,RH:4.5,PLR:30,WX:770,WT:175,EXR:14,EYER:15,HEART:{x:250,y:158,r:30}};
// phase 1：聚光鎖（小孔板）；2：散光鎖（三個感應器）；3：繞路鎖（鐵壁＋主鎖＋夜鴞之眼）
function scene7(phase,L,holder,inHolder,roomMirrors){
  const segs=[],circles=[{x:LK.HEART.x,y:LK.HEART.y,r:LK.HEART.r,kind:'heart'}];
  if(phase===1)segs.push({a:{x:L.Xh,y:OPT.AY-LK.PLR},b:{x:L.Xh,y:OPT.AY+LK.PLR},kind:'plate'});
  if(phase===3){segs.push({a:{x:LK.WX,y:LK.WT-3},b:{x:LK.WX,y:OPT.FLOOR},kind:'wall'},{a:{x:LK.WX,y:LK.WT-3},b:{x:LK.WX+22,y:LK.WT-3},kind:'wall'},{a:{x:LK.WX+22,y:LK.WT-3},b:{x:LK.WX+22,y:OPT.FLOOR},kind:'wall'}); // 鐵壁有厚度（畫面上寬 22），光不能穿過柱頂
    circles.push({x:LK.XS,y:OPT.AY,r:LK.EXR,kind:'exit'});L.eyes.forEach(e=>circles.push({x:e.x,y:e.y,r:LK.EYER,kind:'eye'}))}
  segs.push({a:{x:LK.XS,y:LK.COLT},b:{x:LK.XS,y:OPT.FLOOR},kind:'col'});
  return {polys:holderPolys(holder,inHolder),mirrors:roomMirrors||[],segs,circles};
}
function lock1Ok(rs,L){return rs.every(r=>r.end==='plate'&&Math.abs(r.hit.y-OPT.AY)<=LK.RH)}
function sensors7(L){return [OPT.AY-L.S,OPT.AY,OPT.AY+L.S]}
function lock2Lit(rs,L){return sensors7(L).map(sy=>rs.some(r=>r.end==='col'&&Math.abs(r.hit.y-sy)<=LK.RS))}
function lock3State(rs){return {exit:rs.some(r=>r.end==='exit'),eye:rs.some(r=>r.end==='eye')}}
// 為一組夜鴞之眼找出兩面鏡子的解（鏡子角度取整數度，跟遊戲裡的旋轉刻度一樣）
function mirrorSolutions7(L,maxN){
  const sols=[],E={x:OPT.EX,y:OPT.AY},X={x:LK.XS,y:OPT.AY},hold={x:OPT.HX0,tilt:0};
  for(let x1=300;x1<=700;x1+=8)for(let x2=700;x2<=755;x2+=5)for(let y2=70;y2<=140;y2+=6){
    const m1={x:x1,y:OPT.AY},m2={x:x2,y:y2};
    if(L.eyes.some(e=>Math.hypot(e.x-m1.x,e.y-m1.y)<44||Math.hypot(e.x-m2.x,e.y-m2.y)<44))continue;
    m1.a=Math.round(mirrorAngle7(m1,E,m2)/D2R7)*D2R7;m2.a=Math.round(mirrorAngle7(m2,m1,X)/D2R7)*D2R7;
    const rs=traceBeams7(scene7(3,L,hold,{u:null,l:null},[m1,m2]));const st=lock3State(rs);
    if(st.exit&&!st.eye&&!rs.some(r=>r.end==='back')){sols.push([m1,m2]);if(maxN&&sols.length>=maxN)return sols}
  }
  return sols;
}
function genLayout7(rnd){
  rnd=rnd||Math.random;const R=(a,b)=>a+(b-a)*rnd();
  const L={Xh:Math.round(R(772,800)),S:Math.round(R(197,201)),holderX:Math.round(R(OPT.HX0+10,OPT.HX1-10))};
  const mats=['c','c','f','f'];for(let i=3;i>0;i--){const j=Math.floor(rnd()*(i+1));[mats[i],mats[j]]=[mats[j],mats[i]]}
  L.shelf=mats.map(m=>({mat:m,up:rnd()<.5}));
  for(let tries=0;tries<300;tries++){
    L.eyes=[{x:Math.round(R(700,745)),y:Math.round(R(182,212))},{x:Math.round(R(480,640)),y:Math.round(R(84,140))},{x:Math.round(R(380,600)),y:Math.round(R(188,220))}];
    if(Math.abs(L.eyes[1].x-L.eyes[2].x)<60)continue;
    const sols=mirrorSolutions7(L,0);
    if(sols.length>=3){L.sol=sols[Math.floor(rnd()*sols.length)];L.nSol=sols.length;L.tries=tries;return L}
  }
  L.sol=null;return L;
}
/* ===== /第7關光學核心 ===== */
if(typeof module!=='undefined')module.exports={LK,scene7,lock1Ok,lock2Lit,lock3State,sensors7,mirrorSolutions7,genLayout7,OPT,prismLocal,toWorld,holderPolys,traceRay7,traceBeams7,mirrorAngle7,refract7};
