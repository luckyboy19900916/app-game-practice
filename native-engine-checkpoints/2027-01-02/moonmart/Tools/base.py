import unreal as u, pathlib, os, json, struct, math, time, traceback
root=pathlib.Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir())).parent
qa=root/'QA'
V=u.Vector;R=u.Rotator
def P(p):return V(-p[2]*100,p[0]*100,p[1]*100)
def prop(obj,**fields):
 for k,v in fields.items():obj.set_editor_property(k,v)
 return obj
def log(s):
 with (qa/'status.txt').open('a',encoding='utf8') as f:f.write(str(s)+'\n')
 u.log(str(s))
E=u.EditorAssetLibrary
def save(a):
 if not E.save_loaded_asset(a,False):raise Exception('Unable to save '+str(a))
def level():
 global world,actors
 world=u.EditorLoadingAndSavingUtils.new_blank_map(False)
 actors=u.get_editor_subsystem(u.EditorActorSubsystem)
def spawn(c,p=[0,0,0],rot=None,label=None):
 a=actors.spawn_actor_from_class(c,P(p),rot or R(),False)
 if not a:raise Exception('Cannot spawn '+str(c))
 if label:a.set_actor_label(label)
 return a
def block(p,s,show=False,tag=None):
 a=spawn(u.StaticMeshActor,p,label='Bounds')
 m=a.static_mesh_component
 m.set_mobility(u.ComponentMobility.MOVABLE if tag else u.ComponentMobility.STATIC)
 m.set_static_mesh(u.load_asset('/Engine/BasicShapes/Cube.Cube'))
 a.set_actor_scale3d(V(s[2],s[0],s[1]))
 m.set_collision_profile_name('BlockAll')
 if not show:
  m.set_cast_shadow(False)
  a.set_actor_hidden_in_game(True);m.set_visibility(False)
 if tag:prop(a,tags=[tag])
 return a
def sm(name,pts,norm,uv,col,tri,nan=False):
 path='/Game/City/'+name
 mesh=u.DynamicMesh()
 b=prop(u.GeometryScriptSimpleMeshBuffers(),vertices=pts,normals=norm,uv0=uv,vertex_colors=col,triangles=tri)
 mesh.append_buffers_to_mesh(b)
 opts=prop(u.GeometryScriptCreateNewStaticMeshAssetOptions(),enable_nanite=nan,enable_collision=False,enable_recompute_normals=False,enable_recompute_tangents=True)
 if E.does_asset_exist(path):
  obj=u.load_asset(path)
  options=prop(u.GeometryScriptCopyMeshToAssetOptions(),enable_recompute_normals=False,enable_recompute_tangents=True)
  u.GeometryScript_AssetUtils.copy_mesh_to_static_mesh(mesh,obj,options,u.GeometryScriptMeshWriteLOD())
 else:
  obj,result=u.GeometryScript_NewAssetUtils.create_new_static_mesh_asset_from_mesh(mesh,path,opts)
  if not obj:raise Exception('mesh failed '+name+str(result))
 save(obj)
 return obj
def storemap():
 actors.select_nothing()
 assert u.EditorLoadingAndSavingUtils.save_map(world,'/Game/Daybreak' if os.getenv('MOON_WORLD')=='dawn' else '/Game/Midnight')
 log('SAVED')
