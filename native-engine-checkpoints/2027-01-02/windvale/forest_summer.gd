extends "res://woodland.gd"
# The summer ridge uses the same survey, stone scatter and instance colours as
# woodland.gd. Each spruce has actual radial boughs, with needle sprays grown
# in a shared texture once, before the first grove is instanced.
const UP:=Vector3.UP
const TWIG:=preload("res://fir21.gdshader")
var pine_mat:=ShaderMaterial.new()
var frond_rng:=RandomNumberGenerator.new()
var twigs:SurfaceTool
var ink:Image
var distant:SurfaceTool
var impostors:=[]
var land_path

func rf(a:float,b:float)->float:
	return frond_rng.randf_range(a,b)

func stroke(a:Vector2,b:Vector2,radius:float,tone:float):
	var dx:=b-a
	var count:=maxi(1,ceili(maxf(absf(dx.x),absf(dx.y))))
	var c:=Color(1.,clampf(tone,.1,1.),0.)
	for i in count+1:
		var p:=a+dx*i/count
		var x:=roundi(p.x)
		var y:=roundi(p.y)
		if x<6 or y<1 or x>249 or y>382:continue
		if radius>=1.:
			var w:=roundi(radius)
			ink.fill_rect(Rect2i(x-w,maxi(y-w,0),w*2+1,2*w+1),c)
		else:
			ink.set_pixel(x,y,c)
			if radius>.72:ink.set_pixel(x+1,y,c)

func needles(a:Vector2,b:Vector2,tone:float):
	var axis:=(b-a).normalized()
	var norm:=Vector2(axis.y,-axis.x)
	stroke(a,b,.85,tone*.73)
	for j in 13:
		var u:=(j+frond_rng.randf())/13.
		var p:=a.lerp(b,u)
		var angle:=1. if j%2 else -1.
		var tip:=p+(norm*angle*rf(.44,.94)+axis*rf(.57,1.18))*rf(5.,12.)
		stroke(p,tip,.62,tone*rf(.7,1.18)+.18*u)

func draw_bough()->ImageTexture:
	frond_rng.seed=473197
	ink=Image.create(256,384,false,Image.FORMAT_RG8)
	stroke(Vector2(128,1),Vector2(128,217),3.,.26)
	stroke(Vector2(128,217),Vector2(128,362),1.1,.34)
	for j in 20:
		var side:=1. if j%2 else -1.
		var t:=(j+rf(-.46,.46))/20.
		var a:=Vector2(128,11.+327.*t)
		var l:=rf(.61,1.22)*(.71+.41*sin(PI*(t+.16))-.51*t)
		var b:=a+Vector2(side*82.*l,rf(29,98)*l)
		var d:=(b-a).normalized()
		var normal:=Vector2(d.y,-d.x)
		var light:=rf(.43,.77)
		stroke(a,b,.83,.27)
		for k in 10:
			var f:=(k+1)/11.
			var base:=a.lerp(b,f)
			var h:=(d*rf(.68,1.29)+normal*(.79 if k%2 else -.79))*rf(12,29)*(1.-.33*f)
			needles(base,base+h,light+.16*f)
		needles(b-d*8,b+d*12,light+.12)
	for i in 28:
		var origin:=Vector2(128,230+i*4.6)
		needles(origin,origin+Vector2(rf(-.78,.78),.88)*rf(14,31),rf(.61,.92))
	ink.generate_mipmaps()
	var atlas:=ImageTexture.create_from_image(ink)
	ink=null
	return atlas

func prepare():
	pine_mat.shader=TWIG
	pine_mat.set_shader_parameter("sprig",draw_bough())
	land_path=get_parent().get("road") if get_parent() else null
	super.prepare()

func vert(pos:Vector3,n:Vector3,uv:Vector2,foliage:float,light:float):
	twigs.set_color(Color.WHITE)
	twigs.set_uv(uv)
	twigs.set_uv2(Vector2(foliage,light))
	twigs.set_normal(n.normalized())
	twigs.add_vertex(pos)

func trunk(lean:Vector3):
	# A single cross-section per face remains visible at long range.
	for k in 4:
		var a:=Vector3(cos(k*TAU*.25),0.,sin(k*TAU*.25))
		var b:=Vector3(cos((k+1)*TAU*.25),0.,sin((k+1)*TAU*.25))
		for p in [a*.03-UP*.29,b*.03-UP*.29,UP*.99+lean]:
			distant.set_color(Color.WHITE)
			distant.set_uv(Vector2(0.,0.))
			distant.set_uv2(Vector2(0.,.71))
			distant.set_normal((a+b).normalized())
			distant.add_vertex(p)
	for k in 4:
		var h1:float=[-.34,.08,.35,.66][k]
		var h2:float=[.08,.35,.66,.996][k]
		var w1:float=[.031,.023,.017,.01][k]
		var w2:float=[.023,.017,.01,.002][k]
		for i in 8:
			for ij in [Vector2i(0,0),Vector2i(1,0),Vector2i(1,1),Vector2i(0,0),Vector2i(1,1),Vector2i(0,1)]:
				var a:float=(i+ij.x)*TAU/8.
				var alt:=h2 if ij.y else h1
				var n:=Vector3(cos(a),0.,sin(a))
				var pos:=UP*alt+lean*maxf(0.,alt)+n*(w2 if ij.y else w1)
				vert(pos,n,Vector2(a,alt),0.,.78)
	for i in 5:
		var a:=i*TAU*.2+lean.x*7.
		var d:=Vector3(cos(a),0.,sin(a))
		var side:=UP.cross(d)
		var origin:=d*.016+UP*.107+lean*.107
		var tip:=d*(.093+.023*sin(a*4.))-UP*.041
		var ridge:=d*.044+UP*.022
		for signum in [-1.,1.]:
			var flank:=side*float(signum)
			var base:=d*.016+flank*.024-UP*.026
			var n:=(d*.5+flank*.77+UP*.31).normalized()
			for p in [base,ridge,origin,base,tip,ridge]:
				vert(p,n,Vector2(a+p.x*7.,p.y),0.,.6 if p==base else .81)

func limb(root:Vector3,tip:Vector3,d:Vector3,w:float):
	var right:=UP.cross(d)
	for i in 3:
		for k in [0,1,2]:
			var a:float=TAU*(i+k)/3.
			var n:=UP*cos(a)+right*sin(a)
			vert(tip if k==2 else root+n*w,n,Vector2(a,root.y),0.,.56)

func spray(p:Vector3,axis:Vector3,side:Vector3,down:float,tone:float,far_lod:=false):
	# A bowed rachis with two cutout halves. Normal variation is independent of
	# the texture plane so it retains a lit side when viewed from below.
	if far_lod:
		var facing:=side+UP*axis.length()*.293
		for uv in [Vector2(0,0),Vector2(1,0),Vector2(1,1),Vector2(0,0),Vector2(1,1),Vector2(0,1)]:
			distant.set_color(Color.WHITE)
			distant.set_uv(uv)
			distant.set_uv2(Vector2(1.,tone*(.55+.45*uv.y)))
			distant.set_normal((UP*.69+axis.normalized()).normalized())
			distant.add_vertex(p+axis*uv.y+facing*(uv.x*2.-1.))
	for j in 2:
		for uv in [Vector2(0,0),Vector2(1,0),Vector2(1,1),Vector2(0,0),Vector2(1,1),Vector2(0,1)]:
			var t:float=(j+uv.y)*.5
			var u:float=uv.x*2.-1.
			var center:=p+axis*t-UP*(down*sin(PI*t))
			var pos:=center+side*u
			var n:=UP*(.43+t*.28)+axis.normalized()*.89+side.normalized()*u*.68
			vert(pos,n,Vector2(uv.x,t),1.,tone*(.51+.49*t))

func make_tree(j:int):
	# Preserve the old random stream so upgrading the crowns doesn't move
	# any trunk, stone or larch cluster along the route.
	for i in (2+6*(18 if j%2 else 24)):rng.randf()
	frond_rng.seed=26361+j*7549
	twigs=SurfaceTool.new()
	twigs.begin(Mesh.PRIMITIVE_TRIANGLES)
	distant=SurfaceTool.new()
	distant.begin(Mesh.PRIMITIVE_TRIANGLES)
	var lean:=Vector3(rf(-.074,.074),0.,rf(-.057,.057))
	trunk(lean)
	var tiers:=12 if j%2 else 11
	var low:float=[.206,.261,.251,.197,.324][j]
	var shape:float=[.241,.225,.266,.272,.245][j]
	var sweep:float=[-.076,-.09,-.062,-.071,-.092][j]
	for tier in tiers:
		var t:=float(tier)/tiers
		var count:=frond_rng.randi_range(6,8) if tier<tiers-3 else frond_rng.randi_range(4,6)
		var phase:=rf(0.,TAU)
		for k in count:
			var az:=phase+TAU*k/count+rf(-.26,.26)
			var d:=Vector3(cos(az),0.,sin(az))
			var right:=d.cross(UP)
			var h:=lerpf(low,1.005,t)+rf(-.019,.021)
			var root:=UP*h+lean*h
			var length:=shape*(1.-t*.863)*rf(.81,1.25)*(1.+.142*sin(t*3.5))
			var slope:=sweep*(1.-t)+rf(-.021,.036)+t*.024
			var axis:=d*length+UP*slope
			var side:=right*length*rf(.42,.57)
			var depth:=length*rf(.083,.184)
			var light:=rf(.75,1.18)*(.746+.254*t)
			if tier<4:limb(root,root+axis*.82-UP*depth*.61,d,.0058*(1.-t))
			spray(root,axis,side+UP*length*rf(-.22,.22),depth,light,true)
			spray(root,axis,UP*(length*.269)+side*rf(-.63,.63),depth,light*.916)
	for i in 12:
		var d:=Vector3(cos(i*2.4),0.,sin(i*2.4))
		spray(UP*.919+lean*.919,d*rf(.018,.048)+UP*rf(.057,.118),d.cross(UP)*.027,.008,1.07,true)
	for i in 6:
		var d:=Vector3(cos(i*2.4),0.,sin(i*2.4))
		spray(UP*.959+lean*.959,d*.018+UP*rf(.074,.112),d.cross(UP)*.023,.004,1.11)
	for i in 6:
		var d:=Vector3(cos(i*2.4),0.,sin(i*2.4))
		var h:=.857+i*.014
		spray((UP+lean)*h,d*rf(.054,.083)+UP*rf(.021,.055),d.cross(UP)*.036+UP*.011,.009,1.03)
	distant.index()
	impostors.append(distant.commit())
	twigs.index()
	return twigs.commit()

func queue_item(data:Dictionary,idx:int,loc:Vector3,size:Vector3,tone:Color):
	if land_path:
		var point:float=-loc.z
		var l:float=loc.x-land_path.center_x(point)
		var lower:Vector3=land_path.bank(point,l-1.)
		var upper:Vector3=land_path.bank(point,l+1.)
		var fore:Vector3=land_path.bank(point-1.,l)
		var aft:Vector3=land_path.bank(point+1.,l)
		var center:Vector3=land_path.bank(point,l)
		var slope:=Vector2(upper.y-lower.y,aft.y-fore.y).length()*.5
		if center.y<.71 or slope>.78:
			rng.randf()
			return
		if is_same(data,stone):
			loc.y=center.y-.215*size.y
		else:
			loc.y=center.y-.14
	super.queue_item(data,idx,loc,size,tone)

func make_rock(seed_id:int):
	var rock:=SurfaceTool.new()
	rock.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 12*(7+seed_id):rng.randf()
	var layers:=[]
	var total:=10+seed_id
	for k in 6:
		var a:=PI*(k/5.-.5)
		var band:=[]
		for i in total:
			var b:=TAU*i/total
			var w:=pow(maxf(cos(a),.03),.52)*(1.+.129*sin(3.*b+seed_id)+.074*cos(b*5.+a)+.083*sin(11.*a+b))
			var p:=Vector3(w*cos(b),sin(a)*.84,w*sin(b))
			p.y+=p.x*.16+sin(3.*p.x+2.*p.z)*.083
			band.append(p)
		layers.append(band)
		if k>0:
			for i in total:
				var j:=(i+1)%total
				var prior=layers[k-1]
				for pt in [prior[i],prior[j],band[j],band[j],band[i],prior[i]]:
					var n:Vector3=(pt*Vector3(.88,1.3,.89)+Vector3(-.19,.08,0)).normalized()
					var tone:float=.69+.179*n.y+.049*cos(7.*pt.y+pt.x)
					var c:=Color(tone,tone,tone)
					if n.y>.75:c=c.lerp(Color(.58,.72,.365),.47)
					rock.set_normal(n)
					rock.set_color(c)
					rock.set_uv2(Vector2(-1.,tone))
					rock.add_vertex(pt)
	for i in total:
		for pt in [layers[5][i],layers[5][(i+1)%total],UP*.84]:
			rock.set_normal(UP)
			rock.set_color(Color(.607,.765,.463))
			rock.set_uv2(Vector2(-1.,.86))
			rock.add_vertex(pt)
	rock.index()
	return rock.commit()

func finish():
	for key in stands:
		var cells:Array=stands[key]
		var common:=AABB()
		var shared:MultiMesh
		for tier in 2:
			var mm:=MultiMesh.new()
			mm.transform_format=MultiMesh.TRANSFORM_3D
			mm.use_colors=true
			mm.mesh=tree_mesh[key.x] if tier==0 else impostors[key.x]
			mm.instance_count=cells.size()
			for i in cells.size():
				mm.set_instance_transform(i,cells[i][0])
				mm.set_instance_color(i,cells[i][1])
			var obj:=MultiMeshInstance3D.new()
			obj.multimesh=mm
			if tier==0:common=mm.get_aabb()
			else:mm.custom_aabb=common
			obj.material_override=pine_mat
			obj.visibility_range_begin=0. if tier==0 else 128.
			obj.visibility_range_end=128. if tier==0 else 382.
			obj.extra_cull_margin=.6
			obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if tier==1:shared=mm
			add_child(obj)
		var caster:=MultiMeshInstance3D.new()
		caster.multimesh=shared
		caster.material_override=pine_mat
		caster.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
		caster.visibility_range_end=115.
		add_child(caster)
	stands.clear()
	var count:=get_child_count()
	flush(stone,talus_mesh)
	for i in range(count,get_child_count()):
		var rock:=get_child(i) as MultiMeshInstance3D
		rock.material_override=pine_mat
		rock.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		rock.visibility_range_end=275.