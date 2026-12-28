"""Star Tunnel / original hand-shaped civilian storybook transport.
+Y up, ship nose -Z, robot and mother face +Z. Python/NumPy, embedded maps only.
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
def colour(x,y,z,m):
    return (1.,1.,1.,1.)
data=collections.OrderedDict()
def part(node,m,p,t,uv=None,n=None,vc=None):
    p=np.array(p,dtype='f4'); tri=np.asarray(t,dtype='u4').reshape((-1,3))
    if n is None:
        n=np.zeros_like(p); e=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]])
        for j in range(3): np.add.at(n,tri[:,j],e)
        n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-10)
    if uv is None:uv=np.column_stack((p[:,0]*.33+p[:,2]*.12,p[:,1]*.42))
    if vc is None:vc=[colour(*v,m) for v in p]
    data.setdefault((node,m),[]).append((p,np.array(n,dtype='f4'),np.array(uv,dtype='f4'),np.uint8(np.clip(np.array(vc)*255,0,255)),tri))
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

# Tiny, physically restrained original surface maps. Large colours and
# sculpted bevel edges carry the design; no made-up external branded assets.
textures_png={}
def texture(seed,kind):
    a=field(X,Y,seed);p=noise(X,Y,121,123,seed+9);q=noise(X,Y,42,39,seed+4)
    if kind=='ceramic':
        rgbv=.95+.034*(a-.5)+.021*(q-.5)+.015*(p-.5)
        h=.12*a+.025*q+.012*p
    elif kind=='metal':
        br=noise(X,Y,6,103,seed+12);rgbv=.91+.07*(a-.5)+.038*(br-.5)+.022*(p-.5)
        h=.22*a+.035*br+.016*p
    elif kind=='fur':
        fibers=noise(X+.014*noise(X,Y,14,17,seed+8),Y,97,34,seed+10)
        rgbv=.93+.09*(a-.5)+.060*(fibers-.5)+.040*(p-.5);h=.31*a+.055*fibers+.064*p
    elif kind=='cloth':
        fibers=(np.sin(TAU*(73*X+.24*np.sin(TAU*Y*55)))**2)*(np.cos(TAU*Y*54)**2)
        rgbv=.925+.078*(a-.5)+.048*(fibers-.5)+.031*(p-.5);h=.29*a+.070*fibers+.04*p
    else:
        rgbv=.95+.04*(a-.5)+.022*(q-.5);h=.15*a+.025*p
    textures_png[kind+'Color']=png(np.repeat(rgbv[...,None],3,axis=-1))
    textures_png[kind+'Normal']=png(normal(h,16.0))
for k,name in enumerate(('ceramic','metal','fur','cloth','rubber')):texture(k*101+35,name)
def volume(node,m,rows,nu=48,nv=28,detail=None,uc=(1,1)):
    def fn(u,v):
        a=(u-.5)*TAU
        y=mix(rows[0][0],rows[-1][0],v)
        rx,rz,cx,cz=tab(rows,y)
        x=cx+rx*sin(a);z=cz+rz*cos(a)
        if detail:return detail(a,y,x,z,cx,cz,rx,rz)
        return x,y,z
    grid(node,m,fn,nu,nv,uvscale=uc)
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

# THE EVENING FERRY: a gentle civil spacecraft. No weapons, combat-shaped
# protrusions or targeting systems. Rounded pill capsule and soft swept wings.
hull=[(-2.075,.018,.022,0,.030),(-2.02,.18,.115,0,.027),(-1.89,.36,.235,0,.018),(-1.62,.48,.323,0,.008),(-1.18,.575,.39,0,-.009),(-.56,.635,.448,0,-.019),(.12,.66,.45,0,-.022),(.72,.62,.434,0,-.034),(1.15,.55,.400,0,-.032),(1.50,.445,.336,0,-.020),(1.80,.302,.230,0,-.011),(1.995,.127,.10,0,.001),(2.05,.012,.012,0,.0)]
def body_xyz(a,z,offset=0):
    rx,ry,cx,cy=tab(hull,z)
    return cx+(rx+offset)*sin(a),cy+(ry+offset)*cos(a),z
section_z('ShipShell','porcelain',hull,76,64)
# Carefully fitted side painted strips and joint seams; they follow contours
# precisely rather than a box stuck onto the outer shell.
for s in [-1,1]:
    def stripe(u,v):
        z=mix(-1.78,1.63,v);f=sin(pi*v)**.62
        a=s*(1.44+.34*(u-.5)*f+.17*sin(v*pi))
        return body_xyz(a,z,.005)
    grid('ShipShell','coral',stripe,8,50,uvscale=(1,1),periodic=False)
    def pinstripe(u,v):
        z=mix(-1.58,1.44,v)
        a=s*(1.82+.031*(u-.5)+.12*sin(v*pi))
        return body_xyz(a,z,.006)
    grid('ShipShell','warm_cream',pinstripe,2,40,periodic=False)
    for zfix in [-.98,.91]:
        pts=[body_xyz(s*(.86+i*(1.36/22)),zfix,.005) for i in range(23)]
        tube('ShipShell','seam',pts,.0050,7,cap=True)
    # Rear side indentation: ceramic door hatch, rounded contour.
    pts=[]
    for i in range(49):
        f=i*TAU/48;z=.86+cos(f)*.233;a=s*(1.23+sin(f)*.27)
        pts.append(body_xyz(a,z,.007))
    tube('ShipShell','seam',pts,.009,8,cap=False)
    pts=[body_xyz(s*(1.24+(j-1)*.055),.84,.011) for j in range(3)]
    tube('ShipShell','chrome',pts,.010,8,cap=True)
    for j in range(2):
        p=body_xyz(s*1.37,.22+j*.085,.010)
        globe('ShipShell','amber_dim',p,(.010,.012,.017),n=15,v=10)
# Ship underside broad protective sled in slate blue, naturally rounded. 
def belly(u,v):
    a=mix(1.98,4.30,u);z=mix(-1.55,1.56,v)
    taper=sin(pi*v)**.72;mid=pi
    return body_xyz(mid+(a-mid)*taper,.01+z,.008)
grid('ShipShell','bluegrey',belly,34,44,periodic=False)
# Rounded civil glider wings; thick leading edge, curved petal tips.
wingrows=[(.44,.276,.14,-.16,-.086),(.62,.426,.16,-.05,-.085),(.85,.545,.124,.09,-.066),(1.16,.515,.108,.24,-.034),(1.49,.405,.083,.37,.016),(1.76,.303,.060,.49,.076),(1.94,.183,.036,.57,.116),(2.04,.063,.022,.59,.126),(2.075,.003,.003,.595,.128)]
def wing_xyz(s,a,x,offset=0):
    chord,thick,zmid,ymid=tab(wingrows,x)
    return s*x,ymid+(thick+offset)*cos(a),zmid+(chord+offset)*sin(a)
for S,s in [('L',-1),('R',1)]:
    def wp(u,v):
        x=mix(.44,2.075,v)
        return wing_xyz(s,(u-.5)*TAU,x)
    grid('ShipShell','porcelain',wp,46,34,flip=s<0)
    def tip(u,v):
        x=mix(1.59,2.075,v)
        return wing_xyz(s,(u-.5)*TAU,x,.0035*sin(pi*v)**.5)
    grid('ShipShell','coral',tip,38,16,flip=s<0)
    # a narrow mint navigation band precedes the coral-painted tip.
    grid('ShipShell','warm_cream',lambda u,v:wing_xyz(s,(u-.5)*TAU,1.55+.065*v,.004),30,3,flip=s<0)
    # Subtle sweeping inset repair seam and nav lamp.
    pts=[wing_xyz(s,mix(-.96,.95,i/32),1.21,.004) for i in range(33)]
    tube('ShipShell','seam',pts,.006,7,cap=True)
    globe('ShipShell','nav_teal' if s>0 else 'amber_dim',wing_xyz(s,0.,1.78,.019),(.041,.019,.063),n=24,v=15)
# Two compact aft TRANSPORT glow pods; no projectile openings, no weapons.
# They blend into wing roots with broad flattened exhaust plates.
for S,s in [('L',-1),('R',1)]:
    rows=[(.46,.022,.016,s*.53,-.15),(.56,.144,.113,s*.58,-.151),(.74,.222,.150,s*.62,-.155),(1.03,.238,.184,s*.64,-.157),(1.22,.228,.181,s*.64,-.161),(1.47,.206,.158,s*.63,-.164),(1.63,.176,.131,s*.61,-.158),(1.71,.035,.040,s*.60,-.151)]
    section_z('ShipShell','metal_warm',rows,46,30)
    section_z('ShipShell','bluegrey',[(1.39,.210,.166,s*.63,-.164),(1.52,.20,.145,s*.625,-.161),(1.62,.177,.132,s*.612,-.157),(1.65,.171,.125,s*.608,-.155)],44,18)
    # Fully glazed luminous rear plate, inset into a soft elliptical rim.
    globe('Engine'+S,'nav_teal',(0,0,.003),(.156,.107,.044),.015,n=38,v=25)
    cord('Engine'+S,'chrome',[(.168*sin(i*TAU/54),.128*cos(i*TAU/54),-.018) for i in range(55)],.015,10,1)
    for j in range(4):
        xx=.044*(j-1.5);cord('Engine'+S,'bluegrey',[(xx,-.076,.032),(xx+.012,.071,.032)],.0050,6,2)
    # Compact transmittance glow envelope, not a pointed trail or weapon.
    def exhaust(u,v):
        a=(u-.5)*TAU;rx=.155*(1-.80*v*v);ry=.103*(1-.78*v*v)
        return rx*sin(a),ry*cos(a),.04+v*.68
    grid('Exhaust'+S,'exhaust',exhaust,28,18)
# Front cabin lamp is an oval illumination panel flush with the blunt nose.
# Only illumination, always direction -Z.
globe('NoseLamp','bluegrey',(0,0,.025),(.177,.099,.074),.015,n=44,v=24)
globe('NoseLamp','lamp_amber',(0,.0,-.020),(.139,.065,.043),.013,n=42,v=24)
cord('NoseLamp','chrome',[(.151*sin(i*TAU/48),.077*cos(i*TAU/48),-.019) for i in range(49)],.009,8,1)
# Transparent domed canopy. Interior seat, yoke and little instrument panel
# are genuine geometry. The glass material is intentionally nearly clear.
def canopy_point(u,v):
    a=(u-.5)*TAU;l=pi/2*v
    return (.588*cos(l)*sin(a),.355+.904*sin(l),-.37+.812*cos(l)*cos(a))
grid('Canopy','glass',canopy_point,64,32,uvscale=(1,1))
# thick thin rim & warm serial dots, no obstructive metal cage over the bear.
for yshift,r,col in [(0.,.032,'bluegrey'),(.032,.018,'porcelain')]:
    pts=[(x,y+yshift,z) for x,y,z in [canopy_point(i/80,0) for i in range(81)]]
    tube('ShipShell',col,pts,r,12,cap=False)
# One elegant rear arch accent, no overlaid frontal windshield obstruction.
pts=[canopy_point(.5,mix(.02,.90,i/25)) for i in range(26)]
tube('ShipShell','bluegrey',pts,.012,9,cap=True)
# Warm cloth/metal cocoon seats the pilot above body; backrest curves up.
globe('Cockpit','seatcloth',(0,.469,.035),(.273,.23,.111),.02,n=42,v=27)
globe('Cockpit','seatcloth',(0,.405,-.22),(.274,.080,.285),.012,n=36,v=22)
# Tapered pale dashboard follows viewport bow, practical hand-held yoke.
globe('Cockpit','dash',(0,.535,-.79),(.312,.081,.18),.014,n=34,v=22)
for i in range(3):
    globe('Cockpit','amber_dim' if i==1 else 'nav_teal',(-.127+i*.127,.596,-.79),(.035,.011,.024),n=18,v=12)
cord('Cockpit','bluegrey',[(-.19,.51,-.62),(-.18,.62,-.57),(0,.65,-.55),(.18,.62,-.57),(.19,.51,-.62)],.017,10,5)
# Small wide folding landing skids (rubber contact feet, not weapons).
for S,s in [('L',-1),('R',1)]:
    cord('Skid'+S,'metal_warm',[(0,.0,-.34),(.028,-.07,-.28),(.035,-.10,-.04),(.024,-.08,.26),(0,0,.33)],.036,14,5)
    cord('Skid'+S,'bluegrey',[(.035,-.096,-.27),(.040,-.106,-.06),(.035,-.096,.27)],.025,12,4)
# Embroidery-like painted navigation star emblem, an original gentle graphic.
# It belongs on the side of the civilian family ship, not a targeting mark.
def star_decal(s):
    zc=-.43;angle=s*1.35
    pts=[body_xyz(angle,zc,.008)]
    for j in range(10):
        a=j*TAU/10;rr=.110 if j%2==0 else .048
        pts.append(body_xyz(angle+rr*cos(a)*1.65,zc+rr*sin(a),.008))
    tri=[(0,j+1,(j+1)%10+1) for j in range(10)]
    part('ShipShell','warm_cream',pts,tri)
for s in [-1,1]:star_decal(s)


# Plush bears drawn from the same hand-sculpted pattern: pilot and its mother.
# Their cheek/muzzle profile is continuous, tiny markings only on the surface.
def bearhead(node,prefix,sc=1.0,mat='bear_brown',mum=False):
    rows=[(-.191,.006,.006,0,.012),(-.169,.092,.092,0,.015),(-.110,.176,.156,0,.010),(-.034,.210,.192,0,-.002),(.048,.218,.198,0,-.011),(.125,.192,.17,0,-.016),(.183,.148,.133,0,-.017),(.221,.082,.079,0,-.014),(.238,.008,.009,0,-.010)]
    def sculpt(a,y,x,z,cx,cz,rx,rz):
        face=max(0,cos(a))**1.2
        nose=.058*ga(x,y,0,-.059,.094,.075)
        cheek=.026*(ga(x,y,.104,-.041,.055,.068)+ga(x,y,-.104,-.041,.055,.068))
        brows=.012*(ga(x,y,.093,.094,.058,.020)+ga(x,y,-.093,.094,.058,.020))
        socket=-.010*(ga(x,y,.087,.031,.028,.035)+ga(x,y,-.087,.031,.028,.035))
        return (x*sc,y*sc,(z+face*(nose+cheek+brows+socket))*sc)
    volume(node,mat,rows,68,48,sculpt)
    def surface(x,y):
        rx,rz,cx,cz=tab(rows,y);a=asin(clamp(x/max(.005,rx),-.999,.999))
        return sculpt(a,y,x,cz+rz*cos(a),cx,cz,rx,rz)[2]/sc
    # A conforming almond muzzle patch follows the very same sculpt.
    def muzzle(u,v):
        a=(u-.5)*TAU;r=v
        x=sin(a)*.120*r;y=-.058+cos(a)*.079*r
        z=surface(x,y)+.0025+ .004*(1-r*r)
        return (x*sc,y*sc,z*sc)
    grid(node,'bear_muzzle',muzzle,52,15,periodic=True)
    # round plush ears slightly flattened, detailed beige lining.
    for i,s in enumerate([-1,1]):
        ear_center=(s*.169*sc,.181*sc,-.001*sc)
        globe(node,mat,ear_center,(.086*sc,.084*sc,.060*sc),.030,rot=s*.18,n=35,v=24)
        globe(node,'bear_inner',(s*.174*sc,.190*sc,.044*sc),(.058*sc,.056*sc,.016*sc),.025,n=30,v=20)
        # Soft cheeks as a pigmented spot; tiny stitched eyebrows.
        xx=s*.121;yy=-.061;z=surface(xx,yy)
        globe(node,'bear_blush',(xx*sc,yy*sc,(z+.001)*sc),(.025*sc,.012*sc,.004*sc),n=22,v=14)
        xx=s*.080;yy=.041;z=surface(xx,yy)
        globe(prefix+'Eye'+str(i),'eye',(0,0,0),(.018*sc,.025*sc,.011*sc),n=26,v=18)
        globe(prefix+'Eye'+str(i),'catch',(-.005*sc,.007*sc,.012*sc),(.006*sc,.006*sc,.003*sc),n=15,v=10)
        cord(prefix+'Lid'+str(i),'bear_dark',[(-.023*sc,.002*sc,.002*sc),(-.012*sc,-.003*sc,.010*sc),(0,-.006*sc,.013*sc),(.012*sc,-.003*sc,.010*sc),(.023*sc,.002*sc,.002*sc)],.0032*sc,7,4)
        pts=[((xx+.030*(k-1))*sc,(.106+.007*(1-abs(k-1)))*sc,(surface(xx+.030*(k-1),.106)+.003)*sc) for k in range(3)]
        cord(node,'bear_dark',pts,.0040*sc,7,4)
    # nose shape: lopsided round upside-down triangle, continuing soft smile.
    nz=surface(0,-.045)
    globe(node,'bear_dark',(0,-.049*sc,(nz+.013)*sc),(.033*sc,.021*sc,.019*sc),.04,n=32,v=20)
    for s in [-1,1]:
        p=[(0,-.067*sc,(surface(0,-.067)+.006)*sc),(s*.005*sc,-.082*sc,(surface(s*.005,-.082)+.005)*sc),(s*.027*sc,-.097*sc,(surface(s*.027,-.097)+.006)*sc),(s*.048*sc,-.087*sc,(surface(s*.048,-.087)+.003)*sc)]
        cord(node,'bear_dark',p,.0030*sc,7,4)
    return [(-.08*sc,.041*sc,(surface(-.080,.041)+.005)*sc),(.08*sc,.041*sc,(surface(.080,.041)+.005)*sc)]
pilot_eyes=bearhead('PilotHead','Pilot',1.0)
# Seated warm body, rounded shoulder and a bright knitted red scarf.
volume('PilotBody','bear_brown',[(-.17,.008,.008,0,0),(-.15,.118,.102,0,-.01),(-.08,.152,.137,0,-.006),(.01,.170,.139,0,0),(.115,.142,.122,0,.006),(.195,.094,.074,0,.001),(.221,.015,.015,0,0)],44,32)
globe('PilotBody','bear_muzzle',(0,-.002,.118),(.101,.113,.027),.025,n=33,v=24)
pts=[(.108*sin(i*TAU/48),.197+.012*cos(i*TAU/48),.095*cos(i*TAU/48)) for i in range(49)]
tube('PilotBody','scarlet',pts,.026,12,cap=False)
globe('PilotBody','scarlet',(.098,.171,-.030),(.048,.031,.033),n=24,v=16)
ribbon('PilotScarf','scarlet',[(0,0,0),(.05,-.040,-.012),(.067,-.107,-.03),(.096,-.158,-.05)],[.042,.042,.036,.031],.012)
for j in range(4):cord('PilotScarf','warm_cream',[(.073+j*.013,-.153,-.050),(.080+j*.012,-.172,-.057)],.0035,6,2)
# Short curved arms are hand sculpted to the wheel, with warm paw patches.
for S,s in [('L',-1),('R',1)]:
    cord('PilotArm'+S,'bear_brown',[(0,0,0),(s*.041,-.053,.044),(s*.024,-.09,.117),(-s*.014,-.074,.161)], [.057,.056,.048,.038],24,6)
    globe('PilotArm'+S,'bear_muzzle',(-s*.013,-.072,.173),(.037,.033,.026),.015,n=24,v=17)
# Mother's friendly pear-shaped shoulders within the window. Pilots' and
# mother's heads use same shape language but different scale and hue.
mother_eyes=bearhead('MotherHead','Mother',1.09,'mother_fur',True)
volume('MotherBody','mother_fur',[(-.411,.008,.008,0,-.020),(-.373,.126,.104,0,-.015),(-.298,.187,.144,0,-.009),(-.224,.199,.143,0,-.010),(-.143,.168,.124,0,-.010),(-.110,.120,.093,0,-.002),(-.086,.014,.014,0,0)],48,35)
# Warm ochre knitted shawl and a little cream apron shape following torso.
globe('MotherBody','shawl',(0,-.245,.114),(.157,.127,.036),.020,n=38,v=28)
pts=[(.129*sin(i*TAU/52),-.100+.013*cos(i*TAU/52),.104*cos(i*TAU/52)) for i in range(53)]
tube('MotherBody','warm_cream',pts,.025,12,cap=False)
globe('MotherBody','amber_dim',(.075,-.140,.115),(.022,.019,.010),n=18,v=12)
for S,s in [('L',-1),('R',1)]:
    cord('MotherArm'+S,'mother_fur',[(0,0,0),(s*.052,-.057,.048),(s*.038,-.119,.088),(s*.005,-.143,.102)], [.064,.055,.049,.039],24,6)
    globe('MotherArm'+S,'bear_muzzle',(s*.005,-.146,.116),(.043,.040,.021),n=28,v=20)
    for j in range(3):
        globe('MotherArm'+S,'bear_muzzle',(s*(.028-j*.021),-.163,.117),(.013,.014,.013),n=15,v=10)

# A kind little travelling helper: compact porcelain floating body with a
# curved indigo faceplate, red navigation antenna and soft hands. Eyes and
# smile are actual separate articulated shapes, not pictures on a plane.
rbody=[(-.450,.010,.010,0,-.010),(-.413,.158,.125,0,-.026),(-.332,.278,.235,0,-.024),(-.202,.378,.317,0,-.018),(-.03,.422,.368,0,-.008),(.140,.419,.369,0,-.001),(.263,.355,.317,0,.004),(.351,.264,.233,0,.008),(.407,.141,.122,0,.009),(.428,.009,.008,0,.009)]
volume('RobotBody','porcelain',rbody,68,48)
# The curved concave face glazing fills a rounded-square oval, preserves
# continuous body silhouette. Facial controls sit on top of the inner visor.
def robot_front(x,y,offset=.014):
    rx,rz,cx,cz=tab(rbody,y)
    return cz+rz*sqrt(max(.012,1-(x/rx)**2))+offset
def visor(u,v):
    a=(u-.5)*TAU;r=v
    # shape like a rounded rectangular service screen, not a gun sight.
    x=.294*signpow(sin(a),.77)*r
    y=.066+.197*signpow(cos(a),.72)*r
    return x,y,robot_front(x,y,.018+.009*(1-r*r))
def signpow(a,p):return math.copysign(abs(a)**p,a)
grid('RobotBody','visor',visor,62,22)
pts=[visor(i/72,1) for i in range(73)]
tube('RobotBody','bluegrey',pts,.013,10,cap=False)
# Soft outer seam, gently recessed panel hinges.
for s in [-1,1]:
    pts=[(s*(.316+.035*sin(pi*i/28)),mix(-.205,.245,i/28),robot_front(s*(.316+.035*sin(pi*i/28)),mix(-.205,.245,i/28),.010)) for i in range(29)]
    tube('RobotBody','seam',pts,.006,7)
    globe('RobotBody','amber_dim',(s*.315,-.143,robot_front(s*.315,-.143,.013)),(.017,.013,.006),n=18,v=12)
    # Two curved arms with soft mitts and contrasting joint ring.
    cord('RobotArm'+('L' if s<0 else 'R'),'metal_warm',[(0,0,0),(s*.048,-.032,.005),(s*.082,-.105,.031),(s*.084,-.172,.050)],[.050,.051,.043,.033],22,6)
    globe('RobotArm'+('L' if s<0 else 'R'),'porcelain',(s*.087,-.183,.061),(.066,.060,.043),.026,n=30,v=20)
    cord('RobotArm'+('L' if s<0 else 'R'),'bluegrey',[(s*.085,-.162,.074),(s*.088,-.161,.092)],.010,8)
    globe('RobotBody','bluegrey',(s*.409,-.055,.008),(.068,.087,.064),.018,n=27,v=18)
# The calm oval lights slide and blink. Sad to smiling mouth options are
# independently visibility-keyed, with a gently luminescent warm face.
robot_eye_l=(-.113,.100,robot_front(-.113,.100,.031))
robot_eye_r=(.113,.100,robot_front(.113,.100,.031))
for i in range(2):
    globe('RobotEye'+str(i),'robot_eye',(0,0,0),(.044,.055,.017),.013,n=36,v=24)
    globe('RobotEye'+str(i),'catch',(-.007,.020,.014),(.008,.010,.005),n=15,v=10)
    # lids are not separate black circles; screen peeking under zero light.
# A small emotive smile or worried inverted arc on the face plate.
for node,sign in [('RobotSad',-1),('RobotSmile',1)]:
    xyz=[]
    for i in range(25):
        x=mix(-.082,.082,i/24)
        y=-.066-.032*sign*(1-(x/.082)**2)
        xyz.append((x,y,robot_front(x,y,.040)))
    tube(node,'robot_eye',xyz,[.004+.007*sin(pi*i/24)**.5 for i in range(25)],9)
for s in [-1,1]:
    globe('RobotBody','soft_peach',(s*.181,-.012,robot_front(s*.181,-.012,.026)),(.025,.009,.008),n=22,v=14)
# Red mast beacon is a friendly travel signal. No communications surveillance
# or offensive functionality; it simply changes tint on reassurance.
cord('RobotAntenna','bluegrey',[(0,0,0),(.008,.067,0),(.020,.136,.002),(.034,.195,.006)], [.016,.013,.011,.009],11,6)
globe('AntennaBulb','beacon',(0,0,0),(.055,.058,.051),.023,n=28,v=20)
# Enclosed warm status stripe and broad hovering propulsion plate.
pts=[(.157*sin(i*TAU/64),-.367,.140*cos(i*TAU/64)-.020) for i in range(65)]
tube('RobotBody','metal_warm',pts,.018,10,cap=False)
globe('RobotHover','nav_teal',(0,0,0),(.142,.036,.128),.02,n=36,v=20)
def hoverglow(u,v):
    a=(u-.5)*TAU;factor=1-.88*v*v
    return .14*factor*sin(a),-v*.23,.12*factor*cos(a)
grid('RobotHoverGlow','exhaust',hoverglow,24,16)

# Pack original textures and material variants into one GLB. Colour factors are
# supplied as sRGB swatches and converted to glTF linear baseColor factors;
# albedo maps provide only subtle handcrafted fibre texture.
def lin(h):
    q=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [(a/12.92 if a<=.04045 else ((a+.055)/1.055)**2.4) for a in q]
blob=bytearray();views=[];accessors=[];meshes=[];nodes=[];images=[];textures=[];materials=[]
def bview(b,target=None):
    blob.extend(b'\0'*((-len(blob))%4));ofs=len(blob);blob.extend(b)
    x={'buffer':0,'byteOffset':ofs,'byteLength':len(b)}
    if target:x['target']=target
    views.append(x);return len(views)-1
def acc(ar,component,ty,target,range_=False,norm=False):
    a=np.ascontiguousarray(ar);x={'bufferView':bview(a.tobytes(),target),'componentType':component,'count':int(a.shape[0]),'type':ty}
    if range_:x.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    if norm:x['normalized']=True
    accessors.append(x);return len(accessors)-1
def tex(name):
    buf=textures_png[name];images.append({'name':name,'bufferView':bview(buf),'mimeType':'image/png'});textures.append({'sampler':0,'source':len(images)-1});return len(textures)-1
keys={k:(tex(k+'Color'),tex(k+'Normal')) for k in ('ceramic','metal','fur','cloth','rubber')}
defs={
'porcelain':('ceramic','eae9e3',.12,.47),'warm_cream':('ceramic','fff1ce',.04,.57),'coral':('ceramic','d45d42',.12,.49),'bluegrey':('ceramic','385669',.23,.59),'seam':('rubber','71848a',.12,.73),'chrome':('metal','9baeb6',.63,.32),'metal_warm':('metal','c7c9c4',.50,.46),'lamp_amber':(None,'ffd294',.08,.36),'nav_teal':(None,'8ce5f0',.08,.37),'amber_dim':(None,'f7bd75',.10,.46),'glass':(None,'b4d9e9',.05,.12),'exhaust':(None,'83cfe9',0,.68),'seatcloth':('cloth','88694d',0,.88),'dash':('rubber','586578',0,.73),'scarlet':('cloth','d75b43',0,.79),'bear_brown':('fur','bc8652',0,.91),'bear_muzzle':('fur','ebc69b',0,.91),'bear_inner':('fur','dca378',0,.91),'bear_blush':('fur','d4a080',0,.93),'bear_dark':(None,'574036',0,.86),'eye':(None,'362c2b',0,.46),'catch':(None,'fff3d9',0,.46),'mother_fur':('fur','ad7348',0,.90),'shawl':('cloth','c99357',0,.88),'visor':('rubber','203d4e',.18,.35),'robot_eye':(None,'8cecf0',.08,.31),'soft_peach':(None,'e6a983',0,.62),'beacon':(None,'ed7460',.04,.48)}
for name,(t,col,metal,rough) in defs.items():
    pbr={'baseColorFactor':[*lin(col),1.],'metallicFactor':metal,'roughnessFactor':rough}
    mat={'name':name,'pbrMetallicRoughness':pbr,'doubleSided':True}
    if t:pbr['baseColorTexture']={'index':keys[t][0]};mat['normalTexture']={'index':keys[t][1],'scale':.36 if t!='skin' else .10}
    if name in ('lamp_amber','nav_teal','amber_dim','robot_eye','beacon'):
        mat['emissiveFactor']={'lamp_amber':[.92,.58,.26],'nav_teal':[.23,.84,.94],'amber_dim':[.63,.32,.13],'robot_eye':[.32,.91,1.0],'beacon':[.80,.24,.15]}[name]
    if name=='glass':
        pbr['baseColorFactor']=[*lin('c6e0ea'),.12];mat['alphaMode']='BLEND';mat['doubleSided']=False
    elif name=='exhaust':
        pbr['baseColorFactor']=[*lin('83cfe9'),.13];mat['alphaMode']='BLEND';mat['emissiveFactor']=[.22,.57,.66]
    materials.append(mat)
matids={k:i for i,k in enumerate(defs)}
tree={}
def joint(name,parent=None,xyz=(0,0,0)):
    item={'name':name,'translation':[float(v) for v in xyz]};nodes.append(item);idx=len(nodes)-1;tree[name]=idx
    if parent is not None:nodes[tree[parent]].setdefault('children',[]).append(idx)
joint('CastRoot');joint('Ship','CastRoot');joint('ShipShell','Ship');joint('Cockpit','Ship');joint('Canopy','Ship')
joint('NoseLamp','Ship',(0,.028,-2.044));joint('LampAnchor','Ship',(0,.028,-2.126))
for S,s in [('L',-1),('R',1)]:
    joint('Engine'+S,'Ship',(s*.611,-.156,1.662));joint('Exhaust'+S,'Engine'+S,(0,0,.040));joint('Skid'+S,'Ship',(s*.32,-.397,.56))
joint('PilotBody','Ship',(0,.571,-.31));nodes[tree['PilotBody']]['rotation']=[0,1,0,0]
joint('PilotHead','PilotBody',(0,.245,0));joint('PilotTarget','PilotHead',(0,.04,.012))
for i,p in enumerate(pilot_eyes):
    joint('PilotEye'+str(i),'PilotHead',p);joint('PilotLid'+str(i),'PilotHead',(p[0],p[1],p[2]+.005))
for S,s in [('L',-1),('R',1)]:
    joint('PilotArm'+S,'PilotBody',(s*.117,.125,.012))
joint('PilotScarf','PilotBody',(.098,.169,-.036))
joint('Robot','CastRoot');joint('RobotBody','Robot');joint('RobotTarget','RobotBody',(0,.08,.40))
joint('RobotEye0','RobotBody',robot_eye_l);joint('RobotEye1','RobotBody',robot_eye_r)
joint('RobotSad','RobotBody');joint('RobotSmile','RobotBody')
joint('RobotAntenna','RobotBody',(0,.419,.009));joint('AntennaBulb','RobotAntenna',(.034,.195,.006))
joint('RobotHover','RobotBody',(0,-.408,-.020));joint('RobotHoverGlow','RobotHover',(0,-.015,0))
for S,s in [('L',-1),('R',1)]:joint('RobotArm'+S,'RobotBody',(s*.412,-.056,.008))
joint('Mother','CastRoot');joint('MotherReveal','Mother',(0,0,-.18));joint('MotherBody','MotherReveal');joint('MotherHead','MotherReveal',(0,.010,0))
for i,p in enumerate(mother_eyes):
    joint('MotherEye'+str(i),'MotherHead',p);joint('MotherLid'+str(i),'MotherHead',(p[0],p[1],p[2]+.005))
for S,s in [('L',-1),('R',1)]:joint('MotherArm'+S,'MotherReveal',(s*.155,-.159,.022))
by=collections.defaultdict(list);verts=tris=0
for (node,mt),chunks in data.items():
    assert node in tree,(node,mt)
    po=[];no=[];uv=[];vc=[];ff=[];count=0
    for pp,nn,uu,cc,tt in chunks:
        po.append(pp);no.append(nn);uv.append(uu);vc.append(cc);ff.append(tt+count);count+=len(pp)
    p=np.concatenate(po).astype('<f4');n=np.concatenate(no).astype('<f4');u=np.concatenate(uv).astype('<f4');c=np.concatenate(vc);f=np.concatenate(ff).reshape(-1).astype('<u4')
    assert np.all(np.isfinite(p)) and np.all(np.isfinite(n)),node
    prim={'attributes':{'POSITION':acc(p,5126,'VEC3',34962,True),'NORMAL':acc(n,5126,'VEC3',34962),'TEXCOORD_0':acc(u,5126,'VEC2',34962),'COLOR_0':acc(c,5121,'VEC4',34962,norm=True)},'indices':acc(f,5125,'SCALAR',34963),'material':matids[mt]}
    by[node].append(prim);verts+=len(p);tris+=len(f)//3
for node,pr in by.items():
    meshes.append({'name':node+'Sculpt','primitives':pr});nodes[tree[node]]['mesh']=len(meshes)-1
g={'asset':{'version':'2.0','generator':'Original Star Tunnel cast sculpt studio'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':nodes,'meshes':meshes,'materials':materials,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4)
binary=struct.pack('<4sII',b'glTF',2,28+len(j)+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
if '--verify-rebuild' in sys.argv:
    assert (W/'Cast.glb').read_bytes()==binary
    print('PASS Cast.glb reproducible byte-for-byte')
else:(W/'Cast.glb').write_bytes(binary)
print(json.dumps({'asset':'Cast.glb','vertices':verts,'triangles':tris,'geometry_groups':len(meshes),'articulation_nodes':len(nodes),'materials':len(materials),'primitive_batches':len(data),'embedded_original_textures':len(images),'bytes':len(binary)}))
