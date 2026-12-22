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
              'needs-port' 舊版光之學徒關卡，外殼用舊協定（__optics）轉接，之後要改男博士/新介面
              'planned'    尚未製作，地圖顯示「籌備中」，不計入區域完成條件
     proto    'gw'（新介面）或 'optics'（舊光之學徒橋接）
     lv       proto=optics 時的舊關卡編號
*/
window.GW_REGIONS = [
  { id:'light',  name:'光域',   law:'光的法則',     color:'#ffcf4a', open:true,
    boss:{ id:'light-boss', title:'區域魔王：（待定）', url:null } },
  { id:'mech',   name:'機械域', law:'力與機械的法則', color:'#5fd0ff', open:true,
    boss:{ id:'mech-boss', title:'區域魔王：失衡巨鐘', url:null } },
  { id:'matter', name:'物質域', law:'物質組成的法則', color:'#c58bff', open:true,
    boss:{ id:'matter-boss', title:'區域魔王：熔爐訂單', url:null } },
  { id:'sound',  name:'聲域',   law:'聲音的法則',   color:'#7dffb0', open:false, boss:null },
  { id:'elec',   name:'電域',   law:'電的法則',     color:'#ff7a6b', open:false, boss:null }
];
window.GW_CORE = { id:'core-boss', title:'核心失序：夜鴞', url:null };

window.GW_LEVELS = [
  // ── 光域（舊光之學徒七關，待移植：換男博士、人型夜鴞、接新介面）
  { id:'light1', region:'light', order:1, title:'地下暗房', law:'光的直進',   fragment:'暗房裡的第一道光', url:'../levels/level1.html', status:'needs-port', proto:'optics', lv:1 },
  { id:'light2', region:'light', order:2, title:'鏡子迴廊', law:'反射定律',   fragment:'鏡中倒影',         url:'../levels/level2.html', status:'needs-port', proto:'optics', lv:2 },
  { id:'light3', region:'light', order:3, title:'水族箱',   law:'光的折射',   fragment:'水底的魚',         url:'../levels/level3.html', status:'needs-port', proto:'optics', lv:3 },
  { id:'light4', region:'light', order:4, title:'海市蜃樓實驗室', law:'蜃景',  fragment:'沙漠裡的海',       url:'../levels/level4.html', status:'needs-port', proto:'optics', lv:4 },
  { id:'light5', region:'light', order:5, title:'鎖孔暗房', law:'透鏡成像',   fragment:'倒立的窗',         url:'../levels/level5.html', status:'needs-port', proto:'optics', lv:5 },
  { id:'light6', region:'light', order:6, title:'彩虹門',   law:'色光與色散', fragment:'雨後的彩虹',       url:'../levels/level6.html', status:'needs-port', proto:'optics', lv:6 },
  { id:'light7', region:'light', order:7, title:'稜鏡工坊', law:'稜鏡與光速', fragment:'稜鏡之心',         url:'../levels/level7.html', status:'needs-port', proto:'optics', lv:7 },

  // ── 機械域（簡單機械六關）
  { id:'mech1', region:'mech', order:1, title:'巨石閘門', law:'槓桿原理', fragment:'撐起巨石的支點', url:'../mech/mech1.html', status:'no-report', proto:'gw' },
  { id:'mech2', region:'mech', order:2, title:'工具間',   law:'生活中的槓桿', fragment:'工具箱的祕密', url:null, status:'planned', proto:'gw' },
  { id:'mech3', region:'mech', order:3, title:'滑輪井',   law:'滑輪',     fragment:'井底的水桶',     url:null, status:'planned', proto:'gw' },
  { id:'mech4', region:'mech', order:4, title:'生鏽絞盤', law:'輪軸',     fragment:'轉動的絞盤',     url:null, status:'planned', proto:'gw' },
  { id:'mech5', region:'mech', order:5, title:'水晶坡道', law:'斜面',     fragment:'坡道上的水晶',   url:null, status:'planned', proto:'gw' },
  { id:'mech6', region:'mech', order:6, title:'鐘樓齒輪', law:'齒輪與鏈條', fragment:'咬合的齒輪',   url:null, status:'planned', proto:'gw' },

  // ── 物質域（原子熔爐）
  { id:'matter1', region:'matter', order:1, title:'元素鎖',   law:'原子序與質子', fragment:'第一顆原子', url:null, status:'planned', proto:'gw' },
  { id:'matter2', region:'matter', order:2, title:'質量秤',   law:'質量數與中子', fragment:'秤上的原子核', url:null, status:'planned', proto:'gw' },
  { id:'matter3', region:'matter', order:3, title:'電荷門',   law:'離子',         fragment:'失去的電子', url:null, status:'planned', proto:'gw' },
  { id:'matter4', region:'matter', order:4, title:'同位素雙門', law:'同位素',     fragment:'雙生的碳',   url:null, status:'planned', proto:'gw' },
  { id:'matter5', region:'matter', order:5, title:'電子軌道', law:'電子排布',     fragment:'繞行的電子', url:null, status:'planned', proto:'gw' }
];
