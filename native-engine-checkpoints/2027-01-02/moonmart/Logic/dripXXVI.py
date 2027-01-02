"""Short procedural pouring foley used both in engine and for synchronized capture."""
from math import exp,sin,tau
from pathlib import Path
import random,struct,wave
path=Path(__file__).parent/'Data'/'S_MoonDrip.wav'
rate=48000
r=random.Random(609)
track=[0.0]*13440
for k in range(53):
    b=round((.007+r.random()*.189)*rate)
    amp=r.uniform(.018,.099)
    freq=r.uniform(428,2190)*(1.0 if k%4 else .53)
    life=r.uniform(.002,.018)
    for n in range(min(3590,len(track)-b)):
        t=n/rate
        track[b+n]+=amp*(1-exp(-t*2550))*exp(-t/life)*sin(tau*freq*(t+1.92*t*t))
low=soft=0.
with wave.open(str(path),'wb') as stream:
    stream.setparams((1,2,rate,len(track),'NONE',''))
    for n,v in enumerate(track):
        low+=.31*(r.uniform(-1,1)-low)
        soft+=.065*(low-soft)
        env=min(1,n/1350,(len(track)-1-n)/4110)
        stream.writeframesraw(struct.pack('<h',round(28800*env*(v+.115*(low-soft)+.027*soft))))
