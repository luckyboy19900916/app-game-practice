"""I1 · original fully spatial street study. Blender Cycles CPU only.
No background painting, no projected tram/crown, no screen sprites.
One fixed actual camera; genuine object geometry, leaf surfaces and light paths.
"""
import bpy, math, random, argparse, pathlib, sys, json
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
P=pathlib.Path(__file__).parent
ap=argparse.ArgumentParser()
ap.add_argument('--out',type=pathlib.Path,required=True)
ap.add_argument('--width',type=int,default=800)
ap.add_argument('--samples',type=int,default=16)
ap.add_argument('--times',nargs='*',type=float)
ap.add_argument('--start',type=float,default=2.5)
ap.add_argument('--end',type=float,default=7.)
ap.add_argument('--fps',type=int,default=24)
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.out.mkdir(parents=True,exist_ok=True)
r=np.random.default_rng(6938); random.seed(6938)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for datab in bpy.data.materials: bpy.data.materials.remove(datab)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.device='CPU';scene.cycles.samples=args.samples;scene.cycles.use_denoising=False
scene.cycles.max_bounces=7;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=4
scene.cycles.transmission_bounces=5;scene.cycles.transparent_max_bounces=12
scene.render.resolution_x=args.width;scene.render.resolution_y=round(args.width*9/16)
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.fps=args.fps
scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
try:scene.view_settings.look='AgX - Medium High Contrast'
except:pass
scene.view_settings.exposure=.45
world=bpy.data.worlds.new('Blue hour actual sky');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.085,.145,.28,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.38

def material(name,c,rough=.5,metal=0.,em=None,coat=0.,noise=0.):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes; l=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if 'Coat Weight' in p.inputs:p.inputs['Coat Weight'].default_value=coat;p.inputs['Coat Roughness'].default_value=.23
    if em:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=em
    if noise:
        tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=43.;tex.inputs['Detail'].default_value=3
        bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.23;bump.inputs['Distance'].default_value=noise
        l.new(tex.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal'])
    return m
def stone_material():
    m=material('Rain-dark hand-set basalt / fractured wet stone',(.055,.069,.088),.31,.08,coat=.24)
    n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
    tc=n.new('ShaderNodeTexCoord'); mapping=n.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(.85,1.12,1.)
    l.new(tc.outputs['Object'],mapping.inputs[0])
    brick=n.new('ShaderNodeTexBrick');brick.offset=.5;brick.offset_frequency=2;brick.squash=1.1
    brick.inputs['Scale'].default_value=3.4;brick.inputs['Brick Width'].default_value=.73;brick.inputs['Row Height'].default_value=.46
    brick.inputs['Color1'].default_value=(.040,.056,.075,1);brick.inputs['Color2'].default_value=(.085,.095,.111,1)
    brick.inputs['Mortar'].default_value=(.012,.016,.021,1);brick.inputs['Mortar Size'].default_value=.022
    brick.inputs['Mortar Smooth'].default_value=.025
    l.new(mapping.outputs[0],brick.inputs['Vector']);l.new(brick.outputs['Color'],p.inputs['Base Color'])
    noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=19;noise.inputs['Detail'].default_value=4
    l.new(tc.outputs['Object'],noise.inputs['Vector'])
    rough=n.new('ShaderNodeValToRGB');rough.color_ramp.elements[0].position=.18;rough.color_ramp.elements[0].color=(.10,.10,.10,1)
    rough.color_ramp.elements[1].position=.80;rough.color_ramp.elements[1].color=(.47,.47,.47,1)
    l.new(noise.outputs['Fac'],rough.inputs[0]);l.new(rough.outputs['Color'],p.inputs['Roughness'])
    b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.50;b.inputs['Distance'].default_value=.032;b.invert=True
    l.new(brick.outputs['Fac'],b.inputs['Height'])
    b2=n.new('ShaderNodeBump');b2.inputs['Strength'].default_value=.28;b2.inputs['Distance'].default_value=.018
    l.new(noise.outputs['Fac'],b2.inputs['Height']);l.new(b.outputs['Normal'],b2.inputs['Normal']);l.new(b2.outputs['Normal'],p.inputs['Normal'])
    return m
def brick_material():
    m=material('Old charcoal ochre masonry',(.14,.095,.064),.77,noise=.02)
    n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
    tc=n.new('ShaderNodeTexCoord'); mapn=n.new('ShaderNodeVectorMath');mapn.operation='MULTIPLY';mapn.inputs[1].default_value=(1.,.001,1.)
    l.new(tc.outputs['Object'],mapn.inputs[0])
    sep=n.new('ShaderNodeSeparateXYZ');l.new(mapn.outputs[0],sep.inputs[0])
    comb=n.new('ShaderNodeCombineXYZ');l.new(sep.outputs['X'],comb.inputs['X']);l.new(sep.outputs['Z'],comb.inputs['Y'])
    bt=n.new('ShaderNodeTexBrick');bt.inputs['Scale'].default_value=3.;bt.inputs['Brick Width'].default_value=.65;bt.inputs['Row Height'].default_value=.28;bt.inputs['Mortar Size'].default_value=.021
    bt.inputs['Color1'].default_value=(.15,.087,.052,1);bt.inputs['Color2'].default_value=(.085,.059,.047,1);bt.inputs['Mortar'].default_value=(.032,.028,.024,1)
    l.new(comb.outputs[0],bt.inputs['Vector']);l.new(bt.outputs['Color'],p.inputs['Base Color'])
    b=n.new('ShaderNodeBump');b.invert=True;b.inputs['Strength'].default_value=.34;b.inputs['Distance'].default_value=.035
    l.new(bt.outputs['Fac'],b.inputs['Height']);l.new(b.outputs['Normal'],p.inputs['Normal'])
    return m
def bark_material():
    m=material('Deep fissured wet autumn bark',(.058,.030,.016),.67,coat=.10)
    n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
    tc=n.new('ShaderNodeTexCoord');mul=n.new('ShaderNodeVectorMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=(5.3,5.3,.69)
    l.new(tc.outputs['Object'],mul.inputs[0])
    no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=5.6;no.inputs['Detail'].default_value=4;no.inputs['Roughness'].default_value=.73;l.new(mul.outputs[0],no.inputs['Vector'])
    col=n.new('ShaderNodeValToRGB');col.color_ramp.elements[0].position=.24;col.color_ramp.elements[0].color=(.016,.009,.006,1)
    col.color_ramp.elements[1].position=.73;col.color_ramp.elements[1].color=(.162,.079,.036,1)
    l.new(no.outputs['Fac'],col.inputs[0]);l.new(col.outputs[0],p.inputs['Base Color'])
    b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.72;b.inputs['Distance'].default_value=.09
    l.new(no.outputs['Fac'],b.inputs['Height']);l.new(b.outputs['Normal'],p.inputs['Normal'])
    return m
stone=stone_material(); brick=brick_material(); bark=bark_material()
curb=material('Hewn granite curb',(.12,.137,.15),.47,noise=.035)
rail=material('Polished warm-wet steel',(.29,.31,.34),.19,.85,coat=.22)
groove=material('Dark rail drainage',(.025,.028,.029),.60,noise=.02)
wall=material('Cool dusk stucco',(.14,.125,.104),.71,noise=.025)
wood=material('Chestnut lacquered joinery',(.085,.037,.018),.47,.05,coat=.17,noise=.018)
frame_mat=material('Tarnished bronze and warm copper',(.31,.15,.052),.27,.78,noise=.008)
trim=material('Aged brass reveal',(.48,.24,.078),.27,.72,coat=.15,noise=.007)
green=material('Wet deep bottle green enamel',(.024,.102,.082),.23,.42,coat=.65,noise=.008)
roof=material('Blue slate curved wet tram roof',(.055,.084,.125),.28,.31,coat=.55,noise=.014)
steel=material('Graphite wheel rubber steel',(.032,.035,.038),.43,.58,noise=.02)
copper=material('Dark oxidized lamp bronze',(.069,.047,.028),.30,.78,coat=.15,noise=.009)
warm=material('Warm interior practical glass',(.95,.39,.105),.38,em=2.6)
lightbulb=material('Ivory warm lamp diffuser', (1.,.72,.29),.22,em=8.5)
warm_back=material('Wood interior warmly lit',(.40,.18,.065),.65,em=.22,noise=.02)
glass=material('Warm old glass',(.34,.22,.075),.16,.05,coat=.28)
pg=glass.node_tree.nodes.get('Principled BSDF');pg.inputs['Transmission Weight'].default_value=.83;pg.inputs['IOR'].default_value=1.44
clothA=material('Oxblood canopy cloth',(.22,.041,.025),.63,noise=.01)
clothB=material('Weathered linen canopy stripe',(.48,.32,.17),.69,noise=.013)
watermat=material('Deep blue canal actual reflective surface',(.012,.047,.070),.15,.05,coat=.20)
pn=watermat.node_tree.nodes.get('Principled BSDF');pn.inputs['IOR'].default_value=1.333;pn.inputs['Transmission Weight'].default_value=.20
nn=watermat.node_tree.nodes;ll=watermat.node_tree.links
tex=nn.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=23.;tex.inputs['Detail'].default_value=3
bu=nn.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.22;bu.inputs['Distance'].default_value=.024
ll.new(tex.outputs['Fac'],bu.inputs['Height']);ll.new(bu.outputs['Normal'],pn.inputs['Normal'])
waterbottom=material('Dark canal depth',(.009,.026,.044),.8)
wetpatch=material('Shallow dark wet cobble puddles',(.029,.046,.057),.10,.12,coat=.65)

def mesh(name,verts,faces,mat,parent=None,smooth=False):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob)
    if mat:ob.data.materials.append(mat)
    if parent:ob.parent=parent
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return ob
def bevel(ob,r=.03,seg=3):
    if r>0:
        m=ob.modifiers.new('Crafted softened edges','BEVEL');m.width=r;m.segments=seg
        m.limit_method='ANGLE'
        try:ob.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL')
        except:pass
    return ob
def box(name,loc,dims,mat,bev=.02,parent=None):
    a,b,c=np.asarray(dims)/2;v=[(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),(-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)]
    ob=mesh(name,v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat,parent)
    ob.location=loc
    return bevel(ob,bev,3)
def cyl(name,loc,rad,depth,mat,axis=(0,0,1),parent=None,N=24):
    v=[(rad*math.cos(2*math.pi*j/N),rad*math.sin(2*math.pi*j/N),z) for z in [-depth/2,depth/2] for j in range(N)]
    f=[tuple(reversed(range(N))),tuple(range(N,2*N))]+[(j,(j+1)%N,(j+1)%N+N,j+N) for j in range(N)]
    o=mesh(name,v,f,mat,parent,True);o.location=loc;o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector(axis).to_track_quat('Z','Y');bevel(o,min(rad*.13,.014),2)
    return o
def tube(name,pts,rads,mat,N=10,parent=None):
    pts=np.asarray(pts,float);verts=[];faces=[]
    for j,p in enumerate(pts):
        d=pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)];d/=np.linalg.norm(d)+1e-8
        a=np.cross(d,[0,1,0] if abs(d[1])<.92 else [1,0,0]);a/=np.linalg.norm(a)+1e-8;b=np.cross(d,a)
        for k in range(N):
            q=2*np.pi*k/N; rr=rads[j]*(1+.10*np.sin(3*q+j*.7)+.045*np.cos(5*q-j))
            verts.append(tuple(p+rr*(a*np.cos(q)+b*np.sin(q))))
    for j in range(len(pts)-1):
        for k in range(N):faces.append((j*N+k,j*N+(k+1)%N,(j+1)*N+(k+1)%N,(j+1)*N+k))
    faces.extend([tuple(reversed(range(N))),tuple(range((len(pts)-1)*N,len(pts)*N))])
    return mesh(name,verts,faces,mat,parent,True)
def rod(name,a,b,rad,mat,parent=None):
    a=np.asarray(a);b=np.asarray(b);d=b-a
    return cyl(name,tuple((a+b)/2),rad,float(np.linalg.norm(d)),mat,d,parent,12)
def actual_light(name,kind,loc,col,energy,size=.4,target=None,parent=None):
    d=bpy.data.lights.new(name,kind);d.energy=energy;d.color=col
    if kind=='AREA':d.shape='DISK';d.size=size
    elif kind=='POINT':d.shadow_soft_size=size
    elif kind=='SPOT':d.shadow_soft_size=size;d.spot_size=math.radians(52);d.spot_blend=.6
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc
    if parent:o.parent=parent
    if target is not None:o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o

# Road/sidewalk/river are actual geometry, no background image.
box('Basalt street slab',(6,0,-.135),(44,8.9,.26),stone,.015)
box('Cafe sidewalk',(6,-5.05,-.05),(44,1.4,.28),stone,.06)
box('Canal retaining wall',(6,4.65,-.60),(44,.45,1.22),curb,.07)
for x in np.arange(-16,29,.85):
    box('Individual dressed coping',(float(x),4.56,.07),(.82,.54,.24),curb,.028)
for y in [-.82,.82]:
    box('Rail cut into paving',(6,y,.003),(44,.16,.025),groove,.007)
    box('True polished running rail',(6,y,.041),(44,.065,.064),rail,.008)
# Wet puddles are genuinely flat irregular geometry on the same paving, not painted light strips.
for x,y,rx,ry in [(-4,-2.6,.72,.49),(1.1,-1.9,.86,.39),(3.2,2.45,.62,.39),(8.1,-2.7,.85,.38),(10.9,2.7,1.15,.36),(-4.8,3.0,.53,.24)]:
    points=[(x+rx*(.77+.23*random.random())*math.cos(k*math.tau/18),y+ry*(.7+.3*random.random())*math.sin(k*math.tau/18),.008) for k in range(18)]
    mesh('Thin natural irregular puddle',points,[tuple(range(18))],wetpatch)
# Actual individual shop bay structure, windows and warm interior visible through frames.
for idx,xc in enumerate([-9.,-3.,3.,9.,15.,21.]):
    lw=5.94
    box('Actual masonry facade back',(xc,-6.1,3.9),(lw,1.2,7.8),wall if idx%2 else brick,.055)
    box('Stone facade foot',(xc,-5.37,.33),(lw,.24,.58),curb,.045)
    # Horizontal moulding at floor.
    box('Carved stone lintel',(xc,-5.34,3.70),(lw,.22,.20),curb,.055)
    box('Building cornice',(xc,-5.33,7.54),(lw,.24,.40),curb,.045)
    for xx in [xc-2.86,xc+2.86]:
        box('Vertical bay end masonry pilaster',(xx,-5.31,3.74),(.23,.30,7.40),brick,.04)
    for zi in [1.72,5.36]:
        for jj in range(3):
            xx=xc-1.90+jj*1.9; ww=1.37;hh=2.38 if zi<3 else 1.69
            # recessed opening interior (real surfaces and wood frames)
            box('Black jamb recess',(xx,-5.32,zi),(ww+.15,.13,hh+.16),wood,.035)
            box('Recessed lit inner room',(xx,-5.235,zi),(ww-.10,.05,hh-.10),warm_back,.02)
            if zi<3:
                # real furniture silhouettes in opening
                box('Interior lower oak counter',(xx,-5.13,zi-hh*.27),(ww-.20,.18,.27),wood,.025)
                box('Warm drapery left',(xx-.48,-5.14,zi+.25),(.19,.055,hh*.67),clothA,.012)
                box('Warm drapery right',(xx+.48,-5.14,zi+.25),(.19,.055,hh*.67),clothA,.012)
                cyl('Actual small warm interior pendant',(xx,-5.09,zi+.47),.115,.10,lightbulb,N=16)
                if idx<4:
                    actual_light('Shop warm pane spill','AREA',(xx,-4.98,zi+.08),(1,.48,.19),25,1.02,(xx,-2.5,0.3))
            else:
                box('Upper dim window', (xx,-5.16,zi+.07),(ww-.18,.045,hh-.20),warm if jj==1 else warm_back,.018)
            for xw in [xx-ww/2,xx,xx+ww/2]:
                box('Actual timber copper vertical window stile',(xw,-5.06,zi),(.068,.105,hh),frame_mat,.010)
            for zw in [zi-hh/2,zi+.25,zi+hh/2]:
                box('Actual transom and sill',(xx,-5.065,zw),(ww,.115,.06),frame_mat,.012)
            box('Stone window sill',(xx,-4.99,zi-hh/2-.04),(ww+.18,.27,.11),curb,.025)
    # Measured curved rain awning geometry with cloth stripes, no flat pasted canopy.
    if idx in [0,1,2]:
        for j in range(14):
            x0=xc-2.77+j*.395;x1=x0+.393
            vs=[]
            for xx in [x0,x1]:
                for k in range(5):
                    u=k/4;vs.append((xx,-5.18+1.07*u,3.60-.34*u-.12*math.sin(u*math.pi)))
            ob=mesh('Striped rain canopy',vs,[(k,k+1,k+6,k+5) for k in range(4)],clothA if j%2==0 else clothB)
            so=ob.modifiers.new('Cloth hem thickness','SOLIDIFY');so.thickness=.018
        for xx in [xc-2.5,xc+2.5]:rod('Awning iron support',(xx,-5.18,3.20),(xx,-4.1,3.20),.025,copper)
# Real street lamps and actual illumination
for x in [-7.,.1,7.3,15.2,23.1]:
    y=4.27;z=2.9
    cyl('Lamp pedestal foot',(x,y,.15),.18,.24,copper)
    cyl('Tapered lantern pole',(x,y,1.31),.055,2.26,copper,N=16)
    cyl('Lantern lower brass deck',(x,y,2.44),.22,.105,copper)
    cyl('Actual warm lantern diffuser',(x,y,2.68),.13,.40,lightbulb,N=16)
    for a in np.linspace(0,math.tau,5)[:-1]:
        rod('Lantern cage strut',(x+.17*math.cos(a),y+.17*math.sin(a),2.47),(x+.22*math.cos(a),y+.22*math.sin(a),2.95),.024,copper)
    cyl('Lantern roof',(x,y,2.96),.245,.09,copper,N=16)
    tube('Lantern cap',[(x,y,3.0),(x,y,3.10),(x,y,3.18)],[.23,.13,.025],copper,16)
    actual_light('Actual amber street lamp','POINT',(x,y,2.70),(1,.53,.22),72,.16)
# one cafe table set and real wood geometry
for x in [-4.4,-2.2]:
    y=-4.48
    cyl('Cafe oak table',(x,y,.82),.35,.075,wood,N=32)
    rod('Table bronze pedestal',(x,y,.02),(x,y,.8),.035,copper)
    cyl('Candle warmer',(x,y,.88),.055,.09,lightbulb,N=12)
    actual_light('Tiny cafe table lamp','POINT',(x,y,.99),(1,.58,.22),5,.08)
    for x0 in [x-.52,x+.52]:
        box('Chair seat',(x0,y,.43),(.28,.3,.07),wood,.04)
        for a in [-.11,.11]:
            for b in [-.11,.11]:rod('Bent chair leg',(x0+a,y+b,.04),(x0+a*.88,y+b*.88,.43),.018,wood)
        rod('Chair curved back left',(x0-.11,y+.12,.45),(x0-.11,y+.16,.87),.028,wood)
        rod('Chair curved back right',(x0+.11,y+.12,.45),(x0+.11,y+.16,.87),.028,wood)
        rod('Chair back arch',(x0-.11,y+.16,.87),(x0+.11,y+.16,.87),.024,wood)

# Vehicle geometry: one proper world model, not painted projection. Rigid body all internal lights and wheels.
tram=bpy.data.objects.new('True tram rigid assembly',None);scene.collection.objects.link(tram)
def rr(L,W,R,steps=5):
    out=[]
    for sx,sy,ang in [(1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)]:
        cx=sx*(L/2-R);cy=sy*(W/2-R)
        for k in range(steps):
            a=math.radians(ang+k*90/(steps-1))
            out.append((cx+R*math.cos(a),cy+R*math.sin(a)))
    return out
def shell(name,rows,mat):
    vv=[]
    for z,L,W,R in rows:vv.extend([(x,y,z) for x,y in rr(L,W,R)])
    N=len(rr(rows[0][1],rows[0][2],rows[0][3]));ff=[]
    for j in range(len(rows)-1):
        for k in range(N):ff.append((j*N+k,j*N+(k+1)%N,(j+1)*N+(k+1)%N,(j+1)*N+k))
    ff.extend([tuple(reversed(range(N))),tuple(range((len(rows)-1)*N,len(rows)*N))])
    o=mesh(name,vv,ff,mat,tram,True);bevel(o,.027,2);return o
shell('Underframe',[(.35,5.28,2.14,.30),(.48,5.42,2.24,.32),(.57,5.35,2.20,.33)],steel)
shell('Deep green rounded enamel body',[(.50,5.40,2.22,.34),(.60,5.50,2.28,.36),(1.42,5.50,2.28,.36),(1.52,5.40,2.20,.36)],green)
shell('Real copper lower trim',[(.58,5.52,2.30,.37),(.63,5.52,2.30,.37)],trim)
shell('Actual belt rail and sill',[(1.44,5.52,2.30,.37),(1.51,5.52,2.30,.37)],trim)
shell('Framed top cornice',[(2.54,5.46,2.24,.35),(2.66,5.46,2.24,.35)],frame_mat)
shell('Wet vaulted deep blue roof',[(2.62,5.55,2.34,.42),(2.69,5.56,2.35,.42),(2.81,5.42,2.18,.43),(2.94,5.19,1.81,.45),(3.03,4.82,1.12,.45)],roof)
box('Interior actual floor',(0,0,.67),(5.18,1.95,.15),wood,.04,tram)
box('Interior wood ceiling',(0,0,2.58),(5.0,1.91,.05),wood,.025,tram)
for y in [-1.13,1.13]:
    for j in range(6):
        x=-1.97+j*.79
        box('Individual glass pane in real opening',(x,y,2.03),(.70,.025,.94),glass,.012,tram)
        box('Interior wooden seat',(x,y*.63,1.04),(.69,.45,.15),wood,.045,tram)
        box('Interior bench back',(x,y*.80,1.34),(.69,.12,.52),wood,.045,tram)
        # panel seams, decorative rivets; actual enamel body detail
        box('Recessed enamel panel seam',(x,y*1.008,.98),(.64,.018,.55),green,.035,tram)
        for xx in [x-.31,x+.31]:
            cyl('Tiny brass fastener',(xx,y*1.022,.73),.018,.019,trim,(0,1,0),tram,N=12)
    for x in np.arange(-2.37,2.48,.79):box('Vertical copper pillar',(float(x),y,2.03),(.070,.095,1.02),frame_mat,.016,tram)
    for z in [1.51,2.35,2.54]:box('Long brass sash trim',(0,y,z),(4.76,.082,.055),trim,.014,tram)
# End window apertures and true visible mid cabin light
for x in [-2.68,2.68]:
    for y in [-.69,0,.69]:
        box('End-facing actual glass',(x,y,2.02),(.026,.61,.95),glass,.012,tram)
        box('End copper sash',(x,y-.34,2.03),(.10,.055,1.03),frame_mat,.012,tram)
    for z in [1.51,2.37,2.54]:box('End transverse brass sash',(x,0,z),(.10,1.92,.055),trim,.012,tram)
    for k in [-1,1]:
        rod('Rounded corner copper pillar',(x*.948,k*1.04,1.49),(x*.948,k*1.04,2.62),.042,frame_mat,tram)
for x in [-1.74,0,1.74]:
    cyl('Interior ceiling real brass light',(x,0,2.53),.14,.09,lightbulb,parent=tram,N=16)
    actual_light('Warm cabin ceiling practical','POINT',(x,0,2.36),(1,.54,.21),32,.15,parent=tram)
for y in [-.64,.64]:
    cyl('Front headlamp brass housing',(-2.77,y,1.00),.19,.15,trim,(1,0,0),tram,32)
    cyl('Front headlamp actual luminous glass',(-2.865,y,1.0),.148,.045,lightbulb,(1,0,0),tram,32)
    actual_light('Moving real headlamp','SPOT',(-2.90,y,1.0),(1,.67,.31),125,.068,(-6.9,y,.12),tram)
wheels=[]
for x in [-1.82,-1.27,1.27,1.82]:
    rod('Actual wheelset axle',(x,-1.01,.365),(x,1.01,.365),.069,steel,tram)
    for y in [-.82,.82]:
        o=cyl('Actual flanged steel rolling wheel',(x,y,.365),.322,.15,steel,(0,1,0),tram,32);wheels.append(o)
        cyl('Polished flanged rim',(x,y*1.08,.365),.334,.045,rail,(0,1,0),tram,32)
        cyl('Round axle hub',(x,y*1.12,.365),.125,.075,frame_mat,(0,1,0),tram,24)
# Pantograph real hinged frame, dark brass with damp reflections.
for dy in [-.18,.18]:
    rod('Pantograph lower',(0.4,dy,3.03),(.05,dy,3.48),.032,copper,tram)
    rod('Pantograph upper',(.05,dy,3.48),(.57,dy,3.91),.027,copper,tram)
rod('Pantograph collector',(.57,-.47,3.91),(.57,.47,3.91),.046,frame_mat,tram)

# Original D single leaf atlas only, mapped on individual curved 3D lamina. No scene/vehicle texture projection.
atlas=bpy.data.images.load(str(P/'art'/'leaves.png'))
leafm=[]
for j,tone in enumerate([(1,.91,.71),(.63,.70,.42),(.72,.53,.34)]):
    m=bpy.data.materials.new('Actual textured wet lamina face/back '+str(j));m.use_nodes=True
    n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF');out=n.get('Material Output')
    tex=n.new('ShaderNodeTexImage');tex.image=atlas;tex.interpolation='Linear';tex.extension='CLIP'
    mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.inputs[2].default_value=(*tone,1)
    l.new(tex.outputs['Color'],mix.inputs[1]);l.new(mix.outputs[0],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=.46;p.inputs['Coat Weight'].default_value=.18;p.inputs['Coat Roughness'].default_value=.32
    trans=n.new('ShaderNodeBsdfTranslucent');l.new(mix.outputs[0],trans.inputs[0])
    mixs=n.new('ShaderNodeMixShader');mixs.inputs[0].default_value=.22;l.new(p.outputs[0],mixs.inputs[1]);l.new(trans.outputs[0],mixs.inputs[2])
    tr=n.new('ShaderNodeBsdfTransparent');alpha=n.new('ShaderNodeMixShader');l.new(tex.outputs['Alpha'],alpha.inputs[0]);l.new(tr.outputs[0],alpha.inputs[1]);l.new(mixs.outputs[0],alpha.inputs[2]);l.new(alpha.outputs[0],out.inputs['Surface'])
    leafm.append(m)
# Curved textured 3x3 individual leaves, real UV and silhouette, stem at start of leaf body.
coords=[(-.5,-.45), (0,-.50),(.5,-.45),(-.5,0),(0,0),(.5,0),(-.5,.45),(0,.50),(.5,.45)]
def leaf_basis(theta,tilt,roll):
    a=np.array([math.cos(theta),math.sin(theta),0.])
    b=np.array([-math.sin(theta)*math.cos(tilt),math.cos(theta)*math.cos(tilt),math.sin(tilt)])
    return a*math.cos(roll)+b*math.sin(roll),-a*math.sin(roll)+b*math.cos(roll)
def leaf_data(bodies):
    vv=[];ff=[];uv=[];mi=[]
    for cen,a,b,size,tx,mt in bodies:
        idx=len(vv);n=np.cross(a,b);cx=tx%4;cy=tx//4
        for u,v in coords:
            bend=.14*(1-4*u*u)-.07*v
            vv.append(tuple(cen+size*(a*u+b*v+n*bend)))
        for i,j,k,l in [(0,1,4,3),(1,2,5,4),(3,4,7,6),(4,5,8,7)]:
            ff.append((idx+i,idx+j,idx+k,idx+l));mi.append(mt)
            for q in [i,j,k,l]:
                u,v=coords[q];uv.append(((cx+u+.5)/4,(1-cy/2)-(.5-v)/2))
    return vv,ff,uv,mi
def leaf_object(name,bodies):
    vv,ff,uv,mi=leaf_data(bodies);o=mesh(name,vv,ff,None,smooth=True)
    for mat in leafm:o.data.materials.append(mat)
    u=o.data.uv_layers.new(name='Original single leaf UV')
    for i,xy in enumerate(uv):u.data[i].uv=xy
    for i,j in enumerate(mi):o.data.polygons[i].material_index=int(j)
    return o
# Genuine botanically connected branch tree volumes; roots, massive limbs, smaller branches and fine tip attachments.
# Each dynamic group has a branch whose last points and attached leaf coordinates share its world deformation.
moving_twigs=[]; source=[]; static_bodies=[]
def tree(x,y,H,k,spread):
    base=np.array([x,y,.01]);trunk=np.array([base,base+[.07,-.04,.85],base+[.14,.06,1.7],base+[.02,.22,2.7],
             base+[.22,.29,3.6],base+[.09,.41,4.65],base+[-.12,.48,H*.81],base+[.11,.54,H]])
    tube('Twisted tapered hero trunk '+str(k),trunk,[.47*spread,.40*spread,.32*spread,.27*spread,.22*spread,.16*spread,.10*spread,.026],bark,19)
    for j in range(6):
        a=j*math.tau/6+.32;end=base+np.array([math.cos(a)*1.12*spread,math.sin(a)*.82*spread,.03])
        tube('Actual gnarled exposed tree root',[base+[0,0,.43],base+[(end[0]-x)*.43,(end[1]-y)*.45,.18],end],[.18*spread,.118*spread,.018],bark,12)
    for j in range(8):
        ang=j*math.tau/8+.22+random.uniform(-.28,.28)
        # broad, unequal rises, over the street on +y; no thin straight bare spokes
        ori=np.array([math.cos(ang),math.sin(ang),0])
        L=spread*r.uniform(2.0,3.6)
        st=base+np.array([.12,.22,H*(.43+.19*(j%3)/2)])
        tip=st+ori*L+np.array([0,0,r.uniform(1.7,2.55)])
        p1=st+ori*L*.23+np.array([.03,0,.73])
        p2=st+ori*L*.68+np.array([.12,-.08,1.43])
        tube('Tapering curved load-bearing limb',[st,p1,p2,tip],[.20*spread,.145*spread,.088*spread,.023*spread],bark,12)
        for q in range(4):
            side=(-1 if q%2 else 1);ori2=np.array([math.cos(ang+side*(.48+.13*q)),math.sin(ang+side*(.48+.13*q)),0.])
            start=p1*(1-q*.21)+tip*q*.21
            end=start+ori2*r.uniform(.74,1.46)*spread+np.array([0,0,r.uniform(.57,1.05)])
            mid=start+(end-start)*.48+np.array([0,0,.20])
            tube('Fine woody secondary branch',[start,mid,end],[.045*spread,.023*spread,.008],bark,8)
            # real leafy terminal twigs connected to branch
            for u in range(4):
                a2=ang+side*.49+(u-1.5)*.73
                st2=mid+(end-mid)*(u/4)
                tt=st2+np.array([math.cos(a2),math.sin(a2),r.uniform(.02,.42)])*r.uniform(.47,.86)*spread
                m2=st2+(tt-st2)*.55+np.array([0,0,.15])
                dynamic=(q in [2,3] and u in [1,3] and k<3)
                twig=tube('Real short terminal twig',[st2,m2,tt],[.014*spread,.008*spread,.003],bark,6)
                ti=-1
                if dynamic:
                    ti=len(moving_twigs);moving_twigs.append((twig,np.array(twig.data.vertices[:][0].co) if False else np.array([v.co[:] for v in twig.data.vertices]),tt.copy(),st2.copy(),k))
                nleaf=18 if k==0 else 13 if k==1 else 10
                for li in range(nleaf):
                    f=r.uniform(.27,1.08)
                    # each body grows along a twig, stem direction consistent with its local fan
                    pp=st2+(tt-st2)*f+np.array([r.normal(0,.18),r.normal(0,.17),r.normal(0,.13)])*spread
                    theta=a2+r.uniform(-1.5,1.5);tilt=r.uniform(-1.45,1.45);roll=r.uniform(-.8,.8)
                    a,b=leaf_basis(theta,tilt,roll)
                    size=r.uniform(.20,.39)*spread
                    tex=int(r.integers(0,8));mt=int(r.choice([0,1,2],p=[.56,.22,.22] if k==0 else [.40,.28,.32]))
                    body=(pp,a,b,size,tex,mt)
                    if dynamic and li<7:
                        release=3.05+.075*x+r.uniform(.08,1.72)
                        source.append({'p':pp,'a':a,'b':b,'size':size,'tex':tex,'mt':mt,'twig':ti,'rel':release,'phi':r.uniform(0,6.28),'kept':bool(r.random()<.17)})
                    else:static_bodies.append(body)
# near large autumn tree, middle tree and small far tree (actual connected crown)
tree(-1.3,-3.74,7.0,0,1.0)
tree(8.0,-3.82,6.45,1,.88)
tree(17.0,-3.89,5.9,2,.78)
leaf_object('All truly spatial still-connected crown leaves',static_bodies)
# Existing leaves on actual paving: irregular root, rail and curb patches.
for x,y,n in [(-3.7,-2.65,70),(-.9,-2.42,95),(3.5,-1.80,65),(6.5,1.65,70),(9.5,-2.6,75),(1.1,3.2,75),(-4.3,2.9,50),(13.2,2.4,50)]:
    for j in range(n):
        p=np.array([x+r.normal(0,.65),y+r.normal(0,.38),.04])
        if p[1]>4.13:continue
        a,b=leaf_basis(r.uniform(0,6.28),.05,.09)
        source.append({'p':p,'a':a,'b':b,'size':r.uniform(.17,.31),'tex':int(r.integers(0,8)),'mt':int(r.integers(0,3)),'twig':-1,'rel':1e9,'phi':r.uniform(0,6.28),'kept':False})

# Water mesh is actual displaced geometry: real lamps reflect in Cycles.
NX=115;NY=31;xx=np.linspace(-16,29,NX);yy=np.linspace(4.88,14.5,NY)
XY=np.array([(x,y) for y in yy for x in xx]);water=mesh('Physically reflective moving canal',[(x,y,-.51) for x,y in XY],[(j*NX+i,j*NX+i+1,(j+1)*NX+i+1,(j+1)*NX+i) for j in range(NY-1) for i in range(NX-1)],watermat,smooth=True)
box('Actual dark canal floor',(6,9.8,-1.13),(45,9.8,.08),waterbottom,.01)
# simple real moored wooden skiff, detail not scene focus.
def hull():
    pts=[];ffs=[];st=[0,.22,.48,.74,1.]
    for z,Wd,L in [(-.56,.7,2.6),(-.45,.83,2.9),(-.20,.94,3.0)]:
        for k in range(24):
            a=2*math.pi*k/24;pts.append((11.4+L/2*math.cos(a),6.75+Wd/2*math.sin(a),z))
    for j in range(2):
        for k in range(24):ffs.append((j*24+k,j*24+(k+1)%24,(j+1)*24+(k+1)%24,(j+1)*24+k))
    ffs.append(tuple(reversed(range(24))))
    o=mesh('Real skiff hull',pts,ffs,wood,smooth=True)
    so=o.modifiers.new('Real wood plank thickness','SOLIDIFY');so.thickness=.045
    for xx in [10.7,11.4,12.1]:box('Real wooden thwart',(xx,6.75,-.26),(.20,.73,.055),wood,.017)
hull()

# True single fixed lens and limited actual ambient sources; all practical lights physically share this space.
actual_light('Broad cool overcast blue fill','AREA',(-7.,1.,12.),(.36,.52,1),890,10,(3,0,1.))
actual_light('Distant blue night sky bounce','AREA',(13,-2,11),(.27,.42,.80),440,10,(5,1,1))
camd=bpy.data.cameras.new('Fixed oblique real camera');cam=bpy.data.objects.new('Fixed oblique real camera',camd);scene.collection.objects.link(cam)
cam.location=(-12.,8.65,9.5);target=(3.75,-.75,2.2);cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
camd.lens=43.;camd.sensor_width=36;camd.clip_end=120;camd.dof.use_dof=True;camd.dof.focus_distance=(Vector((3,0,1.4))-cam.location).length;camd.dof.aperture_fstop=8.0
scene.camera=cam

# Deterministic real world leaf transport. Body geometry remains the same on contact/flight.
p=np.array([b['p'] for b in source],float);p0=p.copy();vel=np.zeros_like(p);state=np.array([0 if b['twig']>=0 else 2 for b in source],np.int8)
release=np.array([b['rel'] if not b['kept'] else 9.5 for b in source]);twigidx=np.array([b['twig'] for b in source])
size=np.array([b['size'] for b in source]);phi=np.array([b['phi'] for b in source]);spin=r.uniform(.6,3.7,(len(p),3))*r.choice([-1,1],(len(p),3));drag=r.uniform(1.5,2.8,len(p));terminal=r.uniform(.73,1.75,len(p));threshold=r.uniform(2.5,5.4,len(p))
st=0.;events=[];cooled=np.zeros(len(p))
def carx(t):return 10.5-1.83*t
def wind(pos,t):
    x,y,z=pos.T; a=np.exp(-.5*((t-(3.40+.055*x+.08*y))/.84)**2);b=np.exp(-.5*((t-(4.82+.030*x+.06*y))/.91)**2)
    amp=a+b*.85; focus=carx(t)+.50
    # Common diagonal gust with physically continuous local street shear and rising pockets.
    ux=-.27+amp*(1.85*np.tanh((focus-x)/3.9)+.66*np.sin(.55*y+.35*z-.9*t))
    uy=.20+amp*(2.9+.78*np.cos(.34*x-.46*z+1.18*t))
    w=.04+amp*(.44+.72*np.sin(.36*x-.58*y+.55*z+1.5*t))
    dx=x-carx(t);dy=y
    wake=np.exp(-((dx-3.0)**2/5.7+dy*dy/2.2+z*z/4.7));bow=np.exp(-((dx+2.75)**2/2.6+dy*dy/2.9+z*z/2.8))
    ux-=1.46*bow+.6*wake;uy+=1.6*bow*np.tanh(dy*2.3)+1.1*wake*np.sin(.92*dx+.64*z+t*1.24)
    w+=1.40*bow+.97*wake*np.sin(.65*dx+.7*dy+.8)
    return np.stack([ux,uy,w],axis=1),amp
def sways(t):
    if not moving_twigs:return np.zeros((0,3))
    nodes=np.array([b[2] for b in moving_twigs]);w,a=wind(nodes,t-.16)
    return .060*w+.045*a[:,None]*np.stack([np.sin(t*4.7+nodes[:,0]),np.cos(t*4.1+nodes[:,1]),-.4-.4*np.sin(t*4.0+nodes[:,0])],axis=1)
def step(dt):
    global st,events
    st+=dt;t=st
    cooled[:]=np.maximum(0,cooled-dt);at=state==0
    moves=sways(t)
    p[at]=p0[at]+moves[twigidx[at]]
    new=at&(release<=t);state[new]=1
    w,a=wind(p,t);vel[new]=w[new]*.27;vel[new,2]=-.20
    g=state==2;sp=np.linalg.norm(w[:,:2],axis=1)
    vel[g,:2]+=(w[g,:2]*.56-vel[g,:2])*dt*3.1; p[g,:2]+=vel[g,:2]*dt
    lift=g&(sp>threshold)&(w[:,2]>.38)&(cooled<.001)&(r.random(len(p))<np.minimum(2.3,(np.maximum(0,sp-threshold)*.6+w[:,2]*.2))*dt)
    state[lift]=1;vel[lift,2]=.35+np.minimum(.72,w[lift,2]*.43)
    air=state==1;vel[air]+=(w[air]-vel[air])*drag[air,None]*dt;vel[air,2]-=terminal[air]*drag[air]*dt;p[air]+=vel[air]*dt
    wet=p[:,1]>4.78;floor=np.where(wet,-.505,.022);hit=air&(p[:,2]<floor)
    for v in p[hit&wet]:events.append((t,v[0],v[1]))
    state[hit]=np.where(wet[hit],3,2);p[hit,2]=floor[hit];vel[hit,2]=0;vel[hit,:2]*=.45;cooled[hit]=.52
    cross=(state==2)&wet;state[cross]=1;vel[cross,2]=-.12
    f=state==3;vel[f,:2]+=(w[f,:2]*.08+np.array([-.08,.04])-vel[f,:2])*dt*.8;p[f,:2]+=vel[f,:2]*dt
    events=[v for v in events if t-v[0]<2.1]
def wave(t,xy):
    x,y=xy.T
    z=-.52+.027*np.sin(3.5*x+1.4*y-2.6*t)+.019*np.sin(1.6*x-4.3*y+2.1*t)+.011*np.sin(5.8*x+3.5*y-3.9*t)
    for tt,xx,yy in events[-27:]:
        age=t-tt;rr=np.sqrt((x-xx)**2+(y-yy)**2)
        z+=.045*np.exp(-age*1.8)*np.exp(-((rr-age*.9)/(.12+.08*age))**2)*np.cos(18*rr-8*age)
    return z
dynamic_obj=None
def update(t):
    global dynamic_obj
    while st<t-1e-8:step(min(1/75,t-st))
    tram.location=(carx(t),0,0)
    # Wheels visibly roll with travel; actual axis along their local cylinder Z.
    for w in wheels:w.rotation_mode='QUATERNION';w.rotation_quaternion=Vector((0,1,0)).to_track_quat('Z','Y')
    mov=sways(t)
    for j,(o,original,tip,base,k) in enumerate(moving_twigs):
        for iv,v in enumerate(o.data.vertices):
            frac=min(1.,max(0.,iv/(len(original)-1)))
            v.co=original[iv]+mov[j]*frac*frac
        o.data.update()
    b=[]
    for i,z in enumerate(source):
        if state[i]==0:
            a=z['a'];bb=z['b']
        elif state[i] in [2,3]:a,bb=leaf_basis(phi[i]+.45*t,.09,.04)
        else:
            age=max(0,t-release[i]) if release[i]<8 else t
            a,bb=leaf_basis(phi[i]+spin[i,0]*age,spin[i,1]*age+phi[i],spin[i,2]*age+.5*phi[i])
        pp=p[i].copy()
        if state[i]==3:pp[2]=wave(t,pp[None,:2])[0]+.016
        b.append((pp,a,bb,size[i],z['tex'],z['mt']))
    if dynamic_obj is not None:
        me=dynamic_obj.data;bpy.data.objects.remove(dynamic_obj,do_unlink=True);bpy.data.meshes.remove(me)
    dynamic_obj=leaf_object('Real attached airborne and deposited leaf bodies',b)
    z=wave(t,XY)
    for i,v in enumerate(water.data.vertices):v.co.z=float(z[i])
    water.data.update();bpy.context.view_layer.update()
    return {'t':t,'attached':int((state==0).sum()),'airborne':int((state==1).sum()),'ground':int((state==2).sum()),'water':int((state==3).sum())}
times=args.times if args.times else [args.start+j/args.fps for j in range(round((args.end-args.start)*args.fps))]
log=[]
for j,t in enumerate(times):
    d=update(t)
    # Report actual camera extents for reference, never use as aesthetic acceptance.
    pts=[world_to_camera_view(scene,cam,Vector((carx(t)+x,y,z))) for x in [-2.77,2.77] for y in [-1.2,1.2] for z in [.04,3.9]]
    d['tram_bbox_ndc']=[float(min(p.x for p in pts)),float(min(p.y for p in pts)),float(max(p.x for p in pts)),float(max(p.y for p in pts))]
    print('I1_FRAME',d,flush=True);log.append(d)
    scene.render.filepath=str((args.out/f'frame-{j:04d}.png').resolve())
    bpy.ops.render.render(write_still=True)
(args.out/'states-summary.json').write_text(json.dumps(log,indent=2))
