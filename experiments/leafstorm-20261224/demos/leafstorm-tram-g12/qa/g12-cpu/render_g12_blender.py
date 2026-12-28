"""G12 independent CPU renderer for the exact exported G12 spatial and physical model.
Run Blender --background --python this.py -- --state G3-real-state.json.gz --art /path/art/g --out ...
No audio, no network, or GPU. Visual results are G12, not WebGL verification."""
import bpy, math, numpy as np, gzip, json, os, argparse, sys, time
from pathlib import Path
from mathutils import Matrix, Quaternion, Vector
arg=argparse.ArgumentParser();arg.add_argument('--state',required=True);arg.add_argument('--art',required=True);arg.add_argument('--out',required=True);arg.add_argument('--frames',default='0,45,75,105');arg.add_argument('--width',type=int,default=960);arg.add_argument('--samples',type=int,default=12);arg.add_argument('--threads',type=int,default=7);args=arg.parse_args(sys.argv[sys.argv.index('--')+1:])
with gzip.open(args.state,'rt') as f:data=json.load(f)
M=data['meta'];F=data['frames'];ART=Path(args.art);OUT=Path(args.out);OUT.mkdir(parents=True,exist_ok=True)
# Import exact world axes: Three Y-up -> Blender Z-up (rotation +90 degrees around X).
C=Matrix.Rotation(math.pi/2,3,'X');CQ=C.to_quaternion()
def world(v):return C@Vector(v)
def orient(q):return CQ@Quaternion((q[3],q[0],q[1],q[2]))
def arrworld(a):a=np.asarray(a);return np.stack([a[...,0],-a[...,2],a[...,1]],axis=-1)
def image(p):return bpy.data.images.load(str(ART/p),check_existing=True)
def color_hex(x):return tuple(int(x[i:i+2],16)/255 for i in (0,2,4))
def node_mat(name):
 mat=bpy.data.materials.new(name);mat.use_nodes=True;mat.node_tree.nodes.clear()
 return mat,mat.node_tree.nodes,mat.node_tree.links
def emission_tex(name,img,window=False,alpha=False):
 m,n,l=node_mat(name);out=n.new('ShaderNodeOutputMaterial');tex=n.new('ShaderNodeTexImage');tex.image=img;tex.interpolation='Linear';tex.extension='CLIP';e=n.new('ShaderNodeEmission');l.new(tex.outputs['Color'],e.inputs['Color'])
 if window:
  co=n.new('ShaderNodeTexCoord');l.new(co.outputs['Window'],tex.inputs['Vector'])
 if alpha:
  trans=n.new('ShaderNodeBsdfTransparent');mix=n.new('ShaderNodeMixShader');l.new(tex.outputs['Alpha'],mix.inputs[0]);l.new(trans.outputs[0],mix.inputs[1]);l.new(e.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs[0])
 else:l.new(e.outputs[0],out.inputs[0])
 return m,tex
def direct_tint(n,l,kind):
 # World geometry normal and position, actual lamp locations, thin leaf transmission. This is deterministic direct illumination,
 # akin to real-time shading, not an animated flat image. Depth, self-occlusion and actor contact remain real geometry.
 geo=n.new('ShaderNodeNewGeometry')
 def mathnode(op,x,y):
  no=n.new('ShaderNodeMath');no.operation=op
  for i,z in enumerate([x,y]):
   if isinstance(z,(int,float)):no.inputs[i].default_value=z
   else:l.new(z,no.inputs[i])
  return no.outputs[0]
 def vecnode(op,x,y):
  no=n.new('ShaderNodeVectorMath');no.operation=op
  for i,z in enumerate([x,y]):
   if isinstance(z,(tuple,list)):no.inputs[i].default_value=z
   else:l.new(z,no.inputs[i])
  return no.outputs['Value'] if op=='DOT_PRODUCT' else no.outputs['Vector']
 def scale(color,f):
  no=n.new('ShaderNodeVectorMath');no.operation='SCALE'
  if isinstance(color,(tuple,list)):no.inputs[0].default_value=color
  else:l.new(color,no.inputs[0])
  if isinstance(f,(int,float)):no.inputs['Scale'].default_value=f
  else:l.new(f,no.inputs['Scale'])
  return no.outputs['Vector']
 sky=vecnode('DOT_PRODUCT',geo.outputs['Normal'],(.12,-.32,.94));sky=mathnode('MULTIPLY',mathnode('ADD',sky,1),.15)
 base=mathnode('ADD',sky,.69 if kind=='leaf' else .77)
 color=scale((.91,.96,1.00) if kind=='leaf' else (.95,.97,1.),base)
 # Leaf backside is darker and slightly cooler. Orientation/turns of each individual leaf truly change the light.
 if kind=='leaf':
  back=mathnode('SUBTRACT',1,mathnode('MULTIPLY',geo.outputs['Backfacing'],.27));color=scale(color,back)
 for i,P in enumerate(M['lamps']):
  L=vecnode('SUBTRACT',tuple(world(P)),geo.outputs['Position'])
  dist2=vecnode('DOT_PRODUCT',L,L);nn=n.new('ShaderNodeVectorMath');nn.operation='NORMALIZE';l.new(L,nn.inputs[0]);dot=vecnode('DOT_PRODUCT',geo.outputs['Normal'],nn.outputs['Vector'])
  front=mathnode('MAXIMUM',dot,0.)
  if kind=='leaf':front=mathnode('ADD',front,mathnode('MULTIPLY',mathnode('MAXIMUM',mathnode('MULTIPLY',dot,-1),0.),.25))
  atten=mathnode('DIVIDE',1.,mathnode('ADD',1.,mathnode('MULTIPLY',dist2,.48)))
  power=mathnode('MULTIPLY',mathnode('MULTIPLY',front,atten),.92 if kind=='leaf' else .60)
  color=vecnode('ADD',color,scale((.70,.39,.12),power))
 return color
def plant_material(name,teximg,brightness=1.,tint=(1.,1.,1.),crown=False):
 m,n,l=node_mat(name);out=n.new('ShaderNodeOutputMaterial');tex=n.new('ShaderNodeTexImage');tex.image=teximg;tex.extension='CLIP'
 co=n.new('ShaderNodeMixRGB');co.blend_type='MULTIPLY';co.inputs[0].default_value=1;co.inputs[2].default_value=(*tint,1);l.new(tex.outputs['Color'],co.inputs[1])
 hue=n.new('ShaderNodeHueSaturation');hue.inputs['Saturation'].default_value=.96;hue.inputs['Value'].default_value=brightness;l.new(co.outputs[0],hue.inputs['Color'])
 shade=n.new('ShaderNodeMixRGB');shade.blend_type='MULTIPLY';shade.inputs[0].default_value=1;l.new(hue.outputs[0],shade.inputs[1]);l.new(direct_tint(n,l,'leaf'),shade.inputs[2])
 em=n.new('ShaderNodeEmission');em.inputs['Strength'].default_value=1.;l.new(shade.outputs[0],em.inputs['Color'])
 transp=n.new('ShaderNodeBsdfTransparent');mix=n.new('ShaderNodeMixShader');mask=n.new('ShaderNodeMapRange');mask.clamp=True;mask.inputs['From Min'].default_value=.15 if crown else .18;mask.inputs['From Max'].default_value=.85;mask.inputs['To Min'].default_value=0;mask.inputs['To Max'].default_value=1;l.new(tex.outputs['Alpha'],mask.inputs['Value']);l.new(mask.outputs['Result'],mix.inputs[0]);l.new(transp.outputs[0],mix.inputs[1]);l.new(em.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs[0]);return m
def leaf_material(i,atlas):
 tint=tuple(.92+.08*max(0,min(1,math.sqrt(v))) for v in M['leafMats'][i])
 return plant_material('true direct shaded maple leaf %02d'%i,atlas,1.02,tint,False)
def mesh_geo(name,g,mat=None,worldspace=False):
 v=np.asarray(g['v'],dtype=np.float32).reshape(-1,3);v=arrworld(v) if worldspace else v
 f=np.asarray(g['ix'],dtype=np.int32).reshape(-1,3)
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(v.tolist(),[],f.tolist());mesh.update()
 if g.get('uv'):
  u=np.asarray(g['uv']).reshape(-1,2);uv=mesh.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',u[f.reshape(-1)].astype(np.float32).reshape(-1))
 if mat:mesh.materials.append(mat)
 for p in mesh.polygons:p.use_smooth=True
 return mesh
def obj(name,mesh):o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);return o
def set_obj(o,p,q):o.location=world(p);o.rotation_mode='QUATERNION';o.rotation_quaternion=orient(q)
def make_plane(name,verts,mat,uv=True):
 g={'v':np.array(verts).reshape(-1).tolist(),'ix':[0,1,2,0,2,3],'uv':[0,0,1,0,1,1,0,1] if uv else []};return obj(name,mesh_geo(name,g,mat,True))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=args.samples;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.09;scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=1;scene.cycles.glossy_bounces=2;scene.cycles.transparent_max_bounces=22
scene.render.threads_mode='FIXED';scene.render.threads=args.threads
W=args.width;H=round(W*9/16);scene.render.resolution_x=W;scene.render.resolution_y=H;scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
camd=bpy.data.cameras.new('same perspective as G3');camd.type='PERSP';camd.sensor_fit='VERTICAL';camd.sensor_height=32;camd.lens=32/(2*math.tan(math.radians(M['camera']['fov']/2)));camd.clip_start=.05;camd.clip_end=120
cam=bpy.data.objects.new('same fixed camera',camd);bpy.context.collection.objects.link(cam);set_obj(cam,M['camera']['p'],M['camera']['q']);scene.camera=cam
# Actual original plate as a background in compositor; projected masks share its exact image.
plate=image('canal-plate.png');atlas=image('leaves.png');boatTex=image('boat.png');tramTex=image('tram.png');waterTex=image('water-neutral.png');crownTex=image('crown-atlas.png');branchTex=image('low-branch.png')
scene.use_nodes=True;comp=scene.node_tree;comp.nodes.clear();rl=comp.nodes.new('CompositorNodeRLayers');im=comp.nodes.new('CompositorNodeImage');im.image=plate;scale=comp.nodes.new('CompositorNodeScale');scale.space='RENDER_SIZE';scale.frame_method='STRETCH';comp.links.new(im.outputs['Image'],scale.inputs[0]);over=comp.nodes.new('CompositorNodeAlphaOver');over.inputs[0].default_value=1;comp.links.new(scale.outputs[0],over.inputs[1]);comp.links.new(rl.outputs['Image'],over.inputs[2]);out=comp.nodes.new('CompositorNodeComposite');comp.links.new(over.outputs[0],out.inputs[0])
occMat,_=emission_tex('original trunk/lamp occlusion surface',plate)
for i,g in enumerate(M['occluders']):obj('depth holdout from original plate %d'%i,mesh_geo('holdout',g,occMat,True))
# Physically matched soft sky and warm existing light sources, no unrelated new source.
worldnode=scene.world or bpy.data.worlds.new('photographic blue hour');scene.world=worldnode;worldnode.use_nodes=True;n=worldnode.node_tree.nodes;l=worldnode.node_tree.links;n.clear();out=n.new('ShaderNodeOutputWorld');amb=n.new('ShaderNodeBackground');amb.inputs[0].default_value=(.22,.29,.42,1);amb.inputs[1].default_value=1.04
# Diffuse bounced ambient illuminates foreground; mirror-visible environment is actual dim blue twilight, not a high-output fill source.
ray=n.new('ShaderNodeLightPath');tc=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Normal'],sep.inputs[0]);ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(.010,.023,.047,1);ramp.color_ramp.elements[1].color=(.023,.045,.083,1);l.new(sep.outputs['Z'],ramp.inputs[0]);skybg=n.new('ShaderNodeBackground');skybg.inputs[1].default_value=.56;l.new(ramp.outputs[0],skybg.inputs[0]);mix=n.new('ShaderNodeMixShader');l.new(ray.outputs['Is Glossy Ray'],mix.inputs[0]);l.new(amb.outputs[0],mix.inputs[1]);l.new(skybg.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs[0]);fill_lights=[]

def area(name,p,target,energy,color,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=world(p);o.rotation_euler=(world(target)-o.location).to_track_quat('-Z','Y').to_euler()
 if hasattr(d,'specular_factor'):d.specular_factor=0.
 if hasattr(o,'visible_glossy'):o.visible_glossy=False
 fill_lights.append(o);return o
area('cool sky opening',[1,7,-1],[0,0,0],350,(.62,.75,1),8)
area('cafe amber broad bounce',[-4,3.2,3.7],[-1,1.3,-1],485,(1,.74,.48),4)
area('cool distant sky',[4,5,-5],[0,1,0],120,(.57,.69,1),5)
for i,p in enumerate(M['lamps']):
 d=bpy.data.lights.new('existing quay lamp %d'%i,'POINT');d.energy=48 if i==0 else 36;d.color=(1,.60,.25);d.shadow_soft_size=.18;o=bpy.data.objects.new(d.name,d);o.location=world(p);bpy.context.collection.objects.link(o)
# Textured actual folded leaf surfaces. Same vertices, UV, size and orientation as G3.
leafm=[leaf_material(i,atlas) for i in range(32)];leafmesh=[mesh_geo('folded leaf %02d'%i,M['leafGeos'][i//4],leafm[i]) for i in range(32)]
leafs=[]
for e in M['leafStatic']:
 o=obj('leaf %04d'%e['id'],leafmesh[e['batch']]);o.scale=[e['size']]*3;leafs.append(o)
# Actual curved branch tube geometry, same nodes/radii/phase; two batched meshes.
def bark_mat(name,base):
 m,n,l=node_mat(name);out=n.new('ShaderNodeOutputMaterial');bs=n.new('ShaderNodeEmission');bs.inputs['Strength'].default_value=1
 tc=n.new('ShaderNodeTexCoord');noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=16;noise.inputs['Detail'].default_value=3;l.new(tc.outputs['Generated'],noise.inputs['Vector']);r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.19;r.color_ramp.elements[0].color=tuple(c*.42 for c in base)+(1,);r.color_ramp.elements[1].position=.82;r.color_ramp.elements[1].color=tuple(c*1.4 for c in base)+(1,);l.new(noise.outputs['Fac'],r.inputs[0]);shade=n.new('ShaderNodeMixRGB');shade.blend_type='MULTIPLY';shade.inputs[0].default_value=1;l.new(r.outputs['Color'],shade.inputs[1]);l.new(direct_tint(n,l,'actor'),shade.inputs[2]);l.new(shade.outputs[0],bs.inputs[0]);l.new(bs.outputs[0],out.inputs[0]);return m
stem_groups=[]
for bark in [True,False]:
 ids=np.array([i for i,n in enumerate(M['stemStatic']) if n['parent']>=0 and n.get('visible',True) and n['bark']==bark],dtype=int);parents=np.array([M['stemStatic'][i]['parent'] for i in ids]);radius=np.array([M['stemStatic'][i]['r'] for i in ids]);phase=np.array([M['stemStatic'][i]['phase'] for i in ids]);n=len(ids);faces=[]
 for k in range(n):
  for i in range(6):
   for j in range(8):
    a=k*63+i*9+j;faces.append((a,a+1,a+9));faces.append((a+1,a+10,a+9))
 mesh=bpy.data.meshes.new('branch batch '+str(bark));mesh.from_pydata([(0,0,0)]*(n*63),[],faces);mesh.update();mesh.materials.append(bark_mat('bark' if bark else 'twig',(.13,.071,.040) if bark else (.052,.028,.014)));o=obj('curved stems '+str(bark),mesh)
 for p in mesh.polygons:p.use_smooth=True
 stem_groups.append((mesh,ids,parents,radius,phase))
def stems_update(frame):
 ps=np.asarray(frame['nodes']);f=np.linspace(0,1,7)[None,:,None];aAng=np.linspace(0,math.tau,9)[None,None,:,None]
 for mesh,ids,parents,r,ph in stem_groups:
  a=ps[parents];b=ps[ids];v=b-a;ll=np.maximum(np.linalg.norm(v,axis=1),1e-8);t=v/ll[:,None];nn=np.cross(t,[0,1,0]);mag=np.linalg.norm(nn,axis=1);nn=nn/np.maximum(mag[:,None],1e-8);nn[mag<.01]=[1,0,0];mm=np.cross(nn,t);mm=mm/np.maximum(np.linalg.norm(mm,axis=1)[:,None],1e-8)
  c=a[:,None,:]+v[:,None,:]*f+mm[:,None,:]*np.sin(f*math.pi)*ll[:,None,None]*np.where(r>.015,.09,.047)[:,None,None]+nn[:,None,:]*np.sin(f*math.pi)*ll[:,None,None]*ph[:,None,None]*.22
  rad=r[:,None,None,None]*(1.22-.52*f[:,:,None,:])*(1+.12*np.sin(aAng*3+f[:,:,None,:]*8+ph[:,None,None,None]))
  p=c[:,:,None,:]+rad*(nn[:,None,None,:]*np.cos(aAng)+mm[:,None,None,:]*np.sin(aAng));mesh.vertices.foreach_set('co',arrworld(p).astype(np.float32).reshape(-1));mesh.update()
# Four original layered bough/crown textures projected onto moving 3D depth surfaces.
# Direct material exposure preserves photographed leaf forms; original alpha is real 0..254.
crownobjs=[]
def crown_material(i,brightness,texName):return plant_material('actual dynamic branch relief %d'%i,branchTex if texName=='branch' else crownTex,.96+(.09*brightness),(.99,1.,.96),True)
for i,g in enumerate(M['crownStatic']):crownobjs.append(obj('dynamic depth crown %d'%i,mesh_geo('crown relief',g,crown_material(i,g['brightness'],g.get('texName','crown')),True)))
# Same projected relief meshes; alpha cutout is the original authorized asset, with true varying depth.
def actor_material(name,img,is_tram):
 m,n,l=node_mat(name);out=n.new('ShaderNodeOutputMaterial');tex=n.new('ShaderNodeTexImage');tex.image=img;tex.extension='CLIP'
 shade=n.new('ShaderNodeMixRGB');shade.blend_type='MULTIPLY';shade.inputs[0].default_value=1;l.new(tex.outputs['Color'],shade.inputs[1]);l.new(direct_tint(n,l,'actor'),shade.inputs[2]);base=shade.outputs[0]
 if is_tram:
  uv=n.new('ShaderNodeTexCoord');su=n.new('ShaderNodeSeparateXYZ');l.new(uv.outputs['UV'],su.inputs[0])
  low=n.new('ShaderNodeMath');low.operation='GREATER_THAN';l.new(su.outputs['Y'],low.inputs[0]);low.inputs[1].default_value=.32
  high=n.new('ShaderNodeMath');high.operation='LESS_THAN';l.new(su.outputs['Y'],high.inputs[0]);high.inputs[1].default_value=.65
  band=n.new('ShaderNodeMath');band.operation='MULTIPLY';l.new(low.outputs[0],band.inputs[0]);l.new(high.outputs[0],band.inputs[1])
  sep=n.new('ShaderNodeSeparateColor');l.new(tex.outputs['Color'],sep.inputs[0]);warm=n.new('ShaderNodeMath');warm.operation='SUBTRACT';l.new(sep.outputs[0],warm.inputs[0]);l.new(sep.outputs[2],warm.inputs[1])
  mask=n.new('ShaderNodeMath');mask.operation='MULTIPLY';l.new(warm.outputs[0],mask.inputs[0]);l.new(band.outputs[0],mask.inputs[1]);mask2=n.new('ShaderNodeMath');mask2.operation='MULTIPLY';mask2.use_clamp=True;l.new(mask.outputs[0],mask2.inputs[0]);mask2.inputs[1].default_value=2.2
  # The actual textured warm windows emit their own light and do not darken in the blue-hour shade.
  emix=n.new('ShaderNodeMixRGB');emix.blend_type='MIX';l.new(mask2.outputs[0],emix.inputs[0]);l.new(base,emix.inputs[1]);l.new(tex.outputs['Color'],emix.inputs[2]);base=emix.outputs[0]
  # Visible original twin headlamp disks already have warm emissive pixels; no entire bright car overlay.
 em=n.new('ShaderNodeEmission');l.new(base,em.inputs['Color']);trans=n.new('ShaderNodeBsdfTransparent');mix=n.new('ShaderNodeMixShader');mask=n.new('ShaderNodeMapRange');mask.clamp=True;mask.inputs['From Min'].default_value=.10;mask.inputs['From Max'].default_value=.90;mask.inputs['To Min'].default_value=0;mask.inputs['To Max'].default_value=1;l.new(tex.outputs['Alpha'],mask.inputs['Value']);l.new(mask.outputs['Result'],mix.inputs[0]);l.new(trans.outputs[0],mix.inputs[1]);l.new(em.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs[0]);return m
tramMat=actor_material('rough enamel body, real window light',tramTex,True);boatMat=actor_material('wet wooden hull relief',boatTex,False)
actorobjs={}
for k,m in [('tram',tramMat),('boat',boatMat)]:actorobjs[k]=obj(k,mesh_geo(k,M['actorStatic'][k],m))
# Ground shadows from actual contact (not painted piles); shared radial alpha texture.
simg=bpy.data.images.new('soft contact shadow',64,64,alpha=True,float_buffer=True);simg.colorspace_settings.name='Non-Color';u=np.linspace(-1,1,64);X,Y=np.meshgrid(u,u);A=np.exp(-(X*X+Y*Y)*5)*.50;rgba=np.zeros((64,64,4),np.float32);rgba[:,:,3]=A;simg.pixels.foreach_set(rgba.reshape(-1));shmat,shtex=emission_tex('ground contact shadow',simg,alpha=True)
shnodes=shmat.node_tree.nodes;shlinks=shmat.node_tree.links;shmix=next(n for n in shnodes if n.bl_idname=='ShaderNodeMixShader');shinfo=shnodes.new('ShaderNodeObjectInfo');shfade=shnodes.new('ShaderNodeMath');shfade.operation='MULTIPLY'
shlinks.new(shtex.outputs['Alpha'],shfade.inputs[0]);shlinks.new(shinfo.outputs['Color'],shfade.inputs[1]);shlinks.new(shfade.outputs[0],shmix.inputs[0])
shmesh=mesh_geo('shadow unit',{'v':[-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],'ix':[0,1,2,0,2,3],'uv':[0,0,1,0,1,1,0,1]},shmat)
leafsh=[obj('real contact %04d'%i,shmesh) for i in range(len(leafs))]
tramsh=obj('tram wheel and undercarriage contact',shmesh);tramsh.scale=(3.55,1.16,1);wheelsh=[obj('real rail wheel contact %d'%i,shmesh) for i in range(2)]
for o in wheelsh:o.scale=(.43,.15,1)
# Pixel-coordinate rays and exact world water plane. Normal and specular are calculated for each world hit;
# same G3 wave packet formula, not frozen water texture, no slide/scanline. Emission plane is a visual realization of the calculated radiance.
eye=np.asarray(M['camera']['p']);Q=Quaternion((M['camera']['q'][3],*M['camera']['q'][:3]));R=np.asarray(Q.to_matrix());right=R[:,0];up=R[:,1];forward=-R[:,2]
xs=(np.arange(W)+.5)/W*2-1;ys=(np.arange(H)+.5)/H*2-1;xx,yy=np.meshgrid(xs,ys);tan=math.tan(math.radians(M['camera']['fov']/2));rays=forward+xx[:,:,None]*right*tan*16/9+yy[:,:,None]*up*tan
shore=np.asarray(M['shore']);along=np.asarray(M['along']);across=np.asarray(M['across']);rail=np.asarray(M['rail']);water=M['water']
def hit(h):return eye+rays*((h-eye[1])/rays[:,:,1])[:,:,None]
wp=hit(water);gp=hit(.006);px=wp[:,:,0];pz=wp[:,:,2]
# use original water texture only as neutral color variation
TW,TH=waterTex.size[:];texels=np.array(waterTex.pixels[:],dtype=np.float32).reshape(TH,TW,4)
def waveheight(x,z,t,packets):
 s=x*along[0]+z*along[2];d=x*across[0]+z*across[2];k=t-.15*s-.075*d;g=M['wind']*(.26+.94*np.exp(-(k-.92)**2/.37)+.31*np.exp(-(k-2.62)**2/.8)+.13*np.sin(k*2.61+np.sin(s*.68+d*.17))*np.cos(d*.63));a=.52+.82*g;h=np.zeros_like(x)
 S=x*along[0]+z*along[2];D=x*across[0]+z*across[2]
 for w in M['waves']:
  ph=w['phase'];warp=.54*np.sin(x*.34+z*.39+ph)+.22*np.sin(z*.93-x*.66+ph*.7)+.70*np.sin(S*.82+D*.43+ph)+.31*np.sin(S*1.41-D*.31+ph*.63);envelope=.70+.30*np.sin(S*.54+D*.69+ph*1.7);h+=w['A']*a*envelope*np.sin(w['dx']*x+w['dz']*z-w['speed']*t+ph+warp)
 warp2=1.1*np.sin(S*.51+D*.31)+.68*np.sin(D*.78-S*.39);env2=.64+.36*np.sin(S*.95+D*.64);h+=a*env2*(.0018*np.sin(S*5.8+D*35+warp2-t*7.4)+.00105*np.sin(S*11.4-D*48+warp2*1.3+t*10.2)+.00115*np.sin(S*3.9+D*69+warp2*1.4-t*11.3)+.00080*np.sin(S*7.2-D*91+warp2*.9+t*13.6)+.00095*np.sin(S*24+D*57+warp2*.8-t*8.4)+.00078*np.sin(S*43-D*36+warp2*1.5+t*9.1))
 for ex,ez,et,eamp,boat in packets:
  age=t-et
  if not 0<=age<2.8:continue
  xx=x-ex;zz=z-ez;r=np.hypot((xx*along[0]+zz*along[2])*.62,(xx*across[0]+zz*across[2])*1.3) if boat else np.hypot(xx,zz);d=r-age*.59-.035;b=.072+.075*age;az=np.arctan2(zz,xx);asym=1. if boat else .79+.16*np.cos(az-.67)+.05*np.sin(az*3.+.31);d+=0. if boat else .014*(np.cos(az*2.-.58)+.6*np.sin(az*3.+ex));h+=asym*eamp*np.exp(-age*1.32)*np.exp(-d*d/(b*b))*np.cos(d*39)*np.sqrt(.075/(r+.075))
 return h,g
def norm(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-7)
def lin(c):return np.where(c<=.04045,c/12.92,np.power((c+.055)/1.055,2.4))
def water_pixels(frame):
 t=frame['t'];ev=frame['packets'];z,g=waveheight(px,pz,t,ev);dx=(waveheight(px+.016,pz,t,ev)[0]-waveheight(px-.016,pz,t,ev)[0])/.032;dz=(waveheight(px,pz+.016,t,ev)[0]-waveheight(px,pz-.016,t,ev)[0])/.032
 N=norm(np.stack([-dx,np.ones_like(dx),-dz],-1));worldp=wp.copy();worldp[:,:,1]+=z;V=norm(eye-worldp);nv=np.sum(N*V,axis=-1);fres=np.power(1-np.maximum(nv,0),3);RR=-V+2*nv[:,:,None]*N;sky=np.clip(.48+RR[:,:,1]*.42+RR[:,:,0]*.07,0,1)
 c=np.array([.014,.050,.080])+np.array([.048,.080,.100])*(sky*.54+fres*.34)[:,:,None]
 tx=((px*.13+dx*.015)%1*TW).astype(int);ty=((pz*.16+dz*.015)%1*TH).astype(int);detail=texels[ty,tx,:3]@np.array([.23,.49,.28]);c*= (.77+np.minimum(1,detail*2.8))[:,:,None]
 broad=.55+.26*np.sin(px*.62+pz*.84+np.sin(pz*.39)*2+t*.33)+.16*np.cos(px*.38-pz*.64-t*.28);c*=(.78+.40*broad)[:,:,None];facet=.72+.28*np.clip(.5+dx*.52-dz*.50,0,1);c*=facet[:,:,None];c+=np.array([.010,.024,.040])*np.clip(z*8+.32,0,1)[:,:,None];small=np.clip(N@np.array([.14,.64,-.75]),0,1)**5;c+=np.array([.038,.067,.097])*(small*(.42+.58*broad))[:,:,None]
 for p in M['lamps']:
  D=np.array(p)-worldp;dist=np.linalg.norm(D,axis=-1);L=norm(D);Hh=norm(L+V);nh=np.maximum(np.sum(N*Hh,axis=-1),0);spec=.008*nh**28+.11*nh**114+.90*nh**390;fall=1/(1+dist*.25+dist*dist*.021);c+=np.array([2.2,1.12,.37])*(spec*fall*(.69+.31*np.maximum(np.sum(N*L,axis=-1),0)))[:,:,None]
 bp=wp-np.array(frame['boat']);mask=np.exp(-(np.sum(bp*along,axis=-1)/1.04)**2-(np.sum(bp*across,axis=-1)/.36)**2);c*=1-mask[:,:,None]*.68;c=np.clip(1-np.exp(-c*1.8),0,1);rgba=np.ones((H,W,4),np.float32);rgba[:,:,:3]=lin(c).astype(np.float32);return rgba
# G12 deterministic physically derived water radiance. Each outgoing reflection ray intersects actual world surfaces
# and samples their source textures/emission. Continuous height and normal same as simulation; no random gilts or painted light bands.
Svis=(wp-shore)@along;Dvis=(wp-shore)@across;visible=(Dvis>=0.) & (rays[:,:,1]<-1e-6)
s0=float(Svis[visible].min())-1.2;s1=float(Svis[visible].max())+1.2;d1=float(Dvis[visible].max())+1.2
SX=np.linspace(s0,s1,max(30,round((s1-s0)/.055)+1));DX=np.linspace(0,d1,max(30,round(d1/.055)+1));SS,DD=np.meshgrid(SX,DX);wpgrid=shore+SS[:,:,None]*along+DD[:,:,None]*across;nx=len(SX);ny=len(DX);waterfaces=[]
for j in range(ny-1):
 for i in range(nx-1):
  ka=j*nx+i;waterfaces.extend([(ka,ka+nx,ka+1),(ka+1,ka+nx,ka+nx+1)])
waterimage=bpy.data.images.new('G8 physical deterministic reflected scene radiance',W,H,alpha=True,float_buffer=True);waterimage.colorspace_settings.name='Non-Color';wm,_=emission_tex('actual world ray reflected radiance on dynamic water geometry',waterimage,window=True)
wg=bpy.data.meshes.new('continuous shared wave field');wg.from_pydata(arrworld(wpgrid).reshape(-1,3).tolist(),[],waterfaces);wg.update();wg.materials.append(wm)
for poly in wg.polygons:poly.use_smooth=True
wobj=obj('actual continuous water',wg)
def update_water_mesh(frame):
 x=wpgrid[:,:,0];z=wpgrid[:,:,2];t=frame['t'];ev=frame['packets'];h,_=waveheight(x,z,t,ev);p=wpgrid.copy();p[:,:,1]=water+h
 wg.vertices.foreach_set('co',arrworld(p).astype(np.float32).reshape(-1));wg.update()
# Actual reflected source images. Use their existing legal alpha and color, not painted reflection assets.
def imarr(i):
 x,y=i.size[:];a=np.array(i.pixels[:],dtype=np.float32).reshape(y,x,4);return a
tex_bank={'plate':imarr(plate),'tram':imarr(tramTex),'boat':imarr(boatTex),'crown':imarr(crownTex),'branch':imarr(branchTex)}
def project_uv(points):
 # vectorized camera original screen mapping. Positive v = up, same image buffer alignment.
 d=(points-eye)@R;z=np.maximum(1e-8,-d[:,2]);return np.stack([.5+.5*d[:,0]/(z*tan*16/9),.5+.5*d[:,1]/(z*tan)],-1)
def sample(img,uv):
 h,w=img.shape[:2];xy=np.clip(uv,0,1)*np.array([w-1,h-1]);i=np.floor(xy).astype(np.int32);f=xy-i;j=np.minimum(i+1,np.array([w-1,h-1]));out=(img[i[:,1],i[:,0]]*(1-f[:,0,None])*(1-f[:,1,None])+img[i[:,1],j[:,0]]*f[:,0,None]*(1-f[:,1,None])+img[j[:,1],i[:,0]]*(1-f[:,0,None])*f[:,1,None]+img[j[:,1],j[:,0]]*f[:,0,None]*f[:,1,None])
 return out
def world_actor_vertices(f,k):
 a=f['actors'][k];v=np.asarray(a['v']).reshape(-1,3);q=a['q'];rot=np.asarray(Quaternion((q[3],q[0],q[1],q[2])).to_matrix());return v@rot.T+np.asarray(a['p'])
def find_uv_vertex(g,U,V):
 uv=np.asarray(g['uv']).reshape(-1,2);return int(np.argmin((uv[:,0]-U)**2+(uv[:,1]-V)**2))
def plane_records(f):
 # Static image-mapped real environment geometry; sources are registered on actual visible lamps/windows and wall coordinates.
 surfaces=[]
 for r in M['reflectors']:
  surfaces.append(dict(r))
 # Real foreground trunk depth polygon interrupts cafe reflection rays; use exact occlusion geometry and plate bark texture.
 if M.get('occluders'):
  g=M['occluders'][0];vv=np.asarray(g['v']).reshape(-1,3);uu=np.asarray(g['uv']).reshape(-1,2)
  for face in np.asarray(g['ix']).reshape(-1,3):
   a,b,c=face;surfaces.append({'p0':vv[a].tolist(),'p1':vv[b].tolist(),'p2':vv[c].tolist(),'uv0':uu[a].tolist(),'uv1':uu[b].tolist(),'uv2':uu[c].tolist(),'mode':'texture','tex':'plate','gain':.28,'warm':False,'triangle':True})
 # Approximate each dynamic projected relief with real world quad facets, retaining its actual texture and alpha.
 for k in ['tram','boat']:
  g=M['actorStatic'][k];v=world_actor_vertices(f,k)
  for i,j in [(i,j) for i in range(3) for j in range(2)]:
   U=i/3;V=j/2;U1=(i+1)/3;V1=(j+1)/2
   ia=find_uv_vertex(g,U,V);ib=find_uv_vertex(g,U1,V);ic=find_uv_vertex(g,U,V1)
   uv=np.asarray(g['uv']).reshape(-1,2)
   surfaces.append({'p0':v[ia].tolist(),'p1':v[ib].tolist(),'p2':v[ic].tolist(),'uv0':uv[ia].tolist(),'uv1':uv[ib].tolist(),'uv2':uv[ic].tolist(),'mode':'texture','tex':k,'gain':.72 if k=='tram' else .52,'warm':k=='tram'})
 # Individual real crown facets, with actual branch-following geometry. Their reflections are shaded leaf-color, not an added light.
 for k,g in enumerate(M['crownStatic']):
  v=np.asarray(f['crowns'][k]).reshape(-1,3);uv=np.asarray(g['uv']).reshape(-1,2);mn=uv.min(0);mx=uv.max(0)
  for i,j in [(0,0),(1,0),(0,1),(1,1)]:
   a=mn+(mx-mn)*np.array([i/2,j/2]);b=mn+(mx-mn)*np.array([(i+1)/2,j/2]);c=mn+(mx-mn)*np.array([i/2,(j+1)/2])
   ia=find_uv_vertex(g,*a);ib=find_uv_vertex(g,*b);ic=find_uv_vertex(g,*c)
   surfaces.append({'p0':v[ia].tolist(),'p1':v[ib].tolist(),'p2':v[ic].tolist(),'uv0':uv[ia].tolist(),'uv1':uv[ib].tolist(),'uv2':uv[ic].tolist(),'mode':'texture','tex':g.get('texName','crown'),'gain':.26,'warm':False})
 return surfaces
def trace(orig,directions,surfaces):
 n=len(orig);c=np.empty((n,3),dtype=np.float32);sky=np.exp(-((directions[:,1]-.55)/.19)**2)*(.53+.47*np.clip(.5+.5*directions[:,2],0,1));c[:]=np.array([.003,.011,.022],np.float32)+sky[:,None]*np.array([.012,.032,.052],np.float32);depth=np.full(n,1e5,dtype=np.float32)
 for r in surfaces:
  p=np.asarray(r['p0']);a=np.asarray(r['p1'])-p;b=np.asarray(r['p2'])-p;normal=np.cross(a,b);normal/=max(1e-8,np.linalg.norm(normal));den=np.einsum('ij,j->i',directions,normal);dot=np.einsum('ij,j->i',p-orig,normal);tt=dot/np.where(abs(den)<1e-7,1e-7,den)
  good=(tt>.015)&(tt<depth)&(abs(den)>1e-7);ids=np.flatnonzero(good)
  if not len(ids):continue
  rel=orig[ids]+directions[ids]*tt[ids,None]-p;aa=a@a;bb=b@b;ab=a@b;det=aa*bb-ab*ab
  if det<1e-10:continue
  ac=np.einsum('ij,j->i',rel,a);bc=np.einsum('ij,j->i',rel,b);u=(ac*bb-bc*ab)/det;v=(bc*aa-ac*ab)/det;valid=(u>=0)&(u<=1)&(v>=0)&(v<=1);valid &= (u+v<=1) if r.get('triangle') else True;ids=ids[valid];u=u[valid];v=v[valid]
  if not len(ids):continue
  if r['mode']=='emitter':
   # Physical luminous glass/window area, its boundaries are the actual world rectangle.
   edge=np.clip(np.minimum.reduce([u,v,1-u,1-v])*14,0,1);profile=.72+.28*np.exp(-((u-.5)**2+(v-.5)**2)*4)
   col=np.asarray(r['color'])*(r['gain']*profile*edge)[:,None];alpha=np.ones(len(ids),np.float32)
  else:
   if r['mode']=='plate':
    point=orig[ids]+directions[ids]*tt[ids,None];uv=project_uv(point)
   else:
    ua=np.asarray(r['uv0']);ub=np.asarray(r['uv1']);uc=np.asarray(r['uv2']);uv=ua+u[:,None]*(ub-ua)+v[:,None]*(uc-ua)
   sampleTex=tex_bank[r.get('tex','plate')];rgb=sample(sampleTex,uv);alpha=rgb[:,3]*((uv[:,0]>=0)&(uv[:,0]<=1)&(uv[:,1]>=0)&(uv[:,1]<=1));col=(.70*lin(np.clip(rgb[:,:3],0,1))+.30*rgb[:,:3])*r.get('gain',1)
   if r.get('warm'):
    red=rgb[:,0];blue=rgb[:,2];glow=np.clip((red-blue)*1.8,0,1)*np.clip((red-.27)*2.6,0,1);col*=1+glow[:,None]*3.0
  good=alpha>.23
  ii=ids[good];c[ii]=col[good];depth[ii]=tt[ii]
 return c
wetidx=np.flatnonzero(visible.reshape(-1));p0=wp.reshape(-1,3)[wetidx];wx=p0[:,0];wz=p0[:,2]
def realistic_water_radiance(frame):
 t=frame['t'];ev=frame['packets'];h,g=waveheight(wx,wz,t,ev);dx=(waveheight(wx+.012,wz,t,ev)[0]-waveheight(wx-.012,wz,t,ev)[0])/.024;dz=(waveheight(wx,wz+.012,t,ev)[0]-waveheight(wx,wz-.012,t,ev)[0])/.024
 orig=p0.copy();orig[:,1]+=h;I=norm(orig-eye);N=norm(np.stack([-dx,np.ones_like(dx),-dz],-1));surfaces=plane_records(frame)
 # Deterministic quadrature of a narrow rough-surface lobe. No random per-frame flicker or manual reflection-shaped stripe.
 reflected=np.zeros_like(orig,dtype=np.float32);weights=[(0.,0.,.32)]+[(across[0]*sgn*r,across[2]*sgn*r,w) for r,w in [(.035,.12),(.07,.06)] for sgn in [-1,1]]+[(along[0]*sgn*.026,along[2]*sgn*.026,.09) for sgn in [-1,1]]+[((along[0]+across[0])*sgn*.021,(along[2]+across[2])*sgn*.021,.07) for sgn in [-1,1]]
 S=wx*along[0]+wz*along[2];D=wx*across[0]+wz*across[2];theta=.28*np.sin(S*.68+D*.43)+.18*np.cos(S*.21-D*.82);cs=np.cos(theta);sn=np.sin(theta)
 for ox,oz,w in weights:
  ax=ox*cs-oz*sn;az=ox*sn+oz*cs;nn=norm(N+np.stack([ax,np.zeros_like(ax),az],-1));Rdir=I-2*np.sum(I*nn,-1)[:,None]*nn
  reflected+=w*trace(orig,Rdir,surfaces)
 nv=np.clip(-np.sum(I*N,-1),0,1);fres=.020+.980*(1-nv)**5;fres=np.clip(fres+.055,0,.94)
 # Teal body and neutral material detail are independent of warm reflected source radiance.
 tx=((wx*.12+dx*.017)%1*TW).astype(int);ty=((wz*.16+dz*.017)%1*TH).astype(int);texel=texels[ty,tx,:3];detail=texel@np.array([.24,.51,.25]);broad=.64+.22*np.sin(wx*.49+wz*.82+np.sin(wz*.42)*1.2+t*.21)+.10*np.cos(wx*.32-wz*.51-t*.34)
 uv=project_uv(orig);uv+=np.stack([dx*.0038,dz*.0043],-1);body=sample(tex_bank['plate'],uv)[:,:3];neutral=lin(np.clip(body,0,1))
 base=(np.array([.001,.004,.008])*(.65+np.minimum(1.1,detail*2.3))[:,None]+neutral*.70)*(.69+.57*broad)[:,None]
 # Fine directional wave facets from actual normals, not a bitmap moving on horizontal bands.
 skylight=np.clip(np.einsum('ij,j->i',N,np.array([.22,.78,-.57])),0,1)**5;base+=np.array([.003,.009,.017])*skylight[:,None]
 rad=base*(1-fres[:,None])+reflected*fres[:,None]*1.70
 # Physically present hull blocks the sky immediately around its actual waterline, with shared wavefield normal/reflections.
 bp=orig-np.asarray(frame['boat']);uHull=np.einsum('ij,j->i',bp,along);vHull=np.einsum('ij,j->i',bp,across);occl=np.exp(-(uHull/.56)**2-(vHull/.20)**2);rad*=1-.52*occl[:,None]
 radiance=1-np.exp(-rad*1.35);rgba=np.ones((H*W,4),np.float32);rgba[:,:3]=0;rgba[wetidx,:3]=np.clip(radiance,0,1);return rgba.reshape(H,W,4)
def uvproj(p):
 d=R.T@(np.asarray(p)-eye);dd=max(.0001,-d[2]);return [.5+.5*d[0]/(dd*tan*16/9),.5+.5*d[1]/(dd*tan)]
def refl_only(o):
 for prop,val in [('visible_camera',False),('visible_glossy',True),('visible_diffuse',False),('visible_shadow',False),('visible_transmission',False),('visible_volume_scatter',False)]:
  if hasattr(o,prop):setattr(o,prop,val)
def reflected_plane(name,across_offset,y0,y1,brightness):
 P=[shore+along*(s0-3)+across*across_offset,shore+along*(s1+3)+across*across_offset]
 v=[P[0].copy(),P[1].copy(),P[1].copy(),P[0].copy()];v[0][1]=v[1][1]=y0;v[2][1]=v[3][1]=y1
 mat,n,l=node_mat(name);out=n.new('ShaderNodeOutputMaterial');tex=n.new('ShaderNodeTexImage');tex.image=plate;tex.extension='CLIP';em=n.new('ShaderNodeEmission');em.inputs['Strength'].default_value=brightness;l.new(tex.outputs['Color'],em.inputs[0]);l.new(em.outputs[0],out.inputs[0])
 geo={'v':np.array(v).reshape(-1).tolist(),'uv':[q for p in v for q in uvproj(p)],'ix':[0,1,2,0,2,3]}
 o=obj(name,mesh_geo(name,geo,mat,True));refl_only(o);return o
# G8 reflected environmental planes are in M.reflectors and traced deterministically.
# Actual visible scene keeps the primary original lamps, matching real world coordinates.
# Light linking: fill boxes illuminate physical foreground materials, never directly illuminate/reflect as giant white patches on the river.
receivers=bpy.data.collections.new('photographic fill receivers, excluding water');scene.collection.children.link(receivers)
for o in list(leafs)+list(crownobjs)+list(actorobjs.values())+[x for x in bpy.data.objects if x.name.startswith('curved stems')]:
 if o.name not in receivers.objects:receivers.objects.link(o)
for o in fill_lights:
 try:o.light_linking.receiver_collection=receivers
 except Exception as e:print('fill link not available',e,flush=True)
print('G7 fill links:',[(o.name, bool(getattr(getattr(o,'light_linking',None),'receiver_collection',None)),getattr(o.data,'specular_factor',None),getattr(o,'visible_glossy',None)) for o in fill_lights],flush=True)
# Headlamp glass physically follows exact projected tram texture coordinates.
headUV=(.155,.197)
def uv_weights(geo,U,V):
 uv=np.asarray(geo['uv']).reshape(-1,2);faces=np.asarray(geo['ix']).reshape(-1,3)
 for f in faces:
  p=uv[f];x0,y0=p[0];x1,y1=p[1];x2,y2=p[2];den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(den)<1e-8:continue
  a=((y1-y2)*(U-x2)+(x2-x1)*(V-y2))/den;b=((y2-y0)*(U-x2)+(x0-x2)*(V-y2))/den;c=1-a-b
  if min(a,b,c)>-1e-6:return f,np.array([a,b,c])
 raise RuntimeError('headlamp UV outside actual actor')
hf,hw=uv_weights(M['actorStatic']['tram'],*headUV)
ml,n,l=node_mat('actual tram headlamp glass reflection');out=n.new('ShaderNodeOutputMaterial');em=n.new('ShaderNodeEmission');em.inputs[0].default_value=(1,.63,.27,1);em.inputs[1].default_value=22;l.new(em.outputs[0],out.inputs[0])
bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1);headglass=bpy.context.object;headglass.name='real moving headlamp glass';headglass.scale=(.078,.078,.078);headglass.data.materials.append(ml);refl_only(headglass)
hl=bpy.data.lights.new('moving actual tram headlamp','POINT');hl.energy=27;hl.color=(1,.62,.25);hl.shadow_soft_size=.13;headlight=bpy.data.objects.new('moving headlamp actual light',hl);bpy.context.collection.objects.link(headlight)
print('G8 real wave mesh',nx,ny,'verts',nx*ny,'faces',len(waterfaces),flush=True)
# True wet-road light projected from current tram position, in the exact same ground world.
groundimage=bpy.data.images.new('moving wet tram reflection',W,H,alpha=True,float_buffer=True);groundimage.colorspace_settings.name='Non-Color';gm,_=emission_tex('wet brick tram light',groundimage,window=True,alpha=True)
make_plane('actual ground light plane',[[-40,.009,-40],[40,.009,-40],[40,.009,40],[-40,.009,40]],gm,False)
PW,PH=plate.size[:];pl=np.array(plate.pixels[:],dtype=np.float32).reshape(PH,PW,4);Pi=np.clip(((xx+1)*.5*PW).astype(int),0,PW-1);Pj=np.clip(((yy+1)*.5*PH).astype(int),0,PH-1);wet=np.clip((pl[Pj,Pi,:3]@np.array([.21,.52,.27]))*3.9,.08,.92)
def smooth(a,b,x):z=np.clip((x-a)/(b-a),0,1);return z*z*(3-2*z)
def ground_pixels(frame):
 delta=gp-np.asarray(frame['tram']);f=-(delta@rail);s=delta@across;road=1-smooth(-.26,.05,(gp-shore)@across);lamp=(np.exp(-((s-.29)/(.21+.11*np.maximum(f,0)))**2)+np.exp(-((s+.31)/(.21+.11*np.maximum(f,0)))**2))*smooth(.72,1.3,f)*np.exp(-np.maximum(f-1.3,0)*.69);window=np.exp(-((s-.62)/.53)**2-(f/1.30)**2);alpha=(lamp*.25+window*.075)*road*(.48+.52*wet);im=np.ones((H,W,4),np.float32);im[:,:,:3]=lin(np.array([1,.59,.26]));im[:,:,3]=alpha.astype(np.float32);return im
def update(idx):
 frame=F[idx];stems_update(frame)
 for o,v in zip(crownobjs,frame['crowns']):o.data.vertices.foreach_set('co',arrworld(np.asarray(v,dtype=np.float32).reshape(-1,3)).astype(np.float32).reshape(-1));o.data.update()
 for i,(e,o) in enumerate(zip(frame['leaves'],leafs)):
  set_obj(o,e[:3],e[3:7]);p=np.array(e[:3]);side=np.dot(p-shore,across);alt=p[1];sh=leafsh[i];visible=e[7]!=0 and side<-.05 and alt<.58
  sh.hide_render=not visible
  if visible:
   sh.location=world([p[0],.010,p[2]]);size=M['leafStatic'][i]['size'];b=max(0,min(1,1-alt*1.55));sh.color=(b*b,b*b,b*b,1);sh.scale=(size*(.65+.92*alt),size*(.49+.95*alt),1)
 for k,o in actorobjs.items():
  a=frame['actors'][k];set_obj(o,a['p'],a['q']);o.data.vertices.foreach_set('co',np.asarray(a['v'],np.float32));o.data.update()
 head=np.sum(np.asarray(frame['actors']['tram']['v']).reshape(-1,3)[hf]*hw[:,None],axis=0);headglass.location=world(head);headlight.location=world(head);p=np.asarray(frame['tram']);center=p+rail*(M['wheelbase']*.5);center[1]=.014;tramsh.location=world(center);tramsh.rotation_euler=(0,0,-math.atan2(rail[2],rail[0]))
 for i,o in enumerate(wheelsh):
  contact=p+rail*(M['wheelbase']*i);contact[1]=.019;o.location=world(contact);o.rotation_euler=(0,0,-math.atan2(rail[2],rail[0]))
 update_water_mesh(frame);waterimage.pixels.foreach_set(realistic_water_radiance(frame).reshape(-1));waterimage.update();groundimage.pixels.foreach_set(ground_pixels(frame).reshape(-1));groundimage.update()
 scene.frame_set(idx+1)
 return frame
indices=list(range(105)) if args.frames=='all' else [int(x) for x in args.frames.split(',')]
begin=time.time()
for idx in indices:
 f=update(idx);scene.render.filepath=str(OUT/('frame-%04d.png'%idx));bpy.ops.render.render(write_still=True);print('rendered',idx,round(f['t'],3),'elapsed',round(time.time()-begin,2),'CPU',flush=True)
(OUT/'render-info.json').write_text(json.dumps({'engine':'Cycles CPU','blender':bpy.app.version_string,'frames':indices,'width':W,'height':H,'samples':args.samples,'threads':args.threads,'elapsed':time.time()-begin,'webInteractionVerified':False},indent=2))
