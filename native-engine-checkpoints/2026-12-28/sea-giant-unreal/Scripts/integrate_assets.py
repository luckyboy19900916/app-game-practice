"""Add original FBX and texture assets to a separately saved copy of base native map."""
import hashlib, json, math, sys
from pathlib import Path
import unreal as u

root=Path(u.Paths.project_dir()).resolve()
if root.name!="SeaGiantAstraUE":
    raise RuntimeError("Wrong project")
src=root/"AssetsSrc"
baseline=root/"Content"/"SeaGiant"/"Storm.umap"
base_hash=hashlib.sha256(baseline.read_bytes()).hexdigest()
map_path="/Game/SeaGiant/StormAstra"
assets=u.EditorAssetLibrary
tool=u.AssetToolsHelpers.get_asset_tools()
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
editing=u.MaterialEditingLibrary
dest="/Game/SeaGiant/OriginalAssets"
if assets.does_asset_exist(map_path):
    raise RuntimeError("Enhanced map already exists; original remains separate")
world=u.EditorLoadingAndSavingUtils.load_map("/Game/SeaGiant/Storm")
if world is None:
    raise RuntimeError("Baseline map cannot be opened")

def opt(obj,prop,value):
    try:
        obj.set_editor_property(prop,value)
    except Exception as ex:
        u.log_warning("Optional "+prop+": "+str(ex))

def import_one(file,name,kind,group):
    destination=dest+"/"+group
    existing=assets.load_asset(destination+"/"+name) if assets.does_asset_exist(destination+"/"+name) else None
    if existing:
        if isinstance(existing,kind): return existing
        raise RuntimeError("Asset exists but incorrect type: "+name)
    task=u.AssetImportTask()
    for key,val in {"filename":str(file),"destination_path":destination,"destination_name":name,
                    "automated":True,"replace_existing":False,"save":True}.items():
        task.set_editor_property(key,val)
    if kind==u.StaticMesh:
        fbx=u.FbxImportUI()
        fbx.set_editor_property("import_mesh",True)
        fbx.set_editor_property("import_as_skeletal",False)
        fbx.set_editor_property("mesh_type_to_import",u.FBXImportType.FBXIT_STATIC_MESH)
        opt(fbx,"automated_import_should_detect_type",False)
        fbx.set_editor_property("import_materials",False)
        fbx.set_editor_property("import_textures",False)
        data=fbx.get_editor_property("static_mesh_import_data")
        opt(data,"combine_meshes",True)
        opt(data,"import_uniform_scale",1.0)
        opt(data,"convert_scene",True)
        opt(data,"convert_scene_unit",True)
        opt(data,"auto_generate_collision",False)
        task.set_editor_property("options",fbx)
        opt(task,"factory",u.FbxFactory())
    tool.import_asset_tasks([task])
    matches=[o for o in task.get_objects() if isinstance(o,kind)]
    if len(matches)!=1:
        # Some versions report imported paths rather than object list.
        matches=[assets.load_asset(path) for path in task.get_editor_property("imported_object_paths")]
        matches=[o for o in matches if isinstance(o,kind)]
    if len(matches)!=1:
        raise RuntimeError("Expected one "+str(kind)+" from "+str(file)+"; got "+str(matches))
    return matches[0]

def texture(file, normal=False, linear=False):
    tex=import_one(file,file.stem,u.Texture2D,"Textures")
    if normal:
        tex.set_editor_property("compression_settings",u.TextureCompressionSettings.TC_NORMALMAP)
    if normal or linear:
        tex.set_editor_property("srgb",False)
    if not assets.save_loaded_asset(tex,False):
        raise RuntimeError("Texture save failed: "+file.name)
    return tex

def textured_material(name,base,normal,rough=.65,rough_image=None,metal=0.0):
    folder=dest+"/Materials"
    path=folder+"/"+name
    if assets.does_asset_exist(path):
        return assets.load_asset(path)
    m=tool.create_asset(name,folder,u.Material,u.MaterialFactoryNew())
    if not m: raise RuntimeError("Material creation failed: "+name)
    def sample(tex,y,prop,sampler=None):
        n=editing.create_material_expression(m,u.MaterialExpressionTextureSample,-400,y)
        n.set_editor_property("texture",tex)
        if sampler is not None: n.set_editor_property("sampler_type",sampler)
        if not editing.connect_material_property(n,"RGB" if prop!=u.MaterialProperty.MP_ROUGHNESS else "R",prop):
            raise RuntimeError("Texture node connection failed: "+name)
    def scalar(v,y,prop):
        n=editing.create_material_expression(m,u.MaterialExpressionConstant,-160,y)
        n.set_editor_property("r",v)
        if not editing.connect_material_property(n,"",prop):
            raise RuntimeError("Scalar connection failed: "+name)
    sample(base,0,u.MaterialProperty.MP_BASE_COLOR)
    sample(normal,180,u.MaterialProperty.MP_NORMAL,u.MaterialSamplerType.SAMPLERTYPE_NORMAL)
    if rough_image is None:
        scalar(rough,320,u.MaterialProperty.MP_ROUGHNESS)
    else:
        sample(rough_image,320,u.MaterialProperty.MP_ROUGHNESS,u.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
    scalar(metal,480,u.MaterialProperty.MP_METALLIC)
    if not assets.save_loaded_asset(m,False):
        raise RuntimeError("Material graph save failed: "+name)
    return m

# FBX legacy importer; material graphs are authored from provided textures without
# invoking the renderer under NullRHI.
giant_dir=src/"SeaGiantWeathered_v2"
wrack_dir=src/"SeaWrack"
giant=import_one(giant_dir/"SeaGiant_Still.fbx","SM_SeaGiantWeathered",u.StaticMesh,"Meshes")
wrack=import_one(wrack_dir/"SM_SeaWrack.fbx","SM_SeaWrack",u.StaticMesh,"Meshes")

gmat={}
for key,rough,metal in [("stone",.82,0),("saltstone",.86,0),("oak",.58,0),("copper",.42,.72)]:
    bc=texture(giant_dir/("SG_"+key+"_BaseColor.png"))
    nm=texture(giant_dir/("SG_"+key+"_Normal.png"),True)
    gmat[key]=textured_material("M_Giant_"+key,bc,nm,rough,metal=metal)
wmat={}
for key in ["WetBark","EndGrain","Slate","Hemp"]:
    texdir=wrack_dir/"Textures"
    wmat[key]=textured_material("M_Wrack_"+key,
       texture(texdir/(key+"_BC.png")),texture(texdir/(key+"_N.png"),True),
       rough_image=texture(texdir/(key+"_R.png"),linear=True))

base_dir="/Game/SeaGiant/Materials/"
base=lambda name: assets.load_asset(base_dir+name)
gmapping={"SG_01_WarmReefBasalt":gmat["stone"],"SG_02_SaltWeatheredStone":gmat["saltstone"],
          "SG_03_DeepWetReef":base("M_Stone_3"),"SG_04_ClinkerDriftwood":gmat["oak"],
          "SG_05_OxidisedBronze":gmat["copper"],"SG_06_SaltRope":wmat["Hemp"],
          "SG_07_SeaMoss":base("M_Moss"),"SG_08_Eelgrass":base("M_Moss"),
          "SG_09_Barnacle":base("M_Lighthouse"),"SG_10_AmberHeart":base("M_AmberCore"),
          "SG_11_QuietEye":base("M_DarkIron")}
wmapping={"MI_Wrack_"+k:v for k,v in wmat.items()}
def assign_slots(mesh,mapping):
    slots=mesh.get_editor_property("static_materials")
    result={}
    for i,s in enumerate(slots):
        candidates=[str(s.get_editor_property("material_slot_name")),str(s.get_editor_property("imported_material_slot_name"))]
        chosen=next((v for n,v in mapping.items() if any(n in c for c in candidates)),None)
        if chosen is None:
            u.log_warning("Unmatched slot "+str(candidates))
            continue
        mesh.set_material(i,chosen)
        result[candidates[0]]=chosen.get_path_name()
    if not assets.save_loaded_asset(mesh,False):
        raise RuntimeError("Static mesh save failed")
    return {"total":len(slots),"mapped":len(result),"materials":result}
gslots=assign_slots(giant,gmapping)
wslots=assign_slots(wrack,wmapping)
if gslots["mapped"]!=gslots["total"] or wslots["mapped"]!=wslots["total"]:
    raise RuntimeError("Material slots incomplete; stop before saving enhanced map.")

# Preserve baseline and change only the in-memory copy before save-as.
labels=[a.get_actor_label() for a in actors.get_all_level_actors()]
if "SG_Core" not in labels or "SG_DeepSea" not in labels:
    raise RuntimeError("Unexpected input world")

# Optional artistic helper. Failure aborts enhanced map save rather than silently
# implying a successful visual pass.
sys.path.insert(0,str(root/"Scripts"))
tuning={}
helper=root/"Scripts"/"visual_tune.py"
if helper.exists():
    from visual_tune import tune
    tuning=tune(world)

remove_exact={"SG_Torso","SG_ChestStone","SG_Core","SG_Neck","SG_Head","SG_Chin","SG_Brow","SG_HatHull","SG_HatRim"}
remove_prefix=("SG_ChestRib_","SG_Shoulder_","SG_Arm_","SG_Forearm_","SG_Fist_","SG_Moss_","SG_Eye_","SG_Mast_","SG_MastCross_","SG_TornCloth_","SG_Barnacle_")
replaced=[]
for a in actors.get_all_level_actors():
    label=a.get_actor_label()
    if label in remove_exact or label.startswith(remove_prefix):
        # Leave baseline package on disk untouched: hide old primitive actors in
        # this copy, including editor visibility and collision. No disk deletes.
        a.set_actor_hidden_in_game(True)
        a.set_actor_enable_collision(False)
        try: a.set_is_temporarily_hidden_in_editor(True)
        except Exception: pass
        replaced.append(label)

def bbox(mesh):
    b=mesh.get_bounding_box()
    lo=b.get_editor_property("min")
    hi=b.get_editor_property("max")
    return ([lo.x,lo.y,lo.z],[hi.x,hi.y,hi.z])
gb=bbox(giant); wb=bbox(wrack)
gd=[gb[1][i]-gb[0][i] for i in range(3)]
wd=[wb[1][i]-wb[0][i] for i in range(3)]
if min(gd)<=0 or min(wd)<=0:
    raise RuntimeError("Invalid FBX bounds")
# Infer the frontal depth axis from the supplied giant's asymmetry: torso faces
# toward its narrower horizontal dimension's longer positive/negative extent.
a=0 if gd[0]<gd[1] else 1
sign=1 if gb[1][a]+gb[0][a]>0 else -1
yaw=(0 if sign==1 else 180) if a==0 else (-90 if sign==1 else 90)
gscale=875.0/gb[1][2] if gb[1][2]>0 else 875.0/gd[2]
wscale=276.6/max(wd[0],wd[1])

def place(label,mesh,loc,scale,yaw):
    actor=actors.spawn_actor_from_class(u.StaticMeshActor,u.Vector(*loc),u.Rotator(pitch=0,yaw=yaw,roll=0))
    if not actor: raise RuntimeError("Spawn failed")
    actor.set_actor_label(label)
    comp=actor.get_component_by_class(u.StaticMeshComponent)
    comp.set_static_mesh(mesh)
    actor.set_actor_scale3d(u.Vector(scale,scale,scale))
    comp.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
    return actor

place("SG_OriginalGiant",giant,(0,0,0),gscale,yaw)
place("SG_OriginalWrack",wrack,(175,385,0),wscale,-15)
place("SG_OriginalWrack2",wrack,(-130,-408,-18),wscale*.82,138)
# Match the existing amber beacon to the heart of the imported 9.5m model.
for a in actors.get_all_level_actors():
    if a.get_actor_label()=="SG_Heartbeat":
        a.set_actor_location(u.Vector(164,0,494),False,False)

if not u.EditorLoadingAndSavingUtils.save_map(world,map_path):
    raise RuntimeError("Enhanced map failed to save")
new_hash=hashlib.sha256(baseline.read_bytes()).hexdigest()
if new_hash!=base_hash:
    raise RuntimeError("Baseline SHA-256 changed; unexpected")
result={"valid":True,"baseline_sha256":base_hash,"baseline_unchanged":True,"map":map_path,
        "original_giant":{"asset":giant.get_path_name(),"bounds_cm":gb,"scale":gscale,"yaw":yaw,**gslots},
        "original_wrack":{"asset":wrack.get_path_name(),"bounds_cm":wb,"scale":wscale,**wslots},
        "hidden_original_primitive_count":len(replaced),"visual_tune":tuning,
        "render_verified":False,"scope":"native original imported models, static scene, no story gameplay"}
(root/"qa"/"integration_result.json").write_text(json.dumps(result,indent=2,default=str),encoding="utf-8")
u.log("SEA_GIANT_UE_INTEGRATION_RESULT "+json.dumps(result,default=str))