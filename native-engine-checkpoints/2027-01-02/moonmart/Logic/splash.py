"""Generate the water Foley cue from transient bubble pressure and filtered spray."""
import wave,random,math,struct
from pathlib import Path
rand=random.Random(6991)
sr=44100
a=[0.] * int(sr*.65)
b=c=d=0
for i in range(len(a)):
    t=i/sr
    b+=.52*(rand.uniform(-1,1)-b)
    c+=.09*(b-c); d+=.025*(c-d)
    a[i]=(.45*b+2.7*c+5.1*d)*(1-math.exp(-770*t))*math.exp(-13*t)
for i in range(84):
    start=int(sr*rand.expovariate(12))
    f=rand.uniform(370.,3950.);amp=rand.uniform(.03,.12)*math.exp(-start/sr*6)
    for j in range(min(len(a)-start,3600)):
        t=j/sr
        a[j+start]+=amp*(1-math.exp(-800*t))*math.exp(-t*(66+f*.018))*math.sin(math.tau*f*t*(1+1.92*t))
peak=max(map(abs,a))
with wave.open(str(Path(__file__).with_name('Data')/'S_MoonSplash.wav'),'wb') as w:
    w.setparams((1,2,sr,0,'NONE','not compressed'))
    w.writeframes(b''.join(struct.pack('<h',int(27000*v/peak)) for v in a))
