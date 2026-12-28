extends Node3D
## ICE LANTERN - task objects, genuine low-cost frost lights and chapter-specific dramatic props.
## Motion is authoritative for all hit testing; this is a presentation-only layer.
const O=preload("res://assets/props/objects.gd")
const FLOWER=preload("res://assets/props/frost-flower.gdshader")
const PATH=preload("res://assets/props/path-beacon.gdshader")
const FISH=preload("res://assets/props/under-ice-fish.gdshader")
const SPARK=preload("res://assets/props/spark.gdshader")
const FISH_HOME=Vector3(.35,0,-.35)
const STAR_HOME=Vector3(.4,0,2.05)
const FOX_HOME=Vector3(-1.42,.18,1.35)
const SURFACE_LAYER=1<<18
const FLOWER_Y=.044
const SPARKS=96
var active_ring:int=-1
var ring_points:Array[Vector3]=[]
var lit:Array[bool]=[]
var rings:Dictionary={}
var _born:Array[float]=[]
var _ring_age:float=0.
var _flower_nodes:MultiMeshInstance3D
var _flower_mat:ShaderMaterial
var _effect_layer:Node3D
var _spark_mesh:MultiMeshInstance3D
var _spark_mat:ShaderMaterial
var _spark_state:Array[Dictionary]=[]
var _spark_index:=0
var _rng:=RandomNumberGenerator.new()
var _fish:Array[MeshInstance3D]=[]
var _fish_mats:Array[ShaderMaterial]=[]
var _fish_pos:Array[Vector3]=[]
var _fish_wake:float=0.
var fish_state:int=0
var _fish_fade:Array[float]=[0.,0.,0.]
var star_state:int=0
var _star:Node3D
var _star_ice:Node3D
var _star_light:OmniLight3D
var _star_age:float=0.
var _star_flying:bool=false
var _heap:Node3D
var _sleep:Node3D
var fox_revealed:bool=false
var _fox_age:float=0.
var _hint:MeshInstance3D
var _hint_mat:ShaderMaterial
var _hint_target:=false
var _hint_level:float=0.
var _clock:float=0.
var _reduced:bool=false

func _ready()->void:
	_effect_layer=O.pivot(self,"StoryIceOverlays",Vector3.ZERO)
	_rng.seed=912043
	_make_flowers()
	_make_sparks()
	_make_fish()
	_make_star()
	_make_heap()
	_make_hint()
	reset()

func _shader(shader:Shader,priority:int=0)->ShaderMaterial:
	var m:=ShaderMaterial.new()
	m.shader=shader; m.render_priority=priority
	return m

func _visual(g:MeshInstance3D)->void:
	g.layers=SURFACE_LAYER
	g.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _make_flowers()->void:
	var p:=PlaneMesh.new()
	p.size=Vector2(.43,.43)
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D; mm.use_custom_data=true
	mm.mesh=p; mm.instance_count=24; mm.visible_instance_count=0
	_flower_nodes=MultiMeshInstance3D.new()
	_flower_nodes.name="GrowingIceFlowers"
	_flower_nodes.multimesh=mm
	_flower_mat=_shader(FLOWER,5)
	_flower_nodes.material_override=_flower_mat
	_flower_nodes.layers=SURFACE_LAYER
	_flower_nodes.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_effect_layer.add_child(_flower_nodes)

func _make_sparks()->void:
	var plane:=PlaneMesh.new();plane.size=Vector2(.21,.21)
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D;mm.use_custom_data=true
	mm.mesh=plane;mm.instance_count=SPARKS;mm.visible_instance_count=SPARKS
	_spark_mesh=MultiMeshInstance3D.new();_spark_mesh.name="FloatingIceDust";_effect_layer.add_child(_spark_mesh)
	_spark_mesh.multimesh=mm;_spark_mesh.layers=SURFACE_LAYER
	_spark_mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_spark_mat=_shader(SPARK,7);_spark_mesh.material_override=_spark_mat
	for i in range(SPARKS):
		_spark_state.push_back({})
		_clear_spark(i)

func _clear_spark(i:int)->void:
	_spark_state[i]={}
	_spark_mesh.multimesh.set_instance_transform(i,Transform3D(Basis.IDENTITY.scaled(Vector3.ONE*.0001),Vector3(0,-30,0)))
	_spark_mesh.multimesh.set_instance_custom_data(i,Color(0.,0.,0.,0.0))

func _emit_sparks(at:Vector3,count:int,warm:bool)->void:
	for j in range(count):
		var i:=_spark_index;_spark_index=(_spark_index+1)%SPARKS
		var theta:=_rng.randf_range(0.,TAU)
		var speed:=_rng.randf_range(.10,.44)
		_spark_state[i]={"p":at,"v":Vector3(sin(theta)*speed,_rng.randf_range(.35,.85),cos(theta)*speed),"age":0.,"total":_rng.randf_range(.45,1.05),"warm":1. if warm else 0.,"size":_rng.randf_range(.4,.85)}

func _animate_sparks(delta:float)->void:
	for i in range(SPARKS):
		var s:=_spark_state[i]
		if s.is_empty():continue
		s["age"]+=delta
		if s["age"]>=s["total"]:
			_clear_spark(i);continue
		var p:Vector3=s["p"]
		var v:Vector3=s["v"]
		v.y-=delta*.84
		v*=exp(-delta*.42)
		p+=v*delta;p.y=maxf(.055,p.y)
		s["p"]=p;s["v"]=v
		var fraction:float=s["age"]/s["total"]
		var opacity:=smoothstep(0.,.1,fraction)*(1.-smoothstep(.30,1.,fraction))
		var k:float=s["size"]*(1.+.15*fraction)
		_spark_mesh.multimesh.set_instance_transform(i,Transform3D(Basis.IDENTITY.scaled(Vector3.ONE*k),p))
		_spark_mesh.multimesh.set_instance_custom_data(i,Color(opacity,float(s["warm"]),0,1))

func _make_fish()->void:
	var sizes:Array[float]=[.94,.66,.58]
	var colors:Array[Vector3]=[Vector3(1.,.43,.10),Vector3(1.,.60,.16),Vector3(.98,.30,.17)]
	for i in range(3):
		var plane:=PlaneMesh.new();plane.size=Vector2(.90,1.18);plane.subdivide_depth=16
		var mat:=_shader(FISH,0)
		mat.set_shader_parameter("tint",colors[i])
		var fish_node:=O.add_mesh(_effect_layer,"SleeperFish%d"%i,plane,mat)
		_visual(fish_node)
		fish_node.scale=Vector3.ONE*sizes[i]
		_fish.push_back(fish_node);_fish_mats.push_back(mat);_fish_pos.append(FISH_HOME)
		fish_node.position=FISH_HOME+Vector3.UP*.021
		fish_node.visible=false

func _make_star()->void:
	_star=O.star(self)
	_star_light=OmniLight3D.new();_star.add_child(_star_light)
	_star_light.name="TinyStarLight"
	_star_light.light_color=Color("ffca75");_star_light.light_energy=.32;_star_light.omni_range=1.15
	_star_light.shadow_enabled=false
	_star_ice=O.pivot(self,"FrozenStarCracks",STAR_HOME+Vector3.UP*.035)
	var fracture:=_shader(PATH,3);fracture.set_shader_parameter("brightness",.75);fracture.set_shader_parameter("active",.0)
	for i in range(7):
		var a:=TAU*i/7.+.26*sin(float(i)*2.31)
		var direction:=Vector3(sin(a),0.,cos(a))
		var side:=Vector3(-direction.z,0.,direction.x)
		var pts:Array[Vector3]=[direction*.19,direction*.28+side*.02,direction*(.34+.056*(i%3))-side*.04,direction*(.46+.035*(i%2))]
		var beam:=O.add_mesh(_star_ice,"FrozenVein",_strip(pts,.035,false),fracture)
		_visual(beam)
		beam.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _make_heap()->void:
	_heap=O.mound(self,FOX_HOME)
	_sleep=O.pivot(self,"LittleSnores",FOX_HOME+Vector3(.1,.45,0))
	for i in range(3):
		var z:=Label3D.new();_sleep.add_child(z)
		z.name="Breath%d"%i;z.text="z" if i<2 else "Z"
		z.font_size=40+8*i;z.pixel_size=.0043
		z.modulate=Color(.76,.88,1.,.75);z.outline_size=0
		z.billboard=BaseMaterial3D.BILLBOARD_ENABLED
		z.shaded=false;z.layers=SURFACE_LAYER
		z.position=Vector3(.045*i,.11+.105*i,.028*i)

func _make_hint()->void:
	var pts:Array[Vector3]=[]
	for i in range(49):
		var a:=TAU*i/48.
		pts.push_back(Vector3(sin(a)*.32,.0,cos(a)*.32))
	_hint_mat=_shader(PATH,4)
	_hint_mat.set_shader_parameter("brightness",0.)
	_hint_mat.set_shader_parameter("active",1.)
	_hint=O.add_mesh(_effect_layer,"WhereToSkate",_strip(pts,.12,false),_hint_mat)
	_visual(_hint);_hint.visible=false

# Public, presentation-only cue for the initial gosling approach.
func set_hint(world:Vector3,enabled:bool)->void:
	_hint.position=Vector3(world.x,.042,world.z)
	_hint_target=enabled

func _world_flat(value:Variant)->Vector3:
	if value is Vector2:return Vector3(value.x,0.,value.y)
	if value is Vector3:return Vector3(value.x,0.,value.z)
	return Vector3.ZERO

func _path_center(points:Array[Vector3],index:int)->Vector3:
	var sum:=Vector3.ZERO
	for p in points:sum+=p
	return Vector3(0.,0.,-.6) if index==3 else sum/maxf(1.,points.size())

# One Catmull-Rom segment subdivided in-place: target position is retained
# exactly at each end. The pointed bottom of the drawn heart is kept angular.
func _span(pts:Array[Vector3],i:int,_index:int)->Array[Vector3]:
	var n:=pts.size()
	var a:=pts[(i+n-1)%n];var b:=pts[i];var c:=pts[(i+1)%n];var d:=pts[(i+2)%n]
	var sb:Vector3=(c-a)*.43
	var sc:Vector3=(d-b)*.43
	if _index==3:
		var vb:Vector3=(b-a).normalized()
		var vc:Vector3=(c-b).normalized()
		var vd:Vector3=(d-c).normalized()
		if vb.dot(vc)<.42:sb=(c-b)*.47
		if vc.dot(vd)<.42:sc=(c-b)*.47
	var out:Array[Vector3]=[]
	for j in range(9):
		var t:=float(j)/8.
		var tt:=t*t;var t3:=tt*t
		out.push_back((2.*t3-3.*tt+1.)*b+(t3-2.*tt+t)*sb+(-2.*t3+3.*tt)*c+(t3-tt)*sc)
	return out

func _strip(points:Array[Vector3],width:float,closed:bool)->ArrayMesh:
	var vs:=PackedVector3Array();var uv:=PackedVector2Array();var indices:=PackedInt32Array()
	var len:=points.size()
	var sum:=0.
	for i in range(len):
		var here:=points[i]
		if i>0:sum+=here.distance_to(points[i-1])
		var p:=points[i-1] if i>0 else (points[len-2] if closed and len>2 else here)
		var q:=points[i+1] if i<len-1 else (points[1] if closed and len>2 else here)
		var v:Vector3=(q-p).normalized()
		var perp:=Vector3(-v.z,0.,v.x)*width*.5
		vs.append(here-perp);vs.append(here+perp)
		uv.append(Vector2(sum,0.));uv.append(Vector2(sum,1.))
		if i>0:
			var k:=2*i-2
			indices.append_array(PackedInt32Array([k,k+2,k+1,k+1,k+2,k+3]))
	var arr:Array=[];arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX]=vs;arr[Mesh.ARRAY_TEX_UV]=uv;arr[Mesh.ARRAY_INDEX]=indices
	var m:=ArrayMesh.new();m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr);return m

func _fan(points:Array[Vector3],center:Vector3)->ArrayMesh:
	var verts:=PackedVector3Array();var uv:=PackedVector2Array();var idx:=PackedInt32Array()
	var shells:Array[float]=[.001,.32,.62,.83,.97,1.]
	for t in shells:
		for p in points:
			verts.append(center.lerp(p,t));uv.append(Vector2(0.,t))
	var n:=points.size()
	for j in range(shells.size()-1):
		for i in range(n):
			var k:=j*n+i;var next:=j*n+(i+1)%n
			idx.append_array(PackedInt32Array([k,next,k+n,next,next+n,k+n]))
	var arr:Array=[];arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX]=verts;arr[Mesh.ARRAY_TEX_UV]=uv;arr[Mesh.ARRAY_INDEX]=idx
	var m:=ArrayMesh.new();m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr);return m

func set_ring(index:int,points:Array)->void:
	if index<0 or index>3 or points.size()<3 or points.size()>24:return
	if rings.has(index):
		var old:Dictionary=rings[index]
		if is_instance_valid(old["node"]):old["node"].free()
		rings.erase(index)
	if active_ring>=0 and rings.has(active_ring):
		var last:Dictionary=rings[active_ring]
		if last["done"]==false:last["node"].visible=false
	active_ring=index
	ring_points.clear();lit.clear();_born.clear();_ring_age=0.
	for point in points:
		ring_points.append(_world_flat(point));lit.append(false);_born.append(-1.)
	var n:=ring_points.size()
	var ring:=O.pivot(_effect_layer,"SkaterShape%d"%index,Vector3.ZERO)
	var samples:Array[Vector3]=[]
	var segments:Array[MeshInstance3D]=[]
	var extras:=_shader(PATH,4)
	extras.set_shader_parameter("active",1.)
	extras.set_shader_parameter("brightness",.84)
	extras.set_shader_parameter("glow_strength",.95)
	extras.set_shader_parameter("heart",index==3)
	var guide_mat:=_shader(PATH,2)
	guide_mat.set_shader_parameter("brightness",.76)
	guide_mat.set_shader_parameter("heart",false)
	guide_mat.set_shader_parameter("active",0.)
	var final_mat:=_shader(PATH,3)
	final_mat.set_shader_parameter("active",1.)
	final_mat.set_shader_parameter("brightness",0.)
	final_mat.set_shader_parameter("heart",index==3)
	final_mat.set_shader_parameter("glow_strength",1.3 if index==3 else .99)
	var fill_mat:=_shader(PATH,1)
	fill_mat.set_shader_parameter("fill_surface",true)
	fill_mat.set_shader_parameter("brightness",0.)
	fill_mat.set_shader_parameter("heart",index==3)
	fill_mat.set_shader_parameter("glow_strength",.75)
	for i in range(n):
		var path:=_span(ring_points,i,index)
		for j in range(path.size()-1):samples.append(path[j])
		var line:=O.add_mesh(ring,"LitLink%d"%i,_strip(path,.123 if index==3 else .100,false),extras)
		line.position.y=.039;_visual(line);line.visible=false;segments.push_back(line)
	samples.append(samples[0])
	var guide:=O.add_mesh(ring,"TraceGuide",_strip(samples,.075 if index==3 else .058,true),guide_mat)
	guide.position.y=.031;_visual(guide)
	var full:=O.add_mesh(ring,"GlowingCompletedTrace",_strip(samples,.331 if index==3 else .223,true),final_mat)
	full.position.y=.034;_visual(full);full.visible=false
	var fill:=O.add_mesh(ring,"UnderlitIce",_fan(samples,_path_center(ring_points,index)),fill_mat)
	fill.position.y=.028;_visual(fill);fill.visible=false
	rings[index]={"node":ring,"segments":segments,"guide":guide,"trace":full,"trace_mat":final_mat,"fill":fill,"fill_mat":fill_mat,"extras":extras,"guide_mat":guide_mat,"done":false,"age":0.}
	_flower_nodes.multimesh.visible_instance_count=n
	_hint_target=false
	for i in range(n):
		var p:=ring_points[i]+Vector3.UP*FLOWER_Y
		var twist:=Basis(Vector3.UP,1.61803*i)
		_flower_nodes.multimesh.set_instance_transform(i,Transform3D(twist,p))
		_flower_nodes.multimesh.set_instance_custom_data(i,Color(.24,0.,0.,0.))
	_flower_nodes.visible=true

func light_flower(index:int)->void:
	if active_ring<0 or index<0 or index>=lit.size():return
	if lit[index]:return
	lit[index]=true
	_born[index]=_ring_age
	var r:Dictionary=rings[active_ring]
	if not r["done"]:
		var prev:=posmod(index-1,lit.size())
		var next:=posmod(index+1,lit.size())
		if lit[prev]:r["segments"][prev].visible=true
		if lit[next]:r["segments"][index].visible=true
	if not _reduced:_emit_sparks(ring_points[index]+Vector3.UP*.07,4,true)

func complete_ring(index:int)->void:
	if not rings.has(index):return
	var r:Dictionary=rings[index]
	if r["done"]:return
	if active_ring==index:
		for j in range(lit.size()):
			if not lit[j]:lit[j]=true;_born[j]=_ring_age
	r["done"]=true
	r["age"]=0.
	r["guide"].visible=false
	for node in r["segments"]:node.visible=false
	r["trace"].visible=true;r["fill"].visible=true
	if index==active_ring:
		_hint_target=false
		if not _reduced:
			for i in range(0,ring_points.size(),2):_emit_sparks(ring_points[i]+Vector3.UP*.08,3,true)

func _animate_rings(delta:float)->void:
	_ring_age+=delta
	_flower_mat.set_shader_parameter("reduced",_reduced)
	if active_ring>=0 and rings.has(active_ring):
		var active:Dictionary=rings[active_ring]
		var age:float=active["age"]
		var fade:=1. if not active["done"] else (1.-smoothstep(.34,1.15,age))
		_flower_nodes.visible=fade>.002
		for i in range(ring_points.size()):
			var grown:=smoothstep(0.,.30,_ring_age-float(i)*.027)
			var f:float=maxf(0.,_ring_age-_born[i]) if lit[i] else 0.
			var warm:=smoothstep(0.,.16,f) if lit[i] else 0.
			_flower_nodes.multimesh.set_instance_custom_data(i,Color(grown,warm,maxf(0.,1.-f/.58) if lit[i] and not _reduced else 0.,fade*grown))
	for key in rings:
		var r:Dictionary=rings[key]
		for mat in [r["trace_mat"],r["fill_mat"],r["extras"],r["guide_mat"]]:mat.set_shader_parameter("reduced",_reduced)
		if not r["done"]:continue
		r["age"]+=delta
		var f:float=r["age"]
		var steady:=1. if key==3 else .24
		var heart_done:bool=rings.has(3) and bool(rings[3]["done"])
		var heart_wash:=smoothstep(.45,1.65,float(rings[3]["age"])) if heart_done else 0.
		if key<3:
			steady=lerpf(steady,.06 if key==0 else .17,heart_wash)
		var flash:=steady+(1.-steady)*(1.-smoothstep(.85,2.1,f))
		var k:=smoothstep(0.,.62,f)*flash
		r["trace_mat"].set_shader_parameter("brightness",k)
		r["trace_mat"].set_shader_parameter("settled",0.0 if key==3 else smoothstep(.76,2.20,f))
		r["fill_mat"].set_shader_parameter("brightness",k)
	_hint_level=lerpf(_hint_level,1.0 if _hint_target else 0.,1.-exp(-delta*6.))
	_hint.visible=_hint_level>.005
	_hint_mat.set_shader_parameter("brightness",_hint_level*(.85 if _reduced else .81+.11*sin(_clock*3.)))
	_hint_mat.set_shader_parameter("reduced",_reduced)

func set_fish_state(state:int)->void:
	if state==fish_state:return
	fish_state=clampi(state,0,2)
	if state==0:
		_fish_wake=0.
		for i in range(3):_fish_fade[i]=0.
	elif state==1:
		for i in range(3):_fish_pos[i]=FISH_HOME
	elif state==2 and not _reduced:
		_emit_sparks(FISH_HOME+Vector3.UP*.07,9,true)

func _animate_fish(t:float,dt:float,girl:Vector3)->void:
	_fish_wake=lerpf(_fish_wake,1. if fish_state>=2 else 0.,1.-exp(-2.5*dt))
	var base:=Vector3(girl.x,0.,girl.z)
	if rings.has(3) and rings[3]["done"]:base=Vector3(0.,0.,-.60)
	for i in range(3):
		var node:=_fish[i]
		var mat:=_fish_mats[i]
		var vis:=1. if fish_state==2 or (fish_state==1 and i==0) else 0.
		_fish_fade[i]=lerpf(_fish_fade[i],vis,1.-exp(-dt*3.4))
		mat.set_shader_parameter("opacity",_fish_fade[i]*(.86 if fish_state==2 else .72))
		mat.set_shader_parameter("wake",_fish_wake)
		mat.set_shader_parameter("phase",t*(6.0 if fish_state>=2 else 1.5)+i*1.71)
		mat.set_shader_parameter("reduced",_reduced)
		var p:=FISH_HOME
		if fish_state>=2:
			var a:=t*(.91-.12*i)*(0.51 if _reduced else 1.)+float(i)*TAU/3.
			p=base+Vector3(cos(a)*(.69+.23*i),0.,sin(a)*(.61+.14*i))
		var before:=_fish_pos[i]
		_fish_pos[i]=before.lerp(p,1.-exp(-dt*2.2))
		var v:Vector3=_fish_pos[i]-before
		node.position=_fish_pos[i]+Vector3.UP*(.017+.0014*i)
		var yaw:=atan2(v.x,v.z) if v.length()>.0001 else .78
		node.rotation.y=lerp_angle(node.rotation.y,yaw,1.-exp(-dt*6.))
		node.visible=_fish_fade[i]>.008

func set_star_state(state:int)->void:
	var last:=star_state;state=clampi(state,0,2)
	if state==last:return
	star_state=state;_star_age=0.
	_star_flying=last==0 and state==1
	if state==1:
		_star.position=STAR_HOME+Vector3(2.15,4.18,-3.6) if _star_flying else STAR_HOME+Vector3.UP*.078
		_star.visible=true
	elif state==2:
		_star.visible=true
		if last==0:_star.scale=Vector3.ONE*.78
		elif not _reduced:_emit_sparks(STAR_HOME+Vector3.UP*.09,13,true)
	else:
		_star.visible=false;_star_ice.visible=false

func _animate_star(t:float,dt:float,lantern_pos:Vector3)->void:
	_star_age+=dt
	_star.visible=star_state>0
	_star_ice.visible=star_state==1 and _star_age>.9
	if star_state==0:
		_star_light.light_energy=0.
		return
	if star_state==1:
		var u:=clampf(_star_age/(.55 if _reduced else .9),0.,1.) if _star_flying else 1.
		var p:=STAR_HOME+Vector3(0.,.074,0.)
		_star.position=p+Vector3(2.15*(1.-u),4.18*(1.-u*u),-3.6*(1.-u))
		_star.rotation=Vector3(-PI/2.,.20, (1.-u)*(1.6 if _reduced else 5.2)+.27)
		_star.scale=Vector3.ONE*.82
		_star_light.light_energy=.40 if u<.97 else .13
		if u>.97 and _star_flying:
			if not _reduced:_emit_sparks(STAR_HOME+Vector3.UP*.08,14,false)
			_star_flying=false
	else:
		var b:=t*(.92 if _reduced else 1.35)
		var aim:=lantern_pos+Vector3(.28*cos(b)-.08,.30+.055*sin(b*2.),.28*sin(b))
		if _star_age<.2 and _star.position.distance_to(aim)>2.8:
			_star.position=aim
		else:
			_star.position=_star.position.lerp(aim,1.-exp(-dt*4.8))
		_star.rotation=Vector3(-.83,.18*sin(b),.24*sin(b*.67))
		_star.scale=Vector3.ONE*(.76+.027*sin(b*3.))
		_star_light.light_energy=.30

func set_fox_revealed(revealed:bool)->void:
	if fox_revealed==revealed:return
	fox_revealed=revealed;_fox_age=0.
	if revealed and not _reduced:_emit_sparks(FOX_HOME+Vector3.UP*.28,18,false)
	_sleep.visible=not revealed

func _animate_heap(t:float,dt:float)->void:
	_fox_age+=dt
	var u:=1.-smoothstep(0.,.46,_fox_age) if fox_revealed else 1.
	var breath:=.018 if _reduced else .043
	_heap.scale=Vector3(u*(1.-breath*sin(t*1.67)),u*(1.+breath*sin(t*1.67)),u)
	_heap.visible=u>.02
	_sleep.visible=not fox_revealed and active_ring==2
	for i in range(_sleep.get_child_count()):
		var z:=_sleep.get_child(i) as Label3D
		var phase:=fposmod(t*.49+i*.33,1.)
		z.position=Vector3(.085+phase*.16,.055+phase*.31,-.045)
		z.modulate.a=(sin(PI*phase)*.82+.06) if not _reduced else .72

func animate(t:float,dt:float,girl_pos:Vector3,lantern_pos:Vector3,reduced:bool=false)->void:
	_clock=t;_reduced=reduced
	var delta:=clampf(dt,0.,.1)
	_animate_rings(delta)
	_animate_sparks(delta)
	_animate_fish(t,delta,girl_pos)
	_animate_star(t,delta,lantern_pos)
	_animate_heap(t,delta)

func reset()->void:
	for key in rings:
		var r:Dictionary=rings[key]
		if is_instance_valid(r["node"]):r["node"].free()
	rings.clear();ring_points.clear();lit.clear();_born.clear()
	active_ring=-1;_ring_age=0.;_clock=0.;_reduced=false
	if is_instance_valid(_flower_nodes):_flower_nodes.multimesh.visible_instance_count=0
	fish_state=0;_fish_wake=0.
	for i in range(_fish.size()):
		_fish_pos[i]=FISH_HOME;_fish_fade[i]=0.; _fish[i].visible=false
		_fish_mats[i].set_shader_parameter("opacity",0.)
		_fish_mats[i].set_shader_parameter("wake",0.)
	star_state=0;_star_age=0.;_star_flying=false;_star.visible=false;_star_ice.visible=false
	_star_light.light_energy=0.
	fox_revealed=false;_fox_age=0.;_heap.visible=true;_heap.scale=Vector3.ONE;_sleep.visible=false
	for i in range(SPARKS):_clear_spark(i)
	_spark_index=0;_hint_target=false;_hint_level=0.;_hint.visible=false
	_rng.seed=912043

