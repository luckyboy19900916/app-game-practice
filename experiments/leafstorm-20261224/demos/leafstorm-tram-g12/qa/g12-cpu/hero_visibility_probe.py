"""Geometry/alpha overlap estimate only, not an actual rendered or approved visual."""
import gzip,json,math
from pathlib import Path
from PIL import Image
d=Path(__file__).resolve().parents[2];s=json.load(gzip.open(d/'qa/g12-cpu/G12-real-state.json.gz','rt'));M=s['meta'];F=s['frames'];camq=M['camera']['q'];eye=M['camera']['p'];tan=math.tan(math.radians(M['camera']['fov']/2))
def rot(v,q):
 x,y,z,w=q;vx,vy,vz=v;ix=w*vx+y*vz-z*vy;iy=w*vy+z*vx-x*vz;iz=w*vz+x*vy-y*vx;iw=-x*vx-y*vy-z*vz
 return [ix*w+iw*-x+iy*-z-iz*-y,iy*w+iw*-y+iz*-x-ix*-z,iz*w+iw*-z+ix*-y-iy*-x]
def project(p):
 q=camq;D=rot([p[i]-eye[i] for i in range(3)],[-q[0],-q[1],-q[2],q[3]]);Z=-D[2];return [(1+D[0]/(Z*tan*16/9))/2,(1-D[1]/(Z*tan))/2,Z]
def actor_verts(frame,k):
 a=frame['actors'][k];pts=[]
 for i in range(0,len(a['v']),3):
  v=rot(a['v'][i:i+3],a['q']);pts.append([v[j]+a['p'][j] for j in range(3)])
 return pts
textures={k:Image.open(d/'art/g'/p).convert('RGBA') for k,p in [('tram','tram.png'),('branch','low-branch.png'),('plate','canal-plate.png'),('leaves','leaves.png')]}
def alpha(key,u,v):
 im=textures[key];w,h=im.size
 if not 0<=u<=1 or not 0<=v<=1:return 0
 return im.getpixel((min(w-1,int(u*w)),min(h-1,int((1-v)*h))))[3]
def overlaps(point,verts,geo,key):
 # perspective-correct depth & UV barycentric interpolation at actual hero leaf center.
 x,y,z=point;ps=[project(v) for v in verts];idx=geo['ix'];uv=geo['uv'];closest=None
 for i in range(0,len(idx),3):
  a,b,c=idx[i:i+3];p0,p1,p2=ps[a],ps[b],ps[c]
  den=(p1[1]-p2[1])*(p0[0]-p2[0])+(p2[0]-p1[0])*(p0[1]-p2[1])
  if abs(den)<1e-9:continue
  u=((p1[1]-p2[1])*(x-p2[0])+(p2[0]-p1[0])*(y-p2[1]))/den
  v=((p2[1]-p0[1])*(x-p2[0])+(p0[0]-p2[0])*(y-p2[1]))/den;w=1-u-v
  if min(u,v,w)<0:continue
  bw=[u/p0[2],v/p1[2],w/p2[2]];sumw=sum(bw);dd=1/sumw
  if dd>z or (closest and dd>=closest[0]):continue
  bw=[w/sumw for w in bw];U=sum(uv[j*2]*k for j,k in zip([a,b,c],bw));V=sum(uv[j*2+1]*k for j,k in zip([a,b,c],bw));al=alpha(key,U,V)
  if al>90:closest=(dd,al)
 return closest
def leaf_center(frame,j):
 e=frame['leaves'][j];st=M['leafStatic'][j];size=st['size'];# offset toward visible blade from attached petiole
 p=rot([0,size*.41,.035*size],e[3:7]);return [p[i]+e[i] for i in range(3)]
result=[]
for frame in F:
 if not 0<=frame['t']<=2.1:continue
 actor=actor_verts(frame,'tram')
 for j in M['heroIds']:
  e=frame['leaves'][j];p=project(leaf_center(frame,j));items=[]
  if overlaps(p,actor,M['actorStatic']['tram'],'tram'):items.append('tram')
  for k,g in enumerate(M['crownStatic']):
   vv=frame['crowns'][k];verts=[vv[i:i+3] for i in range(0,len(vv),3)]
   if overlaps(p,verts,g,'branch'):items.append('crown')
  for k,g in enumerate(M['occluders']):
   vv=g['v'];verts=[vv[i:i+3] for i in range(0,len(vv),3)]
   if overlaps(p,verts,g,'plate'):items.append('trunk/lamp')
  result.append({'t':frame['t'],'id':j,'state':e[7],'p':p,'occludedBy':items})
(d/'qa/g12-cpu/hero-visibility-geometry.json').write_text(json.dumps(result,indent=2))
for j in M['heroIds']:
 q=[e for e in result if e['id']==j and e['occludedBy']]
 print(j,'occluded samples',len(q),'of',len([e for e in result if e['id']==j]), [(round(e['t'],2),e['occludedBy']) for e in q[:30]])
