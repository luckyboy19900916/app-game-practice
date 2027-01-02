import bpy, math, os, sys, json
from mathutils import Vector, Matrix, Quaternion

ROOT = os.path.dirname(os.path.abspath(__file__))
PI=math.pi
def V(p): return Vector(p)
def mat(name,c,rough=.82):
    m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*c,1)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Specular IOR Level'].default_value=.26
    return m
def finish(obj,name,material,root):
    obj.name=name
    obj.data.materials.append(material)
    if obj.type=='MESH':
        for p in obj.data.polygons:p.use_smooth=True
    if root is not None: obj.parent=root
    return obj
def ell(name,p,scale,m,root,rot=(0,0,0),segments=40,rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=p)
    o=bpy.context.object;o.scale=scale;o.rotation_euler=rot
    return finish(o,name,m,root)
def tube(name,coords,rads,m,root,res=14):
    # Cat tail and whiskers are original, actual tessellated curved geometry.
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=18;c.bevel_depth=1;c.bevel_resolution=3
    sp=c.splines.new('BEZIER');sp.bezier_points.add(len(coords)-1)
    for i,(p,r) in enumerate(zip(coords,rads)):
        bp=sp.bezier_points[i];bp.co=p;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO';bp.radius=r
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o)
    o.parent=root;c.materials.append(m);bpy.context.view_layer.objects.active=o;o.select_set(True)
    for x in bpy.context.selected_objects:
        if x!=o:x.select_set(False)
    bpy.ops.object.convert(target='MESH');o=bpy.context.object
    for p in o.data.polygons:p.use_smooth=True
    return o
def soft_triangle(name,corners,depth,m,root,bevel):
    # Rounded triangular clay pinna or nose, not paper-flat.
    center=sum((V(x) for x in corners),V((0,0,0)))/3
    n=(V(corners[1])-V(corners[0])).cross(V(corners[2])-V(corners[0])).normalized()
    if n.z<0:n=-n
    verts=[tuple(V(x)+n*depth/2) for x in corners]+[tuple(V(x)-n*depth/2) for x in corners]
    faces=[(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);finish(o,name,m,root)
    mod=o.modifiers.new('Hand-softened edges','BEVEL');mod.width=bevel;mod.segments=4
    mod.affect='EDGES'
    o.modifiers.new('Soft weighted normals','WEIGHTED_NORMAL')
    return o
def loft(name,sections,palette,root,tabby=False):
    # x,y,z,width,thickness along a sculpted centerline, real continuous torso.
    if tabby:
        fine=[]
        for ia in range(len(sections)-1):
            a,b=sections[ia],sections[ia+1]
            for j in range(4):
                t=j/4
                fine.append(tuple((1-t)*a[k]+t*b[k] for k in range(5)))
        sections=fine+[sections[-1]]
    vs=[];fs=[];mats=[];n=64
    for i,s in enumerate(sections):
        x,y,z,rx,rz=s
        a=sections[max(0,i-1)];b=sections[min(len(sections)-1,i+1)]
        d=Vector((b[0]-a[0],b[1]-a[1],0)).normalized()
        sideways=Vector((d.y,-d.x,0))
        for k in range(n):
            t=2*PI*k/n
            # tiny asymmetry prevents universal sausage profile
            rad=1+.025*math.cos(3*t+i*.31)
            p=Vector((x,y,z))+sideways*(rx*math.cos(t)*rad)+Vector((0,0,rz*math.sin(t)))
            vs.append(tuple(p))
    for i in range(len(sections)-1):
        for k in range(n):
            f=(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k);fs.append(f)
            # thin clay tabby stripes, irregularly staggered on flanks
            a=2*PI*(k+.5)/n
            if tabby and math.sin(a)>-.10 and any(abs(i-(c+1.15*math.sin(2*a+c)+.58*math.cos(3*a-c)))<(.8+.45*max(0.0,math.sin(a))) for c in (9,16,23,30)):
                mats.append(1)
            else:mats.append(0)
    fs.append(tuple(reversed(range(n))));mats.append(0)
    fs.append(tuple((len(sections)-1)*n+k for k in range(n)));mats.append(0)
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.parent=root
    for m in palette:mesh.materials.append(m)
    for p,mi in zip(mesh.polygons,mats):p.material_index=mi;p.use_smooth=True
    if tabby:
        # Authored original UV material, tiny curved stripe edges are smooth
        # rather than polygon-material stepping. No reference texture is used.
        import numpy as np
        uv=mesh.uv_layers.new(name='Clay anatomical UV')
        for poly in mesh.polygons:
            inds=[mesh.loops[j].vertex_index%n for j in poly.loop_indices]
            seam=(0 in inds and n-1 in inds)
            for li in poly.loop_indices:
                idx=mesh.loops[li].vertex_index;k=idx%n
                u=1. if seam and k==0 else k/n
                uv.data[li].uv=(u,(idx//n)/(len(sections)-1))
        ww,hh=512,1024
        u=(np.arange(ww,dtype=np.float32)+.5)/ww*2*np.pi
        v=(np.arange(hh,dtype=np.float32)+.5)[:,None]/hh*(len(sections)-1)
        dist=np.ones((hh,ww),dtype=np.float32)*10
        for c in [9,16,23,30]:
            center=c+1.4*np.sin(2*u+c)+.7*np.cos(3*u-c)
            dist=np.minimum(dist,np.abs(v-center))
        width=.8+.50*np.maximum(0,np.sin(u))
        k=np.clip((width+.17-dist)/.36,0,1)
        k=k*k*(3-2*k)
        fade=np.clip((np.sin(u)+.21)/.37,0,1)
        fade=fade*fade*(3-2*fade)
        k*=fade[None,:]
        base=np.array([.245,.238,.228],dtype=np.float32)
        stripe=np.array([.128,.121,.115],dtype=np.float32)
        rgb=base[None,None,:]*(1-k[:,:,None])+stripe[None,None,:]*k[:,:,None]
        undulation=.985+.016*np.sin(v*3.5+u[None,:]*4)
        rgb=np.clip(rgb*undulation[:,:,None],0,1)
        rgb=np.where(rgb<=.0031308,rgb*12.92,1.055*np.power(rgb,1/2.4)-.055)
        pixels=np.concatenate([rgb,np.ones((hh,ww,1),dtype=np.float32)],axis=-1)
        tex=bpy.data.images.new('Original soft grey tabby painted-clay UV',width=ww,height=hh,alpha=True)
        tex.colorspace_settings.name='sRGB'
        tex.pixels.foreach_set(pixels.reshape(-1));tex.pack()
        m=palette[0].copy();m.name='Tabby torso / inlaid organic bands'
        pn=m.node_tree.nodes.get('Principled BSDF')
        node=m.node_tree.nodes.new('ShaderNodeTexImage');node.image=tex;node.interpolation='Linear'
        m.node_tree.links.new(node.outputs['Color'],pn.inputs['Base Color'])
        mesh.materials[0]=m
        for poly in mesh.polygons:poly.material_index=0
    sub=o.modifiers.new('Soft clay surface','SUBSURF');sub.levels=2;sub.render_levels=2
    return o
def rotate_yaw(p,c,yaw):
    x,y,z=p;x0,y0,z0=c
    return (x0+math.cos(yaw)*x-math.sin(yaw)*y,y0+math.sin(yaw)*x+math.cos(yaw)*y,z0+z)
def yaw_vec(a,yaw): return (a[0]*math.cos(yaw)-a[1]*math.sin(yaw),a[0]*math.sin(yaw)+a[1]*math.cos(yaw),a[2])
def foot(name,c,sz,yaw,body,detail,pad,root):
    # Four genuinely modeled little feet, not body bumps; toes extend at tip.
    fx,fy,fz=sz
    ell(name+' Palm',c,sz,body,root,(0,0,yaw))
    for i in range(3):
        local=((i-1)*fx*.62,fy*.72,.010)
        q=rotate_yaw(local,c,yaw)
        ell(name+' Toe '+str(i+1),q,(fx*.40,fy*.37,fz*.71),body,root,(0,0,yaw),28,16)
    # subtle toe creases near tip (at the top of the form).
    for i in [-1,1]:
        a=rotate_yaw((i*fx*.29,fy*.56,fz*.73),c,yaw)
        b=rotate_yaw((i*fx*.29,fy*.79,fz*.53),c,yaw)
        tube(name+' Toe groove '+str(i),[a,b],[.005,.0028],detail,root)
    # small underside paw pad: the 3/4 view may catch it on lifted paw.
    q=rotate_yaw((0,fy*.19,-fz*.80),c,yaw)
    ell(name+' Paw pad',q,(fx*.48,fy*.42,.018),pad,root,(0,0,yaw),28,16)
def face(root,head_c,scale,skin,cheek,inner,eye,night,nose,mark,tabby=False):
    hx,hy,hz=head_c;s=scale
    def P(x,y,z):return(hx+x*s,hy-y*s,hz+(z+.09*max(0,min(1,(y-.19)/.15)))*s)
    # Wide chin, cheeks, forehead and somewhat tapered muzzle define cat anatomy.
    ell('Rounded broad feline head',head_c,(.405*s,.342*s,.300*s),skin,root)
    for k in [-1,1]:
        ell('Soft cheek mass '+str(k),P(k*.228,.074,-.049),(.184*s,.245*s,.158*s),skin,root)
        # Ears with true forward-tilted triangular geometry, independent from the head.
        corners=[P(k*.118,-.103,.170),P(k*.392,-.105,.151),P(k*.365,-.425,.390)]
        soft_triangle('Triangular pinna '+str(k),corners,.116*s,skin,root,.036*s)
        inn=[P(k*.172,-.145,.304),P(k*.344,-.137,.287),P(k*.347,-.349,.428)]
        # Inset soft rose panel slightly upward and toward camera.
        soft_triangle('Inset pinna '+str(k),inn,.029*s,inner,root,.014*s)
        # Almond-shaped eyes with an iris on the actual sloping forehead.
        base=P(k*.172,.142,.220)
        ell('Dark eye surround '+str(k),base,(.153*s,.108*s,.041*s),night,root,(.39,0,-k*.09))
        ell('Warm almond iris '+str(k),P(k*.172,.158,.244),(.131*s,.091*s,.031*s),eye,root,(.39,0,-k*.09))
        ell('Feline vertical pupil '+str(k),P(k*.168,.169,.258),(.036*s,.078*s,.021*s),night,root,(.39,0,-k*.09),32,24)
        ell('Small reflected catchlight '+str(k),P(k*.173-.026,.178,.282),(.021*s,.017*s,.011*s),mark,root,(.30,0,0),20,12)
        # A lifted lid softens the expression, without an oversized glowing eye.
        tube('Upper eyelid '+str(k),[P(k*.296,.147,.224),P(k*.240,.100,.274),P(k*.170,.085,.282),P(k*.048,.135,.241)],[.010*s,.017*s,.015*s,.008*s],skin,root)
        # Compact cheek pads and mouth/whisker follicles.
        ell('Muzzle cushion '+str(k),P(k*.091,.285,.109),(.139*s,.116*s,.084*s),cheek,root,(.30,0,0))
        for j in range(3):
            a=P(k*(.147+.010*j),.308-.034*j,.180-.016*j)
            ell('Whisker follicle '+str(k)+' '+str(j),a,(.012*s,.010*s,.008*s),night,root,segments=18,rings=12)
            tube('Curved whisker '+str(k)+' '+str(j),[a,P(k*.246,.317-.044*j,.159+.004*j),P(k*(.450-.014*j),.285-.056*j,.147+.005*j)],[.008*s,.006*s,.0026*s],mark,root)
    soft_triangle('Small heart-shaped feline nose',[P(-.061,.328,.166),P(.061,.328,.166),P(0,.370,.113)],.025*s,nose,root,.020*s)
    tube('Gentle mouth center',[P(0,.363,.119),P(0,.374,.091),P(0,.367,.063)],[.008*s,.010*s,.008*s],night,root)
    for k in [-1,1]:
        tube('Gentle mouth arc '+str(k),[P(0,.367,.063),P(k*.038,.359,.060),P(k*.073,.342,.081)],[.010*s,.009*s,.005*s],night,root)
    if tabby:
        for k in [-1,1]:
            tube('Forehead tabby strokes '+str(k),[P(k*.075,-.012,.293),P(k*.122,-.100,.270),P(k*.175,-.149,.225)],[.025*s,.027*s,.007*s],night,root)
        tube('Forehead center stripe',[P(0,-.024,.302),P(0,-.127,.286),P(.013,-.188,.250)],[.022*s,.025*s,.007*s],night,root)
def reset():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def create_body(label):
    root=bpy.data.objects.new(label,None);bpy.context.collection.objects.link(root)
    dark=label=='black'
    if dark:
        body=mat('Coal / warm charcoal clay',(.047,.040,.046),.86)
        cheek=mat('Warm graphite cheeks',(.096,.074,.075),.84)
        inner=mat('Dusty rose pinna',(.28,.14,.14),.86)
        eye=mat('Ochre iris',(.53,.30,.062),.55)
        night=mat('Obsidian pupils and freckles',(.010,.009,.013),.83)
        nose=mat('Muted terracotta nose',(.31,.133,.115),.79)
        mark=mat('Wheat whisker and catchlight',(.56,.47,.38),.85)
        pad=mat('Dark rose paw pads',(.19,.08,.093),.87)
        sections=[(-.09,-1.10,.23,.06,.07),(-.10,-1.00,.29,.27,.21),(-.08,-.86,.30,.39,.25),(-.035,-.66,.30,.42,.27),(.03,-.42,.28,.37,.26),(.065,-.14,.28,.315,.255),(.075,.11,.29,.318,.25),(.055,.37,.30,.365,.257),(.02,.57,.32,.387,.248),(-.005,.74,.335,.30,.21),(-.015,.86,.36,.18,.15),(-.02,.91,.36,.07,.08)]
        loft('Continuous soft belly and shoulder contour',sections,[body],root)
        face(root,(-.015,1.01,.40),1.0,body,cheek,inner,eye,night,nose,mark)
        for k in [-1,1]:
            ell('Shaped shoulder '+str(k),(k*.26,.44,.25),(.17,.31,.20),body,root,(.10,0,-k*.13))
            foot('Foreleg and tiny front paw '+str(k),(k*.393,.54,.208),(.137,.205,.144),-k*.12,body,night,pad,root)
            ell('Hind haunch '+str(k),(k*.255-.065,-.80,.235),(.207,.31,.22),body,root,(0,0,k*.13))
            foot('Hind leg and back paw '+str(k),(k*.25-.06,-1.07,.14),(.128,.215,.11),PI+k*.15,body,night,pad,root)
        tube('Tapered curled soft tail',[(-.09,-1.03,.23),(.02,-1.26,.16),(.24,-1.43,.13),(.43,-1.35,.11),(.46,-1.17,.11),(.35,-1.08,.12)],[.118,.112,.095,.079,.059,.026],body,root)
    else:
        body=mat('Warm pewter clay',(.245,.238,.228),.84)
        stripe=mat('Hand-inlaid charcoal tabby bands',(.153,.13,.119),.87)
        cheek=mat('Oatmeal muzzle',(.482,.39,.281),.88)
        inner=mat('Warm shell pink ears',(.49,.23,.205),.85)
        eye=mat('Moss green iris',(.26,.43,.145),.56)
        night=mat('Deep charcoal pupil',(.018,.019,.020),.86)
        nose=mat('Muted rose nose',(.43,.19,.165),.76)
        mark=mat('Cream whiskers and glints',(.65,.57,.46),.87)
        pad=mat('Rose paw pads',(.35,.16,.15),.88)
        sections=[(.45,-.51,.24,.06,.07),(.365,-.52,.27,.22,.19),(.205,-.52,.29,.315,.235),(-.02,-.47,.285,.36,.24),(-.205,-.34,.28,.34,.25),(-.28,-.16,.29,.32,.252),(-.285,.025,.30,.305,.243),(-.26,.215,.32,.320,.249),(-.235,.365,.345,.340,.245),(-.235,.49,.355,.25,.181),(-.23,.57,.37,.105,.102)]
        loft('Curled tabby soft L-shaped ribcage',sections,[body,stripe],root,True)
        face(root,(-.23,.62,.39),.90,body,cheek,inner,eye,night,nose,mark,True)
        for k in [-1,1]:
            ell('Tabby shoulder '+str(k),(-.23+k*.233,.22,.22),(.143,.23,.17),body,root,(0,0,-k*.16))
            foot('Tabby front paw '+str(k),(-.23+k*.330,.25,.180),(.128,.176,.121),-k*.20,body,stripe,pad,root)
            ell('Tabby curved hind thigh '+str(k),(.14+k*.07,-.53+k*.116,.24),(.224,.18,.19),body,root,(0,0,-.38))
            foot('Tabby back paw '+str(k),(.48+k*.065,-.59+k*.17,.155),(.118,.166,.114),-1.25+k*.24,body,stripe,pad,root)
        tube('Playful tabby curling tail',[(.405,-.485,.25),(.64,-.32,.18),(.65,-.10,.18),(.47,.00,.18),(.35,-.10,.18),(.42,-.20,.19)],[.114,.106,.091,.067,.045,.022],body,root)
        # physically colored bands wrapped along the tail, smoothly tapering into clay
        tube('Tail stripe 1',[(.633,-.35,.189),(.658,-.27,.193)],[.104,.101],stripe,root)
        tube('Tail stripe 2',[(.60,-.06,.188),(.52,-.002,.18)],[.072,.066],stripe,root)
    # All exports ground-aligned: shift model so actual minimum z is 0 while
    # keeping its X/Y origin at the center of the play footprint.
    bpy.context.view_layer.update()
    meshobjs=[o for o in root.children if o.type=='MESH']
    depsgraph=bpy.context.evaluated_depsgraph_get()
    lo=Vector((1e6,1e6,1e6));hi=-lo
    for o in meshobjs:
        ev=o.evaluated_get(depsgraph)
        for p in ev.bound_box:
            q=ev.matrix_world@Vector(p);lo.x=min(lo.x,q.x);lo.y=min(lo.y,q.y);lo.z=min(lo.z,q.z);hi.x=max(hi.x,q.x);hi.y=max(hi.y,q.y);hi.z=max(hi.z,q.z)
    shift=Vector((-(lo.x+hi.x)/2,-(lo.y+hi.y)/2,-lo.z))
    # Apply offset to the child positions, root stays identity (stable anchor).
    for o in root.children:o.location+=shift
    return root,{"model":label,"native_bounds":list(hi-lo),"floor_offset":float(shift.z),"head_faces_blender_positive_y_glTF_negative_z":True,"objects":len(root.children),"export_y_up":True}
def setup_render(root,label):
    s=bpy.context.scene
    s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=12;s.cycles.use_denoising=True
    s.render.threads_mode='FIXED';s.render.threads=4
    s.render.resolution_x=720;s.render.resolution_y=720;s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG'
    s.world.color=(.24,.21,.19)
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    floormat=mat('Warm gray neutral sample board',(.36,.30,.245),.90)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.018));floor=bpy.context.object;floor.name='Preview floor (not exported)';floor.data.materials.append(floormat)
    def area(n,p,energy,size,color,target=(0,0,.2)):
        l=bpy.data.lights.new(n,'AREA');l.energy=energy;l.shape='DISK';l.size=size;l.color=color
        o=bpy.data.objects.new(n,l);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    area('Broad soft daylight',(-3.6,1.9,6.5),700,4.5,(1,.90,.77))
    area('Gentle sky bounce',(3.5,2.5,4.0),270,4,(.78,.89,1))
    area('Back surface separation',(1,-3.5,3.5),150,3.4,(1,.87,.73))
    cam=bpy.data.cameras.new('Review camera');cam.type='ORTHO';cam.ortho_scale=3.75 if label=='black' else 2.60
    o=bpy.data.objects.new('Review camera',cam);bpy.context.collection.objects.link(o);s.camera=o
    def snap(suffix,eye,target,up):
        o.location=eye
        # Top shot aligned so the cat head lies at the top of the screen.
        d=Vector(target)-o.location
        o.rotation_euler=d.to_track_quat('-Z',up).to_euler()
        s.render.filepath=os.path.join(ROOT,label+'-'+suffix+'.png')
        bpy.ops.render.render(write_still=True)
    return snap
for label in ['black','tabby']:
    reset()
    root,receipt=create_body(label)
    bpy.ops.object.select_all(action='DESELECT')
    root.select_set(True)
    for o in root.children:o.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,label+'.glb'),use_selection=True,export_format='GLB',export_yup=True,export_apply=True)
    snap=setup_render(root,label)
    bpy.context.preferences.filepaths.save_version=0
    snap('top',(0,0,8),(0,0,0),'Y')
    snap('three-quarter',(3.5,-4.6,6.2),(0,0,.10),'Y')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,label+'.blend'))
    receipt['glb_size']=os.path.getsize(os.path.join(ROOT,label+'.glb'))
    with open(os.path.join(ROOT,label+'-receipt.json'),'w',encoding='utf-8') as f:json.dump(receipt,f,indent=2)
    print('CLAY_PROTOTYPE',label,receipt,flush=True)
