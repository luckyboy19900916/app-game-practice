# Rebuild the morning level while retaining the hand-off to the midnight map.
import os,pathlib,unreal as u
folder=pathlib.Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir())).parent/'Tools'
os.environ['MOON_WORLD']='dawn'
os.environ['ONLY']='clay,glaze,polish,butcher,aroma,leaf29,'+','.join('Morning_'+k for k in ['clay','sky','street','roadink','paving','glass','light','brick','wall','canopy','metal'])
for src in ['mesh.py','materials.py','scene.py']:
 if os.getenv('LEVEL_ONLY')=='yes' and src!='scene.py':continue
 exec(compile((folder/src).read_text(encoding='utf8'),str(folder/src),'exec'),{'__name__':'__main__'})
