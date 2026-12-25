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
S.inst('fl',3,73,105,70,120)   # flute lead (airy)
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
S.seq('fl',8,m1,80)
S.seq('fl',40,m2,95);S.seq('vln',40,[(N(p)-12 if p!='r' else 'r',d) for p,d in m2],70)
# harp glints
for st in (6,22,38,54):
    for i,p in enumerate(['D4','A4','D5','F5','A5','D6']):S.n('harp',st+i*.25,1.5,p,45)
S.n('choir',48,8,'D4',50);S.n('choir',48,8,'A4',45);S.n('choir',56,8,'F4',40)
# timpani heartbeats in second half
for b in range(32,64,4):S.n('timp',b,0.5,'D2',55);S.n('timp',b+.75,0.5,'D2',40)
# unresolved ending: piano tritone
S.n('pno',64,4,'D5',40);S.n('pno',64.5,4,'Ab5',35);S.n('pad',64,6,'D3',40);S.n('cb',64,6,'D2',50)
S.save('v2_theme.mid')

# ---------- 2. 關卡 BGM：燭火酒館解謎（A 小調 3/4，96 bpm，可循環）----------
L=Song(96,3)
L.inst('gtr',0,24,90,50,70)    # nylon guitar arpeggio
L.inst('pz',1,45,85,80,70)     # pizzicato
L.inst('cl',2,71,100,70,90)    # clarinet lead
L.inst('vc',3,42,90,40,80)     # cello
L.inst('ob',4,68,90,85,90)     # oboe answer
L.inst('hp',5,46,60,60,90)
L.inst('str',6,48,70,64,100)
# progression per bar (3 beats), 16 bars, looped twice -> loop seamless
prog=[('A',['A2','E3','A3','C4','E4']),('A',['A2','E3','A3','C4','E4']),('G',['G2','D3','G3','B3','D4']),('G',['G2','D3','G3','B3','D4']),
      ('F',['F2','C3','F3','A3','C4']),('F',['F2','C3','F3','A3','C4']),('E',['E2','B2','E3','G#3','B3']),('E',['E2','B2','E3','G#3','B3']),
      ('Dm',['D2','A2','D3','F3','A3']),('Dm',['D2','A2','D3','F3','A3']),('Am',['A2','E3','A3','C4','E4']),('Am',['A2','E3','A3','C4','E4']),
      ('F',['F2','C3','F3','A3','C4']),('G',['G2','D3','G3','B3','D4']),('E',['E2','B2','E3','G#3','B3']),('E',['E2','B2','E3','G#3','D4'])]
for rep in range(2):
    for i,(nm,c) in enumerate(prog):
        st=(rep*16+i)*3
        L.n('vc',st,2.9,c[0],60)
        pat=[1,2,3,4,3,2]
        for k,ix in enumerate(pat):L.n('gtr',st+k*.5,.9,c[ix],50+(k==0)*10)
        if rep==1:
            L.n('pz',st+1,.3,c[2],45);L.n('pz',st+2,.3,c[3],40)
            for p in c[2:5]:L.n('str',st,2.95,N(p)+12,28)
# melody: clarinet first pass, oboe answers + clarinet second pass
mel=[('E5',1),('A5',1),('B5',1),('C6',2),('B5',1),('A5',1.5),('G5',.5),('A5',1),('B5',3),
     ('r',1),('A5',1),('G5',1),('F5',2),('E5',1),('D5',1),('E5',1),('F5',1),('E5',3),
     ('D5',1),('F5',1),('A5',1),('G5',2),('F5',1),('E5',1.5),('D5',.5),('C5',1),('E5',3),
     ('C5',1),('D5',1),('E5',1),('B4',1.5),('C5',.5),('D5',1),('E5',6)]
L.seq('cl',0,mel,70,.9)
L.seq('ob',48,mel,62,.9);L.seq('cl',48,[(N(p)-12 if p!='r' else 'r',d) for p,d in mel],50,.9)
for st in (21,45,69,93):
    for i,p in enumerate(['E4','G#4','B4','D5','E5']):L.n('hp',st+i*.33,1.2,p,40)
L.save('v2_level.mid')
