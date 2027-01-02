"""Renderer-enabled material recompilation and wider framing, save-as only."""
import json, math, hashlib, random, struct, zlib
from pathlib import Path
import unreal as u

root=Path(u.Paths.project_dir()).resolve()
if root.name!="SeaGiantAstraUE": raise RuntimeError("Wrong project")
old=root/"Content"/"SeaGiant"/"StormAstra.umap"
baseline=root/"Content"/"SeaGiant"/"Storm.umap"
old_hash=hashlib.sha256(old.read_bytes()).hexdigest()
base_hash=hashlib.sha256(baseline.read_bytes()).hexdigest()
source="/Game/SeaGiant/StormAstra"
target="/Game/SeaGiant/StormAstraFinal"
folder="/Game/SeaGiant/FinalMaterials"
texture_dir="/Game/SeaGiant/OriginalAssets/Textures/"
assets=u.EditorAssetLibrary
tools=u.AssetToolsHelpers.get_asset_tools()
edit=u.MaterialEditingLibrary
sub=u.get_editor_subsystem(u.EditorActorSubsystem)
MP=u.MaterialProperty
if assets.does_asset_exist(target): raise RuntimeError("Final map already exists")
world=u.EditorLoadingAndSavingUtils.load_map(source)
if world is None: raise RuntimeError("Source world missing")
actors={a.get_actor_label():a for a in sub.get_all_level_actors()}
notes=[]; material_info={}

def save_compile(m):
    edit.recompile_material(m)
    if not assets.save_loaded_asset(m,False):
        raise RuntimeError("Compile/save failed "+m.get_name())
    material_info[m.get_name()]={"asset":m.get_path_name(),"compile_requested":True}
    return m
def material(name,unlit=False,two_sided=False):
    path=folder+"/"+name
    if assets.does_asset_exist(path):
        m=assets.load_asset(path)
        if not m: raise RuntimeError("Inaccessible material "+path)
        # Previous failed attempts may have saved a graph; rebuild only if needed.
        edit.delete_all_material_expressions(m)
    else:
        m=tools.create_asset(name,folder,u.Material,u.MaterialFactoryNew())
    if not m: raise RuntimeError("Cannot create "+name)
    if unlit: m.set_editor_property("shading_model",u.MaterialShadingModel.MSM_UNLIT)
    if two_sided: m.set_editor_property("two_sided",True)
    return m
def connect(node,output,prop):
    if not edit.connect_material_property(node,output,prop):
        raise RuntimeError("Cannot connect property "+str(prop))
def color(m,rgb,p,y=0):
    n=edit.create_material_expression(m,u.MaterialExpressionConstant3Vector,-400,y)
    n.set_editor_property("constant",u.LinearColor(*rgb,1.))
    connect(n,"",p)
def scalar(m,v,p,y=0):
    n=edit.create_material_expression(m,u.MaterialExpressionConstant,-200,y)
    n.set_editor_property("r",float(v)); connect(n,"",p)
def texnode(m,tex,prop,kind,out="RGB",y=0):
    n=edit.create_material_expression(m,u.MaterialExpressionTextureSample,-500,y)
    n.set_editor_property("texture",tex)
    n.set_editor_property("sampler_type",kind)
    connect(n,out,prop)
def tex(name):
    a=assets.load_asset(texture_dir+name)
    if not isinstance(a,u.Texture2D): raise RuntimeError("Missing actual texture "+name)
    return a

palette={
"M_Stone_0":((.09,.13,.18),.87,0,None),
"M_Stone_1":((.12,.17,.21),.87,0,None),
"M_Stone_2":((.18,.21,.24),.87,0,None),
"M_Stone_3":((.08,.11,.14),.87,0,None),
"M_Wreck_0":((.13,.065,.035),.62,0,None),
"M_Wreck_1":((.21,.11,.055),.62,0,None),
"M_Wreck_2":((.09,.042,.024),.62,0,None),
"M_Wreck_3":((.26,.15,.08),.62,0,None),
"M_Moss":((.055,.12,.055),.92,0,None),
"M_DarkIron":((.09,.11,.13),.3,.76,None),
"M_Raincoat":((.78,.83,.82),.48,0,None),
"M_RedScarf":((.55,.035,.035),.58,0,None),
"M_ChildFace":((.63,.37,.23),.68,0,None),
"M_BoatPaint":((.025,.18,.26),.44,0,None),
"M_Lighthouse":((.67,.68,.56),.75,0,None),
"M_AmberCore":((.72,.22,.025),.3,.12,(1.9,.5,.06)),
"M_CineAmberCore":((.72,.22,.025),.3,.12,(1.9,.5,.06)),
"M_CineGentleEyes":((.8,.55,.13),.4,0,(3.,1.65,.33)),
"M_GentleEyes":((.8,.55,.13),.4,0,(3.,1.65,.33)),
"M_CineWaveCrest":((.016,.052,.10),.25,.1,(.002,.005,.012)),
"M_CineFoam":((.15,.25,.32),.72,0,(.011,.023,.032)),
"M_CineFineRain":((.07,.12,.19),.75,0,(.09,.15,.22)),
"M_CineGhostMoon":((.4,.48,.65),.8,0,(1.1,1.25,1.58)),
}
cache={}
def flat(name,base,rough,metal,emiss=None,unlit=False):
    m=material("M_Final_"+name,unlit)
    if not unlit:
        color(m,base,MP.MP_BASE_COLOR)
        scalar(m,rough,MP.MP_ROUGHNESS,120)
        scalar(m,metal,MP.MP_METALLIC,220)
    if emiss is not None: color(m,emiss,MP.MP_EMISSIVE_COLOR,300)
    return save_compile(m)

def textured(name,bc,nm,rough,metal,rr=None):
    m=material("M_Final_"+name)
    c=tex(bc); n=tex(nm)
    if not bool(c.get_editor_property("srgb")):
        raise RuntimeError("Base color texture must use sRGB "+bc)
    if bool(n.get_editor_property("srgb")) or n.get_editor_property("compression_settings")!=u.TextureCompressionSettings.TC_NORMALMAP:
        raise RuntimeError("Normal map settings invalid "+nm)
    texnode(m,c,MP.MP_BASE_COLOR,u.MaterialSamplerType.SAMPLERTYPE_COLOR)
    texnode(m,n,MP.MP_NORMAL,u.MaterialSamplerType.SAMPLERTYPE_NORMAL,y=200)
    scalar(m,metal,MP.MP_METALLIC,300)
    if rr:
        r=tex(rr)
        if bool(r.get_editor_property("srgb")): raise RuntimeError("Roughness must be linear")
        texnode(m,r,MP.MP_ROUGHNESS,u.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR,out="R",y=400)
    else: scalar(m,rough,MP.MP_ROUGHNESS,400)
    save_compile(m)
    material_info[m.get_name()].update({"basecolor":c.get_path_name(),"normal":n.get_path_name(),"roughness":rr or rough,"verified_sampler_types":True})
    return m

def sky_texture():
    f=root/"AssetsSrc"/"StormSkyAstra.png"
    if not f.exists():
        # Seamless horizontal multi-frequency value noise in a dusk gradient,
        # generated in this project; no external image source.
        w,h=1024,512
        rng=random.Random(87211)
        grids=[]
        for nx,ny in [(5,4),(11,7),(23,15),(47,29)]:
            grids.append((nx,ny,[[rng.random() for _ in range(nx)] for _ in range(ny+1)]))
        def field(u0,v0,item):
            nx,ny,g=item;x=u0*nx;y=v0*ny
            ix=int(x);iy=min(int(y),ny-1);fx=x-ix;fy=y-iy
            fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
            return ((g[iy][ix%nx]*(1-fx)+g[iy][(ix+1)%nx]*fx)*(1-fy)+
                    (g[iy+1][ix%nx]*(1-fx)+g[iy+1][(ix+1)%nx]*fx)*fy)
        def chunk(tag,data):
            return struct.pack(">I",len(data))+tag+data+struct.pack(">I",zlib.crc32(tag+data)&0xffffffff)
        rows=[]
        for y in range(h):
            v=y/(h-1); band=math.exp(-((v-.5)/.19)**2)
            row=bytearray([0])
            for x in range(w):
                u0=x/w
                n=sum(a*field(u0,v,g) for a,g in zip((.47,.28,.16,.09),grids))
                cloud=max(0,min(1,(n-.35)/.43))
                # A layered deep blue sky, with slightly illuminated moving-storm silhouette.
                rgb=(int(19+19*band+15*cloud),int(33+28*band+22*cloud),int(65+40*band+32*cloud))
                row.extend(rgb)
            rows.append(bytes(row))
        f.write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",w,h,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(b"".join(rows),9))+chunk(b"IEND",b""))
    path=folder+"/T_StormSkyAstra"
    if assets.does_asset_exist(path): return assets.load_asset(path)
    task=u.AssetImportTask()
    for k,v in {"filename":str(f),"destination_path":folder,"destination_name":"T_StormSkyAstra","automated":True,"replace_existing":False,"save":True}.items():
        task.set_editor_property(k,v)
    tools.import_asset_tasks([task])
    ts=[x for x in task.get_objects() if isinstance(x,u.Texture2D)]
    if len(ts)!=1: raise RuntimeError("Sky texture import failed")
    return ts[0]

def sky():
    m=material("M_FinalStormSky",True,True)
    t=sky_texture()
    texnode(m,t,MP.MP_EMISSIVE_COLOR,u.MaterialSamplerType.SAMPLERTYPE_COLOR)
    return save_compile(m)
def ocean(existing):
    # Keep the original procedural dynamic normal graph; only replace its dark base
    # and faint emission, then force a real renderer-backed compilation.
    path=folder+"/M_FinalDeepSea"
    if assets.does_asset_exist(path):
        m=assets.load_asset(path)
    else:
        m=assets.duplicate_asset(existing.get_path_name().split(".")[0],path)
    if not m: raise RuntimeError("Could not copy original ocean graph")
    color(m,(.012,.035,.078),MP.MP_BASE_COLOR)
    color(m,(.002,.006,.014),MP.MP_EMISSIVE_COLOR,400)
    return save_compile(m)
def final_mat(old):
    name=old.get_name()
    if name in cache: return cache[name]
    if name=="M_CineNightSky" or name=="M_NightSky": m=sky()
    elif name=="M_CineDeepSea": m=ocean(old)
    elif name.startswith("M_Giant_"):
        key=name.removeprefix("M_Giant_"); rough={"stone":.82,"saltstone":.86,"oak":.58,"copper":.42}[key]
        m=textured(name,"SG_"+key+"_BaseColor","SG_"+key+"_Normal",rough,.72 if key=="copper" else 0.)
    elif name.startswith("M_Wrack_"):
        key=name.removeprefix("M_Wrack_")
        m=textured(name,key+"_BC",key+"_N",.65,0,key+"_R")
    elif name in palette:
        base,rough,metal,emiss=palette[name]
        m=flat(name,base,rough,metal,emiss,name in ("M_CineGhostMoon","M_CineFineRain"))
    else:
        path=folder+"/M_Final_"+name
        m=assets.load_asset(path) if assets.does_asset_exist(path) else assets.duplicate_asset(old.get_path_name().split(".")[0],path)
        if not m: raise RuntimeError("Unknown material "+name)
        notes.append("Copied and explicitly compiled "+name)
        m=save_compile(m)
    cache[name]=m
    return m

assigned=0
for label,a in actors.items():
    if not label.startswith("SG_"): continue
    # Retain hidden legacy primitives in this map but don't recompile their graph.
    try:
        if a.get_editor_property("hidden"): continue
    except Exception: pass
    c=a.get_component_by_class(u.StaticMeshComponent)
    if not c: continue
    for i in range(c.get_num_materials()):
        original=c.get_material(i)
        if not original: continue
        if not original.get_path_name().startswith("/Game/SeaGiant/"): continue
        c.set_material(i,final_mat(original));assigned+=1

# Wider, readable composition: the giant's entire salvaged ship, child and path,
# and a far lighthouse appear together in the same establishing shot.
cam=actors["SG_CineCamera"]
loc=u.Vector(2240,-740,500)
target_pt=u.Vector(150,100,430)
dx,dy,dz=target_pt.x-loc.x,target_pt.y-loc.y,target_pt.z-loc.z
rotation=u.Rotator(pitch=math.degrees(math.atan2(dz,math.hypot(dx,dy))),yaw=math.degrees(math.atan2(dy,dx)),roll=0.)
cam.set_actor_location(loc,False,False)
cam.set_actor_rotation(rotation,False)
cc=cam.get_cine_camera_component()
cc.set_editor_property("current_focal_length",34.)
cc.set_editor_property("current_aperture",11.)
try:
    focus=cc.get_editor_property("focus_settings")
    focus.set_editor_property("manual_focus_distance",2200.)
    cc.set_editor_property("focus_settings",focus)
except Exception as ex: notes.append("Focus optional property unavailable: "+str(ex))

for label,a in actors.items():
    if label.startswith("SG_Lighthouse"):
        pos=a.get_actor_location()
        a.set_actor_location(u.Vector(pos.x,pos.y+520,pos.z),False,False)
if "SG_Moon" in actors:
    actors["SG_Moon"].set_actor_location(u.Vector(-3400,2800,1500),False,False)
if "SG_Heartbeat" in actors:
    heart=actors["SG_Heartbeat"].get_component_by_class(u.PointLightComponent)
    heart.set_intensity(105.)
    heart.set_editor_property("source_radius",15.)
    heart.set_editor_property("soft_source_radius",12.)
# Tighten exposure and let the warm focal point remain amber, not a white hotspot.
post=actors.get("SG_CineGrade")
if post:
    pp=post.get_editor_property("settings")
    for k,v in [("auto_exposure_bias",-.25),("bloom_intensity",.32),("vignette_intensity",.18),("film_grain_intensity",.018)]:
        pp.set_editor_property("override_"+k,True);pp.set_editor_property(k,v)
    post.set_editor_property("settings",pp)
for label,intensity in [("SG_MoonKey",5.3),("SG_SoftFill",1.7),("SG_CineMoonRim",2.6)]:
    if label in actors:
        actors[label].get_component_by_class(u.DirectionalLightComponent).set_intensity(intensity)

# Stylized narrow warm reflections immediately in front of the amber heart.
rock=assets.load_asset("/Engine/BasicShapes/Sphere.Sphere")
glint=flat("AmberGlint",(.16,.045,.005),.35,.2,(.11,.024,.002))
for i in range(8):
    a=sub.spawn_actor_from_class(u.StaticMeshActor,u.Vector(190+i*55,20*math.sin(i*.9),3.5),u.Rotator(pitch=0,yaw=i*11,roll=0))
    a.set_actor_label("SG_AmberReflection_%02d"%i)
    c=a.get_component_by_class(u.StaticMeshComponent);c.set_static_mesh(rock);c.set_material(0,glint)
    c.set_editor_property("cast_shadow",False)
    c.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
    a.set_actor_scale3d(u.Vector(.30+(i%3)*.15,.14+.035*i,.025))

if not u.EditorLoadingAndSavingUtils.save_map(world,target):
    raise RuntimeError("Final map save failed")
if hashlib.sha256(old.read_bytes()).hexdigest()!=old_hash or hashlib.sha256(baseline.read_bytes()).hexdigest()!=base_hash:
    raise RuntimeError("Source map unexpectedly changed")
result={"valid":True,"map":target,"source_hash_unchanged":True,"original_hash_unchanged":True,
        "material_assignments":assigned,"material_compile_requests":len(material_info),"materials":material_info,
        "camera":{"loc":[2240,-740,500],"target":[150,100,430],"focal_length":34},
        "notes":notes,"actual_pixels_verified":False}
(root/"qa"/"polish_result.json").write_text(json.dumps(result,indent=2),encoding="utf-8")
u.log("SEA_GIANT_UE_POLISH_RESULT "+json.dumps(result))