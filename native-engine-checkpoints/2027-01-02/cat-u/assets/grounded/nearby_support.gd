extends RefCounted
## One locally reachable rear pad braces the black cat during the tiny
## revealed approach. The other four never perform a claimed fixed step.
## The first vector is original native pad vertex #35 in logical root space;
## the second is the very same vertex in the measured J4 settled C pose.
## Cast preserves C and applies its existing continuous attachment field.
const BOOK=preload("res://assets/afternoon/picturebook_cut.gd")
const REST_PAD:=Vector3(-.307935715,.018999998,1.063516021)
const H_PAD:=Vector3(-.325935788,.031000000,1.063516018)
func sample_nearby(i:int,t:float,world_xf:Transform3D,final_xf:Transform3D,rug_y:float,reduced:bool)->Dictionary:
	if reduced or i!=0 or t<=.74 or t>=1.03:return {}
	# Choose the midpoint of the actual short approach. This point remains
	# fixed in world space throughout the held rear support window.
	var anchor:Vector3=final_xf*H_PAD+BOOK.approach(0,.865,false)
	anchor.y=rug_y+.005
	var weight:=smoothstep(.74,.81,t)*(1.-smoothstep(.92,1.03,t))
	if weight<=.00001:return {}
	# Guard the intended small reach; no long extension if caller supplies
	# an unrelated root transform. This is a reach limit, not proof of contact.
	if Vector2((anchor-world_xf*H_PAD).x,(anchor-world_xf*H_PAD).z).length()>.045:return {}
	return {"support_mesh":"Hind leg and back paw -1 Paw pad","limb":"hind_left","support_local_root":REST_PAD,"support_vertex_index":35,"anchor_world":anchor,"support_weight":weight,"phase":"brace" if t>=.81 and t<=.92 else ("reach" if t<.81 else "release"),"planted":t>=.81 and t<=.92,"stance_index":0,"roll":0.,"load":weight,"rug_y":rug_y}
