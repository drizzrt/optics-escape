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

## 3. 舊光之學徒七關（status:'needs-port'）
`web/levels/level1–7.html` 用舊協定（`{__optics:1, lv, type:'ready'|'cleared'|'next'|'retreat'|'status'…}`，外殼送 `{type:'go'}` 自動開始）。外殼已有轉接：`ready→go`、`cleared→過關`、`next→回地圖`、`retreat→timeout`。實測第1關可自動略過登入進入劇情。
移植時（換男博士、人型夜鴞、新配音）改成送 `gw-level`，並把 proto 改 `'gw'`、status 改 `'ready'`。

## 4. levels.js 欄位
`id, region, order, title, law, fragment, url, status('ready'|'no-report'|'needs-port'|'planned'), proto('gw'|'optics'), lv`
區域 `GW_REGIONS`：`id, name, law, color, open, boss{id,title,url}`；核心 `GW_CORE`。
- 區域完成＝該區所有「非 planned」關卡都過關（至少一關）→ 地圖該區全彩＋發光；過程中依比例漸漸上色。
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
- 外殼的讀寫集中在 `loadProg/saveProg`，第二階段換 Firebase 只改這段。

## 6. 尚未做（資料結構已預留）
- **課堂／破關兩模式**：`mode`（'class'|'breakthrough'）。課堂模式將由教師端下發勾選的失序點清單與順序。
- **協助破關**：`cleared[id].assisted=true` 表示老師跳關；`teacher.assists[id]` 預留記錄送提示/加時。
- **手動開魔王**：`teacher.forcedBoss[bossId]=true`（外殼的 bossOpen/coreOpen 已會讀它）。
- **分隊**：`team`（隊名/隊號）。
- 教師端、Firebase、開場/結局動畫、區域專屬恢復色彩畫面、夜鴞面具漸裂：皆未做。

## 7. 開發工具
網址加 `?dev=1`：地圖左下出現「強制開放魔王」「所有關卡顯示標記過關」「清除本人進度」。

## 8. 互動規則
任何 pointerdown 判斷：**器材／互動物件優先，筆記最後**（12-21 課堂試玩教訓）。外殼本身：地圖區域與魔王節點各自接 pointerdown，右側清單與筆記不疊在地圖上。
