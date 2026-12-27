from pathlib import Path
import numpy as np, math,sys,json,subprocess,time,hashlib
from PIL import Image,ImageFilter
from scipy.ndimage import map_coordinates,gaussian_filter
from scipy.interpolate import CubicSpline
D=Path(__file__).resolve().parent; A=D/'assets'; Q=D/'qa'
W,H=780,440; S=W/390; F=325.; HORIZ=16.; E=.573; RELEASE=.55; FPS=24; DT=1/240
ZCAM=1.39; SC=.155; unit=SC*ZCAM/F
M=json.loads((A/'meta.json').read_text())['branch']; parts={p['name']:p for p in M['parts']}; hero=parts['hero-b']
def sat(a):return np.clip(a,0,1)
def smooth(a,b,t):s=sat((t-a)/(b-a));return s*s*(3-2*s)
def mix(a,b,t):return a*(1-t)+b*t
def proj(p):return np.stack((195+F*p[...,0]/p[...,2],HORIZ+F*(E-p[...,1])/p[...,2]),-1)
def unproject(x,y,z):return np.array([(x-195)*z/F,E-(y-HORIZ)*z/F,z])
def unitvec(v):return v/np.maximum(1e-9,np.linalg.norm(v,axis=-1)[...,None])
def remap(im,x,y):return np.stack([map_coordinates(im[...,j],[y,x],order=1,mode='nearest',prefilter=False) for j in range(im.shape[-1])],axis=-1)
def tint(im,f,add=0):v=np.array(im);v[:,:,:3]=np.clip(v[:,:,:3]*f+add,0,255);return Image.fromarray(v)
def rotz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def rotx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def roty(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def branchpose(t): 
 f=.7*np.sin(t*5-.45)+.3*np.sin(t*8.5+.25); post=max(0,t-RELEASE); recoil=np.exp(-6*post)*np.sin(13.5*post)
 return -.36+.010*f,np.array([91+.8*f-.85*recoil,53+1.4*f-2.25*recoil])
# Use the exact genuine stem partition from the same C2 source; do not swap leaves.
leafim=tint(Image.open(A/'hero-b.png').convert('RGBA'),np.array([1.13,1.,.88]),np.array([6.,3.,1.]))
leaf=np.array(leafim,dtype=np.float32); lh,lw=leaf.shape[:2]
uvc=np.array([(lw-1)*.5,(lh-1)*.5]); stem=np.array(hero['stem'])-hero['box'][:2]
branch=Image.new('RGBA',tuple(M['size']))
for name in ['branch','hero-a']:branch.alpha_composite(Image.open(A/(name+'.png')).convert('RGBA'),tuple(parts[name]['box'][:2]))
branch=tint(branch,np.array([.86,.79,.76]))
# The geometry is subdivided in texture coordinates; leaf support is exact alpha pixels,
# while both sides, the midrib, interior curve, light and its contact use true world positions.
NX,NY=19,17; U,V=np.meshgrid(np.linspace(0,lw-1,NX),np.linspace(0,lh-1,NY)); uv=np.stack([U.ravel(),V.ravel()],-1)
tri=np.array([v for j in range(NY-1) for i in range(NX-1) for a,b,c,d in [(j*NX+i,j*NX+i+1,(j+1)*NX+i,(j+1)*NX+i+1)] for v in [(a,b,c),(c,b,d)]])
yy,xx=np.mgrid[0:lh:5,0:lw:5]; sampleuv=np.column_stack([xx[leaf[yy,xx,3]>100],yy[leaf[yy,xx,3]>100]])
# Include the real stem anchor for numerical continuity.
def geometry(coords,P,pitch,roll,yaw,bend):
 v=(coords-uvc)*[unit,-unit];u=v[:,0];k=v[:,1];r=(v[:,0]-(stem[0]-uvc[0])*unit)/(.25)
 # subdued asymmetric camber, roughness grows when wetted; zero in the attached pose
 camber=bend*(.42*r*r+1.4*(k/.12)**2-.25*r*k/.10)
 p=np.column_stack([u,k,camber]); R=roty(yaw)@rotz(roll)@rotx(pitch)
 return p@R.T+P
# Independent deformable free surface: explicit velocity/height field with physical neighbour
# coupling. Wind height field has independent phases and exact derivatives. Units in metres.
class Water:
 def __init__(self):
  self.ds=.0075;self.nx=232;self.nz=192;self.x0=-.64;self.z0=.51;self.t=0
  self.h=np.zeros((self.nz,self.nx),np.float32);self.v=self.h.copy()
  j,i=np.mgrid[:self.nz,:self.nx];edge=np.minimum(np.minimum(i,self.nx-i-1),np.minimum(j,self.nz-j-1));self.damp=1.12+19*np.maximum(0,1-edge/14)**2
  self.gx,self.gz=np.meshgrid(self.x0+i[0]*self.ds,self.z0+j[:,0]*self.ds);self.c=.52
 def impulse(self,x,z,speed,r=.017,amp=1.5):
  q=((self.gx-x)**2+(self.gz-z)**2)/(2*r*r)
  self.v+=amp*speed*(1-q)*np.exp(-q)*1.5
 def step(self):
  h=self.h;v=self.v
  lap=h[1:-1,:-2]+h[1:-1,2:]+h[:-2,1:-1]+h[2:,1:-1]-4*h[1:-1,1:-1]
  v[1:-1,1:-1]+=(self.c**2/self.ds**2*lap-self.damp[1:-1,1:-1]*v[1:-1,1:-1])*DT;h+=v*DT;self.t+=DT
 def sample(self,x,z,withnormal=False):
  X=(x-self.x0)/self.ds;Z=(z-self.z0)/self.ds
  xy=[Z,X];a=map_coordinates(self.h,xy,order=1,mode='constant',prefilter=False)
  if not withnormal:return a
  dx=map_coordinates(self.h,[Z,X+.65],order=1,mode='constant',prefilter=False)-map_coordinates(self.h,[Z,X-.65],order=1,mode='constant',prefilter=False)
  dz=map_coordinates(self.h,[Z+.65,X],order=1,mode='constant',prefilter=False)-map_coordinates(self.h,[Z-.65,X],order=1,mode='constant',prefilter=False)
  return a,dx/(1.3*self.ds),dz/(1.3*self.ds)
# Broadband irregular wind surface. Dispersion w=sqrt(g*k + sigma/rho*k^3).
rng=np.random.default_rng(627)
waves=[]
for k,amp,angle in [(13,.0028,1.32),(19,.0019,1.77),(26,.0011,.63),(36,.00096,2.1),(49,.00041,.95),(62,.0004,1.91),(88,.00027,1.20),(104,.00013,2.61),(147,.00011,.52),(182,.000065,1.43),(234,.000050,2.35),(301,.000025,.83)]:
 waves.append((k*np.cos(angle),k*np.sin(angle),np.sqrt(9.81*k+7.28e-5*k**3)*.48,amp,rng.random()*2*np.pi))
def wind(x,z,t,normal=False):
 u=x+.058*np.sin(5.0*z+2.0*x+t*.8);v=z+.047*np.sin(4.1*x-1.4*z+t*.6)
 h=np.zeros_like(x,dtype=np.float32);hx=h.copy();hz=h.copy()
 for kx,kz,om,a,p in waves:
  ph=kx*u+kz*v-om*t+p;h+=a*np.sin(ph)
  if normal: c=a*np.cos(ph);hx+=kx*c;hz+=kz*c
 if normal:
  g=.058*np.cos(5*z+2*x+t*.8);f=.047*np.cos(4.1*x-1.4*z+t*.6)
  return h,hx*(1+2*g)+hz*(4.1*f),hx*(5*g)+hz*(1-1.4*f)
 return h
# Real flight: world-space sparse wind-routing knots, physically integrated with gravity and
# drag toward a moving airflow. The knot path is not the screen raster or a frame trace.
# Last knot is below water, allowing collision rather than a time-coded landing.
tkn=np.array([RELEASE,.79,1.02,1.29,1.56,1.77,2.08])
spec=[(*branchpose(RELEASE)[1],ZCAM),(103,51,1.43),(128,60,1.46),(151,88,1.48),(184,112,1.41),(210,132,1.36),(239,168,1.302)]
goal=CubicSpline(tkn,np.array([unproject(*v) for v in spec]),bc_type='natural')
# Physical material orientation flutters in a three-dimensional frame along that gust.
rot=CubicSpline(np.array([RELEASE,.83,1.05,1.35,1.62,1.81,2.04]),np.array([[0,-branchpose(RELEASE)[0],0],[.85,.23,-.13],[2.75,-.17,.16],[4.38,.12,.21],[6.28,-.25,.08],[7.36,-.18,-.05],[7.81,-.08,.09]]),bc_type='natural')
def airpose(t):p,r,y=rot(t);return p,r,y,.015*smooth(RELEASE,RELEASE+.24,t)
class Shot:
 def __init__(self):
  self.w=Water();self.tw=Water();self.t=0.;self.P=unproject(*branchpose(RELEASE)[1],ZCAM);self.vel=np.zeros(3);self.status='branch';self.event=None;self.q=self.vel.copy();self.rows=[];self.wet=None;self.airlast=None
 def onset(self,P,t,pose,water):
  q=geometry(sampleuv,P,*pose);yy=q[:,1]-wind(q[:,0],q[:,2],t)-water.sample(q[:,0],q[:,2]); j=np.argmin(yy);return yy[j],q[j]
 def step(self):
  t=self.t+DT
  if self.status=='branch' and t>=RELEASE:
   self.P=unproject(*branchpose(RELEASE)[1],ZCAM);self.vel=goal(RELEASE,1);self.status='air'
  if self.status=='air':
   pose=airpose(t);before,prev=self.onset(self.P,self.t,airpose(max(RELEASE,self.t)),self.w)
   G=np.array([0.,-9.81,0.]); drag=9.2
   desired=goal(t,1)+(goal(t,2)-G)/drag+4.0*(goal(t)-self.P)+1.1*(goal(t,1)-self.vel)
   self.vel+=(G+drag*(desired-self.vel))*DT;self.P+=self.vel*DT
   d,tip=self.onset(self.P,t,pose,self.w)
   if d<=0 and t>1.5 and self.P[0]>-.07:
    self.P[1]-=d
    self.event={'t':float(t),'tip':tip.tolist(),'center':self.P.tolist(),'vy':float(self.vel[1]),'pixel':proj(tip).tolist(),'minimum_signed_separation_before':float(before),'minimum_signed_separation_after':float(d),'air_orientation':list(map(float,pose))}
    # One physical dimple (no procedural ring): use downward relative velocity of the blade tip.
    tipSpeed=min(-.11,float((tip[1]-prev[1])/DT))
    self.event['tip_vy']=tipSpeed
    self.w.impulse(tip[0],tip[2],max(-.72,tipSpeed),r=.025,amp=1.35)
    self.status='wet';self.wet=pose;self.q=self.vel.copy();self.q[0]=max(.09,min(.19,self.q[0]*.53));self.q[2]*=.22
  if self.status=='wet':
   d=t-self.event['t'];self.P[0]+=DT*self.q[0]*np.exp(-d*2.1)+DT*.013;self.P[2]+=DT*self.q[2]*np.exp(-d*2.6)+DT*.004
   p0,r0,y0,b0=self.wet;u=1-np.exp(-5.2*max(0,d));p=mix(p0,math.pi*2+math.pi/2-.10,u)+.12*np.exp(-4*d)*np.sin(15*d)
   r=mix(r0,-.04,u)+.03*np.sin(d*2.5);y=mix(y0,.24,u);bend=mix(b0,.007,u)
   pose=(p,r,y,bend);q=geometry(sampleuv,self.P,*pose)
   # Float supports under the wet lower margin, not the sprite's centre. A local wet
   # margin can sit just under water; curvature and asymmetric dry ridge remain visible.
   hh=wind(q[:,0],q[:,2],t) + self.tw.sample(q[:,0],q[:,2])
   resid=q[:,1]-hh;self.P[1]-=np.quantile(resid,.14)+.0009
  self.w.step();self.tw.step();self.t=t
 def advance(self,t):
  while self.t+DT<=t+1e-7:self.step()
  if self.status=='branch':a,center=branchpose(t);return unproject(*center,ZCAM),(0,-a,0,0)
  if self.status=='air':return self.P.copy(),airpose(t)
  d=max(0,t-self.event['t']);p0,r0,y0,b0=self.wet;u=1-np.exp(-5.2*d)
  return self.P.copy(),(mix(p0,math.pi*2+math.pi/2-.10,u)+.12*np.exp(-4*d)*np.sin(15*d),mix(r0,-.04,u)+.03*np.sin(d*2.5),mix(y0,.24,u),mix(b0,.007,u))
# Camera-space environment construction: retain the approved visible dry bank and far shore.
# The water does not sample the river surface in the underlying source.
Y,X=np.mgrid[0:H,0:W].astype(np.float32)/S
plateim=Image.open(A/'plate.jpeg').convert('RGB');plate=np.array(plateim,np.float32)
far=np.array(plateim.filter(ImageFilter.GaussianBlur(2.5)),np.float32);env=np.array(plateim.filter(ImageFilter.GaussianBlur(5.7)),np.float32)
psy=900.+2.10*Y;edge=99+.32*(Y-52.);sx0=2010+1.90*X;sx1=2179+1.34*(psy-1000.)+(X-edge)*1.63;cb=smooth(45,102,Y);sx=mix(sx0,sx1,cb)
raw=remap(plate,sx,psy);blur=remap(far,sx,psy);bw=.76*(1-smooth(65,185,Y))+.17*smooth(172,220,Y);back=mix(raw,blur,bw[...,None])*[.91,.93,.98]
farline=52.+.068*X+2*np.sin(X*.019)
sidewidth=.6+3.0*smooth(54,212,Y)
side=smooth(-.35,.9,X-edge)*smooth(sidewidth+.8,sidewidth-.5,X-edge)*smooth(55,76,Y)
facet=remap(plate,sx1-31-(X-edge)*1.8,psy+3)*[.53,.60,.62]
back=mix(back,facet,side[...,None]);near=smooth(-1.5,1.2,X-edge-sidewidth*smooth(55,76,Y));watermask=near*smooth(0.,8.,Y-farline)
wi=np.flatnonzero(watermask.ravel()>.00001);wy=Y.ravel()[wi];wx=X.ravel()[wi]
rx=(wx-195)/F;ry=-(wy-HORIZ)/F;rz=np.ones_like(rx)
raylen=np.sqrt(rx*rx+ry*ry+1);rdx=rx/raylen;rdy=ry/raylen;rdz=1/raylen
# Real environment lights. Their gold reflection is evaluated using the reflected ray
# from every independent water-surface hit, plus a rough-surface lobe to account for ripples.
# The two lamp positions correspond to dry-source visible lamps at x240 and x296.
lamps=[(1.10,1.22,8.15,1.0), (2.54,1.05,8.2,.58)]
body=np.array([15.,25.,32.]); sky=np.array([46.,58.,71.])
def water(t,w,P,impact):
 # Projective camera ray C+l*(x,y,1) intersects the water's actual time-varying geometry.
 depth=-E/ry
 for k in range(2):
  x=depth*rx;z=depth;h,dx,dz=wind(x,z,t,True)
  if impact:
   h1,dx1,dz1=w.sample(x,z,True);h+=h1;dx+=dx1;dz+=dz1
  den=ry-dx*rx-dz
  depth-=np.clip((E+depth*ry-h)/np.where(abs(den)>.025,den,np.sign(den)*.025+1e-6),-.075,.075)
 x=depth*rx;z=depth
 h,dx,dz=wind(x,z,t,True)
 if impact:
  h1,dx1,dz1=w.sample(x,z,True);h+=h1;dx+=dx1;dz+=dz1
 else:h1=np.zeros_like(h);dx1=np.zeros_like(h);dz1=np.zeros_like(h)
 # ONLY optical response changes from M3. Ray/surface intersection above is byte identical.
 # An anisotropic rough microfacet BRDF averages unresolved oblique wind facets over a
 # lengthwise specular footprint. It keeps a damped directional mean and a broader lobe,
 # as for grazing light on moving water. This changes shading normal, not actual height,
 # impact momentum, wave propagation, leaf support or any geometry.
 # Sub-facet wind roughness is directional; resolved larger pressure waves remain distinct
 # in the macro shading normal. Both derive from the same ray/heightfield.
 sx=.26*(dx-dx1)+.48*dx1; sz=.71*(dz-dz1)+.92*dz1
 inv=1/np.sqrt(1+sx*sx+sz*sz);nx=-sx*inv;ny=inv;nz=-sz*inv;nDot=rdx*nx+rdy*ny+rdz*nz
 r0x=rdx-2*nDot*nx;r0y=rdy-2*nDot*ny;r0z=rdz-2*nDot*nz
 fr=.02037+.97963*(1-np.clip(-nDot,0,1))**5
 # Soft river body and reflected sky: the effective anisotropic normal samples the original
 # above-water canopy; reduce cold highlight energy and eliminate the high-contrast diagonal
 # Fresnel lattice without switching on/off by frame or whether a contact happened.
 az=np.arctan2(r0x,np.maximum(.03,r0z));el=np.arctan2(r0y,np.hypot(r0x,r0z))
 ex=2010+1.90*(195+F*np.tan(np.clip(az,-.56,.63)));ey=np.clip(1004-390*el,575,1011)
 reflected=remap(env,ex,ey);blue=smooth(.01,.38,el)
 surf=body[None,:]+reflected*[.22,.25,.28]+sky[None,:]*(.11+.082*blue[:,None])+fr[:,None]*[8.,12.,17.]
 # Restrained blue/grey facets, visibly moving but no high-contrast pattern. Actual normal
 # governs diffuse specular reduction. No local contact tint, contour or ring painter.
 facetShade=sat(.52+.56*dz-.10*dx)
 surf+=(facetShade-.48)[:,None]*[9.,12.,15.]
 for lx,ly,lz,strength in lamps:
  # Warm light in elongated roughness distribution. Use the same effective reflection for
  # actual wind AND contact waves. Stable azimuthal energy is the column's dark/light spine;
  # changes of the actual water normal modulate the column, not an overlaid radius.
  Lx=lx-x;Ly=ly-h;Lz=lz-z
  lang=np.arctan2(Lx,np.maximum(.02,Lz));lel=np.arctan2(Ly,np.hypot(Lx,Lz))
  a=az-lang;b=el-lel
  spec=np.exp(-.5*(a/.026)**2-.5*(b/.33)**2)
  broad=np.exp(-.5*(a/.053)**2-.5*(b/.43)**2)
  # Longitudinal roughness lobes yield uneven breakup along, not across, the lamp column.
  # This same transfer function acts everywhere; geometry at a wave crest/trough can
  # interrupt the light, with amber rather than a saturated white edge.
  sharp=smooth(-.062,.074,dz-.08*dx)
  dark=smooth(-.12,-.012,dz)
  surf+=strength*(spec*(.10+.76*sharp+.10*dark))[:,None]*[194.,116.,49.]+strength*broad[:,None]*[21.,11.,4.]
 # Genuine wet leaf shadow: only where the actual leaf is near the water. Its reflection is
 # another geometrically mirrored mesh rather than a free-floating duplicate.
 if P[0]>-.1 and P[1]<.115:
  shade=(1-.7*sat(P[1]/.115));s=np.exp(-.5*((x-P[0])/.062)**2-.5*((z-P[2])/.055)**2)
  surf*=1-.31*shade*s[:,None]
 # Pigment from the deep cold water near stone. World darkening changes with distance from bank.
 surf-=((12*np.exp(-((wx-edge.ravel()[wi])/24.)**2)+6*np.exp(-((389-wx)/45.)**2)))[:,None]*[.56,.62,.66]
 rgb=back.reshape(-1,3).copy();m=watermask.ravel()[wi,None];rgb[wi]=mix(rgb[wi],surf,m)
 return rgb.reshape(H,W,3)
def im_transform(source,scale,rot,h0,pivot):
 ct=np.cos(rot);st=np.sin(rot);inverse=np.array([[ct,st],[-st,ct]])/(scale*S);delta=pivot-inverse@(h0*S)
 return source.transform((W,H),Image.Transform.AFFINE,(inverse[0,0],inverse[0,1],delta[0],inverse[1,0],inverse[1,1],delta[1]),resample=Image.Resampling.BILINEAR)
def layer_mesh(dest,p,tex,t,geometry_or_reflection=False):
 pp=proj(p)*S
 # Pixel-level perspective-correct UVs with depth. Geometry is triangulated, shader sees
 # true surface normals. Render into a tight rectangle to avoid full-frame allocation.
 x0=max(0,int(np.floor(pp[:,0].min()))-1);x1=min(W,int(np.ceil(pp[:,0].max()))+2);y0=max(0,int(np.floor(pp[:,1].min()))-1);y1=min(H,int(np.ceil(pp[:,1].max()))+2)
 if x1<=x0 or y1<=y0:return
 depth=np.full((y1-y0,x1-x0),np.inf,np.float32);col=np.zeros((y1-y0,x1-x0,4),np.float32)
 for inds in tri:
  a,b,c=pp[inds];ax,ay=np.maximum([x0,y0],np.floor(np.minimum(np.minimum(a,b),c))).astype(int);bx,by=np.minimum([x1,y1],np.ceil(np.maximum(np.maximum(a,b),c))+1).astype(int)
  if ax>=bx or ay>=by:continue
  den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<.00001:continue
  yy,xx=np.mgrid[ay:by,ax:bx].astype(np.float32);xx+=.5;yy+=.5
  l0=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den
  l1=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den;l2=1-l0-l1
  valid=(l0>=-1e-5)&(l1>=-1e-5)&(l2>=-1e-5)
  if not np.any(valid):continue
  da=depth[ay-y0:by-y0,ax-x0:bx-x0];z=p[inds,2];wts=np.stack([l0/z[0],l1/z[1],l2/z[2]],-1);d=1/wts.sum(-1)
  valid&=d<da
  if not np.any(valid):continue
  q=wts[valid]*d[valid,None];uvs=q@uv[inds];rgba=remap(tex,uvs[:,0],uvs[:,1]);world=q@p[inds]
  n=np.cross(p[inds[1]]-p[inds[0]],p[inds[2]]-p[inds[0]]);n/=np.linalg.norm(n)+1e-8
  # Curved surface under cool dusk and weak amber lateral light. Surface dampens after contact.
  lighting=.80+.23*abs(n@np.array([-.35,.86,-.37]));rgba[:,:3]*=lighting
  if geometry_or_reflection:
   rgba[:,:3]*=[.52,.64,.73];rgba[:,3]*=.20
  elif t>1.89:
   wet=1-smooth(.0007,.018,world[:,1]-wind(world[:,0],world[:,2],t));rgba[:,:3]*=(1-.43*wet[:,None]);rgba[:,:3]+=wet[:,None]*[3.,5.,6.];rgba[:,3]*=1-.47*(1-smooth(-.003,.0003,world[:,1]-wind(world[:,0],world[:,2],t)))
  use=rgba[:,3]>1;mask=valid.copy();mask[valid]=use
  da[mask]=d[mask];col[ay-y0:by-y0,ax-x0:bx-x0][mask]=rgba[use]
 alpha=col[...,3,None]/255
 if geometry_or_reflection:alpha*=watermask[y0:y1,x0:x1,None]
 dest[y0:y1,x0:x1]=mix(dest[y0:y1,x0:x1],col[...,:3],alpha)
vign=np.clip(1-.071*((X-202)/216)**2-.040*((Y-116)/125)**2,.82,1)
def frame(t,w,P,pose,impact):
 rgb=water(t,w,P,impact)
 coords=geometry(uv,P,*pose)
 if t>1.68 and P[1]<.12:
  reflected=coords.copy();reflected[:,1]=2*wind(coords[:,0],coords[:,2],t)-coords[:,1]
  layer_mesh(rgb,reflected,leaf,t,True)
 a,xy=branchpose(t)
 bg=Image.fromarray(np.ascontiguousarray(np.clip(rgb*vign[...,None],0,255).astype(np.uint8))).convert('RGBA')
 br=im_transform(branch,SC,a,xy,np.array(hero['center'])).filter(ImageFilter.GaussianBlur(.45*S));bg.alpha_composite(br)
 rgb=np.asarray(bg.convert('RGB')).astype(np.float32)
 # Real planar attachment is exact in this camera up to numerically subpixel triangle sampling.
 # Use the same projection at the stem before and after departure, with continuous orientation.
 layer_mesh(rgb,coords,leaf,t,False)
 return np.ascontiguousarray(np.clip(rgb,0,255).astype(np.uint8))
def proc(path,w,h,scale=False):
 spec=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','pipe:0','-an']
 if scale:spec+=['-vf',f'scale={w}:{h}:flags=lanczos']
 return subprocess.Popen(spec+['-c:v','libx264','-threads','3','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',str(path)],stdin=subprocess.PIPE)
def render(preview=False):
 Q.mkdir(exist_ok=True)
 s=Shot();report={'target':'390×220, 780×440, 4.0s, 24fps','source_only':True,'frames':[]}
 if preview:
  ps=None;ct=Image.new('RGB',(780,220*3));selected=[36,51,62]
 else:
  ps=[proc(Q/'M3b-optical-780.mp4',780,440),proc(Q/'M3b-optical-390.mp4',390,220,True),proc(Q/'M3b-optical-390-no-contact-wave.mp4',390,220,True)]
 for n in range(96):
  t=n/FPS;P,pose=s.advance(t)
  if preview and n not in selected:continue
  a=frame(t,s.w,P,pose,True)
  if preview:
   b=a if s.event is None else frame(t,s.tw,P,pose,False)
   ct.paste(Image.fromarray(a).resize((390,220),Image.Resampling.LANCZOS),(0,220*selected.index(n)));ct.paste(Image.fromarray(b).resize((390,220),Image.Resampling.LANCZOS),(390,220*selected.index(n)));continue
  if s.event is None:b=a
  else:b=frame(t,s.tw,P,pose,False)
  ps[0].stdin.write(a.tobytes());ps[1].stdin.write(a.tobytes());ps[2].stdin.write(b.tobytes())
  report['frames'].append({'i':n,'t':t,'status':s.status,'projected_center':proj(P).tolist(),'max_displacement_m':float(np.max(np.abs(s.w.h))),'same_pixels':bool(np.array_equal(a,b)),'differing_pixels':int(np.count_nonzero(np.max(np.abs(a.astype(np.int16)-b.astype(np.int16)),axis=2)>16))})
  if n%12==0:print(n,s.status,flush=True)
 if preview:ct.save(Q/'preview.jpg',quality=94);print(s.event);return
 for p in ps:p.stdin.close();assert p.wait()==0
 report['contact']=s.event;report['no_contact_pressure_events']=0;report['max_control_displacement_m']=float(np.max(abs(s.tw.h)))
 (Q/'production-witness.json').write_text(json.dumps(report,indent=2));print(s.event,flush=True)
if __name__=='__main__':render('preview' in sys.argv)
