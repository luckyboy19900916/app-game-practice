extends RefCounted
## L: distinct tactile language per original non-black sculpt.
## Main path t goes from actual head to hip. The calico's verified second
## path goes from attached shoulder to wrist, never a detached rigid paw.
## Angles are radians, rates rad/s, damping ratios, lengths m, times s.
## The primary rig owns the exact pin, support, floor and grid constraints:
## these profiles do not move a root, grow a paw, recolor a face, or change cells.
## There is deliberately NO black-cat profile; its verified K path is unchanged.

const BREEDS={
	"calico":{
		"pitch_front":.86,"pitch_rear":1.04,"curl_front":.19,"curl_rear":.29,
		"drag_front":.94,"drag_rear":1.06,"leverage_m":.42,
		"neck_rate":21.5,"hip_rate":11.2,"damping":.79,
		"flight_unfold_s":.23,"contact_unfold_s":.36,"contact_delay_s":.13,
		"branch_pitch":.70,"branch_drag":.84,"branch_curl":.16,"branch_rate":13.0,
		"air_clearance":.155
	},
	"snow":{
		"pitch_front":.43,"pitch_rear":.57,"curl_front":.10,"curl_rear":.12,
		"drag_front":.52,"drag_rear":.69,"leverage_m":.25,
		"neck_rate":25.0,"hip_rate":14.8,"damping":.88,
		"flight_unfold_s":.18,"contact_unfold_s":.25,"contact_delay_s":.065,
		"branch_pitch":0.,"branch_drag":0.,"branch_curl":0.,"branch_rate":0.,
		"air_clearance":.105
	},
	"tabby":{
		"pitch_front":.68,"pitch_rear":.91,"curl_front":.17,"curl_rear":.12,
		"drag_front":.80,"drag_rear":1.08,"leverage_m":.33,
		"neck_rate":22.2,"hip_rate":10.4,"damping":.82,
		"flight_unfold_s":.21,"contact_unfold_s":.33,"contact_delay_s":.12,
		"branch_pitch":0.,"branch_drag":0.,"branch_curl":0.,"branch_rate":0.,
		"air_clearance":.135
	},
	"kit":{
		"pitch_front":.23,"pitch_rear":.35,"curl_front":.055,"curl_rear":.075,
		"drag_front":.29,"drag_rear":.42,"leverage_m":.13,
		"neck_rate":29.0,"hip_rate":20.5,"damping":.94,
		"flight_unfold_s":.14,"contact_unfold_s":.18,"contact_delay_s":.045,
		"branch_pitch":0.,"branch_drag":0.,"branch_curl":0.,"branch_rate":0.,
		"air_clearance":.055
	}
}

static func profile(kind:String)->Dictionary:
	if not BREEDS.has(kind):return {}
	return BREEDS[kind].duplicate()

static func _zone(t:float,begin:float,full:float,hold:float,end:float)->float:
	return smoothstep(begin,full,t)*(1.-smoothstep(hold,end,t))

static func influence(kind:String,path_id:int,t:float,_pin_t:float)->Dictionary:
	# Local multipliers are unitless; the actual distance from the true
	# pin is calculated in the motion rig. No second pin falloff is added.
	t=clampf(t,0.,1.)
	if kind=="calico" and path_id==1:
		# A connected shoulder cap holds the main body's existing transform.
		# The flexible elbow bows first; the entire authored palm/toes then
		# follow as one small-weight connected end. Never stretch fingers.
		var elbow:=_zone(t,.04,.34,.68,.96)
		var rooted:=smoothstep(0.,.32,t)
		return {"pitch":.31+.78*elbow+.30*rooted,
			"drag":.20+.79*elbow+.39*rooted,
			"curl":.12+.53*elbow+.08*rooted}
	if path_id!=0:return {"pitch":1.,"drag":1.,"curl":1.}
	var head:=1.-smoothstep(.10,.27,t)
	if kind=="calico":
		# Broad reclining upper chest and head stay full; soft belly and
		# rear thigh carry the long unsupported weight rather than all
		# four limbs stretching as one rectangle.
		var belly:=_zone(t,.22,.43,.71,.97)
		var hip:=smoothstep(.58,.82,t)
		return {"pitch":.82-.34*head+.28*belly+.12*hip,
			"drag":.77-.29*head+.32*belly+.18*hip,
			"curl":.66-.32*head+.20*belly+.12*hip}
	if kind=="snow":
		# White cat is a broad pillow-like crescent. The tucked head and
		# folded cheek paw do not untwist; the central pad of the body
		# rocks. Keep the real wrapped tail root and outer silhouette.
		var pillow:=_zone(t,.19,.39,.60,.87)
		return {"pitch":.78-.35*head+.38*pillow,
			"drag":.72-.29*head+.41*pillow,
			"curl":.43-.19*head+.25*pillow}
	if kind=="tabby":
		# Preserve the natural L corner: the segment through the bend
		# is stiffer than the large rounded hip. Only the rear receives
		# the full delayed swing so the gray cat remains unmistakably L.
		var corner:=_zone(t,.29,.46,.62,.76)
		var rear:=smoothstep(.61,.90,t)
		return {"pitch":.83-.28*head-.24*corner+.38*rear,
			"drag":.82-.23*head-.28*corner+.47*rear,
			"curl":.51-.20*head-.11*corner+.24*rear}
	if kind=="kit":
		# One-cell kitten: preserve the oversized head and short toes.
		# A tiny compact middle / rump weight, not an elongated adult.
		var loaf:=_zone(t,.32,.54,.72,.94)
		var rump:=smoothstep(.67,.91,t)
		return {"pitch":.64-.33*head+.38*loaf+.14*rump,
			"drag":.60-.32*head+.36*loaf+.16*rump,
			"curl":.32-.16*head+.27*loaf}
	return {"pitch":1.,"drag":1.,"curl":1.}