# 三種不用低音嗡鳴的恐怖懸疑試聽（各 30 秒，程式合成）
import numpy as np, wave, subprocess
SR=44100;T=30;t=np.arange(SR*T)/SR;rng=np.random.default_rng(3)
def note(out,st,f,dur,v,decay=2.0,harm=((1,1),(2,.4),(3,.15)),det=0):
    m=(t>=st)&(t<st+dur);d=t[m]-st
    out[m]+=v*sum(a*np.sin(2*np.pi*f*h*(1+det)*d) for h,a in harm)*np.exp(-d*decay)*np.clip(d/.005,0,1)
def wind(v=.12):
    n=rng.standard_normal(len(t));k=np.ones(600)/600;return v*np.convolve(n,k,'same')*3*(.6+.4*np.sin(2*np.pi*.09*t))
def reverb(x):
    y=x.copy()
    for dl,g in [(.031,.5),(.047,.42),(.071,.35),(.113,.28),(.167,.2),(.233,.14)]:
        n=int(dl*SR);y[n:]+=g*x[:-n]
    return y
def save(name,x):
    x=reverb(x);fade=np.clip(t/1.5,0,1)*np.clip((T-t)/1.5,0,1);x*=fade;x/=np.max(np.abs(x))*1.12
    st=np.stack([x,np.roll(x,300)],1)
    with wave.open(name+'.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((st*32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',name+'.wav','-b:a','128k',name+'.mp3']);subprocess.run(['rm',name+'.wav'])
N=lambda s:440*2**(s/12)
# A 詭異音樂盒：小調搖籃曲，越來越走音
A=wind(.06)
mel=[7,10,14,12,10,7,6,7, 7,10,14,15,14,12,10,6]
for r in range(4):
    for i,s in enumerate(mel):
        st=r*7.2+i*.45;note(A,st,N(s+12),1.6,.22,2.2,((1,1),(3.01,.25),(5.2,.08)),det=r*.004*np.sin(i))
    note(A,r*7.2,N(-5),3,.10,1.2)
save('bgm_A_musicbox',A)
# B 時鐘滴答＋鋼琴低音：滴答聲撐節奏，偶爾不和諧鋼琴和弦、弦樂刮擦
B=wind(.04)
for i,st in enumerate(np.arange(0,T,.5)):
    m=(t>=st)&(t<st+.03);d=t[m]-st;B[m]+=(.18 if i%2 else .12)*rng.standard_normal(m.sum())*np.exp(-d*200)
for st,ch in [(1,[-17,-11,-10]),(8.5,[-16,-10,-9]),(16,[-17,-11,-6]),(23.5,[-18,-12,-7])]:
    for s in ch:note(B,st,N(s),5,.16,.8,((1,1),(2,.5),(3,.25),(4,.1)))
for st in [12.0,27.0]:
    m=(t>=st)&(t<st+2.2);d=t[m]-st;f=1300+200*np.sin(2*np.pi*.6*d);B[m]+=.04*np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*d/2.2)
save('bgm_B_clock',B)
# C 極簡心跳＋稀疏高音鋼琴：很安靜，像有人在暗處
C=wind(.05)
for st in np.arange(0,T,1.1):
    for off,v in [(0,.5),(.2,.35)]:
        m=(t>=st+off)&(t<st+off+.3);d=t[m]-st-off;C[m]+=v*np.sin(2*np.pi*60*d)*np.exp(-d*16)
for st,s in [(2,15),(4.2,14),(9,10),(11.5,9),(17,15),(19.3,16),(24,10),(26.6,6)]:
    note(C,st,N(s+12),3,.16,1.3,((1,1),(2,.3),(4,.05)))
save('bgm_C_heartbeat',C)
