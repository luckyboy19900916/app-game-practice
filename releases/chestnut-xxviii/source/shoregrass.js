function wildIsland(){
 const r=rng(19622),{ground,path,edge}=env
 const geo=new T.PlaneGeometry(16,11,186,130);geo.rotateX(-PI/2)
 const p=geo.attributes.position,col=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=ground(x,z),distance=edge(x,z)
  p.setY(i,y-.029)
  const v=.45+.24*sin(2.1*x+3.62*z)+.13*sin(7*x+2*z)+.18*r()
  const c=C(0x273c29).lerp(C(0x779542),clamp(v))
  c.lerp(C(0x3c453d),soft(.77,1.05,distance))
  const d=path(clamp((z-.32)/3.24))
  c.lerp(C(0x776746),1-soft(.52,.86,hypot(x-d.x,z-d.z)))
  c.multiplyScalar(.6+.33*r()+.16*v);col.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals()
 let mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1.})
 mat.onBeforeCompile=s=>{
  s.uniforms.grain={value:motes}
  s.vertexShader='varying vec3 planet;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplanet=position;')
  s.fragmentShader='uniform sampler2D grain;varying vec3 planet;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=planet.xz+vec2(.12,.57)*planet.y;
    float moss=texture2D(grain,p*.036).r*.31+texture2D(grain,p*.138).g*.33+texture2D(grain,p*.42).a*.36;
    diffuseColor.rgb*=.37+moss*1.21;`)
 }
 mesh(root,geo,mat)
 return {update(){}}
}
