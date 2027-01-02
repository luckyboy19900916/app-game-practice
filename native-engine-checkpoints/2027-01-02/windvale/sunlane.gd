extends RefCounted
# Road station goes towards -Z. Horizontal offset is measured from the
# survey line, so the same ground is shared by both forks and the shoreline.
const length := 680.0
const SPLIT := 253.0
const JOIN := 401.0
const WATER := 0.48
const PLOTS := [Vector3(78.,12.,6.5),Vector3(131.,-11.,5.7),Vector3(212.,-14.,7.),Vector3(454.,14.,7.),Vector3(493.,-12.,5.8),Vector3(633.,-15.,7.)]
const GATES := [39.,94.,149.,204.,242.,295.,347.,391.,437.,491.,549.,603.,653.]
const HAND := [-1.,1.,-1.,1.,-1.,1.,-1.,1.,1.,-1.,1.,-1.,1.]
var branch:=0
var post_way:=false
const Survey=preload("res://postal_survey.gd")
func center_x(s:float)->float:
	var cove=5.26*smoothstep(29.,62.,s)*(1.-smoothstep(62.,103.,s))
	return cove+8.77*sin((s-17.0)*.032)+3.49*cos(s*.057+.14)+10.13*sin(s*.0168+1.33)

func widening(s:float)->float:
	return 15.8*smoothstep(SPLIT,310.,s)*(1.-smoothstep(344.,JOIN,s))

func offset(s:float,arm:=0)->float:
	return float(branch if arm==0 else arm)*widening(s)

func deck(s:float)->float:
	var down:=1.-smoothstep(-25.0,83.,s)
	var long_hill:=smoothstep(185.,303.,s)*(1.-smoothstep(319.,434.,s))
	var high:=smoothstep(487.,550.,s)*(1.-smoothstep(559.,647.,s))
	return 2.61+1.31*down+5.5*long_hill+4.2*high+.56*sin(s*.079)+.84*sin(s*.034+.29)

func shelf(s:float,l:float)->float:
	return deck(s)+lerpf(2.85,-2.82,smoothstep(-maxf(.15,widening(s)*.5),maxf(.15,widening(s)*.5),l))*smoothstep(2.85,14.,widening(s))

func road_y(s:float,l:float)->float:
	var gap:=absf(absf(l)-widening(s))
	return shelf(s,l)-.041*minf(1.,gap*gap/6.5)+sin(s*.084)*.016*clampf(l-signf(l)*widening(s),-2.55,2.55)*smoothstep(0.,2.5,absf(l))

func point(s:float,l:float=0.0,arm:=0)->Vector3:
	var off:=offset(s,arm)+l
	return Vector3(center_x(s)+off,road_y(s,off),-s)

func forward(s:float,l:float=0.,arm:=0)->Vector3:
	return (point(s+.07,l,arm)-point(s-.07,l,arm)).normalized()

func curvature(s:float)->float:
	return (forward(s+.32).x-forward(s-.32).x)/.64

func pool(s:float,l:float)->float:
	var open:=widening(s)
	if open>5.0 and absf(l)<open:
		var d=3.06+.54*(1.+sin(s*.31+l*.24))
		return smoothstep(d,d+3.24+1.89*(1.+cos(s*.167+l*.284)),open-absf(l))*smoothstep(5.,9.,open)
	var shore:=3.48+.51*sin(.175*s)+.44*cos(.09*s)
	if l<0.:
		var first:=smoothstep(-9.,11.,s)*(1.-smoothstep(57.,82.,s))
		var last:=smoothstep(503.,544.,s)*(1.-smoothstep(566.,600.,s))
		return maxf(first,last)*smoothstep(shore,shore+4.6,-l)*(1.-smoothstep(48.,74.,-l))
	if l>0.:
		var first:=smoothstep(98.,139.,s)*(1.-smoothstep(209.,257.,s))
		var last:=smoothstep(466.,497.,s)*(1.-smoothstep(554.,611.,s))
		return maxf(first,last)*smoothstep(shore,shore+4.4,l)*(1.-smoothstep(57.,75.,l))
	return 0.

func bank(s:float,l:float)->Vector3:
	var delta:=absf(absf(l)-widening(s))
	var flat:=road_y(s,l)
	var t:=smoothstep(2.38,4.66,delta)
	var noise:=.115*sin(s*.79+l*.86)+.204*sin(s*.21-l*.57)+.077*sin(1.4*l-.43*s)
	var grass:=.077+noise*.52
	var hills:=smoothstep(4.,25.,delta)*(1.2+1.04*sin(.19*s+.35*l)+.6*cos(.29*l-.068*s))
	hills+=smoothstep(13.,68.,delta)*(11.5+5.6*sin(.069*s+.12*l)+3.52*cos(.028*s-.171*l))
	var edge:=0.
	if delta>2.3:
		if s>593. and absf(l)<29.:
			edge=smoothstep(593.,605.,s)*(1.-smoothstep(18.,29.,absf(l)))
		for pad in PLOTS:
			if absf(s-pad.x)>pad.z+3.:continue
			var dist:=Vector2(s-pad.x,l-pad.y).length()
			var k:=1.-smoothstep(pad.z,pad.z+2.68,dist)
			edge=maxf(edge,k)
			flat=lerpf(flat,deck(pad.x),k*t)
	var h:=flat+t*(grass*(1.-.74*edge)+hills*(1.-edge))
	var pm:=pool(s,l)
	if post_way:
		var q:=Survey.pad(s,l)
		if q>.0:
			h=lerpf(h,road_y(s,l)+.039*noise+.048,q)
			pm*=1.-q
	h=lerpf(h,-1.27+noise*.53,pm)
	return Vector3(center_x(s)+l,h,-s)

func plantable(s:float,l:float)->bool:
	if s< -21. or s>705.:return false
	var gap:=absf(absf(l)-widening(s))
	if gap<2.2 or pool(s,l)>.15:return false
	if gap>2.91 and absf(l)<18.5 and gap<14.71:
		if pool(s,11.*signf(l))>.59:return false
	if s>597. and absf(l)>4.85:return false
	for p in PLOTS:
		if absf(s-p.x)<p.z+1. and absf(l-p.y)<p.z+1.:return false
	if gap<3.25:
		for g in GATES:
			if absf(g-s)<1.48:return false
	return true
