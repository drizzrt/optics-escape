# 恐怖懸疑背景音樂試聽：程式合成（無版權問題），前 30 秒平常、後 15 秒「最後一分鐘」緊張版
import numpy as np, wave
SR=44100;T=45;t=np.arange(SR*T)/SR;rng=np.random.default_rng(7)
def env(a,b,fade=2):  # a~b 秒之間淡入淡出
    e=np.clip((t-a)/fade,0,1)*np.clip((b-t)/fade,0,1);return e
out=np.zeros_like(t)
# 低音嗡鳴（D1 ＋ 小二度不和諧）
for f,v in [(36.7,.30),(38.9,.18),(73.4,.10)]:
    out+=v*np.sin(2*np.pi*f*t+0.3*np.sin(2*np.pi*.07*t))
# 陰暗的弦樂墊音（三全音），慢慢呼吸
lfo=.5+.5*np.sin(2*np.pi*.05*t)
for f in [146.8,207.7,220.0]:
    s=sum(np.sin(2*np.pi*f*k*t*(1+.002*np.sin(2*np.pi*.3*t)))/k for k in range(1,6))
    out+=.035*s*lfo
# 風聲：濾過的噪音
n=rng.standard_normal(len(t));k=np.ones(400)/400;wind=np.convolve(n,k,'same')*3
out+=.25*wind*(.6+.4*np.sin(2*np.pi*.11*t))
# 偶爾的音樂盒音（走音），製造詭異感
bell_notes=[(4.0,880),(9.5,830.6),(15.2,698.5),(21.0,659.3),(26.5,622.3)]
for st,f in bell_notes:
    m=t>=st;d=t[m]-st;out[m]+=.12*np.sin(2*np.pi*f*d)*np.exp(-d*1.6)+.05*np.sin(2*np.pi*f*2.01*d)*np.exp(-d*3)
# 金屬刮擦聲兩次
for st in [12.0,24.0]:
    m=(t>=st)&(t<st+2.5);d=t[m]-st;f=900+300*np.sin(2*np.pi*.8*d)
    out[m]+=.05*np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*d/2.5)
# 最後一分鐘版（30 秒起）：心跳＋高音顫音弦
tense=env(30,46,1.5)
hb=np.zeros_like(t)
for st in np.arange(30,45,.75):
    for off,v in [(0,1),(.18,.7)]:
        m=(t>=st+off)&(t<st+off+.25);d=t[m]-st-off;hb[m]+=v*np.sin(2*np.pi*55*d)*np.exp(-d*18)
out+=.9*hb
trem=.5+.5*np.sign(np.sin(2*np.pi*9*t))
out+=tense*.05*trem*(np.sin(2*np.pi*587.3*t)+np.sin(2*np.pi*622.3*t))
out*=env(0,45,1.5)
out/=np.max(np.abs(out))*1.1
st=np.stack([out,np.roll(out,350)],1)
with wave.open('bgm_sample.wav','wb') as w:
    w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((st*32767).astype(np.int16).tobytes())
