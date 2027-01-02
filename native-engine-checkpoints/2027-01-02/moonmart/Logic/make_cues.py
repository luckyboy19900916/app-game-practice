"""Render four original, non-musical interaction sounds as mono WAV files."""
from pathlib import Path
import random, math, wave, array
from math import sin, exp, tau
root=Path(__file__).parent/'Data'
root.mkdir(exist_ok=True)
R=48000
random.seed(4956)
def track(t):return [0.0]*int(R*t)
def hit(data,start,freq,amplitude,decay,duration=None,attack=.003,slide=0.0):
    for j in range(min(len(data)-int(start*R),int((duration or decay*6)*R))):
        t=j/R
        envelope=min(1.,t/attack)*exp(-t/decay)
        if duration:envelope*=min(1.,(duration-t)/.008)
        data[j+int(start*R)]+=envelope*amplitude*sin(tau*(freq+slide*t)*t)
def rub(data,start,duration,amplitude,cutoff=.15):
    low=high=0.
    for j in range(int(duration*R)):
        t=j/R
        low+=cutoff*(random.uniform(-1,1)-low)
        high+=cutoff*.23*(low-high)
        data[int(start*R)+j]+=amplitude*(low-high)*sin(t*math.pi/duration)**.5
def emit(data,name,peak):
    gain=peak*32767/max(map(abs,data))
    with wave.open(str(root/(name+'.wav')),'wb') as f:
        f.setparams((1,2,R,0,'NONE','none'))
        f.writeframes(array.array('h',(int(gain*x*min(1.,(len(data)-i)/(R*.015))) for i,x in enumerate(data))).tobytes())
# A single struck brass doorbell, roller sound and the rubber stop.
a=track(1.31)
rub(a,0,.64,.28,.047)
for hz,d,vol in [(1131,.26,.27),(1140,.20,.13),(2356,.13,.075),(3694,.076,.037)]:
    hit(a,.064,hz,vol,d)
hit(a,.64,95,.17,.042)
rub(a,.632,.033,.16,.68)
emit(a,'S_MoonDoor',.64)
# Sliding metal track.
a=track(.74)
rub(a,0,.056,.31,.41)
hit(a,.018,340,.16,.025)
rub(a,.031,.49,.34,.073)
rub(a,.053,.43,.055,.49)
hit(a,.498,93,.33,.052)
hit(a,.494,197,.16,.025)
rub(a,.481,.046,.25,.37)
emit(a,'S_MoonCooler',.74)
# Can lifting off a metal shelf.
a=track(.39)
rub(a,.006,.124,.11,.12)
for hz,vol in [(944,.18),(2191,.11),(3711,.04)]:
    hit(a,.047,hz,vol,.047)
hit(a,.073,177,.21,.065,slide=-73)
rub(a,.064,.046,.14,.48)
rub(a,.107,.23,.14,.056)
emit(a,'S_MoonCan',.58)
# One scan confirmation beep and cash drawer clack.
a=track(.53)
hit(a,.008,1629,.12,.45,.108)
hit(a,.008,3258,.012,.24,.105)
for t in [.157,.211]:
    hit(a,t,163,.10,.046)
    hit(a,t,491,.076,.025)
    rub(a,t,.041,.19,.44)
rub(a,.27,.17,.12,.068)
emit(a,'S_MoonPay',.51)
