import unreal as u,pathlib,hashlib,gc
exec((pathlib.Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir())).parent/'Tools/base.py').read_text())
cfg=json.loads((root/'Build/city.json').read_text())
cache=root/'Build/mesh.cache'
hashes=json.loads(cache.read_text()) if cache.exists() else {}
with open(root/'Build/city.bin','rb') as stream:
 for info in cfg['index']:
  name=info['name'];n=info['n'];t=info['t']
  stream.seek(info['offset'])
  data=stream.read(48*n);idx=stream.read(12*t)
  sig=hashlib.sha256(data+idx).hexdigest()
  if hashes.get(name)==sig and E.does_asset_exist('/Game/City/'+name):continue
  pos=[];normal=[];uv=[];col=[]
  for x,y,z,a,b,c,h,i,j,k,l,m in struct.iter_unpack('<12f',data):
   pos.append(V(x,y,z));normal.append(V(a,b,c));uv.append(u.Vector2D(h,i));col.append(u.LinearColor(j,k,l,m))
  faces=[u.IntVector(*x) for x in struct.iter_unpack('<3I',idx)]
  obj=sm(name,pos,normal,uv,col,faces,nan=n>12000 and info['group']=='static' and info['mat'] in ('metal','plastic','Coldprint','labels'))
  hashes[name]=sig
  cache.write_text(json.dumps(hashes))
  log('mesh '+name+' '+str(n))
# Very large opaque batches previously dominated the non-Nanite marking jobs.
# Keep nonstandard blend modes, WPO and all moving batches on their usual path.
for info in cfg['index']:
 if info['group']!='static':continue
 if info['mat'] not in ['metal','brick','wall','wood','oak','plastic','Streetprint','StreetVIprint','paving','fruit','tile','labels','canopy']:continue
 # Keep painted details precise while moving broad opaque street batches off
 # the non-Nanite page-marking path. Preserve minute foliage at silhouette.
 desired=info['n']>=84 and info['mat'] not in ('StreetVIprint','Streetprint')
 if info['mat']=='paving' and info['n']<300:desired=False
 obj=u.load_asset('/Game/City/'+info['name'])
 settings=obj.get_editor_property('nanite_settings')
 if settings.get_editor_property('enabled')!=desired or (desired and settings.get_editor_property('position_precision') != 5):
  prop(settings,enabled=desired)
  if desired:
   prop(settings,position_precision=5)
   if info['mat']=='canopy' and hasattr(u,'NaniteShapePreservation'):
    prop(settings,shape_preservation=u.NaniteShapePreservation.PRESERVE_AREA)
  obj.set_editor_property('nanite_settings',settings)
  save(obj)
  log('nanite '+str(desired)+' '+info['name'])
log('Mesh complete')
