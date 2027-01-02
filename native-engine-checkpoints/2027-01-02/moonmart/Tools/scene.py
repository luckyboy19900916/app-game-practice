import unreal as u,pathlib
exec((pathlib.Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir())).parent/'Tools/base.py').read_text())
cfg=json.loads((root/'Build/city.json').read_text())
level()
sunrise=os.getenv('MOON_WORLD')=='dawn'
def colour(h):return u.LinearColor(*[(int(h[i:i+2],16)/255.)**2.2 for i in (1,3,5)],1.0)
def load(path):
 asset=u.load_asset(path)
 if not asset:raise RuntimeError(path+' missing')
 return asset
def static(label,asset,mat,group='static'):
 a=spawn(u.StaticMeshActor,label=label)
 c=a.static_mesh_component
 if group!='static':
  prop(a,tags=['MM_'+group.capitalize()])
  c.set_mobility(u.ComponentMobility.MOVABLE)
 c.set_static_mesh(load(asset))
 c.set_collision_profile_name('NoCollision')
 c.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
 a.set_actor_enable_collision(False)
 variant=('Morning_'+mat) if sunrise and mat in ['clay','sky','street','roadink','paving','glass','light','brick','canopy','metal','wall'] else mat
 c.set_material(0,load('/Game/Surface/M_'+variant))
 if mat in ['caseglass','BakeIXlitprint','CounterIXlitprint','Quaylitprint','river','wake'] or group.startswith('carry') or mat in ['RiversideVIIlitprint','Transitlitprint'] or mat in ['StreetVIlitprint','Choicelitprint','glass','coolglass','drops','light','sky','Streetlitprint','Tilllitprint','Nightlitprint']:
  c.set_cast_shadow(False)
  prop(c,affect_distance_field_lighting=False)
 if mat=='drops':
  prop(c,bounds_scale=15.,translucency_sort_priority=2)
 # Thin decals follow their parent surface. Their depth is below a millimetre.
 if mat in ['street','roadink','paint','Streetprint','StreetVIprint','Transitprint','Quayprint'] or label in ['SM_static_paving_river_0','SM_static_paving_front_0']:
  c.set_cast_shadow(False)
  prop(c,affect_distance_field_lighting=False)
 if mat in ['stepbead','stepring','swash','paper']:
  c.set_cast_shadow(False)
  prop(c,bounds_scale=38. if mat=='stepbead' else 2.,affect_distance_field_lighting=False)
 if group.startswith(('runnertray','guest','toastburst','choosering','spillbeads','badge')):
  a.set_actor_hidden_in_game(True)
  prop(c,affect_distance_field_lighting=False)
  if group in ('toastburst','choosering','spillbeads'):c.set_cast_shadow(False)
 if group.startswith('brew'):
  a.set_actor_hidden_in_game(True)
  prop(c,affect_distance_field_lighting=False)
  if mat=='aroma' or group in ['brewsplash','brewdark','brewpale']:c.set_cast_shadow(False)
 if group.startswith(('receipt','trail')) or group in ('gazette','guide','postkits','crosshair','lockring'):
  a.set_actor_hidden_in_game(True)
  prop(c,affect_distance_field_lighting=False)
  if group!='postkits':c.set_cast_shadow(False)
 if group.startswith('ripple') or group in ['stream','paper']:a.set_actor_hidden_in_game(True)
 if mat=='wheelmist':
  c.set_cast_shadow(False)
  prop(c,bounds_scale=2.,affect_distance_field_lighting=False)
 if mat in ['pedestrian','puppy']:prop(c,bounds_scale=1.86,affect_distance_field_lighting=False)
 return a
for b in cfg['index']:
 if sunrise and b['mat']=='drops': continue
 member=static(b['name'],'/Game/City/'+b['name'],b['mat'],b['group'])
 if b['group']=='ferry' and b['mat']=='metal':ferry=member
 if b['group']=='bus' and b['mat']=='plastic':coach=member
ride=spawn(u.CameraActor,[0,1.83,4.79],R(pitch=1.5,yaw=-14.),label='N7 | through the passenger window')
prop(ride,tags=['MM_Ride'])
ride.get_component_by_class(u.CameraComponent).set_mobility(u.ComponentMobility.MOVABLE)
prop(ride.get_component_by_class(u.CameraComponent),field_of_view=87.,constrain_aspect_ratio=False)
canal=spawn(u.CameraActor,[-7.97,.38,4.08],R(pitch=-14,yaw=57.),label='Paper boat / gutter')
prop(canal,tags=['MM_Canal'])
lens=canal.get_component_by_class(u.CameraComponent)
lens.set_mobility(u.ComponentMobility.MOVABLE)
prop(lens,field_of_view=57.,constrain_aspect_ratio=False)
glass=prop(u.PostProcessSettings(),override_depth_of_field_focal_distance=True,depth_of_field_focal_distance=98.,override_depth_of_field_fstop=True,depth_of_field_fstop=3.05,override_depth_of_field_sensor_width=True,depth_of_field_sensor_width=39.)
prop(lens,post_process_settings=glass,post_process_blend_weight=1.)
log('populated')
# Invisible simple collision avoids triangle snags at shelf edges.
block([0,-.24,2.4],[37,.44,24])
for p,s in cfg['solid']:
 if p[2]<-80. or p[1]+s[1]/2>.12:block(p,s)
for p,s in [
 ([0,1.19,-6.89],[3.27,2.4,.84]),([-4.72,.59,1.65],[1.83,1.18,.57]),
 ([-3.24,.33,.66],[1.92,.67,.55]),([0,1.45,14.6],[35,3,.15]),([0,1.45,-8.03],[35,3,.2]),
 ([-14.,1.5,3.5],[.15,3.,23.]),([14.,1.5,3.5],[.15,3.,23.])]:block(p,s)
block([0,1.36,0],[1.82,2.72,.07],False,'MM_Door')
block([-16.,.71,5.4],[4.02,1.42,1.84],False,'MM_Cabproxy')
spawn(u.PlayerStart,[3.85,.99,11.5],R(yaw=-18.5))
mission=E.load_blueprint_class('/Game/BP_Mission')
assert mission
shop=spawn(mission,[0,0,0],label='Moon Mart | Night shift')
if sunrise:
 prop(shop,tags=['MM_Brewwork'])
 stall=spawn(u.CameraActor,[-3.05,1.462,2.01],R(pitch=-34,yaw=0),label='Cabinet / morning')
 prop(stall,tags=['MM_Brewcam'])
 coffee_lens=stall.get_component_by_class(u.CameraComponent)
 coffee_lens.set_mobility(u.ComponentMobility.MOVABLE)
 depth=prop(u.PostProcessSettings(),override_depth_of_field_focal_distance=True,depth_of_field_focal_distance=59.,override_depth_of_field_fstop=True,depth_of_field_fstop=5.3,override_depth_of_field_sensor_width=True,depth_of_field_sensor_width=34.)
 prop(coffee_lens,field_of_view=62.,constrain_aspect_ratio=False,post_process_settings=depth,post_process_blend_weight=1.)
 # A short lens on each guest. The pawn stays in the same physical space.
 portrait=spawn(u.CameraActor,[0,1.45,3.72],R(pitch=-6.5,yaw=0),label='A cup for you')
 prop(portrait,tags=['MM_Tablecam'])
 prime=portrait.get_component_by_class(u.CameraComponent)
 prime.set_mobility(u.ComponentMobility.MOVABLE)
 depth=prop(u.PostProcessSettings(),override_depth_of_field_focal_distance=True,depth_of_field_focal_distance=177.,override_depth_of_field_fstop=True,depth_of_field_fstop=1.85,override_depth_of_field_sensor_width=True,depth_of_field_sensor_width=48.)
 prop(prime,field_of_view=61.4,constrain_aspect_ratio=False,post_process_settings=depth,post_process_blend_weight=1.)
 # Spatial proxies for the three tables move up only while service is open.
 for i in range(3):
  block([0,-9.,0],[.79,1.41,1.29],False,'MM_Tableblock'+str(i))
 for name in ['Brew','BrewWalk','Serve','ServeWalk']:
  if E.does_asset_exist('/Game/BP_'+name):spawn(E.load_blueprint_class('/Game/BP_'+name),label='Brew | '+name)
if E.does_asset_exist('/Game/BP_MoonTour'):spawn(E.load_blueprint_class('/Game/BP_MoonTour'),label='Moon | optional QA route')
if sunrise and E.does_asset_exist('/Game/BP_PressWalk'):spawn(E.load_blueprint_class('/Game/BP_PressWalk'),label='Press | optional input playback')
if sunrise and E.does_asset_exist('/Game/BP_SunPath'):spawn(E.load_blueprint_class('/Game/BP_SunPath'),label='Morning | optional QA route')
sun=spawn(u.DirectionalLight,[-5,14,3],R(pitch=-42,yaw=35),label='Moon light').light_component
sun.set_mobility(u.ComponentMobility.MOVABLE)
sun.set_intensity(.29)
sun.set_light_color(colour('#8db6ff'))
prop(sun,light_source_angle=2.8)
haze=spawn(u.ExponentialHeightFog).get_component_by_class(u.ExponentialHeightFogComponent)
haze.set_fog_density(.055)
haze.set_fog_inscattering_color(u.LinearColor(.062,.103,.192,1.0))
prop(haze,enable_volumetric_fog=True,volumetric_fog_distance=6000.,volumetric_fog_extinction_scale=.9)
sky=static('Blue hour','/Engine/BasicShapes/Sphere','sky')
sky.set_actor_scale3d(V(-1050,-1050,-1050))
if sunrise:
 # A slightly lower, broader sun reaches under the fascia. The opposite
 # tree projects farther onto the road and the sky fills the cool side.
 sun.get_owner().set_actor_rotation(R(pitch=-47.35,yaw=-31.7),False)
 sun.set_intensity(7.12)
 sun.set_light_color(colour('#fff1df'))
 prop(sun,light_source_angle=3.16)
 haze.set_fog_density(.0148)
 haze.set_fog_inscattering_color(u.LinearColor(.63,.75,.864,1.0))
 prop(haze,enable_volumetric_fog=False)
 dome=spawn(u.SkyLight,[0,19,0],label='Morning | indirect sky')
 skylight=dome.get_component_by_class(u.SkyLightComponent)
 skylight.set_mobility(u.ComponentMobility.MOVABLE)
 prop(skylight,real_time_capture=True,sky_distance_threshold=4700.)
 skylight.set_intensity(1.596)
 # Keep fixed exposure in the shooting cameras. A shallow toe preserves
 # the awning shadows, and the grade leaves enough colour in the tea cups.
 morning_volume=spawn(u.PostProcessVolume,[0,1.8,3.7],label='Morning | soft daylight')
 grade=prop(u.PostProcessSettings(),
   override_color_saturation=True,color_saturation=u.Vector4(1.,1.,1.,.935),
   override_color_contrast=True,color_contrast=u.Vector4(1.,1.,1.,.953),
   override_film_toe=True,film_toe=.502,
   override_vignette_intensity=True,vignette_intensity=.237)
 prop(morning_volume,unbound=True,settings=grade)
def light(p0,hexcol,powr,r,sh=False,sz=10):
 if sunrise and -80<p0[2] and p0[2]>.11:powr*=.17
 a=spawn(u.PointLight,p0,label='Practical '+hexcol)
 lc=a.light_component
 lc.set_mobility(u.ComponentMobility.MOVABLE)
 lc.set_light_color(colour(hexcol));lc.set_intensity(powr)
 prop(lc,attenuation_radius=r*100,source_radius=sz)
 lc.set_cast_shadows(sh)
 return lc
# Warm grazing lights along the brickwork and blue fill from a facing shop.
light([-.91,5.95,.27],'#ffb370',4.55,4.67,False,29)
light([5.65,3.7,1.82],'#ffe0aa',2.6,3.2,False,28)
light([-7.37,2.34,4.55],'#8fbaff',3.17,4.6,False,25)
flame=light([0,-7,3.3],'#ff9835',.0071,.39,False,3).get_owner()
prop(flame,tags=['MM_Wick'])
light([6.67,.19,3.3],'#ffc063',.043,.72,False,6)
light([6.954,.205,3.425],'#ffe1a5',.026,.69,False,7)
light([1.08,3.02,10.54],'#fff0ce',6.0,3.8,False,13)
light([-9.7,4.7,3.65],'#ffe6bc',3.2,4.0,False,17)
dash=light([-15.54,1.173,5.04],'#ffe3bc',.238,1.01,False,13).get_owner()
light([-1.04,2.43,3.36],'#ffdaa9',4.9,4.71,False,19)
light([-3.43,1.64,1.3],'#8edfff',1.09,3.32,False,13)
light([2.57,1.56,1.03],'#ffddac',.47,1.72,False,16)
prop(dash,tags=['MM_Car'])
for z in (4.769,6.031):
 a=spawn(u.SpotLight,[-13.917,.729,z],R(pitch=-11.,yaw=90.),label='Taxi dipped headlamp')
 prop(a,tags=['MM_Car'])
 lc=a.get_component_by_class(u.SpotLightComponent)
 lc.set_mobility(u.ComponentMobility.MOVABLE)
 lc.set_light_color(colour('#ffe2af'))
 lc.set_cast_shadows(False)
 lc.set_intensity(2.7 if sunrise else 24.)
 prop(lc,source_radius=8.,inner_cone_angle=14.,outer_cone_angle=36.,attenuation_radius=810.,volumetric_scattering_intensity=1.7)
 lamp=light([-18.097,.64,z],'#ff2820',1.45,2.08,False,10).get_owner()
 prop(lamp,tags=['MM_Stoplamps'])
if 'CounterIX' in cfg['art']:
 light([-1.012,1.605,-2.07],'#ffd092',.34,.86,False,9)
 for h in (1.517,1.32):light([-1.012,h,-2.28],'#ffca88',.071,.39,False,6)
for l in cfg['lights']:
 light(l['p'],l['color'],l['power']*(.34 if l['p'][2]<0 else .49),l['range'],-76.<l['p'][2]<1.,16)
for side in [-1,1]:
 light([side*24,2.7,1.2],'#ffd387',34,8)
 for z in (5,14):light([side*39,2.7,z],'#ffb476',46,9)
 for x in [17,23,31]:light([side*x,4.73,5.27],'#ffb479',32,8)
for p,c,power,radius in [
 ([-4.72,2.47,2.6],'#ffcc83',10,4.2),([4.52,1.35,1.27],'#ff4877',2.5,2.9),
 ([-7,3.41,4.2],'#ff924d',28,7.5),([-.6,1.33,-5.64],'#94edff',2,2.4),
 ([3.5,6,6],'#859deb',24,16),([8.6,3.05,1.9],'#ffc573',12,5.5),([-9,2.3,1.7],'#ff6b59',11,4),
 ([-3.4,2.1,-5.58],'#ffdebd',5.6,3.7),([3.65,2.16,-5.7],'#ffdcd0',5.4,3.7),
 ([-1.22,1.87,-1.2],'#ffe1a2',1.65,2.8),([1.06,3.78,2.42],'#58fbf1',4.5,5),
 ([7.46,4.35,3.87],'#f9bb75',25,9),([-4.,2.,15.45],'#ff818f',8.,5.3)]:
 light(p,c,power,radius,False,12)
for x in [-2.8,2.8]:
 a=spawn(u.RectLight,[x,3.035,-3.56],R(pitch=-90))
 lc=a.light_component
 lc.set_mobility(u.ComponentMobility.MOVABLE)
 lc.set_light_color(colour('#ffeed8'))
 prop(lc,source_width=215.,source_height=75.,attenuation_radius=575.)
 lc.set_intensity(19.);lc.set_cast_shadows(True)
for x in (-4.3,3.96):light([x,2.72,-5.93],'#ffe7c9',4.2,3.1,True,17)
for xyz,power,radius in [([-2.91,2.32,4.42],3.4,3.05),([1.07,2.35,4.71],2.41,2.9),([-4.6,.76,4.54],4.7,3.75)]:
 lamp=light(xyz,'#ffdda8',power if xyz[0]>-4 else .62,radius,False,19).get_owner()
 keep=u.AttachmentRule.KEEP_RELATIVE
 lamp.attach_to_actor(coach,'',keep,keep,keep,False)
for xyz,power,radius in [([-2.146,2.705,0],5.15,3.97),([2.07,2.705,0],4.41,3.53),([-2.273,4.89,0],4.25,3.25),([.02,3.47,2.9],3.74,4.6)]:
 lamp=light(xyz,'#ffc589',power,radius,False,23).get_owner()
 keep=u.AttachmentRule.KEEP_RELATIVE
 lamp.attach_to_actor(ferry,'',keep,keep,keep,False)
if sunrise:
 # Soft light reflected by the canvas awning and the stall's pale floor.
 for p0,pwr,size,col,reach in [([-3.82,1.949,1.79],4.21,35,'#ffebcb',2.27),([-3.47,1.287,.902],.316,19,'#ffe0b9',1.08),([3.2,2.02,1.36],1.67,34,'#ffefcd',2.96)]:
  bounce=light(p0,col,1.,reach,False,size)
  bounce.set_intensity(pwr)
  prop(bounce,specular_scale=.31)
 if E.does_asset_exist('/Game/BP_Brew'):
  key=light([-2.61,1.748,1.242],'#fff3e1',1.,1.57,True,8)
  key.set_intensity(2.34)
  prop(key,specular_scale=.71,shadow_bias=.285,shadow_slope_bias=.42,contact_shadow_length=.029)
log('Lit')
light([-2.62,2.59,-4.73],'#ffd9a4',5.6,2.55,True,19)
if E.does_asset_exist('/Game/Audio/S_outside'):
 snd=load('/Game/Audio/S_outside')
 try:prop(snd,looping=True);save(snd)
 except Exception as ex:log(ex)
 a=spawn(u.AmbientSound,[0,1.7,3.4],label='Rainfall')
 prop(a,tags=['MM_Rain'])
 ac=a.audio_component
 ac.set_sound(snd)
 ac.set_volume_multiplier(.102 if sunrise else .55)
 prop(ac,auto_activate=True)
if E.does_asset_exist('/Game/Audio/S_inside'):
 snd=load('/Game/Audio/S_inside')
 prop(snd,looping=True);save(snd)
 a=spawn(u.AmbientSound,[0,1.7,-2.4],label='Refrigeration')
 prop(a,tags=['MM_Hum'])
 ac=a.audio_component
 ac.set_sound(snd)
 ac.set_volume_multiplier(.01)
 prop(ac,auto_activate=True)
for cue,tag in (('cabengine','Enginehum'),('cabwater','Puddles')):
 snd=load('/Game/Audio/S_'+cue)
 prop(snd,looping=True);save(snd)
 a=spawn(u.AmbientSound,[-16.,.65,5.4],label='Cab '+cue)
 prop(a,tags=['MM_'+tag])
 ac=a.audio_component
 ac.set_sound(snd)
 ac.set_volume_multiplier(.001)
 prop(ac,auto_activate=True)
storemap()
