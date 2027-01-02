import unreal as u,pathlib
tools=pathlib.Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir())).parent/'Tools'
for src in ['mesh.py','materials.py','scene.py']:
 exec(compile((tools/src).read_text(),str(tools/src),'exec'),{'__name__':'__main__'})
