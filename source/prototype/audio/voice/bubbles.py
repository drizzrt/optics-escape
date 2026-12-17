# 抽出各關 say()/owlSay() 泡泡台詞（只取完整的單引號字串），加進 lines.json（who＝meB / owlS）
import re,json,glob
SKIP={'拖著鏡子旁邊轉一轉','拖曳瞄準，按「發射夾臂」','拖曳可以移動槍，點一下切換強度','房裡的東西可以用手指拖動','拖著三稜鏡轉一轉','拖著光束，三道光都對準核心！'}
files=[('src/level1.template.html',1)]+[(f'src/level{n}.body.html',n) for n in range(2,8)]
seen={};order=[]
for f,lv in files:
    s=open(f,encoding='utf-8').read()
    for m in re.finditer(r"\b(owlSay|say)\('([^'\\]*)'\s*[,)]",s):
        fn,t=m.groups(); who='owlS' if fn=='owlSay' else 'meB'
        if t in SKIP: continue
        k=(who,t)
        if k not in seen: seen[k]=lv;order.append(k)
if __name__=='__main__':
    L=json.load(open('audio/voice/lines.json',encoding='utf-8'))
    L=[l for l in L if l['who'] not in('meB','owlS')]
    cnt={'meB':0,'owlS':0}
    for who,t in order:
        cnt[who]+=1
        L.append({'id':f"{who}_{cnt[who]:02d}",'level':seen[(who,t)],'who':who,'orig':t,'say':t.replace('！！','！').replace('……','……')})
    json.dump(L,open('audio/voice/lines.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
    for who,t in order: print(who,seen[(who,t)],t)
    print(cnt)
