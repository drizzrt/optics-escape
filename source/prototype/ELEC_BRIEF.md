# 電磁域關卡實作共同規格（2026-12-28，給 elec1–elec7 實作者）

專案根目錄：/workspace/projects/eb3a70b5-a4e7-4e07-bf90-a577486a6d46
你只做被指派的那一關（elecN）。設計細節在 design/elec-ideas.md 的「第N關」段落（Hark 草案，細節你可以判斷調整讓它好玩、物理正確、唯一解，回報時說明你的判斷）。

## 範本（一定要先讀）
- 機械第1關＝最新範本：prototype/src/mech1.body.html ＋ prototype/build_mech1.py → prototype/mech1-lever.html、web/mech/mech1.html。
- 複製成 prototype/src/elecN.body.html、prototype/build_elecN.py（輸出 prototype/elecN-xxx.html 並複製到 web/elec/elecN.html；資料夾不存在就建立）。保留 mech1 的全部骨架：
  - 格物境介面（web/gw/LEVEL_API.md §1–2）：讀 hash seat/name，gw=1 跳過登入；postMessage type:'gw-level'，level:'elecN'，event cleared/timeout/wrong/progress/exit。
  - build 腳本插入 window.__GWID='elecN' ＋ src/gwcmd.js ＋ voice_inject.js()（照 mech1 寫法）。
  - HUD、計時（每關 5 分鐘）、對話系統（lin 林博士男、owl 夜鴞人型兜帽瓷面具、me 學生、sys 旁白）、夜鴞嘲諷彈窗、學生 idle/panic/cheer、音效、最後 60 秒紅脈動、時間到夜鴞格式化成像素碎片、120 秒後出現筆記、觀念題（4 選 1，答錯扣 20 秒，錯 2 次提示）、過關＝灰階石室從機關處恢復色彩、燈亮＋林博士記憶碎片（2 句＋旁白 1 句，自己寫，延續博士童年/父親的溫暖回憶）、測試按鈕（跳筆記、剩 65 秒、自動解開）。
  - iPad 尺寸自動重算（resize/visualViewport/輪詢 fit、touch-action:manipulation），照 mech1。
  - 器材優先於筆記區的點擊判斷（避免器材疊在筆記上點不到）。
  - JS 註解裡不能寫字面 </script>。
- 角色圖沿用 build_mech1.py 的 spr() 寫法（chr_lin_m.png、chr_lin_m_scared.png、chr_nox_human.png、chr_idle/panic/cheer.png）。

## 美術
- 暗色手繪蒸氣龐克復古風，和 prototype/assets/mech1_bg_front.png 一致（正面平視、中間留空放可互動物件、不要文字和人物）。新背景用 generate_image，image_paths 帶 mech1_bg_front.png 當風格參考。道具精靈 transparent_background:true。
- 新素材存 prototype/assets/，檔名前綴 elecN_。單檔 < 1.5 MB。
- 畫面要用圖說話：力氣條爆表、東西碎、繩子不夠長等。

## 教學
- 單位：電壓 V、電流 A（或 mA）、電阻 Ω、電功率 W、電能 度（kWh）或 J。用國中說法（例如「電流由正極流出」、安培右手定則）。
- 核心玩法：拖導線／元件組電路或調旋鈕→即時計算並動畫（燈亮度、電流流動光點、安培計伏特計指針、短路冒煙火花、保險絲熔斷、磁力吸起鐵塊）。電路計算要正確（可寫小型節點分析），錯了看得到哪裡錯。音效可用 Web Audio 合成（電流嗡聲、火花），有靜音鍵。
- 每人參數隨機，用程式驗證 200 次以上都可解且唯一解（設計要求唯一的話）。物理要正確（國中理化範圍）。

## 不准做
- 不要改別的檔案：src/gwcmd.js、voice_inject.py、level1.template.html、web/gw/*（含 levels.js）、其他關。不要 git、不要推、不要寄信。
- 不要錄配音（新台詞沒有音檔沒關係，字幕照常顯示）。

## 驗證
- playwright（chromium.launch(args=['--no-sandbox'])，viewport 1180×760 與 820×1180 各一次）：登入→跳過對話→實際操作解開（不要只按自動解開）→觀念題→過關，無 pageerror；另測 #seat=07&name=測試&gw=1 會跳過登入、過關有送 cleared。截圖用 read_file 目視檢查文字重疊與物件位置。
- 環境：若 playwright 缺 lib，見 memory/workflow-log.md（LD_LIBRARY_PATH=/tmp/libs/x/usr/lib/aarch64-linux-gnu，NotoSansTC 字型放 ~/.fonts）。測試 http server 用 port 0。
- 截圖存 prototype/elecN-preview.png。

## 回報
檔案路徑、玩法一段話、觀念題與答案、記憶碎片台詞、隨機驗證結果、已知問題。卡關超過兩次就回報現況，不要無限重試。

## 電磁域補充
- 範本 mech1 已修好兩個 bug（對話頭像那行、dlgDone 清空），直接沿用；sound4 有靜音鍵寫法可參考（prototype/src/sound4.body.html）。
- 場景：「電磁域」＝浮空島上的蒸氣龐克電機工坊（特斯拉線圈、銅線、燈泡、配電盤），暗色手繪同 mech1 風格；背景用 mech1_bg_front.png 當風格參考生成。
- 過關恢復色彩＋記憶碎片照做（林博士童年＋父親：修燈泡、冬天毛衣靜電、羅盤、腳踏車發電燈等；七關各自不同，不要重複）。
- 其他平行實作者同時在做 elec1–7，只碰自己的檔案。
