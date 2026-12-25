import sys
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

# ---------- 1. 主題曲：神秘懸疑（D 小調，64 bpm）----------
S=Song(64)
S.inst('pad',0,49,85,64,110)   # slow strings
S.inst('low',1,42,100,40,90)   # cello
S.inst('pno',2,0,90,80,110)    # piano high bell notes
S.inst('fl',3,73,78,70,127)   # flute lead (airy)
S.inst('harp',4,46,70,50,100)
S.inst('vln',5,40,95,85,100)
S.inst('cb',6,43,90,40,80)     # contrabass
S.inst('timp',7,47,90,64,80)
S.inst('choir',8,53,70,64,120) # voice oohs
# bass: chromatic descent D C# C B Bb A (lament), 2 bars each phrase
bass=['D2','C#2','C2','B1','Bb1','A1','A1','D2']
for rep in range(2):
    for i,b in enumerate(bass):
        st=rep*32+i*4
        S.n('cb',st,3.9,b,55+rep*15)
        if rep==1 or i>=4:S.n('low',st,3.9,N(b)+12,45+rep*15)
# pad chords over bass (minor colour, add9)
pads=[['D4','F4','A4'],['C#4','E4','A4'],['C4','F4','A4'],['B3','D4','G#4'],['Bb3','D4','F4','A4'],['A3','C#4','E4'],['A3','D4','E4'],['A3','D4','F4']]
for rep in range(2):
    for i,c in enumerate(pads):
        for p in c:S.n('pad',rep*32+i*4,3.95,p,35+rep*20+(i>=4)*8)
# piano "ticking" motif: repeating high fifths, sparse
for b in range(0,32,2):
    S.n('pno',b*1+0,0.5,'A5',38);S.n('pno',b+1,0.5,'D6',30)
for b in range(32,64,4):
    S.n('pno',b,0.8,'A6',35);S.n('pno',b+1.5,0.8,'D6',30)
# original lead melody "失序的光" — flute, first time; violin octave second time
m1=[('D5',1.5),('A5',.5),('Ab5',2),('r',.5),('G5',.5),('F5',1),('E5',1),('F5',1),('D5',2),('r',1),
    ('F5',1),('E5',.5),('D5',.5),('C#5',2),('r',.5),('E5',.5),('G5',1),('Bb5',2),('A5',4)]
m2=[('D5',1.5),('A5',.5),('Ab5',2),('r',.5),('G5',.5),('F5',1),('E5',1),('F5',1),('D6',2),('r',1),
    ('C6',1),('Bb5',.5),('A5',.5),('G#5',2),('r',.5),('E5',.5),('F5',1),('E5',1),('D5',4)]
S.inst('solo',9,42,100,60,110)   # 大提琴獨奏取代長笛（滄桑）
lo=lambda m:[(N(p)-12 if p!='r' else 'r',d) for p,d in m]
t=8
for i,(p,d) in enumerate(lo(m1)):
    if p!='r':S.n('solo',t,d*.98,p,45+min(20,i*2))
    t+=d
S.seq('vln',40,m2,52,.98);S.seq('solo',40,lo(m2),55,.98)
# harp glints
for st in (6,22,38,54):
    for i,p in enumerate(['D4','A4','D5','F5','A5','D6']):S.n('harp',st+i*.25,1.5,p,45)
S.n('choir',48,8,'D4',50);S.n('choir',48,8,'A4',45);S.n('choir',56,8,'F4',40)
# timpani heartbeats in second half
for b in range(32,64,4):S.n('timp',b,0.5,'D2',55);S.n('timp',b+.75,0.5,'D2',40)
# unresolved ending: piano tritone
S.n('pno',64,4,'D5',40);S.n('pno',64.5,4,'Ab5',35);S.n('pad',64,6,'D3',40);S.n('cb',64,6,'D2',50)
S.save('v5_theme.mid')

