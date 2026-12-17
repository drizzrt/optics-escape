import json,re,subprocess,sys
tag=sys.argv[1]
ids=json.load(open(f'work/{tag}.ids.json')); L={l['id']:l for l in json.load(open('lines.json'))}
w=f'work/{tag}.wav'
dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',w],capture_output=True,text=True).stdout)
o=subprocess.run(['ffmpeg','-i',w,'-af','silencedetect=noise=-40dB:d=0.25','-f','null','-'],capture_output=True,text=True).stderr
st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',o)]; en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]
gaps=[(e-s,s,e) for s,e in zip(st,en) if s>0.5 and e<dur-0.3]
n=len(ids); top=sorted(sorted(gaps,reverse=True)[:n-1],key=lambda g:g[1])
print(tag,'dur',round(dur,1),'gaps',len(gaps),'used min gap',round(min(g[0] for g in top),2) if top else None,'next',round(sorted(gaps,reverse=True)[n-1][0],2) if len(gaps)>=n else None)
cuts=[0]+[ (g[1]+g[2])/2 for g in top]+[dur]
for i,id_ in enumerate(ids):
    a,b=cuts[i],cuts[i+1]
    out=f'{id_}.mp3'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-ss',str(a),'-to',str(b),'-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.15','-b:a','96k',out])
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out],capture_output=True,text=True).stdout)
    c=len(re.sub(r'<[^>]+>|[，。！？、「」；：…—（）\s]','',L[id_]['say']))
    print(f'{id_} {d:5.1f}s {c:3d}字 {c/d:4.1f}字/s  {L[id_]["say"][:24]}')
