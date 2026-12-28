# 機械域關卡實作共同規格（2026-12-28，給 mech2–mech6 實作者）

專案根目錄：/workspace/projects/eb3a70b5-a4e7-4e07-bf90-a577486a6d46
你只做被指派的那一關（mechN）。設計細節在 design/simple-machines-ideas.md 的「第N關」段落，**以其中「用戶定」為準**（覆蓋草案）。

## 範本（一定要先讀）
- 機械第1關＝最新範本：prototype/src/mech1.body.html ＋ prototype/build_mech1.py → prototype/mech1-lever.html、web/mech/mech1.html。
- 複製成 prototype/src/mechN.body.html、prototype/build_mechN.py（輸出 prototype/mechN-xxx.html 並複製到 web/mech/mechN.html）。保留 mech1 的全部骨架：
  - 格物境介面（web/gw/LEVEL_API.md §1–2）：讀 hash seat/name，gw=1 跳過登入；postMessage type:'gw-level'，level:'mechN'，event cleared/timeout/wrong/progress/exit。
  - build 腳本插入 window.__GWID='mechN' ＋ src/gwcmd.js ＋ voice_inject.js()（照 mech1 寫法）。
  - HUD、計時（每關 5 分鐘）、對話系統（lin 林博士男、owl 夜鴞人型兜帽瓷面具、me 學生、sys 旁白）、夜鴞嘲諷彈窗、學生 idle/panic/cheer、音效、最後 60 秒紅脈動、時間到夜鴞格式化成像素碎片、120 秒後出現筆記、觀念題（4 選 1，答錯扣 20 秒，錯 2 次提示）、過關＝灰階石室從機關處恢復色彩、燈亮＋林博士記憶碎片（2 句＋旁白 1 句，自己寫，延續博士童年/父親的溫暖回憶）、測試按鈕（跳筆記、剩 65 秒、自動解開）。
  - iPad 尺寸自動重算（resize/visualViewport/輪詢 fit、touch-action:manipulation），照 mech1。
  - 器材優先於筆記區的點擊判斷（避免器材疊在筆記上點不到）。
  - JS 註解裡不能寫字面 </script>。
- 角色圖沿用 build_mech1.py 的 spr() 寫法（chr_lin_m.png、chr_lin_m_scared.png、chr_nox_human.png、chr_idle/panic/cheer.png）。

## 美術
- 暗色手繪蒸氣龐克復古風，和 prototype/assets/mech1_bg_front.png 一致（正面平視、中間留空放可互動物件、不要文字和人物）。新背景用 generate_image，image_paths 帶 mech1_bg_front.png 當風格參考。道具精靈 transparent_background:true。
- 新素材存 prototype/assets/，檔名前綴 mechN_。單檔 < 1.5 MB。
- 畫面要用圖說話：力氣條爆表、東西碎、繩子不夠長等。

## 教學
- 單位一律「公斤重」。本關若有忽略摩擦力，關卡開頭與筆記都要寫明。
- 用戶定的說法：「省力就費時，距離較長；費力就省時，距離較短」。
- 每人參數隨機，用程式驗證 200 次以上都可解且唯一解（設計要求唯一的話）。物理要正確（國中理化範圍）。

## 不准做
- 不要改別的檔案：src/gwcmd.js、voice_inject.py、level1.template.html、web/gw/*（含 levels.js）、其他關。不要 git、不要推、不要寄信。
- 不要錄配音（新台詞沒有音檔沒關係，字幕照常顯示）。

## 驗證
- playwright（chromium.launch(args=['--no-sandbox'])，viewport 1180×760 與 820×1180 各一次）：登入→跳過對話→實際操作解開（不要只按自動解開）→觀念題→過關，無 pageerror；另測 #seat=07&name=測試&gw=1 會跳過登入、過關有送 cleared。截圖用 read_file 目視檢查文字重疊與物件位置。
- 環境：若 playwright 缺 lib，見 memory/workflow-log.md（LD_LIBRARY_PATH=/tmp/libs/x/usr/lib/aarch64-linux-gnu，NotoSansTC 字型放 ~/.fonts）。測試 http server 用 port 0。
- 截圖存 prototype/mechN-preview.png。

## 回報
檔案路徑、玩法一段話、觀念題與答案、記憶碎片台詞、隨機驗證結果、已知問題。卡關超過兩次就回報現況，不要無限重試。
