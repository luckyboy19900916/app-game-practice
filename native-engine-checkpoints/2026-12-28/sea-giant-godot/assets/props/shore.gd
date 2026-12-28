extends RefCounted
## Practical harbor markers deliberately lower in contrast than the hero's heart.
const F=preload("res://assets/props/forms.gd")

static func beacon(tower:Node3D)->Node3D:
	var slate:=F.paint("3D464A",.85)
	var wick:=F.glow("D0AE7A",.46)
	var lime:=F.paint("9B9A89",.90)
	var oxide:=F.paint("9A5946",.78)
	var iron:=F.paint("43575A",.66,.24)
	var dark:=F.paint("38474C",.87)
	var foundation:=F.paint("68716D",.87)
	var bank := []
	for level in [Vector3(-.20,1.97,1.51),Vector3(.15,1.81,1.46),Vector3(.46,1.53,1.15),Vector3(.61,1.04,.92),Vector3(.64,.03,.03)]:
		var r:=PackedVector3Array()
		for i in range(30):
			var a:=TAU*i/30.
			var f:=1.+.12*sin(a*3.+.6)+.054*cos(a*5.-.3)
			r.push_back(Vector3(sin(a)*f*level.y,level.x+(level.y*.078)*(sin(a*5.+level.y*.5)+.6*sin(2.*a)),cos(a)*f*level.z))
		bank.append(r)
	F.mesh_grid(tower,"SchistHeadland",bank,slate)
	F.silhouette(tower,"StairPlinth",[Vector4(.46,.72,.72,0),Vector4(.58,.71,.71,0),Vector4(.63,.65,.65,0),Vector4(.77,.64,.64,0)],foundation)
	# Adjacent, flush courses: no overlapping cylinders or z-fighting at distance.
	for belt in [[.74,1.28,.64,.588,lime],[1.28,1.76,.588,.552,oxide],[1.76,2.63,.552,.486,lime],[2.63,3.10,.486,.455,oxide],[3.10,3.93,.455,.416,lime],[3.93,4.04,.417,.491,foundation],[4.044,4.09,.493,.604,foundation],[4.09,4.16,.605,.645,iron]]:
		F.silhouette(tower,"MasonryBelt",[Vector4(belt[0],belt[2],belt[2],0),Vector4(belt[1],belt[3],belt[3],0)],belt[4],32)
	for i in range(3):
		var y:=1.04+.92*i
		var radius:=lerpf(.61,.45,float(i)/3.)
		var a:float=.28+.59*i
		var p:=Vector3(radius*sin(a),y,radius*cos(a))
		var niche:=F.ellipse(tower,"InsetLouver",p,Vector3(.152,.283,.048),dark)
		niche.rotation.y=a
	F.silhouette(tower,"GalleryFloor",[Vector4(4.14,.618,.618,0),Vector4(4.19,.662,.662,0),Vector4(4.22,.634,.634,0),Vector4(4.225,.028,.028,0)],iron,32)
	for i in range(12):
		var a:=TAU*i/12.
		var p:=Vector3(sin(a)*.618,4.20,cos(a)*.618)
		F.sweep(tower,"GalleryPost",[p,p+Vector3.UP*.255],[.013,.012],iron,7)
	var rail:Array=[]; var widths:Array=[]
	for i in range(33):
		var a:=TAU*i/32.0
		rail.append(Vector3(sin(a)*.623,4.45,cos(a)*.623));widths.append(.019)
	F.sweep(tower,"LanternBalcony",rail,widths,iron,7)
	F.silhouette(tower,"LanternWindow",[Vector4(4.210,.345,.345,0),Vector4(4.268,.390,.390,0),Vector4(4.684,.375,.375,0),Vector4(4.71,.332,.332,0)],wick,12)
	for i in range(8):
		var a:=TAU*i/8.
		var p:=Vector3(sin(a)*.383,4.235,cos(a)*.383)
		F.sweep(tower,"LanternFrame",[p,p+Vector3.UP*.47],[.020,.018],iron,8)
	F.silhouette(tower,"FoldedCopperRoof",[Vector4(4.68,.389,.389,0),Vector4(4.74,.52,.52,0),Vector4(4.79,.52,.52,0),Vector4(4.95,.241,.241,0),Vector4(5.079,.055,.055,0),Vector4(5.13,.022,.022,0)],iron,16)
	F.sweep(tower,"Finial",[Vector3(0,5.085,0),Vector3(0,5.251,0),Vector3(0,5.30,0)],[.021,.015,.003],oxide,9)
	var pivot:=F.pivot(tower,"RevolvingPrism",Vector3(0,4.49,0))
	var l:=OmniLight3D.new(); pivot.add_child(l)
	l.light_energy=.86; l.light_color=Color("F7CB88");l.omni_range=4.2;l.shadow_enabled=false
	return pivot

static func wrack(d:Node3D, id:int, length_v:float, bark:Material, hemp:Material)->void:
	# A splintered piece is tapered and bowed; another is a sand-worn branch.
	var length:=length_v*(.77+.03*(id%3))
	var path:Array=[]; var widths:Array=[]
	for j in range(7):
		var t:=float(j)/6.
		path.append(Vector3(.11*sin(3.4*t+.7*id),.009+.045*sin(PI*t+.41*id),length*(t-.52)))
		widths.append(lerpf(.105,.032,t)*(.76+.21*sin(PI*t)))
	F.sweep(d,"TaperedTimber",path,widths,bark,8)
	if id%2==0:
		var q:Vector3=path[3]
		F.sweep(d,"SaltSplit",[q,q+Vector3(.094,.026,.17),q+Vector3(.177,.087,.34),q+Vector3(.235,.077,.50)],[.043,.035,.021,.004],bark,7)
	else:
		var q:Vector3=path[1]
		F.sweep(d,"CoirTag",[q+Vector3(-.08,.04,0),q+Vector3(.007,.11,.01),q+Vector3(.074,.006,.026),q+Vector3(.046,-.049,.092)],[.012,.011,.012,.006],hemp,7)

