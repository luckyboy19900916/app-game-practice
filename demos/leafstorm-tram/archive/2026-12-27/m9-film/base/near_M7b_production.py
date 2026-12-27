"""M7b near production, wet contact-only change; frozen M7 air, water and C2 assets. All air position/attitude
integrated, same geometry for render and contact. No target or timed contact."""
from pathlib import Path
import sys,importlib.util,inspect,math,hashlib,json
import numpy as np
from PIL import Image,ImageFilter
D=Path(__file__).resolve().parent
P_SOURCE=D/'source/engines/near/render.py'
spec=importlib.util.spec_from_file_location('locked_near',P_SOURCE);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def rot(q):
 p,r,y,b=q;return m.roty(y)@m.rotz(r)@m.rotx(p)
def gauss(t,c,w):return np.exp(-.5*((t-c)/w)**2)
def surround(P,t):
 x,y,z=P;g=gauss(t,1.13,.61);curl=np.sin(8*x+2.9*z-3.7*t)
 return np.array([.33+.24*g+.053*curl,.10+.43*gauss(t,.84,.53)+.05*np.sin(z*5+x*4-t*3),.03+.065*np.sin(3.5*x+2*z-t*4)-.049*g])
class Shot:
 def __init__(self,pressure=True):
  self.w=m.Water();self.tw=m.Water();self.t=0.;self.P=m.unproject(*m.branchpose(m.RELEASE)[1],m.ZCAM);self.vel=np.zeros(3);self.status='branch';self.event=None;self.q=self.vel.copy();self.angles=np.array([0.,-m.branchpose(m.RELEASE)[0],0.]);self.omega=np.array([.95,-.29,.24]);self.bend=0.;self.wet=None;self.pressure=pressure
 def pose(self):return (*self.angles,self.bend)
 def onset(self,P,t,pose,w):
  q=m.geometry(m.sampleuv,P,*pose); yy=q[:,1]-m.wind(q[:,0],q[:,2],t)-w.sample(q[:,0],q[:,2]);i=int(np.argmin(yy));return float(yy[i]),q[i]
 def step(self):
  t=self.t+m.DT;dt=m.DT
  if self.status=='branch' and t>=m.RELEASE:
   a,c=m.branchpose(m.RELEASE);self.P=m.unproject(*c,m.ZCAM);_,cl=m.branchpose(m.RELEASE-dt);self.vel=(self.P-m.unproject(*cl,m.ZCAM))/dt;self.angles[:]=[0.,-a,0.];self.status='air'
  if self.status=='air':
   before,prev=self.onset(self.P,self.t,self.pose(),self.w)
   rel=surround(self.P,t)-self.vel;speed=np.linalg.norm(rel);local=rot(self.pose()).T@rel;inc=abs(local[2])/(speed+1e-8)
   drag=17.8*(.71+.29*inc);self.vel+=(np.array([0.,-9.81,0.])+drag*rel)*dt
   vortex=np.array([np.sin(6*self.P[0]+3*t),np.sin(3*self.P[2]-5*t),np.cos(5*self.P[0]+4*t)])
   torque=np.array([8.8*speed**2+2.5*local[1]*local[2],-3.2*local[0]*local[2],2.8*local[0]*local[1]])+vortex*np.array([2.1,1.15,1.25])
   self.omega+=(torque-np.array([.92,1.35,1.20])*self.omega)*dt;self.angles+=self.omega*dt
   target=.008+.019*min(1.,speed)*(.4+.6*inc);self.bend+=(target-self.bend)*dt*8;self.P+=self.vel*dt
   d,tip=self.onset(self.P,t,self.pose(),self.w)
   if d<=0:
    self.P[1]-=d;tipSpeed=min(-.11,float((tip[1]-prev[1])/dt))
    self.event={'t':float(t),'tip':tip.tolist(),'center':self.P.tolist(),'vy':float(self.vel[1]),'pixel':m.proj(tip).tolist(),'minimum_signed_separation_before':before,'minimum_signed_separation_after':d,'air_orientation':list(map(float,self.pose())),'tip_vy':tipSpeed}
    if self.pressure:self.w.impulse(tip[0],tip[2],max(-.72,tipSpeed),r=.025,amp=1.35)
    self.status='wet';self.wet=self.pose();self.q=self.vel.copy();self.q[0]=max(.09,min(.19,self.q[0]*.53));self.q[2]*=.22
    self.flatPitch=math.pi/2+math.pi*round((self.wet[0]-math.pi/2)/math.pi);self.flatRoll=2*math.pi*round(self.wet[1]/(2*math.pi))-.04;self.flatYaw=self.wet[2]*.5+.1
    # Tip that actually struck is preserved as the material contact pivot. Water
    # resistance damps horizontal travel, while buoyancy produces an angular
    # restoring torque toward a water-supported blade, not a timed pose cue.
    vertices=m.geometry(m.sampleuv,self.P-np.array([0,-d,0.]),*self.wet)
    self.wetUV=m.sampleuv[int(np.argmin(np.linalg.norm(vertices-tip,axis=1)))].copy()
    self.wetAnchor=np.array([tip[0],tip[2]],float)
    self.wetAngles=np.array(self.wet[:3],float)
    self.wetOmega=self.omega.copy()*.40
    self.wetBend=float(self.wet[3])
    self.flat=np.array([self.flatPitch,self.flatRoll,self.flatYaw])
    self.event['material_contact_uv']=self.wetUV.tolist()
  if self.status=='wet':
   d=t-self.event['t']
   # Net buoyancy/support torque integrates angular velocity; a strongly damped
   # wet blade quickly lies down around its first actual supporting tip.
   stiffness=np.array([215.,140.,40.]); damping=np.array([22.,22.,14.])
   self.wetOmega+=dt*(stiffness*np.sin(self.flat-self.wetAngles)-damping*self.wetOmega)
   self.wetAngles+=dt*self.wetOmega
   self.wetBend+=(.007-self.wetBend)*dt*15.
   self.wetAnchor+=dt*np.array([.021+.30*self.q[0]*np.exp(-d*10),.004+.30*self.q[2]*np.exp(-d*10)])
   pivot=m.geometry(np.asarray([self.wetUV]),np.zeros(3),*self.wetpose(t))[0]
   self.P[[0,2]]=self.wetAnchor-pivot[[0,2]]
   q=m.geometry(m.sampleuv,self.P,*self.wetpose(t));hh=m.wind(q[:,0],q[:,2],t)+self.tw.sample(q[:,0],q[:,2])
   sink=.14+.16*(1-np.exp(-d*12.))
   self.P[1]-=np.quantile(q[:,1]-hh,sink)+.0009
  self.w.step();self.tw.step();self.t=t
 def wetpose(self,t):
  return (*self.wetAngles,self.wetBend)
 def advance(self,t):
  while self.t+m.DT<=t+1e-7:self.step()
  if self.status=='branch':a,c=m.branchpose(t);return m.unproject(*c,m.ZCAM),(0,-a,0,0)
  return self.P.copy(),self.pose() if self.status=='air' else self.wetpose(t)
old=inspect.getsource(m.layer_mesh);src=old.replace('def layer_mesh(','def production_mesh(').replace('geometry_or_reflection=False):','geometry_or_reflection=False,wetState=False):')
mark="lighting=.80+.23*abs(n@np.array([-.35,.86,-.37]));rgba[:,:3]*=lighting"
replace="""mean=world.mean(axis=0);eye=unitvec(np.array([-mean[0],E-mean[1],-mean[2]]))
  back=(np.dot(n,eye)<0);face=n if np.dot(n,eye)>0 else -n
  daylight=max(0,float(np.dot(face,unitvec(np.array([-.35,.78,-.44])))))
  ld=unitvec(np.array([1.10,1.22,8.15])-mean);warmth=max(0,float(np.dot(face,ld)))
  pigment=rgba[:,:3].copy();lum=pigment@np.array([.26,.61,.13])
  if back:
   pigment=.70*pigment+.30*lum[:,None]*np.array([.99,1.,.96]);pigment*=np.array([.86,.95,.94])
  pigment*=.73+.43*daylight+.20*warmth;pigment+=lum[:,None]*warmth*np.array([.105,.05,.008])[None,:]
  rgba[:,:3]=mix(rgba[:,:3]*(.80+.23*abs(n@np.array([-.35,.86,-.37]))),pigment,smooth(.55,.69,t))"""
assert mark in src;scope=dict(m.__dict__);exec(src.replace(mark,replace).replace('elif t>1.89:','elif wetState:'),scope);mesh=scope['production_mesh']
def draw(t,shot,P,pose):
 rgb=m.water(t,shot.w,P,True);coords=m.geometry(m.uv,P,*pose)
 if P[1]<.12:
  reflected=coords.copy();reflected[:,1]=2*m.wind(coords[:,0],coords[:,2],t)-coords[:,1];mesh(rgb,reflected,m.leaf,t,True,shot.status=='wet')
 a,xy=m.branchpose(t);bg=Image.fromarray(np.ascontiguousarray(np.clip(rgb*m.vign[...,None],0,255).astype(np.uint8))).convert('RGBA')
 br=m.im_transform(m.branch,m.SC,a,xy,np.array(m.hero['center'])).filter(ImageFilter.GaussianBlur(.45*m.S));bg.alpha_composite(br);rgb=np.asarray(bg.convert('RGB')).astype(np.float32);mesh(rgb,coords,m.leaf,t,False,shot.status=='wet')
 return np.ascontiguousarray(np.clip(rgb,0,255).astype(np.uint8))
def main():
 s=Shot();control=Shot(False);rows=[]
 mode=sys.argv[1] if len(sys.argv)>1 else 'state'
 if mode=='all':
  pw=m.proc(D/'M7b-near-production-780.mp4',780,440);pm=m.proc(D/'M7b-near-production-390.mp4',390,220,True);pn=m.proc(D/'M7b-near-no-contact-pressure-390.mp4',390,220,True)
 for i in range(96):
  t=i/24;P,pose=s.advance(t);CP,CQ=control.advance(t);assert np.max(abs(P-CP))<1e-7
  xy=m.proj(P);row={'frame':i,'time':t,'status':s.status,'center':P.tolist(),'pixel':xy.tolist(),'pose':list(map(float,pose)),'pressurePeak':float(np.max(abs(s.w.h))),'angular_velocity':(s.wetOmega if s.status=='wet' else s.omega).tolist()};rows.append(row)
  if s.status=='wet':row['support_pivot_xz']=s.wetAnchor.tolist()
  if i%6==0:print(i,s.status,xy.round(1),np.round(pose,2),flush=True)
  if mode=='all':
   frame=draw(t,s,P,pose);no=frame if s.event is None else draw(t,control,CP,CQ)
   for proc,im in ((pw,frame),(pm,frame),(pn,no)):proc.stdin.write(im.tobytes())
   row['differing_pressure_pixels']=int(np.count_nonzero(np.max(abs(frame.astype(np.int16)-no),axis=2)>12))
 print('CONTACT',json.dumps(s.event),flush=True)
 if mode=='all':
  for p in (pw,pm,pn):p.stdin.close();assert p.wait()==0
  (D/'near-M7b-production-witness.json').write_text(json.dumps({'contact':s.event,'control_contact':control.event,'control_pressure_peak':float(np.max(abs(control.w.h))),'frames':rows,'water_source_sha256':hashlib.sha256(P_SOURCE.read_bytes()).hexdigest(),'no_old_goal_or_rotation_used':True},indent=2))
if __name__=='__main__':main()
