/* ==================== 題庫（物質域第7關「配平天平」）====================
   老師可以直接在這裡加反應式（build_matter7.py 會把這一段放在 HTML 檔最上方）。每一題一行：
   eq   ：「已經配平好」的反應式，用 + 和 -> 分隔；係數 1 不用寫；下標直接寫數字，多原子離子可加括號，例：Ca(OH)2
   words：文字反應式，物質順序要跟 eq 一樣，用 ＋ 和 → 分隔（翻牌時會顯示這些名稱）
   owl  ：（可省略）第二段夜鴞「改下標偷配平」的版本：只能改「一個」化學式的下標，而且改完要剛好平衡（係數也可以一起改）
   why  ：（有 owl 才要）學生抓到被改的化學式時顯示的說明
   遊戲載入時會自動檢查每一題：箭頭兩邊每種原子數相等、係數是最簡整數比、係數 1–6 之內只有這一組解；
   owl 版本也會檢查「只改了一個化學式的下標」而且平衡。不合格的題目會被跳過（按 F12 看主控台的警告）。
   出現新元素時，要在下面 ELEM 補上：m＝原子量（國中課本取整數，Cl 用 35.5）、c＝粒子顏色、n＝中文名。 */
const BANK=[
  {eq:'2H2 + O2 -> 2H2O',                 words:'氫氣 ＋ 氧氣 → 水',                         owl:'H2 + O2 -> H2O2',          why:'H₂O₂ 是過氧化氫（雙氧水），不是水 H₂O！'},
  {eq:'C + O2 -> CO2',                    words:'碳 ＋ 氧氣 → 二氧化碳'},
  {eq:'2Mg + O2 -> 2MgO',                 words:'鎂 ＋ 氧氣 → 氧化鎂',                       owl:'Mg + O2 -> MgO2',          why:'MgO₂ 是過氧化鎂，不是氧化鎂 MgO！'},
  {eq:'CH4 + 2O2 -> CO2 + 2H2O',          words:'甲烷 ＋ 氧氣 → 二氧化碳 ＋ 水',             owl:'CH4 + O4 -> CO2 + 2H2O',   why:'O₄ 不是氧氣！氧氣分子是 O₂。'},
  {eq:'2H2O2 -> 2H2O + O2',               words:'過氧化氫 → 水 ＋ 氧氣',                     owl:'H2O2 -> H2O + O',          why:'O 只是一個氧原子，氧氣分子是 O₂！'},
  {eq:'Zn + 2HCl -> ZnCl2 + H2',          words:'鋅 ＋ 氯化氫 → 氯化鋅 ＋ 氫氣',             owl:'Zn + 2HCl -> ZnCl2 + 2H',  why:'H 只是一個氫原子，氫氣分子是 H₂！'},
  {eq:'NaOH + HCl -> NaCl + H2O',         words:'氫氧化鈉 ＋ 氯化氫 → 氯化鈉 ＋ 水'},
  {eq:'CaCO3 + 2HCl -> CaCl2 + H2O + CO2', words:'碳酸鈣 ＋ 氯化氫 → 氯化鈣 ＋ 水 ＋ 二氧化碳'},
  {eq:'Fe + CuSO4 -> FeSO4 + Cu',         words:'鐵 ＋ 硫酸銅 → 硫酸亞鐵 ＋ 銅'},
  {eq:'4Al + 3O2 -> 2Al2O3',              words:'鋁 ＋ 氧氣 → 氧化鋁',                       owl:'2Al + O3 -> Al2O3',        why:'O₃ 是臭氧，不是氧氣 O₂！'},
  {eq:'2Cu + O2 -> 2CuO',                 words:'銅 ＋ 氧氣 → 氧化銅',                       owl:'Cu + O2 -> CuO2',          why:'CuO₂ 不是氧化銅！氧化銅是 CuO。'},
  {eq:'S + O2 -> SO2',                    words:'硫 ＋ 氧氣 → 二氧化硫'},
  {eq:'2Na + Cl2 -> 2NaCl',               words:'鈉 ＋ 氯氣 → 氯化鈉',                       owl:'Na + Cl2 -> NaCl2',        why:'NaCl₂ 不存在！Na⁺ 只配一個 Cl⁻，氯化鈉是 NaCl。'},
  {eq:'2H2O -> 2H2 + O2',                 words:'水 → 氫氣 ＋ 氧氣',                         owl:'H2O -> H2 + O',            why:'O 只是一個氧原子，氧氣分子是 O₂！'},
  {eq:'3Fe + 2O2 -> Fe3O4',               words:'鐵 ＋ 氧氣 → 四氧化三鐵'},
  {eq:'2C + O2 -> 2CO',                   words:'碳 ＋ 氧氣 → 一氧化碳',                     owl:'C + O2 -> CO2',            why:'CO₂ 是二氧化碳，不是一氧化碳 CO！'},
  {eq:'C2H5OH + 3O2 -> 2CO2 + 3H2O',      words:'酒精 ＋ 氧氣 → 二氧化碳 ＋ 水'},
  {eq:'C3H8 + 5O2 -> 3CO2 + 4H2O',        words:'丙烷 ＋ 氧氣 → 二氧化碳 ＋ 水'},
  {eq:'Mg + 2HCl -> MgCl2 + H2',          words:'鎂 ＋ 氯化氫 → 氯化鎂 ＋ 氫氣',             owl:'Mg + 2HCl -> MgCl2 + 2H',  why:'H 只是一個氫原子，氫氣分子是 H₂！'},
  {eq:'NaHCO3 + HCl -> NaCl + H2O + CO2', words:'碳酸氫鈉 ＋ 氯化氫 → 氯化鈉 ＋ 水 ＋ 二氧化碳'},
  {eq:'2NaHCO3 -> Na2CO3 + H2O + CO2',    words:'碳酸氫鈉 → 碳酸鈉 ＋ 水 ＋ 二氧化碳'},
  {eq:'CaCO3 -> CaO + CO2',               words:'碳酸鈣 → 氧化鈣 ＋ 二氧化碳'},
  {eq:'2KClO3 -> 2KCl + 3O2',             words:'氯酸鉀 → 氯化鉀 ＋ 氧氣'},
  {eq:'2NaOH + H2SO4 -> Na2SO4 + 2H2O',   words:'氫氧化鈉 ＋ 硫酸 → 硫酸鈉 ＋ 水'},
  {eq:'Ca(OH)2 + CO2 -> CaCO3 + H2O',     words:'氫氧化鈣 ＋ 二氧化碳 → 碳酸鈣 ＋ 水'},
  {eq:'Cu + 2AgNO3 -> Cu(NO3)2 + 2Ag',    words:'銅 ＋ 硝酸銀 → 硝酸銅 ＋ 銀'},
  {eq:'CuO + H2 -> Cu + H2O',             words:'氧化銅 ＋ 氫氣 → 銅 ＋ 水'},
  {eq:'2CuO + C -> 2Cu + CO2',            words:'氧化銅 ＋ 碳 → 銅 ＋ 二氧化碳'},
];
const ELEM={
  H:{m:1,c:'#f2f2f2',n:'氫'},   C:{m:12,c:'#4b4b4b',n:'碳'},  N:{m:14,c:'#4d7dff',n:'氮'},  O:{m:16,c:'#ff4b3e',n:'氧'},
  Na:{m:23,c:'#b07cff',n:'鈉'}, Mg:{m:24,c:'#5fe0b0',n:'鎂'}, Al:{m:27,c:'#cdbbe0',n:'鋁'}, S:{m:32,c:'#ffd84a',n:'硫'},
  Cl:{m:35.5,c:'#7ee35a',n:'氯'},K:{m:39,c:'#e08cff',n:'鉀'}, Ca:{m:40,c:'#e6dcae',n:'鈣'}, Fe:{m:56,c:'#e8873a',n:'鐵'},
  Cu:{m:63.5,c:'#c8693a',n:'銅'},Zn:{m:65,c:'#8fb2d6',n:'鋅'}, Ag:{m:108,c:'#d4d4dc',n:'銀'},
};
/* ==================== /題庫 ==================== */
