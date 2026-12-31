# 12-30：依 missing.json 全部排 id（優先序：光域雷射/生命值句→機械4–6泡泡→運動→聲→電磁→物質→力），批次 dlg≤20、bubble≤30
import json,re,sys
ORDER=['light0']+[f'light{n}' for n in range(1,8)]+['lightboss0','mech4','mech5','mech6']+[f'{a}{n}' for a in ('motion','sound','elec','matter') for n in range(1,8)]+[f'force{n}' for n in range(1,9)]
M=json.load(open('work/missing.json'))
key=lambda m:f"{m['area']}{m['level']}"
M.sort(key=lambda m:ORDER.index(key(m)) if key(m) in ORDER else 999)
def clean(t):
    t=re.sub(r'[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]\s*','',t)
    t=re.sub(r'，\{name\}([。！—])',r'\1',t); t=re.sub(r'\{name\}[，！。]','',t); t=t.replace('{name}','')
    t=re.sub(r'【(.*?)】',lambda m:m.group(1).replace('・','，')+'。',t); t=t.replace('・','，')
    t=t.replace('（訊號雜音）','……'); t=t.replace('（','').replace('）','')
    if t.endswith(('呵呵呵。','呵呵呵……','呵呵呵')): t=re.sub(r'呵呵呵[。…]*$','<cackle> 呵呵呵。',t)
    t=t.replace('——','……').replace('～','')
    return t.strip('，').strip()
L=json.load(open('lines.json')); cnt={}
for l in L:
    w,n=l['id'].rsplit('_',1); cnt[w]=max(cnt.get(w,0),int(n))
new=[]
for m in M:
    w=m['who']; cnt[w]=cnt.get(w,0)+1
    new.append(dict(id=f"{w}_{cnt[w]:02d}",level=key(m),who=w,orig=m['text'],say=clean(m['text']),new='2026-12-31',kind=m['kind']))
json.dump(new,open('work/pending_1231.json','w'),ensure_ascii=False,indent=1)
B=[];cur={'dlg':[],'bubble':[]};CAP={'dlg':20,'bubble':30}
lvls=[];[lvls.append(n['level']) for n in new if n['level'] not in lvls]
for lv in lvls:
    for k in ('dlg','bubble'):
        ids=[n['id'] for n in new if n['level']==lv and n['kind'] in ((k,) if k=='dlg' else ('bubble','frag'))]
        if not ids: continue
        if len(cur[k])+len(ids)>CAP[k] and cur[k]: B.append((k,cur[k])); cur[k]=[]
        cur[k]+=ids
        if len(cur[k])>=CAP[k]-3: B.append((k,cur[k])); cur[k]=[]
    # 保持順序：等量批次依序產生
for k in ('dlg','bubble'):
    if cur[k]: B.append((k,cur[k]))
json.dump(B,open('work/batches_1231.json','w'))
lv={n['id']:n['level'] for n in new}
for i,(k,ids) in enumerate(B): print(i,k,len(ids),sorted({lv[x] for x in ids}))
