"""Independent Neon Arcade soft-sculpt authoring utilities.
Unit Y up, +Z front, deterministic handcrafted texture and mesh generator.
No external dependencies other than the installed Python/NumPy.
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


def linhex(h):
    u=[int(h[i:i+2],16)/255. for i in (0,2,4)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in u]
textures_png={}
def maps(kind,seed):
    a=field(X,Y,seed);q=noise(X,Y,42,39,seed+6);p=noise(X,Y,135,128,seed+9)
    if kind=='fur':
        fib=noise(X+.012*noise(X,Y,15,18,seed+7),Y,115,38,seed+11)
        v=.945+.076*(a-.5)+.045*(fib-.5)+.019*(q-.5);h=.17*a+.033*fib+.023*p
    elif kind=='cloth':
        fib=(np.sin(TAU*(66*X+.14*np.sin(TAU*Y*51)))**2)*(np.cos(TAU*Y*48)**2)
        v=.935+.068*(a-.5)+.042*(fib-.5)+.019*(p-.5);h=.15*a+.043*fib+.022*p
    elif kind=='metal':
        grain=noise(X,Y,8,96,seed+13);v=.945+.045*(a-.5)+.037*(grain-.5);h=.11*a+.024*grain
    else:
        v=.965+.039*(a-.5)+.018*(q-.5)+.015*(p-.5);h=.105*a+.021*q+.014*p
    textures_png[kind+'Color']=png(np.repeat(v[...,None],3,axis=-1))
    textures_png[kind+'Normal']=png(normal(h,11.))
for seed,kind in enumerate(('fur','cloth','felt','metal')):maps(kind,381+93*seed)
def clear():data.clear()
def export(path,tree,defs,scale_for=lambda n:1.,verify=False):
    """tree ordered dict name -> (parent, position), defs mat -> tuple
    (map type, base hex, metal, rough[, low linear emission]).
    Mesh coordinates/translation are baked into original actor scale."""
    blob=bytearray();views=[];accessors=[];meshes=[];nodes=[];images=[];textures=[];materials=[]
    def bview(b,target=None):
        blob.extend(b'\0'*((-len(blob))%4));ofs=len(blob);blob.extend(b)
        x={'buffer':0,'byteOffset':ofs,'byteLength':len(b)}
        if target:x['target']=target
        views.append(x);return len(views)-1
    def acc(ar,component,ty,target,ran=False,norm=False):
        a=np.ascontiguousarray(ar);x={'bufferView':bview(a.tobytes(),target),'componentType':component,'count':int(a.shape[0]),'type':ty}
        if ran:x.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
        if norm:x['normalized']=True
        accessors.append(x);return len(accessors)-1
    def tex(name):
        raw=textures_png[name];images.append({'name':name,'bufferView':bview(raw),'mimeType':'image/png'});textures.append({'sampler':0,'source':len(images)-1});return len(textures)-1
    used=sorted(set(defs[m][0] for n,m in data if defs[m][0]))
    keys={k:(tex(k+'Color'),tex(k+'Normal')) for k in used}
    for name,info in defs.items():
        kind,col,metal,rough,*emit=info
        pbr={'baseColorFactor':[*linhex(col),1.],'metallicFactor':metal,'roughnessFactor':rough}
        mat={'name':name,'pbrMetallicRoughness':pbr,'doubleSided':True}
        if kind and kind in keys:
            pbr['baseColorTexture']={'index':keys[kind][0]}
            mat['normalTexture']={'index':keys[kind][1],'scale':{'fur':.11,'cloth':.13,'felt':.085,'metal':.14}[kind]}
        if emit:mat['emissiveFactor']=emit[0]
        materials.append(mat)
    matids={k:i for i,k in enumerate(defs)};byname={}
    for name,(par,pos) in tree.items():
        n={'name':name,'translation':[float(v)*scale_for(name) for v in pos]}
        nodes.append(n);byname[name]=len(nodes)-1
        if par is not None:nodes[byname[par]].setdefault('children',[]).append(byname[name])
    by=collections.defaultdict(list);verts=tris=0
    for (node,mt),chunks in data.items():
        assert node in byname,(node,mt)
        po=[];no=[];uv=[];vc=[];ff=[];count=0
        for pp,nn,uu,cc,tt in chunks:
            po.append(pp);no.append(nn);uv.append(uu);vc.append(cc);ff.append(tt+count);count+=len(pp)
        p=(np.concatenate(po)*scale_for(node)).astype('<f4')
        n=np.concatenate(no).astype('<f4');u=np.concatenate(uv).astype('<f4');c=np.concatenate(vc);f=np.concatenate(ff).reshape(-1).astype('<u4')
        assert np.all(np.isfinite(p)) and np.all(np.isfinite(n)),node
        prim={'attributes':{'POSITION':acc(p,5126,'VEC3',34962,True),'NORMAL':acc(n,5126,'VEC3',34962),'TEXCOORD_0':acc(u,5126,'VEC2',34962),'COLOR_0':acc(c,5121,'VEC4',34962,norm=True)},'indices':acc(f,5125,'SCALAR',34963),'material':matids[mt]}
        by[node].append(prim);verts+=len(p);tris+=len(f)//3
    for name,j in by.items():
        meshes.append({'name':name+'Sculpt','primitives':j});nodes[byname[name]]['mesh']=len(meshes)-1
    roots=[byname[n] for n,(par,_) in tree.items() if par is None]
    g={'asset':{'version':'2.0','generator':'Original Neon Arcade soft-sculpt studio'},'scene':0,'scenes':[{'nodes':roots}],'nodes':nodes,'meshes':meshes,'materials':materials,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
    j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob+=b'\0'*((-len(blob))%4)
    binary=struct.pack('<4sII',b'glTF',2,28+len(j)+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
    if verify:
        assert path.read_bytes()==binary,path
        print('PASS',path.name,'byte-for-byte')
    else:path.write_bytes(binary)
    print(json.dumps({'asset':path.name,'vertices':verts,'triangles':tris,'geometry_groups':len(meshes),'articulation_nodes':len(nodes),'materials':len(materials),'primitive_batches':len(data),'embedded_original_textures':len(images),'bytes':len(binary)}))