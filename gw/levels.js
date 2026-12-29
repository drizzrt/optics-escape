/* 格物境 關卡登記表（唯一設定檔）。新增關卡只要在這裡加一筆。規格見 LEVEL_API.md
   level 欄位：
     id       唯一代號（進度存檔用，不要改名）
     region   所屬區域 id（對應 GW_REGIONS）
     order    區內順序（1 起）
     title    失序點名稱
     law      修復的法則（地圖清單顯示）
     fragment 過關取得的記憶碎片標題
     url      關卡檔（相對 web/gw/）；null＝尚未製作
     status   'ready'      已接新介面（postMessage type:'gw-level'）
              'no-report'  可玩但還不會回報 → 外殼顯示「標記過關（測試）」按鈕
              'planned'    尚未製作，地圖顯示「籌備中」，不計入區域完成條件
     proto    'gw'（新介面）。舊光之學徒 __optics 轉接已移除（2026-12-22 光域七關已移植）
*/
/* 世界地圖：兩層「三片群島」（12-29 改版，見 LEVEL_API.md §9）
   最外層 GW_MAP＝總覽：三片群島圍著中央核心心臟（核心失序在最外層）。點群島 → 放大轉場進內層（GW_ARCHIPELAGOS[i].map），內層才是各區域的島。
   每張底圖都是 1376×768，座標用該張圖的像素：
   color  全彩修復版；grey 灰階龜裂版（同構圖，由 color 去色＋裂痕產生，程式 work/archi/make_grey.py）
   focus  [x0,y0,x1,y1] 一定要露出的範圍（畫面依此縮放置中，外圍用模糊底圖補滿）
   core   （只在總覽）中央核心島：poly 熱區、heart 心臟、mark 核心魔王標記、label 名牌
   owl    （只在總覽）夜鴞：img 立繪、x,y,w,h 底圖座標、eyes 面具眼睛閃光位置（點他會嗆聲） */
window.GW_MAP = {
  w:1376, h:768, color:'img/map_over.webp', grey:'img/map_over_grey.webp',
  focus:[60,0,1330,768],
  core:{ poly:[[630,375],[650,330],[700,322],[742,350],[748,400],[700,460],[660,452],[636,405]], heart:[690,378], mark:[690,470], label:[690,505] },
  owl:{ img:'img/nox.webp', x:1112, y:30, w:136, h:135, eyes:[[1188.2,44.6],[1194.9,45]] }
};

/* 群島（總覽上的一片群島＝內層一張地圖）
     poly/label  總覽圖上的熱區與名牌；color 名牌／修復色
     regions     包含的區域 id（GW_REGIONS），群島修復比例＝其中「開放且有關卡」區域修復比例的平均
     map         內層地圖 {w,h,color,grey,focus}；區域的 island 座標都用這張圖 */
window.GW_ARCHIPELAGOS = [
  { id:'phys', name:'物理群島', sub:'光・聲・力・運動・電磁', color:'#ffcf4a',
    poly:[[95,95],[175,55],[180,15],[260,0],[380,0],[470,30],[540,60],[560,140],[520,180],[470,215],[445,290],[400,325],[330,320],[270,335],[230,360],[160,345],[120,290],[140,240],[190,215],[160,160],[100,125]],
    label:[310,385], regions:['light','sound','mech','motion','elec','force'],
    map:{ w:1376, h:768, color:'img/map_phys.webp', grey:'img/map_phys_grey.webp', focus:[40,0,1370,768] } },
  { id:'chem', name:'化學群島', sub:'物質・酸鹼・反應', color:'#c58bff',
    poly:[[975,285],[1000,240],[1030,205],[1100,205],[1150,175],[1215,165],[1255,225],[1265,280],[1295,330],[1285,400],[1200,485],[1150,475],[1095,440],[1065,475],[1025,470],[1015,420],[990,345]],
    label:[1135,520], regions:['matter','acid','react','organic','redox'],
    map:{ w:1376, h:768, color:'img/map_chem.webp', grey:'img/map_chem_grey.webp', focus:[40,10,1290,768] } },
  { id:'earth', name:'地科群島', sub:'天文・地質・天氣・水', color:'#6fd3e6',
    poly:[[210,565],[235,505],[300,500],[380,520],[440,470],[510,475],[560,555],[620,580],[700,600],[695,690],[630,705],[585,745],[480,768],[360,768],[315,700],[270,655],[220,625]],
    label:[800,655], regions:['astro','geo','weather','water'],
    map:{ w:1376, h:768, color:'img/map_earth.webp', grey:'img/map_earth_grey.webp', focus:[40,10,1290,768] } }
];

/* 區域。island＝這個區域在「所屬群島內層地圖」上的島：
     poly   島的多邊形（熱區＋彩色遮罩，邊緣會自動羽化）
     label  區域名牌位置；boss 區域魔王標記位置；dots 失序點小點（依 order 排，不夠就不畫）
     boss   區域魔王 {id, title, url, status('ready'＝會回報 gw-level), level（關卡 postMessage 用的代號）, sage（淨化後得到的智者協助卡）}
     img    （選用）另外疊一張獨立的島圖：{color,grey,x,y,w,h}（12-29 起物理群島已整張重畫，力域、運動域不再用獨立島圖）
   planned:true＋open:false＝籌備中空位（地圖顯示「籌備中」，不計入任何完成條件，教師端不列） */
window.GW_REGIONS = [
  // ── 物理群島（img/map_phys）
  { id:'light',  name:'光域',   law:'光的法則',     color:'#ffcf4a', open:true,
    boss:{ id:'light-boss', title:'區域魔王：燈塔頂・守燈人', url:'../boss/lightboss.html', status:'ready', level:'lightboss', sage:'keeper' },
    island:{ poly:[[395,175],[400,60],[470,0],[800,0],[870,70],[850,190],[780,300],[640,290],[520,300],[430,250]],
      label:[630,26], boss:[450,262], dots:[[455,215],[505,240],[565,225],[625,245],[690,222],[750,238],[810,205]] } },
  { id:'mech',   name:'機械域', law:'力與機械的法則', color:'#5fd0ff', open:true,
    boss:{ id:'mech-boss', title:'區域魔王：失衡巨鐘', url:null },
    island:{ poly:[[835,345],[862,215],[905,150],[950,215],[1115,285],[1110,440],[1050,445],[1000,488],[960,478],[920,452],[870,440]],
      label:[1045,232], boss:[1075,465], dots:[[860,395],[905,425],[955,440],[1010,435],[1060,410],[870,345]] } },
  { id:'motion', name:'運動域', law:'運動的法則', color:'#ffa24a', open:true,
    boss:{ id:'motion-boss', title:'區域魔王：發射塔', url:null },
    island:{ poly:[[1025,560],[1080,510],[1150,470],[1220,440],[1230,360],[1260,370],[1290,470],[1355,520],[1365,600],[1330,680],[1250,730],[1180,768],[1110,760],[1060,690],[1030,630]],
      label:[1200,742], boss:[1320,640], dots:[[1070,610],[1100,645],[1140,668],[1185,680],[1230,670],[1270,650],[1310,610]] } },
  { id:'sound',  name:'聲域',   law:'聲音的法則',   color:'#7dffb0', open:true,
    boss:{ id:'sound-boss', title:'區域魔王：失調交響塔', url:null },
    island:{ poly:[[265,600],[330,545],[345,490],[470,480],[570,540],[620,640],[560,700],[470,725],[380,725],[305,680]],
      label:[445,738], boss:[590,665], dots:[[320,640],[365,670],[410,690],[460,700],[510,680],[545,640],[505,600]] } },
  { id:'elec',   name:'電磁域', law:'電與磁的法則', color:'#ff7a6b', open:true,
    boss:{ id:'elec-boss', title:'區域魔王：城市電網', url:null },
    island:{ poly:[[700,600],[760,500],[790,460],[880,455],[950,470],[1005,560],[990,650],[880,705],[760,690]],
      label:[855,728], boss:[985,620], dots:[[745,640],[790,665],[840,680],[890,670],[930,640],[955,595],[905,560]] } },
  { id:'force',  name:'力域',   law:'力與壓力的法則', color:'#4fd6c8', open:true,
    boss:{ id:'force-boss', title:'區域魔王：深海壓力艙', url:null },
    island:{ poly:[[70,355],[120,300],[125,200],[190,195],[260,205],[300,195],[400,210],[445,280],[440,350],[400,400],[345,440],[270,470],[240,520],[180,480],[130,450],[80,400]],
      label:[255,168], boss:[415,375], dots:[[105,385],[140,410],[180,430],[222,445],[265,445],[308,430],[348,410],[385,385]] } },
  // ── 化學群島（img/map_chem）
  { id:'matter', name:'物質域', law:'物質組成的法則', color:'#c58bff', open:true,
    boss:{ id:'matter-boss', title:'區域魔王：元素熔爐', url:null },
    island:{ poly:[[60,410],[85,335],[150,290],[335,295],[390,430],[330,520],[200,615],[110,540]],
      label:[215,268], boss:[250,560], dots:[[100,440],[135,470],[170,495],[210,510],[255,500],[300,470],[345,430]] } },
  { id:'acid',    name:'酸鹼域', law:'酸、鹼與鹽', color:'#ff8ac0', open:false, planned:true, boss:null,
    island:{ poly:[[395,175],[430,90],[580,25],[720,30],[830,90],[850,190],[780,300],[640,290],[520,300],[430,250]], label:[620,22] } },
  { id:'react',   name:'反應域', law:'反應速率與平衡', color:'#ffb347', open:false, planned:true, boss:null,
    island:{ poly:[[830,345],[875,250],[960,210],[1080,260],[1090,380],[1050,460],[960,500],[870,455]], label:[1185,420] } },
  { id:'organic', name:'有機域', law:'有機化合物', color:'#a6e36b', open:false, planned:true, boss:null,
    island:{ poly:[[705,600],[740,520],[800,455],[900,480],[990,560],[985,650],[880,700],[770,690]], label:[850,722] } },
  { id:'redox',   name:'氧化域', law:'氧化與還原', color:'#ff6b5a', open:false, planned:true, boss:null,
    island:{ poly:[[310,640],[330,540],[440,530],[520,560],[600,620],[570,700],[480,750],[380,740]], label:[455,505] } },
  // ── 地科群島（img/map_earth；全部籌備中，天文草案 design/astro-ideas.md）
  { id:'astro',   name:'天文域', law:'日月星辰的法則', color:'#9fb6ff', open:false, planned:true, boss:null,
    island:{ poly:[[395,175],[430,60],[560,20],[720,30],[830,90],[850,190],[780,300],[640,290],[520,300],[430,250]], label:[620,22] } },
  { id:'geo',     name:'地質域', law:'岩石與板塊', color:'#e0a060', open:false, planned:true, boss:null,
    island:{ poly:[[60,410],[100,350],[180,300],[240,210],[300,250],[380,400],[340,470],[250,560],[215,615],[150,570],[110,520]], label:[200,640] } },
  { id:'weather', name:'天氣域', law:'大氣與天氣', color:'#8fd8ff', open:false, planned:true, boss:null,
    island:{ poly:[[830,345],[860,230],[960,200],[1100,210],[1100,330],[1080,430],[1000,500],[870,455]], label:[1190,430] } },
  { id:'water',   name:'水域',   law:'水循環與海洋', color:'#4fb3ff', open:false, planned:true, boss:null,
    island:{ poly:[[705,620],[740,525],[850,490],[960,500],[990,580],[975,640],[880,700],[770,700]], label:[850,722] } }
];
window.GW_CORE = { id:'core-boss', title:'核心失序：夜鴞', url:null };

window.GW_LEVELS = [
  // ── 光域（舊光之學徒七關，2026-12-22 已移植：男博士、人型夜鴞、gw-level 回報、過關恢復色彩＋記憶碎片）
  { id:'light1', region:'light', order:1, title:'地下暗房', law:'光的直進',   fragment:'暗房裡的第一道光', url:'../levels/level1.html', status:'ready', proto:'gw' },
  { id:'light2', region:'light', order:2, title:'鏡子迴廊', law:'反射定律',   fragment:'鏡中倒影',         url:'../levels/level2.html', status:'ready', proto:'gw' },
  { id:'light3', region:'light', order:3, title:'水族箱',   law:'光的折射',   fragment:'水底的魚',         url:'../levels/level3.html', status:'ready', proto:'gw' },
  { id:'light4', region:'light', order:4, title:'海市蜃樓實驗室', law:'蜃景',  fragment:'沙漠裡的海',       url:'../levels/level4.html', status:'ready', proto:'gw' },
  { id:'light5', region:'light', order:5, title:'鎖孔暗房', law:'透鏡成像',   fragment:'倒立的窗',         url:'../levels/level5.html', status:'ready', proto:'gw' },
  { id:'light6', region:'light', order:6, title:'彩虹門',   law:'色光與色散', fragment:'雨後的彩虹',       url:'../levels/level6.html', status:'ready', proto:'gw' },
  { id:'light7', region:'light', order:7, title:'稜鏡工坊', law:'稜鏡與光速', fragment:'稜鏡之心',         url:'../levels/level7.html', status:'ready', proto:'gw' },

  // ── 機械域（簡單機械六關）
  { id:'mech1', region:'mech', order:1, title:'巨石閘門', law:'槓桿原理', fragment:'撐起巨石的支點', url:'../mech/mech1.html', status:'ready', proto:'gw' },
  { id:'mech2', region:'mech', order:2, title:'工具間',   law:'生活中的槓桿', fragment:'工具箱的祕密', url:'../mech/mech2.html', status:'ready', proto:'gw' },
  { id:'mech3', region:'mech', order:3, title:'滑輪井',   law:'滑輪',     fragment:'井底的水桶',     url:'../mech/mech3.html', status:'ready', proto:'gw' },
  { id:'mech4', region:'mech', order:4, title:'生鏽絞盤', law:'輪軸',     fragment:'轉動的絞盤',     url:'../mech/mech4.html', status:'ready', proto:'gw' },
  { id:'mech5', region:'mech', order:5, title:'水晶坡道', law:'斜面',     fragment:'坡道上的水晶',   url:'../mech/mech5.html', status:'ready', proto:'gw' },
  { id:'mech6', region:'mech', order:6, title:'鐘樓齒輪', law:'齒輪與鏈條', fragment:'咬合的齒輪',   url:'../mech/mech6.html', status:'ready', proto:'gw' },
  // ── 運動域（12-28）
  { id:'motion1', region:'motion', order:1, title:'迷途軌道', law:'位移與路徑長', fragment:'回到原點的路', url:'../motion/motion1.html', status:'ready', proto:'gw' },
  { id:'motion2', region:'motion', order:2, title:'準點列車', law:'速度與平均速度', fragment:'準時的列車', url:'../motion/motion2.html', status:'ready', proto:'gw' },
  { id:'motion3', region:'motion', order:3, title:'x-t 圖解碼', law:'位置–時間圖', fragment:'時間的足跡', url:'../motion/motion3.html', status:'ready', proto:'gw' },
  { id:'motion4', region:'motion', order:4, title:'剎車月台', law:'加速度', fragment:'停穩的列車', url:'../motion/motion4.html', status:'ready', proto:'gw' },
  { id:'motion5', region:'motion', order:5, title:'慣性餐桌', law:'慣性定律', fragment:'桌布下的密碼', url:'../motion/motion5.html', status:'ready', proto:'gw' },
  { id:'motion6', region:'motion', order:6, title:'推箱秤', law:'運動定律 F=ma', fragment:'冰上的貨箱', url:'../motion/motion6.html', status:'ready', proto:'gw' },
  { id:'motion7', region:'motion', order:7, title:'冰原火箭', law:'作用與反作用', fragment:'互推的雙手', url:'../motion/motion7.html', status:'ready', proto:'gw' },
  // ── 聲域（12-28）
  { id:'sound1', region:'sound', order:1, title:'真空鐘罩', law:'聲音的傳播需要介質', fragment:'鐘罩裡的鬧鈴', url:'../sound/sound1.html', status:'ready', proto:'gw' },
  { id:'sound2', region:'sound', order:2, title:'聲速傳話筒', law:'聲速', fragment:'鋼管裡的呼喚', url:'../sound/sound2.html', status:'ready', proto:'gw' },
  { id:'sound3', region:'sound', order:3, title:'回聲深井', law:'回聲測距', fragment:'山谷的回音', url:'../sound/sound3.html', status:'ready', proto:'gw' },
  { id:'sound4', region:'sound', order:4, title:'管風琴音階', law:'音調與頻率', fragment:'汽水瓶生日歌', url:'../sound/sound4.html', status:'ready', proto:'gw' },
  { id:'sound5', region:'sound', order:5, title:'示波器之鎖', law:'響度與振幅', fragment:'看得見的聲音', url:'../sound/sound5.html', status:'ready', proto:'gw' },
  { id:'sound6', region:'sound', order:6, title:'音色之鎖', law:'音色與波形', fragment:'不同的聲音', url:'../sound/sound6.html', status:'ready', proto:'gw' },
  { id:'sound7', region:'sound', order:7, title:'共鳴音叉', law:'共鳴', fragment:'一起唱的音叉', url:'../sound/sound7.html', status:'ready', proto:'gw' },
  // ── 電磁域（12-28）
  { id:'elec1', region:'elec', order:1, title:'靜電迴廊', law:'靜電', fragment:'毛衣上的火花', url:'../elec/elec1.html', status:'ready', proto:'gw' },
  { id:'elec2', region:'elec', order:2, title:'斷電的路燈', law:'電路', fragment:'亮起的路燈', url:'../elec/elec2.html', status:'ready', proto:'gw' },
  { id:'elec3', region:'elec', order:3, title:'歐姆之鎖', law:'歐姆定律', fragment:'剛好的電流', url:'../elec/elec3.html', status:'ready', proto:'gw' },
  { id:'elec4', region:'elec', order:4, title:'串並聯燈陣', law:'串聯與並聯', fragment:'一整排燈', url:'../elec/elec4.html', status:'ready', proto:'gw' },
  { id:'elec5', region:'elec', order:5, title:'電費帳單', law:'電功率與電能', fragment:'爸爸的電費單', url:'../elec/elec5.html', status:'ready', proto:'gw' },
  { id:'elec6', region:'elec', order:6, title:'電磁起重機', law:'電流的磁效應', fragment:'吸起的鐵塊', url:'../elec/elec6.html', status:'ready', proto:'gw' },
  { id:'elec7', region:'elec', order:7, title:'發電機燈塔', law:'電磁感應', fragment:'腳踏車的燈', url:'../elec/elec7.html', status:'ready', proto:'gw' },

  // ── 物質域（原子熔爐）
  { id:'matter1', region:'matter', order:1, title:'元素鎖',   law:'原子序與質子', fragment:'炭與鉛筆芯', url:'../matter/matter1.html', status:'ready', proto:'gw' },
  { id:'matter2', region:'matter', order:2, title:'同位素秤', law:'質量數與同位素', fragment:'兩顆橘子', url:'../matter/matter2.html', status:'ready', proto:'gw' },
  { id:'matter3', region:'matter', order:3, title:'電子軌道', law:'電子排布',     fragment:'第一排的位子', url:'../matter/matter3.html', status:'ready', proto:'gw' },
  { id:'matter4', region:'matter', order:4, title:'電荷門',   law:'離子',         fragment:'金黃色的火', url:'../matter/matter4.html', status:'ready', proto:'gw' },
  { id:'matter5', region:'matter', order:5, title:'離子拼圖', law:'化學式',       fragment:'胃藥盒上的字', url:'../matter/matter5.html', status:'ready', proto:'gw' },
  { id:'matter6', region:'matter', order:6, title:'鹽水電路', law:'電解質',       fragment:'一杯鹹鹹的水', url:'../matter/matter6.html', status:'ready', proto:'gw' },
  { id:'matter7', region:'matter', order:7, title:'配平天平', law:'化學反應與質量守恆', fragment:'罐子裡的蠟燭', url:'../matter/matter7.html', status:'ready', proto:'gw' },
  { id:'force1', region:'force', order:1, title:'彈簧秤校正', law:'虎克定律', fragment:'菜市場的秤', url:'../force/force1.html', status:'ready', proto:'gw' },
  { id:'force2', region:'force', order:2, title:'合力拔河', law:'合力與二力平衡', fragment:'運動會的那條繩子', url:'../force/force2.html', status:'ready', proto:'gw' },
  { id:'force3', region:'force', order:3, title:'摩擦甲板', law:'摩擦力', fragment:'雨天的拖鞋', url:'../force/force3.html', status:'ready', proto:'gw' },
  { id:'force4', region:'force', order:4, title:'壓力腳印', law:'壓力', fragment:'書包的寬背帶', url:'../force/force4.html', status:'ready', proto:'gw' },
  { id:'force5', region:'force', order:5, title:'深度噴泉', law:'液體壓力', fragment:'頂樓的水塔', url:'../force/force5.html', status:'ready', proto:'gw' },
  { id:'force6', region:'force', order:6, title:'大氣壓之門', law:'大氣壓力', fragment:'山上鼓起來的零食袋', url:'../force/force6.html', status:'ready', proto:'gw' },
  { id:'force7', region:'force', order:7, title:'浮力秤', law:'浮力與密度', fragment:'游泳池裡變輕的我', url:'../force/force7.html', status:'ready', proto:'gw' },
  { id:'force8', region:'force', order:8, title:'浮沉子', law:'浮沉原理', fragment:'醬油魚', url:'../force/force8.html', status:'ready', proto:'gw' },
];
