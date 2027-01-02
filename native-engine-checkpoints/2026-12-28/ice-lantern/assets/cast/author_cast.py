"""Ice Lantern / cast original hand-designed storybook models.
Scene uses metres, +Y up, +Z forward. Python/numpy only; no downloaded assets.
All separate joint meshes and material maps are embedded in Cast.glb.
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

# Soft craft-like textures: original very fine wool knit, felt and down for
# microscopic tonal variation rather than distracting repeated large bands.
textures_png={}
def crafted(seed,kind):
    u=X;v=Y
    a=field(u,v,seed);p=noise(u,v,117,123,seed+4);q=noise(u,v,43,57,seed+9)
    if kind=='wool':
        knit=(np.sin(TAU*(84*u+.30*np.sin(TAU*v*62)))**2)*(np.cos(TAU*v*61)**2)
        rgbv=.90+.09*(a-.5)+.045*(p-.5)+.045*(knit-.5)
        h=.36*a+.14*p+.05*knit
    elif kind=='felt':
        rgbv=.91+.12*(a-.5)+.078*(q-.5)+.035*(p-.5)
        h=.24*a+.15*q+.06*p
    elif kind=='feather':
        down=noise(u+.014*noise(u,v,10,13,seed+11),v,97,39,seed+12)
        rgbv=.92+.07*(a-.5)+.076*(down-.5)+.052*(p-.5)
        h=.19*a+.14*down+.05*p
    elif kind=='leather':
        rgbv=.91+.12*(a-.5)+.04*(q-.5)+.045*(p-.5);h=.26*a+.07*q+.06*p
    else:
        rgbv=.97+.05*(a-.5)+.021*(q-.5);h=.15*a+.02*q
    tex=png(np.repeat(rgbv[...,None],3,axis=-1));normal_tex=png(normal(h,14.5))
    textures_png[kind+'Color']=tex;textures_png[kind+'Normal']=normal_tex
for i,k in enumerate(('wool','felt','feather','leather','skin')):crafted(42+i*91,k)

# Cross-section designed garment, skin, limbs and beaks. Y-shaped contours use
# non-spherical profiles with sculpt detail, smooth shading and UVs.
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
# Skater clothing: cream shearling, red winter hat and scarf, blue wool tights.
coat=[(-.10,.02,.02,0,.0),(-.087,.178,.132,0,-.005),(-.06,.187,.137,0,-.01),(.025,.174,.123,0,-.005),(.11,.148,.111,0,0),(.19,.135,.104,0,.004),(.28,.168,.114,0,.007),(.325,.151,.095,0,.005),(.36,.104,.074,0,-.003),(.385,.064,.059,0,-.005),(.397,.01,.01,0,-.005)]
def coatdetail(a,y,x,z,cx,cz,rx,rz):
    f=clamp((.13-y)/.23);d=(.0067*sin(6*a+.25)+.003*cos(9*a))*f*f
    # subtle hem waves, a front folded overlap, garment seams naturally curve.
    return (x+sin(a)*d,y+.007*sin(3*a+.25)*f**3,z+cos(a)*d+.006*ga(x,y,-.009,.14,.035,.19)*max(0,cos(a)))
volume('GirlBody','cream',coat,58,42,coatdetail,(1.2,1.05))
def coat_at(y,a):
    rx,rz,cx,cz=tab(coat,y);return coatdetail(a,y,cx+rx*sin(a),cz+rz*cos(a),cx,cz,rx,rz)
# Red embroidered lower hem and overlock; actual thickness and seam.
for y0,col,r in [(-.052,'coat_trim',.012),(-.073,'cream_fur',.009)]:
    xyz=[coat_at(y0,(i/80-.5)*TAU) for i in range(81)]
    tube('GirlBody',col,xyz,r,8,cap=False)
for i in range(12):
    a=(i/12)*TAU;v=coat_at(-.033,a);v=np.asarray(v);v[:]+=np.asarray([sin(a)*.003,0,cos(a)*.003])
    pts=[v+np.asarray([sin(a+.8)*.006,-.009,cos(a+.8)*.006]),v+np.asarray([0,.006,0]),v+np.asarray([-sin(a+.8)*.006,-.009,-cos(a+.8)*.006])]
    cord('GirlBody','coat_trim',pts,.0020,5,2)
cord('GirlBody','coat_trim',[(-.014,-.045,.137),(-.014,.04,.126),(-.012,.144,.109),(-.006,.244,.115),(-.006,.318,.101)],.0036,7)
for j,y in enumerate((.025,.135,.248)):
    zz=coat_at(y,0)[2]
    globe('GirlBody','button',(.022,y,zz+.009),(.010,.010,.0048),n=16,v=10)
    globe('GirlBody','cream_fur',(.021,y+.002,zz+.012),(.0023,.0023,.0017),n=8,v=6)
# Mittens and knitted-sleeve monolithic curved profile.
for S,s in [('L',-1),('R',1)]:
    parts=[(0,0,0),(s*.064,-.025,.013),(s*.113,-.070,.031),(s*.155,-.105,.056),(s*.178,-.139,.079)]
    cord('Arm'+S,'cream',parts,[.049,.049,.043,.038,.034],18,6)
    cord('Arm'+S,'cream_fur',parts[-2:],[.043,.040],14,3)
    globe('Arm'+S,'scarlet',(s*.192,-.151,.086),(.036,.039,.035),.03,rot=s*.24,n=24,v=16)
    globe('Arm'+S,'scarlet',(s*.176,-.147,.120),(.018,.024,.020),.02,n=20,v=12)
    # tapered upper wool and lower wool, positive Y to align via IK
    volume('Thigh'+S,'tights',[(0,.039,.042,0,.004),(.033,.044,.041,0,.004),(.12,.037,.033,0,.002),(.18,.033,.036,0,0),(.205,.028,.029,0,-.001),(.22,.01,.01,0,0)],18,12)
    volume('Shin'+S,'tights',[(0,.027,.031,0,-.001),(.026,.035,.036,0,0),(.106,.029,.029,0,.001),(.155,.029,.030,0,.001),(.175,.019,.021,0,0)],18,12)
    # Boots sculpt from continuous side cross section: toe, curved instep, heel.
    rows=[(-.073,.006,.008,0,.063),(-.059,.038,.053,0,.074),(-.025,.044,.062,0,.090),(.017,.047,.062,0,.081),(.054,.047,.045,0,.061),(.092,.042,.025,0,.049),(.112,.028,.018,0,.045),(.122,.004,.004,0,.044)]
    section_z('Boot'+S,'boot',rows,40,25)
    volume('Boot'+S,'boot',[(.065,.043,.053,0,-.012),(.095,.041,.047,0,-.012),(.137,.042,.043,0,-.008),(.151,.034,.034,0,-.007)],32,15)
    for v0,matl,r in [(.142,'cream_fur',.008),(.052,'boot_dark',.004)]:
        pts=[(.044*sin(i*TAU/40),v0,.047*cos(i*TAU/40)-.008) for i in range(41)]
        tube('Boot'+S,matl,pts,r,7,cap=False)
    # Curved steel ice blade: true blade profile, not flat box.
    # Width across blade is just .008m; bottom edge at 0.0m.
    p=[(-.080,.036),(-.086,.022),(-.073,.010),(-.052,.004),(.088,.004),(.122,.013),(.135,.027),(.132,.035),(.092,.027),(.072,.023),(.018,.020),(-.034,.023)]
    vs=[];tri=[];uv=[]
    for x in [-.004,.004]:
        for z,y in p:vs.append((x,y,z));uv.append((z*5+.5,y*16))
    n=len(p)
    # slim ribbon surface of actual curved runner with bevel
    for i in range(n):
        a=i;b=(i+1)%n;tri.extend(((a,b,a+n),(b,b+n,a+n)))
    for i in range(1,n-1):tri.extend(((0,i+1,i),(n,n+i,n+i+1)))
    part('Boot'+S,'steel',vs,tri,uv)
    for z in [-.041,.060]:
        cord('Boot'+S,'steel',[(0,.025,z),(0,.047,z)],.008,8,2)
    for j in range(4):
        q=.033+j*.014
        cord('Boot'+S,'thread',[(-.022,.097-j*.004,q),(.017,.103-j*.007,q+.010)],.0018,6,2)
# Knitted neck muffler. Collar sits beneath chin; hanging tails articulate.
cord('GirlBody','scarlet',[(.074*sin(i*TAU/40),.355+.008*cos(i*TAU/40),.071*cos(i*TAU/40)) for i in range(41)],.029,14,1)
globe('GirlBody','scarlet',(.065,.336,-.046),(.043,.037,.037),n=22,v=14)
for j in range(3):
    z=-.106 if j<2 else -.092;w=.036-j*.004
    ribbon('Scarf'+str(j),'scarlet',[(0,0,0),(.010,-.004,z*.40),(.015,-.012,z*.74),(.003,-.020,z)],[w,w*.98,w*.94,w*.87],.010)
    if j==2:
        for i in range(5):
            x=-.025+i*.013;cord('Scarf2','cream_fur',[(x,-.019,z),(x-.002,-.031,z-.016)],.0027,6,2)
# Face in continuous sculpt: offset cheeks, nose, lowered little smile and
# soft brown eyes. No goggles; eyes blink independently.
hr=[(-.045,.005,.008,0,0),(-.031,.057,.058,0,.017),(-.005,.102,.090,0,.013),(.039,.130,.113,0,.009),(.088,.147,.130,0,0),(.143,.151,.130,0,-.008),(.219,.136,.117,0,-.009),(.268,.094,.091,0,-.014),(.295,.009,.012,0,-.016)]
def face(a,y,x,z,cx,cz,rx,rz):
    f=max(0,cos(a))**1.5
    cheek=.016*(ga(x,y,.073,.073,.043,.045)+ga(x,y,-.073,.073,.043,.045))
    nose=.030*ga(x,y,0,.103,.033,.025)+.012*ga(x,y,0,.148,.023,.044)
    socket=-.012*(ga(x,y,.064,.142,.034,.028)+ga(x,y,-.064,.142,.034,.028))
    chin=.011*ga(x,y,0,.016,.052,.033)
    return x,y,z+f*(cheek+nose+chin+socket)
def face_z(x,y):
    rx,rz,cx,cz=tab(hr,y);a=asin(clamp((x-cx)/max(.005,rx),-.999,.999));return face(a,y,x,cz+rz*cos(a),cx,cz,rx,rz)[2]
volume('GirlHead','skin',hr,70,54,face,(1,1))
for i,s in enumerate([-1,1]):
    xx=s*.063;yy=.139+.003*s;zz=face_z(xx,yy)
    globe('GirlEye'+str(i),'eye',(0,0,0),(.0218,.032,.012),n=30,v=22)
    globe('GirlEye'+str(i),'catch',(-.006,.010,.011),(.0066,.0066,.004),n=16,v=10)
    # closed little curve is separate; soft rather than large dark mask.
    cord('GirlLid'+str(i),'lash',[(-.024,.002,.004),(-.012,-.004,.011),(0,-.008,.013),(.014,-.004,.010),(.023,.001,.004)],.0032,7,3)
    pts=[(xx-.026,yy+.044,face_z(xx-.026,yy+.044)+.001),(xx,yy+.049,face_z(xx,yy+.049)+.004),(xx+.025,yy+.043,face_z(xx+.025,yy+.043)+.002)]
    cord('GirlHead','hair',pts,.0042,8)
    blushx=s*.092;blushy=.079;globe('GirlHead','blush',(blushx,blushy,face_z(blushx,blushy)-.001),(.025,.012,.003),n=24,v=15)
    globe('GirlHead','skin',(s*.142,.086,-.010),(.018,.030,.021),n=22,v=14)
# smile seam follows sculpted surface, soft carmine
cord('GirlHead','smile',[(-.031,.050,face_z(-.031,.05)+.002),(-.016,.045,face_z(-.016,.045)+.003),(0,.044,face_z(0,.044)+.004),(.016,.046,face_z(.016,.046)+.003),(.031,.052,face_z(.031,.052)+.002)],.0026,7,5)
# Deep brown hair cap with fringe asymmetry; visible woodcut-like swept ridges.
def hairp(u,v):
    a=(u-.5)*TAU;low=.052 if cos(a)<-.3 else .175+.020*sin(a*2.8)+.018*cos(a*4.0)
    y=mix(low,.305,v);rx,rz,cx,cz=tab(hr,min(y,.29));factor=1.035+.027*(1-v)
    if y>.29:factor=max(.03,(.307-y)/.017)
    return (cx+rx*sin(a)*factor,y+.003,cz+rz*cos(a)*factor-.008)
grid('GirlHead','hair',hairp,60,30,uvscale=(1.2,1))
for j in range(5):
    xx=mix(-.111,.109,j/4);ys=[.245,.213,.196-.016*abs(xx)/.10]
    pts=[(xx+(.015 if k==0 else -.014*k),y,face_z(xx,y)+.010) for k,y in enumerate(ys)]
    cord('GirlHead','hair_high',pts,.0036,7,4)
for lab,s in [('L',-1),('R',1)]:
    # 3 intertwined strands down each braid; taper and tied tassel.
    for strand in range(3):
        pp=[];rr=[]
        for j in range(33):
            f=j/32;a=f*TAU*2.0+strand*TAU/3
            x=s*(.011+.027*f)+.012*cos(a)*(1-.53*f)
            y=-.187*f;z=.019*f+.012*sin(a)*(1-.53*f)
            pp.append((x,y,z));rr.append(.014*(1-.55*f))
        tube('Braid'+lab,'hair' if strand%2==0 else 'hair_high',pp,rr,10)
    globe('Braid'+lab,'scarlet',(s*.040,-.184,.019),(.019,.013,.019),n=16,v=10)
    cord('Braid'+lab,'hair',[(s*.042,-.191,.019),(s*.046,-.213,.025),(s*.048,-.224,.028)],[.014,.010,.001],12,4)
# Pointy red felt bonnet with original recognizable drooping bend. Circular
# cross sections along curved hat spine are sculpted into tapered knitted crown.
hat=[(.21,.145,.124,0,-.007),(.239,.158,.138,0,-.012),(.268,.153,.134,0,-.017),(.306,.135,.119,.002,-.037),(.349,.096,.089,.007,-.068),(.393,.063,.069,.012,-.104),(.426,.038,.047,.013,-.148),(.446,.022,.033,.010,-.180),(.451,.006,.013,.004,-.202),(.443,.002,.002,0,-.214)]
# terminal cut must remain monotone along profile; bent spine carries droop.
hat[-1]=(.459,.002,.002,0,-.214)
# Make the red pointed winter hat readable even in an overhead long shot.
hat=[(y+.076*clamp((y-.267)/.192),rx,rz,cx,cz+.102*clamp((y-.267)/.192)) for y,rx,rz,cx,cz in hat]
volume('GirlHead','scarlet',hat,56,42,lambda a,y,x,z,cx,cz,rx,rz:(x+.0014*sin(7*a+y*22),y,z),uc=(1.4,1.25))
pts=[(.157*sin(i*TAU/72),.237+.007*cos(i*TAU/72),-.012+.137*cos(i*TAU/72)) for i in range(73)]
tube('GirlHead','hat_band',pts,.013,12,cap=False)
globe('GirlHead','cream_fur',(0,.535,-.111),(.020,.022,.024),.04,n=24,v=18)
# Leather satchel, shoulder straps and cloth flap with hand-sewn edge.
globe('GirlBody','bag',(0,.163,-.121),(.099,.111,.052),.025,n=40,v=28)
globe('GirlBody','bag_flap',(0,.200,-.153),(.091,.054,.026),.03,n=34,v=20)
cord('GirlBody','bag',[(.097,.314,.052),(.092,.289,.098),(.110,.160,.116),(.087,.01,.103)],.011,9)
cord('GirlBody','bag',[(-.091,.314,.054),(-.084,.284,.098),(-.102,.16,.115),(-.090,.015,.103)],.011,9)
# Real lantern pole and a swinging hand-built lantern, floating glass, copper ribs.
cord('ArmL','pole',[(-.189,-.238,.086),(-.194,-.150,.088),(-.207,.022,.114),(-.227,.18,.165),(-.224,.275,.255),(-.224,.279,.290)], [.0075,.009,.010,.009,.0065,.004],10,5)
# lantern anchor is at centre of amber glass, hinge above lantern cage.
cord('LanternSwing','bronze',[(0,0,0),(0,-.025,0)],.0036,8,4)
volume('LanternSwing','bronze',[(-.030,.04,.04,0,0),(-.023,.03,.03,0,0),(-.012,.013,.013,0,0)],28,12)
volume('LanternSwing','amber',[(-.141,.014,.014,0,0),(-.132,.043,.041,0,0),(-.083,.050,.048,0,0),(-.044,.031,.031,0,0),(-.028,.009,.009,0,0)],36,28,uc=(1,1))
volume('LanternSwing','bronze',[(-.151,.011,.011,0,0),(-.146,.035,.035,0,0),(-.141,.041,.040,0,0),(-.132,.041,.040,0,0),(-.129,.038,.038,0,0)],24,10)
for i in range(5):
    a=TAU*i/5;cord('LanternSwing','bronze',[(.028*sin(a),-.032,.028*cos(a)),(.049*sin(a),-.080,.048*cos(a)),(.039*sin(a),-.134,.038*cos(a))],.0026,7,4)
cord('LanternSwing','scarlet',[(0,-.149,0),(.004,-.172,.002),(.003,-.188,.006)], [.0055,.004,.006],8,4)


# Gosling, grey-white mother and fox. Shape first, material marking second.
# All foot bases are local y=0; game owns world transforms and visibility.
def webfoot(node):
    # Tapered extrusion with a real three-lobed web silhouette, not a sphere.
    outline=[(-.016,-.027),(-.024,.001),(-.045,.062),(-.036,.078),(-.016,.068),(0,.085),(.016,.066),(.038,.073),(.045,.057),(.027,.004),(.018,-.028)]
    pp=[];uv=[];tri=[]
    for yy in [.005,.016]:
        for x,z in outline:pp.append((x,yy,z));uv.append((x*8+.5,z*5+.25))
    n=len(outline)
    for i in range(n):
        j=(i+1)%n;tri.extend(((i,j,i+n),(j,j+n,i+n)))
    for i in range(1,n-1):tri.extend(((0,i+1,i),(n,n+i,n+i+1)))
    part(node,'beak',pp,tri,uv)
def feather(node,m,root,tip,width,twist=0):
    # Curved single formed feather; fine vane and distinct tip.
    root=np.array(root);tip=np.array(tip);axis=tip-root
    direction=axis/np.linalg.norm(axis);side=np.cross(direction,np.array((0.,1.,.19)))
    if np.linalg.norm(side)<.01:side=np.cross(direction,np.array((0,0,1.)))
    side/=np.linalg.norm(side);up=np.cross(side,direction)
    pp=[];uv=[];tt=[]
    for j in range(8):
        f=j/7;c=root+axis*f+up*sin(pi*f)*width*.21
        w=width*(.25+.75*sin(pi*f)**.7)*(1-.73*f)
        for a in [-1.,0.,1.]:
            pp.append(c+side*a*w+up*(1-a*a)*width*.16+up*twist*a*f);uv.append(((a+1)/2,f))
    for j in range(7):
        for k in range(2):
            a=j*3+k;tt.extend(((a,a+1,a+3),(a+1,a+4,a+3)))
    part(node,m,pp,tt,uv)
# Continuous golden yellow down-covered body, tapered little tail.
section_z('GosBody','gos_down',[(-.175,.009,.009,0,.148),(-.123,.083,.086,0,.128),(-.064,.110,.113,0,.132),(.014,.106,.111,0,.146),(.081,.084,.097,0,.150),(.116,.055,.074,0,.152),(.135,.007,.007,0,.155)],44,32)
for i in range(3):
    feather('GosBody','down_shadow',((i-1)*.021,.176,-.093),((i-1)*.030,.158,-.179),.024)
# free head/neck for waddle, shock and greeting
section_z('GosHead','gos_down',[(-.080,.006,.012,0,.029),(-.055,.054,.064,0,.041),(0,.076,.079,0,.052),(.054,.069,.067,0,.056),(.088,.041,.043,0,.052),(.101,.010,.017,0,.046)],42,30)
volume('GosHead','gos_down',[(-.083,.030,.043,0,-.009),(-.035,.048,.043,0,-.005),(.006,.050,.054,0,-.003),(.047,.052,.050,0,0)],30,20)
# Little orange wide ducklike goose beak with separation seam. 
section_z('GosHead','beak',[(.076,.029,.022,0,.033),(.112,.032,.020,0,.032),(.139,.026,.015,0,.029),(.155,.010,.007,0,.028),(.16,.003,.003,0,.029)],30,18)
cord('GosHead','beak_dark',[(-.026,.028,.115),(0,.024,.160),(.026,.028,.114)],.0018,6,4)
for s in (-1,1):
    globe('GosHead','eye',(s*.053,.074,.060),(.016,.020,.013),n=25,v=18)
    globe('GosHead','catch',(s*.054-.003,.081,.073),(.0045,.0045,.003),n=12,v=10)
    globe('GosHead','gos_cheek',(s*.061,.036,.066),(.017,.012,.003),n=18,v=10)
    # soft top face definition, down feather quiff across one side
    feather('GosHead','gos_down',(s*.008,.116,-.015),(s*.011,.156,-.030),.016)
# recognisable red collar and scarf knot
pts=[(.048*sin(i*TAU/36),-.037,.042*cos(i*TAU/36)) for i in range(37)]
tube('GosHead','scarlet',pts,.0120,10,cap=False)
globe('GosHead','scarlet',(.043,-.038,.019),(.017,.018,.018),n=20,v=14)
ribbon('GosHead','scarlet',[(.044,-.043,.018),(.059,-.072,.01),(.071,-.098,-.029)],[.014,.012,.010],.006)
for S,s in [('L',-1),('R',1)]:
    globe('GosWing'+S,'down_shadow',(s*.024,-.010,-.031),(.040,.038,.088),.03,n=32,v=22)
    for i in range(4):feather('GosWing'+S,'gos_down',(s*(.026+.004*i),.007,-.012-.012*i),(s*(.034+.008*i),-.030,-.100-.006*i),.016,.005)
    webfoot('GosFoot'+S)
# Red fox: sculpted muzzle integrated into round angular cheeks, tippy ears,
# warm and white facial markings, fluid tail silhouette. Sitting/curled pose
# is part of the model, independent limbs animate a trot after rescue.
def foxbody(a,x,y,z):
    return (x,y,z)
section_z('FoxBody','fox_rust',[(-.242,.013,.014,0,.162),(-.190,.072,.080,0,.153),(-.12,.109,.115,0,.160),(-.04,.103,.110,0,.181),(.056,.091,.102,0,.194),(.138,.086,.100,0,.204),(.183,.047,.065,0,.215),(.207,.008,.008,0,.218)],48,40)
# white chest bib sculpt patch, conforms to breast not an extra ball
globe('FoxBody','fox_white',(0,.196,.132),(.072,.085,.055),.055,n=42,v=26)
for S,s in [('L',-1),('R',1)]:
    cord('FoxFore'+S,'fox_rust',[(0,0,0),(0,-.043,.005),(0,-.082,.013)],[.030,.026,.024],14,3)
    cord('FoxFore'+S,'fox_dark',[(0,-.063,.013),(0,-.125,.023),(0,-.156,.029)],[.025,.022,.022],14,4)
    globe('FoxFore'+S,'fox_dark',(0,-.150,.048),(.027,.020,.038),n=24,v=16)
    cord('FoxHind'+S,'fox_rust',[(0,0,0),(s*.008,-.046,-.014),(0,-.085,.014)],[.043,.040,.030],16)
    cord('FoxHind'+S,'fox_dark',[(0,-.063,.01),(0,-.122,.029),(0,-.148,.041)],[.031,.023,.022],14,4)
    globe('FoxHind'+S,'fox_dark',(0,-.149,.052),(.028,.019,.040),n=24,v=16)
# Fox head profile narrowing from skull toward fox snout.
fh=[(-.100,.006,.006,0,.010),(-.065,.069,.062,0,.014),(-.013,.110,.081,0,.020),(.035,.112,.080,0,.018),(.072,.081,.061,0,.005),(.116,.047,.037,0,-.011),(.151,.023,.019,0,-.016),(.163,.010,.008,0,-.017)]
def fhshape(a,x,y,z):return (x,y-.013*max(0,(z-.07)/.1)+.004*sin(a*3),z)
section_z('FoxHead','fox_rust',fh,60,40,fhshape)
# white chin and tapered cheek tufts are integrated patches. Keep silhouette
# picked out on both sides, soft feather edges instead of cone appendages.
section_z('FoxHead','fox_white',[(.027,.082,.026,0,-.020),(.075,.063,.026,0,-.032),(.115,.038,.023,0,-.036),(.151,.021,.012,0,-.034),(.162,.004,.003,0,-.029)],36,28)
for S,s in [('L',-1),('R',1)]:
    # swept-back ear surface with a curved pointed edge
    ear=[(-.006,.045,.046,0,0),(.020,.048,.036,s*.009,-.002),(.070,.036,.025,s*.016,-.010),(.111,.021,.016,s*.022,-.023),(.135,.004,.004,s*.029,-.034)]
    volume('FoxEar'+S,'fox_rust',ear,30,28,lambda a,y,x,z,cx,cz,rx,rz:(x,y,z+.009*cos(a)*sin(pi*clamp(y/.135))))
    # an inset pink lining, cutout-like rather than cone intersection
    volume('FoxEar'+S,'fox_ear',[(.018,.015,.008,s*.008,.032),(.050,.029,.012,s*.012,.024),(.097,.017,.007,s*.021,.013),(.119,.002,.002,s*.023,-.005)],24,19)
    cord('FoxEar'+S,'fox_dark',[(s*.009,.105,-.004),(s*.022,.124,-.014),(s*.029,.135,-.034)], [.006,.005,.002],9,4)
    globe('FoxHead','eye',(s*.068,.034,.089),(.017,.022,.012),n=28,v=18)
    globe('FoxHead','catch',(s*.068-.004,.041,.101),(.0045,.0045,.003),n=12,v=10)
    cord('FoxHead','fox_dark',[(s*.049,.066,.084),(s*.068,.068,.078),(s*.084,.059,.063)],.0028,6)
    for i in range(2):feather('FoxHead','fox_white',(s*.066,-.008,.049),(s*(.129-i*.013),-.039-.015*i,.016-i*.023),.021)
globe('FoxHead','fox_dark',(0,-.028,.167),(.023,.014,.018),n=27,v=18)
cord('FoxHead','fox_dark',[(-.023,-.037,.146),(0,-.040,.160),(.022,-.036,.149)],.0019,6)
# Furry fox tail separated from body; tip forms one tapered patch.
tailpts=[(0,0,0),(.048,.030,-.087),(.110,.053,-.163),(.196,.078,-.190),(.275,.121,-.168),(.312,.146,-.098),(.317,.153,-.026)]
cord('FoxTail','fox_rust',tailpts[:5],[.034,.062,.085,.099,.087],28,7)
cord('FoxTail','fox_white',tailpts[3:],[.092,.087,.060,.005],28,8)
# Mother goose: larger white winter plumage, long soft S neck with deep grey
# bonnet/neck stripe; arms are layered flight feathers, good hugging reach.
section_z('MotherBody','goose_white',[(-.316,.010,.01,0,.240),(-.250,.104,.093,0,.253),(-.145,.167,.145,0,.251),(-.037,.174,.160,0,.243),(.07,.155,.155,0,.239),(.185,.091,.108,0,.249),(.240,.032,.063,0,.272),(.254,.005,.010,0,.281)],50,42)
for i in range(5):
    feather('MotherBody','goose_grey',((i-2)*.035,.287,-.153),((i-2)*.046,.259,-.337),.035)
# Mother neck is a single S sweep with profile, head cap welded-like overlap.
cord('MotherNeck','goose_white',[(0,-.026,-.019),(0,.058,.013),(0,.137,.051),(0,.244,.053),(0,.312,.029),(0,.351,.043)], [.096,.070,.051,.043,.047,.067],28,7)
section_z('MotherNeck','goose_white',[(-.025,.016,.017,0,.344),(0,.053,.053,0,.355),(.047,.065,.064,0,.360),(.096,.055,.054,0,.355),(.126,.032,.033,0,.345),(.142,.006,.006,0,.342)],42,28)
# back stripe/cap conforms naturally to neck and head
cord('MotherNeck','goose_grey',[(0,.051,-.039),(0,.122,.008),(0,.210,.016),(0,.285,-.010),(0,.343,-.004)], [.035,.033,.032,.033,.035],16,7)
globe('MotherNeck','goose_grey',(0,.385,.040),(.058,.028,.066),n=32,v=20)
section_z('MotherNeck','beak',[(.124,.028,.020,0,.339),(.153,.036,.026,0,.333),(.204,.030,.016,0,.325),(.234,.009,.009,0,.323),(.239,.001,.002,0,.324)],34,20)
cord('MotherNeck','beak_dark',[(-.026,.326,.169),(0,.320,.236),(.026,.326,.170)],.002,7,4)
for s in [-1,1]:
    globe('MotherNeck','eye',(s*.050,.366,.104),(.015,.020,.011),n=28,v=18)
    globe('MotherNeck','catch',(s*.051-.003,.373,.114),(.004,.004,.003),n=12,v=9)
    globe('MotherNeck','goose_cheek',(s*.053,.330,.098),(.022,.013,.004),n=20,v=12)
for S,s in [('L',-1),('R',1)]:
    # Folded standing wing has a thick mantle and layered scalloped remiges.
    globe('MotherWing'+S,'goose_white',(s*.024,-.032,-.070),(.046,.097,.187),.048,n=36,v=25)
    for j in range(6):
        f=j/5
        feather('MotherWing'+S,'goose_grey',(s*.040,.023-.017*j,-.048-.020*j),(s*(.055+.010*sin(pi*f)),-.095-.018*sin(pi*f),-.207-.078*f),.034,.008)
    for j in range(4):
        feather('MotherWing'+S,'goose_white',(s*.042,.047-.017*j,-.026-.036*j),(s*.051,-.028-.02*j,-.163-.033*j),.033,.003)
    cord('MotherFoot'+S,'beak',[(0,.014,-.007),(0,.064,-.009),(0,.126,-.014)],.014,12,3)
    webfoot('MotherFoot'+S)
# Flying flock uses one handsome lightweight geometry rig, cloned seven times
# in Godot. Wings are sculpted tapered airfoils with individual remiges.
section_z('FlightBody','goose_white',[(-.235,.005,.005,0,0),(-.172,.066,.055,0,0),(-.05,.106,.081,0,0),(.102,.086,.068,0,.004),(.160,.038,.04,0,.011),(.190,.006,.006,0,.012)],30,20)
cord('FlightBody','goose_grey',[(0,.007,.114),(0,.016,.219),(0,.021,.315),(0,.018,.382)], [.048,.033,.028,.036],18,5)
globe('FlightBody','goose_white',(0,.017,.392),(.041,.040,.057),n=24,v=16)
section_z('FlightBody','beak',[(.423,.021,.014,0,.009),(.46,.016,.010,0,.009),(.481,.003,.003,0,.009)],18,12)
for s in [-1,1]:
    globe('FlightBody','eye',(s*.031,.027,.428),(.007,.009,.007),n=12,v=8)
for s in [-1,1]:
    feather('FlightBody','goose_grey',(s*.022,0,-.145),(s*.065,-.005,-.258),.037)
for S,s in [('L',-1),('R',1)]:
    # smooth inner wing cross-sections broad then narrowing
    path=[(0,0,0),(s*.095,.014,-.017),(s*.223,.019,-.049),(s*.294,.016,-.089)]
    cord('FlightWing'+S,'goose_white',path,[.046,.057,.060,.038],14,4)
    for j in range(5):
        f=j/4
        feather('FlightWing'+S,'goose_white',(s*.060+s*.19*f,.014,-.006-.043*f),(s*(.100+.198*f),-.012,-.185-.038*f),.045,.007)
    # articulated outer wing with slotted primary feathers at tips
    cord('FlightTip'+S,'goose_grey',[(0,0,0),(s*.10,.005,-.028),(s*.195,.009,-.068)],[.035,.037,.010],13,5)
    for j in range(4):
        f=j/3
        feather('FlightTip'+S,'goose_grey',(s*.016+s*.10*f,0,-.006-.025*f),(s*(.140+.078*f),-.012,-.155-.015*f),.035,.007)
# Distant jackdaws are authored separately at low poly, slate silhouette.
section_z('CrowBody','crow',[(-.135,.009,.009,0,0),(-.098,.055,.045,0,0),(.025,.062,.048,0,0),(.09,.043,.043,0,.004),(.141,.007,.009,0,.009)],23,18)
globe('CrowBody','crow',(0,.005,.130),(.036,.039,.045),n=19,v=13)
section_z('CrowBody','crow_beak',[(.156,.018,.012,0,0),(.195,.011,.010,0,0),(.219,.002,.003,0,0)],15,10)
for S,s in [('L',-1),('R',1)]:
    cord('CrowWing'+S,'crow',[(0,0,0),(s*.102,.009,.001),(s*.202,.016,-.038)],[.039,.049,.016],12,4)
    for i in range(5):
        f=i/4; feather('CrowWing'+S,'crow', (s*.05+s*.10*f,.006,-.015),(s*.135+s*.11*f,-.006,-.140+.087*f),.032)

# Slightly broaden the delicate lantern glass and cage around the fixed
# central light anchor; attachment to the crook and world-light anchor intact.
for (node,mt),chunks in list(data.items()):
    if node!='LanternSwing':continue
    updated=[]
    for p,n,u,c,f in chunks:
        q=p.copy();q[:,0]*=1.52;q[:,2]*=1.52;q[:,1]=-.086+(q[:,1]+.086)*1.06
        nn=n/np.array((1.52,1.06,1.52),dtype='f4')
        nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
        updated.append((q,nn,u,c,f))
    data[(node,mt)]=updated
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
keys={k:(tex(k+'Color'),tex(k+'Normal')) for k in ('wool','felt','feather','leather','skin')}
defs={
'cream':('wool','f4d9b0',0,.88),'cream_fur':('wool','fff0ce',0,.91),'coat_trim':('wool','be7752',0,.83),'scarlet':('felt','e23d41',0,.90),'hat_band':('wool','a52835',0,.86),'tights':('wool','425f89',0,.88),'boot':('leather','a73938',.02,.70),'boot_dark':('leather','602938',0,.76),'bag':('leather','9f694b',.02,.80),'bag_flap':('leather','ac7952',0,.79),'skin':('skin','ffcfaa',0,.91),'blush':('skin','e99b87',0,.96),'smile':(None,'a64f56',0,.93),'hair':('felt','543831',0,.86),'hair_high':('felt','79513b',0,.85),'eye':(None,'382b37',0,.43),'lash':(None,'50363b',0,.80),'catch':(None,'ffefcf',0,.48),'button':(None,'b88849',.55,.49),'thread':('wool','ffe0bf',0,.86),'steel':(None,'cdd9de',.73,.34),'pole':('leather','795334',0,.86),'bronze':(None,'89604d',.60,.50),'amber':(None,'ffaf5d',.03,.38),
'gos_down':('feather','f8c97a',0,.93),'down_shadow':('feather','e3ad5d',0,.93),'gos_cheek':('feather','eeb47d',0,.97),'beak':('leather','f29b55',0,.73),'beak_dark':(None,'a75f49',0,.80),
'fox_rust':('feather','e47340',0,.86),'fox_white':('feather','f3e3cf',0,.91),'fox_dark':('feather','4d393c',0,.90),'fox_ear':('felt','c58376',0,.95),
'goose_white':('feather','efe9e4',0,.89),'goose_grey':('feather','847b89',0,.88),'goose_cheek':('feather','d69f8c',0,.94),'crow':('feather','394454',0,.90),'crow_beak':(None,'454457',0,.83)}
for name,(t,col,metal,rough) in defs.items():
    pbr={'baseColorFactor':[*lin(col),1.],'metallicFactor':metal,'roughnessFactor':rough}
    mat={'name':name,'pbrMetallicRoughness':pbr,'doubleSided':True}
    if t:pbr['baseColorTexture']={'index':keys[t][0]};mat['normalTexture']={'index':keys[t][1],'scale':.36 if t!='skin' else .10}
    if name=='amber':mat['emissiveFactor']=[.95,.48,.13]
    materials.append(mat)
matids={k:i for i,k in enumerate(defs)}
tree={}
def joint(name,parent=None,xyz=(0,0,0)):
    item={'name':name,'translation':[float(v) for v in xyz]};nodes.append(item);idx=len(nodes)-1;tree[name]=idx
    if parent is not None:nodes[tree[parent]].setdefault('children',[]).append(idx)
joint('CastRoot')
joint('Girl','CastRoot');joint('GirlBody','Girl',(0,.431,0));joint('GirlHead','GirlBody',(0,.390,0))
for i,s in enumerate([-1,1]):
    x=s*.063;y=.139+.003*s;z=face_z(x,y)+.005
    joint('GirlEye'+str(i),'GirlHead',(x,y,z));joint('GirlLid'+str(i),'GirlHead',(x,y,z+.004))
for S,s in [('L',-1),('R',1)]:
    joint('Arm'+S,'GirlBody',(s*.145,.278,.006))
    joint('Thigh'+S,'Girl',(s*.092,.408,0));joint('Shin'+S,'Girl',(s*.092,.220,.02));joint('Boot'+S,'Girl',(s*.093,0,.02))
    joint('Braid'+S,'GirlHead',(s*.134,.132,-.012))
joint('Scarf0','GirlBody',(.052,.358,-.073));joint('Scarf1','Scarf0',(.003,-.020,-.106));joint('Scarf2','Scarf1',(.003,-.020,-.106))
joint('LanternSwing','ArmL',(-.224,.274,.289));joint('LanternAnchor','LanternSwing',(0,-.086,0))
joint('Gosling','CastRoot');joint('GosBody','Gosling');joint('GosHead','GosBody',(0,.226,.043))
for S,s in [('L',-1),('R',1)]:
    joint('GosWing'+S,'GosBody',(s*.090,.174,-.011));joint('GosFoot'+S,'Gosling',(s*.044,0,.021))
joint('Fox','CastRoot');joint('FoxBody','Fox');joint('FoxHead','FoxBody',(0,.312,.133));joint('FoxTail','FoxBody',(0,.138,-.186))
for S,s in [('L',-1),('R',1)]:
    joint('FoxFore'+S,'Fox',(s*.062,.167,.133));joint('FoxHind'+S,'Fox',(s*.080,.171,-.116));joint('FoxEar'+S,'FoxHead',(s*.077,.074,-.033))
joint('Mother','CastRoot');joint('MotherBody','Mother');joint('MotherNeck','MotherBody',(0,.288,.174))
for S,s in [('L',-1),('R',1)]:
    joint('MotherWing'+S,'MotherBody',(s*.135,.318,.066));joint('MotherFoot'+S,'Mother',(s*.078,0,.038))
joint('FlightPrototype','CastRoot');joint('FlightBody','FlightPrototype')
for S,s in [('L',-1),('R',1)]:
    joint('FlightWing'+S,'FlightBody',(s*.045,0,0));joint('FlightTip'+S,'FlightWing'+S,(s*.265,.016,-.083))
joint('CrowPrototype','CastRoot');joint('CrowBody','CrowPrototype')
for S,s in [('L',-1),('R',1)]:
    joint('CrowWing'+S,'CrowBody',(s*.032,0,0))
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
g={'asset':{'version':'2.0','generator':'Original Ice Lantern cast sculpt studio'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':nodes,'meshes':meshes,'materials':materials,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4)
binary=struct.pack('<4sII',b'glTF',2,28+len(j)+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
if '--verify-rebuild' in sys.argv:
    assert (W/'Cast.glb').read_bytes()==binary
    print('PASS Cast.glb reproducible byte-for-byte')
else:(W/'Cast.glb').write_bytes(binary)
print(json.dumps({'asset':'Cast.glb','vertices':verts,'triangles':tris,'geometry_groups':len(meshes),'articulation_nodes':len(nodes),'materials':len(materials),'primitive_batches':len(data),'embedded_original_textures':len(images),'bytes':len(binary)}))
