extends SceneTree
func _init():
 var file=FileAccess.open("res://Godot-notices.txt",FileAccess.WRITE)
 file.store_line(Engine.get_version_info().string)
 file.store_line(Engine.get_license_text())
 file.store_line("Third-party copyright notices")
 for component in Engine.get_copyright_info():
  file.store_line("\n"+component.name)
  for part in component.parts:
   file.store_line("Files: "+", ".join(part.files))
   file.store_line("Copyright: "+", ".join(part.copyright))
   file.store_line("License: "+part.license)
 var licenses=Engine.get_license_info()
 for license in licenses:
  file.store_line("\n"+license+"\n"+licenses[license])
 file.close()
 quit()
