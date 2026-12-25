import mido,sys
from mido import Message,MidiFile,MidiTrack,MetaMessage
TPB=480
def N(s):
    b={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[s[0]];a=s[1:-1]
    return b+(1 if a=='#' else -1 if a=='b' else 0)+12*(int(s[-1])+1)
class Song:
    def __init__(s,bpm,num=4):
        s.mid=MidiFile(ticks_per_beat=TPB);s.tr={}
        t=MidiTrack();s.mid.tracks.append(t)
        t.append(MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)))
        t.append(MetaMessage('time_signature',numerator=num,denominator=4))
    def inst(s,name,ch,prog,vol=100,pan=64,rev=80):
        t=MidiTrack();s.mid.tracks.append(t)
        for c,v in ((7,vol),(10,pan),(91,rev)):t.append(Message('control_change',channel=ch,control=c,value=v))
        t.append(Message('program_change',channel=ch,program=prog))
        s.tr[name]=(t,ch,[])
    def n(s,name,st,d,p,v):
        if isinstance(p,str):p=N(p)
        s.tr[name][2].append((st,d,p,max(1,min(127,int(v)))))
    def seq(s,name,st,notes,v,leg=.95):
        t=st
        for p,d in notes:
            if p!='r':s.n(name,t,d*leg,p,v)
            t+=d
        return t
    def save(s,fn):
        for name,(t,ch,ev) in s.tr.items():
            m=[]
            for st,d,p,v in ev:
                m.append((int(st*TPB),1,Message('note_on',channel=ch,note=p,velocity=v)))
                m.append((int((st+d)*TPB),0,Message('note_off',channel=ch,note=p,velocity=0)))
            m.sort(key=lambda x:(x[0],x[1]));last=0
            for tk,_,msg in m:t.append(msg.copy(time=tk-last));last=tk
        s.mid.save(fn)


BPM=56;BARS=16;LOOP=BARS*4
S=Song(BPM)
S.inst('pad',0,89,70,64,127)   # warm pad
S.inst('choir',1,52,60,64,127) # choir aahs
S.inst('harp',2,46,72,50,110)
S.inst('cel',3,8,62,80,127)    # celesta
S.inst('cb',4,43,70,40,90)
# 浮空島：D 多利亞（Dm–C–Bb–C）較開闊，不用半音下行
prog=[('D2',['D3','A3','E4','F4']),('C2',['C3','G3','E4','G4']),('Bb1',['Bb2','F3','D4','A4']),('C2',['C3','G3','E4','A4'])]
for rep in range(3):
  o=rep*LOOP
  for bar in range(BARS):
    b,ch=prog[(bar//2)%4];st=o+bar*4
    if bar%2==0:
      S.n('cb',st,7.9,b,40)
      for p in ch:S.n('pad',st,7.95,p,34)
      if bar>=8:S.n('choir',st,7.9,ch[2],30)
    for k,p in enumerate([ch[0],ch[1],ch[2],ch[3],ch[2],ch[1]]):   # 慢豎琴琶音
      S.n('harp',st+k*.66,1.6,N(p)+12,34+(k==0)*6)
  # 主題動機殘影（D–A–Ab）只在鋼片琴輕輕出現兩次
  for st0 in (o+16,o+48):
    S.seq('cel',st0,[('D6',1.5),('A6',.5),('Ab6',2)],30)
S.save('map.mid')
