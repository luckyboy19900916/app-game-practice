// One bounded local proxy for indirect light, attached to actual opaque walls.
// It is not a global exposure change, a lamp per window, or a GI solver.
import {ease} from './core.mjs';
const spec={left:.263,right:.737,sill:.51,near:.06,far:.205,rimNear:.20,rimFar:1.73,rim:3.12,warm:.034,cold:.058};
export function facadeEnvelope(u,v,width,height,radius){
  const dx=Math.min(Math.abs(u-spec.left),Math.abs(u-spec.right))*width;
  const dy=(v-spec.sill)*height*.72;
  return {
    panes:1-ease(spec.near,spec.far,Math.hypot(dx,dy)),
    rim:1-ease(spec.rimNear,spec.rimFar,Math.abs(radius-spec.rim)),
  };
}
const f=(n)=>n.toFixed(3);
export function applyFacadeBounce(material){
  const declarations=`
    varying vec2 wallUv27,wallSize27;
    varying vec3 wallPos27,wallNormal27;
  `;
  material.customProgramCacheKey=()=> 'wall-skin-local-v27';
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute vec2 facadeSize;
        ${declarations}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        wallUv27=uv;
        vec3 scaleAxis=abs(normal.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.);
        wallSize27=facadeSize*vec2(length(mat3(modelMatrix)*scaleAxis),length(mat3(modelMatrix)*vec3(0.,1.,0.)));
        wallPos27=(modelMatrix*vec4(transformed,1.)).xyz;
        wallNormal27=normalize(mat3(modelMatrix)*normal);
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        ${declarations}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec3 n27=normalize(wallNormal27);
        float vertical27=1.-smoothstep(.22,.72,abs(n27.y));
        float u27=wallUv27.x,v27=wallUv27.y;
        float dx27=min(abs(u27-${f(spec.left)}),abs(u27-${f(spec.right)}))*wallSize27.x;
        float dy27=(v27-${f(spec.sill)})*wallSize27.y*.72;
        float pane27=1.-smoothstep(${f(spec.near)},${f(spec.far)},length(vec2(dx27,dy27)));
        float sill27=.64+.36*(1.-smoothstep(.36,.73,v27));
        float brick27=.89+.11*sin(v27*35.+sin(u27*13.)*.31);
        vec2 radial27=wallPos27.xz;
        float radius27=length(radial27);
        vec3 rimDir27=normalize(vec3(radial27.x/max(.001,radius27),.20,radial27.y/max(.001,radius27))
            +vec3(-.28,.0,.36));
        float angle27=.12+.88*smoothstep(-.075,.82,dot(n27,rimDir27));
        float reach27=1.-smoothstep(${f(spec.rimNear)},${f(spec.rimFar)},abs(radius27-${f(spec.rim)}));
        float blueGrad27=(.30+.70*(1.-smoothstep(.24,.95,v27)))*(.71+.29*smoothstep(.08,.66,u27));
        vec3 amberBounce27=vec3(1.,.31,.080)*(${f(spec.warm)}*pane27*sill27*brick27);
        vec3 cyanBounce27=vec3(.15,.72,1.)*(${f(spec.cold)}*reach27*angle27*blueGrad27);
        totalEmissiveRadiance+=vertical27*(amberBounce27+cyanBounce27);
      `);
  };
}
