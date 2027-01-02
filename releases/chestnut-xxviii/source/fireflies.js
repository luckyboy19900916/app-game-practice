// Tiny lantern moths: the wings open on two independent hinges around a curved abdomen.
// The same points fly from the gorge to the evening cat constellation.
function lanternMoths(){
 const rand=rng(96743),swarm=branch(scene),flies=[]
 const palette=[0xa0ffc8,0xffc552,0x81dfff]
 for(let f=0;f<3;f++){
   const g=branch(swarm),body=branch(g),wings=[],color=palette[f]
   const bodice=new Shapes()
   bodice.egg(V(0,-.012,0),V(.021,.071,.021),0x6c451d,null,12)
   bodice.egg(V(0,.055,0),V(.022,.02,.019),0xffec94,null,12)
   bodice.egg(V(0,-.047,0),V(.026,.054,.024),0xffeca6,null,16)
   for(let s of [-1,1]){
      bodice.bend([V(s*.008,.05,0),V(s*.024,.097,.018),V(s*.044,.117,.009)],.0028,color,9,4)
      const h=branch(body),wing=new Shapes()
      wings.push(h)
      for(let k of [0,1]){
         const l=k?.76:1
         const shape=k?[[0,.01],[.071,-.004],[.159,-.042],[.127,-.099],[.082,-.141],[.042,-.12],[.016,-.061],[0,-.036]]:[[0,.004],[.023,.091],[.112,.159],[.203,.177],[.189,.072],[.13,.017],[.067,-.014]]
         const poly=shape.map(([x,y])=>V(x*s,y,x*.19))
         const a=V(.062*s*l,k?-.061:.065,.026)
         const pale=C(color).multiplyScalar(1.21)
         for(let i=0;i<poly.length;i++){
            const p=poly[i],q=poly[(i+1)%poly.length]
            wing.tri(a,p,q,i%2?color:pale);wing.bar(p,q,.0053,0xffd576,5)
            if(i%2)wing.bar(a,p,.0025,0xfff6c6,4)
         }
         wing.egg(V(s*.106*l,k?-.074:.096,.032),V(.026,.027,.008),0xffffc4,null,8)
      }
      wing.done(h,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.89,depthWrite:false,toneMapped:false}),false)
   }
   bodice.done(body,luminous,false)
   const glow=aura(g,V(),.89,color,.55),light=aura(g,V(0,-.033,.015),.29,0xfff2aa,1.05)
   const wave=new Shapes()
   for(let j=0;j<46;j++){
     let a=TAU*j/46,b=a+.093
     wave.bar(V(cos(a),sin(a),0),V(cos(b),sin(b),0),.009,j%3?color:0xfff6cc,4)
   }
   const halo=wave.done(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false}),false)
   flies.push({g,body,wings,light,glow,halo,pulse:-20})
 }
 // A few connecting glints preserve the shape as the dots breathe.
 const tracks=[
   [[-.96,.01],[-1.01,.26],[-.94,.47],[-.88,1.1],[-.31,.76],[-.02,.79],[.29,.76],[.89,1.1],[.925,.491],[1.03,.22],[.948,-.1],[.769,-.33],[.481,-.46],[.015,-.55],[-.441,-.475],[-.745,-.32],[-.96,.01]],
   [[-.6,.207],[-.477,.295],[-.38,.277],[-.29,.202]],[[.25,.201],[.406,.3],[.515,.283],[.59,.199]],
   [[-.24,.037],[-.122,-.075],[0,.012],[.113,-.075],[.234,.038]],
   [[-.679,.085],[-1.28,.19]],[[-.684,-.023],[-1.32,-.153]],[[.665,.085],[1.32,.18]],[[.651,-.019],[1.31,-.15]],
   [[-1.49,-.47],[-1.16,-.735],[-.62,-.939],[-.167,-.981],[.247,-.977],[.674,-.85],[1.17,-.608],[1.48,-.337],[1.08,-.931],[.76,-1.133],[.119,-1.32],[-.596,-1.19],[-1.03,-.969],[-1.49,-.47]]
 ]
 const stars=[]
 for(const [l,row] of tracks.entries())for(let j=1;j<row.length;j++){
   const a=row[j-1],b=row[j],n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/.084)
   for(let i=0;i<n;i++)stars.push({x:lerp(a[0],b[0],i/n),y:lerp(a[1],b[1],i/n),size:i===0?1.12:.46,m:l===8})
 }
 const N=stars.length+194,q=new T.BufferGeometry(),xyz=new Float32Array(N*3),rgb=new Float32Array(N*3),size=new Float32Array(N)
 const params=[]
 for(let i=0;i<N;i++){
   const star=stars[i]
   const u=rand(),v=rand(),x=u*12-6,z=rand()*5-.9
   params.push([x,env.ground(x,z)+.44+v*1.31,z,rand()*TAU,rand()])
   const c=C(star?.m?0xffb736:star?(i%4?0xffe87a:0xa4ecff):i%3?0xffdc5e:0xb2ffc6)
   rgb.set([c.r,c.g,c.b],i*3)
 }
 q.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage))
 q.setAttribute('color',new T.BufferAttribute(rgb,3))
 q.setAttribute('size',new T.BufferAttribute(size,1).setUsage(T.DynamicDrawUsage))
 const atom=new T.ShaderMaterial({
   uniforms:{scale:{value:980}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'attribute float size;attribute vec3 color;uniform float scale;varying vec3 tint;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(75.,size*scale/max(0.1,-p.z));gl_Position=projectionMatrix*p;tint=color*min(1.,size*7.);}',
   fragmentShader:'varying vec3 tint;void main(){vec2 p=2.*gl_PointCoord-1.;float r=dot(p,p);float a=.48*exp(-4.7*r)+1.5*exp(-92.*r);gl_FragColor=vec4(mix(tint,sqrt(tint),.68),a);}'
 })
 const pts=new T.Points(q,atom);pts.frustumCulled=false;pts.renderOrder=4;scene.add(pts)
 const start=[V(-3.94,2.15,2.55),V(-.28,1.97,4.04),V(3.99,2.37,2.55)]
 const mid=[V(-2.48,3.26,1.287),V(.416,3.15,1.68),V(3.19,3.14,1.69)]
 const end=[V(.053,3.372,.045),V(.35,3.21,.173),V(.707,3.378,.04)]
 function tick(t,w,mode,walk,final){
    const active=mode!=='idle',party=mode==='feast'||mode==='cheer'
    const stage=soft(.04,2.28,walk),vis=soft(2.74,5.49,walk)
    const close=mode==='pour'||mode==='drain'||mode==='serve',visit=mode==='feast'&&zoom
    const gather=soft(1.96,5.32,final)
    swarm.visible=active
    if(active)for(let i=0;i<3;i++){
       const f=flies[i],p=f.g.position,b=TAU*i/3
       let pulse=max(0,t-f.pulse),power=1-soft(.16,.593,pulse),boost=1+.656*power
       p.copy(start[i]).lerp(mid[i],stage).lerp(end[i],vis)
       let e=t*1.27+2.13*i, m=1-.623*vis
       p.x+=.113*m*sin(e)
       p.y+=.123*m*sin(e*1.719)+.219*abs(sin(PI*stage))+.211*abs(sin(vis*PI))
       p.z+=m*.072*cos(1.61*e)
       if(mode==='hike'&&walk>2.23){
          const u=soft(2.235,2.95,walk)*(1-soft(3.79,5.25,walk))
          p.x+=(i-1)*.622*u;p.y+=(.672-.611*(i%2))*u
       }
       if(close&&i===0){
          p.copy(tea.carrier)
          p.y+=.016*sin(t*5)
       }
       if(party){
          const n=soft(.11,1.91,final)-.75*soft(1.91,3.74,final)
          p.lerp(V(.251+.052*sin(6.8*t),2.981+.058*cos(6*t),.066),i===1?n:0)
          p.lerp(V(1.06+1.32*sin(.67*t+b),3.19+.61*cos(t*.92+b),1.74+.73*sin(e)),soft(2.14,4.1,final))
       }
       f.g.scale.setScalar(boost*(1-.805*vis+gather*.45))
       f.body.rotation.set(.215*sin(2*e),.17*cos(e),.27*sin(e)+.16*cos(e*1.36))
       for(let k=0;k<2;k++)f.wings[k].rotation.y=(k?1:-1)*(.19+sin(25.23*t+i*.91)*.842)
       f.light.material.opacity=1.209+.19*cos(e*3.)
       f.glow.material.opacity=.344+.082*cos(e*2.27)+power*.99
       f.glow.scale.setScalar(1.04+power*.8)
       f.halo.visible=power>.001;f.halo.material.opacity=.95*power;f.halo.scale.setScalar(.254+.59*pulse)
       f.g.visible=!(close&&i!==0)&&!visit
    }
    for(let i=0;i<N;i++){
       const [x,y,z,a,h]=params[i]
       const tt=t*(.51+h*.55),s=i<stars.length?stars[i]:null
       let px=x+.412*sin(tt+a),py=y+.294*sin(tt*2+a),pz=z+.397*cos(tt*1.256+a)
       let r=(.055+.088*h)*pow(.5+.5*sin(tt*2.84+3*a),2.2)*(.29+.71*w)
       if(s&&active&&final>0&&!ink.drawn&&!ink.active){
          let u=soft(1.88+h*.94,4.316+.85*h,final),v=sin(u*PI),angle=.793+.37*cos(t*.441)
          const motion=sin(tt*3+a)
          let cx=5.695+1.04*s.x,cy=4.55+1.04*s.y,gz=.77+.116*s.y
          px=lerp(px,cx,u)-v*1.485*cos(a+3*u)
          py=lerp(py,cy+.106*cos(t*.943)+.013*motion,u)+v*.978
          pz=lerp(pz,gz+.136*sin(t*.6+.4*s.x)+.127*(h-.5),u)+v*2*sin(a*2+u)
          r=lerp(r,.311*s.size*(.896+.174*motion),u)
       }else if(!s&&i%4!==3&&active){
          let j=i%3,g=flies[j].g.position,p=flies[j].pulse
          let curl=tt*1.94+a,dist=(.16+.422*h+.29*soft(.26,0,t-p))*moteScale(vis,gather)
          let u=visit||(close&&j>0)?0:1
          px=lerp(px,g.x+dist*sin(curl),u)
          py=lerp(py,g.y+dist*sin(curl*.832+a)*.79,u)
          pz=lerp(pz,g.z+dist*cos(curl),u)
          r=lerp(r,(.097+.095*sin(tt*2+a))*moteScale(vis,gather),u)
       }
       size[i]=r*(1-.37*vis*(1-gather)+.12*gather)
       xyz.set([px,py,pz],3*i)
    }
    atom.uniforms.scale.value=gfx.domElement.height/(2*Math.tan(cam.fov*PI/360))
    q.attributes.position.needsUpdate=q.attributes.size.needsUpdate=true
 }
 function moteScale(vis,gather){return 1-.787*vis+.39*gather}
 return {tick,flies,flash(i,t){flies[i].pulse=t}}
}
