"""
Route A R6 static sculpt. Two independent original cat characters from raw
parametric clay lofts, facial cartilage wedges and curved limb anatomy.
No R4/R5 mesh, texture, sketch, screenshot, or external asset is imported.
C-coordinate: X width, Y up, Z length (face toward -Z).
Blender convention is X/Z/Y incl. glTF exporter Y-up at output.
"""
import bpy,bmesh,math,mathutils,json,sys,pathlib,hashlib
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector
OUT=pathlib.Path(sys.argv[sys.argv.index('--')+1])
OUT.mkdir(exist_ok=True)
def xyz(v):return (v[0],v[2],v[1])
def linhex(h):
    v=[int(h[i:i+2],16)/255. for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)
def mix(a,b,q):return tuple(a[i]*(1-q)+b[i]*q for i in range(3))
def clamp(x,l=0.,r=1.):return max(l,min(r,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def paintmat(name,h,vertex=False,rough=.88):
    m=bpy.data.materials.new(name); m.use_nodes=True;m.diffuse_color=(*linhex(h),1)
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*linhex(h),1)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=0
    p.inputs['Specular IOR Level'].default_value=.23
    if vertex:
        a=m.node_tree.nodes.new('ShaderNodeVertexColor');a.layer_name='Coat'
        m.node_tree.links.new(a.outputs['Color'],p.inputs['Base Color'])
    return m
def mesh(name,verts,faces,mat,color_fn=None,sub=0):
    m=bpy.data.meshes.new(name+'Mesh');m.from_pydata([xyz(v) for v in verts],[],faces);m.update()
    bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free()
    for f in m.polygons:f.use_smooth=True
    if color_fn:
        attr=m.color_attributes.new(name='Coat',type='FLOAT_COLOR',domain='POINT')
        for i,v in enumerate(verts):attr.data[i].color=(*color_fn(v),1.)
        m.color_attributes.active_color=attr
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
    if sub:
        q=o.modifiers.new('Continuous soft clay surface','SUBSURF');q.levels=sub;q.render_levels=sub
    return o
def catmull(a,b,c,d,u):return tuple(.5*((2*b[i])+(-a[i]+c[i])*u+(2*a[i]-5*b[i]+4*c[i]-d[i])*u*u+(-a[i]+3*b[i]-3*c[i]+d[i])*u*u*u) for i in range(len(b)))
def spline(rows,steps=7):
    out=[]
    for i in range(len(rows)-1):
        for j in range(steps):
            out.append(catmull(rows[max(0,i-1)],rows[i],rows[i+1],rows[min(len(rows)-1,i+2)],j/steps))
    out.append(rows[-1]);return out
def loft(name,rows,mat,color=None,steps=6,res=32,sub=1):
    data=spline(rows,steps);vs=[];fs=[]
    for i,q in enumerate(data):
        x,y,z,rx,ry=q;prev=data[max(0,i-1)];nxt=data[min(len(data)-1,i+1)]
        tx=nxt[0]-prev[0];tz=nxt[2]-prev[2];le=max(1e-6,sqrt(tx*tx+tz*tz))
        wx=tz/le;wz=-tx/le
        for k in range(res):
            a=2*pi*k/res
            # Slight asymmetric flank puff, not circular connected primitives.
            ca=cos(a);sa=sin(a);h=1.+.035*cos(a*3+.9+i*.13)
            vs.append((x+wx*max(.008,rx)*ca*h,y+max(.008,ry)*sa*(1+.03*ca),z+wz*max(.008,rx)*ca*h))
    for j in range(len(data)-1):
        for k in range(res):
            a=j*res+k;b=j*res+(k+1)%res;c=a+res;d=b+res
            fs.append((a,b,d,c))
    fs.append(tuple(reversed(range(res))));fs.append(tuple((len(data)-1)*res+k for k in range(res)))
    return mesh(name,vs,fs,mat,color,sub)
def ell(name,c,r,mat,color=None,sculpt=0.,sub=1,seg=36,lat=22,yaw=0.):
    vs=[];fs=[]
    for j in range(lat+1):
        v=-pi/2+pi*j/lat;cv=cos(v);sv=sin(v)
        for i in range(seg):
            u=2*pi*i/seg
            xx=r[0]*cv*sin(u);yy=r[1]*sv;zz=r[2]*cv*cos(u)
            if sculpt:
                # Broader lower cheek, a tapered forehead, a non-round silhouette.
                xx*=1+sculpt*.14*exp(-((zz/r[2]-.25)/.48)**2)-sculpt*.075*exp(-((zz/r[2]+.67)/.32)**2)
                yy*=1+sculpt*.065*cos(2*u)*cv*cv
            X=xx*cos(yaw)-zz*sin(yaw);Z=xx*sin(yaw)+zz*cos(yaw)
            vs.append((c[0]+X,c[1]+yy,c[2]+Z))
    for j in range(lat):
        for k in range(seg):
            a=j*seg+k;b=j*seg+(k+1)%seg;c0=a+seg;d=b+seg;fs.append((a,c0,d,b))
    return mesh(name,vs,fs,mat,color,sub)
def tube(name,rows,mat,color=None,radial=16):
    # Tube swept along arbitrary 3D path; tapered, capped, stable frame.
    pts=spline(rows,6);vs=[];faces=[];prior=None
    for j,p in enumerate(pts):
        center=Vector(p[:3]);u=Vector(pts[min(j+1,len(pts)-1)][:3])-Vector(pts[max(0,j-1)][:3]);u.normalize()
        if prior is None:
            seed=Vector((0,1,0)) if abs(u.y)<.86 else Vector((1,0,0));side=u.cross(seed).normalized()
        else:side=(prior-u*prior.dot(u)).normalized()
        if side.length<.1:side=u.cross(Vector((0,0,1))).normalized()
        normal=u.cross(side).normalized();prior=side
        for i in range(radial):
            t=2*pi*i/radial;radius=max(.001,p[3]);v=center+radius*(side*cos(t)+normal*sin(t));vs.append(tuple(v))
    for j in range(len(pts)-1):
        for i in range(radial):
            a=j*radial+i;b=j*radial+(i+1)%radial;c=a+radial;d=b+radial;faces.append((a,b,d,c))
    faces.append(tuple(reversed(range(radial))));faces.append(tuple((len(pts)-1)*radial+i for i in range(radial)))
    return mesh(name,vs,faces,mat,color,1)
# Head coordinates are face plane x/z and y height; optional local tilt
# changes all facial points together, including ears, whiskers and muzzle.
def head_pt(c,yaw,x,y,z):
    return (c[0]+x*cos(yaw)-z*sin(yaw),c[1]+y,c[2]+x*sin(yaw)+z*cos(yaw))
def rounded_triangle(A,B,C):
    points=[Vector(A),Vector(B),Vector(C)];result=[]
    for i,V in enumerate(points):
        U=points[(i-1)%3];W=points[(i+1)%3]
        start=V.lerp(U,.17);end=V.lerp(W,.17)
        for k in range(7):
            t=k/6;v=(1-t)**2*start+2*(1-t)*t*V+t*t*end;result.append(tuple(v))
    return result
def cartilage(name,c,yaw,A,B,C,mat,inner=False):
    outline=rounded_triangle(A,B,C);mid=sum((Vector(x) for x in outline),Vector((0,0,0)))/len(outline)
    vs=[];fs=[];n=len(outline);levels=5
    for j in range(levels+1):
        r=j/levels
        for p in outline:
            v=mid.lerp(Vector(p),r);v.y+=(.012 if inner else .045)*(1-r*r)
            vs.append(head_pt(c,yaw,*v))
    for j in range(levels):
        for k in range(n):
            a=j*n+k;b=j*n+(k+1)%n;c0=a+n;d=b+n
            if j:fs.append((a,b,d,c0))
            else:fs.append((b,d,c0))
    if not inner:
        base=len(vs)
        for p in outline:
            p=list(p);p[1]-=.078;vs.append(head_pt(c,yaw,*p))
        for k in range(n):a=levels*n+k;b=levels*n+(k+1)%n;fs.append((a,b,base+(k+1)%n,base+k))
        fs.append(tuple(reversed(range(base,base+n))))
    return mesh(name,vs,fs,mat,None,1)
def surface_y(r,x,z):
    rx,ry,rz=r
    return ry*sqrt(max(.055,1-(x/rx)**2-(z/rz)**2))
def patch(name,c,yaw,r,x0,z0,rx,rz,mat,offset=.011,bump=.012,almond=0.,tilt=0.,seg=32):
    vs=[];faces=[]
    for j in range(6):
        s=j/5
        for i in range(seg):
            a=i/seg*2*pi;xx=s*rx*cos(a);zz=s*rz*sin(a)*(1-almond*abs(cos(a))*.55)
            X=x0+xx*cos(tilt)-zz*sin(tilt);Z=z0+xx*sin(tilt)+zz*cos(tilt)
            Y=surface_y(r,X,Z)+offset+bump*(1-s*s)
            vs.append(head_pt(c,yaw,X,Y,Z))
    for j in range(5):
        for i in range(seg):
            a=j*seg+i;b=j*seg+(i+1)%seg;c0=a+seg;d=b+seg
            if j:faces.append((a,b,d,c0))
            else:faces.append((b,d,c0))
    return mesh(name,vs,faces,mat,None,1)
def faceline(name,c,yaw,r,points,mat,rad=.009,offset=.018):
    rows=[(*head_pt(c,yaw,x,surface_y(r,x,z)+offset,z),rad) for x,z in points]
    return tube(name,rows,mat,radial=9)
def makeface(tag,c,yaw,r,coats,grey):
    out,inner,muzzle,ink,pink,iris,pupil,shine,pad=coats
    earcolor=inner
    # Thick triangular pinnae; sculpted cartilage front, recessed inner material.
    for s,L in [(-1,'L'),(1,'R')]:
        A=(s*.125,.105,-.125);B=(s*.365,.088,-.115);C=(s*.269,.205,-.384)
        cartilage(tag+'_ear_'+L,c,yaw,A,B,C,out)
        M=sum((Vector(q) for q in [A,B,C]),Vector())/3
        Q=[]
        for q in [A,B,C]:
            t=M.lerp(Vector(q),.61);t.y+=.024;Q.append(tuple(t))
        cartilage(tag+'_ear_inset_'+L,c,yaw,*Q,earcolor,inner=True)
    for s,L in [(-1,'L'),(1,'R')]:
        x=s*.150;z=-.041
        # Warm almond eyes, softly lidded and slightly inward gaze. Not pasted dots.
        patch(tag+'_eye_socket_'+L,c,yaw,r,x,z,.115,.104,ink,.012,.016,.36,s*.16)
        patch(tag+'_eye_iris_'+L,c,yaw,r,x-s*.008,z+.002,.091,.082,iris,.024,.012,.27,s*.16)
        patch(tag+'_eye_pupil_'+L,c,yaw,r,x-s*.017,z+.003,.051,.074,pupil,.037,.006,.14)
        patch(tag+'_eye_glint_'+L,c,yaw,r,x-.028,z-.023,.020,.016,shine,.048,.004,0.)
        patch(tag+'_eye_glinttiny_'+L,c,yaw,r,x+.021,z+.034,.009,.009,shine,.049,.003)
        # Expressive lid/brow instead of round surprised toy eyes.
        line=[(x-.10,z-.02),(x-.064,z-.073),(x,z-.090),(x+.064,z-.073),(x+.10,z-.022)]
        faceline(tag+'_upper_lid_'+L,c,yaw,r,line,ink,.011,.041)
        a=[(x-.075,-.165),(x,-.188),(x+.062,-.160)]
        faceline(tag+'_brow_'+L,c,yaw,r,a,out,.014,.014)
        # Sculpted muzzle cheek pillow. Two puffs blend into skull and a slight chin.
        p=head_pt(c,yaw,s*.077,surface_y(r,s*.077,.122)+.012,.122)
        ell(tag+'_cheek_'+L,p,(.093,.044,.082),muzzle,sub=1,seg=28,lat=16,yaw=yaw)
        # Whisker holes, small and distinct from whiskers.
        for k in range(3):
            px=s*(.143+.026*k);pz=.113+.016*(k%2)
            patch(tag+'_follicle_'+L+str(k),c,yaw,r,px,pz,.008,.008,ink,.035,.003,0.,seg=14)
        for k in range(3):
            # Actual whisker curves sweep away from the cheek into the air.
            x0=s*.158; z0=.115+(k-1)*.039; y0=surface_y(r,x0,z0)+.043
            path=[(x0,y0,z0),(s*.265,y0+.012,z0+(k-1)*.027),(s*.365,y0-.01,z0+(k-1)*.075),(s*.444,y0-.028,z0+(k-1)*.103)]
            if grey:path=[(xx,yy,zz) for xx,yy,zz in path]
            tube(tag+'_whisker_'+L+str(k),[(*head_pt(c,yaw,*q),rr) for q,rr in zip(path,[.008,.0065,.0045,.0018])],shine if not grey else ink,radial=8)
    # Actual nose, little W mouth and chin.
    patch(tag+'_nose',c,yaw,r,0,.102,.044,.032,pink,.057,.018,.35)
    faceline(tag+'_philtrum',c,yaw,r,[(0,.126),(0,.151),(0,.158)],ink,.008,.041)
    for s in (-1,1):
        line=[(0,.155),(s*.035,.177),(s*.064,.182),(s*.08,.165)]
        faceline(tag+'_smile_'+str(s),c,yaw,r,line,ink,.010,.040)
    patch(tag+'_chin',c,yaw,r,0,.215,.080,.041,muzzle,.007,.007)
def paw(name,c,mat,pad,ink,axis=(0,1),size=1.):
    # Actual broad mitten with three softly separated toes and pink underside pads.
    yaw=math.atan2(-axis[0],axis[1])
    c=Vector(c);ell(name+'_mitten',tuple(c),(.130*size,.105*size,.151*size),mat,seg=30,lat=18,sub=1,yaw=yaw)
    def local(a,b,h):return (c.x+a*cos(yaw)-b*sin(yaw),c.y+h,c.z+a*sin(yaw)+b*cos(yaw))
    for j in range(3):
        a=(j-1)*.069*size;b=.083*size
        ell(name+'_toe_'+str(j),local(a,b,.027*size),(.052*size,.073*size,.066*size),mat,seg=22,lat=14,sub=1,yaw=yaw)
        ell(name+'_bean_'+str(j),local(a,b,.092*size),(.029*size,.014*size,.036*size),pad,seg=18,lat=12,sub=1,yaw=yaw)
    ell(name+'_palm_pad',local(0,-.035*size,.099*size),(.073*size,.016*size,.049*size),pad,seg=28,lat=14,sub=1,yaw=yaw)
    # Fine toe crease lines, not separate fingers or blocks.
    for s in (-1,1):
        rows=[(*local(s*.031*size,.073*size,.095*size),.0038*size),(*local(s*.036*size,.116*size,.075*size),.0028*size)]
        tube(name+'_toecrease_'+str(s),rows,ink,radial=7)
def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.materials):
        if m.users==0:bpy.data.materials.remove(m)
def black():
    base=linhex('4e404e');light=linhex('7a6473');dark=linhex('352d3b')
    def coat(v):
        x,y,z=v;q=clamp((y-.03)/.58)
        c=mix(dark,base,smooth(q));c=mix(c,light,.35*exp(-((x-.02)/.31)**2)*exp(-((z+.1)/.98)**2)*q)
        return c
    fur=paintmat('Black charcoal velvet','4e404e',True,.84)
    fur_plain=paintmat('Black matte soft fur','514450',False,.87)
    inner=paintmat('Black ear warm cartilage','b47f83')
    muzzle=paintmat('Black mouth warm cream','d7b9ae',False,.91)
    ink=paintmat('Black eyebrow ink','2b2533',False,.88)
    pink=paintmat('Black dusty berry nose','ba7f86')
    iris=paintmat('Black honey gold iris','d8aa56',False,.69)
    pupil=paintmat('Black warm black pupil','231c2a',False,.66)
    shine=paintmat('Black ivory whisker and glint','f7e6cd',False,.80)
    pad=paintmat('Black soft paw pads','b7858d',False,.89)
    # Long curved body with chest ridge, little waist, soft rounded haunches.
    rows=[(.015,.24,-.99,.035,.03),(.008,.24,-.90,.245,.15),(.008,.255,-.73,.342,.235),
          (-.033,.269,-.43,.406,.268),(-.045,.268,-.09,.381,.266),(-.015,.245,.27,.333,.241),
          (.04,.238,.59,.388,.236),(.08,.224,.82,.374,.221),(.066,.195,1.00,.252,.190),(.045,.17,1.13,.018,.02)]
    loft('Black continuous sculpted torso',rows,fur,coat,steps=9,res=56)
    # Neck collar of the fur itself connects skull and shoulder (no hard seam).
    loft('Black supple neck',[(-.018,.262,-1.17,.10,.07),(-.007,.280,-1.03,.271,.225),(.007,.265,-.82,.319,.239),(.012,.242,-.67,.08,.05)],fur,coat,steps=8,res=44)
    hc=(-.015,.296,-1.155);hr=(.387,.270,.365);yaw=-.088
    ell('Black broad cheeked skull',hc,hr,fur,coat,1.,1,56,32,yaw)
    makeface('Black',hc,yaw,hr,[fur_plain,inner,muzzle,ink,pink,iris,pupil,shine,pad],False)
    for s,label in [(-1,'L'),(1,'R')]:
        # relaxed raised bent forearm, asymmetrical mitt pose.
        zoff=.06 if s<0 else -.035
        r=[(s*.294,.245,-.72,.108),(s*.322,.332,-.61,.112),(s*.245,.425,-.50+zoff,.106),(s*.171,.475,-.46+zoff,.089)]
        tube('Black front arm '+label,r,fur,coat,22)
        paw('Black front '+label,(s*.174,.454,-.42+zoff),fur_plain,pad,ink,(s*-.18,1.),.74)
        r=[(.08+s*.255,.21,.72,.145),(.08+s*.291,.238,.87,.125),(.05+s*.263,.246,1.03,.101)]
        tube('Black hind leg '+label,r,fur,coat,22)
        paw('Black hind '+label,(.03+s*.261,.254,1.075),fur_plain,pad,ink,(s*.11,1.),.93)
    tail=[(.09,.145,.94,.123),(.18,.15,1.09,.121),(.30,.15,1.28,.106),(.29,.16,1.45,.091),(.15,.17,1.53,.076),(-.03,.18,1.51,.062),(-.145,.19,1.39,.045),(-.12,.195,1.31,.013)]
    tube('Black curled organic tail',tail,fur,coat,24)
def tabby():
    light=linhex('c0aa9d');base=linhex('887c83');shadow=linhex('665c68');stripe=linhex('544b59')
    def coat(v):
        x,y,z=v;t=clamp(y/.55)
        c=mix(shadow,base,.32+.65*t);c=mix(c,light,.22*t*exp(-((x+.22)/.5)**2))
        # Different gently tapered markings across curved body, avoid a pipe texture.
        angle=(z+.55*x+.09*sin(x*7))*20
        band=smooth((cos(angle)-.36)*1.25)*t
        return mix(c,stripe,band*.45)
    fur=paintmat('Tabby hand painted smoky stripes','9b8c8b',True,.86)
    plain=paintmat('Tabby soft gray fur','93858a',False,.86)
    inner=paintmat('Tabby pink cartilage','d19692')
    muzzle=paintmat('Tabby warm chin cream','edceaf')
    ink=paintmat('Tabby face ink','4a3b48')
    pink=paintmat('Tabby nose rose','ad6d79')
    iris=paintmat('Tabby sage iris','a1b67e',False,.74)
    pupil=paintmat('Tabby warm pupil','322733',False,.66)
    shine=paintmat('Tabby ivory catchlight','f6e9d3',False,.78)
    pad=paintmat('Tabby raspberry paw pads','d88f95')
    # Side-lying L-shaped body: curved shoulder to lower belly, then hips curl right.
    rows=[(-.415,.269,-.47,.04,.025),(-.438,.272,-.38,.23,.18),(-.45,.27,-.15,.336,.252),
          (-.47,.266,.11,.361,.261),(-.413,.258,.37,.358,.255),(-.24,.246,.54,.348,.246),
          (.05,.237,.54,.335,.235),(.30,.218,.47,.325,.214),(.48,.188,.37,.249,.182),(.61,.16,.31,.025,.024)]
    loft('Tabby continuous S flank and curled hips',rows,fur,coat,steps=9,res=52)
    loft('Tabby soft shoulder bridge',[(-.438,.28,-.55,.085,.06),(-.43,.29,-.39,.263,.22),(-.45,.26,-.16,.293,.23),(-.46,.24,-.04,.045,.04)],fur,coat,steps=8,res=40)
    hc=(-.455,.31,-.565);hr=(.348,.262,.322);yaw=.16
    ell('Tabby rounded cheeked skewed skull',hc,hr,fur,coat,1.,1,52,30,yaw)
    makeface('Tabby',hc,yaw,hr,[plain,inner,muzzle,ink,pink,iris,pupil,shine,pad],True)
    # Different weight distribution from black: one forepaw across belly,
    # one resting wider, both distinct mitts. Lower rump flexed.
    r=[(-.69,.235,-.10,.117),(-.68,.36,.025,.117),(-.54,.435,.04,.097),(-.46,.455,.10,.079)]
    tube('Tabby folded near forelimb',r,fur,coat,20)
    paw('Tabby near forepaw',(-.455,.455,.12),plain,pad,ink,(.65,.4),.76)
    r=[(-.21,.24,-.16,.103),(-.18,.35,-.02,.101),(-.31,.41,.12,.078)]
    tube('Tabby relaxed far forelimb',r,fur,coat,20)
    paw('Tabby far forepaw',(-.29,.413,.145),plain,pad,ink,(-.22,1.),.72)
    r=[(.18,.221,.51,.135),(.39,.29,.49,.123),(.49,.39,.38,.102)]
    tube('Tabby curled near thigh',r,fur,coat,24)
    paw('Tabby near hindpaw',(.54,.41,.36),plain,pad,ink,(1.,-.20),.89)
    r=[(.20,.19,.62,.12),(.37,.23,.68,.114),(.48,.28,.63,.097)]
    tube('Tabby back folded leg',r,fur,coat,20)
    paw('Tabby back hindpaw',(.51,.285,.61),plain,pad,ink,(1.,-.17),.81)
    # Curl around the rounded rump with clear tip, not a rigid L corner.
    tail=[(.37,.14,.51,.122),(.59,.14,.39,.117),(.72,.15,.21,.111),(.72,.17,-.02,.098),(.59,.18,-.16,.09),(.42,.20,-.14,.074),(.35,.21,-.015,.060),(.43,.225,.085,.035),(.49,.23,.065,.010)]
    tube('Tabby expressive curled tail',tail,fur,coat,24)
def bounds():
    dep=bpy.context.evaluated_depsgraph_get();all=[]
    for o in bpy.context.scene.objects:
        if o.type!='MESH':continue
        q=o.evaluated_get(dep);all.extend([q.matrix_world@Vector(c) for c in q.bound_box])
    return [min(v[k] for v in all) for k in range(3)],[max(v[k] for v in all) for k in range(3)]
def save(cat,fn):
    clear();fn()
    b0,b1=bounds();shift=Vector((-(b0[0]+b1[0])*.5,-(b0[1]+b1[1])*.5,-b0[2]))
    for o in bpy.context.scene.objects:
        if o.type=='MESH':o.location+=shift
    bpy.context.view_layer.update();b0,b1=bounds()
    # Keep editable source: individual sculpt surfaces and shaping modifiers.
    root=bpy.data.objects.new(cat+'_Original_Sculpt_Root',None);bpy.context.collection.objects.link(root)
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH':
            o.parent=root
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active=root
    p=OUT/(cat+'.blend');bpy.ops.wm.save_as_mainfile(filepath=str(p))
    g=OUT/(cat+'.glb');bpy.ops.export_scene.gltf(filepath=str(g),export_format='GLB',export_yup=True,export_apply=True,use_selection=True)
    count=sum(1 for o in bpy.context.scene.objects if o.type=='MESH')
    print(cat,'source meshes',count,'height',b1[2]-b0[2],'width',b1[0]-b0[0],'length',b1[1]-b0[1],flush=True)
    return {'name':cat,'sourceMeshes':count,'gltfSize':g.stat().st_size,'glbSha256':hashlib.sha256(g.read_bytes()).hexdigest(),
            'canonicalBounds':[b0[0],b0[2],b0[1],b1[0],b1[2],b1[1]],'dimensions':[b1[0]-b0[0],b1[2]-b0[2],b1[1]-b0[1]]}
if __name__=='__main__':
    out=[save('black',black),save('tabby',tabby)]
    (OUT/'route-a-inventory.json').write_text(json.dumps(out,indent=2),encoding='utf-8')
    print('ROUTE_A_READY',json.dumps(out),flush=True)
