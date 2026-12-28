"""Pure helper for the new SeaGiantAstraUE project.
Import and call tune(world) from UE Python after loading the source map.
The caller alone is responsible for Save As into StormV2; source map not saved here.
No engine launch, external assets, project settings changes or material recompiles.
"""
import math
from pathlib import Path
import unreal as u

def tune(world):
    ROOT = Path(u.Paths.project_dir()).resolve()
    SOURCE = "/Game/SeaGiant/Storm"
    MATDIR = "/Game/SeaGiant/CineMaterials"
    assets = u.EditorAssetLibrary
    loadsave = u.EditorLoadingAndSavingUtils
    tools = u.AssetToolsHelpers.get_asset_tools()
    editing = u.MaterialEditingLibrary
    sub = u.get_editor_subsystem(u.EditorActorSubsystem)
    warnings = []
    if ROOT.name != "SeaGiantAstraUE":
        raise RuntimeError("Wrong project; abort")
    if not assets.does_asset_exist(SOURCE):
        raise RuntimeError("Build Storm first")

    def opt(obj, name, val):
        try:
            obj.set_editor_property(name, val)
            return True
        except Exception as ex:
            msg = str(name) + ": " + str(ex)
            warnings.append(msg)
            u.log_warning("Cinematic optional property " + msg)
            return False

    if world is None or 'SeaGiant/Storm' not in world.get_path_name():
        raise RuntimeError('Wrong world passed to tune; abort')
    actors = {a.get_actor_label(): a for a in sub.get_all_level_actors()}
    required = ["SG_DeepSea", "SG_NightSky", "SG_Moon", "SG_Core", "SG_Heartbeat",
                "SG_MoonKey", "SG_SoftFill", "SG_StormMist", "SG_StoryCamera"]
    if any(k not in actors for k in required):
        raise RuntimeError("Missing source actor(s)")
    assets.make_directory(MATDIR)

    MP = u.MaterialProperty
    def material(name, unlit=False):
        path = MATDIR + "/" + name
        if assets.does_asset_exist(path):
            raise RuntimeError("Refusing to replace material " + path)
        m = tools.create_asset(name, MATDIR, u.Material, u.MaterialFactoryNew())
        if not m:
            raise RuntimeError("Material create failed " + name)
        if unlit:
            opt(m, "shading_model", u.MaterialShadingModel.MSM_UNLIT)
        return m

    def node(m, kind, x=-600, y=0):
        n = editing.create_material_expression(m,getattr(u, "MaterialExpression" + kind),x,y)
        if not n:
            raise RuntimeError("Cannot create " + kind)
        return n

    def scalar(m, v, x=-600, y=0):
        n = node(m,"Constant",x,y)
        n.set_editor_property("r",float(v))
        return n

    def color(m, rgb, x=-600, y=0):
        n = node(m,"Constant3Vector",x,y)
        n.set_editor_property("constant",u.LinearColor(*rgb,1.0))
        return n

    def edge(a,b,inp,output=""):
        if not editing.connect_material_expressions(a,output,b,inp):
            raise RuntimeError("Could not connect " + inp)

    def prop(n,p):
        if not editing.connect_material_property(n,"",p):
            raise RuntimeError("Could not connect property " + str(p))

    def binary(m, kind, a,b,x,y):
        n=node(m,kind,x,y)
        edge(a,n,"A")
        edge(b,n,"B")
        return n

    def lerp(m,a,b,c,x,y):
        n=node(m,"LinearInterpolate",x,y)
        edge(a,n,"A")
        edge(b,n,"B")
        edge(c,n,"Alpha")
        return n

    def save(m):
        if not assets.save_loaded_asset(m,False):
            raise RuntimeError("Material save failed " + m.get_name())
        return m

    def flat(name,base,rough=0.85,metal=0.,emission=None,unlit=False,two_sided=False):
        m=material(name,unlit)
        if two_sided:
            opt(m,"two_sided",True)
        prop(color(m,base,y=0),MP.MP_BASE_COLOR)
        prop(scalar(m,rough,y=200),MP.MP_ROUGHNESS)
        prop(scalar(m,metal,y=300),MP.MP_METALLIC)
        if emission is not None:
            prop(color(m,emission,y=420),MP.MP_EMISSIVE_COLOR)
        return save(m)

    def ocean_surface():
        m=material("M_CineDeepSea")
        # Real-time turbulent normal variation from world position, not a pre-rendered image.
        # The original plane is a basic engine mesh, so no claim of full vertex-wave simulation.
        prop(color(m,(.003,.012,.024),y=0),MP.MP_BASE_COLOR)
        prop(scalar(m,.28,y=200),MP.MP_ROUGHNESS)
        prop(scalar(m,0.,y=300),MP.MP_METALLIC)
        prop(scalar(m,.38,y=400),MP.MP_SPECULAR)
        try:
            wp=node(m,"WorldPosition",-1250,-420)
            clock=node(m,"Time",-1250,325)
            base = color(m,(.002,.009,.019),-850,-200)
            edge_color = color(m,(.010,.029,.055),-850,-50)
            fresnel=node(m,"Fresnel",-620,-300)
            opt(fresnel,"exponent",4.15)
            opt(fresnel,"base_reflect_fraction",.02)
            prop(lerp(m,base,edge_color,fresnel,-260,-200),MP.MP_BASE_COLOR)
            def ripple(direction,speed,gain,y):
                wave=binary(m,"DotProduct",wp,color(m,direction,-1120,y),-900,y)
                elapsed=binary(m,"Multiply",clock,scalar(m,speed,-1120,y+80),-900,y+80)
                phase=binary(m,"Add",wave,elapsed,-700,y)
                sn=node(m,"Sine",-510,y)
                edge(phase,sn,"Input")
                return binary(m,"Multiply",sn,scalar(m,gain,-560,y+80),-300,y)
            a=ripple((.0062,.0021,0.),.19,.16,30)
            b=ripple((-.0027,.0084,0.),-.25,.14,270)
            c=ripple((.0117,-.0053,0.),.37,.052,510)
            d=binary(m,"Add",a,c,-100,30)
            xy=node(m,"AppendVector",70,180)
            edge(d,xy,"A"); edge(b,xy,"B")
            xyz=node(m,"AppendVector",245,180)
            edge(xy,xyz,"A"); edge(scalar(m,1.,70,300),xyz,"B")
            norm=node(m,"Normalize",415,180)
            edge(xyz,norm,"VectorInput")
            prop(norm,MP.MP_NORMAL)
        except Exception as ex:
            # The safe deep-blue opaque PBR graph remains usable even if an engine Python pin differs.
            u.log_warning("Advanced sea graph unavailable: " + str(ex))
            warnings.append("Advanced sea graph: " + str(ex))
        return save(m)

    def storm_sky():
        m=material("M_CineNightSky",True)
        opt(m,"two_sided",True)
        base=color(m,(.0020,.0037,.010),-900,0)
        prop(base,MP.MP_EMISSIVE_COLOR)
        try:
            wp=node(m,"WorldPosition",-1100,-300)
            mist=node(m,"Noise",-860,-220)
            opt(mist,"scale",.00063)
            opt(mist,"levels",3)
            opt(mist,"quality",1)
            opt(mist,"output_min",0.)
            opt(mist,"output_max",1.)
            edge(wp,mist,"Position")
            # Preserve the silhouette; small variation rather than daylight-like bright fog.
            cloudy=color(m,(.012,.017,.034),-900,150)
            blend=binary(m,"Multiply",mist,scalar(m,.73,-800,350),-530,-200)
            prop(lerp(m,base,cloudy,blend,-250,-150),MP.MP_EMISSIVE_COLOR)
        except Exception as ex:
            warnings.append("Advanced sky graph: " + str(ex))
            u.log_warning("Sky graph fallback: " + str(ex))
        return save(m)

    sea=ocean_surface()
    sky=storm_sky()
    crest=flat("M_CineWaveCrest",(.007,.021,.035),.32)
    foam=flat("M_CineFoam",(.045,.082,.096),.62)
    moon=flat("M_CineGhostMoon",(.10,.13,.19),.8,emission=(.035,.047,.077),unlit=True)
    rain=flat("M_CineFineRain",(.044,.062,.090),.8,emission=(.018,.025,.040),unlit=True)
    core=flat("M_CineAmberCore",(.58,.21,.025),.29,.10,(1.65,.42,.06))
    eye=flat("M_CineGentleEyes",(.45,.22,.045),.40,0.,(.72,.29,.036))

    def assign(label, m):
        obj=actors.get(label)
        if obj is not None:
            comp=obj.get_component_by_class(u.StaticMeshComponent)
            if comp:
                comp.set_material(0,m)
    assign("SG_DeepSea",sea)
    assign("SG_NightSky",sky)
    assign("SG_Moon",moon)
    assign("SG_Core",core)
    assign("SG_ChildLantern",core)
    for label,a in actors.items():
        if label.startswith("SG_Wave_"):
            i=int(label.split("_")[-1])
            assign(label,foam if i%4==0 else crest)
            scale=a.get_actor_scale3d()
            a.set_actor_scale3d(u.Vector(scale.x,scale.y,scale.z*.48))
        elif label.startswith("SG_PostFoam_"):
            assign(label,foam)
        elif label.startswith("SG_RainTrace_"):
            assign(label,rain)
            s=a.get_actor_scale3d()
            a.set_actor_scale3d(u.Vector(s.x*.45,s.y*.45,s.z*.69))
        elif label.startswith("SG_Eye_") or label in ("SG_BoatLamp","SG_LighthouseLantern"):
            assign(label,eye)

    def light(label,cls,rgb,strength,radius=None):
        comp=actors[label].get_component_by_class(cls)
        if not comp:
            raise RuntimeError("Missing light component " + label)
        comp.set_light_color(u.LinearColor(*rgb,1.))
        if radius is not None:
            try:
                opt(comp,"intensity_units",u.LightUnits.LUMENS)
            except Exception as ex:
                warnings.append("Light unit enum: " + str(ex))
            comp.set_attenuation_radius(radius)
            opt(comp,"source_radius",10.)
            opt(comp,"soft_source_radius",8.)
        comp.set_intensity(strength)
        return comp

    # Neutral-blue face key and cool back rim keep the character readable against the night.
    light("SG_MoonKey",u.DirectionalLightComponent,(.72,.80,.93),5.3)
    light("SG_SoftFill",u.DirectionalLightComponent,(.52,.60,.80),.67)
    light("SG_Heartbeat",u.PointLightComponent,(1.0,.40,.085),145.,720.)
    light("SG_ChildLanternLight",u.PointLightComponent,(1.,.63,.26),28.,230.)
    light("SG_BoatHelpLight",u.PointLightComponent,(1.,.67,.29),58.,360.)
    light("SG_LighthouseGuide",u.PointLightComponent,(1.,.73,.35),720.,1800.)

    def look_rotation(a,b):
        dx,dy,dz=b.x-a.x,b.y-a.y,b.z-a.z
        return u.Rotator(pitch=math.degrees(math.atan2(dz,math.hypot(dx,dy))), yaw=math.degrees(math.atan2(dy,dx)), roll=0.0)

    def spawn(cls,label,loc,rotation=None):
        a=sub.spawn_actor_from_class(cls,loc,rotation or u.Rotator(pitch=0.0,yaw=0.0,roll=0.0))
        if not a:
            raise RuntimeError("Spawn failed " + label)
        a.set_actor_label(label)
        return a

    rimloc=u.Vector(-660,720,1100)
    rim=spawn(u.DirectionalLight,"SG_CineMoonRim",rimloc,
              look_rotation(rimloc,u.Vector(0,0,480)))
    rc=rim.get_component_by_class(u.DirectionalLightComponent)
    rc.set_light_color(u.LinearColor(.42,.61,.94,1.))
    rc.set_intensity(2.6)
    opt(rc,"cast_shadows",False)

    fog=actors["SG_StormMist"].get_component_by_class(u.ExponentialHeightFogComponent)
    opt(fog,"fog_density",.009)
    opt(fog,"fog_height_falloff",.21)
    opt(fog,"fog_inscattering_luminance",u.LinearColor(.007,.012,.024,1.))
    opt(fog,"fog_max_opacity",.43)
    opt(fog,"start_distance",900.)

    # Lock exposure to one night level. Optional APIs degrade without touching project settings.
    try:
        post=spawn(u.PostProcessVolume,"SG_CineGrade",u.Vector(0,0,0))
        opt(post,"unbound",True)
        settings=post.get_editor_property("settings")
        try:
            opt(settings,"override_auto_exposure_method",True)
            opt(settings,"auto_exposure_method",u.AutoExposureMethod.AEM_MANUAL)
            opt(settings,"override_auto_exposure_apply_physical_camera_exposure",True)
            opt(settings,"auto_exposure_apply_physical_camera_exposure",False)
        except Exception as ex:
            warnings.append("Manual exposure method: " + str(ex))
        for key,value in (
          ("auto_exposure_min_brightness",0.0),
          ("auto_exposure_max_brightness",0.0),
          ("auto_exposure_bias",0.0),
          ("bloom_intensity",.13),
          ("vignette_intensity",.23),
          ("film_grain_intensity",.035),
          ("motion_blur_amount",0.0),
        ):
            opt(settings,"override_"+key,True)
            opt(settings,key,value)
        opt(post,"settings",settings)
    except Exception as ex:
        warnings.append('PostProcess: '+str(ex))
        u.log_warning('Postprocess fallback: '+str(ex))

    # Independent cinematic camera; retain original camera for reference but activate new one.
    camera_mode="original fallback"
    try:
        camloc=u.Vector(1520,-650,410)
        rotation=look_rotation(camloc,u.Vector(115,0,385))
        cine=spawn(u.CineCameraActor,"SG_CineCamera",camloc,rotation)
        cc=cine.get_cine_camera_component()
        filmback=cc.get_editor_property("filmback")
        opt(filmback,"sensor_width",36.0)
        opt(filmback,"sensor_height",20.25)
        opt(cc,"filmback",filmback)
        opt(cc,"current_focal_length",37.0)
        opt(cc,"current_aperture",8.0)
        if opt(cine,"auto_activate_for_player",u.AutoReceiveInput.PLAYER0):
            opt(actors["SG_StoryCamera"],"auto_activate_for_player",u.AutoReceiveInput.DISABLED)
            camera_mode="new 37mm cine camera"
    except Exception as ex:
        warnings.append("Cine camera: " + str(ex))
        u.log_warning("Original camera retained: "+str(ex))

    result={"source":SOURCE,"materials":MATDIR,"camera":camera_mode,"warning_count":len(warnings),"warnings":warnings,"renderer":"Lumen settings unchanged; visual raster not verified","scope":"static cinematic map and optional material normal animation"}
    return result
