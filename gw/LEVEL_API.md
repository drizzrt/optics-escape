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
| `wrong` | 觀念題答錯一次 | `{q}`（題號，可省略） |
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
區域 `GW_REGIONS`：`id, name, law, color, open, boss{id,title,url}, island{poly,label,boss,dots,img?}`；核心 `GW_CORE`；地圖 `GW_MAP`（見 §9）。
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

## 9. 世界地圖：浮空群島（12-22 改版，取代大腦 SVG）
- 底圖兩張、同一構圖 1376×768：`img/map_color.webp`（全彩修復版，原圖 design/map/map_color.png，以 map_concept_B 為參考生成）、`img/map_grey.webp`（由彩色版**用程式去色＋壓暗＋隨機裂痕**產生，保證每個像素對齊；產生程式在本檔最後）。
- 畫法：最底灰階圖 → 每座「開放」的島疊一層彩色圖，用 SVG `<mask>`（島的多邊形＋高斯模糊羽化，iPad Safari 可用）只露出那座島，透明度依修復比例 → 完成的島加 `glow` 濾鏡＋呼吸。未開放的島：灰霧橢圓（模糊、左右飄）＋紫色像素雜訊（小畫布 1/4 解析度，Path2D clip 在島的多邊形內）。核心島：核心開啟（或 dev 強制開魔王）時整島上色＋紫光脈動。
- 版面：`GW_MAP.focus` 是一定要露出的範圍，畫面以 `min(寬比,高比)` 縮放置中（`fitWorld()`，resize 時重算），露不到的地方用模糊灰階底圖補滿，圖邊用 radial mask 淡出。
- 座標全部用底圖像素（x 往右、y 往下）。調整熱區時可以用 PIL 把多邊形畫在 map_color.png 上檢查。

### 新增一個區域（例如「熱域」）
1. `GW_REGIONS` 加一筆：`{id:'heat', name:'熱域', law:'熱的法則', color:'#ff9a3c', open:false, boss:null, island:{...}}`。
2. 島的美術有兩種做法：
   - **重畫整張地圖**（島多時建議）：用 generate_image，參考圖給 `design/map/map_color.png`，要求「同構圖、在 X 處加一座熱域島」→ 存成 map_color，再跑下面的去色程式產生 map_grey，**全部 poly 都要重新對一次**。
   - **只加一座獨立的島**（不動舊圖）：產生一張透明背景的島圖（彩色），去色得到灰階版，放在天空空白處：`island.img:{color:'img/isle_heat.webp', grey:'img/isle_heat_grey.webp', x, y, w, h}`（x,y,w,h 為底圖座標）。外殼會先畫灰階島，再疊用遮罩露出的彩色島。必要時把 `GW_MAP.focus` 放大到包含它。
3. `island.poly`（熱區＋彩色遮罩）、`label`（名牌）、`boss`（區域魔王菱形）、`dots`（失序點小點，依關卡 order 對應，多出的關卡不畫點但清單照列）。
4. 鎖鏈橋要連到核心：若用獨立島，把鏈橋畫在島圖裡伸向核心方向即可。
5. 開放時把 `open` 改 true；關卡寫進 `GW_LEVELS`（region:'heat'）。沒有 `island` 的區域不會出現在地圖上。

### 去色程式（產生 map_grey）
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
