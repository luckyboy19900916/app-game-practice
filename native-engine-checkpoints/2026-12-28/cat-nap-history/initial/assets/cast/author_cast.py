"""Original Cat Nap hand-sculpted storybook cast.
Unit cell = metre; +Y up, head toward -Z, top-view faces.
Five distinct shapes with exact inset union validation. Original procedural
geometry and felt/fur maps; no copies of the local reference artwork.
"""
import json, struct, pathlib, math, collections, sys, zlib,binascii
import numpy as np
from math import sin,cos,pi,exp,sqrt,atan2,asin
W=pathlib.Path(__file__).resolve().parent
TAU=2*pi
N=512
Y,X=np.mgrid[0:N,0:N].astype('f4')/N
def rng(seed):return np.random.default_rng(seed)
def fade(a):return a*a*(3-2*a)
def noise(x,y,nx,ny,seed):
    a=rng(seed).random((ny,nx),dtype=np.float32)
    xx=x*nx;yy=y*ny;ix=np.floor(xx).astype('i4');iy=np.floor(yy).astype('i4')
    fx=fade(xx-ix);fy=fade(yy-iy)
    i0=ix%nx;i1=(ix+1)%nx;j0=iy%ny;j1=(iy+1)%ny
    return (a[j0,i0]*(1-fx)+a[j0,i1]*fx)*(1-fy)+(a[j1,i0]*(1-fx)+a[j1,i1]*fx)*fy
def field(x,y,seed):
    return (noise(x,y,5,5,seed)*.41+noise(x,y,11,10,seed+1)*.32+
            noise(x,y,25,27,seed+2)*.17+noise(x,y,67,63,seed+3)*.10)
def ease(a,b,x):return np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def png(ar):
    data=np.uint8(np.clip(ar,0,1)*255+.5);hh,ww,ch=data.shape
    def chunk(name,b):return struct.pack(">I",len(b))+name+b+struct.pack(">I",binascii.crc32(name+b)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',ww,hh,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(b'\0'+data[j].tobytes() for j in range(hh)),8))+chunk(b'IEND',b'')
def dots(seed):
    return np.clip((noise(X,Y,131,121,seed)-.82)*6.3,0,.96)
def normal(height,amount):
    z=height
    dx=(np.roll(z,-1,1)-np.roll(z,1,1))*.5*amount
    dy=(np.roll(z,-1,0)-np.roll(z,1,0))*.5*amount
    v=np.stack((-dx,dy,np.ones_like(dx)),axis=-1)
    v/=np.sqrt((v*v).sum(axis=-1,keepdims=True))
    return .5+.5*v
def rgb(col):return np.asarray(col,dtype='f4')
def lerptex(a,b,w):return a*(1-w[...,None])+b*w[...,None]
def clamp(x,a=0.,b=1.): return max(a,min(b,x))
def mix(x,y,t):return x+(y-x)*t
def sat(x):x=clamp(x);return x*x*(3-2*x)
def ga(x,y,xc,yc,sx,sy):return exp(-((x-xc)/sx)**2-((y-yc)/sy)**2)
def tab(rows,h):
    for i in range(1,len(rows)):
        if h<=rows[i][0]:
            p,a,b,q=rows[max(i-2,0)],rows[i-1],rows[i],rows[min(i+1,len(rows)-1)]
            u=clamp((h-a[0])/(b[0]-a[0])); d=b[0]-a[0]
            return [a[k]*(2*u**3-3*u**2+1)+b[k]*(-2*u**3+3*u**2)+(b[k]-p[k])/max(1e-6,b[0]-p[0])*d*(u**3-2*u*u+u)+(q[k]-a[k])/max(1e-6,q[0]-a[0])*d*(u**3-u*u) for k in range(1,len(a))]
    return list(rows[-1][1:])
def colour(node,x,y,z,m):
    return pattern(node,x,y,z,m)
data=collections.OrderedDict()
def part(node,m,p,t,uv=None,n=None,vc=None):
    p=np.array(p,dtype='f4'); tri=np.asarray(t,dtype='u4').reshape((-1,3))
    if n is None:
        n=np.zeros_like(p); e=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]])
        for j in range(3): np.add.at(n,tri[:,j],e)
        n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-10)
    if uv is None:uv=np.column_stack((p[:,0]*.33+p[:,2]*.12,p[:,1]*.42))
    if vc is None:vc=[colour(node,*v,m) for v in p]
    data.setdefault((node,m),[]).append((p,np.array(n,dtype='f4'),np.array(uv,dtype='f4'),np.asarray(vc,dtype='f4'),tri))
def grid(node,m,fn,nu,nv,flip=False,uvscale=(1,1),periodic=True):
    p=[];uv=[];t=[]
    for j in range(nv+1):
        for i in range(nu+1):
            p.append(fn(i/nu,j/nv));uv.append((i/nu*uvscale[0],(1-j/nv)*uvscale[1]))
    for j in range(nv):
        for i in range(nu):
            a=j*(nu+1)+i;b=a+nu+1
            t+=([(a,b,a+1),(a+1,b,b+1)] if flip else [(a,a+1,b),(a+1,b+1,b)])
    # smooth normals across the longitude cut and analytic singularities.
    pts=np.asarray(p);faces=np.asarray(t);n=np.zeros_like(pts); e=np.cross(pts[faces[:,1]]-pts[faces[:,0]],pts[faces[:,2]]-pts[faces[:,0]])
    for k in range(3):np.add.at(n,faces[:,k],e)
    if periodic:
        for j in range(nv+1):
            a=j*(nu+1);b=a+nu;new=n[a]+n[b];n[a]=new;n[b]=new
    for j in (0,nv):
        a=j*(nu+1);rr=n[a:a+nu+1]
        if np.max(np.linalg.norm(pts[a:a+nu+1]-pts[a],axis=1))<.006: rr[:]=np.sum(rr,axis=0)
    n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1.e-9)
    part(node,m,p,t,uv,n)
def globe(node,m,cen,r,dist=0.,rot=0.,n=30,v=18):
    x,y,z=cen;X,Y,Z=r
    def pos(u,v):
        a=(u-.5)*TAU;l=(v-.5)*pi
        d=1+dist*(sin(3*a+.57)*cos(l)**2+.45*sin(5*l-1.4*a)*cos(l))
        xx=X*cos(l)*sin(a)*d;yy=Y*sin(l)*d
        return (x+xx*cos(rot)-yy*sin(rot),y+yy*cos(rot)+xx*sin(rot),z+Z*cos(l)*cos(a)*d)
    grid(node,m,pos,n,v)
def tube(node,m,points,r,seg=8,squash=1,cap=True):
    p=np.array(points,dtype=float); vs=[];ts=[];uv=[]
    for j,pt in enumerate(p):
        d=p[min(len(p)-1,j+1)]-p[max(0,j-1)];d/=max(1.e-9,np.linalg.norm(d))
        if j==0:
            ref=np.array((0,1.,0)) if abs(d[1])<.89 else np.array((1.,0,0))
            x=np.cross(ref,d);x/=np.linalg.norm(x)
        else:
            x=x-np.dot(x,d)*d;x/=max(1.e-9,np.linalg.norm(x))
        y=np.cross(d,x);radius=r[j] if isinstance(r,(tuple,list,np.ndarray)) else r
        for i in range(seg+1):
            a=i*TAU/seg; vs.append(pt+radius*(x*cos(a)+y*sin(a)*squash));uv.append((i/seg,j/(len(p)-1)))
    for j in range(len(p)-1):
        for i in range(seg):
            a=j*(seg+1)+i;b=a+seg+1;ts.extend(((a,a+1,b),(a+1,b+1,b)))
    if cap:
        for k in range(1,seg-1):
            h=(len(p)-1)*(seg+1);ts.extend(((0,k+1,k),(h,h+k,h+k+1)))
    part(node,m,vs,ts,uv)
def line(node,m,pts,r,seg=8,smooth=3):
    xyz=[]
    for j in range(len(pts)-1):
        p0,p1,p2,p3=[np.array(pts[max(0,min(k,len(pts)-1))]) for k in [j-1,j,j+1,j+2]]
        for i in range(smooth):
            t=i/smooth;xyz.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t))
    xyz.append(np.array(pts[-1]));return tube(node,m,xyz,r,seg)
def ellring(node,m,cx,cy,cz,rx,ry,rad,seg=64):
    pts=[(cx+rx*sin(i*TAU/seg),cy+ry*cos(i*TAU/seg),cz) for i in range(seg+1)]
    tube(node,m,pts,rad,10,cap=False)
def sheet(node,m,pairs):
    vs=[];ts=[]
    for l,r in pairs:vs.extend((l,r))
    for i in range(len(pairs)-1):
        k=i*2;ts.extend(((k,k+1,k+2),(k+1,k+3,k+2)))
    part(node,m,vs,ts)

def section_z(node,m,rows,nu=32,nv=26,variation=None):
    # Profile rows are (z, rx, ry, cx, cy). Long body shapes and tapered beaks.
    def fn(u,v):
        z=mix(rows[0][0],rows[-1][0],v);rx,ry,cx,cy=tab(rows,z);a=(u-.5)*TAU
        x=cx+rx*sin(a);y=cy+ry*cos(a)
        if variation:return variation(a,x,y,z)
        return x,y,z
    grid(node,m,fn,nu,nv,flip=True,uvscale=(1.0,1.0))
def smooth_curve(pts,sub=5):
    xyz=[]
    for j in range(len(pts)-1):
        p0,p1,p2,p3=[np.array(pts[max(0,min(k,len(pts)-1))]) for k in [j-1,j,j+1,j+2]]
        for i in range(sub):
            t=i/sub;xyz.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t))
    xyz.append(np.array(pts[-1]));return xyz
def cord(node,m,pts,r,seg=8,sub=4):
    smooth=smooth_curve(pts,sub)
    if isinstance(r,(list,tuple)):r=np.interp(np.linspace(0,1,len(smooth)),np.linspace(0,1,len(r)),r).tolist()
    tube(node,m,smooth,r,seg)
def ribbon(node,m,pts,widths,thick=.008):
    cs=np.array(pts,dtype=float);verts=[];faces=[];uv=[]
    for i,c in enumerate(cs):
        ww=widths[i]
        tang=cs[min(i+1,len(cs)-1)]-cs[max(0,i-1)];tang/=np.linalg.norm(tang)
        wid=np.array((1.,0.,0.));wid-=np.dot(wid,tang)*tang;wid/=max(1.e-6,np.linalg.norm(wid))
        norm=np.cross(tang,wid)
        for side,dep in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            v=c+side*ww*wid+norm*dep*thick*.50;verts.append(v);uv.append(((side+1)*.5,i/max(1,len(cs)-1)))
    for i in range(len(cs)-1):
        for j in range(4):
            a=i*4+j;b=i*4+(j+1)%4;c=a+4;d=b+4;faces.extend(((a,b,c),(b,d,c)))
    faces.extend(((0,2,1),(0,3,2),(len(verts)-4,len(verts)-3,len(verts)-2),(len(verts)-4,len(verts)-2,len(verts)-1)))
    part(node,m,verts,faces,uv)


# The role rig is rigid local articulation, each original character uses the
# exact logical shape and offset. Visual mesh lies inside that union.
SHAPES={
'Black':([(0,0),(0,1),(0,2),(0,3)],(.5,2)),
'Calico':([(1,0),(0,1),(1,1),(1,2)],(1.5,1.5)),
'Snow':([(0,0),(1,0),(0,1),(1,1)],(1,1)),
'Tabby':([(0,0),(1,0),(0,1)],(1,1)),
'Kit':([(0,0)],(.5,.5))}
tree={};offset={}
def add_joint(name,parent=None,xyz=(0,0,0)):
    xyz=np.asarray(xyz,dtype=float);tree[name]=(parent,xyz.tolist())
    offset[name]=xyz+(offset[parent] if parent is not None else np.zeros(3))
def rootkind(node):
    return next(k for k in SHAPES if node.startswith(k))
def linhex(h):
    vals=np.array([int(h[i:i+2],16)/255.0 for i in (0,2,4)])
    return np.where(vals<=.04045,vals/12.92,((vals+.055)/1.055)**2.4)
palette={k:linhex(k) for k in ('3a313b','51444a','2b2530','f1e6d6','d88143','52424a','eedfce','fff3dd','c2bab2','655b66','e7a45a','b76537','fae9cd','f5d7b5','e3d1b9','d4c3ae','eadac3','bead9b','ead6bb','b6adab','695c64','ce8045','ada3a0','968986')}
def blend(a,b,t):return a*(1-t)+b*t
def smooth(a,b,t):return sat((t-a)/(b-a))
def stain(x,z,cx,cz,rx,rz,phase):
    d=sqrt(((x-cx)/rx)**2+((z-cz)/rz)**2)
    a=atan2((z-cz)/rz,(x-cx)/rx)
    d+=.125*sin(a*3+phase)+.060*sin(a*7-phase)
    return 1-smooth(.84,1.08,d)
def pattern(node,x,y,z,m):
    if not m.startswith('fur_'):return (1.,1.,1.,1.)
    kind=rootkind(node);q=np.array([x,y,z])+offset[node];x,y,z=q
    var=.96+.035*sin(x*12+z*7)*sin(z*12+.6)+.018*cos(23*x-18*z)
    if m=='fur_paw':c=palette['fff3dd']
    elif kind=='Black':
        c=blend(palette['3a313b'],palette['51444a'],.34*max(0,cos(x*4.3))*smooth(.16,.43,y))
        c=blend(c,palette['2b2530'],.15*(1-smooth(.10,.37,y)))
    elif kind=='Calico':
        c=palette['e3d1b9'].copy()
        for cx,cz,rx,rz,phase in [(.25,-1.07,.29,.31,1.2),(-.18,.10,.34,.50,.3),(.22,.65,.42,.31,4.2),(-.81,-.08,.18,.20,2.6)]:
            fac=stain(x,z,cx,cz,rx,rz,phase)
            c=blend(c,palette['ce8045'],fac*.96)
        for cx,cz,rx,rz,phase in [(-.26,-1.18,.19,.23,3.7),(.23,-.25,.29,.32,3.1),(-.20,.91,.23,.24,1.5),(.34,1.20,.15,.18,2.3)]:
            c=blend(c,palette['52424a'],stain(x,z,cx,cz,rx,rz,phase)*.97)
    elif kind=='Snow':
        c=blend(palette['d4c3ae'],palette['eadac3'],.33+.43*smooth(.09,.56,y))
        if 'Tail' in node:c=blend(c,palette['bead9b'],.21*(1-smooth(.29,.49,y)))
        if 'Head' in node:c=blend(c,palette['ead6bb'],.20)
    elif kind=='Tabby':
        c=palette['ada3a0'].copy()
        if 'Tail' in node:c=blend(c,palette['968986'],.36)
        if 'Head' in node or 'Ear' in node or 'Eye' in node:
            # Hand-painted head's three curved tabby forehead bars; cheeks
            # stay softly pale rather than eyes lost in stripe noise.
            xx=x+.50;zz=z+.55
            v=sin(xx*22+sin(zz*14)*.8)
            w=smooth(.35,.75,v)*(.72*(1-smooth(-.09,.09,zz)))
        else:
            v=sin(tail_s(kind,x,z)*24.6+.25*sin(x*5)) if 'Tail' in node else sin(z*18.7+sin((x+.41)*6)*1.08+.30*sin(x*14))
            w=smooth(.42,.80,v)*(.77 if 'Tail' in node else .64)
        c=blend(c,palette['695c64'],w)
    else:
        c=palette['e7a45a'].copy()
        if 'Head' in node or 'Ear' in node:
            v=sin(x*26+sin((z+.13)*15)*.55)
            w=smooth(.46,.86,v)*(1-smooth(-.17,-.07,z))*.6
        else:
            v=sin(tail_s(kind,x,z)*27.) if 'Tail' in node else sin(z*26+x*4.8)
            w=smooth(.42,.81,v)*.61
        c=blend(c,palette['b76537'],w)
        c=blend(c,palette['fae9cd'],.40*stain(x,z,-.01,.22,.19,.20,1.2)*smooth(.30,.58,y))
    return (*np.clip(c*var,0,1),1.)
# restrained microfibres: not photoreal fur or rough plastic
textures_png={}
def make_map(kind,seed):
    a=field(X,Y,seed);q=noise(X,Y,36,39,seed+7)
    fibers=noise(X+.007*noise(X,Y,12,19,seed+8),Y,112,39,seed+10)
    p=noise(X,Y,147,139,seed+17)
    if kind=='fur':
        v=.94+.075*(a-.5)+.044*(fibers-.5)+.026*(q-.5)
        h=.16*a+.035*fibers+.023*p
    else:
        v=.965+.039*(a-.5)+.022*(q-.5)+.013*(p-.5)
        h=.09*a+.024*q+.011*p
    textures_png[kind+'Color']=png(np.repeat(v[...,None],3,axis=-1))
    textures_png[kind+'Normal']=png(normal(h,10.0))
make_map('fur',541);make_map('felt',608)
# Hierarchy and precise visual root/puzzle centre; no root transform here.
add_joint('CastRoot')
targets={'Black':(0,.45,-.15),'Calico':(0,.46,-.08),'Snow':(.03,.54,.10),'Tabby':(-.50,.43,.10),'Kit':(0,.56,.04)}
for kind in SHAPES:
    add_joint(kind,'CastRoot')
    add_joint(kind+'Body',kind)
    add_joint(kind+'Target',kind+'Body',targets[kind])
def fj(kind):return 'fur_'+kind.lower()
def bodytube(kind,rows):
    def shape(a,x,y,z):
        # soft flank dimples, gentle quilting-like fur silhouettes
        x*=1+.010*sin(z*6+1.4)*sin(a)**2
        y+=.0035*sin(z*7+2*a)*sin(a)**2
        return x,y,z
    section_z(kind+'Body',fj(kind),rows,54,64,shape)
TAIL_TRACK={}
def tail_s(kind,x,z):
    xy=np.array((x,z));p=TAIL_TRACK.get(kind)
    if p is None:return z
    best=1e9;arc=0.;ans=0.
    for a,b in zip(p,p[1:]):
        d=b-a;ll=float(np.dot(d,d));f=clamp(float(np.dot(xy-a,d))/max(1e-8,ll));dist=float(np.linalg.norm(xy-a-f*d))
        if dist<best:best=dist;ans=arc+f*sqrt(ll)
        arc+=sqrt(ll)
    return ans
def local_tail(kind,pts,rad):
    TAIL_TRACK[kind]=np.array(pts)[:,[0,2]]
    p0=np.array(pts[0]);node=kind+'Tail';add_joint(node,kind+'Body',p0)
    cord(node,fj(kind),[tuple(np.array(p)-p0) for p in pts],rad,20,6)
def paw(kind,key,pts,r,tip,pad=True,pawmat=None):
    node=kind+key;orig=np.array(pts[0]);add_joint(node,kind+'Body',orig)
    mat=pawmat or fj(kind)
    cord(node,mat,[tuple(np.asarray(p)-orig) for p in pts],r,19,5)
    q=np.array(tip)-orig
    # contour turns into a rounded soft cap, toes are tiny tactile creases
    cap=(.114,.075,.118) if kind=='Calico' and key=='FrontL' else ((.100,.072,.108) if kind in ('Calico','Black') else (.091,.065,.106))
    globe(node,mat,q,cap,.021,n=34,v=22)
    if pad:
        globe(node,'pad',(q[0],q[1]+.059,q[2]+.014),(.043,.011,.039),.018,n=23,v=15)
        for i in [-1,0,1]:
            globe(node,'pad',(q[0]+i*.035,q[1]+.049,q[2]-.038+abs(i)*.012),(.017,.009,.019),n=17,v=11)
def belly_oval(kind,c,r,mat=None):
    globe(kind+'Body',mat or fj(kind),c,r,.014,n=64,v=42)

# Black noodle cat, one wide and four long. Real continuous chest/waist/hips,
# no stacked circles, two curled mitts and a tail retained in the final cell.
bodytube('Black',[(-1.29,.015,.014,0,.26),(-1.17,.282,.179,0,.25),(-.95,.389,.204,-.006,.25),(-.64,.420,.214,-.005,.245),(-.28,.430,.212,.003,.244),(.10,.418,.211,.003,.241),(.49,.431,.205,-.003,.237),(.84,.402,.196,0,.234),(1.12,.328,.158,0,.21),(1.29,.013,.015,0,.16)])
for S,s in [('L',-1),('R',1)]:
    paw('Black','Front'+S,[(s*.258,.28,-1.03),(s*.302,.395,-.86),(s*.254,.444,-.72)],[.093,.082,.070],(s*.254,.444,-.72),False)
    paw('Black','Back'+S,[(s*.233,.23,.85),(s*.288,.20,1.15),(s*.286,.168,1.36)],[.104,.088,.066],(s*.286,.168,1.36),False)
local_tail('Black',[(0,.14,1.10),(.09,.13,1.39),(.25,.12,1.57),(.27,.118,1.76),(.14,.12,1.83),(-.07,.12,1.81),(-.245,.13,1.67),(-.29,.14,1.56)],[.083,.080,.076,.070,.066,.06,.045,.008])

# Calico's one branch reaches into the genuine middle-left cell. The bright
# cream/pumpkin/charcoal coats are vertex-painted irregular patches in 3D.
bodytube('Calico',[(-.89,.015,.015,0,.27),(-.78,.287,.19,0,.259),(-.55,.402,.218,.005,.26),(-.30,.422,.216,.005,.244),(.03,.426,.22,.004,.24),(.30,.438,.222,-.003,.24),(.57,.414,.199,.002,.23),(.83,.320,.163,.005,.214),(1.08,.013,.013,0,.17)])
paw('Calico','FrontR',[(.237,.28,-.50),(.306,.379,-.30),(.245,.43,-.22)],[.095,.087,.069],(.245,.43,-.22),False,'fur_paw')
paw('Calico','FrontL',[(-.25,.29,-.29),(-.47,.26,-.205),(-.71,.20,-.10),(-.95,.153,-.015),(-1.095,.146,.012)],[.106,.110,.104,.091,.076],(-1.095,.146,.012),True)
for S,s in [('L',-1),('R',1)]:
    paw('Calico','Back'+S,[(s*.232,.23,.72),(s*.285,.20,.97),(s*.270,.183,1.12)],[.093,.083,.065],(s*.270,.183,1.12),True,'fur_paw')
local_tail('Calico',[(.04,.13,.89),(.125,.12,1.11),(.27,.12,1.28),(.25,.12,1.36),(.10,.12,1.376),(-.075,.12,1.28)],[.075,.071,.061,.055,.045,.008])
# Red cloth collar with little brass bell tucked under the head.
def collarpos(i):
    a=i*TAU/64;return (.286*sin(a),.265+.184*cos(a),-.78+.025*cos(a))
tube('CalicoBody','collar',[collarpos(i) for i in range(65)],.026,10,cap=False)
globe('CalicoBody','brass',(0,.472,-.755),(.057,.045,.056),.018,n=31,v=20)
cord('CalicoBody','bellseam',[(-.035,.493,-.725),(0,.500,-.708),(.036,.491,-.725)],.005,7,4)

# White sleeping snowball: continuous plush oval, curled tail nestles around
# its side, two tiny toes are tucked just under the rounded head, not separate
# balls along its whole circumference.
def snowpoint(u,v):
    a=(u-.5)*TAU;l=(v-.5)*pi
    d=1+.026*sin(6*a+.8)*cos(l)**2+.012*sin(a*3-l*2)
    return (.025+.865*cos(l)*sin(a)*d,.302+.278*sin(l)+.005*cos(a*5)*cos(l),.036+.862*cos(l)*cos(a)*d)
grid('SnowBody',fj('Snow'),snowpoint,86,56)
local_tail('Snow',[(.58,.32,-.14),(.77,.35,.03),(.80,.33,.26),(.68,.31,.52),(.41,.30,.70),(.03,.31,.80),(-.31,.35,.70),(-.47,.40,.53),(-.48,.42,.35)],[.11,.114,.112,.110,.105,.100,.091,.072,.009])
for S,s in [('L',-1),('R',1)]:
    paw('Snow','Front'+S,[(s*.13-.13,.235,-.35),(s*.12-.13,.315,-.44)],[.075,.056],(s*.12-.13,.315,-.44),False)

# Gray L tabby. Its long striped tail visibly skirts the EMPTY lower-right
# quadrant, turns while fully within the upper two cells; it cannot cover a
# neighbour's puzzle target. The tail, not a fake tile, draws the L footprint.
bodytube('Tabby',[(-.40,.013,.012,-.525,.25),(-.27,.265,.184,-.537,.255),(-.065,.320,.225,-.578,.250),(.15,.327,.237,-.608,.254),(.33,.325,.224,-.614,.245),(.48,.298,.192,-.610,.224),(.62,.198,.124,-.584,.173),(.687,.015,.013,-.558,.135)])
for S,s in [('L',-1),('R',1)]:
    paw('Tabby','Front'+S,[(-.50+s*.13,.24,-.15),(-.50+s*.135,.31,-.25)],[.073,.055],(-.50+s*.135,.31,-.25),False,'fur_paw')
local_tail('Tabby',[(-.58,.15,.48),(-.58,.168,.63),(-.52,.194,.772),(-.38,.205,.848),(-.24,.232,.838),(-.15,.248,.716),(-.130,.253,.51),(-.143,.25,.29),(-.175,.255,.08),(-.144,.245,-.13),(.02,.222,-.220),(.24,.195,-.167),(.43,.184,-.184),(.60,.197,-.302),(.69,.205,-.52),(.59,.205,-.66),(.45,.186,-.64)],[.095,.100,.101,.097,.091,.080,.074,.073,.071,.074,.082,.086,.084,.075,.062,.046,.009])

# The single tile compact marmalade kitten: a round belly with a tiny tail
# hugging the body's side; sitting upright, eyes and mitts clear from above.
bodytube('Kit',[(-.17,.013,.015,0,.29),(-.09,.218,.184,0,.268),(.06,.295,.244,0,.266),(.20,.303,.244,0,.267),(.34,.222,.178,0,.207),(.421,.009,.010,0,.16)])
for S,s in [('L',-1),('R',1)]:
    paw('Kit','Front'+S,[(s*.11,.16,.09),(s*.14,.15,-.004)],[.061,.052],(s*.14,.15,-.004),False,'fur_paw')
local_tail('Kit',[(.13,.10,.25),(.27,.115,.30),(.353,.12,.21),(.36,.12,.08),(.30,.13,-.025)],[.064,.066,.065,.052,.007])
# Head sculpt: one rounded cheek/muzzle surface, upward-facing features are
# curved patches lying on the true surface (no floating stickers/big balls).
HEADS={
'Black':((0,.31,-1.48),(.388,.253,.363),'gold','goldedge','blackink','darkear'),
'Calico':((0,.32,-1.03),(.388,.249,.349),'green','greenedge','warmink','roseear'),
'Snow':((-.365,.386,-.435),(.378,.249,.342),'blue','blueedge','warmink','roseear'),
'Tabby':((-.515,.31,-.54),(.357,.24,.345),'green','greenedge','warmink','grayear'),
'Kit':((0,.447,-.117),(.343,.225,.287),'blue','blueedge','warmink','roseear')}
def make_head(kind):
    c,r,iris,iedge,ink,earmat=HEADS[kind];rx,ry,rz=r
    node=kind+'Head';mat=fj(kind);add_joint(node,kind+'Body',c)
    def bump(x,z):
        cheek=.015*(ga(x,z,rx*.46,rz*.37,rx*.27,rz*.28)+ga(x,z,-rx*.46,rz*.37,rx*.27,rz*.28))
        bridge=.009*ga(x,z,0,rz*.43,rx*.24,rz*.28)
        return cheek+bridge
    def hf(x,z):
        return ry*sqrt(max(.015,1-(x/rx)**2-(z/rz)**2))+bump(x,z)
    def headpoint(u,v):
        a=(u-.5)*TAU;l=(v-.5)*pi
        x=rx*cos(l)*sin(a);z=rz*cos(l)*cos(a)
        y=ry*sin(l)
        if l>0:y+=bump(x,z)*min(1,sin(l)*2.)
        return x,y,z
    grid(node,mat,headpoint,70,48)
    def patch(target,mat,x,z,xx,zz,lift,bulge,origin=(0,0,0),kindshape='oval'):
        ox,oy,oz=origin
        def pos(u,v):
            a=(u-.5)*TAU;rad=v;ww=rad
            if kindshape=='nose':
                # Softened heart-shaped triangular nose, broad above, small below.
                shape=.86+.15*cos(a+pi)+.045*cos(3*a)
                ww*=shape
            px=x+xx*ww*sin(a);pz=z+zz*ww*cos(a)
            py=hf(px,pz)+lift+bulge*(1-rad*rad)
            return px-ox,py-oy,pz-oz
        grid(target,mat,pos,40,14,flip=True)
    def facecurve(target,mat,pts,radius,origin=(0,0,0),lift=.009):
        ox,oy,oz=origin
        pp=[(x-ox,hf(x,z)+lift-oy,z-oz) for x,z in pts]
        cord(target,mat,pp,radius,8,5)
    # Creamy whisker cushions and a matching warm-pink nose.
    ss=rx/.350
    cheeks='blackmuzzle' if kind=='Black' else ('cream_muzzle' if kind in ('Kit','Tabby') else 'softcream')
    for sd in [-1,1]:
        patch(node,cheeks,sd*.056*ss,.139*ss,.080*ss,.065*ss,.002,.007)
        patch(node,'softblush',sd*.218*ss,.102*ss,.060*ss,.032*ss,.004,.002)
    patch(node,'blacknose' if kind=='Black' else 'nose',0,.100*ss,.046*ss,.031*ss,.015,.007,kindshape='nose')
    # Two softly curved whisker/brow shapes; little mouth on the crown side
    # of the muzzle makes sense from the actual top-down camera.
    mouthmat='warmwhisker' if kind=='Black' else ink
    facecurve(node,mouthmat,[(0,.121*ss),(0,.150*ss),(-.028*ss,.172*ss),(-.064*ss,.159*ss)],.005*ss,lift=.014)
    facecurve(node,mouthmat,[(0,.150*ss),(.027*ss,.172*ss),(.064*ss,.159*ss)],.005*ss,lift=.014)
    # Whiskers start on cheeks and stay INSIDE the physical puzzle cell, not
    # the oversized original silhouette. Their two curves read at 720p.
    wmat='warmwhisker' if kind=='Black' else 'whiskerdark'
    for sd in [-1,1]:
        for j in [-1,1]:
            x0=sd*.218*ss;z0=(.113+j*.035)*ss
            mx=sd*min(.430,rx*1.23);mz=z0+j*.052*ss
            y0=hf(x0,z0)+.012
            cord(node,wmat,[(x0,y0,z0),(sd*.302*ss,y0-.045,z0+j*.022*ss),(mx,.090+.006*j,mz)],[.0047,.0037,.0012],7,5)
    # Soft actual sculpted triangular ears with a curved inset, not cones.
    for S,sd in [('L',-1),('R',1)]:
        ek=kind+'Ear'+S;ec=(sd*rx*.57,ry*.38,-rz*.54);add_joint(ek,node,ec)
        h=.160*ss;back=.132*ss
        def erow(t):return np.array((sd*(.010+.045*t)*ss,h*t,-back*t))
        def eradii(t):return (.108*ss*(1-t)**.78+.005,.055*ss*(1-t)**.84+.002)
        front=np.array((0,.66,.751));front/=np.linalg.norm(front)
        def earpos(u,v):
            a=(u-.5)*TAU;center=erow(v);ew,ed=eradii(v)
            return tuple(center+np.array((sin(a)*ew,0,0))+front*(ed*cos(a)))
        grid(ek,mat,earpos,32,24)
        def earinside(u,v):
            tt=.19+.73*v;center=erow(tt);ew,ed=eradii(tt)
            frac=(2*u-1)*.68*sin(pi*(.08+.84*v))**.45
            return tuple(center+np.array((ew*frac,0,0))+front*(ed*sqrt(max(.02,1-frac*frac))+.003))
        grid(ek,earmat,earinside,26,18,periodic=False)
    # Twin eyes are separate groups inside the true head top. Tabby has
    # naturally sleepy lids, snow keeps the authentic resting expression.
    for S,sd in [('L',-1),('R',1)]:
        e=kind+'Eye'+S;l=kind+'Lid'+S
        ex=sd*.139*ss;ez=-.017*ss
        ey=hf(ex,ez)
        pivot=(ex,ey,ez);add_joint(e,node,pivot);add_joint(l,node,pivot)
        ew=.107*ss;eh=(.077 if kind=='Tabby' else .103)*ss
        patch(e,'eyeoutline',ex,ez,ew*1.055,eh*1.055,.006,.008,pivot)
        patch(e,'eyewhite',ex,ez,ew,eh,.009,.014,pivot)
        ix=ex+sd*.006*ss;iz=ez+.010*ss
        irx=.080*ss;irz=(.062 if kind=='Tabby' else .085)*ss
        patch(e,iedge,ix,iz,irx,irz,.017,.012,pivot)
        patch(e,iris,ix,iz,irx*.94,irz*.94,.024,.011,pivot)
        prx=(.051 if kind!='Kit' else .054)*ss;prz=(.058 if kind!='Tabby' else .047)*ss
        patch(e,'pupil',ix,iz+.002*ss,prx,prz,.032,.008,pivot)
        patch(e,'catch',ix-.024*ss,iz-.032*ss,.017*ss,.019*ss,.042,.004,pivot)
        patch(e,'catch',ix+.025*ss,iz+.024*ss,.009*ss,.010*ss,.041,.002,pivot)
        if kind=='Tabby':
            # Genuine relaxed upper lid, following the curved surface; its
            # slight fur fold covers the upper iris instead of staring.
            patch(e,mat,ex,ez-eh*.57,ew*1.052,eh*.46,.043,.003,pivot)
        # Upper lid on the far crown; closes to a soft curved smile when
        # the real awake-eye groups are hidden.
        pts=[(ex+(.091*ss)*mix(-1,1,j/20),ez-.042*ss*cos(pi*(j/20-.5))) for j in range(21)]
        facecurve(l,'blacklid' if kind=='Black' else ink,pts,.0097*ss,pivot,lift=.020)
        if kind!='Snow':
            # Quiet tiny brow, not a permanent frown.
            pts2=[(ex-.065*ss,ez-.107*ss),(ex,ez-.125*ss),(ex+.064*ss,ez-.109*ss)]
            facecurve(node,'blackbrow' if kind=='Black' else 'warmbrow',pts2,.0052*ss,lift=.006)
for kind in SHAPES:make_head(kind)

# Exact visual union check, including the concave corner polygons. External
# segments are only boundaries of the union, not shared seams between cells.
def clip_poly(poly,axis,limit,keep_greater):
    out=[]
    if not poly:return out
    p=poly[-1];pin=(p[axis]>=limit) if keep_greater else (p[axis]<=limit)
    for q in poly:
        qin=(q[axis]>=limit) if keep_greater else (q[axis]<=limit)
        if pin!=qin:
            t=(limit-p[axis])/(q[axis]-p[axis]);out.append(p+t*(q-p))
        if qin:out.append(q)
        p=q;pin=qin
    return out
def box_clip(tri,x,z):
    out=[p for p in tri]
    for axis,v,g in [(0,x,True),(0,x+1,False),(1,z,True),(1,z+1,False)]:
        out=clip_poly(out,axis,v,g)
        if not out:return 0.
    return abs(sum(np.cross(out[i],out[(i+1)%len(out)]) for i in range(len(out))))*.5 if len(out)>2 else 0.
def union_info(kind):
    cells,org=SHAPES[kind];cs=set(cells);ox,oz=org
    edges=[]
    for x,z in cs:
        for dx,dz,a,b in [(-1,0,(x,z),(x,z+1)),(1,0,(x+1,z),(x+1,z+1)),(0,-1,(x,z),(x+1,z)),(0,1,(x,z+1),(x+1,z+1))]:
            if (x+dx,z+dz) not in cs:edges.append((np.asarray(a)-org,np.asarray(b)-org))
    return cs,org,edges
stats={}
for kind in SHAPES:
    cs,org,edges=union_info(kind);ox,oz=org
    parts=[(node,p+offset[node],t) for (node,m),chunks in data.items() if node.startswith(kind) for p,n,uv,c,t in chunks]
    whole=np.concatenate([p for n,p,t in parts]);bottom=float(whole[:,1].min())
    # Align lowest actual rest vertex to the true rug at y0, retaining the
    # independent Body anchor. This authored offset is compensated on breathing.
    body=kind+'Body';par,at=tree[body];tree[body]=(par,[at[0],at[1]-bottom,at[2]])
    for n in offset:
        if n.startswith(kind) and n!=kind:offset[n][1]-=bottom
    p2=whole[:,[0,2]]
    dist=np.full(len(p2),1e9)
    for a,b in edges:
        seg=b-a
        u=np.clip(np.sum((p2-a)*seg,axis=1)/np.dot(seg,seg),0,1)
        d=np.linalg.norm(p2-(a+u[:,None]*seg),axis=1)
        dist=np.minimum(dist,d)
    # A small number of failures is a sculpt defect, not silently clipping.
    occupied=np.array([tuple(v) in cs for v in np.floor(p2+org).astype(int)])
    if not np.all(occupied) or float(dist.min())<.030:
        idx=np.argmin(np.where(occupied,dist,-1))
        print('CAT OCCUPANCY FAIL',kind,'min inset',float(dist.min()),'outside',int((~occupied).sum()),'worst',whole[idx].tolist())
        for node,p,tri in parts:
            rq=p[:,[0,2]];dd=np.full(len(rq),1e9)
            for a,b in edges:
                seg=b-a;u=np.clip(np.sum((rq-a)*seg,axis=1)/np.dot(seg,seg),0,1)
                dd=np.minimum(dd,np.linalg.norm(rq-(a+u[:,None]*seg),axis=1))
            good=np.array([tuple(v) in cs for v in np.floor(rq+org).astype(int)])
            if not np.all(good) or float(dd.min())<.030:print('BAD PART',node,'outside',int((~good).sum()),'inset',float(dd.min()),'minmax',rq.min(axis=0).tolist(),rq.max(axis=0).tolist())
        raise ValueError('Cat sculpt exceeds the allowed inset; adjust form')
    # For the two concave shapes test the projection of every triangle that
    # could touch an unoccupied cell. This proves no face spans the empty notch.
    if kind in ('Calico','Tabby'):
        mx=max(x for x,z in cs);mz=max(z for x,z in cs)
        for cx in range(mx+1):
            for cz in range(mz+1):
                if (cx,cz) in cs:continue
                x=cx-ox;z=cz-oz
                for node,p,tri in parts:
                    v=p[:,[0,2]][tri];lo=v.min(axis=1);hi=v.max(axis=1)
                    idx=np.where((lo[:,0]<x+1)&(hi[:,0]>x)&(lo[:,1]<z+1)&(hi[:,1]>z))[0]
                    for i in idx:
                        assert box_clip(v[i],x,z)<1e-9,(kind,node,i)
    stats[kind]={'vertices':int(len(whole)),'rest_inset_m':float(dist.min()),'root_floor_offset':-bottom,'height_m':float(whole[:,1].max()-bottom),'all_faces_inside':True,'cells':sorted(cs)}
print('CAT_SCULPT_ENVELOPES',json.dumps(stats))
# Original material source packed into a self-contained, editable GLB.
blob=bytearray();views=[];accessors=[];meshes=[];nodes=[];images=[];textures=[];materials=[]
def bview(b,target=None):
    blob.extend(b'\0'*((-len(blob))%4));ofs=len(blob);blob.extend(b)
    x={'buffer':0,'byteOffset':ofs,'byteLength':len(b)}
    if target:x['target']=target
    views.append(x);return len(views)-1
def acc(ar,component,ty,target,range_=False):
    a=np.ascontiguousarray(ar);x={'bufferView':bview(a.tobytes(),target),'componentType':component,'count':int(a.shape[0]),'type':ty}
    if range_:x.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    accessors.append(x);return len(accessors)-1
def tex(name):
    raw=textures_png[name];images.append({'name':name,'bufferView':bview(raw),'mimeType':'image/png'})
    textures.append({'sampler':0,'source':len(images)-1});return len(textures)-1
keys={k:(tex(k+'Color'),tex(k+'Normal')) for k in ('fur','felt')}
defs={
'fur_black':('fur','ffffff',0,.89),'fur_calico':('fur','ffffff',0,.91),'fur_snow':('fur','ffffff',0,.92),'fur_tabby':('fur','ffffff',0,.90),'fur_kit':('fur','ffffff',0,.89),'fur_paw':('fur','eaddc7',0,.91),
'pad':('felt','e9a1a1',0,.88),'nose':('felt','c87c86',0,.86),'blacknose':('felt','8e5b68',0,.88),'darkear':('felt','9b7680',0,.89),'grayear':('felt','d6a2a2',0,.9),'roseear':('felt','e1a2a5',0,.91),
'collar':('felt','bd5049',0,.85),'brass':(None,'ddb162',.26,.6),'bellseam':(None,'76532a',.05,.83),
'blackmuzzle':('fur','4b3e47',0,.92),'cream_muzzle':('fur','e7d4b8',0,.91),'softcream':('fur','eadcc4',0,.92),'softblush':('felt','e8a3a0',0,.92),
'warmink':(None,'49322e',0,.89),'blackink':(None,'302329',0,.88),'whiskerdark':(None,'92726b',0,.88),'warmwhisker':(None,'dcc2af',0,.87),'warmbrow':(None,'856760',0,.86),'blackbrow':(None,'7e6a6e',0,.87),'blacklid':(None,'d2b8a6',0,.88),
'eyewhite':(None,'f3e6d0',0,.78),'eyeoutline':(None,'55403e',0,.89),'pupil':(None,'281f27',0,.64),'catch':(None,'fff3db',0,.68),
'gold':(None,'f2c04f',0,.75),'goldedge':(None,'ac7035',0,.82),'green':(None,'a5c47b',0,.76),'greenedge':(None,'5c854f',0,.83),'blue':(None,'73b2d8',0,.75),'blueedge':(None,'4b769c',0,.83)}
for name,(t,col,metal,rough) in defs.items():
    pbr={'baseColorFactor':[*linhex(col).tolist(),1.],'metallicFactor':metal,'roughnessFactor':rough}
    mat={'name':name,'pbrMetallicRoughness':pbr,'doubleSided':True}
    if t:
        pbr['baseColorTexture']={'index':keys[t][0]}
        mat['normalTexture']={'index':keys[t][1],'scale':.115 if t=='fur' else .09}
    # Barely perceptible floor color in eyes and dark fur, still PBR shadowed;
    # actual warm illumination comes from the real sunbeam, not a fake light.
    floors={'fur_black':[.009,.006,.009],'eyewhite':[.018,.015,.011],'catch':[.025,.021,.016]}
    if name in floors:mat['emissiveFactor']=floors[name]
    materials.append(mat)
matids={m:i for i,m in enumerate(defs)}
byname={}
for k,(par,pos) in tree.items():
    n={'name':k,'translation':pos};nodes.append(n);byname[k]=len(nodes)-1
    if par is not None:nodes[byname[par]].setdefault('children',[]).append(byname[k])
by=collections.defaultdict(list);verts=tris=0
for (node,mt),chunks in data.items():
    assert node in byname,(node,mt)
    po=[];no=[];uv=[];vc=[];ff=[];count=0
    for pp,nn,uu,cc,tt in chunks:
        po.append(pp);no.append(nn);uv.append(uu);vc.append(cc);ff.append(tt+count);count+=len(pp)
    p=np.concatenate(po).astype('<f4');n=np.concatenate(no).astype('<f4');u=np.concatenate(uv).astype('<f4')
    c=np.concatenate(vc).astype('<f4');f=np.concatenate(ff).reshape(-1).astype('<u4')
    assert np.all(np.isfinite(p)) and np.all(np.isfinite(n)),node
    prim={'attributes':{'POSITION':acc(p,5126,'VEC3',34962,True),'NORMAL':acc(n,5126,'VEC3',34962),'TEXCOORD_0':acc(u,5126,'VEC2',34962),'COLOR_0':acc(c,5126,'VEC4',34962)},'indices':acc(f,5125,'SCALAR',34963),'material':matids[mt]}
    by[node].append(prim);verts+=len(p);tris+=len(f)//3
for node,pr in by.items():
    meshes.append({'name':node+'Sculpt','primitives':pr});nodes[byname[node]]['mesh']=len(meshes)-1
g={'asset':{'version':'2.0','generator':'Original Cat Nap soft-sculpt studio'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':nodes,'meshes':meshes,'materials':materials,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4)
binary=struct.pack('<4sII',b'glTF',2,28+len(j)+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
if '--verify-rebuild' in sys.argv:
    assert (W/'Cast.glb').read_bytes()==binary
    print('PASS Cast.glb reproducible byte-for-byte')
else:(W/'Cast.glb').write_bytes(binary)
print(json.dumps({'asset':'Cast.glb','vertices':verts,'triangles':tris,'geometry_groups':len(meshes),'articulation_nodes':len(nodes),'materials':len(materials),'primitive_batches':len(data),'embedded_original_textures':len(images),'bytes':len(binary)}))