# 短句群組用：以靜音切成小段，逐段 ASR，再用動態規劃把連續小段分配給每一句（比字級時間戳穩）
import json,re,subprocess,sys,difflib
import numpy as np
from faster_whisper import WhisperModel
import opencc
cc=opencc.OpenCC('s2t')
tag=sys.argv[1]; D=float(sys.argv[2]) if len(sys.argv)>2 else 0.3
ids=json.load(open(f'work/{tag}.ids.json')); L={l['id']:l for l in json.load(open('lines.json'))}
w=f'work/{tag}.wav'
norm=lambda s:re.sub(r'<[^>]+>|[^\u4e00-\u9fff0-9A-Za-z]','',s)
o=subprocess.run(['ffmpeg','-i',w,'-af',f'silencedetect=noise=-40dB:d={D}','-f','null','-'],capture_output=True,text=True).stderr
S=list(zip(map(float,re.findall(r'silence_start: ([\d.]+)',o)),map(float,re.findall(r'silence_end: ([\d.]+)',o))))
dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',w],capture_output=True,text=True).stdout)
R=[];t=0
for a,b in S:
    if a-t>0.08: R.append([t,a])
    t=b
if dur-t>0.08: R.append([t,dur])
raw=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',w,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout,np.float32)
m=WhisperModel('small',device='cpu',compute_type='int8')
txt=[]
for a,b in R:
    seg=raw[int(max(0,a-.1)*16000):int((b+.1)*16000)]
    s,_=m.transcribe(seg,language='zh',initial_prompt='以下是繁體中文的句子。')
    txt.append(norm(cc.convert(''.join(x.text for x in s))))
T=[norm(L[i]['say']) for i in ids]
n,k=len(R),len(T)
def sc(i,j,li):  # 小段 i..j-1 給第 li 句
    g=''.join(txt[i:j]); r=difflib.SequenceMatcher(None,T[li],g,autojunk=False).ratio()
    return r - 0.02*(j-i-1)
NEG=-1e9; best=[[NEG]*(n+1) for _ in range(k+1)]; bp=[[0]*(n+1) for _ in range(k+1)]; best[0][0]=0
for li in range(k):
    for j in range(1,n+1):
        for i in range(max(0,j-8),j):
            if best[li][i]==NEG: continue
            v=best[li][i]+sc(i,j,li)
            if v>best[li+1][j]: best[li+1][j]=v; bp[li+1][j]=i
cut=[];j=n
for li in range(k,0,-1): i=bp[li][j]; cut.append((i,j)); j=i
cut.reverse()
for li,(i,j) in enumerate(cut):
    a=max(0,R[i][0]-0.12); b=min(dur,R[j-1][1]+0.15); out=f'{ids[li]}.mp3'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-ss',f'{a:.3f}','-to',f'{b:.3f}','-af','apad=pad_dur=0.15','-b:a','96k',out])
    print(f"{ids[li]} {a:6.1f}-{b:6.1f} {b-a:4.1f}s  {T[li]} | {''.join(txt[i:j])}")
