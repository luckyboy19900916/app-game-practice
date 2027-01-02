extends Node3D

# The long valley drains to the south. Distances and camera space are in metres.
const UP := Vector3.UP
const X := Vector3.RIGHT
const Z := Vector3.BACK
const ORIGIN := Vector3(-8.,49.,-277.)
const LIM := 600
const STEP := 5
const START := -380
const END := 1380
const COLS := LIM*2/STEP+1
const ROWS := (END-START)/STEP+1
const GILT := Color("#e5a246")
const LINE := Color("#ffe49a")
const COPPER := Color("#a85b32")
const OXIDE := Color("#197981")
const TEAL := Color("#185563")
const INK := Color("#203448")
const MARBLE := Color("#fff1ca")
const SAND := Color("#c69367")
const CORAL := Color("#e44934")
const LAMP := Color("#ffbd46")
var rng := RandomNumberGenerator.new()
var fault := FastNoiseLite.new()
var high := FastNoiseLite.new()
var scree := FastNoiseLite.new()
var mat := ShaderMaterial.new()
var points := PackedVector3Array()
var normals := PackedVector3Array()
var colors := PackedColorArray()
var uv := PackedVector2Array()
var indices := PackedInt32Array()
var hinge := Node3D.new()
var stars := Node3D.new()
var frame := Node3D.new()

func build(_road):
	rng.seed=935601
	mat.shader=preload("res://summit.gdshader")
	for noise in [fault,high,scree]:
		noise.noise_type=FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	fault.seed=143
	fault.frequency=.0053
	fault.fractal_octaves=3
	high.seed=139
	high.frequency=.0041
	high.fractal_type=FastNoiseLite.FRACTAL_RIDGED
	high.fractal_octaves=5
	high.fractal_gain=.425
	scree.seed=344
	scree.frequency=.027
	scree.fractal_octaves=2
	massif()
	atlas()
	aqueduct()
	submit("The Nine Springs",self)
	update_summit(0.)

func update_summit(t:float):
	mat.set_shader_parameter("clock",t)
	hinge.rotation.y=t*.091
	stars.rotation.z=t*.066
	frame.position.y=ORIGIN.y+.52*sin(t*.37)

func submit(label:String,owner_node:Node3D):
	var arr:=[]
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX]=points
	arr[Mesh.ARRAY_NORMAL]=normals
	arr[Mesh.ARRAY_TEX_UV]=uv
	arr[Mesh.ARRAY_COLOR]=colors
	arr[Mesh.ARRAY_INDEX]=indices
	var obj:=MeshInstance3D.new()
	obj.mesh=ArrayMesh.new()
	obj.mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)
	obj.material_override=mat
	obj.name=label
	obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	owner_node.add_child(obj)
	points=PackedVector3Array()
	normals=PackedVector3Array()
	colors=PackedColorArray()
	uv=PackedVector2Array()
	indices=PackedInt32Array()

func randf2(a:float,b:float)->float:
	return rng.randf_range(a,b)

# Ridged noise is domain-warped along drainages. The transition between the
# lower hummocks and the ice fields happens at different offsets on each bank.
func altitude(x:float,s:float)->float:
	var far:=maxf(absf(x)-80.,maxf(s-710.,-s-90.))
	if far<=0.:return -4.
	var fold:=fault.get_noise_2d(x,s)
	var swell:=fault.get_noise_2d(x*.51-260.,s*.49)
	var wash:=scree.get_noise_2d(x+fold*10.,s)
	var spine:=high.get_noise_2d(x+fold*47.,s+swell*62.)
	var peak:=smoothstep(72.,317.,far+fold*55.)
	var lo:=23.+fold*32.+wash*3.8+spine*14.+.078*far
	var roll:=smoothstep(25.,105.,far)
	lo+=roll*(12.+13.*sin(s*.028+x*.017)+swell*32.+4.*wash)
	var height:=lerpf(lo,149.+swell*66.+fold*40.+88.*spine+9.*wash,peak)
	height+=smoothstep(260.,460.,far)*53.
	var head:=smoothstep(704.,834.,s)
	if head>0.:
		var basin:=1.-smoothstep(35.,122.,absf(x+sin(s*.06)*34.))
		height-=head*basin*(25.+37.*peak)
	# The flanking buttresses break up the long, smooth ridge. Ledges
	# dip gently toward the lake, ending at a steep scree apron.
	var rim:=far+34.*fold+7.*wash
	var ledge:=smoothstep(41.,65.,rim)*(1.-smoothstep(92.,159.,rim))
	var shelf:=smoothstep(-.45,.69,sin(s*.023+.018*x)+.93*swell)
	height+=ledge*(11.+shelf*(39.+15.*spine)+9.*wash)
	var promontory:=Vector2((x+156.-fold*31.)/46.,(s-423.-wash*18.)/84.).length()
	var flank:=Vector2((x-152.-fold*29.)/51.,(s-526.+wash*14.)/69.).length()
	var crown:=minf(promontory,flank)
	if crown<1.34:
		var ledge_top:=(1.-smoothstep(.41,1.28,crown))*(73.+18.*spine+11.*wash)
		height=maxf(height,0.44*height+ledge_top)
	# A lower saddle above the aqueduct frames the brass rings. Two
	# long snow shoulders close the valley on either side of that gap.
	var crest:=smoothstep(102.,239.,far)
	var saddle:=smoothstep(802.,949.,s)*(1.-smoothstep(40.,231.,absf(x-14.+fold*93.)))
	height+=crest*(24.*sin(.018*x+.007*s)+35.*swell+12.*wash-55.*saddle)
	var horn:=Vector2((x+236.)/144.,(s-975.)/169.).length()
	var eastern:=Vector2((x-210.)/168.,(s-901.)/127.).length()
	height+=maxf(0.,1.-minf(horn,eastern)+fold*.19)*(87.+21.*spine)
	var elevation:=lerpf(-4.,maxf(2.,height*.748),smoothstep(0.,46.,far))
	# Broad shoulders anchor both ends of the reservoir viaduct.
	if absf(s-782.)<80.:
		var shoulder:=1.-smoothstep(3.,75.,absf(s-782.)+.15*absf(x-135.*signf(x)))
		var bank:=smoothstep(79.,123.,absf(x))*(1.-smoothstep(147.,202.,absf(x)))
		elevation=lerpf(elevation,54.+wash*8.+fold*6.,shoulder*bank)
		elevation*=1.-.76*(1.-smoothstep(17.,53.,absf(x+17.)))*(1.-smoothstep(10.,59.,absf(s-782.)))
	# The catchment basin is lower than its surrounding banks. Each edge of
	# the water mesh is hidden under land before the next shoulder begins.
	var d:=maxf(absf(s-775.)/30.,absf(x)/106.)
	if d<1.48:
		var bank_height:=lerpf(3.1,11.8,smoothstep(.53,.95,d))
		elevation=lerpf(bank_height+wash*2.3,elevation,smoothstep(.94,1.44,d))
	return elevation

func massif():
	var size:=COLS*ROWS
	points.resize(size)
	normals.resize(size)
	colors.resize(size)
	uv.resize(size)
	var pines:=PackedVector3Array()
	var cuts:=PackedInt32Array([0])
	const BAND:=52
	for row in ROWS:
		var s:=float(START+row*STEP)
		var id_base:=maxi(0,row-1)/BAND*BAND*COLS
		for col in COLS:
			var x:=float(col*STEP-LIM)
			var k:=row*COLS+col
			var y:=altitude(x,s)
			points[k]=Vector3(x,y,-s)
			colors[k]=Color.WHITE
			uv[k]=Vector2.ZERO
			if col==0 or row==0:continue
			if absf(x-2.5)<80. and s<=710. and s> -90.:continue
			# Both diagonals are possible. Split along the smaller height jump.
			var a:=k-COLS-1
			var b:=k-COLS
			var d:=k-1
			if absf(points[a].y-y)<absf(points[b].y-points[d].y):
				indices.append_array(PackedInt32Array([a-id_base,d-id_base,k-id_base,a-id_base,k-id_base,b-id_base]))
			else:
				indices.append_array(PackedInt32Array([a-id_base,d-id_base,b-id_base,b-id_base,d-id_base,k-id_base]))
		if row>0 and (row%BAND==0 or row==ROWS-1):cuts.append(indices.size())
	for row in ROWS:
		for col in COLS:
			var i:=row*COLS+col
			var east:=points[i+1 if col+1<COLS else i]-points[i-1 if col>0 else i]
			var north:=points[i+COLS if row+1<ROWS else i]-points[i-COLS if row>0 else i]
			var n:=east.cross(north).normalized()
			normals[i]=n
			var p:=points[i]
			if p.y<6. or p.y>55. or n.y<.58 or p.z< -941. or p.z>90. or absf(p.x)>280.:continue
			var thicket:=scree.get_noise_2d(p.x*.66+250.,p.z*.69)
			if thicket> -.02 and randf2(0.,1.)<.72:
				pines.append(p)
				uv[i].y=.823
	# Whole rows share vertices and normals across visibility bands. Behind
	# the rider, out-of-view geometry can be dropped without rebuilding it.
	var xyz:=points
	var normal_set:=normals
	var tones:=colors
	var channel:=uv
	var faces:=indices
	for band in (cuts.size()-1):
		var lo:=band*BAND*COLS
		var hi:=mini(size,lo+(BAND+1)*COLS)
		points=xyz.slice(lo,hi)
		normals=normal_set.slice(lo,hi)
		colors=tones.slice(lo,hi)
		uv=channel.slice(lo,hi)
		indices=faces.slice(cuts[band],cuts[band+1])
		submit("Folded range %d"%band,self)
	var last:=-100
	for p in pines:
		var next:=floori(-p.z/180.)
		if next!=last:
			if not points.is_empty():submit("Forest margin %d"%last,self)
			last=next
		var h:=randf2(4.7,9.7)
		var tone:=Color("#23494a").lerp(Color("#49734b"),rng.randf())
		pine(p-UP*2.,h,tone)
		if rng.randf()<.53:pine(p+Vector3(1.45,-2.,.88),h*.79,tone.lightened(.11))
	if not points.is_empty():submit("Forest fringe",self)

func face(a:Vector3,b:Vector3,c:Vector3,paint:Color,front:Vector3,mode:=1.,phase:=0.):
	var n:=(c-a).cross(b-a)
	if n.length_squared()<.00000001:return
	n=n.normalized()
	if n.dot(front)<0.:
		n=-n
		var r:=b
		b=c
		c=r
	var k:=points.size()
	for p in [a,b,c]:
		points.append(p)
		normals.append(n)
		colors.append(paint)
		uv.append(Vector2(mode,phase))
	indices.append(k)
	indices.append(k+1)
	indices.append(k+2)

func quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,tint:Color,out:Vector3,mode:=1.,phase:=0.):
	face(a,b,c,tint,out,mode,phase)
	face(c,d,a,tint,out,mode,phase)

func az(a:float)->Vector3:
	return Vector3(cos(a),0,sin(a))

func pine(p:Vector3,h:float,tint:Color):
	# Staggered tiers break up the tree line at the silhouette. The farther
	# bank only needs the upper fans, all painted in the same vertex batch.
	var a:=p.x*1.68+p.z*.634
	var q:=Vector3(.46*sin(a),.0,.37*cos(a))
	var shift:=sin(p.x*.14-p.z*.06)+.52*sin(p.z*.52)
	if shift>1.195:tint=tint.lerp(Color("#ac8e3a"),.72)
	var sides:=7 if absf(p.x)<163. and -p.z<807. else 5
	for j in 3:
		var base:=p+q*(j*.5)+UP*h*(.237*j)
		var w:=h*(.253-j*.057)
		var tip:=base+q*.25+UP*h*(.562-.016*j)
		var shade:=tint.darkened(.157-.073*j)
		var theta:=a+j*1.31
		var u:=az(theta)
		var prev:=base+u*w
		for k in sides:
			var v:=az(theta+TAU*(k+1)/sides)
			var limb:=1. if k%2==0 else .72
			var point:=base+v*(limb*w)+UP*w*(1.-limb)
			face(prev,point,tip,shade,u+v,2.)
			prev=point
			u=v

func atlas():
	add_child(frame)
	frame.position=ORIGIN
	frame.scale=Vector3(1.226,1.023,1.15)

	frame.add_child(hinge)
	frame.add_child(stars)
	var center:=UP*15.+Z*(-5.)
	hinge.position=center
	stars.position=center
	floating()
	keel(Vector3.ZERO,16.,13.57)
	for sign_x:float in [-1.,1.]:keel(X*36.*sign_x,7.2,11.7)
	submit("The Meridian Observatory",frame)
	# Nested armillary rings rotate around one fixed focal point.
	arc(Vector3.ZERO,X,UP,21.36,.64,COPPER,72)
	arc(Z*.5,X,UP,21.23,.334,GILT,72)
	arc(Vector3.ZERO,X,UP,20.28,.22,LINE,72)
	for i in 60:
		var p:=X*cos(i*TAU/60.)+UP*sin(i*TAU/60.)
		var q:=Vector3(-p.y,p.x,0)
		beam(p*20.1,p*(22.4 if i%5==0 else 21.6),.24 if i%5==0 else .11,LINE)
		if i%5==0:
			jewel(p*22.38,1.01,1.25,CORAL if i%3==0 else OXIDE,6)
			beam(p*22.48,p*23.56,.17,LINE)
		if i%15==0:
			beam(p*21.7-q*1.7,p*25.,.26,GILT)
			beam(p*21.7+q*1.7,p*25.,.26,GILT)
	submit("Hour teeth",stars)
	var tilt:=Vector3(0,.77,.64).normalized()
	arc(Vector3.ZERO,X,tilt,18.84,.32,OXIDE,72)
	arc(Vector3.ZERO,X,tilt,18.44,.105,LINE,72)
	arc(Vector3.ZERO,Z,Vector3(.45,.89,0).normalized(),19.56,.22,LINE,72)
	for i in 4:
		var a:=i*PI*.5+.25
		var p:=(X*cos(a)+tilt*sin(a))*18.84
		jewel(p,1.45,1.45,LAMP if i%2 else CORAL,9)
		arc(p,X,Z,2.22,.13,GILT,18)
	submit("Ecliptic",hinge)

func beam(a:Vector3,b:Vector3,r:float,c:Color,n:=5,mode:=1.):
	reed(a,b,r,r,c,n,mode)

func reed(a:Vector3,b:Vector3,r:float,w:float,c:Color,n:=10,mode:=1.):
	var v:=(b-a).normalized()
	var u:=(Z if absf(v.z)<.87 else X).cross(v).normalized()
	var t:=u.cross(v)
	var q:=u
	for j in n:
		var an:=(j+1)*TAU/n
		var p:=u*cos(an)+t*sin(an)
		quad(a+q*r,a+p*r,b+p*w,b+q*w,c,p+q,mode)
		q=p

func drum(p:Vector3,lo:float,hi:float,r0:float,r1:float,c:Color,n:=20,mode:=1.,caps:=false):
	var old:=X
	var a:=p+UP*lo
	var b:=p+UP*hi
	for i in n:
		var q:=az((i+1)*TAU/n)
		quad(a+old*r0,a+q*r0,b+q*r1,b+old*r1,c,q+old,mode)
		if caps:
			face(b,b+q*r1,b+old*r1,c,UP,mode)
			face(a,a+q*r0,a+old*r0,c.darkened(.18),-UP,mode)
		old=q

func arc(o:Vector3,u:Vector3,v:Vector3,r:float,gauge:float,c:Color,n:=32,mode:=1.):
	var prev:=o+u*r
	for i in n:
		var a:=(i+1)*TAU/n
		var p:=o+(u*cos(a)+v*sin(a))*r
		beam(prev,p,gauge,c,5,mode)
		prev=p

func jewel(o:Vector3,r:float,h:float,c:Color,n:=7):
	drum(o,-h,-.23*h,.03*r,r,c.darkened(.17),n)
	drum(o,-.23*h,.45*h,r,.87*r,c,n)
	drum(o,.45*h,h,.87*r,.035*r,c.lightened(.09),n)

func post(p:Vector3,h:float,r:float):
	drum(p,0.,h,.95*r,.71*r,MARBLE,7)
	for lim in [0.,h-r]:
		drum(p,lim,lim+r,r*1.27,r*1.27,GILT,7)

func terrace(p:Vector3,r:float,h:float):
	# A copper-ribbed, ceramic-lined float. The underside remains visible
	# from the road on both approaches.
	for pair in [[-1.,-.68,.066,.26,GILT],[-.69,-.49,.26,.60,TEAL],[-.49,-.26,.60,.83,OXIDE],[-.26,-.14,.83,.94,INK],[-.14,-.10,.94,1.,GILT],[-.102,-.04,.975,.985,MARBLE],[-.04,0.,1.,.99,COPPER]]:
		drum(p,pair[0]*h,pair[1]*h,pair[2]*r,pair[3]*r,pair[4],28,1.,pair[1]==0.)
	drum(p,-.082*h,-.063*h,.99*r,.99*r,TEAL,28)
	drum(p,-.004*h,.028*h,.953*r,.941*r,Color("#75a743"),28,1.,true)
	for j in 14:
		var q:=az(TAU*j/14.)
		var a:=p+q*(.223*r)-UP*.78*h
		var b:=p+q*(.618*r)-UP*.487*h
		var d:=p+q*(.832*r)-UP*.261*h
		beam(a,b,.012*r,GILT)
		beam(b,d,.014*r,GILT)
		beam(d,p+q*(.96*r)-UP*.127*h,.013*r,GILT)
		var pos:=p+q*r
		beam(pos-UP*.118*h,pos-UP*.035*h,.018*r,COPPER,6)
		drum(pos,-.046*h,.087*h,.018*r,.018*r,MARBLE,6)
		jewel(pos+UP*.086*h,r*.029,r*.034,LINE,5)
	arc(p+UP*.081*h,X,Z,r,.088,COPPER,28)
	# Two finely engraved rings and the small counterweight below.
	arc(p-UP*.482*h,X,Z,.62*r,.012*r,GILT,28)
	arc(p-UP*.243*h,X,Z,.847*r,.021*r,COPPER,28)
	for j in 14:
		var a:=TAU*(j+.5)/14.
		var u:=az(a)
		var t:=u.cross(UP)
		var rim:=p+.837*r*u-UP*.265*h
		var foot:=p+.651*r*u-UP*.467*h
		var waist:=rim.lerp(foot,.45)+u*r*.009
		quad(rim,waist+t*r*.064,foot,waist-t*r*.064,LINE,u-UP)
		jewel(waist,r*.035,r*.045,CORAL if j%2 else INK,5)
		if j%2==1:
			var lamp:=p+.973*r*u-UP*h*.14
			beam(lamp, lamp-UP*(r*.181),r*.007,COPPER,5)
			var fixture:=lamp-UP*(r*.184)
			drum(fixture,-.024*r,.025*r,r*.032,r*.03,LAMP,6,3.,true)
			drum(fixture,.024*r,.058*r,r*.049,.007,COPPER,6)
			drum(fixture,-.062*r,-.025*r,.016,r*.041,GILT,6)
	drum(p,-h*1.043,-h*.958,.061*r,.074*r,LAMP,12,3.,true)

func lancet(p:Vector3,u:Vector3,w:float,h:float,glass:Color):
	var n:=u.cross(UP)
	var k:=p+UP*(h-w)
	var a:=k+u*w
	quad(p-u*w,p+u*w,a,k-u*w,glass,n,3.)
	for i in 6:
		var b:=k+(u*cos((i+1)*PI/6.)+UP*sin((i+1)*PI/6.))*w
		face(a,b,k,glass,n,3.)
		beam(a+n*.053,b+n*.053,.09,LINE)
		a=b
	beam(p+n*.085,p+UP*h+n*.085,.085,COPPER)
	beam(k-u*w+n*.09,k+u*w+n*.09,.067,INK)

func gallery(o:Vector3,r:float,h:float,n:int,c:Color):
	drum(o,0.,h,r,r,c,n,1.,true)
	drum(o,h*.09,h*.16,r*1.05,r*1.05,SAND,n)
	drum(o,h*.84,h*.9,r*1.06,r*1.1,COPPER,n)
	drum(o,h*.895,h*.96,r*1.1,r*1.12,GILT,n,1.,true)
	drum(o,h*.96,h,r*1.09,r*1.06,INK,n)
	for i in n:
		var a:=TAU*i/n
		var q:=az(a)
		var e:=az(a+PI/n)
		var side:=UP.cross(e)
		post(o+q*r,h*.89,r*.044)
		var light:=LAMP if i%4==1 else Color("#21687b")
		lancet(o+e*(r*cos(PI/n)+.049)+UP*.17*h,side,r*sin(PI/n)*.68,h*.65,light)

func canopy(o:Vector3,r:float,h:float,n:int):
	drum(o,-.22,.19,r*1.095,r*1.095,GILT,n,1.,true)
	drum(o,-.31,-.19,r*1.13,r*1.128,COPPER,n,1.,true)
	var old:=1.
	var prev:=0.
	for k in 7:
		var a:=(k+1)*1.514/7.
		var rad:=cos(a)
		var y:=sin(a)*h
		drum(o,prev,y,r*old,r*rad,TEAL if k==0 else OXIDE,n)
		for j in range(0,n,2):
			var q:=az(j*TAU/n)
			beam(o+q*r*old+UP*prev,o+q*r*rad+UP*y,r*.019,GILT,4)
		old=rad
		prev=y
	drum(o,h*.956,h*1.04,.23*r,.15*r,GILT,10,1.,true)
	jewel(o+UP*1.136*h,r*.118,.139*h,LAMP,8)
	drum(o,h*1.15,h*1.48,r*.081,.01,GILT,9)

func bridge(o:Vector3,side:float):
	var a:=o+X*side*14.9
	var b:=o+X*side*30.5
	for sign_z:float in [-1.,1.]:
		var rail:=Z*sign_z*1.89
		beam(a+rail,b+rail,.47,MARBLE,8)
		beam(a+rail+UP*1.61,b+rail+UP*1.61,.16,GILT)
		var last:=a+rail-UP*6.6
		beam(last,last-X*side*6.2+UP*.17,.51,GILT)
		beam(last,a+rail-X*side*1.44-UP*.74,.42,COPPER)
		var end:=b+rail-UP*6.6
		beam(end,end+X*side*3.82,.51,GILT)
		beam(end,b+rail+X*side*1.54-UP*.74,.42,COPPER)
		for j in 13:
			var f:=j/12.
			var p:=a.lerp(b,f)+rail
			var q:=p-UP*(6.6-5.81*sin(f*PI))
			beam(q,p,.127,TEAL)
			if j:beam(last,q,.31,GILT)
			last=q
			if j%2==0:
				beam(p,p+UP*1.61,.199,MARBLE)
				jewel(p+UP*1.69,.275,.36,COPPER,5)
	quad(a+Z*1.88,a-Z*1.88,b-Z*1.88,b+Z*1.88,SAND,UP)

func garden(p:Vector3,r:float,n:int):
	for j in n:
		var q:=az((j+.31)*TAU/n)
		if absf(q.z)<.15:continue
		var h:=randf2(2.1,5.5)
		var w:=randf2(.87,1.38)
		var root_pos:=p+q*(r*randf2(.80,.929))
		if j%4==1:
			jewel(root_pos+UP*1.57,w*1.74,w*1.66,Color("#d97226"),8)
			jewel(root_pos+UP*2.47+X*.8,w*1.19,w*1.39,Color("#ebb12f"),6)
		else:
			jewel(root_pos+UP*h*.41,w*.787,h*.72,Color("#27734d"),6)
			jewel(root_pos+UP*.762,w*1.37,w,Color("#789d38"),7)

func floating():
	terrace(Vector3.ZERO,16.,14.2)
	garden(Vector3.ZERO,16.,27)
	gallery(UP*.11,10.,7.4,14,MARBLE)
	gallery(UP*7.48,6.39,8.1,12,MARBLE)
	meridian()
	canopy(UP*15.55,6.91,7.3,24)
	for s:float in [-1.,1.]:
		var p:=X*36.*s
		var h:=9.56 if s<0. else 12.48
		terrace(p,7.2,8.36)
		bridge(UP*.78,s)
		garden(p,7.2,14)
		gallery(p,3.71,h,8,MARBLE)
		canopy(p+UP*h,4.34,4.98,16)
		drum(p,h+5.36,h+11.,.139,.115,INK,6)
		drum(p,h+.38,h+1.19,4.54,4.54,TEAL,16)
		drum(p,h+.28,h+.44,4.78,4.76,COPPER,16,1.,true)
		flag(p+UP*(h+10.8),6.73)
		# The smaller houses carry two swallowtail ribbons each.
		for r:float in [-1.,1.]:
			var l:=p+X*r*2.24+Z*3.08
			beam(l+UP*(h*.811),l+UP*(h*.823)+Z*.713,.081,GILT)
			l+=Z*.685+UP*(h*.823)
			quad(l-X*.43,l+X*.43,l+X*.43-UP*3.74,l-X*.43-UP*3.74,CORAL,Z)
			for t:float in [-1.,1.]:
				face(l-UP*3.75,l+X*t*.43-UP*3.73,l+X*t*.43-UP*4.32,CORAL,Z)
			jewel(l+Z*.06-UP*1.31,.373,.63,LINE,5)
			# The metallic piping sits proud of each cloth pennant.
			for t:float in [-1.,1.]:
				beam(l+X*t*.433,l+X*t*.433-UP*4.31,.048,LINE,4)
		# Slender external supports for the hour circle.
		var gate:=X*s*15.3-Z*5.
		beam(gate,gate+UP*15.,.31,COPPER)
		beam(gate+UP*3.,gate+X*s*5.8+UP*15.,.27,GILT)
		beam(gate+UP*15.,gate+X*s*5.8+UP*15.,.34,LINE)
		jewel(gate+UP*15.,.71,1.3,GILT)
		var tower:=X*s*9.12+Z*5.13
		gallery(tower,1.94,10.83,6,Color("#efc891"))
		drum(tower,10.83,16.54,2.31,.24,TEAL,9,1.,true)
		for rib in 6:
			var tip:=tower+UP*16.54
			beam(tower+UP*10.9+az(rib*TAU/6.)*2.28,tip,.094,GILT,4)
		jewel(tower+UP*16.84,.47,.67,LAMP,6)
	# The tributaries issue from the terrace spillways, not the pendulum.
	for s:float in [-1.,1.]:
		var lip:=Vector3(36.*s,-.16,8.75)
		waterspout(lip,3.26,34. if s<0. else 28.,s)
		var lip2:=Vector3(s*10.,-.76,15.34)
		waterspout(lip2,2.41,24. if s<0. else 31.,s)
	scope(UP*18.18,Vector3(.79,.52,.35).normalized())

func scope(o:Vector3,v:Vector3):
	var u:=UP.cross(v).normalized()
	var up:=v.cross(u)
	reed(o,o+v*15.3,1.76,2.37,TEAL,18)
	for j in 5:
		var t:=6.4+j*2.17
		reed(o+t*v,o+(t+.29)*v,2.29,2.28,GILT,18)
	reed(o+v*14.,o+v*16.1,2.65,2.73,COPPER,18)
	arc(o+v*16.1,u,up,2.67,.303,LINE,24)
	arc(o+v*15.84,u,up,2.18,.15,INK,24)
	for i in 10:
		var a:=TAU*i/10.
		var radial:=(u*cos(a)+up*sin(a))
		beam(o+radial*1.94+v*4.1,o+radial*2.37+v*14.99,.087,GILT,4)
		jewel(o+radial*2.74+v*14.81,.197,.207,LINE,5)
	for i in 24:
		var a:=TAU*i/24.
		var b:=a+TAU/24.
		var p:=o+v*15.74
		face(p,p+2.64*(u*sin(a)+up*cos(a)),p+2.64*(u*sin(b)+up*cos(b)),Color("#69e0f4"),v,3.)

func flag(o:Vector3,w:float):
	for j in 10:
		var a:=o+X*(w*j*.1)
		var b:=a+X*(w*.1)
		var ha:=w*(.42-.019*j)
		var hb:=ha-w*.019
		quad(a-UP*.169,b-UP*.169,b-UP*hb,a-UP*ha,CORAL,Z,4.,o.x)
		quad(a,b,b-UP*.18,a-UP*.18,LINE,Z,4.,o.x)

func waterspout(origin:Vector3,width:float,depth:float,direction:float):
	if origin.z> -650.:
		var duct:=origin-Z*1.47
		stone_cube(duct-UP*.151,width*1.3,.71,3.17,COPPER)
		stone_cube(duct+UP*.183,width*1.03,.184,3.27,Color("#a1def0"))
		for s:float in [-1.,1.]:
			beam(duct+X*s*width*.59-Z*1.59,origin+X*s*width*.59,.234,GILT,7)
	beam(origin-X*width*.57,origin+X*width*.57,.41,COPPER,8)
	for side:float in [-1.,1.]:
		beam(origin+X*width*.58*side-Z*.9,origin+X*width*.58*side+Z*.58,.19,GILT,7)
	for j in range(11):
		var pos:=origin+X*width*(j-5.)*.098+Z*randf2(-.117,.088)
		var v:=randf2(.87,1.5)
		var h:=depth*randf2(.91,1.06)
		var gate:=1. if origin.z< -650. else 0.
		var wind:=direction*randf2(1.04,4.15) if gate>0. else direction*(2.23+randf2(-.34,.38))+(j-5.)*.17
		if gate<.5:v=randf2(1.1,1.23)
		var prev:=pos
		for k in 13:
			var f:=(k+1.)/13.
			var a:=f*f
			var q:=pos-UP*(a*h)+Z*v*(f*3.18)+X*wind*f*a
			var w0:=.075*width*(1.-(.45-.24*gate)*a)
			var w1:=.075*width*(1.-(.45-.24*gate)*a-.026*f)
			quad(prev-X*w0,prev+X*w0,q+X*w1,q-X*w1,Color.WHITE,Z,5.,a*(1.-.69*gate))
			if k>7 and j%3==0:
				var drop:=q+Z*.42+X*randf2(-.86,.91)
				face(drop-X*.084,drop+X*.084,drop-UP*.644,Color.WHITE,Z,5.,a)
			prev=q

func stone_cube(p:Vector3,dx:float,dy:float,dz:float,c:Color):
	var w:=X*dx*.5
	var h:=UP*dy*.5
	var d:=Z*dz*.5
	for sign_axis:float in [-1.,1.]:
		var o:=p+d*sign_axis
		quad(o-w-h,o+w-h,o+w+h,o-w+h,c,Z*sign_axis)
		o=p+w*sign_axis
		quad(o-d-h,o+d-h,o+d+h,o-d+h,c,X*sign_axis)
		o=p+h*sign_axis
		quad(o-w-d,o+w-d,o+w+d,o-w+d,c if sign_axis>0. else c.darkened(.43),UP*sign_axis)

func vault(p:Vector3,r:float,d:float,tall:float,segments:int):
	var q:=p+X*r
	for j in segments:
		var a:=PI*j/segments
		var b:=(j+1)*PI/segments
		var u:=X*cos(a)+UP*sin(a)
		var v:=X*cos(b)+UP*sin(b)
		var n:=p+v*r
		var back:=Z*d*.5
		var rim:=back+Z*.17
		var tint:=MARBLE if j%3 else Color("#d8b788")
		var gap:=1.25 if j*2!=segments-1 else 1.79
		var ua:=p+u*(r+gap)
		var vb:=p+v*(r+gap)
		quad(q+back,n+back,n-back,q-back,Color("#a2694a"),-u-v)
		quad(q+rim,n+rim,vb+rim,ua+rim,tint,Z)
		var c:=n+UP*(tall-r*sin(b))
		var f:=q+UP*(tall-r*sin(a))
		quad(q+back,n+back,c+back,f+back,Color("#b78053"),Z)
		q=n

func pavilion(p:Vector3,w:float,h:float,shade:Color):
	var x:=X*w*.5
	var z:=Z*w*.37
	stone_cube(p+UP*h*.5,w*.9,h,w*.625,MARBLE)
	stone_cube(p+UP*h,w,.68,w*.68,TEAL)
	stone_cube(p+UP*.68,w*.98,1.36,w*.67,SAND)
	for side:float in [-1.,1.]:
		stone_cube(p+x*.88*side+UP*h*.53+z*.83,.73,h*.92,.74,COPPER)
		var c:=p+z*side+UP*h
		face(c-x,c+x,c+UP*(w*.367),shade,Z*side)
		for j in 3:
			var win:=p+X*(j-1.)*w*.253+UP*h*.22+Z*w*.323*side
			lancet(win,X,w*.075,h*.5,Color("#254d60"))
		quad(c-x*1.09,c+x*1.09,c+x*1.09+UP*.43,c-x*1.09+UP*.43,shade,Z*side)
		var point:=p+UP*(h+w*.383)
		quad(point+z,point-z,p+x*1.1*side-z+UP*h,p+x*1.1*side+z+UP*h,shade,X*side+UP)
	beam(p+UP*(h+w*.383)+z,p+UP*(h+w*.383)-z,.28,LINE)

func aqueduct():
	var pool:=Vector3(0.,7.18,-775.)
	var across:=X*104.
	var span:=Z*29.
	quad(pool-across-span,pool+across-span,pool+across+span,pool-across+span,Color("#57bda9"),UP,6.)
	var y:=44.
	var mid:=Vector3(-14.,y,-782.)
	var tone:=Color("#c99868")
	for j in range(-5,7):
		var p:=mid+X*(23.*j)
		var a:=p-X*11.5
		stone_cube(a-UP*(y*.5+2.),4.58,y+4.,8.1,tone)
		stone_cube(a-UP*(y*.74),6.44,y*.61,9.15,Color("#a47751"))
		stone_cube(a-UP*34.2,8.4,8.5,10.54,Color("#996447"))
		stone_cube(a-UP*29.8,8.96,1.35,11.14,Color("#bf9063"))
		stone_cube(a-UP*28.78,8.11,.84,9.96,Color("#ede3be"))
		stone_cube(a-UP*21.16,3.44,13.71,9.99,Color("#905637"))
		stone_cube(a-UP*19.86,2.14,9.21,10.48,Color("#d7a86c"))
		vines(a+Z*4.74-UP*2.52)
		vines(a+X*6.11+Z*4.11-UP*1.43)
		for b in [3.1,7.8,15.3,23.4]:
			stone_cube(a-UP*b,5.22,1.48,8.99,MARBLE)
			stone_cube(a-UP*(b+.93),5.43,.58,9.11,Color("#794830"))
		vault(p-UP*15.4,9.25,7.1,13.11,17)
		stone_cube(p-UP*1.75,23.,2.36,8.06,MARBLE)
		stone_cube(p-UP*.5,23.,.61,8.33,Color("#794830"))
		stone_cube(p-UP*.17,23.,.36,8.61,SAND)
		for k in 6:
			stone_cube(p+X*(k*3.83-11.5)+UP*.88+Z*3.82,.51,1.92,.47,tone)
		beam(p-X*11.5+UP*1.64+Z*3.82,p+X*11.5+UP*1.64+Z*3.82,.26,COPPER)
		if j%3==0:
			pavilion(a,8.4,7.35,CORAL)
		if j in [-3,-1,0,1,4]:
			var h:=53. if abs(j)<2 else 48.
			var spray:=Vector3(p.x,7.29,p.z+7.35)
			fountain(spray,7.8 if j==0 else 4.46)
			var w:=6.1 if j==0 else 3.7
			waterspout(p+Z*4.33-UP*1.36,w,h,1.)
			if j==0:
				waterspout(p+X*4.9+Z*4.14-UP*1.36,1.57,h,-1.)
				waterspout(p-X*4.1+Z*4.14-UP*1.36,1.39,h,-1.)
	# The clock and the spillway belfry sit off-axis to let the snowy saddle show.
	var belfry:=mid+X*34.5
	for k in 3:
		stone_cube(belfry+UP*(1.38+3.017*k),10.58,.525,8.66,COPPER)
	stone_cube(belfry+UP*8.63,10.2,17.26,8.33,MARBLE)
	for s:float in [-1.,1.]:
		stone_cube(belfry+X*4.7*s+UP*9.+Z*4.17,.72,17.6,.72,SAND)
	gallery(belfry+UP*16.33,5.38,7.7,8,Color("#ffd793"))
	drum(belfry,24.,36.,6.4,.45,TEAL,8,1.,true)
	jewel(belfry+UP*36.44,.97,1.18,LAMP)
	beam(belfry+UP*35.,belfry+UP*42.1,.17,INK)
	flag(belfry+UP*42.,8.)
	var dial:=belfry+UP*11.24+Z*4.62
	arc(dial,X,UP,3.93,.37,COPPER,24)
	for i in 24:
		var a:=i*TAU/24.
		var b:=(i+1)*TAU/24.
		var u:=X*cos(a)+UP*sin(a)
		var v:=X*cos(b)+UP*sin(b)
		face(dial,dial+u*3.94,dial+v*3.94,TEAL,Z)
		if i%2==0:beam(dial+u*3.4+Z*.22,dial+u*2.94+Z*.22,.15,LINE)
	beam(dial+Z*.32,dial+Z*.32-X*1.75+UP*1.49,.21,LAMP)
	beam(dial+Z*.34,dial+Z*.34+X*2.13+UP*1.63,.18,LINE)

func vines(o:Vector3):
	var n:=rng.randi_range(2,6)
	for j in n:
		var p:=o+Vector3(randf2(-2.41,2.4),.38,randf2(.016,.35))
		var m:=rng.randi_range(3,9)
		var c:=Color("#4c8243").lerp(Color("#8da43d"),rng.randf())
		for k in m:
			var r:=.724-.53*k/m
			face(p-X*r,p+X*r,p-UP*(1.68*r)-X*.23,c,Z)
			p+=Vector3(randf2(-.24,.24),-.48,.139)
			c=c.lightened(.014)

func fountain(o:Vector3,r:float):
	for i in 52:
		var a:=rng.randf()*TAU
		var offset:=randf2(0.,1.)
		var v:=o+az(a)*offset*r
		var t:=r*randf2(.154,.314)
		var q:=v+UP*randf2(.647,3.32)*(1.-offset*.78)
		face(v-X*t,v+X*t,q,Color.WHITE,Z,7.,a)
		face(v-Z*t,v+Z*t,q,Color.WHITE,X,7.,a)

# The observatory sits on three separate, tethered masses of basalt. Each
# exposed column has its own undercut, tilt and ledge. UV.y stores the
# distance from the damp rim, independent of the height of its neighbours.
func fang(top:Vector3,rad:float,depth:float,rake:Vector3,moss:bool):
	var start:=randf2(-PI,PI)
	var count:=rng.randi_range(5,8)
	var paint:=Color("#4c535e").lerp(Color("#938070"),rng.randf())
	if moss:paint=paint.lightened(.076)
	var previous:=PackedVector3Array()
	var unit:=PackedVector3Array()
	for i in count:
		unit.append(az(start+(i+randf2(-.11,.11))*TAU/count)*randf2(.86,1.16))
	var heights:=[.0,.07,randf2(.24,.52),randf2(.57,.79),.95,1.]
	var widths:=[.76,1.,randf2(.85,1.08),randf2(.46,.81),randf2(.14,.47),.045]
	var bias:=az(start*4.)*rad*.36
	for j in heights.size():
		var depth_frac:float=heights[j]
		var p:=top-UP*(depth_frac*depth)+rake*depth_frac+bias*sin(depth_frac*PI)
		var row:=PackedVector3Array()
		for i in count:
			var step_height:=depth*randf2(-.023,.023)
			row.append(p+unit[i]*rad*float(widths[j])+UP*step_height)
		for i in count:
			var t:=(i+1)%count
			if j==0:
				face(row[i],row[t],top+UP*.026*depth,paint,UP,8.,1. if moss else .43)
			else:
				var grade:=maxf(0.,1.-depth_frac*2.84) if moss else 0.
				quad(previous[i],previous[t],row[t],row[i],paint,unit[i]+unit[t],8.,grade)
				if j==heights.size()-1:
					face(row[i],row[t],p-UP*.07*rad,paint,-UP,8.)
		previous=row

func keel(p:Vector3,r:float,h:float):
	var hub:=r>10.
	var n:=38 if hub else 18
	for i in n:
		var angle:=(i+randf2(-.17,.17))*TAU/n
		var u:=az(angle)
		var forward:=maxf(0.,u.z)
		var span:=absf(u.x)
		var base:=p+u*r*randf2(.86,.95)-UP*h*randf2(.076,.154)
		var depth:=h*randf2(.61,.99)*(.75+.25*sin(3.1*angle+.8))
		if hub:
			# Cut a reveal for the brass orrery's counterweight.
			if forward>.94:continue
			depth*=.8+.49*span
			if u.x< -.53:depth*=1.27
		var width:=r*randf2(.144,.237) if hub else r*randf2(.217,.33)
		var rake:=-u*r*randf2(.16,.39)+X*randf2(-.5,.5)
		fang(base,width,depth,rake,true)
		if i%2==0:
			fang(base+u*width*.57-UP*depth*.085,width*.53,depth*.74,rake*.69,true)
		if i%5==3:
			var loose:=base-UP*(depth+randf2(.94,2.21))+rake*.82
			fang(loose,width*.22,width*.47,-u*.18,false)
		# Pine promontories are taller on the outer two shelves. The
		# moving scales and engraved central windows are kept clear.
		var grove:=u.x*signf(p.x)>.63 if not hub else absf(u.x)>.71 and absf(u.z)>.21
		if grove:
			var outcrop:=p+u*r*randf2(1.06,1.17)
			if not hub:outcrop+=X*signf(p.x)*1.83
			outcrop.y=randf2(-1.48,.61)
			fang(outcrop,width*1.43,depth*.71,rake,true)
			if i%2:
				pine(outcrop-UP*.64,randf2(5.11,8.53),Color("#275448"))
				pine(outcrop+X*.94-UP*.69,randf2(2.28,4.46),Color("#73912d"))
			else:
				jewel(outcrop+UP*.87,width*.83,width*.59,Color("#819f39"),6)
			vines(outcrop+Z*width)
	if not hub:return
	for i in [-1.,1.]:
		fang(Vector3(6.6*i,-3.41,7.96),4.86,10.39,Vector3(-2.91*i,0.,-.89),false)
	# Split bronze suspension yokes framing the open bell.
	for side:float in [-1.,1.]:
		var mount:=Vector3(5.47*side,-2.3,15.72)
		beam(mount,mount-Z*2.27,.64,TEAL,8)
		var elbow:=Vector3(5.12*side,-9.68,13.58)
		var eye:=Vector3(2.74*side,-13.42,8.51)
		beam(mount,elbow,.427,COPPER,8)
		beam(elbow,eye,.395,GILT,8)
		beam(eye,eye-Z*5.32+UP*6.53,.33,OXIDE,7)
		beam(eye,Vector3(.95*side,-14.05,.61),.42,COPPER,8)
		for pin in [mount,elbow,eye]:
			jewel(pin,.782,.92,GILT,6)
			jewel(pin+Z*.69,.41,.41,TEAL,5)
	drum(Vector3.ZERO,-15.33,-13.53,2.44,1.92,COPPER,14,1.,true)
	drum(Vector3.ZERO,-15.72,-15.26,2.63,2.65,GILT,14,1.,true)
	jewel(-UP*16.19,.84,1.01,LAMP,9)


func meridian():
	# Bronze compass rose and radiating supports around a star clock.
	var dial:=Vector3(.0,6.42,11.49)
	reed(dial-Z*1.83,dial,2.81,2.84,COPPER,24)
	arc(dial,X,UP,2.79,.206,GILT,24)
	arc(dial+Z*.13,X,UP,2.28,.093,OXIDE,24)
	for i in 24:
		var a:=TAU*i/24.
		var dir:=X*cos(a)+UP*sin(a)
		var right:=X*sin(a)-UP*cos(a)
		var axis:=dial+Z*.089
		var tip:=axis+dir*(2.27 if i%6==0 else 1.6)
		face(dial,dial+dir*2.85,dial+(X*cos(a+.263)+UP*sin(a+.263))*2.85,INK,Z)
		if i%3==0:
			face(axis+right*.411,axis+Z*.21,tip,LINE,Z)
			face(axis-right*.411,axis+Z*.21,tip,GILT,Z)
		else:beam(axis+dir*2.14,axis+dir*2.57,.085,MARBLE,4)
	jewel(dial+Z*.517,.53,.68,LAMP)
	for j in 12:
		var u:=az(TAU*j/12.)
		var foot:=u*9.87+UP*7.32
		var crown:=u*6.77+UP*12.8
		var ankle:=foot+UP*2.08
		beam(foot,ankle,.364,SAND,6)
		beam(ankle,crown,.295,COPPER,6)
		beam(ankle+UP*.47,crown+UP*.47,.142,GILT,5)
		jewel(ankle+UP*.28,.531,.907,GILT,6)
		jewel(ankle+UP*1.3,.236,.345,OXIDE,5)
	# A narrow gallery between the main and the upper drum.
	drum(UP*7.44,-.25,.43,10.66,10.89,TEAL,24)
	drum(UP*7.44,.43,.52,11.,11.,GILT,24,1.,true)
	arc(UP*8.78,X,Z,10.66,.132,COPPER,36)
	for j in 36:
		var p:=az(TAU*j/36.)*10.64
		beam(p+UP*7.95,p+UP*8.78,.103,MARBLE,4)

