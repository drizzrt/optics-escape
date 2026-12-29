# 生命值＋背包系統 第一階段施工規格（12-30 用戶同意開工：外殼＋光域）

專案根：/workspace/projects/eb3a70b5-a4e7-4e07-bf90-a577486a6d46
先讀：web/gw/LEVEL_API.md（全）、memory/PROJECT.md、design/bio-ideas.md 末段（生命值定案）。

## 用戶定案規則（全格物境共用）
- 滿血 100。每「試錯一次」扣 15（取代原本「答錯扣 20 秒」；倒數計時保留）。
- 過關依該關錯誤次數得回血劑：0 錯 3 瓶、1–2 錯 2 瓶、3 錯以上 1 瓶。背包最多 5 瓶（超過不再拿，顯示「背包已滿」）。
- 回血劑 +30（不超過 100），放背包，玩家按了才使用（關卡內、地圖上都可以按）。
- 血量歸零＝死亡：背包清空、關閉關卡、回主地圖（總覽）等待回血。
- 不在關卡裡（地圖上）每分鐘自動 +5。血量 ≥ 50 才能進入關卡／魔王（不足時顯示還要等多久）。
- 連線模式教師端：(a) 設定「死亡後：等待回血／瞬間回滿」切換（存在 control）；(b) 隨時「全班回滿血」按鈕＋每位學生格子／放大畫面「回滿血」按鈕（走既有 cmd 機制）。教師格子顯示每人血量條。
- 血量、背包要存進度（localStorage 單機／Firebase prog 連線），重新整理網頁不回滿；自動回血以時間戳計算（離線時間也算，但只在地圖狀態累積——用「最後離開關卡的時間」與血量一起存即可）。
- 未來會有「毒氣／持續被攻擊持續掉血」的關卡，請在 API 預留：關卡可送 `{event:'hurt', data:{amount, reason}}` 扣任意血量，外殼統一處理死亡。

## 外殼（web/gw/index.html）
- 畫面上常駐血量條（地圖與關卡 iframe 之上都看得到，不擋關卡主要操作，iPad 1024 寬也要可用；建議左上或上方中央小條）＋背包按鈕（藥瓶圖示＋數量），點開選擇使用。
- 低血量（<30）血條閃紅＋心跳音效（可用 WebAudio 簡單合成，不必外部檔案）；扣血時畫面邊緣紅閃。
- 收到 `wrong` → 扣 15；收到 `hurt` → 扣 amount；`cleared` → 依 data.wrongs（或外殼自己記的本次 wrong 數）給藥。
- 死亡動畫可簡單（畫面變暗紅＋「生命值耗盡」字卡＋返回地圖）；關卡 iframe 先收 `gw-cmd pause`。
- 外殼也要通知關卡血量變化：`gw-cmd {cmd:'hp', hp, max}`（關卡可選擇顯示，第一階段不強制）。
- 單機模式（公開版）同樣有生命值系統。
- 更新 LEVEL_API.md：新增 §13 生命值與背包（事件、存檔欄位、gw-cmd hp、hurt、教師控制）。

## 光域 7 關＋光域魔王（web/levels/level1–7、web/boss/lightboss）
- 目前觀念題答錯會 −20 秒：在 gw 模式下（#gw=1）改成不扣時間，只送 wrong（外殼扣血）。單獨開檔／舊 __optics 模式維持原樣。修改點多半在 prototype/src/gwport.js（光域七關共用）與 lightboss.body.html。
- 防亂按：逐關檢查「調整器材碰到正確就自動過關／解鎖」的地方。若學生亂拖可能碰巧過關，改成需要按「測試／確認」按鈕才判定，判定失敗＝試錯一次（送 wrong 扣血＋簡短失敗回饋）。已經是按按鈕判定的不用改。選擇題每次選錯都要送 wrong。每關改了什麼列在回報裡。不要把關卡變得無法過關；保持原本的過關條件與手感。
- 只要「確認」按鈕判定成功的當下就和原本一樣接續流程。

## 建置與驗證
- 流程：改 prototype/src → 對應 build（build_levelN.py 或 web/tools/build_levels.py --no-img，會自動更新 LV_V；lightboss 用 prototype/build_lightboss.py）→ build_offline.py → 同步 source/（照 memory/workflow-log.md 的慣例）。
- playwright（已裝）測：外殼單機登入→進 light1→故意答錯／測試失敗看扣血→過關拿藥→背包使用→死亡回地圖→血量<50 不能進關→等待（可用 dev 工具或改時間加速）。teacher.html + ?demo=1 測回滿血與死亡設定。1024×768、1180×820、1366×1024 不能有 pageerror，畫面元件不重疊關卡關鍵按鈕。截圖自己看過。
- dev 工具（?dev=1）加：設定血量、加藥、快轉回血。
- 推版：clone https://github.com/drizzrt/optics-escape 到 /tmp/oe（已存在就 git pull），cp 變動檔，用 drizzrt noreply email（看 git log 既有 commit 的 author）commit「生命值與背包系統＋光域接上扣血」推 main。用 GitHub connector：shell credentials [{"provider":"github"}]（先載入 _system/github-cli skill）。
- 完成後回報：commit hash、外殼做了什麼、每關改了什麼（哪些改成按鈕判定）、已知問題、建議用戶試玩重點。不要改其他區域的關卡（其他區域仍送 wrong，外殼一樣會扣血，這是預期）。
- 若卡住同一問題超過兩次，停下回報。
