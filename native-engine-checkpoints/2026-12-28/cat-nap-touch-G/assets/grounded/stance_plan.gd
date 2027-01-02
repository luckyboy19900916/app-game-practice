extends RefCounted
## World foot-lock schedule for the real two actor side-crawl. The authored
## model pad point is the actual original native vertex #35, relative to
## the logical cat root including measured registration. The rolled XZ
## projection is the agreed initial support estimate, never proof of contact.
## Cast owns true shoulder/forearm/paw morphology and exact world witness.
# B: a side-lying short nudge, with outward visible palm rather than
# a textbook upright gait. Real source contacts retain vertex 35.
const STANCES={
	0:[
		{"mesh":"Extended front paw Paw pad","limb":"front_left","rest":Vector3(-.374400973,.183199983,-.906278670),"near":Vector2(-.345,-.786),"reach":.23,"plant":.35,"leave":.39,"end":.51,"vertex":35},
		{"mesh":"Hind leg and back paw -1 Paw pad","limb":"hind_left","rest":Vector3(-.307935715,.018999998,1.063516021),"near":Vector2(-.25,1.064),"reach":.51,"plant":.548,"leave":.58,"end":.66,"vertex":35}],
	4:[
		{"mesh":"Kit side visible hind foot -1 Paw pad","limb":"hind_left","rest":Vector3(-.223755598,.088799994,.336977482),"near":Vector2(-.20,.337),"reach":.16,"plant":.30,"leave":.36,"end":.48,"vertex":35}]}

const ROLL={
	0:{"angle":35.,"rise0":.12,"rise1":.30,"fall0":.61,"fall1":.86},
	4:{"angle":46.,"rise0":.12,"rise1":.28,"fall0":.75,"fall1":.96}}
static func roll_at(i:int,p:float)->float:
	if not ROLL.has(i):return 0.
	var q:Dictionary=ROLL[i]
	return deg_to_rad(q.angle)*smoothstep(q.rise0,q.rise1,p)*(1.-smoothstep(q.fall0,q.fall1,p))
static func envelope(s:Dictionary,p:float)->float:
	return smoothstep(s.reach,s.plant,p)*(1.-smoothstep(s.leave,s.end,p))
static func phase_at(s:Dictionary,p:float)->String:
	return "reach" if p<s.plant else "plant" if p<=s.leave else "follow"
static func phase_progress(s:Dictionary,p:float)->float:
	if p<s.plant:return clampf((p-s.reach)/(s.plant-s.reach),0.,1.)
	if p<=s.leave:return clampf((p-s.plant)/(s.leave-s.plant),0.,1.)
	return clampf((p-s.leave)/(s.end-s.leave),0.,1.)
static func active_stance(i:int,p:float)->int:
	if not STANCES.has(i):return -1
	var best:=-1;var strength:=0.
	for j in STANCES[i].size():
		var s:Dictionary=STANCES[i][j]
		if p>=float(s.reach) and p<=float(s.end):
			var q:=envelope(s,p)
			if q>strength:strength=q;best=j
	return best