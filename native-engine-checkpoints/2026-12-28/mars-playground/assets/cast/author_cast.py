"""Mars Playground / original soft toy space-child cast.
+Y up, +Z forward, roots follow genuine play apparatus externally.
All geometry and texture maps made from scratch with Python/NumPy.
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

# GIRL from Earth: tailored, soft padded red/cream space suit; seat is y=0.
# Body is a continuous garment sculpt, not a stack of simple spheres.
def suit_detail(a,y,x,z,cx,cz,rx,rz):
    f=clamp((y+.08)/.60)
    wrinkle=.0045*sin(4*a+f*6)*sin(pi*f)+.0030*sin(9*a-2*y)*sin(pi*f)**2
    # A deliberate curved central quilt seam and slightly asymmetric hem.
    fold= -.008*ga(x,y,-.048,.16,.023,.22)*max(0,cos(a))
    return x+sin(a)*wrinkle,y+.004*sin(3*a)*sin(f*pi),z+cos(a)*wrinkle+fold
torso=[(-.096,.010,.014,0,.002),(-.077,.161,.129,0,.011),(-.025,.218,.170,0,.026),(.060,.222,.169,0,.023),(.152,.201,.154,0,.012),(.269,.208,.163,0,0),(.375,.230,.171,0,-.002),(.438,.205,.151,0,-.006),(.500,.152,.117,0,-.006),(.552,.115,.097,0,-.004),(.579,.008,.01,0,0)]
volume('GirlBody','suit_ivory',torso,60,44,suit_detail,(1.2,1.1))
def suit_pos(a,y):
    rx,rz,cx,cz=tab(torso,y);return suit_detail(a,y,cx+rx*sin(a),cz+rz*cos(a),cx,cz,rx,rz)
# Flexible shoulder and body ring seams, red wool piping and tiny stitched
# trims. Suit chest includes a soft rectangular life-support readout.
for y0,mat,rr in [(.022,'suit_red',.011),(.516,'suit_trim',.010)]:
    pts=[suit_pos(i*TAU/64,y0) for i in range(65)]
    tube('GirlBody',mat,pts,rr,9,cap=False)
cord('GirlBody','suit_trim',[(.013,-.045,.153),(.013,.05,.192),(.015,.14,.164),(.017,.27,.166),(.018,.405,.171),(.00,.509,.126)],.0050,8,5)
# bevel panel is a rounded rectangle, not a menacing mechanical grille.
panel=[(.157,.009,.009,0,.289),(.162,.079,.063,0,.289),(.175,.096,.070,0,.291),(.197,.093,.067,0,.290),(.210,.077,.054,0,.290),(.215,.012,.012,0,.290)]
def rounded_panel(a,x,y,z):
    return (math.copysign(abs(x)**.86*.68,x),.29+math.copysign(abs(y-.29)**.77*.50,y-.29),z)
section_z('GirlBody','suit_panel',panel,36,24,rounded_panel)
globe('GirlBody','nav_green',(.036,.326,.214),(.016,.013,.008),n=18,v=12)
globe('GirlBody','nav_red',(-.039,.326,.213),(.015,.013,.008),n=18,v=12)
for k in range(3):cord('GirlBody','warm_cream',[(-.045,.271+.012*k,.212),(.046,.271+.012*k,.213)],.0025,6,2)
# Backpack molded soft-cornered, shoulder harness and a miniature friendly
# beacon mast. All details communicate life support, not a weapon.
bp=[(-.285,.014,.025,0,.268),(-.271,.132,.159,0,.267),(-.236,.162,.186,0,.264),(-.179,.160,.176,0,.266),(-.149,.103,.132,0,.267),(-.133,.011,.012,0,.269)]
def ppack(a,x,y,z):
    return (math.copysign(abs(x)**.83*.75,x),.267+math.copysign(abs(y-.267)**.86*.82,y-.267),z)
section_z('GirlBody','pack',bp,42,32,ppack)
for s in [-1,1]:
    cord('GirlBody','suit_trim',[(s*.140,.386,.128),(s*.154,.431,.071),(s*.161,.427,-.060),(s*.142,.401,-.184),(s*.122,.316,-.240)],.018,10,6)
    globe('GirlBody','suit_red',(s*.135,.317,-.262),(.025,.039,.006),n=20,v=12)
cord('GirlBody','metal_soft',[(.112,.382,-.268),(.121,.516,-.285),(.129,.680,-.294),(.143,.763,-.293)], [.009,.009,.006,.0048],12,5)
globe('GirlBody','nav_red',(.143,.780,-.293),(.033,.038,.032),.012,n=28,v=18)
# Soft almond head shape; sculpt cheeks, nose and brow into continuous face.
hr=[(-.188,.009,.012,0,.020),(-.174,.055,.054,0,.032),(-.123,.116,.106,0,.020),(-.060,.167,.144,0,.010),(.018,.188,.172,0,.002),(.088,.192,.179,0,-.006),(.158,.174,.161,0,-.011),(.219,.137,.137,0,-.015),(.262,.077,.087,0,-.019),(.280,.010,.013,0,-.020)]
def face(a,y,x,z,cx,cz,rx,rz):
    f=max(0,cos(a))**1.4
    cheek=.021*(ga(x,y,.105,-.028,.059,.064)+ga(x,y,-.105,-.028,.059,.064))
    nose=.034*ga(x,y,0,.004,.038,.031)+.011*ga(x,y,0,.048,.026,.041)
    sockets=-.014*(ga(x,y,.076,.065,.043,.035)+ga(x,y,-.076,.065,.043,.035))
    chin=.013*ga(x,y,0,-.128,.067,.035)
    return (x,y,z+f*(cheek+nose+sockets+chin))
def face_z(x,y):
    rx,rz,cx,cz=tab(hr,y);a=asin(clamp(x/max(.008,rx),-.999,.999))
    return face(a,y,x,cz+rz*cos(a),cx,cz,rx,rz)[2]
volume('GirlHead','skin',hr,72,54,face)
girl_eyes=[]
for i,s in enumerate([-1,1]):
    x=s*.077;y=.063+.002*s;z=face_z(x,y)+.005;girl_eyes.append((x,y,z))
    globe('GirlEye'+str(i),'eye',(0,0,0),(.026,.038,.015),.012,n=29,v=20)
    globe('GirlEye'+str(i),'catch',(-.006,.013,.014),(.007,.007,.005),n=15,v=10)
    cord('GirlLid'+str(i),'hair',[(-.027,.002,.003),(-.013,-.005,.012),(0,-.008,.015),(.014,-.005,.011),(.027,.001,.004)],.0032,7,4)
    xx=s*.119;yy=-.035;z0=face_z(xx,yy)
    globe('GirlHead','skin_blush',(xx,yy,z0+.001),(.035,.017,.0045),.025,n=24,v=14)
    cord('GirlHead','hair',[(x-.029,y+.054,face_z(x-.029,y+.054)+.001),(x,y+.059,face_z(x,y+.059)+.005),(x+.028,y+.049,face_z(x+.028,y+.049)+.002)],.0042,8,4)
    globe('GirlHead','skin',(s*.177,-.012,-.014),(.022,.038,.025),n=25,v=16)
# Separate worried vs warm smiling curves; gentle morph through visibility.
for node,sg in [('GirlSmile',1),('GirlSad',-1)]:
    pts=[]
    for i in range(25):
        x=mix(-.040,.040,i/24);yy=-.094+sg*.012*((x/.04)**2-1)
        pts.append((x,yy,face_z(x,yy)+.0038))
    tube(node,'lips',pts,[.002+.0034*sin(pi*i/24) for i in range(25)],7)
# Continuous swept brunette hair cap and fringe. Little tied bun echoes
# the original astronaut's top tuft but is modelled as layered real hair.
def hairp(u,v):
    a=(u-.5)*TAU;front=max(0,cos(a))
    low=-.015 if cos(a)<-.1 else .166+.028*sin(a*2.1)+.022*cos(a*4.1)
    y=mix(low,.283,v);rx,rz,cx,cz=tab(hr,min(y,.278))
    k=1.037+.018*(1-v)
    if y>.278:k=max(.04,(.287-y)/.009)
    return (cx+rx*k*sin(a),y+.006,cz+rz*k*cos(a)-.010)
grid('GirlHead','hair',hairp,64,34,uvscale=(1.2,1))
for i in range(5):
    x=mix(-.125,.119,i/4);pts=[(x+.015,.232,face_z(x+.015,.232)+.018),(x+.005,.194,face_z(x+.005,.194)+.016),(x-.022,.156+.017*abs(x),face_z(x-.022,.156+.017*abs(x))+.012)]
    cord('GirlHead','hair_high',pts,.010,9,4)
globe('GirlHead','hair',(.044,.271,-.064),(.060,.085,.052),.035,rot=-.19,n=37,v=24)
cord('GirlHead','suit_red',[(.010,.261,-.071),(.045,.260,-.111),(.081,.267,-.070),(.043,.270,-.026),(.010,.261,-.071)],.007,8,2)
# Real rounded helmet glass on a collar, not an opaque ball. Its base bevel
# and two latch pods follow the helmet shell without blocking front eye view.
def helmetpoint(u,v):
    a=(u-.5)*TAU;l=mix(-.75,pi/2,v)
    return (.350*cos(l)*sin(a),.355*sin(l),.012+.341*cos(l)*cos(a))
grid('HelmetGlass','glass',helmetpoint,72,38,uvscale=(1,1))
for yshift,r,mat in [(0,.028,'metal_soft'),(.024,.016,'suit_ivory')]:
    pts=[(x,y+yshift,z) for x,y,z in [helmetpoint(i/80,0) for i in range(81)]]
    tube('HelmetFrame',mat,pts,r,12,cap=False)
# Rear unobtrusive spine only; small side circular hinge accent.
for s in [-1,1]:
    globe('HelmetFrame','metal_soft',(s*.333,-.088,.012),(.029,.055,.057),.015,n=31,v=23)
    globe('HelmetFrame','suit_red',(s*.356,-.088,.014),(.012,.032,.031),.01,n=23,v=16)
# Shoulders through arms use joint-local straight articulated sections, 
# inflated folds on flexible sleeves, a mitten glove around the true chain.
for S,s in [('L',-1),('R',1)]:
    upper=[(0,.035,.036,0,0),(.014,.068,.066,0,.002),(.064,.075,.065,0,.008),(.128,.065,.060,0,.005),(.185,.055,.054,0,0),(.213,.030,.030,0,0)]
    lower=[(0,.029,.029,0,0),(.016,.054,.053,0,0),(.060,.069,.060,0,.001),(.129,.060,.056,0,0),(.177,.052,.050,0,0),(.205,.029,.029,0,0)]
    volume('GirlUpper'+S,'suit_ivory',upper,32,24)
    volume('GirlLower'+S,'suit_ivory',lower,32,24)
    for node,y,rx,rz in [('GirlUpper'+S,.031,.071,.062),('GirlLower'+S,.172,.057,.054)]:
        pts=[(rx*sin(i*TAU/32),y,rz*cos(i*TAU/32)) for i in range(33)]
        tube(node,'suit_red',pts,.009,7,cap=False)
    # Grasp centre is exactly the chain point. The C-shaped padded glove
    # leaves space in its middle for the actual hanging chain.
    pts=[]
    for j in range(31):
        a=mix(-.57,TAU-.84,j/30);pts.append((.035*sin(a),.004*sin(a*2),.034*cos(a)))
    tube('GirlHand'+S,'suit_red',pts,[.024+.005*sin(pi*j/30) for j in range(31)],16,cap=True)
    globe('GirlHand'+S,'suit_red',(s*.042,-.011,-.010),(.028,.043,.039),.023,n=28,v=19)
    globe('GirlHand'+S,'suit_trim',(s*.053,-.020,.008),(.009,.018,.024),n=18,v=13)
    # Seated legs, thighs meet the seat edge and calves hang below. 
    cord('GirlLeg'+S,'suit_ivory',[(0,0,0),(s*.012,.027,.098),(0,.010,.191),(s*.009,-.075,.249),(s*.008,-.174,.271),(0,-.283,.284)], [.088,.091,.084,.079,.073,.066],24,7)
    pts=[(.076*sin(i*TAU/38),-.239,.284+.076*cos(i*TAU/38)) for i in range(39)]
    tube('GirlLeg'+S,'suit_red',pts,.012,9,cap=False)
    # Soft toe box and a real broad layered boot sole; no foot/seat overlap.
    rows=[(.182,.009,.009,0,-.291),(.202,.060,.059,0,-.290),(.249,.076,.068,0,-.286),(.298,.080,.066,0,-.298),(.353,.079,.056,0,-.311),(.409,.065,.039,0,-.321),(.447,.017,.012,0,-.324)]
    section_z('GirlLeg'+S,'boot',rows,42,28)
    section_z('GirlLeg'+S,'sole',[(.197,.005,.004,0,-.340),(.217,.068,.011,0,-.342),(.283,.082,.014,0,-.344),(.366,.075,.013,0,-.348),(.435,.038,.009,0,-.341),(.447,.005,.002,0,-.337)],30,14)

# THE THREE FRIENDS: sculpted plum, bean and soft round mint buddy.
# Anatomy and call-outs derive from the user's local story only.
profile={
'Mint':[(-.005,.004,.007,0,.003),(.012,.118,.116,0,.001),(.058,.202,.176,0,.002),(.151,.257,.217,0,.003),(.264,.273,.244,0,.004),(.375,.264,.241,0,.005),(.462,.230,.210,0,.003),(.543,.169,.158,0,-.002),(.610,.105,.107,0,-.006),(.651,.009,.011,0,-.005)],
'Bean':[(-.004,.005,.007,0,.004),(.013,.113,.109,0,.003),(.071,.190,.174,0,.003),(.164,.225,.211,0,.004),(.273,.232,.219,0,.004),(.361,.212,.205,0,.001),(.439,.163,.169,0,-.003),(.490,.108,.114,0,-.006),(.523,.010,.012,0,-.003)],
'Grape':[(-.004,.003,.005,0,.003),(.012,.091,.095,0,.002),(.052,.163,.153,0,.002),(.149,.202,.192,0,.002),(.282,.214,.204,0,.004),(.403,.219,.206,0,.005),(.517,.192,.185,0,.002),(.600,.153,.157,0,-.002),(.664,.101,.100,0,-.003),(.700,.007,.008,0,-.003)]}
style={
'Mint':('mint','mint_pale','mint_dark','mint_blush',.201,.165,.230,.094,.071,.082),
'Bean':('bean','bean_pale','bean_dark','bean_blush',.159,.148,.132,0,.126,.122),
'Grape':('grape','grape_pale','grape_dark','grape_blush',.175,.151,.212,.091,.078,.087)}
def body_shape(kind,a,y,x,z,cx,cz,rx,rz):
    k=math.sin(a)**2
    base=.0035*sin(3*a+5*y)*sin(pi*clamp(y/profile[kind][-1][0]))
    return x+sin(a)*base,y,z+cos(a)*base
def fz(kind,x,y):
    rx,rz,cx,cz=tab(profile[kind],y);a=asin(clamp(x/max(.006,rx),-.999,.999))
    return body_shape(kind,a,y,x,cz+rz*cos(a),cx,cz,rx,rz)[2]
eye_positions={}
for kind in ['Mint','Bean','Grape']:
    col,pale,dark,blush,bw,bh,cy,eye_spacing,ew,eh=style[kind]
    volume(kind+'Body',col,profile[kind],64,48,lambda a,y,x,z,cx,cz,rx,rz:body_shape(kind,a,y,x,z,cx,cz,rx,rz))
    # Conforming light belly patch without a marble stacked in front.
    def patch(u,v):
        a=(u-.5)*TAU;r=v;x=bw*.91*sin(a)*r;y=cy+bh*cos(a)*r
        return (x,y,fz(kind,x,y)+.0019+.003*(1-r*r))
    grid(kind+'Body',pale,patch,54,22)
    eye_positions[kind]=[]
    n_eye=1 if kind=='Bean' else 2
    eye_y=.343 if kind=='Bean' else (.455 if kind=='Grape' else .407)
    for i in range(n_eye):
        x=0 if n_eye==1 else (-eye_spacing if i==0 else eye_spacing)
        z=fz(kind,x,eye_y)+.007
        eye_positions[kind].append((x,eye_y,z))
        # Sculpture's oval corneal white and pupil on an independent joint.
        globe(kind+'Eye'+str(i),'eye_white',(0,0,0),(ew,eh,.040 if kind=='Bean' else .030),.009,n=38,v=27)
        if kind=='Bean':
            globe(kind+'Pupil'+str(i),'iris_amber',(0,0,.033),(.073,.079,.022),.01,n=31,v=24)
            globe(kind+'Pupil'+str(i),'eye_dark',(0,-.002,.050),(.049,.058,.012),n=30,v=22)
            globe(kind+'Pupil'+str(i),'catch',(-.022,.027,.061),(.018,.018,.006),n=17,v=12)
        else:
            globe(kind+'Pupil'+str(i),'eye_dark',(0,-.001,.024),(.042,.053,.019),.01,n=30,v=22)
            globe(kind+'Pupil'+str(i),'catch',(-.013,.017,.039),(.011,.011,.004),n=16,v=11)
        # Thicker soft upper/lower palpebral crease appears on blink.
        lidpts=[]
        for j in range(21):
            dx=mix(-ew*.84,ew*.84,j/20);dy=-eh*.13*sin(pi*j/20)
            lidpts.append((dx,dy,.021+.008*sin(pi*j/20)))
        tube(kind+'Lid'+str(i),dark,lidpts,.0047 if kind=='Bean' else .0032,8)
    # Little smiling mouth rests on actual contour, sweet lip nip and dimples.
    yy=.195 if kind=='Bean' else (.329 if kind=='Grape' else .272)
    width=.052 if kind=='Bean' else .043
    pts=[]
    for j in range(31):
        x=mix(-width,width,j/30);y=yy+.012*((x/width)**2-1)
        pts.append((x,y,fz(kind,x,y)+.0036))
    tube(kind+'Smile' if kind=='Grape' else kind+'Body',dark,pts,[.0035+.004*sin(pi*j/30) for j in range(31)],8)
    # Grape arrives worried and then relaxes into a smile after taking the
    # warm toy. The two local palate curves follow the same true body contour.
    if kind=='Grape':
        worried=[(mix(-.036,.036,j/30),yy-.006-.010*((mix(-.036,.036,j/30)/.036)**2-1)) for j in range(31)]
        tube('GrapeWorry',dark,[(x,y,fz(kind,x,y)+.0048) for x,y in worried],[.0032+.0029*sin(pi*j/30) for j in range(31)],8)
    for s in [-1,1]:
        xx=s*(.125 if kind=='Bean' else .145);yy0=yy+.042
        globe(kind+'Body',blush,(xx,yy0,fz(kind,xx,yy0)+.001),(.026,.013,.004),n=23,v=15)
    # Short plush limbs, model local +Y so they reach actual grip targets.
    for S,s in [('L',-1),('R',1)]:
        arm_len=.17 if kind=='Mint' else (.142 if kind=='Bean' else .165)
        arm=[(-.012,.010,.012,0,0),(.00,.043,.040,0,0),(.048,.050,.045,0,.004),(.093,.046,.041,0,.003),(arm_len-.032,.034,.034,0,0),(arm_len-.006,.037,.033,0,0),(arm_len+.022,.007,.007,0,0)]
        volume(kind+'Arm'+S,col,arm,26,20)
        # tiny toe pads on friend feet, roots on the genuine surface.
        ft=[(-.063,.005,.005,0,.044),(-.052,.056,.031,0,.036),(-.010,.071,.040,0,.041),(.041,.072,.034,0,.036),(.089,.049,.025,0,.029),(.116,.012,.009,0,.024)]
        sc=1.0 if kind=='Mint' else .88
        section_z(kind+'Foot'+S,dark,[(z*sc,rx*sc,ry*sc,cx,cy*sc) for z,rx,ry,cx,cy in ft],34,23)
        for j in range(2):
            globe(kind+'Foot'+S,col,((-1+j*2)*.020*sc,.036*sc,.068*sc),(.014,.012,.014),n=17,v=12)
# Mint's springy antennae with amber balls, and Bean's tiny ivory curved
# horns firmly distinct from weapon-shaped projections (soft toy horns).
for S,s in [('L',-1),('R',1)]:
    cord('MintEar'+S,'mint',[(0,0,0),(s*.017,.083,.0),(s*.046,.161,.013),(s*.063,.211,.026)], [.025,.022,.019,.015],18,6)
    globe('MintEar'+S,'nav_gold',(s*.067,.217,.028),(.040,.043,.038),.015,n=31,v=22)
    cord('BeanEar'+S,'warm_cream',[(0,0,0),(s*.014,.035,-.001),(s*.028,.074,-.009),(s*.034,.105,-.016)],[.037,.031,.022,.003],20,7)
# Grape's long folded soft ears are joint-local and visibly expressive.
for S,s in [('L',-1),('R',1)]:
    pp=[(0,0,0),(s*.030,.084,-.008),(s*.099,.154,-.009),(s*.157,.127,.007),(s*.193,.051,.017),(s*.202,-.045,.029),(s*.192,-.123,.036)]
    rr=[.048,.057,.065,.064,.059,.045,.006]
    cord('GrapeEar'+S,'grape',pp,rr,28,8)
    # Inner pale lavender highlights along inside of each curled ear.
    pp2=[(x,y,z+.041*sin(pi*i/6)) for i,(x,y,z) in enumerate(pp)]
    cord('GrapeEar'+S,'grape_pale',pp2,[.012,.023,.031,.033,.027,.015,.001],16,6)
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
'suit_ivory':('cloth','ddd7c8',0,.93),'suit_red':('cloth','d85b49',0,.89),'suit_trim':('rubber','c2af95',.03,.86),'suit_panel':('rubber','91a6bc',.12,.62),'pack':('cloth','d2c0a3',.02,.89),'metal_soft':('metal','acbac0',.25,.65),'boot':('rubber','c5ab92',.04,.73),'sole':('rubber','82766e',.03,.84),
'warm_cream':('ceramic','fff0cf',.02,.83),'skin':('ceramic','f4c4a5',0,.91),'skin_blush':('ceramic','e7a089',0,.86),'lips':(None,'a85356',0,.75),'hair':('fur','644131',0,.90),'hair_high':('fur','80523a',0,.90),'eye':(None,'322731',0,.57),'catch':(None,'f6eddf',0,.65),'glass':(None,'b9d7e9',0,.86),
'nav_red':(None,'e9694c',.06,.43),'nav_green':(None,'8bcfaa',.05,.43),'nav_gold':(None,'ffd88a',.04,.46),
'mint':('rubber','66cbbb',0,.86),'mint_pale':('rubber','c7ecd7',0,.90),'mint_dark':('rubber','338f83',0,.88),'mint_blush':('rubber','f0b9a4',0,.82),'bean':('rubber','edb14d',0,.89),'bean_pale':('rubber','ffe6a5',0,.82),'bean_dark':('rubber','a8662e',0,.79),'bean_blush':('rubber','ed9d73',0,.86),'grape':('rubber','b78be4',0,.89),'grape_pale':('rubber','e6d5ef',0,.92),'grape_dark':('rubber','724e91',0,.92),'grape_blush':('rubber','ec9eb8',0,.83),'eye_white':(None,'f9f1e2',0,.81),'eye_dark':(None,'302632',0,.55),'iris_amber':(None,'a06f3b',0,.64)}
for name,(t,col,metal,rough) in defs.items():
    pbr={'baseColorFactor':[*lin(col),1.],'metallicFactor':metal,'roughnessFactor':rough}
    mat={'name':name,'pbrMetallicRoughness':pbr,'doubleSided':True}
    if t:
        pbr['baseColorTexture']={'index':keys[t][0]}
        # Subpixel sparkle on the original blanket normal made the skin and
        # white cloth resemble glitter. Each surface now has a soft amplitude.
        ns={'cloth':.13,'ceramic':.10,'rubber':.14,'fur':.19,'metal':.22}[t]
        mat['normalTexture']={'index':keys[t][1],'scale':ns}
    # Very low embedded bounce colour (linear, not lamp emission). This tiny
    # floor lets shade-side face and eye shapes read while retaining direct light
    # and shadow. It is not an extra light, does not illuminate the world.
    shade_floor={'skin':[.021,.014,.010],'skin_blush':[.016,.009,.008],
        'grape':[.028,.015,.043],'grape_pale':[.025,.020,.033],
        'grape_dark':[.012,.007,.020],'eye_white':[.021,.019,.016],
        'catch':[.026,.022,.017]}
    if name in shade_floor:mat['emissiveFactor']=shade_floor[name]
    if name in ('nav_red','nav_green','nav_gold'):
        mat['emissiveFactor']={'nav_red':[.53,.13,.055],'nav_green':[.13,.39,.24],'nav_gold':[.82,.52,.25]}[name]
    if name=='glass':
        pbr['baseColorFactor']=[*lin('d0e2ed'),.065];mat['alphaMode']='BLEND';mat['doubleSided']=False
    materials.append(mat)
matids={k:i for i,k in enumerate(defs)}
tree={}
def joint(name,parent=None,xyz=(0,0,0)):
    item={'name':name,'translation':[float(v) for v in xyz]};nodes.append(item);idx=len(nodes)-1;tree[name]=idx
    if parent is not None:nodes[tree[parent]].setdefault('children',[]).append(idx)
joint('CastRoot')
joint('Girl','CastRoot');joint('GirlBody','Girl',(0,.10,0));joint('GirlHead','GirlBody',(0,.82,0))
joint('GirlTarget','GirlHead',(0,.06,.12));joint('GirlSmile','GirlHead');joint('GirlSad','GirlHead')
joint('HelmetGlass','GirlBody',(0,.82,0));joint('HelmetFrame','GirlBody',(0,.82,0))
for i,p in enumerate(girl_eyes):
    joint('GirlEye'+str(i),'GirlHead',p);joint('GirlLid'+str(i),'GirlHead',(p[0],p[1],p[2]+.004))
for S,s in [('L',-1),('R',1)]:
    joint('GirlUpper'+S,'Girl',(s*.20,.46,0))
    joint('GirlLower'+S,'Girl',(s*.24,.56,.10))
    joint('GirlHand'+S,'Girl',(s*.25,.63,0))
    joint('GirlLeg'+S,'Girl',(s*.107,.094,.071))
for base,kind in [('Yuanyuan','Mint'),('Doudou','Bean'),('Grape','Grape')]:
    joint(base,'CastRoot');joint(kind+'Body',base)
    if kind=='Grape':
        joint('GrapeSmile','GrapeBody');joint('GrapeWorry','GrapeBody')
    colon=style[kind]
    eye_y=.343 if kind=='Bean' else (.455 if kind=='Grape' else .407)
    joint(kind+'Target',kind+'Body',(0,eye_y+.012,fz(kind,0,eye_y)+.025))
    for i,p in enumerate(eye_positions[kind]):
        joint(kind+'Eye'+str(i),kind+'Body',p)
        joint(kind+'Pupil'+str(i),kind+'Eye'+str(i))
        joint(kind+'Lid'+str(i),kind+'Body',(p[0],p[1],p[2]+.009))
    for S,s in [('L',-1),('R',1)]:
        shoulder_x=.251 if kind=='Mint' else (.213 if kind=='Bean' else .201)
        y=.255 if kind!='Grape' else .288
        joint(kind+'Arm'+S,base,(s*shoulder_x,y,.032))
        joint(kind+'Foot'+S,base,(s*(.104 if kind=='Mint' else .090),0,.026))
        if kind=='Mint':joint(kind+'Ear'+S,kind+'Body',(s*.103,.588,-.005))
        elif kind=='Bean':joint(kind+'Ear'+S,kind+'Body',(s*.108,.469,-.007))
        else:joint(kind+'Ear'+S,kind+'Body',(s*.113,.626,-.011))
joint('GiftMount','GrapeBody',(0,.075,.310))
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
g={'asset':{'version':'2.0','generator':'Original Mars Playground cast sculpt studio'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':nodes,'meshes':meshes,'materials':materials,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4)
binary=struct.pack('<4sII',b'glTF',2,28+len(j)+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
if '--verify-rebuild' in sys.argv:
    assert (W/'Cast.glb').read_bytes()==binary
    print('PASS Cast.glb reproducible byte-for-byte')
else:(W/'Cast.glb').write_bytes(binary)
print(json.dumps({'asset':'Cast.glb','vertices':verts,'triangles':tris,'geometry_groups':len(meshes),'articulation_nodes':len(nodes),'materials':len(materials),'primitive_batches':len(data),'embedded_original_textures':len(images),'bytes':len(binary)}))