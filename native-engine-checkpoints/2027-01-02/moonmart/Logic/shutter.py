"""Two damped mechanical impacts for the camera assembly."""
import math,random,wave,struct
from pathlib import Path
r=random.Random(450)
def impulse(t,hz):
 if t<0:return 0.
 attack=min(1.,t*4100)
 return attack*(math.exp(-t*140.)*r.uniform(-.71,.71)+.41*math.sin(2*math.pi*hz*t)*math.exp(-t*98.)+.23*math.sin(2*math.pi*hz*2.37*t)*math.exp(-t*151.))
samples=[]
for i in range(11040):
 t=i/48000.
 x=.62*impulse(t,1103)+.47*impulse(t-.009,454)+.31*impulse(t-.023,711)+.44*impulse(t-.0645,932)+.69*impulse(t-.071,308)+.25*impulse(t-.0904,565)
 x+=.051*r.uniform(-1,1)*math.exp(-((t-.051)/.021)**2)
 samples.append(max(-1,min(1,x)))
with wave.open(str(Path(__file__).parent/'Data/S_MoonShutter.wav'),'wb') as w:
 w.setparams((1,2,48000,0,'NONE','not compressed'))
 w.writeframes(struct.pack('<%dh'%len(samples),*[int(x*28343) for x in samples]))
