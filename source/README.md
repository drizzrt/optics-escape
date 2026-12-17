# 原始檔備份

- `design/`：設計筆記、劇情（story.md）、示意圖
- `prototype/src/`：各關原始碼（levelN.body.html 等），`prototype/build_levelN.py` 產生單關試作檔
- `prototype/assets/`：美術圖檔
- `prototype/audio/`：背景音樂與配音（`voice/lines.json` 台詞表、`voice/*.mp3` 每句一檔、`synth.py` 等工具）
- 網站本體在 repo 根目錄（index.html 學生端、teacher.html 教師端、solo.html 單機試玩），關卡由 `tools/build_levels.py` 從 `source/prototype/src` 重建

未放：錄音原始 wav、單關試作的 html 與截圖（都可重新產生）。
