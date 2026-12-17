import json,re
raw=json.load(open('work/lines_raw.json'))
def clean(t):
    t=re.sub(r'，\{name\}([。！])',r'\1',t)
    t=re.sub(r'\{name\}[，！。]','',t)
    t=t.replace('{name}','')
    t=re.sub(r'【(.*?)】',lambda m:m.group(1).replace('・','，')+'。',t)
    t=t.replace('・','，')
    t=re.sub(r'第 (\d) 頁',lambda m:'第'+'零一二三四五六七八九'[int(m.group(1))]+'頁',t)
    t=re.sub(r'呵呵呵?。?$','<cackle> 呵呵呵。',t) if t.endswith(('呵呵呵。','呵呵。')) else t
    return t.strip()
seen={};lines=[]
for r in raw:
    if r['text'].startswith('（'): continue
    key=(r['who'],r['text'])
    if key in seen: continue
    seen[key]=1
    n=sum(1 for l in lines if l['who']==r['who'])+1
    lines.append(dict(id=f"{r['who']}_{n:02d}",level=r['level'],who=r['who'],orig=r['text'],say=clean(r['text'])))
json.dump(lines,open('lines.json','w'),ensure_ascii=False,indent=1)
from collections import Counter
print(len(lines),Counter(l['who'] for l in lines),sum(len(l['say']) for l in lines))
for l in lines:
    if '{name}' in l['orig'] or '呵' in l['orig'] or l['who']=='sys': print(l['id'],l['say'])
