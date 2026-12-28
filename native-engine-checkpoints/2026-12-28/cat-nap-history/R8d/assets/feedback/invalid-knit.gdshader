shader_type spatial;
render_mode unshaded, cull_back, depth_draw_never, shadows_disabled, fog_disabled;

// Original stitched chevrons: not a third-party image, screen decal or flash.
// The actor origin and orientation keep the weave on skinned/morphed geometry.
uniform mat4 coat_from_world;
uniform vec4 clay : source_color = vec4(0.56, 0.18, 0.22, 1.0);
uniform vec4 flax : source_color = vec4(1.0, 0.80, 0.48, 1.0);
uniform float veil : hint_range(0.0, 1.0) = 1.0;
varying vec3 garment;

void vertex() {
	garment = (coat_from_world * MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	// A soft herringbone ridge, stitched in alternating short rows.
	float across = garment.x + 0.19 * garment.y;
	float chevron = garment.z / 0.61 + 0.86 * abs(across);
	float cell = fract(chevron);
	float width = clamp(fwidth(chevron), 0.006, 0.09);
	float band = 1.0 - smoothstep(0.12 - width, 0.12 + width, abs(cell - 0.48));
	float edge = 1.0 - smoothstep(0.032 - width * 0.35, 0.032 + width * 0.35, abs(cell - 0.67));
	float yarn = smoothstep(0.16, 0.36, fract(across * 3.6 + garment.z * 0.24));
	float stitch = edge * (0.33 + 0.67 * yarn);
	ALBEDO = mix(clay.rgb, flax.rgb, stitch);
	ALPHA = clamp(0.018 + 0.28 * band + 0.32 * stitch, 0.0, 0.42) * veil;
}