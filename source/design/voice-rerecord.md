# 格物境配音狀態（2027-01-02 每晚補錄後：光／魔王／機械／運動／聲域全部有配音，電磁域全部七關有配音，物質域 matter1–5 全部、matter6 部分；待錄 305 句＝物質域 matter6 剩 21＋matter7 30、力域 force1–8 約 238＋）

林博士＝男性（chr_lin_m）。12-22 老師決定換回 12-17 錄的舊男聲（Gemini Sadaltager；linS＝同一聲音＋無線電濾波 highpass400,lowpass3000,acrusher,acompressor,loudnorm）。
- 原始男聲：prototype/audio/voice/work/old_male/ → 已放回 prototype/audio/voice/（同檔名）；網頁版轉成 48 kbps／24 kHz／單聲道放 web/audio/voice/。
- 被換掉的女聲（Kore）備份：prototype/audio/voice/work/female_kore/。舊版備份網址 light-v1/ 仍是女聲（它有自己的 audio/）。
- 配音對應方式：audio.js 用「角色|台詞原文」查 lines.json（orig 欄），文字不一樣就不播、只顯示字幕。另外 web/tools/audio.js 的 `VMUTE` 名單強制不播舊劇情句。

## A. 現在會播男聲的句子（7 句）

| 檔名 | 關 | 台詞 | 備註 |
|---|---|---|---|
| linS_01 | 1 | 救、救命……！如果你看到這段訊息，代表夜鴞已經啟動封鎖了！ | 第1關開場：12-22 起只在非 gw 播；gw 模式改新台詞（見 C5），文字不同自然不播 |
| linS_02 | 1 | 我被困在頂樓的光塔。研究所的每一間實驗室……只有真正懂「光」的人，才能一路走上來。 | 同上：只在非 gw 播（舊設定留給非 gw） |
| linS_03 | 1 | 他、他過來了……我把線索寫在「光之筆記」裡……拜託你了，光之學徒—— | 同上：只在非 gw 播 |
| lin_01 | 1 | 光之筆記・第 1 頁 | 只在非 gw 模式的結尾（gw 模式結尾換記憶碎片） |
| lin_02 | 2 | 光之筆記・第 2 頁 | 同上 |
| lin_03 | 3 | 光之筆記・第 3 頁 | 同上 |
| lin_05 | 5 | 光之筆記・第 5 頁 | 同上 |

## B. 有男聲檔但停播（VMUTE，12 句）

| 檔名 | 原因 |
|---|---|
| linS_04–07、lin_06、lin_07、lin_08 | 第6關舊劇情（博士被關、救博士、證書）；gw 模式已換新台詞，非 gw 模式仍顯示字幕但不播 |
| linS_08、linS_09、lin_09 | 第7關舊劇情（光牢關博士、救出博士） |
| lin_04 | 第4關筆記已改「光速」版，文字對不上 |
| lin_10 | 第7關筆記已改縮光器／光速版，文字對不上 |

## C. 每晚補錄（排程任務「格物境每晚補錄新台詞配音」，21:30）

### 聲音表
lin/linS＝Sadaltager（linS 加無線電濾波）；owl/owlS＝Algenib；owlG＝Algenib＋機器人（afftfilt 相位歸零）；sys＝Sulafat；me/meB＝Puck；
**守燈人 keep/keepP＝Charon**（12-23 選定；keep＝被控制時冷漠低沉、keepP＝清醒後溫暖）。新角色（鐘匠等）再選不同聲音並記在這裡。

### 12-23 已錄並接入（100 句）
- 光域七關 gw 新台詞 61 句：原 C1、C2、C5（linS 8）、C3（lin 3：第4/7頁筆記、第5關圓孔提示）、C4 記憶碎片（lin 14＋sys 7）、C6 旁白 5、C7 夜鴞泡泡 2、D 第6/7關 sys/me/owl/owlG（含第7關「光牢上有兩道鎖」「鐵壁升起」「統統給我碎掉」等改版後沒配音的句子）、第5關木箱旁白、第7關 meB/owlS 泡泡。
- 光域魔王 lightboss 對話 28 句（sys 6、linS 3、lin 4、keep 7、keepP 3、me 3、owl 2）。
- 機械域 mech1 對話＋夜鴞泡泡 11 句（sys 2、lin 3、linS 1、owl 1、me 1、owlS 3）。
- 魔王與 mech1 原本沒有配音機制：12-23 起 build_lightboss.py／build_mech1.py 用 prototype/voice_inject.py 插入 audio.js（window.__NOBGM＝只配音、不加背景音樂）。

### 12-29 補錄（機械域第2–6關，102 句，Gemini 當日 10 次用完於第 6 次請求）
- mech2 全部 36 句、mech3 全部 36 句；mech4/5/6 只錄開場對話＋記憶碎片（14＋8＋8）。id：sys_42–53、lin_35–49、linS_22–27、owl_36–42、me_28–33、meB_51–89、owlS_29–45（new='2026-12-29'）。
- gather_missing.py 已擴到 mech2–6、motion1–7、sound1–7、elec1–7（含三元式泡泡、OWL_x 陣列）；12-29 後剩約 717 句（mech4–6 泡泡 78 句，之後運動域、聲域、電磁域）。
- 流程腳本：work/plan_1229.py（排 id＋批次，用法 python3 work/plan_1229.py mech4,mech5）、work/finish_1229.sh（濾波／loudnorm／48k）。

### 12-30 補錄（150 句，Gemini 當日第 8 次請求 429；用戶同意超過 Hark 80% 也錄）
- 光域雷射發射／生命值測試鈕固定提示句 25 句（meB_90–114）：gwcmd.js lzSay（發射中、模擬眼鏡、充好一發、平常不出光…）、「測試失敗……再檢查一次器材。」「啊！光打到監視眼了！」、L1/L2/L4/L7/魔王 badMsg/missMsg 與 gwGate 失敗句（L2、L6、L7、魔王）。含數字的動態句（「能量用完了！N 秒後…」「只亮了 N 個感應器」「光被第 N 片紙板擋住了」「沒打中鎖……雷射能量剩 N 發」「老師幫你多爭取了 N 秒」）無法配音，只顯示字幕。
- 機械域 mech4/5/6 泡泡 77 句（mech4 24、mech5 24、mech6 29）→ 機械域六關全部有配音。
- 運動域 motion1 全部 28 句、motion2 與 motion3 開場對話＋記憶碎片（11＋9）；motion2/3 泡泡未錄。
- id：meB_90–169（不含 130）、owlS_46–85、sys_54–61、lin_50–59、linS_28–30、owl_43–47、me_34–38（new='2026-12-30'）。
- 修切點：owlS_66/67（「1/3 圈」與下一句開頭）、meB_118（滴、滴、滴）手動重切。'wheel' 是程式參數被誤抓，已加進 gather_missing.py 的 SKIP_B。
- gather_missing.py 12-30 擴充：物質域 matter1–7、力域 force1–8、gwcmd.js 固定提示句、各關 badMsg/missMsg/gwGate 失敗句（跳過有 '+' 串接的動態句片段）。
- 流程腳本：prototype/audio/voice/work/plan_1230.py（全部缺句排 id＋批次，優先序光域→機械→運動→聲→電磁→物質→力；寫 pending_1230.json、batches_1230.json）→ run_1230.sh（synth）→ align_1230.sh（對齊切檔移到 work/n1230/）→ finish_1230.sh（濾波／loudnorm／48k）。下次：重跑 gather_missing.py → 改 plan 日期 → 錄。注意未錄成功的 pending 句要從 lines.json 拿掉（只留 work/n1230/ 有音檔的）。
- sandbox 重開後需 pip install numpy faster-whisper opencc-python-reimplemented playwright（＋playwright install chromium、install-deps）。

### 12-31 補錄（272 句，Gemini 當日 13 次請求成功、第 14 次 429；用戶同意超過 Hark 80% 也錄）
- 運動域 motion2–7 剩餘全部（泡泡＋第4–7關對話／記憶碎片，153 句）→ 運動域七關全部有配音。
- 聲域 sound1、sound2 全部（71 句）；sound3、sound4 只錄泡泡（29＋19）。sound3/4 開場對話＋記憶碎片（批次 d12，16 句）未錄。
- id：meB_170–291、owlS_86–187、sys_62–73、lin_60–77、linS_31–36、owl_48–53、me_39–44（new='2026-12-31'）。
- 手動重切：owlS_98／99（「12÷4」被切進上一句）。其他 ASR 低分句聽起來都是同音字誤認（砝碼／法馬等）或夜鴞多笑一聲，未改。
- gather_missing.py 12-31：沒有中文的字串（選項標籤「4 m/s」「80 m」、程式參數 'early'）一律跳過。
- 流程腳本：prototype/audio/voice/work/plan_1231.py → batches_1231.txt（每行 tag:ids）逐批 synth.py → align_1231.sh tag…（背景 setsid 跑，每批約 2–3 分鐘）→ finish_1231.sh；flag_1231.py 列出 ASR 低分句；測試 work/voice-nightly/test_voice_1230.py 2026-12-31（playwright 缺 lib：從 deb.debian.org 下 libatk1.0-0t64、libatspi2.0-0t64、libxcomposite1、libxdamage1 解到 /tmp/libs/x，設 LD_LIBRARY_PATH）。

### 1-01 補錄（153 句，Gemini 當日 8 批成功、之後 429）
- 聲域 sound3–7 剩餘全部（95 句）、電磁域 elec1 全部＋elec2 全部（58 句）。id：sys_74–85、lin_78–95、linS_37–42、owl_54–59、me_45–50、meB_292–356、owlS_188–227（new='2027-01-01'）。
- 流程腳本：work/plan_0101.py → batches_0101.txt → run_0101.sh 起訖行（含 503/429 重試）→ align_0101.sh → finish_0101.sh；重建 build_sound3–7、build_elec1–2。測試 work/voice-nightly/test_voice_1230.py 2027-01-01。

### 待錄（1-01 掃描：592 句＝電磁域 elec3–7 約154、物質域 200、力域 238）
### 舊：12-31 掃描 745 句
- 聲域 95（sound3/4 開場對話＋記憶碎片、sound5–7 全部）、電磁域 212、物質域 200、力域 238。

### 舊紀錄：12-30 掃描約 1040 句
- 運動域 161（motion2/3 泡泡、motion4–7 全部）、聲域 216、電磁域 214、物質域 209、力域 240。每晚 Gemini 免費約 7–10 次請求 × 每次 11–30 句。
- 12-24 補錄 meB 19 句（魔王 8、mech1 11），gather_missing.py 回報 0 缺。新增台詞明晚再掃。

### 1-02 補錄（287 句，Gemini 當日 14 次請求成功、第 15 次 429）
- 電磁域 elec2 剩餘、elec3–7 全部；物質域 matter1–5 全部、matter6 開場＋記憶碎片＋部分泡泡。id：meB_357–446（略 447–454 含）…meB_466 內、owlS_228–314、sys_86–110、lin_96–131、linS_43–54、owl_60–71、me_51–62（new='2027-01-02'）。
- 流程腳本 work/plan_0102.py／run_0102.sh／align_0102.sh／finish_0102.sh。未錄的句子已從 lines.json 移除，明晚 gather_missing 會再抓到。
- 注意：elec／matter 各關要重跑 build_elecN.py／build_matterN.py 才會帶入 voice map（yesterday 的 test 只測了光域頁面）；測試腳本 work/voice-nightly/test_voice_0102.py。
