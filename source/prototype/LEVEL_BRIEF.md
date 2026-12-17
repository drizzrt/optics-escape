# 光學密室逃脫：關卡試作共同規格（給每位實作者）

專案根目錄：/workspace/projects/eb3a70b5-a4e7-4e07-bf90-a577486a6d46
劇情：design/story.md（《光之學徒：夜鴞封鎖》）。設計：design/optics-escape-design.md。

## 參考實作（一定要先讀）
- prototype/src/level2.body.html ＋ prototype/build_level2.py → prototype/level2-mirror.html（最新、最乾淨的範本）。
  CSS 沿用 prototype/src/level1.template.html 的 <head>（build 腳本取 `</head>` 前內容）。
- prototype/src/level1.template.html（第 1 關，有密碼鍵盤＋相機面板、紙板拖曳，可參考輸入密碼 UI）。
- 直接複製 level2.body.html 當起點，保留：登入、HUD（座號姓名／答錯／計時＋六個關卡圓點，第 N 個用 class cur）、對話系統 playDialog（WHO：lin=林博士平靜, owl=夜鴞, me=玩家學生, sys=旁白）、owlSay 夜鴞彈出嘲諷、say 學生泡泡、學生角色 idle/panic/cheer（左下）、音效 sfx、最後 60 秒紅色脈動＋心跳、最後 10 秒震動、時間到鐵捲門封鎖畫面、提示筆記（elapsed 120 秒時在牆上出現發光的「光之筆記・第 N 頁」，點了開 hintBox）、觀念題（4 選 1，答錯扣 20 秒顯示 -20 秒，錯 2 次出提示）、正解後開門動畫→結局對話→勝利畫面（筆記 N/6、稜鏡碎片 N/6）、測試按鈕（跳到筆記出現、跳到剩 65 秒、自動解開）。
- 時間到：lock 畫面寫「正式版會退回第 N-1 關…試作版直接在本關重來，佈局會換新」。每次重來佈局隨機。
- 不要在單關勝利畫面放「科學小註」或「正式版…」字樣。

## 美術
- 風格＝暗色手繪蒸氣龐克復古實驗室，和 prototype/assets/bg_mirror.png、bg_darkroom_nocannon.png 一致。新背景用 generate_image，image_paths 帶 bg_mirror.png 當風格參考，16:9，**中間要留空**放可互動物件，右側同樣一扇鐵門帶圓形黃銅感光鎖（門的位置盡量和參考一樣，方便沿用 DOOR/LENS 座標；生成後用 read_file 看圖，量出門與鎖在 1024×571 畫布上的座標）。不要文字、不要人物。
- 道具精靈用 generate_image（transparent_background: true），生成後在 1024×571 合成檢查。
- 可用素材在 prototype/assets/：chr_owl.png、chr_drlin_cut.png（平靜）、chr_drlin_scared_cut.png（驚恐）、chr_idle/panic/cheer.png、spr_cannon.png（雷射砲，朝右）、spr_mirror.png。
- 新素材存進 prototype/assets/，檔名加關卡前綴（如 bg_aquarium.png）。

## 交付
- prototype/src/levelN.body.html、prototype/build_levelN.py、prototype/levelN-xxx.html（單檔、圖 base64 嵌入，< 1.5 MB）、prototype/levelN-preview.png（遊戲中有代表性的截圖）。
- 用 playwright（chromium.launch(args=['--no-sandbox'])，viewport 1180×760）跑完整流程：登入→跳過對話→自動解開→觀念題→勝利，確認無 pageerror；用 read_file 目視檢查截圖（文字重疊、物件位置、光線是否合理），有問題就修。
- 隨機佈局要用程式驗證 200 次都可解。
- 物理要正確（國中理化範圍；需要誇大時在程式註解說明）。
- 完成後回報：檔案路徑、玩法一段話、觀念題與答案、已知問題。不要寄信、不要上傳任何地方、不要改別關的檔案。
