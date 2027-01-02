extends Node3D
# Summer coppice, XXIV. Reusable level-of-detail meshes; fixed roots, no per-blade CPU updates.
const U:=Vector3.UP
const R:=Vector3.RIGHT
const Z:=Vector3.BACK
const CORE:=Vector3(0.,1.58,.118)
const FACE:=Vector3(0.,.231,.973)
const VERTICAL:=Vector3(0.,.973,-.231)
const SHADER=preload("res://sunflower.gdshader")
const BANDS=[Vector2(-15,173),Vector2(195,241),Vector2(415,523),Vector2(565,679)]
var track
var rng:=RandomNumberGenerator.new()
var shared:=ShaderMaterial.new()
var models=[]
var chunks=[]
var xyz:=PackedVector3Array()
var norms:=PackedVector3Array()
var rgb:=PackedColorArray()
var uv:=PackedVector2Array()
var tags:=PackedVector2Array()
var ix:=PackedInt32Array()
var last_s:=-1200.
var clock:=0.

func randf2(a:float,b:float)->float:
	return rng.randf_range(a,b)

func at(a:float)->Vector3:
	return Vector3(cos(a),0.,sin(a))

func emit(p:Vector3,n:Vector3,c:Color,kind:float,u:=0.,v:=0.,bend:=0.)->int:
	var i:=xyz.size()
	xyz.append(p)
	norms.append(n.normalized())
	rgb.append(c)
	uv.append(Vector2(u,v))
	tags.append(Vector2(kind,bend))
	return i

func tri(a:int,b:int,c:int):
	ix.append(a)
	ix.append(b)
	ix.append(c)

func quad(a:int,b:int,c:int,d:int):
	tri(a,b,c)
	tri(a,c,d)

func finish()->ArrayMesh:
	var a=[]
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX]=xyz
	a[Mesh.ARRAY_NORMAL]=norms
	a[Mesh.ARRAY_COLOR]=rgb
	a[Mesh.ARRAY_TEX_UV]=uv
	a[Mesh.ARRAY_TEX_UV2]=tags
	a[Mesh.ARRAY_INDEX]=ix
	var mesh:=ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	mesh.surface_set_material(0,shared)
	xyz.clear()
	norms.clear()
	rgb.clear()
	uv.clear()
	tags.clear()
	ix.clear()
	return mesh

func pipe(a:Vector3,b:Vector3,r:float,c:Color,n:int):
	var k:=xyz.size()
	var axis:=(b-a).normalized()
	var side:=axis.cross(Z if absf(axis.z)<.91 else R).normalized()
	for j in n+1:
		var d:=side.rotated(axis,TAU*j/n)
		var normal:=(d+U*.28).normalized()
		emit(a+r*d,normal,c*.84,0.,float(j)/n,0.)
		emit(b+r*.91*d,normal,c,0.,float(j)/n,1.)
		if j:
			var q:=k+2*j
			quad(q-2,q-1,q+1,q)

func disk(center:Vector3,r:float,front:Vector3,axis:Vector3,steps:int,c:Color,kind:float):
	var up:=front.cross(axis).normalized()
	var hub:=emit(center+front*r*.17,front,c,kind,.5,.5)
	for j in steps:
		var a:=TAU*j/steps
		var radial:=axis*cos(a)+up*sin(a)
		emit(center+radial*r,front+.36*radial,c,kind,.5+.5*cos(a),.5+.5*sin(a))
		tri(hub,hub+1+(j+1)%steps,hub+1+j)

# The pointed heart-shaped blades have a light central fold and curl downward.
func blade(origin:Vector3,a:float,r:float,h:float,detail:int):
	var d:=at(a)
	var side:=at(a+PI*.5)
	var arch:=sin(2.77*a+.78)
	var keel:=cos(1.38*a-.47)
	var base:=origin+(.21+.042*arch)*r*d+U*r*(.17+.098*keel)
	var tint:=Color("405f48").lerp(Color("969e45"),randf2(.02,.96))*h
	if detail==0 or detail==3:
		if detail==0:pipe(origin,base+U*.01,.008,Color("719437"),3)
		var k:=xyz.size()
		if detail==3:base=origin
		for j in (4 if detail==3 else 13):
			var f:float=[0.,.055,.11,.17,.24,.33,.43,.54,.61,.72,.81,.89,1.][j]
			var w:float=[.016,.18,.265,.288,.347,.332,.34,.284,.27,.17,.13,.061,.002][j]
			if detail==3:
				f=[0.,.33,.68,1.][j]
				w=[.011,.344,.23,.008][j]
			for edge in [-1.,0.,1.]:
				var x:=float(edge)
				var amp:=sin(PI*f)
				var p:Vector3=base+d*r*((1.14 if detail==3 else .91)*f-.11*absf(x)*(1.-f))+side*r*w*x*(.97+.186*keel+.109*x*arch)
				p.y+=r*((.225+.076*keel)*amp-(.345+.209*arch)*f*f-.104*absf(x)*amp+.069*x*sin(11.*f+a)*amp+.166*f*cos(a)+x*keel*w*.49)
				p+=d*r*.027*x*amp*sin(24.*f+keel)
				p+=r*side*(.181*sin(PI*f+.42)*cos(a)*f+.109*arch*f*f)
				var n:=U+side*(x*.49-.21*sin(11.*f+a)-keel*.33)+d*((.69+.295*arch)*f-(.64+.17*keel)*cos(PI*f))
				emit(p,n,tint*(.69+.31*f+.092*absf(x)),1.,.5+x*.5,f,f)
			var q:=k+j*3
			if j:
				quad(q-3,q-2,q+1,q)
				quad(q-2,q-1,q+2,q+1)
	else:
		var k:=emit(origin,U,tint*.55,0.)
		var mid:=base+r*.36*d+r*.13*U
		emit(mid+side*.32*r,U+side*.32,tint*.92,0.)
		emit(base+r*.86*d-U*.35*r,U+d,tint,0.)
		emit(mid-side*.32*r,U-side*.31,tint*.82,0.)
		quad(k,k+1,k+2,k+3)

func stem_at(y:float)->Vector3:
	var f:=clampf(y/1.565,0.,1.)
	return Vector3(.035*sin(PI*f),y,-.046*sin(2.85*f)+.063*f*f*f*f)

# Shared rings keep the ridges and light continuous through every bend.
func stalk(neck:Vector3,green:Color):
	var first:=xyz.size()
	for j in 6:
		var y:float=-.18 if j==0 else .313*j
		var p:Vector3=stem_at(y) if j<5 else neck+FACE*.012
		var r:=.020-.001*j
		for i in 7:
			var normal:=at(TAU*i/6.)
			var k:=emit(p+r*normal,normal+U*.2,green*(.78+.044*j),0.,i/6.,j/5.)
			if i and k>first+7:
				quad(k-8,k-1,k,k-7)

func sunflower(detail:int)->ArrayMesh:
	var neck:=CORE-FACE*.068
	var green:=Color("778743")
	if detail==0:
		stalk(neck,green)
	else:
		pipe(-U*.18,neck,.028,green,3)
	var leaves:int=[10,8,5,9][detail]
	for j in leaves:
		var f:=float(j)/leaves
		var y:=.192+1.27*f
		var anchor:=Vector3(0.,y,0.)
		if detail==0:
			anchor=stem_at(y)
		else:
			anchor.z=neck.z*y/1.56
		blade(anchor,j*2.398+.42+.29*sin(5.4*j),randf2(.32,.465)*(.78+.22*sin(f*PI)),.77+.33*f,detail)
	# Nested golden ligules, fringed calyx and seed dome.
	var first_head_vertex:=xyz.size()
	if detail==0:
		# A shallow receptacle and rolled bracts are visible when the
		# photo camera travels behind the flower, looking back at the lane.
		var hub:=emit(neck-FACE*.006,-FACE,green*.68,0.)
		for ring in 3:
			var radius:float=[.054,.091,.098][ring]
			var depth:float=[.008,.034,.072][ring]
			for j in 14:
				var a:=j*TAU/14.
				var ray:=R*cos(a)+VERTICAL*sin(a)
				var p:=neck+ray*radius+FACE*depth
				var k:=emit(p,ray*(.4+.39*ring)-FACE*(1.-.43*ring),green*(.84+.054*ring),0.)
				var across:=k+1 if j<13 else k-13
				if ring==0:tri(hub,k,across)
				else:quad(k-14,k,across,across-14)
		for j in 14:
			var a:=j*TAU/14.
			var ray:=R*cos(a)+VERTICAL*sin(a)
			var across:=FACE.cross(ray)
			var base:=emit(neck+ray*.014-FACE*.007,-FACE,green*.69,1.,.5,0.)
			for t in 2:
				var r:=.059+.041*t
				var w:=.028+.002*t
				var mid:=neck+ray*r+FACE*(.006+.018*t)
				for side in [-1.,0.,1.]:
					var x:=float(side)
					var p:=mid+across*w*x-FACE*.009*(1.-absf(x))
					var n:=ray*(.4+t*.39)-FACE+across*x*.47
					emit(p,n,green*(.926+.096*t-.078*x),1.,.5+.5*x,.34+.33*t)
			var tip:=neck+ray*(.142+.015*cos(3.*a))+FACE*(.045+.023*sin(5.*a))
			emit(tip,ray-FACE,green*1.16,1.,.5,1.)
			tri(base,base+1,base+2)
			tri(base,base+2,base+3)
			quad(base+1,base+4,base+5,base+2)
			quad(base+2,base+5,base+6,base+3)
			tri(base+4,base+7,base+5)
			tri(base+5,base+7,base+6)
	if detail==3:
		disk(neck+FACE*.031,.113,-FACE,R,13,green,0.)
	var count:int=[39,22,13,32][detail]
	for j in count:
		var a:=j*TAU/count+.028*sin(j*44.56)+.019*cos(j*1.13)
		var d:=R*cos(a)+VERTICAL*sin(a)
		var side:=FACE.cross(d)
		var inner:=j%2==1
		var end:=randf2(.198,.279)*(.925 if inner else 1.)
		var w:float=[.0298,.045,.073,.037][detail]*randf2(.78,1.17)
		var roll:=randf2(-.088,.035)+(.044 if inner else -.017)
		var tint:=Color("ef9914").lerp(Color("ffe163"),randf2(.0,1.))
		if detail==0:
			var k:=xyz.size()
			var twist:=randf2(-.48,.48)
			var notch:=sin(13.64*j)
			var curl:=cos(1.73*j+.96)
			for t in 7:
				var f:float=[0.,.21,.41,.625,.785,.916,1.][t]
				var wid:float=[.29,.736,.972,.94,.757+.116*curl,.446+.092*curl,.136+.11*notch][t]
				for edge in [-1.,0.,1.]:
					var x:=float(edge)
					var along:=lerpf(.073,end,f)-(.003+.008*curl)*absf(x)*f*f+.007*x*notch*f*f
					var p:=CORE+d*along+side*(x*w*wid*(1.+.081*sin(12.5*f+x+j))+twist*f*f*.074+.006*sin(5.*f+j)+.011*curl*sin(PI*f))
					var rim:=absf(x)*wid*(.009+.005*notch)+.018*curl*pow(f,5.)+.003*absf(x)*sin(16.*f+a)*wid
					p+=FACE*(roll*f*f+.024*sin(f*PI)+twist*x*f*wid*.047+.005*x*sin(f*5.+j)*wid+rim+(.0 if inner else -.012))
					var c:=Color("b34a0b").lerp(tint,minf(1.,f*2.13)).lerp(Color("ffef9a"),.23*f*f)
					var n:=FACE-side*(x*(.54+.19*notch)+twist*f*1.68)+d*(f*.86-.45-roll*6.9-.52*f*f*curl-.158*x*cos(16.*f+a))
					emit(p,n,c*((.94 if inner else .87)+.102*sin(4.*a+j)+.094*f),2.,.5+x*.5,f,f)
				var q:=k+t*3
				if t:
					quad(q-3,q-2,q+1,q)
					quad(q-2,q-1,q+2,q+1)
		else:
			var k:=emit(CORE+d*.064,FACE,Color("d57908"),2.,.5,0.)
			var mid:=CORE+d*.162+FACE*(.013+.26*roll)
			var tip:=CORE+d*end+FACE*roll+side*.017*cos(j*5.6)
			emit(mid+side*w,FACE-side*.53,tint*.963,2.,1.,.53)
			emit(tip,FACE+d*.52,tint,2.,.5,1.)
			emit(mid-side*w,FACE+side*.53,tint*.89,2.,0.,.53)
			if detail==3:
				emit(mid-FACE*.009,FACE+d*(.03-roll*4.),tint,2.,.5,.53)
				for edge in 4:
					tri(k+edge,k+(edge+1)%4,k+4)
			else:quad(k,k+1,k+2,k+3)
	# Closed seed cushion. Continuous circular UVs carry the shader's two
	# spiral families across triangles, without detached floating flecks.
	if detail==0:
		var n:=24
		var hub:=emit(CORE+FACE*.043,FACE,Color.WHITE,3.,.5,.5)
		for ring in 3:
			var r:float=[.53,.86,1.][ring]
			var h:float=[.039,.028,.012][ring]
			for j in n:
				var a:=TAU*j/n
				var d:=R*cos(a)+VERTICAL*sin(a)
				var i:=emit(CORE+FACE*h+d*r*.106,FACE+d*r*r*.98,Color.WHITE,3.,.5+.5*r*cos(a),.5+.5*r*sin(a))
				var k:=i+1 if j<n-1 else i+1-n
				if ring==0:tri(hub,k,i)
				else:quad(i-n,k-n,k,i)
	else:
		disk(CORE+FACE*.012,.105,FACE,R,[22,13,8,17][detail],Color("663212"),3.)
	if detail==0:
		# A broken circlet of tiny disc florets. Their ochre faces catch the
		# sun independently of the brown seed dome when the lens moves.
		for j in 57:
			var a:=TAU*(j+.18*sin(2.2*j))/57.
			var ray:=R*cos(a)+VERTICAL*sin(a)
			var side:=FACE.cross(ray)
			var pos:=CORE+ray*(.096+.006*sin(8.64*j))+FACE*(.016+.005*sin(4.63*j))
			var tip:=pos+FACE*(.013+.004*cos(2.98*j))+ray*.003
			var base:=Color("7f390c")
			var pollen:=Color("be5c0c").lerp(Color("ffc33d"),.48+.46*sin(j*3.752))
			var k:=emit(pos-FACE*.011,ray,base,2.,.5,.09)
			emit(tip+side*.003+ray*.001,FACE+side,pollen,2.,.68,.65)
			emit(tip+ray*.004-FACE*.001,FACE+ray,pollen*.89,2.,.5,.59)
			emit(tip-side*.003,FACE-side,pollen,2.,.39,.71)
			tri(k,k+1,k+3)
			tri(k+1,k+2,k+3)
	for k in range(first_head_vertex,tags.size()):
		tags[k].y+=2.
	return finish()

func grain_stem(a:float,h:float):
	var d:=at(a)
	var tip:=d*.172+U*h
	var w:=at(a+1.57)*.0042
	var k:=emit(-U*.074-w,U,Color("647b2b"),6.)
	emit(-U*.074+w,U,Color("647b2b"),6.)
	emit(tip+w,U,Color("c9bb53"),6.,.0,.0,1.)
	emit(tip-w,U,Color("d5cb62"),6.,.0,.0,1.)
	quad(k,k+1,k+2,k+3)
	for j in 6:
		var f:=.836+.033*j
		var p:=tip*f
		var side:=w*float(2*(j%2)-1)
		var peak:=p+U*.048+side*3.1+d*.008
		var c:=Color("c7a265").lerp(Color("ffeba7"),.089*j)
		k=emit(p,U,Color("aa8c31"),6.,.0,.0,f)
		emit(p+U*.023+side*2.91,U,c,6.,.0,.0,f+.03)
		emit(peak,U,c,6.,.0,.0,f+.08)
		emit(p+U*.023-side*.18,U,c*.86,6.,.0,.0,f+.03)
		quad(k,k+1,k+2,k+3)

func herbs(poppy:bool,detail:int)->ArrayMesh:
	for j in (3 if poppy else 5):
		var a:=j*2.4
		var p:Vector3=at(a)*randf2(.061,.244)+U*randf2(.223,.545)
		var f:=(at(a)*.69+U*1.19+Z*.58).normalized()
		var side:=f.cross(Z).normalized()
		var r:=randf2(.034,.057) if poppy else randf2(.027,.051)
		pipe(-U*.075,p,.0035,Color("809449"),3)
		if detail==0:
			# Paired lanceolate leaves clasping the base of each flower stalk.
			for m in 3:
				var arm:=at(a+2.399*m)
				var edge:=at(a+2.399*m+1.571)*.011
				var petiole:=(-U*.075).lerp(p,.34+.137*m)
				var joint:=petiole+arm*.055+U*.054
				var tip_at:=joint+arm*.057+U*(.012+.034*cos(a*3.+m))
				var col:=Color("617c3d").lerp(Color("b5b952"),.28*m)
				var b:=emit(petiole,U,col*.57,0.)
				emit(joint-edge,U-arm*.21,col*.85,0.)
				emit(tip_at,U+arm*.46,col,0.)
				emit(joint+edge,U-arm*.2,col*.67,0.)
				quad(b,b+1,b+2,b+3)
		var c:=Color("ef2b1a").lerp(Color("ff7331"),.27*j) if poppy else Color("fff6dc")
		var n:=6 if poppy else 10
		if detail>0:
			disk(p,r,f,side,6,c,7.)
			continue
		# Rounded ray florets and staggered, overlapping poppy cups.
		for i in n:
			var d:=side.rotated(f,TAU*i/n)
			var h:=f.cross(d)*r*(.635 if poppy else .218)
			var opening:=randf2(.43,1.0) if poppy else .13+.23*sin(i*4.+a)
			var root:=p+d*r*.083
			var mid:=p+d*.58*r+f*r*(opening*.42)
			var outer:=p+d*(.9+.056*cos(i*1.73))*r+f*r*opening
			var tip:=outer+d*.122*r+f*r*.045
			var k:=emit(root,f,c*(.32 if poppy else .84),5.,.5,.0)
			emit(mid+h,f-h*8.,c*.94,5.,1.,.5)
			emit(outer+h*.67,f-h*12.-d*opening,c,5.,1.,.9)
			emit(tip,f-d*opening,c,5.,.5,1.)
			emit(outer-h*.67,f+h*12.-d*opening,c,5.,.0,.9)
			emit(mid-h,f+h*8.,c*.95,5.,.0,.5)
			tri(k,k+1,k+5)
			quad(k+1,k+2,k+4,k+5)
			tri(k+2,k+3,k+4)
		disk(p+f*r*(.198 if poppy else .072),r*.345,f,side,10,Color("442633") if poppy else Color("ffb616"),4.)
	if detail==0 and not poppy:
		grain_stem(.35,.41)
		grain_stem(2.37,.47)
	return finish()

func turf(detail:int)->ArrayMesh:
	for j in (14 if detail==0 else 7):
		var a:=j*2.4
		var d:=at(a)
		var w:=at(a+1.27)*randf2(.008,.017)
		var base:=d*randf2(.021,.142)-U*.052
		var top:=base+d*randf2(.032,.158)+U*randf2(.21,.435)+R*.038
		var c:=Color("749949").lerp(Color("c6bf67"),rng.randf())
		var k:=emit(base-w,U,Color("254137"),6.)
		emit(base+w,U,Color("424c23"),6.,1.)
		emit(top,U+.65*d,c,6.,.5,1.,1.)
		if detail:
			tri(k,k+1,k+2)
		else:
			var mid:=base.lerp(top,.56)-d*.043+U*.036
			emit(mid-w*.73,U+.62*d,c*.74,6.,0.,.5,.54)
			emit(mid+w*.58,U+.83*d,c*.87,6.,1.,.5,.54)
			quad(k,k+1,k+4,k+3)
			tri(k+3,k+4,k+2)
	if detail==0:under_turf()
	return finish()

# A short second cohort breaks up bare soil at the feet of the taller
# blades. No new draws or hash work in the fragment shader.
func under_turf():
	for j in 13:
		var a:=j*2.402
		var d:=at(a)
		var w:=at(a+1.47)*(.014+.007*sin(6.84*j))
		var base:=d*(.072+.064*cos(j*3.72))-U*.037
		var mid:=base+d*.033+U*(.074+.038*sin(1.15*j))
		var top:=mid+d*(.056+.057*cos(7.706*j))+U*(.071+.044*cos(9.*j))
		var c:=Color("547135").lerp(Color("a1a952"),.53+.43*cos(j*1.173))
		var k:=emit(base-w,U,Color("354325"),6.)
		emit(base+w,U,Color("3d4729"),6.,1.)
		emit(top,U+d*.57,c,6.,.5,1.,1.)
		emit(mid-w*.76,U+d*.31,c*.72,6.,0.,.47,.34)
		emit(mid+w*.77,U+d*.58,c*.87,6.,1.,.47,.34)
		quad(k,k+1,k+4,k+3)
		tri(k+3,k+4,k+2)

# One immutable MultiMesh per type and 8 m station. Swapping its shared mesh
# never changes the root transforms, orientations or wind phase.
func patch(parts:Array,kind:int,p:Vector3,angle:float,w:float,h:float):
	var b:=Basis(U,angle).scaled_local(Vector3(w,h,w))
	parts[kind].append(Transform3D(b,p))

# Change patch vigour after the seed pass to keep the macro photo site,
# shadows, and both road forks registered to the original survey.
func refine(kind:int,tr:Transform3D,seed4:Color):
	var p:=tr.origin
	var x:=p.x
	var s:=-p.z
	var l:float=x-track.center_x(s)
	var d:=absf(absf(l)-track.widening(s))
	if track.post_way and d>2.15 and absf(l)<10.8:
		for spot27 in preload("res://postal_survey.gd").BAYS:
			if spot27.x>s+3.0:break
			if absf(s-spot27.x)<2.55 and signf(l)==signf(spot27.y) and absf(l)>absf(spot27.y)+.65 and absf(l)<absf(spot27.y)+4.4:return null
		var turn27:=preload("res://postal_survey.gd").arm(s,l)
		if turn27>.01 and absf(l)<turn27+1.87:
			if kind%4==0 or absf(l)<turn27+1.44:return null
			tr.basis=tr.basis.scaled_local(Vector3(.65,.44,.65))
	var light:=.41*sin(.73*s+.39*x)+.31*cos(.51*x-.38*s)+.28*sin(1.77*x+1.19*s)
	var mound:=.42*sin(.52*x-.22*s)+.36*cos(.716*x+.243*s)+.22*sin(.61*s-1.14*x)
	var u:=seed4.r
	var v:=seed4.b
	if kind%4==0:
		var keep:float=1.-smoothstep(.61,2.85,Vector2(s-27.04,l-3.15).length())
		var dune:=smoothstep(3.5,10.9,d)
		var small:float=1.-smoothstep(.18,.49,u+.18*light)
		var back:float=smoothstep(.75,.95,v)
		var turn:float=(1.-keep)*(.69*light+.51*mound+1.59*back*signf(l)+.71*(u-.5))
		var stretch:=.978+.21*light+.237*mound-.291*small+.056*dune
		var scale:=.967+.09*light+.159*mound-.239*small-.078*dune
		var split:=smoothstep(-.659,-.185,mound+.34*light+.28*u)
		if split<.17 and keep<.11:return null
		var vigor:float=(.49+.51*split)
		var width:=lerpf(clampf(scale*vigor,.44,1.23),1.,keep)
		var height:=lerpf(clampf(stretch*vigor,.41,1.34),1.,keep)
		# A loose foreground lip leaves a sight line into the field from the road.
		height*=1.-.263*(1.-keep)*(1.-smoothstep(3.05,3.85,d))*(1.-smoothstep(.22,.93,v))
		tr.basis=tr.basis.rotated(U,turn).scaled_local(Vector3(width,height,width))
	elif kind==1:
		var gap:=smoothstep(2.2,2.93,d+.21*light+.16*mound)
		if d<2.46 and u<.25-.225*light:return null
		var size:float=(.71+.45*gap)*(.94+.361*light+.23*mound)
		tr.basis=tr.basis.scaled_local(Vector3(1.04,size,1.04))
	else:
		if v<.116-.29*light-.165*mound:return null
		var size:float=(1.054+.17*u+.189*light+.187*mound)
		tr.basis=tr.basis.scaled_local(Vector3(size,size*(1.+.36*(v-.5)),size))
	return tr

# Stamp real root positions once after the route's clearings and thinning.
# 25 cm texels cover the full route. Mips give soft crowns without drawing
# an extra pass for ground-cover shadows or evaluating density per frame.
var cover:Image
var pads:Array[Image]=[]
func prepare_roots():
	cover=Image.create(384,2944,false,Image.FORMAT_RGBA8)
	cover.fill(Color.BLACK)
	for size in [5,3]:
		var pad=Image.create(size,size,false,Image.FORMAT_RGBA8)
		var r:float=size*.5
		for y in size:
			for x in size:
				var d:=Vector2(x+.5-r,y+.5-r).length()/r
				var f:float=1.-smoothstep(.0,1.,d)
				pad.set_pixel(x,y,Color(1.,1.,1.,f*(.85 if size==5 else .32)))
		pads.append(pad)

func root_at(p:Vector3,kind:int):
	var pad:=pads[0 if kind%4==0 else 1]
	var edge:=pad.get_width()
	var offset:=Vector2i(floori(192.+4.*p.x),floori(96.-4.*p.z))-Vector2i.ONE*(edge>>1)
	cover.blend_rect(pad,Rect2i(0,0,edge,edge),offset)

func install(parts:Array,s:float):
	var nodes=[]
	var outer:=[]
	for kind in 5:
		var list:Array=parts[kind]
		if list.is_empty() and (kind!=4 or outer.is_empty()):
			nodes.append(null)
			continue
		var node:=MultiMeshInstance3D.new()
		var mm:=MultiMesh.new()
		mm.transform_format=MultiMesh.TRANSFORM_3D
		mm.use_custom_data=true
		mm.mesh=models[kind%4][2 if kind%4==0 else 1]
		var bunch:Array=outer if kind==4 else []
		for plant in list:
			var colors:=Color(rng.randf(),rng.randf(),rng.randf(),rng.randf())
			var next=refine(kind,plant,colors)
			if next!=null:
				if kind%4==0 or kind==1:root_at(plant.origin,kind)
				# Retain the survey order for the deterministic wind phases, but
				# only give the inner rows the expensive pollen and folded petals.
				if kind==0:
					var depth:float=-plant.origin.z
					var offset:float=absf(plant.origin.x-track.center_x(depth))-track.widening(depth)
					if offset>6.37+.43*colors.b:
						outer.append([next,colors])
						continue
				bunch.append([next,colors])
				if kind==1 and colors.r<.269:
					var low:Transform3D=next
					low.basis=low.basis.rotated(U,2.399).scaled_local(Vector3(1.,.69,.87))
					low.origin+=Vector3(.113,-.016,.103)
					bunch.append([low,Color(colors.g,colors.a,colors.r,colors.b)])
		if bunch.is_empty():
			nodes.append(null)
			continue
		mm.instance_count=bunch.size()
		for j in bunch.size():
			mm.set_instance_transform(j,bunch[j][0])
			mm.set_instance_custom_data(j,bunch[j][1])
		node.layers=4
		node.multimesh=mm
		node.visible=false
		node.extra_cull_margin=.62
		node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(node)
		nodes.append(node)
	if nodes[0]:
		# A separate simplified caster avoids resubmitting all the individual
		# florets for the directional-light cascades.
		var proxy:=MultiMeshInstance3D.new()
		var casting:=MultiMesh.new()
		casting.transform_format=MultiMesh.TRANSFORM_3D
		casting.use_custom_data=true
		casting.mesh=models[0][1]
		casting.instance_count=nodes[0].multimesh.instance_count
		if DisplayServer.get_name()!="headless":casting.buffer=nodes[0].multimesh.buffer
		proxy.multimesh=casting
		proxy.visible=false
		proxy.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
		add_child(proxy)
		nodes.append(proxy)
	else:nodes.append(null)
	chunks.append([s,nodes,-2])

func sow(start:float):
	var parts:=[[],[],[],[],[]]
	for side in [-1.,1.]:
		for j in 15:
			var s:=start+(j+rng.randf())*8./15.
			var field:=false
			for pair in BANDS:
				if s>=pair.x and s<pair.y:
					field=true
					break
			var grove:=sin(.269*s+side)+.58*cos(.74*s+side*2.)>.92
			if not field and not grove:continue
			var edge:=3.09+.15*sin(s*.72+side)+.27*(1.+cos(s*.34))
			var sweep:=.34*sin(.53*s+.42*side)
			for row in (22 if field else 5):
				var d:=edge+.535*row+randf2(-.196,.196)
				var k:=s+randf2(-.206,.206)
				var l:float=(track.widening(k)+clampf(d,2.96,14.99))*side
				if k< -15. or k>700. or not track.plantable(k,l):continue
				var mass:=.46+.23*sin(k*.69+l*.78)+.22*cos(k*.42-l*.56)+.09*sin(.22*k-1.82*l)
				if rng.randf()<.075+.77*(1.-smoothstep(.0,.41,mass)):continue
				var p:Vector3=track.bank(k,l)
				var radial:=randf2(.83,1.126)+.032*mass
				var h:=randf2(.70,1.143)+.196*(mass-.4)
				if row==0 or not field:h*=.85
				var yaw:float=sweep-side*randf2(.21,.79)+randf2(-.58,.58)
				if rng.randf()<.146:yaw+=1.42*side
				patch(parts,0 if d<7.8 else 4,p,yaw,radial,h)
		# Finer marguerites and low seed grasses can reach the road's ragged
		# shoulder. On the fork the same strip also follows the inner bank.
		for j in 39:
			var s:=start+(j+rng.randf())*8./39.
			var off:float=track.widening(s)
			for row in (14 if off>4. else 11):
				var inner:=row>=11
				var d:=2.23+((row-11 if inner else row)+rng.randf())*.241
				var k:=s+randf2(-.113,.113)
				var l:float=side*(off+(-d if inner else d))
				if k< -15. or k>700. or not track.plantable(k,l):continue
				var lush:=.46+.26*cos(k*.94+l*1.72)+.16*sin(k*1.94-l*1.2)+.12*sin(3.3*k+.7*l)
				if rng.randf()>.57+lush*.65-.28*smoothstep(3.72,4.73,d):continue
				var p:Vector3=track.bank(k,l)
				var h:=(.63+lush*.71)*randf2(.77,1.34)*lerpf(.38,1.,smoothstep(2.23,2.92,d))
				patch(parts,1,p,rng.randf()*TAU,randf2(.79,1.35),h)
				if d<2.51 or d>4.48:continue
				var bloom:=sin(k*.73+2.*side)+.65*cos(1.65*k+l*2.)
				if rng.randf()<.068+lush*.29:
					var red:=bloom>.61
					patch(parts,3 if red else 2,p,rng.randf()*TAU,randf2(.76,1.17),h*randf2(.85,1.21))
	install(parts,start+4.)

func build(road):
	track=road
	rng.seed=392831
	shared.shader=SHADER
	models=[[sunflower(0),sunflower(1),sunflower(2)],[turf(0),turf(1)],[herbs(false,0),herbs(false,1)],[herbs(true,0),herbs(true,1)]]
	var planted_seed:int=rng.state
	models[0].append(sunflower(3))
	rng.state=planted_seed
	prepare_roots()
	for start in range(-16,700,8):sow(start)
	var shore=get_parent().get("shore") if get_parent() else null
	if shore and shore.has_method("shore_roots"):
		for p in shore.shore_roots():root_at(p,0)
	var place=get_parent().get("place") if get_parent() else null
	if place and place.get("land"):
		cover.convert(Image.FORMAT_R8)
		cover.generate_mipmaps()
		place.land.set_shader_parameter("root_cover",ImageTexture.create_from_image(cover))
	cover=null
	pads.clear()
	update_field(0.,0.,0.)

func update_field(s:float,l:float,dt:float):
	clock+=dt
	shared.set_shader_parameter("elapsed",clock)
	var center:Vector3=track.point(s,l)
	shared.set_shader_parameter("station",s)
	shared.set_shader_parameter("bike",center)
	if absf(s-last_s)<.5:return
	last_s=s
	for block in chunks:
		var distance:=absf(s-block[0])
		var stage:=0 if distance<11.8 else 1 if distance<22. else 2 if distance<41. else 3 if distance<67. else 4 if distance<126. else 5
		if stage==block[2]:continue
		block[2]=stage
		if block[1][5]:block[1][5].visible=stage<=1
		for kind in 5:
			var plant:MultiMeshInstance3D=block[1][kind]
			if not plant:continue
			plant.visible=stage<(5 if kind%4==0 else 3)
			if not plant.visible:continue
			var detail:=0 if stage==0 else 1
			if kind==0 and stage==1:detail=3
			if kind==4:detail=1
			if kind%4==0 and stage>=3:detail=2
			plant.multimesh.mesh=models[kind%4][detail]
			plant.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED if kind==4 and stage<=1 else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
