import json,re,subprocess,sys,difflib
from faster_whisper import WhisperModel
import opencc
cc=opencc.OpenCC('s2t')
tag=sys.argv[1]
ids=json.load(open(f'work/{tag}.ids.json')); L={l['id']:l for l in json.load(open('lines.json'))}
w=f'work/{tag}.wav'
def norm(s): return re.sub(r'<[^>]+>|[^\u4e00-\u9fff0-9A-Za-z]','',s)
cache=f'work/{tag}.asr.json'
try: chars=json.load(open(cache))
except FileNotFoundError:
    m=WhisperModel('small',device='cpu',compute_type='int8')
    import numpy as np
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',w,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    segs,_=m.transcribe(np.frombuffer(raw,np.float32),language='zh',word_timestamps=True,initial_prompt='以下是繁體中文的句子。')
    chars=[]
    for s in segs:
        for wd in s.words:
            t=norm(cc.convert(wd.word))
            if not t: continue
            d=(wd.end-wd.start)/len(t)
            for k,c in enumerate(t): chars.append([c,wd.start+k*d,wd.start+(k+1)*d])
    json.dump(chars,open(cache,'w'),ensure_ascii=False)
asr=''.join(c[0] for c in chars)
tgt='';bounds=[]
for i in ids:
    tgt+=norm(L[i]['say']); bounds.append(len(tgt))
sm=difflib.SequenceMatcher(None,tgt,asr,autojunk=False)
mp={}
for a,b,n in sm.get_matching_blocks():
    for k in range(n): mp[a+k]=b+k
def asr_idx(t,dirn):
    k=t
    while 0<=k<len(tgt) and k not in mp: k+=dirn
    return mp.get(k)
dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',w],capture_output=True,text=True).stdout)
print(tag,'match ratio',round(sm.ratio(),3),'dur',round(dur,1))
o=subprocess.run(['ffmpeg','-i',w,'-af','silencedetect=noise=-40dB:d=0.3','-f','null','-'],capture_output=True,text=True).stderr
SIL=list(zip([float(x) for x in re.findall(r'silence_start: ([\d.]+)',o)],[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]))
cuts=[0.0]
for bd in bounds[:-1]:
    e=asr_idx(bd-1,-1); s=asr_idx(bd,1)
    lo=chars[e][2]-0.3
    cand=[(b-a,(a+b)/2) for a,b in SIL if b>lo and a<chars[s][1]+0.4 and a>cuts[-1]+0.5]
    if not cand or max(cand)[0]<0.6:
        cand+=[(b-a,(a+b)/2) for a,b in SIL if a>=lo and b<=chars[s][2]+2.5 and b-a>=0.6 and a>cuts[-1]+0.5]
    cuts.append(max(cand)[1] if cand else (chars[e][2]+chars[s][1])/2)
cuts.append(dur)
for i,id_ in enumerate(ids):
    a,b=cuts[i],cuts[i+1]
    out=f'{id_}.mp3'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-ss',f'{a:.3f}','-to',f'{b:.3f}','-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.15','-b:a','96k',out])
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out],capture_output=True,text=True).stdout)
    c=len(norm(L[id_]['say']))
    seg=''.join(x[0] for x in chars if a<=x[1]<b)
    print(f'{id_} {a:6.1f}-{b:6.1f} {d:5.1f}s {c:3d}字 {c/d:4.1f}字/s  | {seg}')
