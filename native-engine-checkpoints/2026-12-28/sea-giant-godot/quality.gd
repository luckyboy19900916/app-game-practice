extends RefCounted
## Opt-in, per-viewport presets. No global/driver setting changes.
## 0: native rendering, 4x MSAA. 1/2: explicit lower-cost modes.
## Positional shadow atlas only; directional shadows and light objects are untouched.

const HIGH: int = 0
const BALANCED: int = 1
const FAST: int = 2


static func apply(viewport: Viewport, level: int) -> void:
	if not is_instance_valid(viewport) or DisplayServer.get_name() == "headless":
		return
	# Bilinear upscaling is a predictable baseline and does not add temporal artifacts.
	viewport.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	match clampi(level, HIGH, FAST):
		HIGH:
			viewport.msaa_3d = Viewport.MSAA_4X
			viewport.scaling_3d_scale = 1.0
			viewport.positional_shadow_atlas_size = 4096
		BALANCED:
			viewport.msaa_3d = Viewport.MSAA_2X
			viewport.scaling_3d_scale = 0.9
			viewport.positional_shadow_atlas_size = 2048
		FAST:
			viewport.msaa_3d = Viewport.MSAA_DISABLED
			viewport.scaling_3d_scale = 0.8
			viewport.positional_shadow_atlas_size = 1024


static func label(level: int) -> String:
	match clampi(level, HIGH, FAST):
		HIGH:
			return "精美"
		BALANCED:
			return "均衡"
		_:
			return "流畅"


## Sample outside the hot path (e.g. every 0.5 s).
## TIME_FPS updates slowly; process_ms is the engine monitor, not GPU or present latency.
## The counters span rendering work across viewports including additional render passes.
## A blank/headless/non-rendering frame is not a valid graphics benchmark for this scene.
static func sample() -> Dictionary:
	var backend: String = DisplayServer.get_name()
	if backend == "headless":
		return {
			"fps": null,
			"process_ms": null,
			"physics_ms": null,
			"draw_calls": null,
			"objects": null,
			"primitives": null,
			"valid": false,
			"render_valid": false,
			"backend": backend,
			"note": "Headless: graphics benchmark unavailable."
		}

	var fps: float = Performance.get_monitor(Performance.TIME_FPS)
	var process_ms: float = Performance.get_monitor(Performance.TIME_PROCESS) * 1000.0
	var physics_ms: float = Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS) * 1000.0
	var draws: int = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
	var objects: int = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_OBJECTS_IN_FRAME)
	var primitives: int = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
	var render_valid: bool = draws > 0 and (objects > 0 or primitives > 0)
	var valid: bool = render_valid and fps > 0.0 and process_ms > 0.0
	return {
		"fps": fps if fps > 0.0 else null,
		"process_ms": process_ms if process_ms > 0.0 else null,
		"physics_ms": physics_ms if physics_ms > 0.0 else null,
		"draw_calls": draws if render_valid else null,
		"objects": objects if render_valid else null,
		"primitives": primitives if render_valid else null,
		"valid": valid,
		"render_valid": render_valid,
		"backend": backend,
		"note": "Engine counters; not a direct GPU latency measurement." if valid else "Frame data unavailable or warming up."
	}