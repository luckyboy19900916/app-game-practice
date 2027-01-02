extends RefCounted
## R personal afternoon portrait: the player's genuine left-black solution.
## These five visual offsets are measured from that same solution's shifted
## logical homes, never from the canonical right-black arrangement.
## Grid ownership, picking, placement and masks remain with Motion.
## Adopt these non-crossing static endpoints only on the covered destination
## page. No independent slide path: the existing Cast owns local soft rest.
## Reduced motion receives the same composition and exact same root endpoints.
const LEFT_OFFSETS: Array[Vector3] = [
	Vector3(-.45, 0., .70),     # black: outer left arc, heel toward white
	Vector3(-.325, 0., -.525),  # calico: near right shoulder
	Vector3(-.275, 0., .15),    # white: rounded lower center
	Vector3(-.485, 0., .39),    # tabby: neighbor of calico, not mirrored
	Vector3(-.75, 0., -.46),    # kitten: right edge, looking inward at white
]
const LEFT_YAW_DEG: Array[float] = [24., 28., -32., 24., 95.]

static func own_left_pose(i: int, _page_elapsed: float, _reduced: bool) -> Dictionary:
	if i < 0 or i >= LEFT_OFFSETS.size():
		return {"offset": Vector3.ZERO, "yaw": 0.0}
	return {"offset": LEFT_OFFSETS[i], "yaw": deg_to_rad(LEFT_YAW_DEG[i])}
