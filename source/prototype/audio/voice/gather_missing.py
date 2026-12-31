# 每晚補錄：找出遊戲會顯示、但 lines.json 沒有對應配音（或被 VMUTE 停播）的台詞
# 用法：cd prototype && python3 audio/voice/gather_missing.py  → 印出清單、寫 audio/voice/work/missing.json
import re,json,os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/../..')
DLG=re.compile(r"\{\s*who:\s*'(\w+)'([^{}]*?)text:\s*(['\"`])((?:\\.|(?!\3).)*)\3",re.S)
BUB=re.compile(r"\b(owlSay|say)\('([^'\\]*)'\s*[,)]")
SKIP_B={'拖著鏡子旁邊轉一轉','拖曳瞄準，按「發射夾臂」','拖曳可以移動槍，點一下切換強度','房裡的東西可以用手指拖動','拖著三稜鏡轉一轉','拖著光束，三道光都對準核心！','wheel'}
FILES=[('src/level1.template.html','light',1)]+[(f'src/level{n}.body.html','light',n) for n in range(2,8)]+[('src/lightboss.body.html','lightboss',0),('src/mech1.body.html','mech1',0)]
# 12-29：機械第2–6關、運動域、聲域、電磁域
FILES+=[(f'src/mech{n}.body.html','mech',n) for n in range(2,7)]+[(f'src/{a}{n}.body.html',a,n) for a in ('motion','sound','elec') for n in range(1,8)]
# 12-30：物質域、力域
FILES+=[(f'src/matter{n}.body.html','matter',n) for n in range(1,8)]+[(f'src/force{n}.body.html','force',n) for n in range(1,9)]
# 刻意不錄：非 gw 舊光之學徒劇情、操作說明泡泡（見 design/voice-rerecord.md「刻意不錄」）
EXC_SUB=['我被夜鴞關在頂樓的工坊','飄上頂樓','飄上樓梯','我等你回來','頂樓的光之鎖','是你嗎？！別、別過來','一路闖到光塔頂','光之筆記・第 6 頁','光之學徒證書','你真的上來了','一定要把光牢打開','林博士，撐著點','把我救了出來',
 '量角器','點一下鏡子＝轉','鏡子要放在金色圓環','拖燈頭','把鏡子從鏡架拖到鏡座上','把透鏡從木箱拖到光具座上','把色片拖進','先點石閘','右上角的筆記在發光']
out=[];seen=set()
def add(area,lv,who,t,kind):
    t=t.replace("\\'","'").replace('\\n','\n')
    if not re.search(r'[\u4e00-\u9fff]',t): return   # 12-31：沒有中文＝選項標籤/程式參數（4 m/s、early）
    if t.startswith('（') or '${' in t or not t.strip() or any(x in t for x in EXC_SUB): return
    k=(who,t)
    if k in seen: return
    seen.add(k);out.append(dict(area=area,level=lv,who=who,text=t,kind=kind))
for f,area,lv in FILES:
    s=open(f,encoding='utf-8').read()
    for m in DLG.finditer(s): add(area,lv,m.group(1),m.group(4),'dlg')
    for m in BUB.finditer(s):
        fn,t=m.groups()
        if t in SKIP_B: continue
        add(area,lv,'owlS' if fn=='owlSay' else 'meB',t,'bubble')
    if area in ('mech','motion','sound','elec','matter','force'):   # 三元式裡的泡泡字串、夜鴞陣列 OWL_x=[...]
        for m in re.finditer(r"\b(owlSay|say)\(([^;\n]*?\?'[^'\n]*'\s*:\s*'[^'\n]*')",s):
            for t in re.findall(r"'([^'\\]*)'",m.group(2)):
                if len(t)>3 and t not in SKIP_B: add(area,lv,'owlS' if m.group(1)=='owlSay' else 'meB',t,'bubble')
        for arr in re.findall(r"\bOWL_\w+\s*=\s*\[(.*?)\]",s,re.S):
            for t in re.findall(r"'([^'\\]*)'",arr): add(area,lv,'owlS',t,'bubble')
    for t in re.findall(r"\(GWM\?'([^']*)':",s):   # 夜鴞隨機泡泡陣列裡的 gw 改字（OWL_MISS／OWL_ROUND）
        add(area,lv,'owlS',t,'bubble')
# 12-30：雷射發射開關／生命值測試鈕的固定提示句（gwcmd.js lzSay、各關 badMsg/missMsg/gwGate 失敗句，都走 say→meB）
for f,area,lv in FILES:
    s=open(f,encoding='utf-8').read()
    for m in re.finditer(r"(?:badMsg|missMsg)\s*:([^,}]*(?:\?[^:]*:[^,}]*)?)",s):
        for t in re.findall(r"'([^'\\]*)'",m.group(1)):
            if t==t.strip() and len(t)>3 and re.search(r'[\u4e00-\u9fff]',t): add(area,lv,'meB',t,'bubble')
    for t in re.findall(r"gwGate\('\w+',[^;]*?,'[^']*','([^']*)'",s): add(area,lv,'meB',t,'bubble')
gc=open('src/gwcmd.js',encoding='utf-8').read()
for t in re.findall(r"lzSay\('([^'\\]*)',",gc)+re.findall(r"fail\(g\.fail\|\|'([^']*)'\)",gc)+re.findall(r"msg\|\|'([^']*)'\)",gc):
    add('light',0,'meB',t,'bubble')
# gwport.js 記憶碎片
g=open('src/gwport.js',encoding='utf-8').read()
info=dict(re.findall(r"(\d):\{title:'[^']*',law:'[^']*',frag:'([^']*)'\}",g))
fr=g[g.index('const FRAG={'):g.index('}[LVN]||[];')]
for n,body in re.findall(r"(\d):\[(.*?)\]",fr,re.S):
    add('light',int(n),'sys',f'【記憶碎片・{info[n]}】房間的顏色一點一點回來了，牆上浮出一段泛黃的畫面……','frag')
    for t in re.findall(r"'([^']*)'",body): add('light',int(n),'lin',t,'frag')
L=json.load(open('audio/voice/lines.json',encoding='utf-8'))
have={}
for l in L: have.setdefault(l['who']+'|'+l['orig'],l['id'])
for k,v in list(have.items()): have.setdefault(k.replace('牠','他').replace('它','他'),v)
au=open('../web/tools/audio.js',encoding='utf-8').read()
VMUTE=set(re.findall(r"'(\w+_\d+)'",re.search(r"VMUTE=new Set\(\[(.*?)\]\)",au).group(1)))
miss=[o for o in out if not (have.get(o['who']+'|'+o['text']) and have.get(o['who']+'|'+o['text']) not in VMUTE)]
json.dump(miss,open('audio/voice/work/missing.json','w'),ensure_ascii=False,indent=1)
from collections import Counter
print(len(out),'lines shown;',len(miss),'missing',Counter((m['area'],m['who']) for m in miss))
for m in miss: print(m['area'],m['level'],m['who'],m['kind'],m['text'][:60])
