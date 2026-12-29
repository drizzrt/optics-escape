# 物質域關卡實作共同規格（2026-12-28，給 matter1–matter7 實作者）

專案根目錄：/workspace/projects/eb3a70b5-a4e7-4e07-bf90-a577486a6d46
你只做被指派的那一關（matterN）。設計細節在 design/matter-ideas.md 的「第N關」段落（Hark 草案，細節你可以判斷調整讓它好玩、物理正確、唯一解，回報時說明你的判斷）。

## 範本（一定要先讀）
- 機械第1關＝最新範本：prototype/src/mech1.body.html ＋ prototype/build_mech1.py → prototype/mech1-lever.html、web/mech/mech1.html。
- 複製成 prototype/src/matterN.body.html、prototype/build_matterN.py（輸出 prototype/matterN-xxx.html 並複製到 web/matter/matterN.html；資料夾不存在就建立）。保留 mech1 的全部骨架：
  - 格物境介面（web/gw/LEVEL_API.md §1–2）：讀 hash seat/name，gw=1 跳過登入；postMessage type:'gw-level'，level:'matterN'，event cleared/timeout/wrong/progress/exit。
  - build 腳本插入 window.__GWID='matterN' ＋ src/gwcmd.js ＋ voice_inject.js()（照 mech1 寫法）。
  - HUD、計時（每關 5 分鐘）、對話系統（lin 林博士男、owl 夜鴞人型兜帽瓷面具、me 學生、sys 旁白）、夜鴞嘲諷彈窗、學生 idle/panic/cheer、音效、最後 60 秒紅脈動、時間到夜鴞格式化成像素碎片、120 秒後出現筆記、觀念題（4 選 1，答錯扣 20 秒，錯 2 次提示）、過關＝灰階石室從機關處恢復色彩、燈亮＋林博士記憶碎片（2 句＋旁白 1 句，自己寫，延續博士童年/父親的溫暖回憶）、測試按鈕（跳筆記、剩 65 秒、自動解開）。
  - iPad 尺寸自動重算（resize/visualViewport/輪詢 fit、touch-action:manipulation），照 mech1。
  - 器材優先於筆記區的點擊判斷（避免器材疊在筆記上點不到）。
  - JS 註解裡不能寫字面 </script>。
- 角色圖沿用 build_mech1.py 的 spr() 寫法（chr_lin_m.png、chr_lin_m_scared.png、chr_nox_human.png、chr_idle/panic/cheer.png）。

## 美術
- 暗色手繪蒸氣龐克復古風，和 prototype/assets/mech1_bg_front.png 一致（正面平視、中間留空放可互動物件、不要文字和人物）。新背景用 generate_image，image_paths 帶 mech1_bg_front.png 當風格參考。道具精靈 transparent_background:true。
- 新素材存 prototype/assets/，檔名前綴 matterN_。單檔 < 1.5 MB。
- 畫面要用圖說話：力氣條爆表、東西碎、繩子不夠長等。

## 教學
- 國中理化範圍、台灣用語：原子序＝質子數、質量數＝質子＋中子、電子排布 2、8、8（只到原子序 20）、陽離子/陰離子、化學式下標、多原子離子加括號、電解質（水溶液可導電，因解離出離子）、化學反應式係數配平與質量守恆。
- 粒子顏色統一：質子紅、中子灰、電子藍光點。離子拼圖：中性原子平邊；失電子＝凹槽（陽離子）、得電子＝凸齒（陰離子），凹凸數＝電荷數；多原子離子為整塊方框。旁邊一定顯示電荷符號（Na⁺、O²⁻）。
- 每關的題目從 design/matter-ideas.md 的題庫隨機抽（每人不同），題庫寫成 JS 陣列放在關卡檔最上方註解「題庫」區塊，方便老師日後加題。用程式驗證全部題目可解、答案唯一正確（例如化學式比例為最簡整數比、配平係數最簡）。
- 核心玩法要用拖曳與即時動畫回饋（元素牌翻轉、原子核不穩抖動冒火花、電子繞軌、拼圖卡合、燈泡亮、天平傾斜），不是純選擇題。音效 Web Audio 合成，有靜音鍵。

## 不准做
- 不要改別的檔案：src/gwcmd.js、voice_inject.py、level1.template.html、web/gw/*（含 levels.js）、其他關。不要 git、不要推、不要寄信。
- 不要錄配音（新台詞沒有音檔沒關係，字幕照常顯示）。

## 驗證
- playwright（chromium.launch(args=['--no-sandbox'])，viewport 1180×760 與 820×1180 各一次）：登入→跳過對話→實際操作解開（不要只按自動解開）→觀念題→過關，無 pageerror；另測 #seat=07&name=測試&gw=1 會跳過登入、過關有送 cleared。截圖用 read_file 目視檢查文字重疊與物件位置。
- 環境：若 playwright 缺 lib，見 memory/workflow-log.md（LD_LIBRARY_PATH=/tmp/libs/x/usr/lib/aarch64-linux-gnu，NotoSansTC 字型放 ~/.fonts）。測試 http server 用 port 0。
- 截圖存 prototype/matterN-preview.png。

## 回報
檔案路徑、玩法一段話、觀念題與答案、記憶碎片台詞、題庫數量與隨機驗證結果、已知問題。卡關超過兩次就回報現況，不要無限重試。

## 物質域補充
- 範本 mech1 已修好兩個 bug（對話頭像那行、dlgDone 清空），直接沿用；sound4 有靜音鍵寫法可參考（prototype/src/sound4.body.html）。
- 場景：「物質域」＝浮空島上的蒸氣龐克煉金熔爐工坊（玻璃燒瓶、元素週期表銅板、熔爐、粒子艙、電極水槽），暗色手繪同 mech1 風格；背景用 mech1_bg_front.png 當風格參考生成。
- 過關恢復色彩＋記憶碎片照做（林博士童年＋父親：廚房撒鹽、生鏽的腳踏車、蘇打粉發糕、鹽水電池、煙火顏色等；七關各自不同，不要重複）。
- 其他平行實作者同時在做 matter1–7，只碰自己的檔案。
