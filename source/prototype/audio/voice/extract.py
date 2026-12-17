import re,json,glob
files=['src/level1.template.html']+[f'src/level{i}.body.html' for i in range(2,8)]
pat=re.compile(r"who:\s*'(\w+)'(.*?)text:\s*(['\"`])((?:\\.|(?!\3).)*)\3",re.S)
out=[]
for f in files:
    s=open(f,encoding='utf8').read()
    lv=int(re.search(r'level(\d)',f).group(1))
    for m in pat.finditer(s):
        who,mid,q,t=m.group(1),m.group(2),m.group(3),m.group(4)
        if '}' in mid and 'signal' not in mid: continue
        out.append(dict(level=lv,who=who,text=t.replace("\\'","'").replace('\\n','\n'),pos=m.start()))
json.dump(out,open('audio/voice/work/lines_raw.json','w'),ensure_ascii=False,indent=0)
from collections import Counter
print(len(out),Counter(o['who'] for o in out))
for o in out:
    if o['who']!='me': print(o['level'],o['who'],o['text'][:70])
