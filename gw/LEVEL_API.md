# 格物境 關卡插入介面（LEVEL_API，第一階段 2026-12-22）

外殼：`web/gw/index.html`。關卡登記：`web/gw/levels.js`（唯一設定檔）。
每個失序點＝一個獨立 HTML，外殼以全螢幕 iframe 載入。

## 1. 外殼 → 關卡：網址 hash
```
<url>#seat=07&name=王小明&gw=1
```
- `gw=1` 表示在格物境外殼裡：**關卡應跳過自己的座號/姓名登入畫面**，直接用 seat/name。
- 參數放 `#` 後（不放 `?`），讓瀏覽器快取同一檔案。
- 單獨開檔（沒有 `gw=1`）時，關卡照舊顯示自己的登入，方便單關測試。

## 2. 關卡 → 外殼：postMessage
```js
window.parent.postMessage({type:'gw-level', event:'cleared', level:'mech1', data:{elapsed:183.2, wrongs:1, hints:0}}, '*');
```
| event | 何時送 | data |
|---|---|---|
| `cleared` | 過關畫面出現時（只送一次） | `{elapsed, wrongs, hints}`（秒、次數，可省略） |
| `timeout` | 時間到、被夜鴞格式化 | `{elapsed, wrongs}` |
| `wrong` | 試錯一次（觀念題答錯、密碼錯、按「測試」失敗…）→ 外殼扣 15 生命（§13） | `{q}`（題號，可省略） |
| `hurt` | 持續掉血／毒氣／被攻擊（§13，12-30 預留） | `{amount, reason}`（amount 1–100） |
| `progress` | 階段推進（之後給教師端看卡在哪） | `{step, total, label}` |
| `exit` | 玩家按關卡內「回地圖」 | — |

- `level` 必須等於 levels.js 的 `id`。
- 外殼收到 `cleared` → 記錄過關、加入記憶碎片、地圖區域上色；玩家按「返回地圖」或關卡送 `exit` 才關閉 iframe。
- 外殼收到 `timeout` → 記一次、關閉 iframe、回地圖（像素碎片動畫由關卡自己播，播完再送）。
- 建議關卡在 `parent!==window` 時才送（`const EMB=window.parent!==window`）。

### 給機械第1關（mech1）的掛鉤（請正在改 mech1 的 agent 加）
mech1 目前**不送任何訊息**、也不讀 hash，所以外殼暫時顯示「標記過關（測試）」按鈕（levels.js 裡 status:'no-report'）。要接上只需：
1. 讀 `location.hash` 的 seat/name；`gw=1` 時跳過登入卡直接開始。
2. 過關畫面出現時：`post('cleared',{elapsed,wrongs,hints})`；時間到格式化動畫後：`post('timeout',{elapsed,wrongs})`；答錯：`post('wrong')`。
   ```js
   const EMB=window.parent!==window;
   const post=(event,data)=>{if(EMB)parent.postMessage({type:'gw-level',event,level:'mech1',data},'*')};
   ```
3. 改好後把 levels.js 中 mech1 的 `status` 改成 `'ready'`（測試按鈕就會消失；開發工具可再叫出來）。

## 3. 光域七關（2026-12-22 已移植，status 'ready'、proto 'gw'）
`web/levels/level1–7.html` 由 `web/tools/build_levels.py` 組裝，關卡腳本最後依序插入：ZAPFX（關卡原始檔內）→ `window.__LVN=N` → `prototype/src/gwport.js` → `audio.js` → `bridge.js`。
- `#seat=..&name=..&gw=1`：bridge.js 的 `go()` 自動登入（跳過關卡登入與 HEAD_INJECT 隱藏 #login），gw 模式下 bridge **不送**舊 `__optics` 訊息、不跑退回/下一關規則。
- gwport.js（gw 模式）：送 `gw-level`（level＝`light1`…`light7`）的 `cleared`（格物境過關畫面 #gwWin 出現時）、`timeout`（封鎖畫面出現時，夜鴞轟人動畫已播完）、`wrong`（每答錯一次）、`exit`（#gwWin 的「返回地圖」）；結尾對話換成林博士記憶碎片（FRAG，2 句＋旁白 1 句）；舊 #win／#cert 在 gw 模式不顯示。
- gwport.js（所有模式）：背景灰階壓暗；過關時從門口／光源恢復顏色、燈依序亮起（每關 CFG：src、lamps、delay）。測試：`__gw.win()` 或工具列「⏩ 測試：直接過關」（線上版依 bridge 規則隱藏，網址加 debug=1 才出現）。
- 不帶 `gw=1`（單獨開檔、舊學生端 index.html／solo.html／教師端）：照舊 `__optics` 協定與原結尾（光之筆記台詞、前往下一關）。舊版完整備份在 `web/light-v1/`（女博士、貓頭鷹夜鴞、女聲）。
- 外殼的舊 `__optics` 轉接已移除。

## 4. levels.js 欄位
`id, region, order, title, law, fragment, url, status('ready'|'no-report'|'planned'), proto('gw')`
區域 `GW_REGIONS`：`id, name, law, color, open, planned?, boss{id,title,url}|null, island{poly,label,boss,dots,img?}`（island 座標＝所屬群島的內層地圖）；群島 `GW_ARCHIPELAGOS`；核心 `GW_CORE`；總覽地圖 `GW_MAP`（見 §9）。
- `planned:true`（搭配 `open:false`、`boss:null`）＝籌備中空位：地圖名牌「籌備中」、不計入群島比例／核心條件，教師端不列（教師端只列 `open:true`）。
- 區域完成＝該區所有「非 planned」關卡都過關（至少一關）→ 該島全彩＋發光呼吸；過程中依比例上色（有修復就從 25% 起，線性到 100%）。
- 區域魔王：區域完成才開；核心大魔王：所有開放且有關卡的區域完成＋區域魔王擊敗才開。魔王 url 為 null 時顯示佔位畫面＋「標記過關（測試）」。

## 5. 進度存檔（localStorage，破關模式風格：所有已開放關卡都可玩，進度保留）
- `gw.v1.me`：上次登入 `{seat,name}`
- `gw.v1.p.<座號>.<姓名>`：
```json
{"v":1,"mode":"breakthrough","team":null,
 "cleared":{"mech1":{"at":0,"elapsed":null,"wrongs":0,"assisted":false,"test":true}},
 "bossBeaten":{"mech-boss":{"at":0}},
 "fragments":["mech1"],
 "attempts":{"mech1":{"plays":1,"timeouts":0,"wrongs":0}},
 "seenIntro":true,
 "teacher":{"forcedBoss":{},"assists":{}}}
```
- 外殼的讀寫集中在 `loadProg/saveProg`。
- **連線上課模式（12-23）**：進度改存 Firebase `gwrooms/{代碼}/prog/{座號}`（見 §12）；`prog.mode='class'`、多 `cmdN`（已執行的老師指令序號）、`attempts[id]` 多 `hints`、`time`（每次挑戰累計用時）、`cleared[id]` 多 `hints`。

## 6. 尚未做（資料結構已預留）
- **課堂／破關兩模式**：`mode`（'class'|'breakthrough'）。課堂模式將由教師端下發勾選的失序點清單與順序。
- **協助破關**：12-23 已做（§12）。`cleared[id].assisted=true`＝老師跳關；`teacher.assists[id]={hint,addTime,skip}`。
- **手動開魔王**：`teacher.forcedBoss[bossId]=true`（外殼的 bossOpen/coreOpen 已會讀它）。
- **分隊**：`team`（隊名/隊號）。
- 教師端、Firebase：12-23 第一階段已做（§12）。結局動畫、區域專屬恢復色彩過場、夜鴞面具漸裂：皆未做。

## 7. 開發工具
網址加 `?dev=1`：地圖左下出現「強制開放魔王」「所有關卡顯示標記過關」「清除本人進度」。

## 8. 互動規則
任何 pointerdown 判斷：**器材／互動物件優先，筆記最後**（12-21 課堂試玩教訓）。外殼本身：每座島的熱區多邊形與魔王節點各自接 pointerdown（魔王節點 stopPropagation），雜訊畫布、霧、名牌都 pointer-events:none；右側清單與筆記不疊在地圖上。

## 9. 世界地圖：兩層「三片群島」（12-29 改版，取代 12-22 單層浮空群島）
- **最外層＝總覽**（`GW_MAP`，`img/map_over.webp`／`map_over_grey.webp`）：物理、化學、地科三片群島圍著中央核心心臟；核心失序（`GW_CORE`）與夜鴞只在這層。點群島（熱區或右側清單）→ 放大淡出、換圖、淡入進**內層**（`GW_ARCHIPELAGOS[i].map`），內層才是各區域的島；左上「← 群島總覽」返回（縮小淡出）。從關卡返回時停在該關所屬群島＋區域；核心魔王返回總覽。
- `GW_ARCHIPELAGOS`：`{id, name, sub, color, poly, label, regions:[區域 id…], map:{w,h,color,grey,focus}}`。`poly/label` 是總覽圖座標；`regions` 決定哪些區域畫在這張內層圖上。
  - 物理 `phys`：光、聲、機械、運動、電磁、力（`img/map_phys.webp`，以舊 map_color 為參考重畫：移除物質域、力域與運動域融入整張圖，不再用獨立島圖）。
  - 化學 `chem`：物質域＋籌備中空位 酸鹼域、反應域、有機域、氧化域（`img/map_chem.webp`）。
  - 地科 `earth`：全部籌備中 天文域（草案 design/astro-ideas.md）、地質域、天氣域、水域（`img/map_earth.webp`；左下另有一座空島沒掛區域，留給之後）。
- 群島修復比例＝其中「開放且有關卡」（`regionOn && playable>0`）各區域修復比例的**平均**；沒有這種區域 → 名牌「籌備中」（連線模式全沒勾 →「本場未開放」），總覽上灰霧＋紫雜訊，但仍可點進去看籌備中的島。全部完成 → 發光呼吸。
- 外殼狀態：`layer`（null＝總覽／群島 id）、`M`（目前這層的地圖）；`goLayer(id)` 轉場、`setLayer(id)` 直接換層、`selectOverview()` 總覽右側清單（三群島＋核心）、`selectRegion(id)` 會自動切到該區域所屬的群島。存檔格式、魔王／核心解鎖條件都沒變（coreOpen 仍看所有 `open` 且有關卡的區域）。
- 畫法（每層相同）：最底灰階圖 → 每座「開放」的島／群島疊一層彩色圖，用 SVG `<mask>`（多邊形＋高斯模糊羽化，iPad Safari 可用）只露出那一塊，透明度依修復比例（有修復就從 25% 起） → 完成的加 `glow` 濾鏡＋呼吸。未開放：灰霧橢圓＋紫色像素雜訊（Path2D clip）。核心開啟時整島上色＋紫光脈動。
- 版面：每張圖的 `focus` 是一定要露出的範圍，`min(寬比,高比)` 縮放置中（`fitWorld()`），外圍用模糊的同層灰階圖補滿（CSS 變數 `--mapbg`），圖邊 radial mask 淡出。
- 座標全部用該張底圖像素（1376×768，x 往右、y 往下）。核對多邊形：`work/archi/polys.py`＋`draw.py`（把 poly 畫在原圖上）。原圖 `design/map/archi/archi_over3.png`（總覽，archi_over2 修掉一座誤畫的燒瓶島）、`archi_phys.png`、`archi_chem2.png`、`archi_earth.png`；產生 webp＋灰階：`python3 work/archi/make_grey.py`（在專案根目錄跑）。
- 教師端小畫面 `mapThumb()`：畫學生目前所在那一層（總覽＝各群島依平均比例上色；內層＝各區域），左上字條「地圖・總覽」「地圖・核心」「地圖・物理群島・光域 2/7」「地圖・地科群島・天文域（籌備中）」。
- 舊單層圖 `img/map_color.webp`／`map_grey.webp`、`island_force*`、`island_motion*` 保留（開場背景仍用 map_grey），地圖不再使用。

### 新增一個區域（例如化學群島的「酸鹼域」開工）
1. 籌備中空位已在 `GW_REGIONS`（`acid`…）：把 `open` 改 true、拿掉 `planned`、補 `boss`、`island.boss`、`island.dots`（依關卡 order，對內層 map_chem 座標）；關卡寫進 `GW_LEVELS`（region:'acid'）。
2. 全新區域：在 `GW_REGIONS` 加一筆，並把 id 加進對應群島的 `regions`。島的美術：重畫該群島內層圖（generate_image 參考原圖，同構圖加一座島 → 跑 make_grey.py → 該層 poly 重新對一次），或用獨立島圖 `island.img:{color,grey,x,y,w,h}` 放在內層圖的空白天空處（必要時放大該層 `focus`）。
3. 新群島：`GW_ARCHIPELAGOS` 加一筆（總覽圖也要重畫出它）。

### 去色程式（產生 *_grey；群島版整合在 work/archi/make_grey.py）
```python
from PIL import Image, ImageOps, ImageDraw, ImageFilter, ImageEnhance; import random, math
c=Image.open('map_color.png').convert('RGB'); g=ImageOps.grayscale(c)
g=ImageEnhance.Brightness(ImageEnhance.Contrast(g).enhance(.85)).enhance(.82)
g=Image.merge('RGB',[g.point(lambda v:int(v*.97+4))]*2+[g.point(lambda v:int(v+8))])
random.seed(7); ov=Image.new('L',c.size,0); d=ImageDraw.Draw(ov)
def crack(x,y,a,n,w):
    for i in range(n):
        a+=random.uniform(-.6,.6); L=random.uniform(10,26); nx,ny=x+math.cos(a)*L,y+math.sin(a)*L
        d.line([(x,y),(nx,ny)],fill=random.randint(120,200),width=w)
        if random.random()<.18 and w>1: crack(nx,ny,a+random.choice([-1,1])*random.uniform(.6,1.2),n//2,1)
        x,y=nx,ny
for _ in range(26): crack(random.uniform(0,c.width),random.uniform(0,c.height),random.uniform(0,6.28),random.randint(6,16),2)
g=Image.composite(Image.new('RGB',c.size,(18,16,20)),g,ov.filter(ImageFilter.GaussianBlur(.6))); g.save('map_grey.webp',quality=80)
```

## 10. 登入與開場（12-22）
- 登入：key art `img/keyart.webp`（灰階群島＋學生背影＋遠方夜鴞，原圖 design/map/login_keyart.png）、霧飄移、金光閃爍、紫色像素雜訊、標題金屬字＋偶發紫色故障；登入卡＝黃銅／羊皮紙「格物者識別證」。
- 開場：背景＝灰階地圖（慢推鏡＋霧＋雜訊）；學生先慌張（`stu_panic`，抖動）→ 最後下定決心（`stu`，思考姿勢）；`stu_cheer` 只留給過關。台詞 `who:'@me'` 會顯示「你（姓名）」。台詞都是草稿。

## 11. 區域魔王關（12-22：光域魔王「燈塔頂・守燈人」）
- 檔案：`web/boss/lightboss.html`（原始檔 `prototype/src/lightboss.body.html`＋`prototype/build_lightboss.py`；CSS 沿用 level1 template 的 head，結尾插入 `src/zapfx.js`）。圖：`prototype/assets/lightboss_bg.png`、`keeper_corrupt.png`、`keeper_pure.png`（build 時左右翻轉）。
- levels.js 的 `boss`：`{id:'light-boss', title, url:'../boss/lightboss.html', status:'ready', level:'lightboss', sage:'keeper'}`。`level`＝關卡 postMessage 用的代號，`sage`＝淨化後得到的智者協助卡。開啟條件不變（區域完成，或 dev／教師 forcedBoss）。
- 魔王關一樣用 `type:'gw-level'`：`cleared` 的 data 多 `sage:'keeper'`、`fragment:'燈塔的光'`；`timeout`、`wrong`、`progress`（每階段 step 1–3）、`exit`（過關/時間到卡片上的「返回地圖」）。
- 外殼（index.html）：`cur.kind==='boss'` 也收訊息 → `onBossBeaten(b,data)` 記 `prog.bossBeaten[b.id]`，並在 `prog.sages[sage]={at,from,used:null}` 記一張智者協助卡（使用流程尚未做）；`timeout` 記 attempts 並回地圖。`status:'ready'` 的魔王不顯示「標記過關（測試）」（devFlags.mark 時才顯示）。
- 測試按鈕：單獨開檔（沒有 gw=1）、網址 `#…&debug=1`／`?debug=1`、或外殼網址有 `?dev=1` 時出現（筆記出現、剩 65 秒、自動解開這一段、直接淨化、直接時間到）。自動測試介面 `window.__lb`。
- 三階段（8 分鐘）：反射（兩面鏡子把杖頭紫光反射回燈罩冠右片透鏡；隨機佈局保證 1 面鏡子打不到、2 面打得到）→ 透鏡（凸/凹兩片不標名，凸透鏡沿月光導軌移到「透鏡到鎖頭＝焦距」熔掉鎖）→ 色光（四座色光燈、色片紅綠藍黃，照到左片透鏡的色光相加三色相等＝白光；一座被紫晶擋住）。每階段後法則宣告（錯 −20 秒、錯兩次出提示）。

## 12. 教師端＋連線上課模式（2026-12-23 第一階段）
- 教師端：`web/gw/teacher.html`（線上 https://drizzrt.github.io/optics-escape/gw/teacher.html）。學生：`/gw/?room=1234`，或登入卡填「房間代碼」。沒填代碼＝單機模式（localStorage，**完全不載入 gwnet.js、不連 Firebase**；公開版走這條）。
- 試玩不連網：兩邊網址都加 `?demo=1`（同一個瀏覽器不同分頁，localStorage＋BroadcastChannel 模擬）。測試 `work/gw-class/test_class.py W H [--shots]`。
- 連線層 `web/gw/gwnet.js`（ES module，外殼用 `import()` 動態載入）：路徑式 get/set/update/on，Firebase 與 demo 同一組；房間邏輯 createRoom/verifyTeacher/setControl/sendCmd/removeSeat/clearRoom/claimSeat、progToNet/progFromNet。教師密碼雜湊 `sha256('gewujing:'+代碼+':'+密碼)`（和舊光之學徒不同）。
- 資料 `gwrooms/{代碼}`（舊光之學徒仍用 `rooms/`，互不影響）：`teacherHash`、`proof/{hash}`、`control{status,levels,thumbs,focus,createdAt,startedAt,endedAt,ts}`、`players/{座號}`（即時狀態：where 目前關卡 id 或 map/result、timeLeft、state、wrongs、cleared、assisted、totalTime、online、lastSeen）、`prog/{座號}`（進度，fragments 存成 {id:序號}）、`cmd/{座號}{n,cmd,lv,ts}`、`thumbs/{座號}`、`big`。座號限 01–60（＝每房上限 60 人）。規則在 `web/database.rules.json` 的 `gwrooms`。
- `control.levels`＝本場開放的關卡/魔王 id（逗號分隔，例 `light1,light2,light-boss`）。外殼 `allowed(id)`：只顯示/只能玩勾選的；沒勾任何東西的區域顯示「本場未開放」；勾了的區域魔王照常「本區勾選的關卡全修復後開啟」（手動開魔王＝第二階段）。
- 狀態：lobby／paused → 外殼蓋「等待老師開始／老師暫停中」並送關卡 `gw-cmd pause`；ended → 關閉關卡、顯示「本場成績」；ended→running（重新開放）回地圖。
- 協助（教師格子按鈕／放大畫面）：寫 `cmd/{座號}`（n 遞增），學生外殼執行一次並記 `prog.cmdN`、`prog.teacher.assists[id]`：
  - `hint` → `gw-cmd hint`；`addTime` → `gw-cmd addTime sec:60`（關卡還在開場對話時外殼每 2 秒重送，最多 30 次）
  - `skip` → 外殼直接記 `cleared[id]={assisted:true,…}`（也給記憶碎片），關閉關卡；地圖與清單顯示「協／老師協助」（虛線圈、不發光）。
- 小畫面：`control.thumbs`（預設關）開時外殼每 5 秒向關卡要 `thumb`；教師點格放大時 `control.focus=座號`，該生每 1.5 秒送 640×357 到 `big`。
- 學生不在關卡裡（地圖／成績頁，12-23）：沒有關卡 canvas，外殼 `mapThumb(big)` 自己畫一張地圖縮圖（灰階地圖＋各區修復比例上色、失序點／魔王狀態、目前選的區域框、左上字條「地圖・光域 2/7」）。同樣的節奏（小 5 秒、放大 1.5 秒），但畫面沒變就不重送（小畫面最多 30 秒補一次、放大 10 秒）；小約 4.5 KB、大約 30 KB。

### 外殼 → 關卡：`gw-cmd`（`prototype/src/gwcmd.js`，光域七關、mech1、lightboss 共用）
```js
iframe.contentWindow.postMessage({type:'gw-cmd', cmd:'pause', on:true}, '*')   // 整個迴圈停（計時不走），音效 suspend
{type:'gw-cmd', cmd:'hint'}            // 把提示計時推到 HINT_AT（魔王推 phaseT），由關卡原流程點亮筆記
{type:'gw-cmd', cmd:'addTime', sec:60} // timeLeft += sec（計時中才有效）
{type:'gw-cmd', cmd:'thumb', big:false}
```
關卡回（`type:'gw-level'`）：`status`（每秒 `{state,timed,timeLeft,elapsed,wrongs,hints,paused}`）、`assist`（`{cmd,ok,adj}`；adj＝hint 推進的 elapsed 秒數，外殼從成績扣回）、`thumb`（`{img,big}`）。
- 只在 iframe 內且 `#…gw=1` 時作用。插入：`build_levels.py`（bridge.js 之後）、`build_mech1.py`／`build_lightboss.py`（先寫 `window.__GWID`）。**新關卡**：沿用 `state/timeLeft/elapsed/wrongs/hintReady/HINT_AT/loop/lastT/cv/ac` 這組全域變數名就能直接插 gwcmd.js；跳關不需要關卡支援。
- 注意：關卡 JS（含註解）裡不能出現字面的 `</script>`。

### Firebase 規則
`web/database.rules.json`（舊 `rooms` ＋新 `gwrooms`）整份貼到 Firebase 主控台 → Realtime Database → 規則 → 發布。沒貼之前：連線模式建房會 PERMISSION_DENIED，單機模式不受影響。

## 13. 生命值與背包（2026-12-30 第一階段：外殼＋教師端＋光域七關＋光域魔王）
全格物境共用（單機公開版也有），取代「答錯扣 20 秒」；倒數計時保留。

### 規則（用戶 12-30 定案）
- 滿血 100。關卡每送一次 `wrong`（試錯一次）外殼扣 **15**；`hurt{amount}` 扣 amount。
- 過關依**本次進關**外殼記到的 wrong 數給回血劑：0 錯 3 瓶、1–2 錯 2 瓶、3 錯以上 1 瓶（只有第一次過關給，重玩不給——用戶 12-30 06:08；老師跳關／測試標記不給）。背包最多 **5** 瓶，滿了顯示「背包已滿」。
- 回血劑 +30（不超過 100），放背包，玩家點左上（地圖上左下）的 🧪 按鈕打開背包才使用；關卡內、地圖上都能用。
- 歸零＝死亡：外殼先送關卡 `gw-cmd pause` → 「生命值耗盡」畫面（暗紅）→ 背包清空、血量設為 25（DEATH_HP，用戶 12-30 06:08：死亡約等 5 分鐘回到 50）→ 按「返回地圖」關閉關卡。`attempts[id].deaths` +1。
- 地圖上（不在關卡、不在死亡畫面）每分鐘 +5；血量 **≥ 50** 才能進入關卡／魔王（不足時 toast 顯示還要等多久）。
- 低血量（< 30）：血條閃紅；關卡中由 gwcmd.js 用關卡自己的 `sfx.beat` 播心跳（剩 60 秒倒數心跳在播就不重複）；回到地圖時外殼用自己的音訊播約 6 秒心跳。扣血時畫面邊緣紅閃。
- 外殼數值常數在 index.html：`HPMAX, DMG_WRONG, POT_HEAL, POT_MAX, REGEN, REGEN_MS, ENTER_MIN, DEATH_HP`。

### 存檔欄位
- `prog.hp`（0–100）、`prog.pot`（0–5）、`prog.hpAt`（從這個時間戳起在地圖上累積回血；進關時設 null，離開關卡時設現在）。重新整理不回滿；離線時間只要人在地圖狀態就算進回血（在關卡中重新整理 → 從重登時算起）。
- 單機：localStorage `gw.v1.p.<座號>.<姓名>`；連線：Firebase `prog/{座號}` 的 `hp、hpAt、pot`、`attempts/{id}/deaths`；`players/{座號}` 另寫 `hp、pot` 給教師格子（獨立一次 update，失敗不影響其他狀態）。
- **Firebase 規則要更新**（web/database.rules.json 已改：control.deathMode、players.hp/pot、prog.hp/hpAt/pot、attempts.deaths、cmd 'heal'）。規則沒更新前：學生端自動改存不含生命值的舊格式（血量只留在該平板記憶體、重新整理會回滿），教師端「死亡後」設定與回滿血按鈕會出現 PERMISSION_DENIED。

### 外殼 → 關卡
`{type:'gw-cmd', cmd:'hp', hp, max}`：血量變化時，以及每次收到關卡 `status` 而上次送的值不同時送。關卡可選擇顯示；gwcmd.js 用它決定低血量心跳。

### 關卡端（gwcmd.js，gw 模式才作用）
- `penalty()` 改成不扣時間，只跳「－15 生命」。單獨開檔／舊 __optics 模式維持 −20 秒。
- **防亂按閘門** `window.__gwGate(key, ok, label, failMsg, pos)`：關卡裡先定義
  `const gwGate=(k,ok,...a)=>window.__gwGate?window.__gwGate(k,ok,...a):ok;`
  再把「碰到正確就自動過關」的條件包起來：`if(gwGate('lens', lensHit, '⚡ 啟動感光鎖', '光沒打中感光鎖……')){…原流程…}`。
  每幀呼叫時舞台左下（pos：`br` 右下、`bc` 中下、`tl`）出現測試按鈕；按下時 ok 為真 → 之後回傳 ok（原本的 hitT 累積／過關流程照舊接續，按鈕顯示「測試中…」）；ok 為假 → 試錯一次（wrongs+1、sfx.wrong、「－15 生命」、say(failMsg)）。測試成功後器材又被移開 → 閘門自動解除，要再按一次。
- `window.__gwFail(msg)`：關卡自己判定的試錯。光域七關的 wrong 由 GWPORT 輪詢 `wrongs` 送出；沒有 GWPORT 的關卡（魔王）由 gwcmd 直接送 `wrong`。
- **新關卡**：把每個自動判定點都包 gwGate（或改成自己的確認鈕，失敗 `wrongs++` 並送 wrong）；選擇題每次選錯都要 wrongs++。持續掉血的關卡送 `hurt`，死亡一律由外殼處理（關卡不必自己判斷死亡）。

### 光域各關（12-30）
| 關 | 改成按鈕判定 | 其他 |
|---|---|---|
| 1 地下暗房 | 感光鎖：⚡ 啟動感光鎖（12-30 09:10 起改為雷射發射開關，見下「雷射關」）（對準後不再自動亮；鎖的光環與整條光束要測試成功才出現，粉筆灰照出的光路、紙板小孔紅點照舊） | 針孔密碼、觀念題本來就是按鈕判定 |
| 2 鏡子迴廊 | 感光鎖：⚡ 啟動感光鎖 | 碰到警報網仍只是麻痺 1.6 秒，不算試錯 |
| 3 水族箱 | （發射夾臂本來就是按鈕） | 第 2 次起夾空＝試錯一次（第 1 次夾空是刻意的教學時刻不扣）；被電鰻電到不算 |
| 4 海市蜃樓 | 感光鎖：⚡ 啟動感光鎖 | |
| 5 鎖孔暗房 | 不改 | 密碼本來就是按鈕；燒繩要把凸透鏡穩定停在焦點 1.5 秒（停留型判定，亂拖不會碰巧過） |
| 6 彩虹門 | 三道鎖：⚡ 啟動三道鎖；白光：⚪ 測試：合成白光 | 燈謎密碼本來就是按鈕 |
| 7 稜鏡工坊 | 縮光鎖：⚡ 測試縮光鎖；主鎖：⚡ 測試主鎖 | 兩題觀念題照舊 |
| 光域魔王 | 第一段反射：⚡ 測試：打中燈罩；第三段色光：⚪ 測試：淨化白光（按鈕在右下，避開左下鏡架／色片架） | 第二段透鏡（量焦距 2.5 秒、熔鎖 2 秒）是停留型，不改；90 秒重置照舊 |

### 雷射關：發射開關＋能量＋模擬光線眼鏡（12-30 09:10 用戶定；gwcmd.js `window.__gwLaser`，gw 模式才作用）
- 雷射砲平常**不出光**；調好器材按「🔴 發射」才射出，光沿實際光路畫出約 **1.8 秒**後熄滅。發射中不能再發射。
- 發射當下光路打到**監視眼（eye）或雷射柵欄（grate）**＝試錯一次（wrongs+1 → 外殼扣 15）＋紅閃、畫面震動、低音；打到**鎖**＝解鎖（接原本 hitT→過關流程）；**空射**不扣血，只扣 1 發能量。
- 能量：每段 **5 發**；用完後每 **30 秒**自動充 1 發；打中鎖（過一道鎖）回滿。按鈕下方顯示 ⚡⚡⚡⚡⚡／「充能 N 秒」。
- 👓 模擬光線眼鏡：每關 **3 次**、每次 **20 秒**，虛線半透明模擬光路（跟著器材即時變化，經過眼睛／柵欄的那段與終點標紅）；不觸發鎖、不扣血；戴著時舞台有青色鏡框＋倒數。重新進關（iframe 重新載入）次數重置。
- 常數在 prototype/src/gwcmd.js：`LZ_ENERGY=5, LZ_REGEN=30, LZ_FIRE=1.8, GLASS_USES=3, GLASS_SEC=20`。
- 關卡端寫法：`const gwLaser=(k,o)=>window.__gwLaser?window.__gwLaser.frame(k,o):{beam:true,sim:false,ok:!!o.hit,ev:null,gw:false};`
  每幀 `LZ=gwLaser(key,{hit, bad:'eye'|'grate'|null, badMsg, missMsg, pos})` → `LZ.beam`（畫真光束）、`LZ.sim`（呼叫 `__gwLaser.drawSim(ctx, pts, bad, t)` 畫模擬光路）、`LZ.ok`（打中鎖→原過關流程）、`LZ.ev`（按下後第一幀 'lock'|'bad'|'miss'，可接關卡自己的警報動畫）。pos 同 __gwGate（''左下、br、bc、tl）。
  單獨開檔／舊模式：wrapper 回傳 beam:true、ok=hit → 原手感。
- 測試鉤子：`__gwLaser.st`（energy, regen, firing, glass, glassT, key, armed）、`__gwLaser.ff(秒)`（快轉充能與眼鏡）、`__gwLaser.fire()`、`__gwLaser.glasses()`。測試 `work/hp/test_laser.py W H [a|b|c]`。
- 套用：第 1 關感光鎖（無監視眼）、第 2 關感光鎖（夜鴞之眼＝eye、紫色警報網＝grate；平常碰到不再麻痺）、第 4 關感光鎖（按鈕在左上 tl，避開火焰槍標籤）、第 7 關縮光鎖＋主鎖（主鎖段監視眼＝eye；平常不再觸發警報）、魔王第一段打中燈罩（按鈕右下 br；紫晶吸光／打到守燈人＝空射）。
- 不套用：第 3、5 關（規格排除）；第 6 關（三道鎖是天窗陽光經稜鏡分光、第三步是三道鎖自己射出的色光合成白光，沒有雷射砲也沒有監視眼／柵欄）與魔王第三段（色光燈亮度＋色片調色，要一直看得到混色才能調）→ 維持原本的測試按鈕閘門。
- 外殼：有生命值時關卡 iframe 上方讓出 58px（`body.hpon:not(.onmap) #play{padding-top:58px}`），血條／背包不再蓋到關卡左上座號牌（寬螢幕時原本會重疊）。

### 教師端（teacher.html）
- 上方「死亡後：等待回血／瞬間回滿」→ `control.deathMode`（'wait'｜'full'，預設 wait）。瞬間回滿：死亡畫面照樣出現、背包照樣清空，血量直接 100。
- 「❤ 全班回滿血」：一次 update 對每個座號寫 `cmd/{座號}={n, cmd:'heal', lv:'hp'}`（gwnet.js `sendCmds`）；每格「❤回滿」與放大畫面「❤ 回滿血」送單人。學生端收到 heal → 血量 100（背包不變），離線學生下次連上時生效。
- 每格標題列顯示「❤血量」（綠 ≥60、黃 ≥30、紅 <30），死亡中格子紅框；成績表／CSV 多「生命耗盡（次數）」。

### 開發工具（?dev=1）
地圖左下開發工具多：設定血量、＋1 回血劑、快轉回血 5 分鐘。測試介面 `window.__hp`（`hp, pot, set(v), ff(分鐘), dying`）。測試腳本 `work/hp/test_hp.py W H`（單機全流程）、`work/hp/test_teacher.py W H`（?demo=1 教師端）。
