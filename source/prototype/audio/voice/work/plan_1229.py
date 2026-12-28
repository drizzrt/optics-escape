# 12-29：依 missing.json 為指定關卡排 id、產生批次（dlg 長句／bubble 短句分開）
import json,re,sys
LV=sys.argv[1].split(',')   # 例：mech2,mech3
M=[m for m in json.load(open('work/missing.json')) if f"{m['area']}{m['level']}" in LV]
def clean(t):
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
    new.append(dict(id=f"{w}_{cnt[w]:02d}",level=f"{m['area']}{m['level']}",who=w,orig=m['text'],say=clean(m['text']),new='2026-12-29',kind=m['kind']))
json.dump(L+[{k:v for k,v in n.items() if k!='kind'} for n in new],open('lines.json','w'),ensure_ascii=False,indent=1)
B=[]
for lv in LV:
    d=[n['id'] for n in new if n['level']==lv and n['kind']=='dlg']; b=[n['id'] for n in new if n['level']==lv and n['kind']=='bubble']
    if d: B.append(('d_'+lv,d))
    if b: B.append(('b_'+lv,b))
json.dump(B,open('work/batches_1229_'+'-'.join(LV)+'.json','w'))
for t,ids in B: print(t,len(ids),','.join(ids))
