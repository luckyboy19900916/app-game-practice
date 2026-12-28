"""Export actual G12 fixed-step state to Blender CPU. No browser, no GPU, no invented state."""
from pathlib import Path
import re,subprocess,gzip,json
root=Path(__file__).resolve().parents[2];s=(root/'g.js').read_text()
s=s.replace("import * as T from './vendor/three.module.min.js';","import * as T from '../../vendor/three.module.min.js';\nconst window=globalThis,location={search:'?clean=1'},document={body:{classList:{add(){}}},getElementById(){return {}}};")
s=re.sub(r"const renderer=new T\.WebGLRenderer\(.*?;renderer\.shadowMap\.type=T\.PCFSoftShadowMap;", "const renderer={render(){}};",s,count=1)
s=re.sub(r"const \[atlas,plate,boatTex,tramTex,waterTex,crownTex,branchTex\]=await Promise\.all\(.*?;waterTex\.wrapS=waterTex\.wrapT=T\.RepeatWrapping;", "const [atlas,plate,boatTex,tramTex,waterTex,crownTex,branchTex]=Array.from({length:7},()=>new T.Texture());",s,count=1)
s=re.sub(r"const shadowTex=\(\(\)=>\{.*?\}\)\(\);","const shadowTex=new T.Texture();",s,count=1)
s+=r'''
function geo(g){return {v:Array.from(g.attributes.position.array),uv:g.attributes.uv?Array.from(g.attributes.uv.array):[],ix:g.index?Array.from(g.index.array):Array.from({length:g.attributes.position.count},(_,i)=>i)}}
function actor(m){return {p:m.position.toArray(),q:m.quaternion.toArray(),v:Array.from(m.geometry.attributes.position.array)}}
const meta={camera:{p:camera.position.toArray(),q:camera.quaternion.toArray(),fov:camera.fov},width:1280,height:720,
 shore:shore0.toArray(),shore1:shore1.toArray(),along:along.toArray(),across:across.toArray(),rail:railDir.toArray(),water:WATER,lamps:lamps.map(e=>e.world.toArray()),waves,wind:windAmount,
 leafGeos:leafGeos.map(geo),leafMats:leafMats.map(m=>m.color.toArray()),leafStatic:leaves.map(e=>({id:e.id,batch:e.batchKey,size:e.size,node:e.node})),
 stemStatic:nodes.map((n,i)=>({parent:n.parent,r:n.r,phase:n.mesh?n.mesh.userData.phase:0,bark:n.mesh?n.mesh.material===bark:false,visible:stemBatches.some(batch=>batch.entries.includes(n))})),crownStatic:crowns.map(c=>({...geo(c.mesh.geometry),brightness:c.brightness,texName:c.texName})),wheelbase,wheelUV0,wheelUV1,heroIds,groundDemoIds,reflectors,
 actorStatic:{tram:geo(tramImage.geometry),boat:geo(boatImage.geometry)},occluders:scene.children.filter(m=>m.isMesh&&m.material.map===plate).map(m=>geo(m.geometry))};
const frames=[];
for(let i=0;i<=105;i++){
 const t=i/30;GLab.render(t);
 frames.push({t,leaves:leaves.map(e=>[...e.p.toArray(),...e.rot.toArray(),e.state==='attached'?0:e.state==='air'?1:e.state==='ground'?2:3,e.detach,e.land,e.water]),
 nodes:nodes.map(n=>n.p.toArray()),crowns:crowns.map(c=>Array.from(c.mesh.geometry.attributes.position.array)),packets:packets.map(e=>[e.x,e.z,e.t,e.amp,e.type==='boat'?1:0]),
 actors:{tram:actor(tramImage),boat:actor(boatImage)},tram:tramAt(t).toArray(),boat:boatPose(t).toArray()});
}
console.log(JSON.stringify({meta,frames}));
'''
f=root/'qa/g12-cpu/export-g12.mjs';f.write_text(s)
out=root/'qa/g12-cpu/G12-real-state.json.gz'
proc=subprocess.Popen(['node',str(f)],stdout=subprocess.PIPE)
with gzip.open(out,'wb',compresslevel=5) as g:
 while chunk:=proc.stdout.read(1024*1024):g.write(chunk)
if proc.wait()!=0:raise RuntimeError('actual simulation export failed')
with gzip.open(out,'rt') as i:q=json.load(i)
print('state frames',len(q['frames']),'leaves',len(q['meta']['leafStatic']),'nodes',len(q['meta']['stemStatic']),'occluders',len(q['meta']['occluders']),'asset geometry',len(q['meta']['leafGeos']))
print(out,out.stat().st_size)
