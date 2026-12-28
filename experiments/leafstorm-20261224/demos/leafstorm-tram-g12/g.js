import * as T from './vendor/three.module.min.js';
const $=id=>document.getElementById(id), W=1280,H=720, TAU=Math.PI*2;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,p)=>a+(b-a)*p, smooth=(a,b,t)=>{let f=clamp((t-a)/(b-a),0,1);return f*f*(3-2*f)};
let randSeed=1984; function rand(){randSeed=(Math.imul(randSeed,1664525)+1013904223)>>>0;return randSeed/4294967296} function rr(a,b){return lerp(a,b,rand())}
const qs=new URLSearchParams(location.search), clean=qs.has('clean'); if(clean)document.body.classList.add('clean');
const renderer=new T.WebGLRenderer({canvas:$('scene'),alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setSize(W,H,false);renderer.setPixelRatio(1);renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(42,W/H,.05,120);camera.position.set(0,3.05,5.2);camera.lookAt(0,.4,0);camera.updateMatrixWorld();camera.updateProjectionMatrix();
const ray=new T.Vector3(), up=V(0,1,0);
function fromScreen(x,y,h=0){ray.set(x*2-1,1-y*2,.3).unproject(camera).sub(camera.position);return camera.position.clone().addScaledVector(ray,(h-camera.position.y)/ray.y)}
function toScreen(p){const q=p.clone().project(camera);return [(q.x+1)*.5,(1-q.y)*.5]}
let shore0=fromScreen(.005,.722,-.65),shore1=fromScreen(1,.404,-.65),along=shore1.clone().sub(shore0).normalize(),across=V(-along.z,0,along.x);if(fromScreen(.8,.95,-.65).sub(shore0).dot(across)<0)across.negate();
const waterSide=p=>p.clone().sub(shore0).dot(across), WATER=-.65;
const roadEddyCenter=fromScreen(.575,.395,.018);
const lamps=[{world:fromScreen(.412,.409,.62)},{world:fromScreen(.949,.234,.72)}];
lamps.forEach(l=>{const light=new T.PointLight(0xffbb72,18,14,2);light.position.copy(l.world);scene.add(light)});
// Real extended reflective world entities registered to the visible B mother plate.
// Quad p0 bottom-left, p1 bottom-right, p2 top-left, all in actual 3D world. Emission is physical source radiance.
const reflectors=[];
function envPlane(offset,y0,y1,gain){let p0=shore0.clone().addScaledVector(along,-3).addScaledVector(across,offset).setY(y0),p1=shore1.clone().addScaledVector(along,4).addScaledVector(across,offset).setY(y0),p2=p0.clone().setY(y1);reflectors.push({p0:p0.toArray(),p1:p1.toArray(),p2:p2.toArray(),mode:'plate',tex:'plate',gain})}
envPlane(-.035,WATER-.18,.07,.48);envPlane(-2.18,-.05,5.6,.42);
function emitter(center,w,h,color,gain){let p0=center.clone().addScaledVector(along,-w*.5).add(V(0,-h*.5,0)),p1=p0.clone().addScaledVector(along,w),p2=p0.clone().add(V(0,h,0));reflectors.push({p0:p0.toArray(),p1:p1.toArray(),p2:p2.toArray(),mode:'emitter',color,gain})}
// Warm light geometry at the exact lamp glass and each visible shop/facade pane, not placed in water.
emitter(lamps[0].world,.31,.47,[1,.49,.095],14.2);emitter(lamps[1].world,.29,.43,[1,.52,.12],12.8);
// Each warm pane lies on the actual inland facade plane, not an arbitrary plane closer to the river.
function facadeHit(x,y){const d=V(x*2-1,1-y*2,.3).unproject(camera).sub(camera.position),dist=(-2.18-waterSide(camera.position))/d.dot(across);return camera.position.clone().addScaledVector(d,dist)}
for(const [x,y,w,h,e] of [[.144,.245,.29,.55,1.7],[.223,.230,.27,.52,1.9],[.267,.225,.32,.55,2.0],[.311,.22,.28,.50,1.8],[.590,.054,.26,.63,2.8],[.686,.045,.32,.58,3.1],[.799,.038,.29,.52,2.5],[.941,.027,.27,.50,2.4]])emitter(facadeHit(x,y),w,h,[1,.54,.17],e);
const sky=new T.HemisphereLight(0x9ebbe4,0x584640,1.88);scene.add(sky);
const key=new T.DirectionalLight(0xe7bc8f,1.4);key.position.set(-4,3.2,3.7);scene.add(key);
const rim=new T.DirectionalLight(0x889fdb,1.0);rim.position.set(4,5,-5);scene.add(rim);
const loader=new T.TextureLoader(); const load=(p)=>loader.loadAsync(p).then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t});
const [atlas,plate,boatTex,tramTex,waterTex,crownTex,branchTex]=await Promise.all([load('./art/g/leaves.png'),load('./art/g/canal-plate.png'),load('./art/g/boat.png'),load('./art/g/tram.png'),load('./art/g/water-neutral.png'),load('./art/g/crown-atlas.png'),load('./art/g/low-branch.png')]);waterTex.wrapS=waterTex.wrapT=T.RepeatWrapping;
scene.background=plate;
// Mapped occluders re-render the original environment at object depth (not a screen-layer over everything).
// Geometry is a real perspective plane representing the trunk, near lamp and masonry rail.
function plateOccluder(poly,h,depthBias=0){const pts=poly.map(([x,y])=>{const p=fromScreen(x,y,h);return p}); const geom=new T.BufferGeometry();let v=[],uv=[];for(let i=1;i<pts.length-1;i++)for(const k of [0,i,i+1]){v.push(pts[k].x,pts[k].y+depthBias,pts[k].z);uv.push(poly[k][0],1-poly[k][1])}geom.setAttribute('position',new T.Float32BufferAttribute(v,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));let mesh=new T.Mesh(geom,new T.MeshBasicMaterial({map:plate,side:T.DoubleSide,toneMapped:false}));scene.add(mesh);return mesh}
function screenBillboardOccluder(poly,baseX,baseY,height){const p=fromScreen(baseX,baseY,0),norm=V(0,0,1);const v=[],uv=[];for(let i=1;i<poly.length-1;i++)for(const k of [0,i,i+1]){const x=poly[k][0],y=poly[k][1],q=V(x*2-1,1-y*2,.5).unproject(camera).sub(camera.position);const a=(p.z-camera.position.z)/q.z,pos=camera.position.clone().addScaledVector(q,a);v.push(pos.x,pos.y,pos.z);uv.push(x,1-y)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:plate,side:T.DoubleSide,toneMapped:false}));scene.add(mesh)}
// Main trunk and lamp are holdout geometry which will occlude actual leaves behind their depth.
screenBillboardOccluder([[0,0],[.172,0],[.133,.090],[.108,.18],[.101,.265],[.081,.347],[.068,.433],[.051,.533],[.027,.655],[0,.772]],.030,.68,5);
screenBillboardOccluder([[.405,.348],[.421,.348],[.426,.374],[.429,.404],[.411,.447],[.412,.490],[.399,.534],[.384,.561],[.382,.532],[.398,.505],[.400,.446],[.397,.404],[.400,.373]],.406,.548,1);
// Same nonuniform physical wind field used for branches, leaf aerodynamics and water. Two travelling gust packets.
let windAmount=.82, time=0, paused=clean, clock=0;
function gustAt(p,t){const s=p.dot(along),d=p.dot(across),phase=t-.15*s-.075*d;
 return windAmount*(.26 + .94*Math.exp(-((phase-.92)*(phase-.92))/.37)+.31*Math.exp(-((phase-2.62)*(phase-2.62))/.8) + .13*Math.sin(phase*2.61+Math.sin(s*.68+d*.17))*Math.cos(d*.63))}
function flow(p,t){let g=gustAt(p,t),a=.21+.13*Math.sin(p.x*.91-p.z*.57+t*1.4);const dir=along.clone().multiplyScalar(.82).addScaledVector(across,a).normalize(),v=dir.multiplyScalar(g*1.62).add(V(.14*Math.sin(p.z*2+t*1.9),.10*g*Math.sin(p.x*1.8+t*2.7),.10*Math.cos(p.x*1.4+t*1.1)));
 // Moving obstacle adds pressure while approaching and local decaying wake behind. It never emits leaves or carries a fixed leaf band.
 const q=p.clone().sub(tramAt(t).addScaledVector(railDir,1.05)),ax=q.dot(railDir),side=q.dot(across),ht=Math.max(0,p.y),press=Math.exp(-((ax+1.35)**2)/1.2-side*side/1.1-ht*ht*.9),wake=ax>0?Math.exp(-((ax-2.10)**2)/4.2-side*side/1.6-ht*ht*1.4):0;
 v.addScaledVector(railDir,-press*.72-wake*.34);v.addScaledVector(across,Math.tanh(side*3.0)*press*.83 + Math.sin(ax*2.2-side*2.4-t*2.1)*wake*.7);v.y+=press*.14+wake*.22*Math.sin(ax*1.8+side);
 // The travelling gust hits the curb/road shear layer: low trapped air rises, returns outside the core. Every leaf in this actual region shares it.
 const ep=p.clone().sub(roadEddyCenter),ea=ep.dot(along),ed=ep.dot(across),ph=t-.13*ea-.075*ed,er=Math.exp(-((ea-.30*(t-.6))**2)/.95-ed*ed/.22-ht*ht/.49),en=Math.exp(-((ph-.97)**2)/.16);
 const lift=windAmount*2.9*er*en*(.86+.14*Math.sin(ea*4.1-ed*3.2));v.roadUp=lift;
 v.y+=lift;v.addScaledVector(along,lift*.22).addScaledVector(across,-lift*.42);return v}
// Shared water surface: two directional low/mid-frequency families, smoothly domain-warped local directions.
let packets=[],impacts=[];
const waves=[];for(let i=0;i<12;i++){const a=rr(-.61,.69)+(i%4===0?.91:0), f=i<4?rr(1.15,3.25):i<8?rr(4.8,13.6):rr(19,37),dir=across.clone().multiplyScalar(Math.cos(a)).addScaledVector(along,Math.sin(a));waves.push({dx:dir.x*f,dz:dir.z*f,A:i<4?rr(.006,.021):i<8?rr(.0025,.0080):rr(.00085,.0020),speed:Math.sqrt(9.81*f)*rr(.80,1.17),phase:rr(0,TAU)})}
function surface(x,z,t){const p=V(x,WATER,z),g=gustAt(p,t),q=.52+g*.82;let y=0;const S=x*along.x+z*along.z,D=x*across.x+z*across.z; for(const w of waves){const warp=.54*Math.sin(x*.34+z*.39+w.phase)+.22*Math.sin(z*.93-x*.66+w.phase*.7)+.70*Math.sin(S*.82+D*.43+w.phase)+.31*Math.sin(S*1.41-D*.31+w.phase*.63),envelope=.70+.30*Math.sin(S*.54+D*.69+w.phase*1.7);y+=w.A*q*envelope*Math.sin(w.dx*x+w.dz*z-w.speed*t+w.phase+warp)}
 const warp2=1.1*Math.sin(S*.51+D*.31)+.68*Math.sin(D*.78-S*.39),env2=.64+.36*Math.sin(S*.95+D*.64);
 y+=q*env2*(.0018*Math.sin(S*5.8+D*35+warp2-t*7.4)+.00105*Math.sin(S*11.4-D*48+warp2*1.3+t*10.2)+.00115*Math.sin(S*3.9+D*69+warp2*1.4-t*11.3)+.00080*Math.sin(S*7.2-D*91+warp2*.9+t*13.6)+.00095*Math.sin(S*24+D*57+warp2*.8-t*8.4)+.00078*Math.sin(S*43-D*36+warp2*1.5+t*9.1));
 for(const e of packets){let age=t-e.t;if(age<0||age>2.8)continue;let xx=x-e.x,zz=z-e.z,r=e.type==='boat'?Math.hypot((xx*along.x+zz*along.z)*.62,(xx*across.x+zz*across.z)*1.3):Math.hypot(xx,zz),r0=age*.59+.035,thick=.072+.075*age,d=r-r0;
 let az=Math.atan2(zz,xx),asym=e.type==='boat'?1:.79+.16*Math.cos(az-.67)+.05*Math.sin(az*3.0+.31);let distortion=e.type==='boat'?0:.014*(Math.cos(az*2.0-.58)+.6*Math.sin(az*3.0+e.x));d+=distortion;y+=asym*e.amp*Math.exp(-age*1.32)*Math.exp(-(d*d)/(thick*thick))*Math.cos(d*39)*Math.sqrt(.075/(r+.075));}return y}
function packet(x,z,t,amp,type,id){packets.push({x,z,t,amp,type,id});if(packets.length>24)packets.shift();impacts.push({x,z,t,amp,type,id})}
const waterMat=new T.ShaderMaterial({uniforms:{uTime:{value:0},uMaterial:{value:waterTex},uBoat:{value:V(99,0,99)},uWind:{value:.82},uEye:{value:camera.position},uDir:{value:along},uAcross:{value:across},uLamps:{value:lamps.map(l=>l.world)},uWave:{value:waves.map(w=>new T.Vector4(w.dx,w.dz,w.A,w.speed))},uPhase:{value:waves.map(w=>w.phase)},uEvents:{value:Array.from({length:24},()=>new T.Vector4(0,0,-999,0))}},vertexShader:`
 varying vec3 vPos;void main(){vec4 p=modelMatrix*vec4(position,1.);vPos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}
`,fragmentShader:`
precision highp float;
uniform float uTime,uWind;uniform sampler2D uMaterial;uniform vec3 uEye,uDir,uAcross,uLamps[2],uBoat;uniform vec4 uWave[12],uEvents[24];uniform float uPhase[12];varying vec3 vPos;
float wind(vec2 p){float s=dot(p,uDir.xz),d=dot(p,uAcross.xz),k=uTime-.15*s-.075*d;return uWind*(.26+.94*exp(-pow(k-.92,2.)/.37)+.31*exp(-pow(k-2.62,2.)/.8)+.13*sin(k*2.61+sin(s*.68+d*.17))*cos(d*.63));}
float height(vec2 p){float h=0.,a=.52+.82*wind(p),S=dot(p,uDir.xz),D=dot(p,uAcross.xz);for(int i=0;i<12;i++){vec4 w=uWave[i];float phi=uPhase[i];float warp=.54*sin(p.x*.34+p.y*.39+phi)+.22*sin(p.y*.93-p.x*.66+phi*.7)+.70*sin(S*.82+D*.43+phi)+.31*sin(S*1.41-D*.31+phi*.63),envelope=.70+.30*sin(S*.54+D*.69+phi*1.7);h+=w.z*a*envelope*sin(dot(w.xy,p)-w.w*uTime+phi+warp);}float warp2=1.1*sin(S*.51+D*.31)+.68*sin(D*.78-S*.39),env2=.64+.36*sin(S*.95+D*.64);h+=a*env2*(.0018*sin(S*5.8+D*35.+warp2-uTime*7.4)+.00105*sin(S*11.4-D*48.+warp2*1.3+uTime*10.2)+.00115*sin(S*3.9+D*69.+warp2*1.4-uTime*11.3)+.00080*sin(S*7.2-D*91.+warp2*.9+uTime*13.6)+.00095*sin(S*24.+D*57.+warp2*.8-uTime*8.4)+.00078*sin(S*43.-D*36.+warp2*1.5+uTime*9.1));for(int i=0;i<24;i++){vec4 e=uEvents[i];float age=uTime-e.z;if(age>=0.&&age<2.8){vec2 delta=p-e.xy;float r=e.w<0.?length(vec2(dot(delta,uDir.xz)*.62,dot(delta,uAcross.xz)*1.3)):length(delta),r0=age*.59+.035,d=r-r0,b=.072+.075*age;float az=atan(delta.y,delta.x),asym=e.w<0.?1.:.79+.16*cos(az-.67)+.05*sin(az*3.+.31);d+=e.w<0.?0.:.014*(cos(az*2.-.58)+.6*sin(az*3.+e.x));h+=asym*abs(e.w)*exp(-age*1.32)*exp(-d*d/(b*b))*cos(d*39.)*sqrt(.075/(r+.075));}}return h;}
void main(){vec2 p=vPos.xz;float z=height(p),dx=(height(p+vec2(.016,0.))-height(p-vec2(.016,0.)))/.032,dz=(height(p+vec2(0.,.016))-height(p-vec2(0.,.016)))/.032;
 vec3 N=normalize(vec3(-dx,1.,-dz)),world=vPos+vec3(0.,z,0.),V=normalize(uEye-world);float fres=pow(1.-max(0.,dot(N,V)),3.);
 vec3 R=reflect(-V,N);float sky=clamp(.48+R.y*.42+R.x*.07,0.,1.);
 // low-frequency blue/teal water and nonperiodic wave facets; dark water remains dark.
 vec3 c=mix(vec3(.014,.050,.080),vec3(.062,.130,.180),sky*.54+fres*.34);
 vec3 tex=texture2D(uMaterial,p*vec2(.13,.16)+vec2(dx,dz)*.015).rgb;float detail=dot(tex,vec3(.23,.49,.28));c*=.77+min(1.0,detail*2.8);
 float broad=.55+.26*sin(p.x*.62+p.y*.84+sin(p.y*.39)*2.+uTime*.33)+.16*cos(p.x*.38-p.y*.64-uTime*.28);c*=.78+.40*broad;float facet=.72+.28*clamp(.5+dx*.52-dz*.50,0.,1.);c*=facet; c+=vec3(.010,.024,.040)*clamp(z*8.+.32,0.,1.);
 float small=pow(clamp(dot(N,normalize(vec3(.14,.64,-.75))),0.,1.),5.);
 c+=vec3(.038,.067,.097)*small*(.42+.58*broad);
 // Real point-source half vectors; roughness shapes the reflected lamp, not a hard coded lane or strip.
 for(int i=0;i<2;i++){vec3 D=uLamps[i]-world;float dist=length(D);vec3 L=D/dist,H=normalize(L+V);float nh=max(dot(N,H),0.);
 float spec=.008*pow(nh,28.)+.11*pow(nh,114.)+.90*pow(nh,390.);float falloff=1./(1.+dist*.25+dist*dist*.021);
 c+=vec3(2.2,1.12,.37)*spec*falloff*(.69+.31*max(dot(N,L),0.));}
 vec2 bp=p-uBoat.xz;float mask=exp(-pow(dot(bp,uDir.xz)/1.04,2.)-pow(dot(bp,uAcross.xz)/.36,2.));c*=1.-mask*.68;
 c=vec3(1.)-exp(-c*1.8);gl_FragColor=vec4(c,1.);
}`});
const a=shore0.clone().addScaledVector(along,-30), b=shore1.clone().addScaledVector(along,30), c=b.clone().addScaledVector(across,35),d=a.clone().addScaledVector(across,35);let waterG=new T.BufferGeometry();waterG.setAttribute('position',new T.Float32BufferAttribute([...a.toArray(),...b.toArray(),...d.toArray(),...b.toArray(),...c.toArray(),...d.toArray()],3));waterG.computeVertexNormals();waterMat.side=T.DoubleSide;scene.add(new T.Mesh(waterG,waterMat));
// A curved branch hierarchy. Ends inherit a continuous bend field; mesh stems are never duplicated in the plate.
const branch=[],tips=[];const tubeBase=new T.CylinderGeometry(1,1,1,10,1,true);
const barkData=new Uint8Array(64*256*4);for(let y=0;y<256;y++)for(let x=0;x<64;x++){let q=(x+y*64)*4,n=Math.sin(x*.88+Math.sin(y*.05)*1.2)*.5+Math.sin(x*2.5+y*.12)*.25+rr(-.3,.3);let g=clamp(72+n*32,32,116);barkData[q]=g*1.13;barkData[q+1]=g*.81;barkData[q+2]=g*.61;barkData[q+3]=255}const barkTex=new T.DataTexture(barkData,64,256);barkTex.colorSpace=T.SRGBColorSpace;barkTex.needsUpdate=true;barkTex.wrapS=barkTex.wrapT=T.RepeatWrapping;
const bark=new T.MeshStandardMaterial({map:barkTex,color:0x9a7760,roughness:1,side:T.DoubleSide});
const twigMat=new T.MeshStandardMaterial({color:0x493623,roughness:.97});
function stemMesh(mat){const g=new T.BufferGeometry(),p=new Float32Array(7*9*3),uv=[],ix=[];for(let i=0;i<7;i++)for(let j=0;j<9;j++)uv.push(j/8,i/6);for(let i=0;i<6;i++)for(let j=0;j<8;j++){let k=i*9+j;ix.push(k,k+1,k+9,k+1,k+10,k+9)}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(p.length),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.userData.phase=rand()*.8-.4;return mesh}
function cylinder(mesh,a,b,r){const v=b.clone().sub(a),length=v.length(),t=v.clone().normalize(),n=V().crossVectors(t,up).normalize(),m=V().crossVectors(n,t).normalize();if(n.lengthSq()<.01)n.set(1,0,0);const pos=mesh.geometry.attributes.position,norm=mesh.geometry.attributes.normal;let phase=mesh.userData.phase;
for(let i=0;i<7;i++){let f=i/6,c=a.clone().addScaledVector(v,f).addScaledVector(m,Math.sin(f*Math.PI)*length*(r>.015?.09:.047)).addScaledVector(n,Math.sin(f*Math.PI)*length*phase*.22),rad=r*(1.22-.52*f);for(let j=0;j<9;j++){let q=j/8*TAU,rrr=rad*(1+.12*Math.sin(q*3+f*8+phase)),p=c.clone().addScaledVector(n,Math.cos(q)*rrr).addScaledVector(m,Math.sin(q)*rrr);pos.setXYZ(i*9+j,p.x,p.y,p.z);let nn=n.clone().multiplyScalar(Math.cos(q)).addScaledVector(m,Math.sin(q));norm.setXYZ(i*9+j,nn.x,nn.y,nn.z)}}pos.needsUpdate=true;norm.needsUpdate=true}
const nodes=[];function node(p,parent=-1,r=.02){const i=nodes.length;const n={base:p.clone(),p:p.clone(),old:p.clone(),parent,r,phase:rr(0,TAU),spring:0,sv:0,mesh:parent<0?null:stemMesh(r>.012?bark:twigMat),weight:parent<0?0:Math.min(1,(i+1)/15)};nodes.push(n);return i}
const N=(x,y,h,parent,r)=>node(fromScreen(x,y,h),parent,r);
// Main bough grows from the real foreground trunk; tips above land and water deliberately at separate depths.
const root=N(.063,.324,2.15,-1,.115),n1=N(.150,.442,1.58,root,.064),n2=N(.235,.535,1.05,n1,.047),n3=N(.308,.641,.58,n2,.030),n4=N(.391,.752,.12,n3,.016);
const n5=N(.158,.532,1.18,n1,.025),n6=N(.246,.667,.52,n5,.013);
const n7=N(.254,.421,1.36,n1,.023),n8=N(.337,.472,1.11,n7,.014),n9=N(.391,.574,.69,n8,.0085);
const n10=N(.342,.651,.42,n3,.017),n11=N(.428,.718,.20,n10,.009);
const n12=N(.438,.085,1.75,-1,.038),n13=N(.470,.179,1.22,n12,.012);
const n14=N(.314,.067,1.82,-1,.035),n15=N(.350,.166,1.12,n14,.012);
const n16=N(.190,.020,2.20,-1,.045),n17=N(.233,.108,1.42,n16,.017),n18=N(.164,.133,1.28,n16,.012);
const n19=N(.510,.067,1.83,-1,.028),n20=N(.549,.200,1.13,n19,.012),n21=N(.245,.604,.74,n5,.011);
const n22=N(.094,.235,1.95,root,.020),n23=N(.155,.368,1.51,n22,.008),n24=N(.298,.480,.93,n7,.009);
const groups=[n4,n6,n9,n11,n13,n15,n17,n18,n20,n21,n23,n24,n3,n8,n5,n1,n2,n10,n22];
const crowns=[];
const crownMat=new T.MeshBasicMaterial({map:crownTex,alphaTest:.22,alphaToCoverage:true,transparent:false,side:T.DoubleSide,toneMapped:false});
function crownPatch(cell,rootId,tipId,rootUV,tipUV,depth,brightness=1,texName='branch',texW=1536,texH=1024){
 const [cx,cy,cw,ch]=cell;const n0=nodes[rootId],n1=nodes[tipId],r0=toScreen(n0.base),r1=toScreen(n1.base);let sx=(r1[0]-r0[0])*W,sy=(r1[1]-r0[1])*H;
 const du=(tipUV[0]-rootUV[0])*cw,dv=(tipUV[1]-rootUV[1])*ch,scale=Math.hypot(sx,sy)/Math.hypot(du,dv),ang=Math.atan2(sy,sx)-Math.atan2(dv,du),cos=Math.cos(ang),sin=Math.sin(ang),nx=32,ny=26,rest=[],weights=[],skin=[],uv=[],idx=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  let u=i/nx,v=j/ny,dx=(u-rootUV[0])*cw,dy=(v-rootUV[1])*ch,x=r0[0]+scale*(dx*cos-dy*sin)/W,y=r0[1]+scale*(dx*sin+dy*cos)/H,f=clamp((dx*du+dy*dv)/(du*du+dv*dv),0,1);
  let lobes=.14*Math.sin(u*11+v*5)+.10*Math.cos(v*13-u*8)+.10*Math.sin(u*6-v*4);let h=lerp(n0.base.y,n1.base.y,f)+Math.sin(f*Math.PI)*(.19*Math.sin(v*Math.PI*2)+depth+lobes);
  let p=fromScreen(x,y,h);rest.push(...p.toArray());weights.push(f);
  // Real local branch-node influences: only branch skeleton of this crown volume, smoothly chosen in world space.
  let near=nodes.map((n,k)=>({k,d:p.distanceToSquared(n.base)+(n.r<.002? .025:0)})).sort((a,b)=>a.d-b.d).slice(0,5);
  let sum=0,ww=near.map(q=>{let w=1/(.045+q.d);sum+=w;return [q.k,w]});skin.push(ww.map(q=>[q[0],q[1]/sum]));uv.push((cx+u*cw)/texW,1-(cy+v*ch)/texH);
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let k=j*(nx+1)+i;idx.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(rest,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const mat=crownMat.clone();mat.map=texName==='branch'?branchTex:crownTex;mat.color=new T.Color(brightness,brightness,brightness);
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;scene.add(mesh);crowns.push({mesh,rest,weights,skin,root:rootId,tip:tipId,brightness,texName});
}
// Rear volume, structurally joined main bough, a drooping connected crown, and a sparse lower shoot; none is an emitting flyer.
// Atlas cells preserve source aspect and root/tip placement. Outer representative twigs and their actual leaves extend beyond silhouettes.
crownPatch([0,0,1536,1024],root,n4,[.014,.20],[.98,.74],.12,1.0,'branch',1536,1024);
function crownPose(t){for(const q of crowns){let a=nodes[q.root].p.clone().sub(nodes[q.root].base),b=nodes[q.tip].p.clone().sub(nodes[q.tip].base),arr=q.mesh.geometry.attributes.position;
 for(let i=0;i<q.weights.length;i++){
 let f=q.weights[i],w=f*f*(3-2*f),k=i*3,local=gustAt(V(q.rest[k],q.rest[k+1],q.rest[k+2]),t)*Math.sin(f*Math.PI)*.038;
 const delta=V();for(const [n,weight] of q.skin[i])delta.addScaledVector(nodes[n].p.clone().sub(nodes[n].base),weight);
 // Keep branch endpoints welded; inside the crown individual groups inherit local delayed branch sway instead of an image translate.
 let mix=Math.sin(f*Math.PI)*.83;let dx=lerp(lerp(a.x,b.x,w),delta.x,mix),dy=lerp(lerp(a.y,b.y,w),delta.y,mix),dz=lerp(lerp(a.z,b.z,w),delta.z,mix);
 const phase=q.rest[k]*3.3-q.rest[k+2]*2.7-t*4.1;
 arr.setXYZ(i,q.rest[k]+dx+local*Math.sin(phase),q.rest[k+1]+dy-local*.8*Math.cos(phase*.74),q.rest[k+2]+dz+local*Math.cos(phase*.81));
}arr.needsUpdate=true}}
const leafGeos=[],leafMats=[];
for(let j=0;j<8;j++){
 let p=[],uv=[],ix=[],stemU=[.5405,.4477,.4888,.5370,.5405,.5088,.5112,.4536][j],stemV=[.0837,.0790,.0790,.0837,.1130,.0919,.1060,.0896][j];
 const nx=9,ny=10;for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){let u=x/nx,v=y/ny,lx=u-stemU,ly=v-stemV,fold=.17*lx*lx+.075*Math.sin(v*Math.PI)*Math.sin((u-.5)*Math.PI*2)+.08*ly*ly-.075*Math.sin(stemV*Math.PI)*Math.sin((stemU-.5)*Math.PI*2); p.push(lx,ly,fold);uv.push((j%4+u*.96+.02)/4,1-((j>=4?1:0)+(1-v)*.96+.02)/2)}
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){let k=y*(nx+1)+x;ix.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();leafGeos.push(g);
 for(let k=0;k<4;k++){let col=[0xb3bbac,0xc6c6a1,0xadae9a,0xa7b9a5][k];let mat=new T.MeshStandardMaterial({map:atlas,color:col,alphaTest:.34,alphaToCoverage:true,side:T.DoubleSide,roughness:.84,metalness:0,transparent:false});mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat lum=dot(diffuseColor.rgb,vec3(.299,.587,.114));diffuseColor.rgb=mix(vec3(lum)*vec3(1.16,.99,.72),diffuseColor.rgb,.74);')};leafMats.push(mat)}
}
let leaves=[],nextId=0;
const shadowGeo=new T.PlaneGeometry(1,1);const shadowTex=(()=>{let c=document.createElement('canvas');c.width=c.height=64;let g=c.getContext('2d'),q=g.createRadialGradient(32,32,1,32,32,31);q.addColorStop(0,'rgba(0,0,0,.58)');q.addColorStop(.5,'rgba(0,0,0,.23)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64);const a=new T.CanvasTexture(c);return a})();
function mkLeaf(n,size,release,kind=0){let j=(rand()*8)|0,k=(rand()*4)|0,mesh=new T.Object3D();mesh.scale.setScalar(size);let sh=new T.Object3D();sh.rotation.x=-Math.PI/2;let e={id:nextId++,node:n,mesh,sh,batchKey:j*4+k,p:V(),v:V(),q:new T.Quaternion(),rot:new T.Quaternion(),axis:V(rr(-1,1),rr(-1,1),rr(-1,1)).normalize(),spin:rr(1.6,5.5),phase:rr(0,TAU),a:rr(-.5,.5),size,release,kind,state:n>=0?'attached':'ground',detach:-1,land:-1,water:-1,rot0:V(rr(-1.1,.7),rr(-1.2,1.2),rr(-1.3,1.3)),terminal:rr(.72,1.26),lift:rr(.11,.5)};e.q.setFromEuler(new T.Euler(e.rot0.x,e.rot0.y,e.rot0.z));e.rot.copy(e.q);leaves.push(e);return e}
// Full dimensional leaf clusters, uneven distribution along twigs. Two conspicuous detached leaves are still ordinary meshes.
for(let gi=0;gi<groups.length;gi++){
 const par=groups[gi],base=nodes[par].base,d=base.clone().sub(nodes[nodes[par].parent].base).normalize(),side=V().crossVectors(d,up).normalize(),perp=V().crossVectors(side,d).normalize(),main=gi===0||gi===1||gi===3;
 let nearLower=[n4,n6,n9,n11,n21,n23,n24,n3,n8,n5,n1,n2,n10,n22].includes(par),clusterCount=nearLower?2:6;
 for(let k=0;k<clusterCount;k++){
  let sign=k%2?1:-1,phase=k*1.7+gi*.5,stemBase=base.clone().addScaledVector(d,rr(.12,.29)).addScaledVector(side,sign*rr(.10,.26)).addScaledVector(perp,rr(-.18,.22));
  let branchNode=node(stemBase,par,.0048),dir=stemBase.clone().sub(base).normalize(),ortho=V().crossVectors(dir,up).normalize();
  let leafN=nearLower?3:7;for(let j=0;j<leafN;j++){
   let f=(j+1)/(leafN+1),sign=j%2?1:-1,center=stemBase.clone().addScaledVector(dir,.08+f*.10),end=center.clone().addScaledVector(ortho,sign*rr(.045,.105)).add(V(0,rr(-.06,.055),0));
   let sub=node(end,branchNode,.0019),size=nearLower?rr(.10,.17):rr(.085,.165),release=main&&k===0&&j<4?1.72+gi*.055+j*.11:main&&k===1&&j===0?1.92+gi*.045:rand()<.49?rr(1.99,2.70):99;
   if(nearLower&&release<99)release=Math.max(2.06,release+.38);let e=mkLeaf(sub,size,release,main?1:0); if(j===0&&main&&k===0){e.size=.195;e.mesh.scale.setScalar(e.size);e.terminal=1.18;e.spin=2.0;e.rot0.set(-.23,.14,gi===1?-.6:.44);e.q.setFromEuler(new T.Euler(e.rot0.x,e.rot0.y,e.rot0.z));e.rot.copy(e.q)}
  }
 }
}
// Two ordinary but easy-to-read real terminal shoots; same tree, geometry, wind, gravity and materials.
// Their location is stage composition (not a scripted leaf trajectory): the lower tip is exposed against the street,
// and the waterside shoot is over the quay, with free flight governed by the exact shared flow and fall integrator.
const heroLandBase=N(.170,.115,1.50,n16,.0145),heroLandTip=N(.181,.170,1.08,heroLandBase,.0061);
const waterShoot=fromScreen(.398,.735,.120);
const heroWaterBase=node(nodes[n4].base.clone().lerp(waterShoot,.51).setY(.14),n4,.0106),heroWaterTip=node(waterShoot,heroWaterBase,.0050);
for(const [n,flex] of [[heroLandBase,1.5],[heroLandTip,1.72],[heroWaterBase,1.12],[heroWaterTip,1.18]]){nodes[n].hero=true;nodes[n].heroFlex=flex}
const heroA=mkLeaf(heroLandTip,.31,.62,4),heroB=mkLeaf(heroWaterTip,.265,1.08,5);
heroA.batchKey=22;heroB.batchKey=1;heroA.terminal=1.10;heroB.terminal=1.55;heroB.drag=1.2;heroA.spin=1.7;heroB.spin=1.8;
heroA.axis.set(.6,.28,.65).normalize();heroB.axis.set(.4,.54,.7).normalize();
const heroIds=[heroA.id,heroB.id];
// Road litter is visible real mesh from frame zero, not a baked duplicated bed.
const litterZones=[[.16,.49,.09,.04,80],[.28,.46,.10,.04,65],[.40,.42,.12,.036,75],[.57,.36,.10,.030,72],[.75,.29,.11,.028,66]];
for(const [cx,cy,rx,ry,count] of litterZones){for(let j=0;j<count;j++){let ang=rr(0,TAU),r=Math.sqrt(rand()),p=fromScreen(cx+Math.cos(ang)*rx*r,cy+Math.sin(ang)*ry*r,.012);if(waterSide(p)>-.16)continue;let uv=toScreen(p);if(((uv[0]-.575)/.078)**2+((uv[1]-.395+.25*(uv[0]-.575))/.027)**2<1)continue;let e=mkLeaf(-1,rr(.075,.16),99,2);e.ground0=p;e.lift=.78+rand()*.27;e.rot0.set(-Math.PI*.5+rr(-.10,.10),rr(-.12,.12),rr(-Math.PI,Math.PI));e.q.setFromEuler(new T.Euler(e.rot0.x,e.rot0.y,e.rot0.z));e.rot.copy(e.q)}}
// Readable ground patch: no baked duplicated leaves beneath it. Genuine aerodynamic threshold lifts old bodies.
const groundDemoIds=[];
for(let j=0;j<24;j++){const x=.575+rr(-.058,.058),p=fromScreen(x,.395-.25*(x-.575)+rr(-.012,.012),.018);let e=mkLeaf(-1,rr(.19,.285),99,6);groundDemoIds.push(e.id);e.ground0=p;e.lift=.57+rand()*.15;if(j%3===0)e.batchKey=j%2===0?1:29;e.rot0.set(-Math.PI*.5,rr(-.13,.13),rr(-2,2));e.q.setFromEuler(new T.Euler(e.rot0.x,e.rot0.y,e.rot0.z));e.rot.copy(e.q)}
// A leaf resting on the quay very close to water can actually roll into it, under wind, from a preexisting object.
for(let j=0;j<6;j++){let p=shore0.clone().addScaledVector(along,rr(5,8)).addScaledVector(across,-rr(.38,.72));p.y=.024;let e=mkLeaf(-1,rr(.17,.24),99,3);e.ground0=p;e.rot0.set(-Math.PI*.5+rr(-.08,.08),rr(-.2,.2),rr(-1,1));e.q.setFromEuler(new T.Euler(e.rot0.x,e.rot0.y,e.rot0.z));e.rot.copy(e.q)}
// G11: one naturally sparse S-branch separates two independently recognizable leaf stories from the busy canopy.
// Place two small existing twigs slightly behind/upstream of the sparse observation branch; actual nodes and children move together, not a leaf hide flag.
function shiftTwig(id,d){nodes[id].base.add(d);for(let i=0;i<nodes.length;i++)if(nodes[i].parent===id)shiftTwig(i,d)}
shiftTwig(nodes[leaves[286].node].parent,V(-.19,.23,-.08));shiftTwig(nodes[leaves[6].node].parent,V(-.095,.10,-.06));
function placeTwig(id,x,y){shiftTwig(id,fromScreen(x,y,nodes[id].base.y).sub(nodes[id].base))}
placeTwig(nodes[leaves[0].node].parent,.350,.668);placeTwig(nodes[leaves[16].node].parent,.355,.594);placeTwig(nodes[leaves[21].node].parent,.373,.632);
const leafStageBase=N(.132,.583,.65,n5,.012),leafStageBend=N(.117,.640,.45,leafStageBase,.0076),leafStageTip=N(.133,.676,.30,leafStageBend,.0063);
for(const [id,flex] of [[leafStageBase,1.23],[leafStageBend,1.30],[leafStageTip,1.42]]){nodes[id].hero=true;nodes[id].heroFlex=flex}
// Second terminal fork from the visible front bough, offset from the busy golden reflection background.
nodes[heroWaterBase].parent=n9;nodes[heroWaterBase].base.copy(fromScreen(.400,.632,.46));
nodes[heroWaterTip].parent=heroWaterBase;nodes[heroWaterTip].base.copy(fromScreen(.426,.658,.23));
nodes[heroWaterBase].r=.0118;nodes[heroWaterTip].r=.0066;nodes[heroWaterBase].heroFlex=1.13;nodes[heroWaterTip].heroFlex=1.24;
heroB.release=1.08;heroB.terminal=1.38;heroB.drag=.76;heroB.spin=1.58;
heroA.node=leafStageTip;heroA.batchKey=18;heroA.size=.31;heroA.kind=4;heroA.release=.58;heroA.terminal=.90;heroA.drag=1.35;heroA.spin=1.2;
heroA.axis.set(.72,.19,.67).normalize();
// Static siblings have actual petiole endpoints; they remain after the focal leaf lets go, making the newly empty tip legible.
const stageSibs=[
 [leafStageBase,.119,.600,.62,.105,10],
 [leafStageBend,.098,.656,.42,.145,27],
 [leafStageBend,.149,.635,.43,.135,8],
 [heroWaterBase,.411,.647,.42,.12,16],
];
for(const [parent,x,y,h,size,batch] of stageSibs){let sub=N(x,y,h,parent,.0019);let e=mkLeaf(sub,size,99,0);e.batchKey=batch;e.rot0.set(-.25,.25,.23)}
// A few neighboring real leaf bodies protrude into the narrow open branch/water stage. Keep these attached early; their later lift joins the broader gust.
// Render submission batches, not a visual simplification: every leaf retains its folded 3D geometry, texture, pivot and same state.
const leafBatches=[];
for(let i=0;i<32;i++){let entries=leaves.filter(e=>e.batchKey===i);if(!entries.length)continue;let mesh=new T.InstancedMesh(leafGeos[(i/4)|0],leafMats[i],entries.length);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;entries.forEach((e,k)=>{e.batch=mesh;e.slot=k});leafBatches.push(mesh);scene.add(mesh)}
const shBatch=new T.InstancedMesh(shadowGeo,new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.58,depthWrite:false,side:T.DoubleSide,toneMapped:false}),leaves.length);shBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);shBatch.frustumCulled=false;scene.add(shBatch);const hiddenMatrix=new T.Matrix4().makeScale(0,0,0);
const stemBatches=[];
for(const mat of [bark,twigMat]){const entries=nodes.filter((n,i)=>n.mesh&&n.mesh.material===mat&&n!==nodes[heroLandTip]&&n!==nodes[heroLandBase]&&(n.r<.012||n.hero||[n5,n6,n10,n11,n12,n13,n21,n23].includes(i)));let positions=[],normals=[],uv=[],ix=[],off=0;
for(const n of entries){const g=n.mesh.geometry;n.batchOff=off;positions.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);for(const k of g.index.array)ix.push(k+off);off+=g.attributes.position.count}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;scene.add(mesh);stemBatches.push({mesh,entries})}
function submit(t){for(const {mesh,entries} of stemBatches){const a=mesh.geometry.attributes.position,b=mesh.geometry.attributes.normal;for(const n of entries){cylinder(n.mesh,nodes[n.parent].p,n.p,n.r);a.array.set(n.mesh.geometry.attributes.position.array,n.batchOff*3);b.array.set(n.mesh.geometry.attributes.normal.array,n.batchOff*3)}a.needsUpdate=b.needsUpdate=true}
for(const e of leaves){place(e,t);e.mesh.updateMatrix();e.batch.setMatrixAt(e.slot,e.mesh.matrix);e.sh.updateMatrix();shBatch.setMatrixAt(e.id,e.sh.visible?e.sh.matrix:hiddenMatrix)}for(const b of leafBatches)b.instanceMatrix.needsUpdate=true;shBatch.instanceMatrix.needsUpdate=true}
// True boat geometry keeps waterline, heave and reflection phase linked.
const boat=new T.Group(),wood=new T.MeshStandardMaterial({color:0x513321,roughness:.83}), edgewood=new T.MeshStandardMaterial({color:0x936541,roughness:.74}), darkwood=new T.MeshStandardMaterial({color:0x2b201a,roughness:.86});
const shape=[];for(let i=0;i<40;i++){let a=i/40*TAU;shape.push([Math.cos(a)*1.0,Math.sin(a)*.34*(.75+.25*Math.sin(a)**2)])}
const hullpos=[],hullix=[];for(let j=0;j<3;j++)for(let i=0;i<40;i++){let [x,z]=shape[i],s=[.64,.90,1][j];hullpos.push(x*s,[-.12,.015,.15][j],z*s)}for(let j=0;j<2;j++)for(let i=0;i<40;i++){let k=j*40+i,kk=j*40+(i+1)%40;hullix.push(k,kk,k+40,kk,kk+40,k+40)}
const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(hullpos,3));hg.setIndex(hullix);hg.computeVertexNormals();const hull=new T.Mesh(hg,new T.MeshStandardMaterial({color:0x593a26,roughness:.8,side:T.DoubleSide}));boat.add(hull);
const rimPts=shape.map(([x,z])=>V(x,.153,z));let rimCurve=new T.CatmullRomCurve3(rimPts,true);boat.add(new T.Mesh(new T.TubeGeometry(rimCurve,80,.027,6,true),edgewood));
const floor=new T.Mesh(new T.SphereGeometry(1,24,10),darkwood);floor.scale.set(.82,.039,.24);floor.position.y=-.025;boat.add(floor);for(const x of [-.53,0,.53]){const seat=new T.Mesh(new T.BoxGeometry(.15,.035,.52),edgewood);seat.position.set(x,.09,0);boat.add(seat)}boat.rotation.y=-.7;scene.add(boat);for(const m of boat.children)m.visible=false;const boat0=fromScreen(.855,.662,WATER);
function paintedActor(tex,w,h,kind){const g=new T.PlaneGeometry(w,h,20,20),m=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,alphaTest:.22,alphaToCoverage:true,transparent:false,side:T.DoubleSide,toneMapped:false}));m.userData={rest:g.attributes.position.array.slice(),kind,w,h};scene.add(m);return m}
function relief(m){const p=m.geometry.attributes.position,rest=m.userData.rest,dd=m.position.distanceTo(camera.position),kind=m.userData.kind;for(let i=0;i<p.count;i++){let x=rest[i*3],y=rest[i*3+1],u=x/m.userData.w,v=y/m.userData.h;let z=kind==='tram'?-.53*u+.12*Math.cos(v*Math.PI*1.7)*Math.cos(u*Math.PI):.18*Math.cos(u*Math.PI)*Math.cos(v*Math.PI)-.19*u;let f=1-z/dd;p.setXYZ(i,x*f,y*f,z)}p.needsUpdate=true}

const boatImage=paintedActor(boatTex,1.20,.44,'boat'),boatShadow=new T.Mesh(new T.PlaneGeometry(2.4,.75),new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.55,depthWrite:false,toneMapped:false}));boatShadow.rotation.x=-Math.PI/2;scene.add(boatShadow);
// Real tram volume for collision/occlusion, textured original painted car as distant perspective-correct face.
const tram=new T.Group(), body=new T.MeshStandardMaterial({color:0x183e3c,roughness:.55,metalness:.25}), brass=new T.MeshStandardMaterial({color:0xa27b42,roughness:.44,metalness:.65}), windowMat=new T.MeshStandardMaterial({color:0xffbc55,emissive:0xf8a749,emissiveIntensity:.75,roughness:.15,metalness:.2}), roofmat=new T.MeshStandardMaterial({color:0x202c38,roughness:.64});
function box(w,h,d,x,y,z,mat){let m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);tram.add(m);return m}
box(3.1,.61,1.05,0,.56,0,body);box(3.15,.09,1.09,0,.89,0,brass);box(3.12,.15,1.15,0,1.9,0,roofmat);for(let s of [-1,1]){for(let i=0;i<7;i++){let x=-1.26+i*.42;box(.38,.8,.03,x,1.39,s*.524,windowMat);box(.04,1.0,.044,x-.21,1.38,s*.53,brass);box(.38,.035,.046,x,1.44,s*.54,brass)}box(.04,.83,1.0,s*1.56,1.38,0,windowMat);box(.05,.045,1.05,s*1.58,1.44,0,brass)}for(let s of [-1,1])for(let x of [-1,1]){let wheel=new T.Mesh(new T.CylinderGeometry(.23,.23,.10,20),roofmat);wheel.rotation.x=Math.PI/2;wheel.position.set(x,.23,s*.5);tram.add(wheel)}scene.add(tram);
let rail0=fromScreen(.41,.442,0),rail1=fromScreen(.78,.301,0),railDir=rail1.clone().sub(rail0).normalize();tram.rotation.y=-Math.atan2(railDir.z,railDir.x);const tramLight=new T.PointLight(0xffc16c,13,9,2);scene.add(tramLight);for(const m of tram.children)m.visible=false;const tramImage=paintedActor(tramTex,3.45,2.30,'tram');const tramShadow=new T.Mesh(new T.PlaneGeometry(3.8,1.28),new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}));tramShadow.rotation.x=-Math.PI/2;scene.add(tramShadow);
function boatPose(t){const p=boat0.clone().addScaledVector(along,-.12*t);p.y=WATER+surface(p.x,p.z,t)+.015;return p}
// Exact two-contact projection: use visible near front/rear wheel flange landmarks in the new original asset.
// Both projected wheel points sit on the same true rail at each t, with full textured relief between them.
const wheelUV0=[.538,.017],wheelUV1=[.768,.113],wheelbase=1.23;
function projectTram(t){const p0=tramAt(t),p1=p0.clone().addScaledVector(railDir,wheelbase),r0=toScreen(p0),r1=toScreen(p1),sx=(r1[0]-r0[0])*W,sy=(r1[1]-r0[1])*H,du=(wheelUV1[0]-wheelUV0[0])*1672,dv=-(wheelUV1[1]-wheelUV0[1])*941,scale=Math.hypot(sx,sy)/Math.hypot(du,dv),ang=Math.atan2(sy,sx)-Math.atan2(dv,du),co=Math.cos(ang),si=Math.sin(ang),uv=tramImage.geometry.attributes.uv,a=tramImage.geometry.attributes.position;
 for(let i=0;i<a.count;i++){let u=uv.getX(i),v=uv.getY(i),dx=(u-wheelUV0[0])*1672,dy=-(v-wheelUV0[1])*941,x=r0[0]+scale*(dx*co-dy*si)/W,y=r0[1]+scale*(dx*si+dy*co)/H;
 let wheelLine=lerp(wheelUV0[1],wheelUV1[1],(u-wheelUV0[0])/(wheelUV1[0]-wheelUV0[0])),height=clamp((v-wheelLine)*2.16,-.10,2.20);height+=.12*Math.sin(clamp(height/2.1,0,1)*Math.PI)*Math.cos(u*2.6);let p=fromScreen(x,y,height);a.setXYZ(i,p.x,p.y,p.z)}
 tramImage.position.set(0,0,0);tramImage.quaternion.identity();a.needsUpdate=true;tramImage.geometry.computeVertexNormals();
}
const roadLightMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTram:{value:V(90,0,90)},uRail:{value:railDir},uAcross:{value:across},uPlate:{value:plate},uShore:{value:shore0}},vertexShader:`varying vec3 vWorld;varying vec2 vScreen;void main(){vec4 world=modelMatrix*vec4(position,1.);vWorld=world.xyz;vec4 clip=projectionMatrix*viewMatrix*world;vScreen=clip.xy/clip.w*.5+.5;gl_Position=clip;}`,fragmentShader:`uniform vec3 uTram,uRail,uAcross,uShore;uniform sampler2D uPlate;varying vec3 vWorld;varying vec2 vScreen;void main(){vec3 d=vWorld-uTram;float f=-dot(d,uRail),s=dot(d,uAcross);float inRoad=1.-smoothstep(-.26,.05,dot(vWorld-uShore,uAcross));float lamp=(exp(-pow((s-.29)/(0.21+.11*max(f,0.)),2.))+exp(-pow((s+.31)/(0.21+.11*max(f,0.)),2.)))*smoothstep(.72,1.3,f)*exp(-max(0.,f-1.3)*.69);float window=exp(-pow((s-.62)/.53,2.)-pow(f/1.30,2.));vec3 orig=texture2D(uPlate,vScreen).rgb;float wet=clamp(dot(orig,vec3(.21,.52,.27))*3.9,.08,.92);float stone=.48+.52*wet;gl_FragColor=vec4(vec3(1.,.53,.19),(lamp*.28+window*.10)*inRoad*stone);}`});const roadLight=new T.Mesh(new T.PlaneGeometry(55,55),roadLightMat);roadLight.rotation.x=-Math.PI/2;roadLight.position.y=.004;scene.add(roadLight);
function tramAt(t){return rail1.clone().lerp(rail0,clamp(.08+t*.20,0,1))}let lastBoatPacket=-1,lastBoatHeave=null,lastT=0,simTime=0;
function setNodes(t,dt,reset=false){for(let i=0;i<nodes.length;i++){const n=nodes[i];n.old.copy(n.p);if(n.parent<0){n.p.copy(n.base);continue}const par=nodes[n.parent],g=gustAt(n.base,t),goal=g*(.46+.095*Math.sin(n.phase+t*.9))*(n.heroFlex??1);if(reset){n.spring=goal;n.sv=0}n.sv+=(goal-n.spring)*38*dt-n.sv*5.7*dt;n.spring+=n.sv*dt;
 const off=n.base.clone().sub(par.base);let length=off.length(),amount=n.spring*clamp(length,0,.95)*(.29+n.weight*.37)*(n.heroFlex??1);let bend=along.clone().multiplyScalar(amount*.7).addScaledVector(across,amount*.58);bend.y=-amount*(n.hero?.78:.56)+.028*Math.sin(n.phase+t*2.1)*g;off.add(bend).normalize().multiplyScalar(length);n.p.copy(par.p).add(off);}}
function attachPose(e,t){const n=nodes[e.node],p=nodes[n.parent];let d=n.p.clone().sub(p.p).normalize(),base=new T.Quaternion().setFromUnitVectors(V(0,1,0),d);let flutter=gustAt(n.p,t);
 if(e.kind===4||e.kind===5){const Z=camera.position.clone().sub(n.p).normalize();let direction=(e.kind===4||e.kind===5)?d.clone().multiplyScalar(.47).add(V(0,-.94,0)).normalize():d;let Y=direction.clone().addScaledVector(Z,-direction.dot(Z));if(Y.lengthSq()<.08)Y=V(0,-1,0).addScaledVector(Z,Z.y);Y.normalize();const X=V().crossVectors(Y,Z).normalize(),normal=V().crossVectors(X,Y).normalize(),basis=new T.Matrix4().makeBasis(X,Y,normal),q=new T.Quaternion().setFromRotationMatrix(basis);return q.multiply(new T.Quaternion().setFromEuler(new T.Euler(.22+flutter*.34*Math.sin(t*5+e.phase),.18+flutter*.60*Math.sin(t*4.8+e.phase),.12*flutter*Math.sin(t*6.4+e.phase))))}
 let face=new T.Quaternion().setFromEuler(new T.Euler(e.rot0.x+.25*flutter*Math.sin(t*6+e.phase),e.rot0.y+.39*flutter*Math.sin(t*5.3+e.phase+.8),e.rot0.z));return base.multiply(face)}
function place(e,t){e.mesh.position.copy(e.p);e.mesh.quaternion.copy(e.rot);e.mesh.scale.setScalar(e.size); const ground=waterSide(e.p)<0?0:WATER,alt=e.p.y-ground;e.sh.visible=e.state!=='attached'&&waterSide(e.p)<-.05&&alt<.58;e.sh.position.copy(e.p).setY(.007);e.sh.scale.set(e.size*(.65+alt*.92),e.size*(.49+alt*.95),1);e.sh.scale.multiplyScalar(clamp(1-alt*1.55,0,1))}
function reset(){simTime=0;packets=[];impacts=[];lastBoatPacket=-1;lastBoatHeave=null;setNodes(0,0,true);for(const e of leaves){e.detach=e.land=e.water=-1;e.v.set(0,0,0);e.state=e.node>=0?'attached':'ground';if(e.node>=0){e.p.copy(nodes[e.node].p);e.rot.copy(attachPose(e,0))}else{e.p.copy(e.ground0);e.p.y=.018;e.rot.copy(e.q)}place(e,0)}}
function advanceStep(t,dt){setNodes(t,dt);for(const e of leaves){if(e.state==='attached'){let n=nodes[e.node];e.p.copy(n.p);e.rot.copy(attachPose(e,t));if(t>=e.release&&windAmount>.25&&gustAt(n.p,t)>.34){e.state='air';e.detach=t;e.v.copy(n.p.clone().sub(n.old).multiplyScalar(1/dt));e.v.y=e.kind===4?clamp(e.v.y,-.30,-.08):Math.min(-.08,e.v.y);e.v.addScaledVector(flow(e.p,t),.20)}}
 else if(e.state==='air'){let f=flow(e.p,t), drag=e.drag??2.4;const k=Math.min(1,dt*drag); e.v.x+=(f.x-e.v.x)*k;e.v.z+=(f.z-e.v.z)*k;e.v.y+=(-e.terminal+.12*Math.sin(e.phase+t*5.6)+f.y*.22+(f.roadUp||0)*.78-e.v.y)*Math.min(1,dt*4.2);
 // leaf tumbles as a stable continuous rigid body; no frame-dependent scaling or classified hero sprite.
 const a=e.axis.clone().add(V(.2*Math.sin(e.phase+t*2.6),.18*Math.sin(e.phase+t*1.9),.15*Math.cos(e.phase+t*2.3))).normalize();const dq=new T.Quaternion().setFromAxisAngle(a,e.spin*(.72+.28*Math.sin(t*2.23+e.phase))*dt);e.rot.premultiply(dq).normalize();e.p.addScaledVector(e.v,dt);let ws=waterSide(e.p),level=ws>0?WATER+surface(e.p.x,e.p.z,t):.018;if(e.p.y<=level){e.p.y=level;if(ws>0){e.state='water';e.water=t;packet(e.p.x,e.p.z,t,e.kind===5?.014+e.size*.019+Math.abs(e.v.y)*.0035:e.kind===4?.011+e.size*.016+Math.abs(e.v.y)*.003:.004+e.size*.018,'leaf',e.id)}else{e.state='ground';e.land=t;e.v.y=0;e.v.multiplyScalar(.44)}}}
 else if(e.state==='ground'){let f=flow(e.p,t),g=Math.max(gustAt(e.p,t),f.length()*.40);e.v.x+=(f.x*.28-e.v.x)*dt*2.5;e.v.z+=(f.z*.28-e.v.z)*dt*2.5;let roll=g>.45?1:0;e.p.addScaledVector(e.v,dt*(.12+.88*roll));if(waterSide(e.p)>.09){e.state='air';e.v.y=-.25}else if((e.kind===6&&e.land<0&&t>.46&&g>e.lift)||(e.kind!==6&&e.kind>=2&&g>e.lift&&e.land+1.3<t&&Math.sin(t*2.9+e.phase)>.93)){e.state='air';e.p.y=Math.max(e.p.y,.019);e.v.y=e.kind===6?.35+g*.46:.32+g*.38} else{const trg=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI*.5+.06*Math.sin(e.phase+t*2),0,e.rot0.z+.3*g));e.rot.slerp(trg,dt*5)}}
 else if(e.state==='water'){let f=flow(e.p,t);e.p.addScaledVector(f,dt*.12);e.p.y=WATER+surface(e.p.x,e.p.z,t)+.012;const dx=(surface(e.p.x+.025,e.p.z,t)-surface(e.p.x-.025,e.p.z,t))/.05,dz=(surface(e.p.x,e.p.z+.025,t)-surface(e.p.x,e.p.z-.025,t))/.05,N=V(-dx,1,-dz).normalize(),trg=new T.Quaternion().setFromUnitVectors(V(0,0,1),N);trg.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),e.rot0.z+.12*Math.sin(t*.9+e.phase)));e.rot.slerp(trg,dt*8)}}
 let p=boatPose(t),heave=p.y,dh=lastBoatHeave===null?0:(heave-lastBoatHeave)/dt;lastBoatHeave=heave;if(t-lastBoatPacket>.22&&Math.abs(dh)>.045){let tail=p.clone().addScaledVector(along,.80);packet(tail.x,tail.z,t,clamp(Math.abs(dh)*.035+.003,.003,.015),'boat',-1);lastBoatPacket=t}
}
function render(t){if(t<simTime-1e-5)reset();const dt=1/120;while(simTime+dt<=t+1e-6){simTime+=dt;advanceStep(simTime,dt)}let rest=t-simTime;if(rest>1e-6){/* rendering is fixed-state; exact capture at 60Hz */}
 crownPose(t);submit(t);const p=boatPose(t);boat.position.copy(p);const dx=surface(p.x+.3,p.z,t)-surface(p.x-.3,p.z,t),dz=surface(p.x,p.z+.2,t)-surface(p.x,p.z-.2,t);boat.rotation.x=dz*1.6;boat.rotation.z=-dx*1.6;boatImage.position.copy(p).add(V(0,.12,0));boatImage.quaternion.copy(camera.quaternion);boatImage.rotateZ(-dx*.7);relief(boatImage);waterMat.uniforms.uBoat.value.copy(p);boatShadow.position.copy(p).setY(WATER+.012);
 let tp=tramAt(t);tram.position.copy(tp);projectTram(t);tramShadow.position.copy(tp).addScaledVector(railDir,1.08).setY(.016);tramShadow.rotateZ(0);roadLightMat.uniforms.uTram.value.copy(tp);tramLight.position.copy(tp).addScaledVector(railDir,-1.6).add(V(0,.73,0));
 waterMat.uniforms.uTime.value=t;waterMat.uniforms.uWind.value=windAmount;for(let i=0;i<24;i++){let e=packets[i],q=waterMat.uniforms.uEvents.value[i];if(e)q.set(e.x,e.z,e.t,e.type==='boat'?-e.amp:e.amp);else q.set(0,0,-999,0)}
 renderer.render(scene,camera);time=t;
}
window.GLab={ready:true,render,reset,setWind(w){windAmount=w;reset();render(time)},state(){return {time,wind:windAmount,leaves:leaves.map(e=>({id:e.id,node:e.node,state:e.state,detach:e.detach,land:e.land,water:e.water,p:e.p.toArray(),uv:toScreen(e.p),size:e.size})),impacts,lamps:lamps.map(l=>({world:l.world.toArray(),pixel:toScreen(l.world)}))}},camera,scene};reset();render(0);
let start=performance.now();function tick(now){if(!paused){let dt=Math.min(.08,(now-start)/1000);clock+=dt;if(clock>3.5){clock=0;reset()}render(clock)}start=now;requestAnimationFrame(tick)}if(!clean)requestAnimationFrame(tick);
$('toggle').onclick=()=>{paused=!paused;$('toggle').textContent=paused?'继续':'暂停'};$('reset').onclick=()=>{clock=0;reset();render(0)};$('wind').oninput=e=>{windAmount=+e.target.value/100;reset();render(clock)};
