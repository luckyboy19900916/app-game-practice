"""The Keeper of Soundings / original, independently authored, Y-up sculpt.
Builds a portable glTF 2 GLB using Python and numpy. Reads only the previous
project's original mineral/oak/bronze PNGs, embeds all pixels, and writes here.
Editable mesh groups are joint-local. No downloads, importer cache or addons.
Coordinates: +Y up, +Z towards the audience, metres.
"""
import json, struct, pathlib, math, collections, sys
import numpy as np
from math import sin,cos,pi,exp,sqrt,atan2,asin
W=pathlib.Path(__file__).resolve().parent
# Round 2 original art-directed PBR maps, deterministic procedural textures.
# All material maps can be reconstructed in memory with numpy, no other asset or
# dependency. The broad patches are asymmetrical and the fractures interrupted.
import zlib,binascii
N=768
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
def stone_tex(seed,chalk=False):
    # Hand-carved tidal granite: wet pockets, coarse asymmetric mineral
    # boundaries, sparse interrupted cracks and tiny grain. No striped weave.
    u=X+.11*(noise(X,Y,5,5,seed)-.5)+.019*noise(X,Y,16,17,seed+9)
    v=Y+.10*(noise(X,Y,4,5,seed+1)-.5)+.017*noise(X,Y,21,20,seed+3)
    base=field(u,v,seed+10);broad=noise(u,v,5,6,seed+20)
    med=noise(u,v,22,24,seed+28);grain=noise(u,v,87,93,seed+81)
    stratum=u*.68-v*.45+.33*noise(u,v,4,6,seed+40)+.11*noise(u,v,10,7,seed+43)
    veins=np.exp(-((np.mod(stratum+8.,1.)-.58)/.012)**2)*ease(.40,.78,noise(u,v,6,5,seed+35))
    veins+=.66*np.exp(-((np.mod(u*.44+v*.73+.28*noise(u,v,4,3,seed+51)+8,1)-.22)/.007)**2)*ease(.47,.80,noise(u,v,8,6,seed+56))
    weather=ease(.34,.70,base*.72+med*.28)
    salt=ease(.44,.75,base)*ease(.32,.76,broad)
    damp=ease(.35,.72,1-base)*ease(.29,.76,noise(u,v,6,7,seed+60))
    algae=ease(.46,.80,noise(u,v,5,7,seed+70))*(1-ease(.28,.61,base))*.68
    p=dots(seed+90);fine=noise(u,v,159,148,seed+91)
    dark=rgb((.352,.345,.310) if chalk else (.292,.306,.300))
    pale=rgb((.592,.567,.490) if chalk else (.532,.515,.457))
    out=lerptex(dark,pale,np.clip(.06+.73*weather,0,1))
    out=lerptex(out,rgb((.62,.58,.49)) if chalk else rgb((.51,.48,.40)),salt*.31)
    out=lerptex(out,rgb((.24,.33,.265)),algae*.66)
    out=lerptex(out,rgb((.245,.285,.272)),damp*.37)
    out*=1.-veins[...,None]*.22
    out+=(grain-.5)[...,None]*.050+(fine-.5)[...,None]*.012-p[...,None]*.038
    height=base*.58+med*.14+grain*.060+noise(u,v,35,33,seed+95)*.083-veins*.079-p*.052
    rough=np.clip(.82-.30*damp-.11*algae+.085*weather+.037*(grain-.5),.48,.91)
    return png(out),png(normal(height,48.0)),png(np.stack((np.ones_like(rough),rough,np.zeros_like(rough)+.025),axis=-1))
def oak_tex(seed):
    u=X+.023*noise(X,Y,8,5,seed)+.025*noise(X,Y,4,3,seed+2)
    vg=Y+.018*noise(X,Y,5,8,seed+1)
    grain=noise(u,vg,8,116,seed+10)*.53+noise(u,vg,5,41,seed+11)*.28+noise(u,vg,4,18,seed+12)*.19
    weather=field(u,vg,seed+15);bleach=ease(.34,.68,weather)
    out=lerptex(rgb((.37,.31,.245)),rgb((.60,.55,.46)),bleach*.65+.16)
    out+=.105*(grain-.5)[...,None]
    split=ease(.74,.88,grain)*ease(.34,.74,noise(X,Y,16,18,seed+21))
    out*=1-.28*split[...,None]
    return png(out),png(normal(grain*.31+weather*.23-split*.10,26))
def copper_tex(seed):
    warp=noise(X,Y,7,5,seed)
    cu=field(X+.06*warp,Y-.055*warp,seed+10);old=field(X,Y,seed+17);p=dots(seed+33)
    blue=ease(.35,.71,cu);worn=ease(.49,.72,old)
    out=lerptex(rgb((.402,.324,.235)),rgb((.32,.43,.375)),blue)
    out=lerptex(out,rgb((.52,.49,.39)),worn*.35)
    out+=.015*(noise(X,Y,63,66,seed+42)-.5)[...,None]-.034*p[...,None]
    return png(out),png(normal(cu*.29+old*.12-p*.035,18))
def amber_tex():
    # Internal ribbon of sunset, off-centre and almond shaped. Layered honey
    # crystal, no mechanical circular arrangement and no flat white centre.
    u=(X-.5)*2.;v=(Y-.5)*2.
    cloud=field(X+.06*noise(X,Y,5,4,93),Y,82)
    curve=u+.14-.31*v+.14*sin_wave(v*2.0)
    plume=np.exp(-((curve)/(.34+.17*(1-np.abs(v))))**2-(v*.94-.17)**2*1.25)*(.50+.75*cloud)
    glow_layer=np.exp(-((u+.09+.27*v)/.55)**2-((v+.17)/.47)**2)
    ragged=ease(.40,.77,cloud)*.23
    vein=np.exp(-((u+.47*v-.06-.10*noise(X,Y,9,8,211))/.038)**2)*ease(.29,.67,cloud)*.085
    lumen=np.clip(.07+.53*plume+.21*cloud+.13*glow_layer+ragged+vein,.13,.88)
    col=lerptex(rgb((.30,.100,.025)),rgb((.86,.57,.20)),lumen)
    em=lerptex(rgb((.07,.018,.004)),rgb((.89,.55,.17)),lumen)
    return png(col),png(em)
def sin_wave(v):return np.sin(v)
generated={}
def maps():
    for key,pair in [('stone',stone_tex(123)),('saltstone',stone_tex(177,True)),('oak',oak_tex(237)),('copper',copper_tex(303)),('amber',amber_tex())]:
        generated['SG_'+key+'_BaseColor.png']=pair[0]
        generated['SG_'+key+('_Emission.png' if key=='amber' else '_Normal.png')]=pair[1]
        if len(pair)>2:generated['SG_'+key+'_MetalRough.png']=pair[2]
maps()
def original_image(name):return generated[name]

TAU=2*pi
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
def stonegrain(x,y,z):
    # Broad mineral chunks with restrained angularity, no periodic horizontal
    # ridges. Different spatial directions decorrelate the sculpted erosion.
    n=.025*sin(6.2*x+3.1*y-4.4*z)*sin(3.8*x-5.2*y+3.1*z)+.026*sin(2.7*x+2.15*y-1.8*z)+.009*sin(12.9*x-6.7*y+9.7*z)
    cut=exp(-((.66*x+.56*y-.71*z-.32-.20*sin(2*x+1.9*y))/ .067)**2)
    return n-.024*cut
def colour(x,y,z,m):
    if m not in ('reef','chalk','deep'):
        return (1.,1.,1.,1.)
    strata=sin(2.1*y+3.8*x-1.9*z+.43*sin(3*x+2*z))
    algae=sat((sin(2.11*x+1.7*y+2*z)*cos(1.3*y-1.5*x)-.46)*1.9)
    v=.96+.022*strata+.016*sin(2.1*y-3.75*x+1.8*z)
    return (clamp(v*(1-.10*algae)),clamp(v*(1-.03*algae)),clamp(v*(1-.075*algae)),1.)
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

# The face is ONE carved surface: brows, nasal bridge, cheeks and jaw are in the
# same topology, not eyes attached to a collection of pebbles. Local neck pivot.
headP=[(-.25,.02,.03,-.08),(-.14,.43,.46,-.06),(.04,.66,.65,.04),(.26,.81,.70,.08),(.50,.88,.76,.09),(.77,1.015,.81,.055),(1.02,1.06,.81,.02),(1.32,1.04,.85,-.005),(1.62,1.025,.80,-.055),(1.83,.95,.69,-.08),(2.00,.74,.52,-.09),(2.13,.02,.02,-.10)]
def headpos(a,h):
    rx,rz,cz=tab(headP,h);sa=sin(a);ca=cos(a)
    x=rx*sa*(1+.023*sin(h*3.1)+.036*sa)+.035*sin(1.3*h)
    y=h+.018*sa*sat((h-.2)*4)
    z=cz+rz*ca
    if ca>0.:
        X=x;Y=h; f=ca**.9
        bridge=.31*ga(X,Y,-.025,1.03,.185,.50)
        nose=.34*ga(X,Y,-.035,.80,.22,.155)+.10*ga(X,Y,-.04,.74,.365,.115)
        brow=cheek=socket=fold=0.
        for s in (-1,1):
            brow+=.172*ga(X,Y,s*.47,1.405+.040*s-.18*abs(X-s*.45),.41,.16)
            socket-=.127*ga(X,Y,s*.45,1.15+.035*s,.27,.145)
            cheek+=.174*ga(X,Y,s*.63,.88+.035*s,.31,.20)-.070*ga(X,Y,s*.69,.49,.24,.22)
            fold+=.11*ga(X,Y,s*(.24+max(.0,.67-Y)*.74),.52,.09,.20)
        lip_y=.43+.14*(abs(X)/.50)**2;lip_x=exp(-(X/.43)**6)
        lip=lip_x*(.055*exp(-((Y-lip_y-.045)/.058)**2)-.090*exp(-((Y-lip_y)/.023)**2)+.079*exp(-((Y-lip_y+.055)/.057)**2))
        chin=.15*ga(X,Y,-.035,.24,.47,.19)
        z+=f*(bridge+nose+brow+socket+cheek+fold+lip+chin)
    # Delicate face features remain mostly smooth, but forehead and silhouette
    # inherit chipped weathered rock rather than porcelain.
    mask=(1-ca)*.58+(.23+.52*ga(x,y,0.,1.77,1.,.36)+.38*ga(abs(x),y,.81,.85,.24,.60))*max(ca,0)
    er=stonegrain(x,y,z)*(.48+mask*.88)
    return (x+er*sa,y,z+er*ca)
def facez(x,h):
    lo=-1.52;hi=1.52
    for _ in range(13):
        md=(lo+hi)/2;xx,_,_=headpos(md,h)
        if xx<x:lo=md
        else:hi=md
    return headpos((lo+hi)/2,h)[2]
grid('Head','chalk',lambda u,v:headpos((u-.5)*TAU,mix(-.25,2.13,v)),116,100,uvscale=(1.2,.9))
# Mouth groove reads under soft fill, not a black painted smile.
pts=[]
for i in range(25):
    x=mix(-.435,.415,i/24); y=.43+.14*(abs(x)/.5)**2+.006*sin(9*x)
    pts.append((x,y,facez(x,y)+.006))
tube('Head','crevice',pts,[.004+.007*sin(i*pi/24) for i in range(25)],8)
# Carved stress line above one cheek; lodged lime and mineral seam, not symmetrical decorations.
for s,k in [(-1,0),(1,1)]:
    line_x=[s*.82,s*.76,s*.79,s*.74,s*.72];line_y=[1.45,1.35,1.25,1.17,1.12] if k==0 else [.93,.87,.79,.73,.62]
    pts=[(x,y,facez(x,y)+.005) for x,y in zip(line_x,line_y)]
    line('Head','deep',pts,.012,7)
# Eyelid and gaze groups are children of Head, expressed in head-local coordinates.
# The whole pupil is contained in one stone palpebral aperture, no dark face mask.
for S,ss in [('R',1),('L',-1)]:
    x=ss*.455;y=1.165+ss*.032;z=facez(x,y)+.028
    globe('Eye'+S,'crevice',(0,0,0),(.245,.095,.060),n=30,v=14)
    globe('Gaze'+S,'eyeamber',(0,-.003,.045),(.075,.065,.026),n=24,v=14)
    globe('Gaze'+S,'crevice',(0,-.006,.068),(.030,.042,.010),n=20,v=12)
    globe('Gaze'+S,'salt',(-.018,.018,.077),(.009,.009,.005),n=12,v=8)
    # eyelid whose cut follows the eye angle, ridge integrated into head aperture
    for sg in [-1,1]:
        pts=[]
        for i in range(17):
            f=i/16; dx=mix(-.255,.255,f); dy=sg*(.016+sin(pi*f)*(.085 if sg==1 else .067))+.028*dx*ss
            pts.append((x+dx,y+dy,z+.073-.076*(abs(dx)/.255)**1.5))
        tube('Head','chalk',pts,[.008+.025*sin(pi*i/16) for i in range(17)],9)
    globe('Lid'+S,'chalk',(0,0,.014),(.253,.113,.084),n=32,v=16)
    tube('Lid'+S,'deep',[(mix(-.21,.21,i/16),-.024+.038*((i-8)/8)**2,.087-.039*((i-8)/8)**2) for i in range(17)],[.005+.006*sin(pi*i/16) for i in range(17)],7)
# Look-down neck; it remains in silhouette, integrated with body collar.
globe('Body','deep',(.015,6.50,-.07),(.64,.76,.61),.035)
# Torso resembles an eroded sea stack, with shoulder shelf and sloping saddle.
torP=[(1.18,.05,.05,-.08),(1.40,.79,.71,-.045),(1.83,1.10,.87,-.09),(2.22,1.21,.89,-.11),(2.79,1.22,.86,-.08),(3.20,1.06,.76,-.06),(3.50,1.14,.84,-.06),(4.02,1.32,.92,-.07),(4.68,1.59,1.0,-.04),(5.18,1.76,1.07,-.02),(5.70,1.98,.99,-.06),(5.95,1.84,.86,-.14),(6.13,1.08,.71,-.12),(6.32,.57,.48,-.08),(6.41,.04,.04,-.08)]
def torso(a,y):
    rx,rz,cz=tab(torP,y);sa=sin(a);ca=cos(a);x=rx*sa*(1+.025*sa)
    height=y+sa*.145*sat((y-4)/2)+.045*sin(2*a+y*1.55)
    d=stonegrain(x,y,ca*rz)*1.3+.040*sin(2.7*x+3.5*y+2.1*ca)*sin(2.1*y-1.8*x)
    d+=.055*ga(x,y,.66,4.70,.58,.37)-.040*ga(x,y,-.52,3.11,.39,.49)
    rx+=d;rz+=d
    z=rz*ca+cz
    if ca>0:
        z+=ca*(.10*ga(abs(x),y,.81,5.25,.65,.65)-.31*ga(x,y,0.,5.37,.48,.55)-.11*ga(abs(x),y,.65,3.02,.52,.18))
    return (rx*sa,height,z)
grid('Body','reef',lambda u,v:torso((u-.5)*TAU,mix(1.18,6.41,v)),90,70,uvscale=(1.75,1.50))
def shaft(node,m,rows,kind='stone',nu=44,nv=38):
    def pos(u,v):
        a=(u-.5)*TAU;y=mix(rows[0][0],rows[-1][0],v);rx,rz,x,z=tab(rows,y);sa=sin(a);ca=cos(a)
        dd=(stonegrain(rx*sa+x,y,rz*ca+z)+.007*sin(4.2*y-2.8*sa)) if kind=='stone' else 0.
        dd*=sin(pi*v)**.45
        return (x+(rx+dd)*sa,y,z+(rz+dd)*ca)
    grid(node,m,pos,nu,nv,uvscale=(1.18,1.05))
for s in [-1,1]:
    shift=.08 if s>0 else -.1
    rows=[(-.64,.02,.02,s*.77,.04),(-.46,.49,.67,s*.77,.03),(.04,.53,.68,s*.77,.01),(.52,.52,.55,s*.85,-.035),(.83,.46,.48,s*.88,-.07),(1.22,.49,.54,s*.84,.0),(1.51,.54,.63,s*.86,.11+shift),(1.78,.58,.55,s*.81,.09),(2.15,.63,.62,s*.73,-.05),(2.54,.52,.52,s*.67,-.07),(2.77,.03,.02,s*.66,-.04)]
    shaft('Body','deep' if s<0 else 'reef',rows,nu=44,nv=38)
# Broken clinker ribs form an uneven diagonal mantle. Their sweeps follow the
# convex body surface, not a flat rectangular breastplate. Negative space
# between the heart reliquary and old planking gives a strong second silhouette.
def board(node,m,centres,widths,depth=.07,tilt=0.,grain=True):
    cs=np.array(centres,dtype=float); out=[]; uv=[]; tri=[]
    for j,p in enumerate(cs):
        tan=cs[min(len(cs)-1,j+1)]-cs[max(0,j-1)];tan/=np.linalg.norm(tan)
        wid=np.cross(tan,np.array([0.,0.,1.]));wid/=max(1e-8,np.linalg.norm(wid))
        normal=np.cross(wid,tan); normal/=max(1e-8,np.linalg.norm(normal))
        w=widths[j];cut=min(.04,w*.21)
        for off,h in [(-w+cut,-depth),(w-cut,-depth),(w,-depth*.55),(w,depth*.45),(w-cut,depth),(-w+cut,depth),(-w,depth*.45),(-w,-depth*.52)]:
            out.append(p+wid*off+normal*h);uv.append((off*1.3,j*.38))
    for j in range(len(cs)-1):
        for k in range(8):
            a=j*8+k;b=j*8+(k+1)%8;c=a+8;d=b+8;tri.extend(((a,c,b),(b,c,d)))
    for k in range(1,7):
        h=(len(cs)-1)*8;tri.extend(((0,k,k+1),(h,h+k+1,h+k)))
    part(node,m,out,tri,uv)
for i,(x,l,h) in enumerate([(-1.22,3.71,.92),(-.95,3.50,1.05),(-.67,3.35,1.06),(-.38,3.33,.93),(-.12,3.42,.72),(.12,3.45,.63)]):
    pts=[]
    for j in range(7):
        f=j/6;xx=x+f*.17+.06*sin(pi*f);yy=l+h*f;zz=.92-.30*abs(xx)**1.2+.18*f
        pts.append((xx,yy,zz))
    board('Body','oak',pts,[.11,.148,.155,.14,.132,.13,.095],.057)
# Cantilevered shoulder stole: three offset timber lames on the lee side.
for j in range(3):
    pts=[(-.70-j*.1,5.96-j*.10,.70),(-1.15-j*.05,6.03-j*.13,.72),(-1.65,6.00-j*.14,.60),(-2.02,5.83-j*.17,.44)]
    board('Body','oak',pts,[.11,.17,.17,.09],.055)
for j in range(2):
    line('Body','metal',[(-.83,5.99,.79),(-1.12,6.00-j*.12,.85),(-1.53,5.94-j*.12,.75),(-1.92,5.78-j*.13,.61)],.026,8)
# Stitched salvage sling in front, thin neutral hemp and tapered copper ferrules.
line('Body','cord',[(1.31,6.02,.37),(1.44,5.79,.63),(1.26,5.35,.89),(.97,4.89,1.02),(.66,4.55,1.04),(.16,4.15,1.09),(-.66,3.75,.94),(-1.12,3.66,.75)],.044,9)
line('Body','metal',[(-1.29,3.66,.62),(-.98,3.52,.86),(-.60,3.47,1.04),(-.10,3.49,1.06),(.30,3.53,.99)],.049,9)
# A split piece of ancient bronze frame with angular salt-eaten sandstone
# surrounding an embedded raw amber, not a circular porthole. Keep the
# original centre so donation/guide anchors are unchanged.
outline=[(-.27,.47),(-.06,.59),(.20,.50),(.37,.39),(.50,.12),(.45,-.17),(.25,-.44),(.04,-.57),(-.20,-.51),(-.43,-.28),(-.53,.02),(-.43,.30)]
def heoutline(f):
    a=f*len(outline);lo=int(a)%len(outline);hi=(lo+1)%len(outline);t=a-int(a)
    x,y=outline[lo];xx,yy=outline[hi]
    return mix(x,xx,t),mix(y,yy,t)
def loops(node,m,rows,n=72):
    vs=[];uv=[];ts=[]
    for j,(sx,sy,z) in enumerate(rows):
        for i in range(n+1):
            x,y=heoutline(i/n)
            dz=.014*sin(i*TAU/n*5+.5*j)+.008*sin(i*TAU/n*9)
            vs.append((x*sx,y*sy,z+dz));uv.append((i/n,j/(len(rows)-1)))
    for j in range(len(rows)-1):
        for i in range(n):
            a=j*(n+1)+i;b=a+n+1
            ts.extend(((a,b,a+1),(a+1,b,b+1)))
    part(node,m,vs,ts,uv)
loops('Heart','reef',[(1.23,1.14,-.095),(1.17,1.12,.052),(1.04,1.03,.140),(.83,.81,.127),(.73,.72,.035),(.76,.75,-.022)])
loops('Heart','crevice',[(.76,.75,.022),(.55,.54,-.043),(.012,.012,-.055)])
for f0,f1,j in [(.03,.25,0),(.28,.43,1),(.61,.90,2)]:
    pts=[]
    for k in range(19):
        a=mix(f0,f1,k/18);x,y=heoutline(a)
        pts.append((x*.99,y*.99,.145+.008*sin(9*a+j)))
    tube('Heart','metal',pts,[.016+.041*sin(pi*i/18)**.65 for i in range(19)],9,cap=True)
for u in (.12,.34,.70,.82):
    x,y=heoutline(u)
    globe('Heart','brass',(x*1.02,y*1.02,.182),(.022,.030,.017),n=10,v=8)
# Continuous tessellated, lumpy amber with angled shoulders and sloped
# semitranslucent interior, irregular silhouette and a luminous vein map.
gem=[(-.18,.34),(-.04,.448),(.22,.32),(.31,.17),(.357,-.027),(.25,-.235),(.09,-.382),(-.09,-.33),(-.285,-.22),(-.342,-.02),(-.300,.20)]
def gemedge(f):
    a=f*len(gem);lo=int(a)%len(gem);hi=(lo+1)%len(gem);q=a-int(a)
    x,y=gem[lo];xx,yy=gem[hi]
    return mix(x,xx,q),mix(y,yy,q)
vs=[];uv=[];tri=[];segs=77
for j,(r,z0) in enumerate([(.01,.253),(.20,.255),(.46,.226),(.72,.184),(.92,.11),(1.,.041),(.78,-.010),(.01,-.027)]):
    for i in range(segs+1):
        f=i/segs; x,y=gemedge(f); d=1+.018*sin(13*f*TAU+j*.6)
        px=r*x*d;py=r*y*d
        pz=z0+.019*r*sin(f*TAU*3+.41)+.010*sin((.4+px+py)*17)*r
        vs.append((px,py,pz));uv.append((px*1.35+.50,-py*1.11+.50))
for j in range(7):
    for i in range(segs):
        a=j*(segs+1)+i;b=a+segs+1
        tri.extend(((a,a+1,b),(a+1,b+1,b)))
part('Lens','amber',vs,tri,uv)
# Asymmetrical sea-worn shoulder and pendant seaweed; shapes hug surface.
def kelp(node,x,y,z,length,w,phase):
    pairs=[]
    for i in range(20):
        f=i/19;cx=x+sin(f*5+phase)*.13*f;cz=z+.075*sin(f*4+phase)*f
        half=w*(.2+.8*sin(pi*f)**.75)*(1-.42*f)
        pairs.append(((cx-half,y-length*f,cz-.028*cos(f*8)),(cx+half,y-length*f+.06*half,cz+.028*cos(f*8))))
    sheet(node,'kelp',pairs)
for i in range(5):
    kelp('Body',-1.86+i*.12,5.88+i*.019,.59+.019*i,.66+.20*sin(i*1.54),.042+.013*(i%2),.95*i)
for i in range(3):kelp('Head',.84+.048*i,1.86-.06*i,.42-.09*i,.54+.11*i,.036,.7*i)
# Real split clinker crown, not a flattened hat. Boat follows head pose.
def hullpt(f,v,s):
    x=mix(-1.39,1.53,f)
    taper=sin(pi*f)**.67
    z=.060+.53*taper*(.36+.64*v**.63)*s
    y=1.84+.39*abs(2*f-1)**1.95+.41*v-.235*taper+.070*f
    return (x,y,z)
for s in [-1,1]:
    grid('Head','oak',lambda u,v:hullpt(u,v,s),40,10,flip=s<0,uvscale=(2,1),periodic=False)
    for j in range(3):
        pts=[hullpt(i/36,.18+.39*j,s) for i in range(37)]
        tube('Head','brass' if j==2 else 'oak',pts,.023 if j<2 else .033,9)
for f in [.12,.25,.48,.67,.80,.91]:
    a=hullpt(f,.94,-1);b=hullpt(f,.94,1)
    line('Head','oak',[a,(a[0],a[1]-.093,.06),b],.032,9)
mast=[(-.24,2.04,.01),(-.31,2.52,-.02),(-.41,2.92,.035)]
line('Head','oak',mast,.059,12)
line('Head','oak',[(-.92,2.66,.06),(-.36,2.69,.03),(.19,2.74,.01)],.037,10)
line('Head','cord',[mast[-1],(.20,2.71,.02),(.87,2.53,.03),hullpt(.98,.94,1)],.012,7)
line('Head','cord',[mast[-1],(-.82,2.69,.015),hullpt(.04,.95,-1)],.012,7)
# Sea-glass pennant on the spar is an animated separate cloth node.
sheet('Pennant','sail',[((-.40,2.88,.035),(-.39,2.77,.03)),((-.57,2.86,.078),(-.56,2.73,.065)),((-.77,2.84,.115),(-.76,2.76,.098)),((-.94,2.78,.16),(-.95,2.77,.155))])
# Both upper and lower arms are individually profiled anatomical surfaces
# with a swept contour, not spheres. The public palm anchor is always supported.
for lab,side in [('R',1),('L',-1)]:
    for prefix in ('Upper','Lower'):
        node=prefix+lab
        if prefix=='Upper':
            rows=[(-.16,.015,.012,0,0),(.01,.45,.46,0,.015),(.24,.60,.58,side*.012,.02),(.53,.655,.565,side*.005,.02),(.91,.59,.515,-side*.032,.050),(1.26,.51,.475,-side*.063,.08),(1.65,.49,.45,-side*.055,.094),(1.98,.43,.395,-side*.028,.073),(2.35,.35,.36,side*.007,.035),(2.61,.34,.34,.015,0),(2.79,.055,.06,0,0)]
        else:
            rows=[(-.13,.035,.036,0,0),(.01,.36,.35,0,0),(.30,.48,.425,-side*.016,.024),(.64,.56,.49,-side*.02,.035),(.96,.54,.46,-side*.035,.040),(1.36,.48,.40,-side*.042,.033),(1.83,.355,.34,-side*.027,.014),(2.17,.29,.263,0,-.02),(2.42,.30,.25,.02,-.038),(2.61,.30,.27,0,0),(2.77,.03,.04,0,0)]
        shaft(node,'reef' if prefix=='Upper' else 'chalk',rows,nu=42,nv=34)
        if prefix=='Lower':
            if side<0:
                # A partial bent copper remnant embedded in the left forearm.
                t=.68;rx,rz,cx,cz=tab(rows,t)
                pts=[(cx+(rx+.004)*sin(mix(-1.25,1.10,i/20)),t+.12*sin(i*.16)+.065*i/20,cz+(rz+.008)*cos(mix(-1.25,1.10,i/20))) for i in range(21)]
                tube(node,'metal',pts,[.014+.018*sin(pi*i/20) for i in range(21)],9)
                board(node,'oak',[(-.25,.36,.31),(-.32,.82,.40),(-.29,1.35,.32),(-.20,1.9,.23)],[.095,.16,.115,.06],.038)
    palm='Palm'+lab
    globe(palm,'chalk',(0,-.028,.26),(.55,.228,.59),.035,n=50,v=26)
    globe(palm,'reef',(side*-.25,.02,.24),(.29,.17,.45),.025,rot=side*-.28,n=30,v=20)
    for k in range(4):
        off=(k-1.5)*.239; ll=[.48,.62,.66,.55][k]
        # fingertip starts in palm, lies above the surface on curled pose.
        points=[(0,-.07,-.10),(off*.035,-.045,.10),(off*.065,-.044,.36*ll),(off*.20,-.010,.70*ll),(off*.30,.062,ll),(off*.32,.075,ll+.055)]
        tube('Finger'+lab+str(k),'chalk',points,[.106,.146,.142,.123,.084,.018],14,squash=.90)
        for j,f in [(0,.32),(1,.65)]:
            z=f*ll
            pts=[(-.077+kk*.154/8,.079-.019*((kk-4)/4)**2,z+.021*((kk-4)/4)**2) for kk in range(9)]
            tube('Finger'+lab+str(k),'deep',pts,.008,6)
    thumb=[(-side*.34,-.05,-.01),(-side*.47,-.01,.11),(-side*.62,.034,.24),(-side*.69,.095,.38),(-side*.66,.15,.49),(-side*.61,.178,.54)]
    tube(palm,'chalk',thumb,[.166,.201,.176,.142,.10,.027],16)
# Emit glTF: rigid articulated joints with consolidated primitives per material.
blob=bytearray();views=[];accessors=[];meshes=[];nodes=[];images=[];textures=[];materials=[]
def bview(b,target=None):
    blob.extend(b'\0'*((-len(blob))%4));ofs=len(blob);blob.extend(b)
    x={'buffer':0,'byteOffset':ofs,'byteLength':len(b)}
    if target:x['target']=target
    views.append(x);return len(views)-1
def acc(ar,component,ty,target,range_=False,norm=False):
    a=np.ascontiguousarray(ar); x={'bufferView':bview(a.tobytes(),target),'componentType':component,'count':int(a.shape[0]),'type':ty}
    if range_:x.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    if norm:x['normalized']=True
    accessors.append(x);return len(accessors)-1
def tex(file):
    buf=original_image(file);images.append({'name':file[:-4],'bufferView':bview(buf),'mimeType':'image/png'});textures.append({'sampler':0,'source':len(images)-1});return len(textures)-1
keys={}
for n in ('stone','saltstone','oak','copper'):
    keys[n]=(tex('SG_'+n+'_BaseColor.png'),tex('SG_'+n+'_Normal.png'))
keys['amber']=(tex('SG_amber_BaseColor.png'),tex('SG_amber_Emission.png'))
mr={n:tex('SG_'+n+'_MetalRough.png') for n in ('stone','saltstone')}
defs={'reef':('stone',(1.,1.,1.),.025,.83),'chalk':('saltstone',(1.,1.,1.),.025,.82),'deep':('stone',(.82,.87,.86),.025,.87),'oak':('oak',(.98,.98,.96),.025,.85),'metal':('copper',(.92,1.,.94),.34,.64),'brass':('copper',(1,.94,.83),.48,.58),'cord':(None,(.27,.20,.126),0,.97),'sail':(None,(.16,.29,.25),0,.88),'kelp':(None,(.065,.155,.114),.01,.73),'crevice':(None,(.056,.065,.061),.04,.84),'amber':('amber',(1.,1.,1.),.04,.43),'honey':(None,(1.,.67,.17),.14,.30),'eyeamber':(None,(.73,.48,.20),.13,.50),'salt':(None,(.69,.68,.48),.035,.74)}
for name,(t,col,metal,rough) in defs.items():
    pbr={'baseColorFactor':[*col,1.],'metallicFactor':metal,'roughnessFactor':rough}
    mat={'name':'SG_'+name,'pbrMetallicRoughness':pbr,'doubleSided':True}
    if t:
        pbr['baseColorTexture']={'index':keys[t][0]}
        if t=='amber':mat['emissiveTexture']={'index':keys[t][1]}
        else:mat['normalTexture']={'index':keys[t][1],'scale':.68 if t in ('stone','saltstone') else .45}
        if t in mr:
            pbr['metallicRoughnessTexture']={'index':mr[t]};pbr['metallicFactor']=1.0;pbr['roughnessFactor']=1.0
    if name in ('amber','honey','eyeamber'):mat['emissiveFactor']={'amber':[.88,.81,.69],'honey':[.18,.07,.008],'eyeamber':[.07,.032,.006]}[name]
    materials.append(mat)
matids={k:i for i,k in enumerate(defs)}
tree={}
def joint(name,parent=None,xyz=(0,0,0)):
    item={'name':name,'translation':[float(v) for v in xyz]};nodes.append(item);idx=len(nodes)-1;tree[name]=idx
    if parent is not None:nodes[tree[parent]].setdefault('children',[]).append(idx)
joint('Keeper');joint('Body','Keeper');joint('Head','Body',(0,6.68,.035));joint('Heart','Body',(0,5.39,1.14));joint('Lens','Heart');joint('Pennant','Head')
for lab,side in [('R',1),('L',-1)]:
    x=side*.455;y=1.165+side*.032;z=facez(x,y)+.028
    for name in ('Eye','Lid'):joint(name+lab,'Head',(x,y,z))
    joint('Gaze'+lab,'Eye'+lab)
    for name in ('Upper','Lower','Palm'):joint(name+lab,'Body')
    for k in range(4):joint('Finger'+lab+str(k),'Palm'+lab,((k-1.5)*.239,.012,.55-.038*abs(k-1.5)))
by=collections.defaultdict(list);verts=tris=0
for (node,mt),chunks in data.items():
    po=[];no=[];uv=[];vc=[];ff=[];count=0
    for pp,nn,uu,cc,tt in chunks:
        po.append(pp);no.append(nn);uv.append(uu);vc.append(cc);ff.append(tt+count);count+=len(pp)
    p=np.concatenate(po).astype('<f4');n=np.concatenate(no).astype('<f4');u=np.concatenate(uv).astype('<f4');c=np.concatenate(vc);f=np.concatenate(ff).reshape(-1).astype('<u4')
    assert np.all(np.isfinite(p)) and np.all(np.isfinite(n)),node
    prim={'attributes':{'POSITION':acc(p,5126,'VEC3',34962,True),'NORMAL':acc(n,5126,'VEC3',34962),'TEXCOORD_0':acc(u,5126,'VEC2',34962),'COLOR_0':acc(c,5121,'VEC4',34962,norm=True)},'indices':acc(f,5125,'SCALAR',34963),'material':matids[mt]}
    by[node].append(prim);verts+=len(p);tris+=len(f)//3
for node,pr in by.items():
    meshes.append({'name':node+'Sculpt','primitives':pr});nodes[tree[node]]['mesh']=len(meshes)-1
g={'asset':{'version':'2.0','generator':'Original Sea Giant V4 cross-section sculpt studio'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':nodes,'meshes':meshes,'materials':materials,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4)
binary=struct.pack('<4sII',b'glTF',2,28+len(j)+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
if '--verify-rebuild' in sys.argv:
    assert (W/'Keeper.glb').read_bytes()==binary, 'rebuild differed from released asset'
    print('PASS original GLB reproduced byte-for-byte, no file changed.')
else:(W/'Keeper.glb').write_bytes(binary)
print(json.dumps({'asset':'Keeper.glb','vertices':verts,'triangles':tris,'geometry_groups':len(meshes),'articulation_nodes':len(nodes),'materials':len(materials),'primitive_batches':len(data),'embedded_original_textures':len(images),'bytes':len(binary)}))
