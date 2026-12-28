# 格物境配音狀態（2026-12-24 每晚補錄：累計 119 句全部錄完，待錄 0）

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

### 待錄（12-24 已清空）
- 12-24 補錄 meB 19 句（魔王 8、mech1 11），gather_missing.py 回報 0 缺。新增台詞明晚再掃。
