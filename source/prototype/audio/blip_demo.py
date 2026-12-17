import numpy as np, subprocess, wave
sr=44100; rng=np.random.default_rng(3)
def blip(f,dur,kind):
    t=np.arange(int(sr*dur))/sr
    if kind=='lin': w=0.6*np.sin(2*np.pi*f*t)+0.25*np.sin(4*np.pi*f*t)
    else:
        vib=1+0.03*np.sin(2*np.pi*18*t)
        w=np.sign(np.sin(2*np.pi*f*vib*t))*0.35+0.4*np.sin(2*np.pi*f*0.5*t)
    env=np.minimum(1,t/0.005)*np.exp(-t/(dur*0.45))
    return w*env
def line(n,kind):
    out=[]
    base=300 if kind=='lin' else 120
    for i in range(n):
        if kind=='lin': f=base*2**(rng.choice([0,2,4,5,7])/12); d=0.07; g=0.025
        else: f=base*2**(rng.choice([0,1,3,-2])/12); d=0.11; g=0.05
        out+= [blip(f,d,kind), np.zeros(int(sr*g))]
        if i in (5,): out.append(np.zeros(int(sr*0.18)))
    return np.concatenate(out)
sil=np.zeros(int(sr*0.8))
a=np.concatenate([sil[:4000],line(14,'lin'),sil,line(12,'owl'),sil[:8000]])
a=a/np.abs(a).max()*0.8
w=wave.open('blip_demo.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr)
w.writeframes((a*32767).astype(np.int16).tobytes());w.close()
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','blip_demo.wav','-b:a','128k','blip_demo.mp3'])
print(len(a)/sr)
