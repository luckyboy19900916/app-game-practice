"""Original environmental prop: storm-tossed Sea Wrack. Blender 5.2+.
Run from Blender CLI, no third-party downloads. Units meters; Z up.
"""
import bpy, math, os, numpy as np
from mathutils import Vector
from pathlib import Path

OUT = Path(__file__).resolve().parent
TEX = OUT / "Textures"
TEX.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=1.0

def procedural_maps(name, colors, kind):
    n=512
    X,Y=np.meshgrid(np.arange(n,dtype=np.float32)/n,np.arange(n,dtype=np.float32)/n)
    rng=np.random.default_rng(492+len(name)*79)
    speck=rng.normal(0,1,(n,n)).astype(np.float32)
    tau=np.pi*2
    low=(np.sin(tau*(X*3+0.23*np.sin(tau*Y*2)))+
         np.cos(tau*(Y*5+0.31*np.sin(tau*X*2))))*.12
    if kind=='bark':
        drift=0.12*np.sin(tau*(Y*2+0.3*np.cos(tau*X)))+0.08*np.sin(tau*Y*5)
        channels=np.sin(tau*(X*18+drift))
        narrow=np.maximum(0,np.sin(tau*(X*31+drift*2)))**5
        h=.55+.24*channels+.10*low-.11*narrow+.025*speck
        rough=.69+.20*narrow+.06*low
    elif kind=='end':
        dx=X-.5;dy=Y-.5
        r=np.sqrt(dx*dx+dy*dy)
        a=np.arctan2(dy,dx)
        rings=np.sin(tau*(r*27+.11*np.sin(a*7)+.08*np.cos(a*3)))
        cracks=(np.maximum(0,np.cos(a*11+.3*np.sin(r*11)))**22)*np.clip((r-.17)*5,0,1)
        h=.52+.19*rings-.22*cracks+.04*speck
        rough=.72+.11*cracks+.08*rings
    elif kind=='stone':
        grain=np.sin(tau*(Y*21+.9*np.sin(tau*X*2)+.23*np.cos(tau*Y*6)))
        h=.48+.18*low+.12*grain+.06*speck
        rough=.76+.10*low+.05*grain
    else:
        twist=np.sin(tau*(X*28+Y*11))
        twist2=np.sin(tau*(X*55-Y*23))
        h=.57+.20*twist+.058*twist2+.025*speck+low*.08
        rough=.86+.06*twist2
    h=np.clip(h,0,1)
    dark=np.array(colors[0],dtype=np.float32)/255
    light=np.array(colors[1],dtype=np.float32)/255
    c=dark[None,None,:]+(light-dark)[None,None,:]*h[:,:,None]
    normal_scale={'bark':2.2,'end':1.25,'stone':1.7,'rope':1.2}[kind]
    nx=(np.roll(h,1,axis=1)-np.roll(h,-1,axis=1))*normal_scale
    ny=(np.roll(h,1,axis=0)-np.roll(h,-1,axis=0))*normal_scale
    normal=np.stack([nx,ny,np.ones_like(nx)],axis=-1)
    normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    normal=normal*.5+.5
    rough=np.repeat(np.clip(rough,.2,.98)[:,:,None],3,axis=-1)
    images={}
    for suffix, arr in [('BC',c),('N',normal),('R',rough)]:
        # Explicit texture maps exported for UE material assignment.
        img=bpy.data.images.new(name+'_'+suffix,width=n,height=n,alpha=False)
        if suffix!='BC': img.colorspace_settings.name='Non-Color'
        rgba=np.concatenate((np.clip(arr,0,1).astype(np.float32),np.ones((n,n,1),dtype=np.float32)),axis=-1)
        img.pixels.foreach_set(rgba.ravel())
        img.update()
        img.filepath_raw=str(TEX/(name+'_'+suffix+'.png'))
        img.file_format='PNG'
        img.save()
        images[suffix]=img
    m=bpy.data.materials.new('MI_Wrack_'+name)
    m.diffuse_color=tuple((dark+light)/2)+(1.0,)
    m.use_nodes=True
    nodes=m.node_tree.nodes; links=m.node_tree.links
    bs=nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.77
    bs.inputs['Metallic'].default_value=0.0
    for suff, socket in [('BC','Base Color'),('R','Roughness')]:
        t=nodes.new('ShaderNodeTexImage');t.name=name+'_'+suff;t.image=images[suff]
        links.new(t.outputs['Color'],bs.inputs[socket])
        t.location=(-500,220 if suff=='BC' else -40)
    t=nodes.new('ShaderNodeTexImage');t.image=images['N'];t.location=(-500,-270)
    normal_node=nodes.new('ShaderNodeNormalMap');normal_node.inputs['Strength'].default_value=.8
    normal_node.location=(-220,-270)
    links.new(t.outputs['Color'],normal_node.inputs['Color'])
    links.new(normal_node.outputs['Normal'],bs.inputs['Normal'])
    return m

bark=procedural_maps('WetBark',((27,23,19),(112,96,78)),'bark')
end=procedural_maps('EndGrain',((51,43,31),(140,118,86)),'end')
stone=procedural_maps('Slate',((28,43,47),(100,116,119)),'stone')
rope=procedural_maps('Hemp',((43,39,32),(128,112,78)),'rope')
parts=[]

def mesh_obj(name, verts, faces, coords, mats, indices=None):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    for mat in mats:mesh.materials.append(mat)
    uv=mesh.uv_layers.new(name='UVMap')
    for i,poly in enumerate(mesh.polygons):
        for k,li in enumerate(poly.loop_indices):
            uv.data[li].uv=coords[i][k]
        poly.use_smooth=True
        if indices:poly.material_index=indices[i]
    parts.append(obj)
    return obj

def log(name,a,b,r1,r2,bend=.08,phase=0.0):
    a=Vector(a);b=Vector(b)
    axis=(b-a).normalized()
    ref=Vector((0,0,1))
    if abs(axis.dot(ref))>.92:ref=Vector((0,1,0))
    n=ref.cross(axis).normalized();m=axis.cross(n).normalized()
    SEG=36;RINGS=24
    verts=[];faces=[];uv=[];mis=[]
    for j in range(RINGS+1):
        t=j/RINGS
        center=a.lerp(b,t)+m*bend*math.sin(t*math.pi)+n*.034*math.sin(t*math.pi*3+phase)*math.sin(t*math.pi)
        rad=r1*(1-t)+r2*t
        for i in range(SEG):
            ang=math.tau*i/SEG
            # Wide splintered ridges and long end-to-end fibers.
            shape=1+.14*math.sin(ang*5+phase)+.082*math.cos(ang*12+phase+.32*math.sin(t*8))
            shape+=.035*math.sin(t*23+ang*3)
            split=0
            if j==0 or j==RINGS:
                split=.028*(math.sin(ang*7+phase)+.38*math.cos(ang*13))
            pos=center+(n*math.cos(ang)+m*math.sin(ang))*rad*shape+axis*split
            verts.append(tuple(pos))
    for j in range(RINGS):
        for i in range(SEG):
            k=(i+1)%SEG
            faces.append((j*SEG+i,j*SEG+k,(j+1)*SEG+k,(j+1)*SEG+i))
            uv.append(((i/SEG,j/RINGS),((i+1)/SEG,j/RINGS),((i+1)/SEG,(j+1)/RINGS),(i/SEG,(j+1)/RINGS)))
            mis.append(0)
    for side,j in [(0,0),(1,RINGS)]:
        cp=a if side==0 else b
        verts.append(tuple(cp));centeridx=len(verts)-1
        for i in range(SEG):
            k=(i+1)%SEG
            ang=math.tau*i/SEG;ang2=math.tau*k/SEG
            unit1=(.5+.46*math.cos(ang),.5+.46*math.sin(ang))
            unit2=(.5+.46*math.cos(ang2),.5+.46*math.sin(ang2))
            if side==0:
                faces.append((centeridx,j*SEG+k,j*SEG+i));uv.append(((.5,.5),unit2,unit1))
            else:
                faces.append((centeridx,j*SEG+i,j*SEG+k));uv.append(((.5,.5),unit1,unit2))
            mis.append(1)
    return mesh_obj(name,verts,faces,uv,[bark,end],mis)

# Two heavy intersecting timbers, broken branch stumps and a branching snag.
log('Driftwood_Main',(-1.33,-.18,.29),(1.23,.10,.49),.24,.167,.13,.4)
log('Driftwood_Split',(-.95,.69,.21),(.84,-.61,.28),.137,.12,.06,1.8)
log('Broken_Bough',(-.68,-.08,.43),(-.24,-.22,.75),.105,.035,.065,2.3)
log('Branch_Outer',(-.24,-.22,.75),(.26,-.51,.82),.039,.017,.025,.4)
log('Branch_Side',(.38,.09,.47),(.66,.49,.64),.095,.027,.033,1.1)
# Separate split slat, lower down and offset from the main beam.
log('Splinter_Plank',(.06,.54,.13),(.96,.80,.19),.071,.044,.038,1.2)

def rock(name, loc, scale, phase):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1,location=(0,0,0))
    obj=bpy.context.object;obj.name=name
    for v in obj.data.vertices:
        q=v.co
        ang=math.atan2(q.y,q.x)
        irregular=1+.15*math.sin(ang*5+phase)*math.sin(q.z*6+phase)+.07*math.cos(q.x*9+q.y*5)
        q.x*=scale[0]*irregular
        q.y*=scale[1]*irregular
        q.z*=scale[2]*(1+.10*math.sin(ang*4+phase))
        q.z=max(q.z,-scale[2]*.68)
        q+=Vector(loc)
    # Triplanar approximation via per-face dominant plane, rock texture has no directional seam.
    uv=obj.data.uv_layers.new(name='UVMap') if not obj.data.uv_layers else obj.data.uv_layers.active
    obj.data.materials.append(stone)
    obj.data.update()
    for poly in obj.data.polygons:
        normal=poly.normal
        dom=max(range(3),key=lambda d:abs(normal[d]))
        dims=[i for i in range(3) if i!=dom]
        for li in poly.loop_indices:
            q=obj.data.vertices[obj.data.loops[li].vertex_index].co
            uv.data[li].uv=(q[dims[0]]*.9+.5,q[dims[1]]*.9+.5)
        poly.use_smooth=True
    parts.append(obj)

rock('Slate_Base_01',(-.91,.21,.21),(.44,.37,.32),.1)
rock('Slate_Base_02',(.74,.25,.19),(.35,.46,.30),1.2)
rock('Slate_Base_03',(-.32,-.44,.18),(.44,.30,.27),2.5)
rock('Slate_Base_04',(.06,.38,.17),(.33,.29,.22),3.1)
rock('Slate_Chip_05',(1.15,.45,.10),(.19,.21,.15),4.6)
rock('Slate_Chip_06',(-1.15,-.45,.11),(.24,.17,.16),5.8)

def rope_tube(name,path,radius,phase=0):
    pts=[Vector(x) for x in path]
    sides=8;verts=[];faces=[];uv=[]
    lengths=[0]
    for a,b in zip(pts,pts[1:]):lengths.append(lengths[-1]+(b-a).length)
    # Three helically laid hemp strands following the same curving centerline.
    for strand in range(3):
        base=len(verts)
        for j,center in enumerate(pts):
            tang=(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
            ref=Vector((0,0,1))
            if abs(tang.dot(ref))>.96:ref=Vector((0,1,0))
            n=tang.cross(ref).normalized();m=tang.cross(n).normalized()
            theta=math.tau*lengths[j]/.087+strand*math.tau/3+phase
            cc=center+(n*math.cos(theta)+m*math.sin(theta))*radius*.52
            for i in range(sides):
                ang=math.tau*i/sides
                v=cc+(n*math.cos(ang)+m*math.sin(ang))*radius*.65
                verts.append(tuple(v))
        for j in range(len(pts)-1):
            for i in range(sides):
                k=(i+1)%sides
                faces.append((base+j*sides+i,base+j*sides+k,base+(j+1)*sides+k,base+(j+1)*sides+i))
                uv.append(((i/sides,lengths[j]*5),((i+1)/sides,lengths[j]*5),((i+1)/sides,lengths[j+1]*5),(i/sides,lengths[j+1]*5)))
    return mesh_obj(name,verts,faces,uv,[rope])

# Three wraps around the main timber with a loose coil and trailing end.
path=[]
for i in range(180):
    t=i/179
    a=math.tau*3.0*t
    x=-.18+t*.32
    y=-.038+math.cos(a)*.229
    z=.477+math.sin(a)*.229
    path.append((x,y,z))
rope_tube('WetHemp_LashedTimber',path,.027,.5)
path=[]
for i in range(164):
    t=i/163
    a=math.tau*2.65*t+0.6
    rad=.13+.16*t
    path.append((.17+rad*math.cos(a),.63+rad*math.sin(a),.19+.075*t+.024*math.sin(a*2)))
rope_tube('WetHemp_LooseCoil',path,.024,1.8)
path=[]
for i in range(100):
    t=i/99
    path.append((.34+.78*t,.76+.21*math.sin(t*math.pi*1.8),.18+.04*math.sin(t*math.pi*3.2)))
rope_tube('WetHemp_TrailingEnd',path,.025,.1)

# Join as a single static mesh, retaining artist-friendly named material slots.
bpy.ops.object.select_all(action='DESELECT')
for obj in parts:obj.select_set(True)
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join()
obj=bpy.context.object
obj.name='SM_SeaWrack'
# Raise lowest point exactly to ground, and set centered pivot at ground.
coords=[v.co for v in obj.data.vertices]
lo=Vector(tuple(min(q[i] for q in coords) for i in range(3)))
hi=Vector(tuple(max(q[i] for q in coords) for i in range(3)))
offset=Vector((-(lo.x+hi.x)*.5,-(lo.y+hi.y)*.5,-lo.z))
for v in obj.data.vertices:v.co+=offset
# Normals and material indices. Mesh data retains all UVs.
obj.data.update()
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode='OBJECT')
# Keep textures packed for portable source; exterior PNGs also provided for UE.
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'SeaWrack.blend'))
bpy.ops.export_scene.fbx(filepath=str(OUT/'SM_SeaWrack.fbx'),use_selection=True,
    object_types={'MESH'},global_scale=1,apply_unit_scale=True,apply_scale_options='FBX_SCALE_UNITS',
    axis_forward='-Y',axis_up='Z',add_leaf_bones=False,path_mode='RELATIVE',
    use_mesh_modifiers=True,mesh_smooth_type='FACE',use_tspace=True)
obj.data.calc_loop_triangles()
dims=hi-lo
print(f'SEA_WRACK_OK dimensions_m={tuple(round(d,3) for d in dims)} verts={len(obj.data.vertices)} tris={len(obj.data.loop_triangles)} materials={len(obj.data.materials)}')
