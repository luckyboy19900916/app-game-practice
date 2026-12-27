(function(root){
'use strict';
class Renderer{
 static async create(canvas,rig){
  const get=async p=>{let r=await fetch(p);if(!r.ok)throw Error(p+' '+r.status);return r.text()};
  const img=src=>new Promise((a,b)=>{let i=new Image();i.onload=()=>a(i);i.onerror=()=>b(Error('asset '+src));i.src=src});
  const files=['screen.vert','water.frag','mesh.vert','mesh.frag'];
  const assets=['dry-background.png','water-mask.png','reflection-above-water.png','branch-combined.png','leaf-rig.png'];
  const [shaders,images]=await Promise.all([Promise.all(files.map(get)),Promise.all(assets.map(p=>img('assets/'+p)))]);
  return new Renderer(canvas,rig,shaders,images);
 }
 constructor(canvas,rig,s,imgs){
  this.gl=canvas.getContext('webgl2',{alpha:false,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!this.gl)throw Error('此浏览器未提供WebGL 2');
  this.canvas=canvas;this.rig=rig;const g=this.gl;this.wprog=this.program(s[0],s[1]);this.mprog=this.program(s[2],s[3]);
  this.tex=imgs.map((i,n)=>{let t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,n>=3);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);this.params(g.LINEAR);if(n>=3){g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);}return t});
  this.height=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.height);g.texImage2D(g.TEXTURE_2D,0,g.R32F,232,192,0,g.RED,g.FLOAT,new Float32Array(232*192));this.params(g.NEAREST);
  this.vao=g.createVertexArray();this.meshVAO=g.createVertexArray();this.meshbuf=g.createBuffer();g.bindVertexArray(this.meshVAO);g.bindBuffer(g.ARRAY_BUFFER,this.meshbuf);
  for(let [i,n,o] of [[0,3,0],[1,2,12],[2,3,20]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,32,o)}
  this.waveFloat=new Float32Array(rig.waves.flatMap(w=>w.slice(0,4)));this.phaseFloat=new Float32Array(rig.waves.map(w=>w[4]));this.loc=new Map();
  g.disable(g.DEPTH_TEST);
 }
 params(f){let g=this.gl;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,f);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,f);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)}
 program(v,f){let g=this.gl;const shader=(s,type)=>{let q=g.createShader(type);g.shaderSource(q,s);g.compileShader(q);if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(q));return q};let p=g.createProgram();g.attachShader(p,shader(v,g.VERTEX_SHADER));g.attachShader(p,shader(f,g.FRAGMENT_SHADER));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p}
 u(p,key){let m=this.loc.get(p);if(!m)this.loc.set(p,m=new Map());if(!m.has(key))m.set(key,this.gl.getUniformLocation(p,key));return m.get(key)}
 bind(p,key,unit,texture){let g=this.gl;g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,texture);g.uniform1i(this.u(p,key),unit)}
 uniforms(p,time){let g=this.gl;g.uniform2f(this.u(p,'uResolution'),this.canvas.width,this.canvas.height);g.uniform1f(this.u(p,'uTime'),time);g.uniform4fv(this.u(p,'uWaves[0]'),this.waveFloat);g.uniform1fv(this.u(p,'uPhase[0]'),this.phaseFloat)}
 draw(shot,t){
  let g=this.gl,a=root.M5Scene.scene(this.rig,shot,t),p=this.wprog;g.viewport(0,0,this.canvas.width,this.canvas.height);
  g.disable(g.BLEND);g.bindVertexArray(this.vao);g.useProgram(p);this.uniforms(p,t);g.uniform3fv(this.u(p,'uLeaf'),a.pos);g.uniform1i(this.u(p,'uPressure'),shot.w.active?1:0);
  // Contact location relative to the two real lamp azimuths, not a mode switch
  // based on input. The locked default x230.68 lies in the first lamp's support.
  let off=0;if(shot.event){let x=shot.event.pixel[0],d=Math.min(Math.abs(x-(195+325*1.1/8.15)),Math.abs(x-(195+325*2.54/8.2)));let q=Math.max(0,Math.min(1,(d-13)/9));off=q*q*(3-2*q);}
  g.uniform1f(this.u(p,'uImpactOffLane'),off);
  this.bind(p,'uDry',0,this.tex[0]);this.bind(p,'uMask',1,this.tex[1]);this.bind(p,'uEnv',2,this.tex[2]);this.bind(p,'uHeight',3,this.height);
  if(shot.w.active)g.texSubImage2D(g.TEXTURE_2D,0,0,0,232,192,g.RED,g.FLOAT,shot.w.h);
  g.drawArrays(g.TRIANGLES,0,3);
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);p=this.mprog;g.useProgram(p);this.uniforms(p,t);this.bind(p,'uMask',1,this.tex[1]);
  g.uniform1i(this.u(p,'uWet'),a.wet?1:0);g.bindVertexArray(this.meshVAO);g.bindBuffer(g.ARRAY_BUFFER,this.meshbuf);
  const part=(arr,kind,tex)=>{if(!arr)return;if(kind!==2){g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.clear(g.DEPTH_BUFFER_BIT)}else g.disable(g.DEPTH_TEST);g.uniform1i(this.u(p,'uKind'),kind);this.bind(p,'uTexture',0,tex);g.bufferData(g.ARRAY_BUFFER,arr,g.DYNAMIC_DRAW);g.drawArrays(g.TRIANGLES,0,arr.length/8)};
  part(a.reflection,1,this.tex[4]);part(a.branch,2,this.tex[3]);part(a.leaf,0,this.tex[4]);g.disable(g.BLEND);g.disable(g.DEPTH_TEST);
  return a;
 }
}
root.M5Renderer=Renderer;
})(typeof window!=='undefined'?window:globalThis);
