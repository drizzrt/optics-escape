import sys;sys.argv=['x']
exec(open('v2.py').read().split('# ---------- 1.')[0])
BPM=64;BARS=24;LOOP=BARS*4
S=Song(BPM)
S.inst('pad',0,49,75,64,110);S.inst('cb',1,43,85,40,80);S.inst('low',2,42,80,45,90)
S.inst('pno',3,0,80,80,110);S.inst('fl',4,73,85,70,120);S.inst('harp',5,46,60,55,100);S.inst('vla',6,49,70,85,110)
bass=['D2','C#2','C2','B1','Bb1','A1','A1','D2']
pads=[['D4','F4','A4'],['C#4','E4','A4'],['C4','F4','A4'],['B3','D4','G#4'],['Bb3','D4','F4','A4'],['A3','C#4','E4'],['A3','D4','E4'],['A3','D4','F4']]
for rep in range(3):  # render 3 loops, keep middle
  o=rep*LOOP
  for k in range(3):  # 3 x 8 bars inside loop
    for i,b in enumerate(bass):
      st=o+k*32+i*4
      S.n('cb',st,3.9,b,48)
      for p in pads[i]:S.n('pad',st,3.95,p,30+k*4)
      if k==1:S.n('low',st,3.9,N(b)+12,38)
  for b in range(0,LOOP,2):S.n('pno',o+b,0.5,'A5',26);S.n('pno',o+b+1,0.5,'D6',20)
  # motif fragments only (first 4 notes of theme), sparse
  m1=[('D5',1.5),('A5',.5),('Ab5',2),('r',.5),('G5',.5),('F5',1),('E5',1),('F5',1),('D5',2),('r',1),
      ('F5',1),('E5',.5),('D5',.5),('C#5',2),('r',.5),('E5',.5),('G5',1),('Bb5',2),('A5',4)]
  m2=[('D5',1.5),('A5',.5),('Ab5',2),('r',.5),('G5',.5),('F5',1),('E5',1),('F5',1),('D6',2),('r',1),
      ('C6',1),('Bb5',.5),('A5',.5),('G#5',2),('r',.5),('E5',.5),('F5',1),('E5',1),('D5',4)]
  low=lambda m:[(N(p)-12 if p!='r' else 'r',d) for p,d in m]
  S.seq('vla',o+4,low(m1),30,1.0)
  S.seq('vla',o+36,m2,28,1.0)
  # third section: slow long-note counterline so the loop breathes
  S.seq('vla',o+68,low([('F5',4),('E5',4),('D5',4),('C#5',4),('D5',4),('E5',4),('F5',2),('E5',2)]),26,1.0)
  for st in (o+28,o+60,o+92):
    for i,p in enumerate(['D4','A4','D5','F5','A5']):S.n('harp',st+i*.3,1.5,p,20)
S.save('v3_loop.mid')
print(LOOP*60/BPM)
