// Keep 3D and the touch controls on the same logical canvas. Allocate only when a
// 3D scene is drawn. Seeking to a handoff only advances the input simulation.
function makeStage3D() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {alpha:true, antialias:true});
  if (!context) throw new DOMException('此场景需要 WebGL 2', 'WebGLUnavailable');
  const renderer = new THREE.WebGLRenderer({canvas, context, alpha:true, antialias:true});
  return {
    renderer(c, width, height) {
      // Cap the offscreen buffer on high-density phones without softening text.
      const scale = Math.min(c.getTransform().a, Math.sqrt(2097152 / (width * height)));
      const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
      return renderer;
    },
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
