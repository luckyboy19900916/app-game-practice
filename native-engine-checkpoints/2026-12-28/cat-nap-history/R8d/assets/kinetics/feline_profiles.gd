extends RefCounted
## R8 immutable R04 authored geometry and R8 board registration. No source
## mesh modifications, no old R5c shape inference, no engine/game writes.
const IDS:=["black","calico","snow","tabby","kit"]
const GRID:=Vector2(-2.,-2.9)
const SHA={
	"black":"a2806e57393381be6e06f23ff091848520717787578068eda8e3424968ded73f",
	"calico":"a7d2961d600ef17509e1bc20daad17c8faa4a82f14176f1a15b1d5a00727c7fc",
	"snow":"f1d96af0bf798a10e07b664aff5d023b75eba85d1039b77566c2869828350372",
	"tabby":"efdad29f05940add55e7956a6cdeed559be5ceadee8fdffef7f7fe89374fb059",
	"kit":"1f89f15e734319d854c976e75d5825a5e358addc268ddbbeffb83f57aee75efc"}
const SHAPES={
	"black":[Vector2i(0,0),Vector2i(0,1),Vector2i(0,2),Vector2i(0,3)],
	"calico":[Vector2i(1,0),Vector2i(0,1),Vector2i(1,1),Vector2i(1,2)],
	"snow":[Vector2i(0,0),Vector2i(1,0),Vector2i(0,1),Vector2i(1,1)],
	"tabby":[Vector2i(0,0),Vector2i(1,0),Vector2i(0,1)],
	"kit":[Vector2i(0,0)]}
const HOMES={"black":Vector2i(3,0),"calico":Vector2i(1,0),"snow":Vector2i(0,2),"tabby":Vector2i(0,0),"kit":Vector2i(2,3)}
const OFFSETS={"black":Vector2(.5,2.),"calico":Vector2(1.5,1.5),"snow":Vector2(1.,1.),"tabby":Vector2(1.,1.),"kit":Vector2(.5,.5)}
const REG_OFF={"black":Vector3(.025,0.,0.),"calico":Vector3.ZERO,"snow":Vector3.ZERO,"tabby":Vector3(-.07,-.0013055466,-.21),"kit":Vector3.ZERO}
const REG_YAW={"black":0.,"calico":0.,"snow":0.,"tabby":PI*1.5,"kit":0.}
const TRUNKS={"black":"continuous soft belly and shoulder contour","calico":"calico long rounded shoulder loin hips","snow":"snow diagonal crescent sleeping torso","tabby":"curled tabby soft l-shaped ribcage","kit":"kit small rounded chest belly rump"}
const SKULLS={"black":"rounded broad feline head","calico":"broad rounded feline skull","snow":"broad rounded feline skull","tabby":"rounded broad feline head","kit":"broad rounded feline skull"}
const TAILS={"black":"tapered curled soft tail","calico":"calico curled tail from hip","snow":"snow lazy side curling tail","tabby":"continuous softly curled tabby tail","kit":"kit rooted gently tapering curl tail"}
## Author source paths, actual R04 generator control sections converted to
## GLTF Y-up convention. Main path head -> hip; branch shoulder -> wrist.
const MAIN={
	"black":[Vector3(-.015,.40,-1.01),Vector3(-.02,.36,-.91),Vector3(-.02,.36,-.84),Vector3(-.015,.335,-.67),
		Vector3(-.033,.335,-.47),Vector3(.018,.325,-.26),Vector3(.10,.30,-.04),Vector3(.09,.282,.20),Vector3(.055,.285,.43),Vector3(-.025,.305,.66),Vector3(-.08,.31,.86),Vector3(-.10,.29,1.00),Vector3(-.08,.23,1.10)],
	"calico":[Vector3(-.003,.393,-1.016),Vector3(.005,.345,-.79),Vector3(.013,.334,-.65),Vector3(-.018,.31,-.43),
		Vector3(-.125,.298,-.18),Vector3(-.174,.285,.09),Vector3(-.080,.286,.35),Vector3(.025,.29,.63),Vector3(.05,.245,.91),Vector3(.02,.19,1.10)],
	"snow":[Vector3(-.331,.385,-.447),Vector3(-.429,.350,-.29),Vector3(-.412,.349,-.235),Vector3(-.346,.321,-.090),
		Vector3(-.194,.304,.098),Vector3(.055,.309,.26),Vector3(.267,.303,.36),Vector3(.424,.267,.43),Vector3(.47,.225,.48)],
	"tabby":[Vector3(-.23,.39,-.62),Vector3(-.23,.37,-.57),Vector3(-.235,.355,-.49),Vector3(-.235,.345,-.365),Vector3(-.26,.32,-.215),
		Vector3(-.285,.30,-.025),Vector3(-.28,.29,.16),Vector3(-.205,.28,.34),Vector3(-.02,.285,.47),Vector3(.205,.29,.52),Vector3(.365,.27,.52),Vector3(.45,.24,.51)],
	"kit":[Vector3(-.012,.350,-.147),Vector3(-.028,.287,-.125),Vector3(-.035,.265,-.059),Vector3(-.026,.249,.049),
		Vector3(.008,.237,.168),Vector3(.022,.202,.276),Vector3(.012,.137,.322)]}
const TAIL={
	"black":[Vector3(-.09,.23,1.03),Vector3(.015,.16,1.27),Vector3(.205,.13,1.43),Vector3(.355,.11,1.375),Vector3(.402,.112,1.225),Vector3(.321,.12,1.20)],
	"calico":[Vector3(.020,.17,.95),Vector3(.08,.145,1.12),Vector3(.18,.135,1.285),Vector3(.075,.129,1.367),Vector3(-.104,.13,1.326),Vector3(-.159,.142,1.24),Vector3(-.105,.162,1.18)],
	"snow":[Vector3(.414,.19,.53),Vector3(.575,.17,.650),Vector3(.35,.15,.784),Vector3(.064,.165,.825),Vector3(-.217,.19,.737),Vector3(-.456,.214,.572),Vector3(-.554,.255,.388),Vector3(-.485,.289,.32)],
	"tabby":[Vector3(.259,.260,.469),Vector3(.397,.226,.407),Vector3(.608,.183,.30),Vector3(.739,.166,.139),Vector3(.656,.163,-.027),Vector3(.485,.164,-.045),Vector3(.428,.175,.065)],
	"kit":[Vector3(.165,.100,.233),Vector3(.272,.094,.297),Vector3(.352,.103,.228),Vector3(.366,.118,.142),Vector3(.322,.136,.068),Vector3(.265,.155,.044),Vector3(.240,.163,.089)]}
const TIP_RAD={"black":.024,"calico":.018,"snow":.022,"tabby":.023,"kit":.012}
const CALICO_ARM:=[Vector3(-.29,.288,-.31),Vector3(-.42,.30,-.19),Vector3(-.60,.318,-.055),Vector3(-.76,.374,-.084),Vector3(-.866,.423,-.19),Vector3(-.931,.445,-.245)]
const BRANCH_MESH:="calico short bent shoulder elbow foreleg"
const BRANCH_PAW:="calico reaching upturned left paw"
## Distinct plausible STARTING caps, not scores or final accepted parameters.
## Contact region multiplier lets the same approved .34C/.32R material
## formula work without collapsing a short kitten or making white a tube.
const DYNAMICS={
	"black":{"bend_cap_rad":.78,"sag_m":.44,"side_cap_m":.095,"contact_multiplier":1.,"tail_air_cap_m":.105,"tail_late_cap_m":.035,"character":"long shoulder-to-hip arc"},
	"calico":{"bend_cap_rad":.62,"sag_m":.34,"side_cap_m":.075,"contact_multiplier":.76,"tail_air_cap_m":.080,"tail_late_cap_m":.030,"arm_bend_rad":.34,"arm_lag_m":.12,"character":"curved trunk + separately supported left shoulder/elbow/wrist"},
	"snow":{"bend_cap_rad":.38,"sag_m":.205,"side_cap_m":.055,"contact_multiplier":.60,"tail_air_cap_m":.050,"tail_late_cap_m":.022,"character":"quiet crescent; keep cheek pillow intact"},
	"tabby":{"bend_cap_rad":.66,"sag_m":.35,"side_cap_m":.088,"contact_multiplier":.86,"tail_air_cap_m":.093,"tail_late_cap_m":.032,"character":"L natural curved hip and independent end"},
	"kit":{"bend_cap_rad":.20,"sag_m":.064,"side_cap_m":.028,"contact_multiplier":.34,"tail_air_cap_m":.023,"tail_late_cap_m":.012,"character":"short loaf; preserve large head, tiny palms and closed smile"}}
## Body-specific timing, actual incoming surface impact and existing
## physical XZ clipping. Black is byte-for-float baseline. One region
## response field, no root motion, no alternate hidden shape.
const RESPONSE={
	"black":{"air_rate":1.,"branch_rate":1.,"contact_freq":Vector3(12.,10.6,9.7),"contact_damping":Vector3(.31,.31,.31),"weight":Vector3(.58,.83,1.),"impact_gain":1.,"vertical_gain":1.,"tail_air_rate":10.,"tail_contact_rate":9.2,"tail_signal_decay":4.1,"tail_fade":Vector2(1.04,1.20)},
	"calico":{"air_rate":.95,"branch_rate":.82,"contact_freq":Vector3(13.3,10.5,8.8),"contact_damping":Vector3(.40,.33,.34),"weight":Vector3(.73,.94,.94),"impact_gain":1.,"vertical_gain":1.18,"branch_vertical_gain":1.10,"tail_air_rate":10.,"tail_contact_rate":9.0,"tail_signal_decay":4.1,"tail_fade":Vector2(1.04,1.20)},
	"snow":{"air_rate":.91,"branch_rate":1.,"contact_freq":Vector3(10.4,8.9,9.4),"contact_damping":Vector3(.48,.40,.50),"weight":Vector3(.78,1.,.78),"impact_gain":1.,"vertical_gain":1.28,"tail_air_rate":9.0,"tail_contact_rate":9.0,"tail_signal_decay":4.9,"tail_fade":Vector2(.95,1.16)},
	"tabby":{"air_rate":.96,"branch_rate":1.,"contact_freq":Vector3(13.0,10.4,8.6),"contact_damping":Vector3(.37,.32,.32),"weight":Vector3(.66,.88,1.),"impact_gain":1.,"vertical_gain":1.10,"tail_air_rate":9.1,"tail_contact_rate":8.2,"tail_signal_decay":4.0,"tail_fade":Vector2(1.04,1.20)},
	"kit":{"air_rate":1.18,"branch_rate":1.,"contact_freq":Vector3(16.1,14.8,13.4),"contact_damping":Vector3(.55,.45,.56),"weight":Vector3(.76,.99,.78),"impact_gain":1.05,"vertical_gain":1.20,"tail_air_rate":12.0,"tail_contact_rate":12.0,"tail_signal_decay":6.7,"tail_fade":Vector2(.73,.95)}}
## Explicit authored neighboring anatomy; prove actual surface crossings
## in QA, don't declare a guessed named neighbor is connected.
const PAW_PARENTS={
	"black":{"extended front paw":["long left forearm reaching out"],"relaxed folded front paw":["soft connecting folded forearm","bent right elbow"],"hind leg and back paw 1":["hind haunch 1"],"hind leg and back paw -1":["hind haunch -1"]},
	"calico":{"calico reaching upturned left paw":[BRANCH_MESH],"calico right forepaw over chest":["calico right curved upper foreleg","calico right shoulder"],"calico curled back foot 1":["calico supple lower hind leg 1","calico bent hind haunch 1"],"calico curled back foot -1":["calico supple lower hind leg -1","calico bent hind haunch -1"]},
	"snow":{"snow near paw pillow":["snow pillow side shoulder"],"snow folded far forepaw":["snow tucked opposite forearm"],"snow raised hind paw":["snow raised round haunch"],"snow low hind paw":["snow relaxed lower haunch"]},
	"tabby":{"cheek-support front paw":["tabby raised left forearm","other relaxed forearm"],"low resting forepaw":["other relaxed forearm","tabby raised left forearm"],"near hind paw":["tabby curved hind thigh 1","tabby curved hind thigh -1"],"far hind paw":["tabby curved hind thigh 1","tabby curved hind thigh -1"]},
	"kit":{"kit short front foot 1":["kit little bent shoulder 1"],"kit short front foot -1":["kit little bent shoulder -1"],"kit side visible hind foot 1":["kit small haunch 1"],"kit side visible hind foot -1":["kit small haunch -1"]}}
static func mask(kind:String)->int:
	var m:=0
	for c in SHAPES[kind]:
		var cell:Vector2i=HOMES[kind]+c
		m|=1<<(cell.y*4+cell.x)
	return m
static func logical_home(kind:String)->Vector3:
	var p:Vector2=GRID+Vector2(HOMES[kind])+OFFSETS[kind]
	return Vector3(p.x,.05,p.y)
static func visual_transform(kind:String,logical_pose:Transform3D)->Transform3D:
	return logical_pose*Transform3D(Basis(Vector3.UP,float(REG_YAW[kind])),REG_OFF[kind])
static func logical_transform(kind:String,visual_pose:Transform3D)->Transform3D:
	return visual_pose*Transform3D(Basis(Vector3.UP,float(REG_YAW[kind])),REG_OFF[kind]).affine_inverse()
static func registered_home(kind:String)->Transform3D:
	return visual_transform(kind,Transform3D(Basis.IDENTITY,logical_home(kind)))
static func source_asset_dir()->String:
	var d:=ProjectSettings.globalize_path("res://").trim_suffix("/")
	d=d.get_base_dir().get_base_dir().get_base_dir()
	return d.path_join("assets/r8-cats")
