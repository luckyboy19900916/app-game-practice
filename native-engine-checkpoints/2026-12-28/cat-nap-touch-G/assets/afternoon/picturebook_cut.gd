extends RefCounted
## Isolated alternative, not selected by the game. Absolute seconds after the
## player's voluntary follow action. The rendering owner must present a fully
## covered source frame before swapping branches (headless checks may emulate
## the draw acknowledgement). No automatic selection, no held input changes.
const DURATION:=.73
const SOURCE_COVERED:=.25
const TARGET_REVEAL:=.35
static func envelope(t:float,reduced:bool,coverage_draw_ack:bool)->Dictionary:
	if reduced:return {"cover":0.,"branch":1,"allow_swap":true,"settle":1.,"requires_full_cover":false}
	if t<SOURCE_COVERED:
		return {"cover":smoothstep(.018,SOURCE_COVERED,t),"branch":0,"allow_swap":false,"settle":0.,"requires_full_cover":false}
	if not coverage_draw_ack:
		return {"cover":1.,"branch":0,"allow_swap":false,"settle":0.,"requires_full_cover":true}
	return {"cover":1.-smoothstep(TARGET_REVEAL,DURATION,t),"branch":1,"allow_swap":true,"settle":smoothstep(.48,1.05,t),"requires_full_cover":false}
## A very small approach from outside the final pair towards the previously
## validated endpoint. Never goes beyond the final pair or moves the logic.
static func approach(i:int,t:float,reduced:bool)->Vector3:
	if reduced:return Vector3.ZERO
	var v:=[Vector3(.057,0.,.011),Vector3(.035,0.,-.009),Vector3.ZERO,Vector3(-.055,0.,.014),Vector3(-.047,0.,-.009)]
	var starts:=[.68,.68,0.,.50,.47];var stops:=[1.08,1.08,0.,.90,.89]
	if i<0 or i>=5 or i==2:return Vector3.ZERO
	return Vector3(v[i])*(1.-smoothstep(float(starts[i]),float(stops[i]),t))
