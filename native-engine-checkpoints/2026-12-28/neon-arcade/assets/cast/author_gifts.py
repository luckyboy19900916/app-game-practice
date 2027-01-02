"""Original three requested plush prizes. All have foot root Y0, +Z face.
Actual triangle-plane radial support is reported for the physical claws.
Target height roughly .36-.40m, no artificial collision-sized invisible toy.
"""
from meshcraft import *
from pathlib import Path
W=Path(__file__).resolve().parent
defs={
'star_gold':('felt','e9b949',0,.90,[.015,.010,.004]),'star_piping':('felt','bd8239',0,.91),
'octo_violet':('felt','a77bd4',0,.91,[.012,.006,.018]),'octo_inner':('felt','d4addf',0,.91),'octo_spot':('felt','d6b4e4',0,.91),
'dino_green':('felt','75bc80',0,.91,[.005,.012,.007]),'dino_belly':('felt','cddd99',0,.91),'dino_plate':('felt','d9a15c',0,.91),
'toy_eye':(None,'352b3a',0,.81),'toy_catch':(None,'f9ecd8',0,.78,[.028,.024,.019]),'toy_blush':('felt','df9da7',0,.92),'toy_mouth':(None,'694b46',0,.86)}
def front_patch(node,mat,zfun,x,y,rx,ry,lift=.001,bulge=.002):
    def fn(u,v):
        a=(u-.5)*TAU;rad=v;px=x+rx*rad*sin(a);py=y+ry*rad*cos(a)
        return px,py,zfun(px,py)+lift+bulge*(1-v*v)
    grid(node,mat,fn,26,10)
def face(node,zfun,cy,spread=.049,eye=.020,smile=True):
    for s in [-1,1]:
        x=s*spread
        front_patch(node,'toy_eye',zfun,x,cy,eye*.82,eye,.003,.002)
        front_patch(node,'toy_catch',zfun,x-.005,cy+.008,eye*.28,eye*.29,.007,.001)
        front_patch(node,'toy_blush',zfun,s*(spread+.036),cy-.027,.021,.011,.003,.001)
    w=.028
    pts=[(mix(-w,w,i/18),cy-.040-.009*sin(pi*i/18)) for i in range(19)]
    cord(node,'toy_mouth',[(x,y,zfun(x,y)+.004) for x,y in pts],.0033,7,3)
def star(node):
    centre=.186;depth=.106;ys=1.095
    def r(a):return .132+.043*cos(5*a)+.007*cos(10*a)
    def fn(u,v):
        a=(u-.5)*TAU;l=(v-.5)*pi
        rr=r(a)*cos(l)
        return rr*sin(a),centre+ys*rr*cos(a),depth*sin(l)*(1-.026*cos(5*a)*cos(l)**2)
    grid(node,'star_gold',fn,106,58,flip=True)
    def sf(x,y):
        dy=(y-centre)/ys;a=atan2(x,dy);rr=sqrt(x*x+dy*dy)/r(a)
        return depth*sqrt(max(.020,1-rr*rr))
    face(node,sf,.205,.048,.018)
    pts=[]
    for i in range(121):
        a=i*TAU/120;rr=r(a)*.967
        pts.append((rr*sin(a),centre+ys*rr*cos(a),.023))
    tube(node,'star_piping',pts,.0029,7,cap=False)
def octo(node):
    rows=[(.066,.032,.034,0,0),(.086,.086,.086,0,0),(.108,.122,.120,0,0),(.158,.151,.145,0,0),(.217,.157,.150,0,0),(.263,.143,.137,0,.001),(.311,.113,.108,0,.001),(.349,.064,.062,0,0),(.369,.006,.006,0,0)]
    volume(node,'octo_violet',rows,68,48)
    def zf(x,y):
        rx,rz,cx,cz=tab(rows,clamp(y,rows[0][0],rows[-1][0]))
        return cz+rz*sqrt(max(.02,1-(x-cx)**2/max(1e-7,rx*rx)))
    face(node,zf,.212,.055,.021)
    for x,y,r in [(-.053,.299,.019),(.021,.326,.016),(.077,.285,.012)]:
        front_patch(node,'octo_spot',zf,x,y,r,r*.69,.002,.0015)
    for i in range(7):
        a=(i+.21)*TAU/7;v=np.array((sin(a),0,cos(a)));side=np.array((cos(a),0,-sin(a)))
        path=[v*.079+np.array((0,.105,0)),v*.119+np.array((0,.072,0)),v*.145+side*.008+np.array((0,.044,0)),v*.159+side*.014+np.array((0,.031,0)),v*.153+side*.018+np.array((0,.034,0))]
        cord(node,'octo_violet',path,[.041,.040,.033,.025,.008],18,6)
def dino(node):
    rows=[(.021,.012,.014,0,-.017),(.037,.068,.064,0,-.020),(.071,.101,.094,0,-.020),(.118,.121,.109,0,-.019),(.166,.123,.113,0,-.014),(.207,.112,.106,0,-.004),(.246,.081,.079,0,.006),(.263,.010,.012,0,.011)]
    volume(node,'dino_green',rows,62,38)
    def bz(x,y):
        rx,rz,cx,cz=tab(rows,clamp(y,rows[0][0],rows[-1][0]));return cz+rz*sqrt(max(.02,1-(x/rx)**2))
    front_patch(node,'dino_belly',bz,0,.132,.078,.090,.0028,.004)
    hrows=[(.181,.018,.018,0,.025),(.194,.080,.076,0,.032),(.223,.112,.100,0,.044),(.269,.116,.109,0,.045),(.305,.108,.104,0,.034),(.346,.079,.080,0,.026),(.374,.041,.045,0,.024),(.385,.007,.008,0,.021)]
    def shaped(a,y,x,z,cx,cz,rx,rz):
        z+=.028*max(0,cos(a))**1.8*exp(-((y-.241)/.033)**2)
        return x,y,z
    volume(node,'dino_green',hrows,66,48,shaped)
    def dz(x,y):
        rx,rz,cx,cz=tab(hrows,clamp(y,hrows[0][0],hrows[-1][0]));a=asin(clamp(x/max(.006,rx),-.999,.999))
        return shaped(a,y,x,cz+rz*cos(a),cx,cz,rx,rz)[2]
    face(node,dz,.294,.051,.019)
    for s in [-1,1]:
        # Tiny soft stitched toes and folded forepaws.
        cord(node,'dino_green',[(s*.065,.088,.022),(s*.088,.043,.061),(s*.088,.038,.104)],[.037,.035,.022],17,5)
        globe(node,'dino_green',(s*.087,.037,.101),(.043,.030,.051),.022,n=30,v=20)
        cord(node,'dino_green',[(s*.093,.170,.039),(s*.118,.150,.077),(s*.103,.136,.092)],[.033,.031,.014],16,5)
    cord(node,'dino_green',[(0,.108,-.079),(0,.079,-.124),(.011,.062,-.162),(.019,.068,-.183)],[.046,.036,.024,.007],22,6)
    # Rounded little fleecy back plates, never spikes or weapon shapes.
    for x,y,z,s in [(0,.348,-.040,.032),(0,.282,-.070,.034),(0,.218,-.101,.030),(0,.160,-.112,.027),(0,.105,-.140,.022)]:
        globe(node,'dino_plate',(x,y,z),(.020,s,.020),.03,n=24,v=16)

def support_at(node,y,angle,offset):
    # Actual triangle-plane intersections followed by radial 2D ray
    # intersections. Positive support means real mesh, not invisible bounds.
    ray=np.array((cos(angle),sin(angle)));best=0.
    def cross(p,q):return p[0]*q[1]-p[1]*q[0]
    for (n,mt),parts in data.items():
        if n!=node:continue
        for p,nn,uv,c,tri in parts:
            a=p[tri]+offset
            ids=np.where((a[:,:,1].min(axis=1)<y)&(a[:,:,1].max(axis=1)>y))[0]
            for j in ids:
                tr=a[j];pts=[]
                for k in range(3):
                    q=tr[k];r=tr[(k+1)%3]
                    if (q[1]<y)!=(r[1]<y):
                        f=(y-q[1])/(r[1]-q[1]);pts.append((q+f*(r-q))[[0,2]])
                if len(pts)!=2:continue
                p0,p1=pts;seg=p1-p0;den=cross(ray,seg)
                if abs(den)<1e-10:continue
                t=cross(p0,seg)/den;u=cross(p0,ray)/den
                if t>=0 and -1e-6<=u<=1+1e-6:best=max(best,float(t))
    return best
records={}
for name,build,grip in [('GiftStar',star,.20),('GiftOcto',octo,.22),('GiftDino',dino,.21)]:
    clear()
    node=name+'Mesh';build(node)
    p=np.concatenate([pp for (n,m),parts in data.items() for pp,nn,uv,c,t in parts])
    lo=p.min(axis=0).astype(float);hi=p.max(axis=0).astype(float)
    off=np.array((0.,-lo[1],0.))
    lo+=off;hi+=off
    # All mesh and its physical grab/retrieve anchors are rooted in the
    # actual mesh's lowest vertex plane. No external role scale.
    tree=collections.OrderedDict([(name,(None,(0,0,0))),(node,(name,tuple(off))),('GripCenter',(name,(0,grip,0))),('GrabTop',(name,(0,float(hi[1]),0)))])
    use={m:defs[m] for (n,m) in data}
    assert hi[0]-lo[0]<.38 and hi[2]-lo[2]<.39 and .31<hi[1]<.43,(name,lo,hi)
    heights=[.16,.18,.20,.22,.24,.26,grip]
    radial={}
    for yy in heights:
        vals=[support_at(node,yy,k*TAU/18,off) for k in range(18)]
        vals=[round(x,6) for x in vals]
        radial[str(round(yy,3))]={"min":min(vals),"max":max(vals),"supports_20deg":vals}
    assert radial[str(round(grip,3))]["min"]>.075,(name,radial)
    rec={"min":lo.tolist(),"max":hi.tolist(),"size":(hi-lo).tolist(),"grip_y":grip,"grab_top_y":float(hi[1]),"radial_slices":radial}
    records[name]=rec
    export(W/(name+'.glb'),tree,use,verify='--verify-rebuild' in sys.argv)
print('NEON_GIFT_TRUE_MESH_CONTACTS',json.dumps(records))
if '--verify-rebuild' not in sys.argv:(W/'gift_envelopes.json').write_text(json.dumps(records,indent=2))