"""Six original softly sculpted rainy-night friends and red/cream umbrella.
Six species and costumes follow the local user's story facts only.
Foot root Y=0m. Original role scale is baked into mesh and joint positions.
Gift/umbrella mounts are rigid unit-scale actual attachment points.
"""
from meshcraft import *
from pathlib import Path
W=Path(__file__).resolve().parent
S={"Keeper":1.62,"Fox":1.30,"Mouse":1.16,"Rabbit":1.30,"Kitten":1.00,"Player":1.35}
STYLE={
"Keeper":('bear','fur_bear','coat_gold','collar_gold','muzzle_bear','ear_bear','nose_dark'),
"Fox":('fox','fur_fox','coat_teal','collar_teal','muzzle_cream','ear_fox','nose_dark'),
"Mouse":('mouse','fur_mouse','coat_rose','collar_rose','muzzle_mouse','ear_mouse','nose_dark'),
"Rabbit":('rabbit','fur_rabbit','coat_lilac','collar_lilac','muzzle_cream','ear_rabbit','nose_pink'),
"Kitten":('cat','fur_orange','coat_cream','collar_cream','muzzle_cream','ear_rose','nose_pink'),
"Player":('cat','fur_bluegray','coat_blue','collar_blue','muzzle_cool','ear_rose','nose_pink')}
def sc(name):
    if name=='CastRoot':return 1.
    return S[next(k for k in S if name.startswith(k))]
tree=collections.OrderedDict()
def joint(n,p=None,at=(0,0,0)):tree[n]=(p,at)
joint('CastRoot')
defs={
'fur_bear':('fur','b38b66',0,.91,[.011,.007,.004]),
'fur_fox':('fur','dd8e4a',0,.89,[.014,.008,.004]),
'fur_mouse':('fur','b6abbc',0,.90,[.009,.007,.013]),
'fur_rabbit':('fur','e5d9c8',0,.91,[.010,.008,.006]),
'fur_orange':('fur','e2a45d',0,.91,[.013,.008,.004]),
'fur_bluegray':('fur','a3a8c1',0,.91,[.008,.009,.014]),
'muzzle_bear':('fur','dec4a4',0,.91),
'muzzle_cream':('fur','f3e3cf',0,.92),
'muzzle_mouse':('fur','ddd0d1',0,.92),
'muzzle_cool':('fur','d7d2cf',0,.92),
'coat_gold':('cloth','d7ac55',0,.91),'coat_teal':('cloth','4d9195',0,.91),'coat_rose':('cloth','b95b73',0,.91),
'coat_lilac':('cloth','8d80c7',0,.91),'coat_cream':('cloth','ebdfc8',0,.93),'coat_blue':('cloth','6387bf',0,.91),
'collar_gold':('cloth','ead39b',0,.91),'collar_teal':('cloth','9cc4bb',0,.91),'collar_rose':('cloth','eba7b4',0,.91),
'collar_lilac':('cloth','c6b6e0',0,.91),'collar_cream':('cloth','c9a98a',0,.93),'collar_blue':('cloth','b3c8e1',0,.91),
'button':('felt','e9c08a',0,.84),'button_cool':('felt','dad9df',0,.86),'stitch':('felt','d2b998',0,.88),
'ear_bear':('felt','c79b86',0,.90),'ear_fox':('felt','ac7273',0,.90),'ear_mouse':('felt','e3a8b5',0,.91),'ear_rabbit':('felt','e1adb5',0,.91),'ear_rose':('felt','e5a1a6',0,.90),
'nose_dark':(None,'503637',0,.82),'nose_pink':('felt','c5818e',0,.86),
'eye_dark':(None,'302938',0,.70),'eye_catch':(None,'f8ecd8',0,.69,[.032,.026,.019]),
'cheek_blush':('felt','e4a3a9',0,.91),
'mouth':(None,'74505a',0,.89),'creamstripe':('fur','e3c8b1',0,.92),'orange_stripe':('fur','bb773f',0,.91),'gray_stripe':('fur','797e96',0,.91),
'umbrella_red':('cloth','c95a70',0,.86),'umbrella_cream':('cloth','ead9d5',0,.89),'umbrella_pipe':('felt','c69099',0,.82),'umbrella_rib':('metal','aeb4bd',.26,.63),'umbrella_grip':('felt','754c52',0,.87),'umbrella_cap':('metal','d4ad72',.22,.65)}
defs['cheek_blush']=('felt','e4a3a9',0,.92)
def ringy(node,m,y,rx,rz,cx=0.,cz=0.,rr=.005):
    tube(node,m,[(cx+rx*sin(i*TAU/64),y,cz+rz*cos(i*TAU/64)) for i in range(65)],rr,8,cap=False)
def coat_shape(a,y,x,z,cx,cz,rx,rz):
    f=(y-.12)/.30
    wr=.0032*sin(4*a+f*5.4)*sin(pi*clamp(f))+.0013*sin(7*a+f*8.)
    return x+sin(a)*wr,y+.002*sin(3*a)*sin(pi*clamp(f)),z+cos(a)*wr
def torso(n,f,coat,trim):
    node=n+'Coat'
    rows=[(.114,.011,.010,0,.001),(.126,.134,.098,0,.001),(.153,.159,.118,0,.003),(.206,.158,.118,0,.002),(.275,.150,.110,0,.005),(.337,.144,.107,0,.006),(.388,.129,.098,0,.002),(.416,.105,.084,0,.002),(.443,.076,.066,0,.001),(.456,.009,.009,0,0)]
    volume(node,coat,rows,48,34,coat_shape)
    def pos(a,y):
        rx,rz,cx,cz=tab(rows,y);return coat_shape(a,y,cx+rx*sin(a),cz+rz*cos(a),cx,cz,rx,rz)
    # Real folded neckline and lower hem piping, subtle fabric seams.
    for yy,rr in [(.424,.009),(.142,.006)]:
        tube(node,trim,[pos(i*TAU/64,yy) for i in range(65)],rr,9,cap=False)
    # Two rounded front lapels with fine seam, not a rigid panel.
    for s in [-1,1]:
        cord(node,trim,[(s*.075,.411,.075),(s*.061,.389,.095),(s*.032,.365,.108)],[.007,.006,.003],8,4)
    cord(node,trim,[(.002,.347,.112),(0,.28,.121),(0,.217,.125),(.000,.16,.122)],.0032,7,5)
    for yy in (.332,.275,.219):
        rx,rz,cx,cz=tab(rows,yy)
        globe(node,'button' if n in ('Keeper','Kitten') else 'button_cool',(0,yy,cz+rz+.006),(.011,.011,.005),.015,n=16,v=12)
    if n=='Keeper':
        # Small hand-stitched lower pocket expresses the caretaker's suit.
        for s in [-1,1]:
            cord(node,trim,[(s*.075,.205,.111),(s*.108,.199,.087),(s*.118,.167,.070)],[.004,.004,.003],7,4)
    if n=='Player':
        cord(node,trim,[(-.062,.31,-.104),(0,.29,-.110),(.062,.31,-.104)],.005,8,4)
def face_patch(node,mat,fun,x,y,rx,ry,lift=.001,bulge=.001,origin=(0,0,0)):
    ox,oy,oz=origin
    def fn(u,v):
        a=(u-.5)*TAU;rad=v;px=x+rx*rad*sin(a);py=y+ry*rad*cos(a)
        return px-ox,py-oy,fun(px,py)+lift+bulge*(1-rad*rad)-oz
    grid(node,mat,fn,26,10)
def fc(node,mat,fun,pts,r=.0035,origin=(0,0,0),lift=.005):
    ox,oy,oz=origin
    cord(node,mat,[(x-ox,y-oy,fun(x,y)+lift-oz) for x,y in pts],r,8,5)
def head(n,species,fur,muzzle,inner,nose):
    node=n+'Head'
    if species=='fox':rx=.181;rz=.158;ry=.166
    elif species=='bear':rx=.179;rz=.168;ry=.164
    elif species=='mouse':rx=.162;rz=.157;ry=.158
    elif species=='rabbit':rx=.168;rz=.155;ry=.165
    else:rx=.174;rz=.160;ry=.166
    def bump(x,y):
        cheek=.014*(ga(x,y,-rx*.50,-.053,.053,.058)+ga(x,y,rx*.50,-.053,.053,.058))
        noseb=.021*ga(x,y,0,-.039,.078,.055)
        if species=='fox':noseb+=.028*ga(x,y,0,-.056,.070,.056)
        if species=='mouse':noseb+=.014*ga(x,y,0,-.056,.061,.051)
        return cheek+noseb
    def zfun(x,y):
        return rz*sqrt(max(.015,1-(x/rx)**2-(y/ry)**2))+bump(x,y)
    def fn(u,v):
        a=(u-.5)*TAU;l=(v-.5)*pi
        dx=rx*cos(l)*sin(a);y=ry*sin(l);z=rz*cos(l)*cos(a)
        z+=bump(dx,y)*max(0,cos(a))**1.65
        return dx,y,z
    grid(node,fur,fn,60,36)
    # Front-facing cheeks and distinct muzzle silhouette are curved into
    # the actual soft head instead of detached spherical lumps.
    for side in [-1.,1.]:
        if species=='fox':
            face_patch(node,muzzle,zfun,side*.080,-.062,.088,.056,.0019,.006)
        elif species=='bear':
            face_patch(node,muzzle,zfun,side*.038,-.068,.078,.056,.0018,.004)
        else:
            face_patch(node,muzzle,zfun,side*.039,-.068,.067,.050,.002,.004)
        face_patch(node,'cheek_blush',zfun,side*.119,-.049,.029,.017,.003,.002)
    face_patch(node,nose,zfun,0,-.036,.022 if species!='mouse' else .024,.016,.009,.007)
    # Tiny whisker beads/lines only on small feline faces, not long clutter.
    if species=='cat':
        for side in [-1,1]:
            for i in [0,1,2]:
                xx=side*(.072+.018*i);yy=-.064+(i%2)*.012
                face_patch(node,'mouth',zfun,xx,yy,.004,.0038,.006,.001)
            for jy in [-1.,1.]:
                fc(node,'creamstripe',zfun,[(side*.113,-.063+.012*jy),(side*.143,-.063+.019*jy)],.0022,lift=.004)
        col='orange_stripe' if n=='Kitten' else 'gray_stripe'
        for side in [-1,1]:
            fc(node,col,zfun,[(side*.038,.111),(side*.063,.124),(side*.090,.110)],.005,lift=.002)
    # Three curve groups for true small relaxed/friendly/worried mouths.
    for name,shape in [('Smile',[(0,-.054),(0,-.074),(-.023,-.088),(-.047,-.079)]),('Neutral',[(0,-.054),(0,-.073),(-.022,-.08),(-.042,-.073)]),('Sad',[(0,-.054),(0,-.078),(-.023,-.075),(-.047,-.088)])]:
        q=n+'Mouth'+name;joint(q,node)
        fc(q,'mouth',zfun,shape,.0033,lift=.008)
        fc(q,'mouth',zfun,[(abs(x),y) for x,y in shape[1:]],.0033,lift=.008)
    for sd,Sd in [(-1,'L'),(1,'R')]:
        ex=sd*.070;ey=.025
        origin=(ex,ey,zfun(ex,ey));eye=n+'Eye'+Sd;lid=n+'Lid'+Sd;joint(eye,node,origin);joint(lid,node,origin)
        face_patch(eye,'eye_dark',zfun,ex,ey,.026,.034,.005,.004,origin)
        face_patch(eye,'eye_catch',zfun,ex-.008,ey+.012,.008,.009,.010,.002,origin)
        face_patch(eye,'eye_catch',zfun,ex+.009,ey-.010,.0037,.0043,.009,.001,origin)
        pts=[(ex+mix(-.026,.026,i/18),ey-.014*sin(pi*i/18)) for i in range(19)]
        fc(lid,'eye_dark',zfun,pts,.0043,origin,lift=.009)
        # Eyebrows subtle etched fur, not permanent alarmed eyebrows.
        if species in ('fox','bear','cat'):
            fc(node,'creamstripe',zfun,[(ex-.021,ey+.055),(ex,ey+.062),(ex+.022,ey+.056)],.0032,lift=.003)
    joint(n+'Target',node,(0,.019,rz+.010))
    # Ear forms follow actual triangular or round species silhouette.
    for sd,Sd in [(-1,'L'),(1,'R')]:
        ear=n+'Ear'+Sd
        if species in ('fox','cat'):
            joint(ear,node,(sd*.106,.123,-.011))
            def radius(t):return (.078*(1-t)**.77+.004,.041*(1-t)**.85+.002)
            def point(u,v):
                ang=(u-.5)*TAU;ew,ed=radius(v)
                return sd*.038*v+ew*sin(ang),.178*v,-.011*v+ed*cos(ang)
            grid(ear,fur,point,30,22)
            def inset(u,v):
                tt=.16+.76*v;ew,ed=radius(tt);f=(2*u-1)*.67*sin(pi*(.08+.84*v))**.4
                return sd*.038*tt+ew*f,.178*tt,-.011*tt+ed*sqrt(1-f*f)+.0026
            grid(ear,inner,inset,18,14,periodic=False)
        elif species=='rabbit':
            joint(ear,node,(sd*.069,.132,-.015))
            row=[(0,.030,.022,0,0),(.039,.043,.024,sd*.005,-.001),(.105,.049,.031,sd*.015,-.005),(.191,.044,.029,sd*.020,-.008),(.244,.025,.018,sd*.023,-.009),(.268,.003,.003,sd*.027,-.010)]
            volume(ear,fur,row,34,32)
            def iv(u,v):
                yy=.035+.212*v;ew,ed,cx,cz=tab(row,yy);f=(2*u-1)*.68*sin(pi*(.08+.84*v))**.38
                return cx+ew*f,yy,cz+ed*sqrt(1-f*f)+.0024
            grid(ear,inner,iv,20,20,periodic=False)
        else:
            r=.072 if species=='bear' else .087
            joint(ear,node,(sd*(.134 if species=='mouse' else .123),.127,-.014))
            globe(ear,fur,(0,.014,0),(r,r*1.03,r*.54),.015,n=34,v=24)
            globe(ear,inner,(0,.014,r*.420),(r*.69,r*.72,r*.15),.015,n=28,v=18)
def paw_leg(n,fur):
    for s,Sd in [(-1,'L'),(1,'R')]:
        leg=n+'Leg'+Sd;joint(leg,n+'Body',(s*.075,.170,.0))
        row=[(-.134,.032,.033,0,.006),(-.11,.039,.038,0,.003),(-.046,.042,.041,0,0),(.000,.039,.040,0,0),(.022,.010,.012,0,0)]
        volume(leg,fur,row,26,20)
        # Plush actual foot and ground contact. y=-.170 at the bottom.
        row2=[(-.066,.006,.006,0,-.133),(-.056,.031,.027,0,-.134),(-.026,.048,.033,0,-.137),(.024,.051,.033,0,-.137),(.073,.047,.030,0,-.136),(.102,.028,.019,0,-.130),(.110,.005,.005,0,-.129)]
        section_z(leg,fur,row2,32,22)
        for j in [-1,1]:
            globe(leg,fur,(j*.019,-.118,.087),(.020,.016,.018),.01,n=17,v=12)
def sleeves(n,fur,coat,trim):
    for sd,Sd in [(-1,'L'),(1,'R')]:
        upper=n+'Upper'+Sd;lower=n+'Lower'+Sd;hand=n+'Hand'+Sd
        joint(upper,n+'Body',(sd*.118,.367,.010));joint(lower,n+'Body',(sd*.16,.286,.043));joint(hand,n+'Body',(sd*.170,.215,.105))
        row=[(-.010,.014,.013,0,0),(.007,.038,.033,0,0),(.030,.041,.036,0,0),(.080,.038,.033,0,.002),(.118,.032,.028,0,.002),(.130,.018,.016,0,0)]
        volume(upper,coat,row,28,20)
        row2=[(-.013,.015,.015,0,0),(.000,.030,.028,0,0),(.034,.034,.031,0,.004),(.076,.030,.029,0,.002),(.112,.028,.026,0,0),(.126,.016,.016,0,0)]
        volume(lower,coat,row2,28,20)
        ringy(lower,trim,.110,.030,.028,rr=.0042)
        globe(hand,fur,(0,0,0),(.037,.041,.039),.025,n=30,v=20)
        globe(hand,fur,(sd*.019,.003,.016),(.025,.029,.028),.018,n=22,v=15)
def tail(n,species,fur,muzzle):
    node=n+'Tail';joint(node,n+'Body',(0,.195,-.125))
    if species=='fox':
        cord(node,fur,[(0,0,0),(.006,.036,-.082),(.013,.075,-.150),(.019,.113,-.220),(.025,.151,-.276)],[.041,.069,.087,.081,.065],28,7)
        cord(node,muzzle,[(.025,.151,-.274),(.030,.173,-.318),(.035,.196,-.354),(.031,.206,-.365)],[.065,.050,.026,.003],28,7)
    elif species=='mouse':
        cord(node,fur,[(0,0,0),(.018,-.045,-.045),(.038,-.040,-.115),(.073,-.016,-.157),(.116,.020,-.150)],[.023,.019,.016,.012,.004],16,7)
    elif species=='rabbit':
        globe(node,fur,(0,.019,-.037),(.062,.057,.063),.035,n=34,v=22)
    elif species=='cat':
        cord(node,fur,[(0,0,0),(.015,.025,-.075),(.038,.066,-.137),(.064,.120,-.155),(.079,.154,-.131)],[.041,.039,.034,.025,.005],20,7)
    else:globe(node,fur,(0,.014,-.025),(.058,.049,.056),.028,n=30,v=21)
for n,(species,fur,coat,trim,muzzle,inner,nose) in STYLE.items():
    joint(n,'CastRoot');joint(n+'Body',n);joint(n+'Coat',n+'Body');joint(n+'Head',n+'Body',(0,.540,.022))
    torso(n,fur,coat,trim);paw_leg(n,fur);sleeves(n,fur,coat,trim);head(n,species,fur,muzzle,inner,nose);tail(n,species,fur,muzzle)
    if n in ('Fox','Rabbit'):
        joint(n+'GiftMount',n+'Body',(0,.164,.225))
    if n=='Mouse':
        # The actual hat's lowest feet sit around crown (not a floating toy).
        joint(n+'HatMount',n+'Head',(0,.105,-.006))
    if n=='Keeper':
        joint('KeeperUmbrellaMount',n+'Body',(.203,.290,.149))
        joint('KeeperUmbrella','KeeperUmbrellaMount')
        joint('KeeperUmbrellaCanopy','KeeperUmbrella',(0,.662,0))
        # Actual metal pole comes up through the hand clasp. Small curved
        # red leather handle below the wrist.
        cord('KeeperUmbrella','umbrella_rib',[(0,-.035,0),(0,.17,0),(0,.50,0),(0,.70,0)],.007,12,4)
        cord('KeeperUmbrella','umbrella_grip',[(0,.044,0),(0,-.058,0),(.024,-.083,0),(.063,-.078,0),(.076,-.046,0)],[.012,.012,.011,.010,.007],14,6)
        # Eight matching curved red-and-cream textile panels with visible
        # stitched seams, gently scalloped umbrella lips and rounded cap.
        for j in range(8):
            mat='umbrella_red' if j%2==0 else 'umbrella_cream'
            def canopy(u,v):
                a=(j+u)*TAU/8
                r=.403*v
                y=.048-.123*v**1.67-.009*cos(8*a)*v**3
                return r*sin(a),y,r*cos(a)
            grid('KeeperUmbrellaCanopy',mat,canopy,22,28,flip=True,periodic=False)
            a=j*TAU/8
            pts=[(.403*v*sin(a),.048-.123*v**1.67-.009*v**3,.403*v*cos(a)) for v in np.linspace(.018,1,32)]
            cord('KeeperUmbrellaCanopy','umbrella_pipe',[(x,y+.003,z) for x,y,z in pts],.0022,7,3)
        pts=[(.403*sin(a),.048-.123-.009*cos(8*a),.403*cos(a)) for a in np.linspace(0,TAU,129)]
        tube('KeeperUmbrellaCanopy','umbrella_pipe',pts,.0034,8,cap=False)
        globe('KeeperUmbrellaCanopy','umbrella_cap',(0,.059,0),(.021,.023,.021),n=24,v=16)
# Measure exact actor bounds, excluding visible/future umbrella, and floor.
for n in S:
    local={}
    for key,(par,xyz) in tree.items():
        if key.startswith(n):local[key]=np.array(xyz)+(local.get(par,np.zeros(3)))
    pp=np.concatenate([p+local[node] for (node,m),chunks in data.items() if node.startswith(n) and 'Umbrella' not in node for p,nn,uv,cc,t in chunks])
    lo=pp.min(axis=0)*S[n];hi=pp.max(axis=0)*S[n]
    print('NEON_ACTOR_ENVELOPE',n,lo.tolist(),hi.tolist(),'size',(hi-lo).tolist())
    assert lo[1]>-.005 and hi[1]<1.40
export(W/'Cast.glb',tree,defs,sc,verify='--verify-rebuild' in sys.argv)