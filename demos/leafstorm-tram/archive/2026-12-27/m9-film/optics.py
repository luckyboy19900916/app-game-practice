"""M9-C: director's broken glint on the M8 near-water surface. No import-time side effects.
Usage: import near_M7b_production as n; from near_water_m9 import install; install(n)
Returns the previous shader. Keeps all world/pressure/camera/mesh code and existing draw(t,shot,P,pose).
Not a screen-space overlay: coarse slopes affect reflected world ray through local capillary coherence."""
from pathlib import Path
import hashlib,inspect
BASE_SHA='ce2fbd7e4c122edce08070ea6126d66bd352624b8d349d3ded75621cde26f2b8'
def _swap(s,a,b):
 if s.count(a)!=1:raise ValueError('Different reference water renderer; refusing to substitute')
 return s.replace(a,b)
def make(n):
 m=n.m
 if hashlib.sha256(Path(m.__file__).read_bytes()).hexdigest()!=BASE_SHA:
  raise ValueError('Unrecognised near-water source; refusing to substitute')
 if getattr(m.water,'_m9_optical_candidate',False):
  return m.water
 source=inspect.getsource(m.water)
 source=_swap(source,"sx=.26*(dx-dx1)+.48*dx1; sz=.71*(dz-dz1)+.92*dz1","""wxn=dx-dx1;wzn=dz-dz1
 # Unresolved patches of differently oriented capillary roughness do not reflect a single continuous contour.
 ripplegrain=(.52*np.sin(34*x+13*z-1.83*t+.38*np.sin(6*z))+.29*np.cos(16*x-30*z+2.27*t)+.19*np.sin(46*z+9*x-2.51*t))
 coherence= .12+.84*sat((ripplegrain+.65)/1.25)+.15*(1-smooth(.035,.11,np.abs(wxn)+.6*np.abs(wzn)))
 sx=.26*wxn+ .43*coherence*dx1; sz=.71*wzn+ .75*coherence*dz1
 """)
 source=_swap(source,"facetShade=sat(.52+.56*dz-.10*dx)","facetShade=sat(.52+.56*wzn-.10*wxn + coherence*(.26*dz1-.04*dx1))")
 source=_swap(source,"sharp=smooth(-.062,.074,dz-.08*dx)\n  dark=smooth(-.12,-.012,dz)","""wrinkled=wzn-.08*wxn+coherence*(.74*dz1-.12*dx1)
  sharp=smooth(-.062,.074,wrinkled)
  dark=smooth(-.12,-.012,wzn+coherence*.36*dz1)""")
 ns=dict(m.__dict__);exec(compile(source,'<M9-Director-water-C>','exec'),ns)
 shader=ns['water'];shader._m9_optical_candidate=True
 return shader
def install(n):
 prev=n.m.water
 n.m.water=make(n)
 return prev
