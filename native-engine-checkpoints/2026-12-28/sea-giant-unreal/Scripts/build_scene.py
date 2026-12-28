"""Native UE assets generated solely under /Game/SeaGiant. No source art imports."""
import json
from pathlib import Path
import random
import math
import unreal as u

root = Path(u.Paths.project_dir()).resolve()
map_path = "/Game/SeaGiant/Storm"
mat_path = "/Game/SeaGiant/Materials"
assets = u.EditorAssetLibrary
actor_sub = u.get_editor_subsystem(u.EditorActorSubsystem)
tools = u.AssetToolsHelpers.get_asset_tools()
editing = u.MaterialEditingLibrary
rnd = random.Random(2712)
counts = {"actors": 0, "materials": 0}

if root.name != "SeaGiantAstraUE":
    raise RuntimeError("Refusing to create assets outside new SeaGiantAstraUE")
if assets.does_asset_exist(map_path):
    raise RuntimeError("Final map already exists; refusing to overwrite")

world = u.EditorLoadingAndSavingUtils.new_blank_map(False)
if not world:
    raise RuntimeError("Could not create blank world")

def vec(v): return u.Vector(*v)
def rot(v): return u.Rotator(pitch=v[0], yaw=v[1], roll=v[2])
def look_rot(location,target):
    dx,dy,dz=(target[i]-location[i] for i in range(3))
    return u.Rotator(pitch=math.degrees(math.atan2(dz,math.hypot(dx,dy))),yaw=math.degrees(math.atan2(dy,dx)),roll=0)
def maybe(obj, prop, value):
    try:
        obj.set_editor_property(prop, value)
        return True
    except Exception as err:
        u.log_warning("Optional property {}: {}".format(prop, err))
        return False

def material(name, base, rough=0.9, metallic=0.0, emission=None, sky=False):
    path = mat_path + "/" + name
    if assets.does_asset_exist(path):
        return assets.load_asset(path)
    m = tools.create_asset(name, mat_path, u.Material, u.MaterialFactoryNew())
    if not m:
        raise RuntimeError("Material creation failed " + name)
    def color(rgb, y, prop):
        n = editing.create_material_expression(m, u.MaterialExpressionConstant3Vector, -400, y)
        n.set_editor_property("constant", u.LinearColor(*rgb, 1.0))
        if not editing.connect_material_property(n, "", prop):
            raise RuntimeError("Material color connection failed")
    def scalar(v, y, prop):
        n = editing.create_material_expression(m, u.MaterialExpressionConstant, -220, y)
        n.set_editor_property("r", v)
        if not editing.connect_material_property(n, "", prop):
            raise RuntimeError("Material scalar connection failed")
    color(base, 0, u.MaterialProperty.MP_BASE_COLOR)
    scalar(rough, 120, u.MaterialProperty.MP_ROUGHNESS)
    scalar(metallic, 220, u.MaterialProperty.MP_METALLIC)
    if emission is not None:
        color(emission, 340, u.MaterialProperty.MP_EMISSIVE_COLOR)
    if sky:
        maybe(m, "two_sided", True)
        maybe(m, "shading_model", u.MaterialShadingModel.MSM_UNLIT)
    # NullRHI: save the graph; compile only when opening a renderer.
    if not assets.save_loaded_asset(m, False):
        raise RuntimeError("Material save failed " + name)
    counts["materials"] += 1
    return m

stone = [material("M_Stone_" + str(i), c, .87) for i,c in enumerate([
    (.09,.13,.18),(.12,.17,.21),(.18,.21,.24),(.08,.11,.14)
])]
wood = [material("M_Wreck_" + str(i), c, .62) for i,c in enumerate([
    (.13,.065,.035),(.21,.11,.055),(.09,.042,.024),(.26,.15,.08)
])]
moss = material("M_Moss", (.055,.12,.055), .92)
metal = material("M_DarkIron", (.09,.11,.13), .3, .76)
foam = material("M_SeaFoam", (.45,.65,.7), .4, 0.0, (.018,.035,.045))
ocean = material("M_DeepSea", (.013,.044,.067), .22, .25)
crest = material("M_WaveCrest", (.026,.075,.099), .26, .18)
gem = material("M_AmberCore", (.86,.31,.035), .23, .2, (14.,3.9,.35))
eyes = material("M_GentleEyes", (.7,.37,.08), .33, .0, (6.,2.8,.25))
coat = material("M_Raincoat", (.78,.83,.82), .48)
red = material("M_RedScarf", (.55,.035,.035), .58)
skin = material("M_ChildFace", (.63,.37,.23), .68)
moon = material("M_Moon", (.8,.86,1.), .6, .0, (2.,2.2,2.5))
sky = material("M_NightSky", (.007,.017,.034), 1.0, 0., (.007,.017,.034), True)
rain = material("M_RainTrace", (.22,.32,.43), .45, .0, (.08,.15,.23))
blue = material("M_BoatPaint", (.025,.18,.26), .44)
cream = material("M_Lighthouse", (.67,.68,.56), .75)

meshes = {n: assets.load_asset("/Engine/BasicShapes/" + n + "." + n) for n in
          ["Cube", "Sphere", "Cylinder", "Cone", "Plane"]}
if any(not v for v in meshes.values()):
    raise RuntimeError("Engine BasicShapes missing")

def actor(cls, name, loc, rotation=(0,0,0)):
    a = actor_sub.spawn_actor_from_class(cls, vec(loc), rot(rotation))
    if not a:
        raise RuntimeError("Spawn failed: " + name)
    a.set_actor_label("SG_" + name)
    counts["actors"] += 1
    return a

def shape(name, mesh, mat, loc, dims, rotation=(0,0,0), shadow=True, collision=True):
    a = actor(u.StaticMeshActor, name, loc, rotation)
    comp = a.get_component_by_class(u.StaticMeshComponent)
    if not comp.set_static_mesh(meshes[mesh]):
        raise RuntimeError("Assign mesh failed " + name)
    comp.set_material(0, mat)
    a.set_actor_scale3d(vec(tuple(s/100.0 for s in dims)))
    if not shadow:
        maybe(comp, "cast_shadow", False)
    if not collision:
        comp.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
    return a

# The ocean and storm backdrop are native geometry/mats, rather than video.
shape("NightSky", "Sphere", sky, (0,0,0), (28000,28000,28000), shadow=False, collision=False)
shape("DeepSea", "Plane", ocean, (0,0,0), (18000,18000,100), shadow=False)
shape("Moon", "Sphere", moon, (-3400,1000,1900), (330,330,330), shadow=False, collision=False)
for i in range(45):
    x = rnd.uniform(-2200, 1600)
    y = rnd.uniform(-2400, 2200)
    shape("Wave_%02d"%i, "Sphere", crest if i%4 else foam,
          (x,y,rnd.uniform(-7,3)), (rnd.uniform(50,160),rnd.uniform(170,440),rnd.uniform(8,18)),
          rotation=(0,rnd.uniform(-24,24),0), shadow=False, collision=False)

# Stone/timber body. Positive X is the face toward the child's wooden path.
shape("Torso", "Cube", stone[0], (0,0,307), (255,315,438), (0,5,-3))
shape("ChestStone", "Cube", stone[2], (125,0,407), (64,224,225), (0,0,45))
shape("Core", "Cube", gem, (166,0,407), (28,93,93), (0,0,45))
for i in range(5):
    shape("ChestRib_%d"%i, "Cube", wood[i%4], (139,0,135+i*44), (44,314-i*10,29), (0,0,rnd.uniform(-5,5)))
for i,s in enumerate([-1,1]):
    shape("Shoulder_%d"%i, "Sphere", stone[2], (0,s*202,466), (180,205,160))
    shape("Arm_%d"%i, "Cube", stone[1], (25,s*235,325), (136,146,247), (0,0,s*-7))
    shape("Forearm_%d"%i, "Cube", wood[0], (99,s*267,190), (126,133,205), (0,-18,s*3))
    shape("Fist_%d"%i, "Cube", stone[3], (155,s*285,82), (176,175,122), (0,4,s*5))
    shape("Moss_%d"%i, "Sphere", moss, (9,s*217,539), (135,143,19))
shape("Neck", "Cylinder", stone[3], (0,0,554), (124,124,91))
shape("Head", "Cube", stone[0], (8,0,638), (201,240,164), (0,-3,0))
shape("Chin", "Cube", stone[2], (74,0,574), (153,182,36))
shape("Brow", "Cube", stone[3], (115,0,696), (56,236,37))
for i,s in enumerate([-1,1]):
    shape("Eye_%d"%i, "Cube", eyes, (122,s*59,653), (12,49,25))
shape("HatHull", "Cube", wood[0], (0,0,751), (214,340,61), (0,0,5))
shape("HatRim", "Cube", wood[2], (0,0,778), (243,364,19), (0,0,5))
for i,s in enumerate([-1,1]):
    shape("Mast_%d"%i, "Cylinder", wood[1], (10,s*85,846), (13,13,158), (s*15,0,s*9))
    shape("MastCross_%d"%i,"Cylinder",wood[0],(10,s*85,862),(8,8,126),(0,0,90))
    shape("TornCloth_%d"%i,"Cube",cream,(17,s*100,824),(8,83,75),(0,0,s*11))
for i in range(64):
    s = rnd.choice([-1,1])
    y = rnd.uniform(-145,145)
    z = rnd.uniform(98,535)
    if z > 315 and z < 510 and abs(y)<105:
        continue
    d = rnd.uniform(9,23)
    shape("Barnacle_%d"%i, "Sphere", cream, (144,y,z), (d*.65,d,d), shadow=False, collision=False)
for i in range(20):
    a=rnd.uniform(0,6.283)
    r=rnd.uniform(135,380)
    d=rnd.uniform(45,110)
    shape("ShoreRock_%02d"%i,"Sphere",stone[i%4],(math.cos(a)*r,math.sin(a)*r,rnd.uniform(1,23)),
          (d*1.45,d,d*.69),(0,rnd.uniform(0,180),0))
# Path toward the tiny child.
posts = [(1000,-120,105),(795,36,95),(625,-105,88),(471,20,104),(326,-40,88)]
for i,(x,y,z) in enumerate(posts):
    shape("Post_%d"%i,"Cube",wood[0],(x,y,z/2-46),(63,63,z+90),(0,i*6,i*2))
    shape("PostCap_%d"%i,"Cube",wood[2],(x,y,z),(79,79,15))
    shape("PostFoam_%d"%i,"Sphere",foam,(x,y,1),(134,126,6),shadow=False,collision=False)
x,y,z = posts[0]
shape("ChildCoat","Cone",coat,(x,y,z+37),(49,49,65))
shape("ChildFace","Sphere",skin,(x+1,y,z+79),(31,31,34))
shape("ChildHood","Sphere",coat,(x-8,y,z+84),(30,35,29))
shape("ChildScarf","Cube",red,(x+1,y,z+60),(35,37,9))
shape("ScarfTail","Cube",red,(x-13,y-10,z+47),(7,12,31),(0,14,13))
for i,s in enumerate([-1,1]):
    shape("ChildShoe_%d"%i,"Cube",metal,(x+5,y+s*12,z+8),(18,13,13))
shape("ChildLantern","Cube",gem,(x+22,y+30,z+31),(12,12,15),shadow=False)

# Story props: lonely boat and lighthouse. All lights are beacons.
bx,by=-410,-710
shape("BoatHull","Sphere",blue,(bx,by,22),(230,95,57),(0,16,0))
shape("BoatDeck","Cube",wood[1],(bx,by,47),(176,65,12),(0,16,0))
shape("BoatCabin","Cube",cream,(bx-28,by,72),(75,60,51),(0,16,0))
shape("BoatRoof","Cube",red,(bx-27,by,101),(86,66,12),(0,16,0))
shape("BoatMast","Cylinder",wood[0],(bx+66,by,115),(8,8,150))
shape("BoatLamp","Cube",eyes,(bx+66,by,190),(17,17,19))
lx,ly=-2150,1380
shape("LighthouseRock","Sphere",stone[2],(lx,ly,-20),(390,325,134))
shape("LighthouseTower","Cylinder",cream,(lx,ly,260),(139,139,550))
for i in range(2):
    shape("LighthouseStripe_%d"%i,"Cylinder",red,(lx,ly,175+i*180),(144,144,53))
shape("LighthouseLantern","Cylinder",eyes,(lx,ly,560),(104,104,69))
shape("LighthouseRoof","Cone",red,(lx,ly,623),(127,127,75))

# Static, slender glints indicate the storm without claiming animated rain.
for i in range(105):
    loc=(rnd.uniform(-700,1300),rnd.uniform(-1800,1550),rnd.uniform(45,1030))
    shape("RainTrace_%03d"%i,"Cube",rain,loc,(1.8,1.8,rnd.uniform(35,74)),(0,0,16),False,False)

def point(name,loc,color,intensity,radius):
    a=actor(u.PointLight,name,loc)
    c=a.get_component_by_class(u.PointLightComponent)
    c.set_light_color(u.LinearColor(*color,1.0))
    c.set_intensity(intensity)
    c.set_attenuation_radius(radius)
    return a

def direction(name,location,target,color,intensity):
    r=look_rot(location,target)
    a=actor(u.DirectionalLight,name,location,(r.pitch,r.yaw,r.roll))
    c=a.get_component_by_class(u.DirectionalLightComponent)
    c.set_light_color(u.LinearColor(*color,1.0))
    c.set_intensity(intensity)
    return a

direction("MoonKey",(900,-500,1400),(0,0,0),(.52,.7,1.0),1.8)
direction("SoftFill",(1000,1200,650),(0,0,300),(.45,.61,.85),.65)
point("Heartbeat",(200,0,407),(1.0,.38,.075),18000,780)
point("ChildLanternLight",(x+26,y+34,z+34),(1.,.56,.18),1400,220)
point("BoatHelpLight",(bx+66,by,194),(1.,.64,.22),2400,300)
point("LighthouseGuide",(lx,ly,563),(1.,.68,.28),40000,1800)
fog=actor(u.ExponentialHeightFog,"StormMist",(0,0,40))
fc=fog.get_component_by_class(u.ExponentialHeightFogComponent)
maybe(fc,"fog_density",.016)
maybe(fc,"fog_height_falloff",.18)
maybe(fc,"fog_inscattering_luminance",u.LinearColor(.04,.08,.15,1.))
maybe(fc,"fog_max_opacity",.68)

camloc=(1575,-570,410)
look=(160,0,355)
cr=look_rot(camloc,look)
cam=actor(u.CameraActor,"StoryCamera",camloc,(cr.pitch,cr.yaw,cr.roll))
cam.set_editor_property("auto_activate_for_player",u.AutoReceiveInput.PLAYER0)
camera_comp=cam.get_component_by_class(u.CameraComponent)
camera_comp.set_field_of_view(57.0)
actor(u.PlayerStart,"ViewerStart",(1575,-570,410),(cr.pitch,cr.yaw,cr.roll))
if not u.EditorLoadingAndSavingUtils.save_map(world,map_path):
    raise RuntimeError("Map save failed")
result={"valid":True,"map":map_path,"actor_count":counts["actors"],"created_materials":counts["materials"],
        "renderer":"not tested (NullRHI asset generation)","scope":"static scene, native meshes/materials/camera only"}
(root/"qa"/"build_result.json").write_text(json.dumps(result, indent=2),encoding="utf-8")
u.log("SEA_GIANT_UE_BUILD_RESULT "+json.dumps(result))