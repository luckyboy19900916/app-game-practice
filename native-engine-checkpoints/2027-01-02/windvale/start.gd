extends Node
func _ready():
	var flags:=OS.get_cmdline_user_args()
	if flags.is_empty() or flags[0].begins_with("sun"):
		get_tree().change_scene_to_file.call_deferred("res://sunny.tscn")
		return
	var route:="courier" in flags or "postal" in flags or "maillive" in flags or "mailtest" in flags or "maillook" in flags or "postfilm" in flags
	get_tree().change_scene_to_file.call_deferred("res://courier.tscn" if route else "res://main.tscn")
