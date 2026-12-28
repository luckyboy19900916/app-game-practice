"""CatNap R5c — original soft steamed-rice cats.
Single implicit smooth-union skin each (head, shoulder, haunches, tail, paws,
ears) constrained to the exact legal puzzle outline. New simplified faces
project onto the real skin. Original R4 source binary and texture provenance
preserved; all R5c visible skin and face geometry/vertex paint is authored here.
Five continuously weighted Gaussian spline control sites, per vertex, in
cat-local space. Runtime maps actual Motion history at those sites to native
GPU morph targets. No external asset or video frame copied.
"""
import json,struct,hashlib,pathlib,math,argparse
import numpy as np
P=pathlib.Path
FROZEN="83878440c250976a4674b227571c30ca196ffb8db15244a99eb196d58fab0ce4"
CATS=['Black','Calico','Snow','Tabby','Kit']
NAMES=[f'Spine{k}{a}' for a in ('X','Z') for k in range(5)]+['YieldY','Respire','Droop','Gather','TailFlex','EarFlex']
AMP=.55
CELLS={'Black':([(0,0),(0,1),(0,2),(0,3)],(.5,2.)),
       'Calico':([(1,0),(0,1),(1,1),(1,2)],(1.5,1.5)),
       'Snow':([(0,0),(1,0),(0,1),(1,1)],(1.,1.)),
       'Tabby':([(0,0),(1,0),(0,1)],(1.,1.)),
       'Kit':([(0,0)],(.5,.5))}
SPINE={'Black':[(0,-1.5),(0,-.75),(0,0),(0,.75),(0,1.5)],
       'Calico':[(0,-1.05),(0,-.35),(-.85,0),(0,.4),(0,1.05)],
       'Snow':[(-.5,-.5),(.5,-.5),(0,0),(-.5,.5),(.5,.5)],
       'Tabby':[(-.52,.65),(-.52,.15),(-.52,-.52),(.05,-.52),(.64,-.52)],
       'Kit':[(0,-.24),(-.24,0),(0,0),(.24,0),(0,.24)]}
SIGMA={'Black':.57,'Calico':.43,'Snow':.44,'Tabby':.37,'Kit':.21}
HEAD={'Black':(0,-1.41),'Calico':(0,-1.02),'Snow':(-.32,-.42),'Tabby':(-.52,-.53),'Kit':(0,-.17)}
TAIL={'Black':(-.20,1.69),'Calico':(-.09,1.23),'Snow':(.61,.47),'Tabby':(.70,-.54),'Kit':(.29,.24)}
# (center x,y,z; radii x,y,z); smooth implicit unions, not separate spheres.
BODIES={
'Black':[(0,.27,-.06,.421,.27,1.43),(0,.308,-1.41,.386,.299,.405),
 (0,.26,-.92,.393,.27,.58),(0,.23,.86,.402,.23,.51),(0,.19,1.18,.285,.19,.28),
 (-.29,.12,1.33,.10,.105,.17),(.29,.12,1.33,.10,.105,.17),
 (-.25,.26,-.90,.119,.105,.17),(.25,.26,-.90,.119,.105,.17)],
'Calico':[(0,.27,.08,.413,.27,1.15),(0,.30,-1.02,.382,.292,.39),
 (0,.24,.79,.406,.24,.49),(-.37,.22,-.02,.46,.21,.282),
 (-.77,.18,.01,.44,.174,.249),(-1.12,.15,.025,.205,.15,.17),
 (.24,.24,-.48,.13,.112,.17),(-.26,.14,1.05,.13,.14,.22),(.26,.14,1.05,.13,.14,.22)],
'Snow':[(.02,.302,.035,.855,.298,.85),(-.32,.335,-.42,.356,.257,.342),
 (.24,.24,.33,.55,.24,.49),(.59,.21,.48,.24,.205,.25)],
'Tabby':[(-.52,.268,.14,.386,.264,.743),(-.52,.30,-.53,.361,.28,.354),
 (-.52,.23,.49,.375,.228,.389),(-.16,.24,-.54,.46,.224,.274),
 (.26,.21,-.55,.47,.205,.278),(.60,.18,-.54,.27,.175,.23),
 (.74,.16,-.48,.162,.157,.162),(-.68,.21,-.12,.132,.108,.16),(-.36,.21,-.12,.132,.108,.16)],
'Kit':[(0,.263,.11,.384,.263,.329),(0,.349,-.17,.353,.285,.292),
 (-.17,.16,.28,.17,.16,.13),(.17,.16,.28,.17,.16,.13),(.25,.15,.19,.163,.15,.18)]}
TAILPATH={'Black':[(.10,.13,1.41),(.27,.13,1.57),(.25,.13,1.73),(.09,.13,1.82),(-.09,.13,1.79),(-.20,.135,1.69)],
 'Calico':[(.10,.13,.98),(.23,.13,1.20),(.22,.135,1.32),(.05,.135,1.35),(-.09,.135,1.23)],
 'Snow':[(.58,.28,-.14),(.73,.27,.07),(.74,.26,.28),(.61,.26,.47),(.40,.26,.60)],
 'Tabby':[], 'Kit':[(.18,.15,.25),(.28,.15,.26),(.32,.15,.13),(.29,.15,.03)]}
BODYMAT={'Black':'fur_black','Calico':'fur_calico','Snow':'fur_snow','Tabby':'fur_tabby','Kit':'fur_kit'}
def sha(b):return hashlib.sha256(b).hexdigest()
def linhex(h):
    x=np.array([int(h[i:i+2],16)/255. for i in (0,2,4)],np.float32)
    return np.where(x<.04045,x/12.92,((x+.055)/1.055)**2.4)
def smooth01(x):x=np.clip(x,0.,1.);return x*x*(3.-2.*x)
def g2(x,z,cx,cz,rx,rz):return np.exp(-((x-cx)/rx)**2-((z-cz)/rz)**2)
def blend(a,b,t):return a*(1-t[...,None])+b*t[...,None]
def unit(a):return a/np.maximum(1e-9,np.linalg.norm(a,axis=-1,keepdims=True))
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0.,1.)
    return b*(1-h)+a*h-k*h*(1-h)
def ell_sdf(x,y,z,ell):
    cx,cy,cz,rx,ry,rz=ell
    return (np.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2+((z-cz)/rz)**2)-1)*min(rx,ry,rz)
def make_ells(cat):
    a=list(BODIES[cat]);path=TAILPATH[cat]
    if path:
        for i,t in enumerate(path):
            r=.108-.041*i/max(1,len(path)-1)
            if cat=='Snow':r=.15-.03*i/max(1,len(path)-1)
            a.append((*t,r,r*.97,r*1.35))
    # Rounded, tapered ear lobes smoothly fused to the same skin.
    hx,hz=HEAD[cat];kit=cat=='Kit';s=.90 if kit else 1.
    if cat=='Snow':s=.90
    for d in (-1,1):
        cy=.365 if not kit else .416
        a.append((hx+d*.231*s,cy,hz-.218*s,.120*s,.165*s,.142*s))
        a.append((hx+d*.259*s,cy+.055,hz-.282*s,.077*s,.116*s,.083*s))
    return a
ELL={cat:make_ells(cat) for cat in CATS}
def outline(cat,x,z):
    cells,off=CELLS[cat];cellset=set(cells)
    inside=np.zeros(np.broadcast_shapes(np.shape(x),np.shape(z)),dtype=bool)
    d=np.full(inside.shape,1e5,dtype=np.float32)
    ox,oz=off
    for i,k in cells:
        a=i-ox;b=k-oz
        inside|=(x>=a)&(x<=a+1)&(z>=b)&(z<=b+1)
        for di,dk in ((-1,0),(1,0),(0,-1),(0,1)):
            if (i+di,k+dk) in cellset:continue
            if di:
                ex=a+(di>0);dz=z-np.clip(z,b,b+1);dd=np.sqrt((x-ex)**2+dz*dz)
            else:
                ez=b+(dk>0);dx=x-np.clip(x,a,a+1);dd=np.sqrt((z-ez)**2+dx*dx)
            d=np.minimum(d,dd)
    return np.where(inside,-d,d)
def field(cat,x,y,z):
    o=None
    for i,ell in enumerate(ELL[cat]):
        s=ell_sdf(x,y,z,ell)
        o=s if o is None else smin(o,s,.080 if i<6 else .048)
    return np.maximum(np.maximum(o,outline(cat,x,z)+.064),-y)
def paint(cat,p):
    x,y,z=p.T;h=max(.3,float(y.max()));top=smooth01(y/h)
    hx,hz=HEAD[cat]
    if cat=='Black':
        c=blend(linhex('483d49'),linhex('6b5869'),top*.65+g2(x,z,0,-.3,.36,1.0)*.11)
        c=blend(c,linhex('8e7075'),g2(x,z,0,hz+.12,.19,.14)*.11)
    elif cat=='Calico':
        c=np.tile(linhex('e9cfaa'),(len(p),1))
        p1=smooth01((g2(x,z,-.17,-.81,.42,.49)-.25)*2.8)
        p2=smooth01((g2(x,z,.16,.68,.31,.39)-.19)*2.8)
        p3=smooth01((g2(x,z,-.90,.03,.38,.25)-.23)*3.2)
        c=blend(c,linhex('c98962'),np.maximum(p1,p2))
        c=blend(c,linhex('61505c'),np.maximum(p3,smooth01((g2(x,z,.25,-.99,.24,.33)-.3)*3.0)))
    elif cat=='Snow':
        c=blend(linhex('d9c9c4'),linhex('f2e9df'),top*.94)
        c=blend(c,linhex('c4b3b2'),g2(x,z,.67,.43,.18,.35)*.30)
    elif cat=='Tabby':
        c=blend(linhex('746b74'),linhex('b6a5a2'),top*.85)
        stripe=smooth01((np.cos((z+.07*x+.07*np.sin(x*6))*16)-.28)*1.6)
        c=blend(c,linhex('6f626c'),stripe*.48)
        c=blend(c,linhex('e4c6ae'),g2(x,z,hx,hz+.14,.25,.22)*.74)
    else:
        c=blend(linhex('bd765c'),linhex('e5a879'),top*.86)
        stripe=smooth01((np.cos((z+.08*np.cos(x*8))*25)-.40)*1.4)
        c=blend(c,linhex('a45d50'),stripe*.30)
        c=blend(c,linhex('f3d8ae'),g2(x,z,0,hz+.16,.23,.21)*.70)
    # Natural subtle ear tips drawn into same surface, not pasted plastic pieces.
    for side in (-1,1):
        mask=g2(x,z,hx+side*.24,hz-.245,.086,.10)*smooth01((y-.29)/.18)
        c=blend(c,linhex('bb838b' if cat=='Black' else 'dd9d99'),mask*.58)
    return np.column_stack((np.clip(c,0.,1.),np.ones(len(p),dtype='f4'))).astype('f4')

# Isosurface tetrahedra; weld shared lattice edges and orient by true gradient.
CORN=np.array([(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,0,1),(1,0,1),(1,1,1),(0,1,1)],dtype='i4')
TETS=[(0,5,1,6),(0,1,2,6),(0,2,3,6),(0,3,7,6),(0,7,4,6),(0,4,5,6)]
def bodymesh(cat):
    cells,off=CELLS[cat];ox,oz=off
    lo=np.array([min(i for i,_ in cells)-ox-.05,-.085,min(k for _,k in cells)-oz-.05])
    hi=np.array([max(i for i,_ in cells)+1-ox+.05,.90,max(k for _,k in cells)+1-oz+.05])
    step=.047 if cat=='Black' else .042 if cat in ('Calico','Tabby','Snow') else .031
    axes=[np.arange(lo[k],hi[k]+step,step,dtype='f4') for k in range(3)]
    X,Y,Z=np.meshgrid(*axes,indexing='ij')
    f=field(cat,X,Y,Z).astype('f4')
    grad=np.gradient(f,*[step]*3);shape=f.shape
    g=np.stack(grad,-1);pts=np.stack((X,Y,Z),-1)
    signs=[f[c[0]:shape[0]-1+c[0],c[1]:shape[1]-1+c[1],c[2]:shape[2]-1+c[2]]<0 for c in CORN]
    count=np.sum(signs,axis=0); active=np.argwhere((count>0)&(count<8))
    vs=[];ns=[];indices=[];cache={}
    def edge(a,b):
        a=tuple(a);b=tuple(b);key=(a,b) if a<b else (b,a)
        if key in cache:return cache[key]
        va,vb=float(f[a]),float(f[b]);t=va/(va-vb)
        p=pts[a]*(1-t)+pts[b]*t;n=unit(g[a]*(1-t)+g[b]*t)
        id=len(vs);vs.append(p);ns.append(n);cache[key]=id;return id
    def tri(a,b,c):
        ps=np.array([vs[a],vs[b],vs[c]])
        if np.dot(np.cross(ps[1]-ps[0],ps[2]-ps[0]),ns[a]+ns[b]+ns[c])<0:b,c=c,b
        indices.append((a,b,c))
    for cube in active:
        ids=[cube+c for c in CORN]
        for tet in TETS:
            inside=[ids[k] for k in tet if f[tuple(ids[k])]<0]
            out=[ids[k] for k in tet if f[tuple(ids[k])]>=0]
            if len(inside)==1:
                a,b,c=[edge(inside[0],o) for o in out];tri(a,b,c)
            elif len(inside)==3:
                a,b,c=[edge(v,out[0]) for v in inside];tri(a,b,c)
            elif len(inside)==2:
                a=edge(inside[0],out[0]);b=edge(inside[0],out[1]);c=edge(inside[1],out[0]);d=edge(inside[1],out[1]);tri(a,b,c);tri(b,d,c)
    p=np.asarray(vs,dtype='f4');n=np.asarray(ns,dtype='f4')
    p[:,1]-=min(0.,float(p[:,1].min()))
    # Actual solid rests on rug. No vertices in a forbidden notch.
    min_margin=float(np.min(-outline(cat,p[:,0],p[:,2])))
    assert min_margin>.042,(cat,min_margin)
    return p,n,np.asarray(indices,'u4'),paint(cat,p),min_margin

def skin_height(cat,x,z):
    x=np.asarray(x);z=np.asarray(z)
    yl=np.zeros_like(x)+.16;yh=np.zeros_like(x)+.90
    # Surface features sampled at a known face interior point; binary search.
    for _ in range(17):
        mid=(yl+yh)*.5;inside=field(cat,x,mid,z)<=0
        yl=np.where(inside,mid,yl);yh=np.where(inside,yh,mid)
    return yl
def newgeom():return [[],[],[],[]]
def disc(g,cat,cx,cz,rx,rz,hexcolor,offset=.008,bump=.013,seg=24,rings=5,angle=0.):
    p=[];n=[];idx=[];color=linhex(hexcolor)
    for j in range(rings+1):
        r=j/rings
        for i in range(seg):
            a=i/seg*2*np.pi;dx=r*rx*np.sin(a);dz=r*rz*np.cos(a)
            x=cx+dx*np.cos(angle)-dz*np.sin(angle);z=cz+dx*np.sin(angle)+dz*np.cos(angle)
            p.append((x,z,r))
    q=np.array(p);yy=skin_height(cat,q[:,0],q[:,1])+offset+bump*(1-q[:,2]**2)
    pos=np.column_stack((q[:,0],yy,q[:,1]))
    n=np.column_stack((q[:,2]*0.,q[:,2]*0.+1.,q[:,2]*0.))
    for j in range(rings):
        for i in range(seg):
            a=j*seg+i;b=j*seg+(i+1)%seg;c=a+seg;d=b+seg
            if j:idx.append((a,b,c))
            idx.append((b,d,c))
    base=len(g[0]);g[0].extend(pos);g[1].extend(n);g[2].extend(np.array(idx,dtype='u4')+base);g[3].extend(np.tile([*color,1.],(len(pos),1)))
def curve(g,cat,pts,color,rad=.012,offset=.016):
    pts=np.asarray(pts)
    for x,z in pts:disc(g,cat,x,z,rad,rad,color,offset,.004,12,2)
def plain_face(cat):
    hx,hz=HEAD[cat];g=newgeom()
    # Tiny expressive muzzle, original color, no giant rings or heavy whiskers.
    disc(g,cat,hx-.065,hz+.115,.082,.055,'b28983' if cat=='Black' else 'f2d6b8',.007,.006)
    disc(g,cat,hx+.065,hz+.115,.082,.055,'b28983' if cat=='Black' else 'f2d6b8',.008,.006)
    disc(g,cat,hx,hz+.082,.039,.028,'ba7f83' if cat=='Black' else '92666e',.022,.008)
    theta=np.linspace(-np.pi*.70,np.pi*.62,11)
    for side in (-1,1):
        pts=np.column_stack((hx+side*(.047+.047*np.sin(theta)),hz+.145+.025*np.cos(theta)))
        curve(g,cat,pts,'392c39' if cat!='Black' else 'ecd1b7',.007,.022)
    for side in (-1,1):disc(g,cat,hx+side*.235,hz+.075,.051,.025,'d69a91',.016,.005)
    return g
def eye_face(cat,side,lid=False):
    hx,hz=HEAD[cat];scale=.86 if cat=='Kit' else .93 if cat=='Snow' else 1.
    cx=hx+side*.145*scale;cz=hz-.025;g=newgeom()
    if lid:
        th=np.linspace(-1,1,13)
        pts=np.column_stack((cx+th*.096*scale,cz+.018+.036*th**2))
        curve(g,cat,pts,'6b525c' if cat=='Black' else '5a444d',.012*scale,.024)
    else:
        # Gentle slightly squashed oval with dark outline, colored rim and small reflection.
        iris={'Black':'d5aa65','Calico':'7d946d','Snow':'82a4b2','Tabby':'859b70','Kit':'7594a6'}[cat]
        disc(g,cat,cx,cz,.098*scale,.105*scale,'312634',.017,.014,24,5,side*.08)
        disc(g,cat,cx,cz,.075*scale,.084*scale,iris,.031,.008)
        disc(g,cat,cx+side*.008,cz,.047*scale,.063*scale,'2b2530',.040,.007)
        disc(g,cat,cx-.022*scale,cz-.027*scale,.018*scale,.019*scale,'fff3d9',.050,.005,20,3)
    return g,np.array([cx,float(skin_height(cat,cx,cz)),cz],dtype='f4')
def zone(cat,p):
    q=p[:,[0,2]]
    pts=np.asarray(SPINE[cat],dtype='f4')
    ds=q[:,None,:]-pts[None,:,:]
    if cat=='Black':ds[:,:,0]=0.
    sg=SIGMA[cat];lk=-np.sum(ds*ds,axis=-1)/(2*sg*sg)
    raw=np.exp(lk-lk.max(1,keepdims=True));w=raw/raw.sum(1,keepdims=True)
    gf=-ds/(sg*sg)
    gw=w[:,:,None]*(gf-np.sum(w[:,:,None]*gf,axis=1,keepdims=True))
    return w,gw

def build(src,dst):
    raw=src.read_bytes();assert sha(raw)==FROZEN
    ln=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+ln]);old=raw[28+ln:28+ln+j['buffers'][0]['byteLength']]
    binary=bytearray(old);acc=j['accessors'];views=j['bufferViews'];nodes=j['nodes']
    # Original old binary left intact but old visible meshes are unreferenced.
    j['meshes']=[];node_map={n['name']:i for i,n in enumerate(nodes)}
    for n in nodes:n.pop('mesh',None)
    mats={m['name']:k for k,m in enumerate(j['materials'])}
    j['materials'].append({'name':'R5c_SoftFace','pbrMetallicRoughness':{'baseColorFactor':[1.,1.,1.,1.],'metallicFactor':0.,'roughnessFactor':.91},'doubleSided':True})
    facemat=len(j['materials'])-1
    for cat in CATS:
        m=j['materials'][mats[BODYMAT[cat]]];b=m['pbrMetallicRoughness']
        b['baseColorFactor']=[1.,1.,1.,1.];b['roughnessFactor']=.88 if cat=='Black' else .90
        m.pop('emissiveFactor',None)
        if 'normalTexture' in m:m['normalTexture']['scale']=.065
    def append(a,typ,ct=5126):
        u=np.asarray(a,dtype='<u4' if ct==5125 else '<f4')
        while len(binary)%4:binary.append(0)
        views.append({'buffer':0,'byteOffset':len(binary),'byteLength':u.nbytes})
        n={'bufferView':len(views)-1,'componentType':ct,'count':len(u),'type':typ}
        if typ=='VEC3':n['min']=u.min(0).tolist();n['max']=u.max(0).tolist()
        acc.append(n);binary.extend(u.tobytes());return len(acc)-1
    meta={}
    for cat in CATS:
        p,n,idx,col,margin=bodymesh(cat);lo=p.min(0);hi=p.max(0);c=(lo+hi)*.5;sp=hi-lo
        pts=np.asarray(SPINE[cat],dtype='f4');pp=np.column_stack((pts[:,0],np.zeros(5),pts[:,1]));K,_=zone(cat,pp)
        inv=np.linalg.inv(K)
        meta[cat]={'center':c.tolist(),'span':sp.tolist(),'low':lo.tolist(),'high':hi.tolist(),
                   'points':pts.tolist(),'sigma':SIGMA[cat],'inverse':inv.tolist(),'condition':float(np.linalg.cond(K)),
                   'minMargin':margin,'skinVertices':len(p),'skinTriangles':len(idx)}
        body=nodes[node_map[cat+'Body']]
        bodyoff=np.asarray(body.get('translation',[0,0,0]),dtype='f4')
        headoff=bodyoff+np.array(nodes[node_map[cat+'Head']].get('translation',[0,0,0]),dtype='f4')
        def mesh(name,p,n,idx,col,off,material):
            p=np.asarray(p,dtype='f4');n=np.asarray(n,dtype='f4');idx=np.asarray(idx,dtype='u4')
            col=np.asarray(col,dtype='f4');uv=np.column_stack((p[:,0]*.75+p[:,2]*.09,p[:,1]*.74+p[:,2]*.12))
            pr={'attributes':{'POSITION':append(p-off,'VEC3'),'NORMAL':append(n,'VEC3'),'TEXCOORD_0':append(uv,'VEC2'),'COLOR_0':append(col,'VEC4')},
                'indices':append(idx.reshape(-1),'SCALAR',5125),'material':material}
            w,g=zone(cat,p);targets=[]
            for ax in (0,2):
                for k in range(5):
                    d=np.zeros_like(p);d[:,ax]=AMP*w[:,k]
                    grad=np.column_stack((g[:,k,0],np.zeros(len(p)),g[:,k,1]))*AMP
                    nn=unit(n-grad*n[:,ax,None]);targets.append({'POSITION':append(d,'VEC3'),'NORMAL':append(nn-n,'VEC3')})
            x,z=(p[:,0]-c[0])/sp[0],(p[:,2]-c[2])/sp[2];y=np.maximum(p[:,1],0.);h=max(.2,float(hi[1]));yp=y/h;q=z*z+.72*x*x
            dd=[];d=np.zeros_like(p);d[:,1]=-.24*h*yp*yp;dd.append(d)
            d=np.zeros_like(p);d[:,1]=.048*yp*yp*(1-.7*z*z);dd.append(d)
            d=np.zeros_like(p);d[:,1]=-.115*q;dd.append(d)
            d=np.zeros_like(p);d[:,0]=-.19*(p[:,0]-c[0])*(1.-z*z);d[:,2]=.055*(p[:,2]-c[2])*(1.-x*x);dd.append(d)
            tx,tz=TAIL[cat];d=np.zeros_like(p);d[:,0]=.065*g2(p[:,0],p[:,2],tx,tz,.29,.28);d[:,1]=.020*g2(p[:,0],p[:,2],tx,tz,.29,.28);dd.append(d)
            hx,hz=HEAD[cat];d=np.zeros_like(p);d[:,0]=.041*(g2(p[:,0],p[:,2],hx+.24,hz-.245,.19,.17)-g2(p[:,0],p[:,2],hx-.24,hz-.245,.19,.17));dd.append(d)
            for d in dd:targets.append({'POSITION':append(d,'VEC3'),'NORMAL':append(np.zeros_like(d),'VEC3')})
            pr['targets']=targets
            node=nodes[node_map[name]];node['mesh']=len(j['meshes']);j['meshes'].append({'name':name+'_R5cSkin','primitives':[pr],'weights':[0.]*len(NAMES),'extras':{'targetNames':NAMES}})
        mesh(cat+'Body',p,n,idx,col,bodyoff,mats[BODYMAT[cat]])
        fg=plain_face(cat);mesh(cat+'Head',*fg,headoff,facemat)
        for side,letter in ((-1,'L'),(1,'R')):
            for lid in (False,True):
                eg,pivot=eye_face(cat,side,lid);name=cat+('Lid' if lid else 'Eye')+letter
                nodes[node_map[name]]['translation']=(pivot-headoff).tolist()
                mesh(name,*eg,pivot,facemat)
        print(cat,'unified skin',len(p),'verts',len(idx),'triangles','margin',margin,'RBF cond',float(np.linalg.cond(K)))
    j['buffers'][0]['byteLength']=len(binary)
    assert old==bytes(binary[:len(old)])
    j['asset']['generator']='CatNap R5c five authored one-piece implicit plush skins / face projections / smooth GPU curve targets'
    jr=json.dumps(j,separators=(',',':')).encode();jr+=b' '*((-len(jr))%4);binary+=b'\0'*((-len(binary))%4)
    glb=struct.pack('<III',0x46546c67,2,28+len(jr)+len(binary))+struct.pack('<II',len(jr),0x4e4f534a)+jr+struct.pack('<II',len(binary),0x004e4942)+binary
    dst.write_bytes(glb)
    m={'source':FROZEN,'output':sha(glb),'sourceBinSha':sha(old),'sourceBinBytes':len(old),'metrics':meta,'morphNames':NAMES,'morphAmplitude':AMP,'morphTargetsPerPrimitive':len(NAMES),'bytes':len(glb),'newMeshCount':len(j['meshes'])}
    (dst.parent/'soft_basis.json').write_text(json.dumps(m,indent=2),encoding='utf-8')
    print(json.dumps(m,separators=(',',':')))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('src',type=P);a.add_argument('dest',type=P);p=a.parse_args();build(p.src,p.dest)
