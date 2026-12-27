(function(root){
'use strict';
const P=typeof module!=='undefined'?require('./physics.js'):root.M5Physics;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)};
function leafMesh(rig,coords,reflect,t){if(reflect)coords=coords.map(v=>[v[0],2*P.wind(rig,v[0],v[2],t)-v[1],v[2]]);
 let a=new Float32Array(rig.tri.length*3*8),j=0;
 for(let tri of rig.tri){let n=norm(cross(sub(coords[tri[1]],coords[tri[0]]),sub(coords[tri[2]],coords[tri[0]])));for(let id of tri){a.set([...coords[id],rig.uv[id][0]/(rig.size[0]-1),rig.uv[id][1]/(rig.size[1]-1),...n],j);j+=8}}return a;
}
function branchMesh(rig,shot,t){let [a,C]=shot.branch(t),cs=Math.cos(a),sn=Math.sin(a),sc=rig.world.SC,size=rig.branchSize,pivot=rig.branchPivot;let data=[];
 const pts=[[0,0],[size[0],0],[0,size[1]],[size[0],size[1]]];let pos=pts.map(([x,y])=>[C[0]+(cs*(x-pivot[0])-sn*(y-pivot[1]))*sc,C[1]+(sn*(x-pivot[0])+cs*(y-pivot[1]))*sc,1]);
 for(let i of [0,1,2,2,1,3])data.push(...pos[i],pts[i][0]/size[0],pts[i][1]/size[1],0,0,-1);return new Float32Array(data)
}
function scene(rig,shot,t){let [pos,pose]=shot.advance(t),coords=P.geometry(rig,rig.uv,pos,pose),wet=shot.status==='wet';return {pos,pose,wet,reflection:t>1.68&&pos[1]<.12?leafMesh(rig,coords,true,t):null,branch:branchMesh(rig,shot,t),leaf:leafMesh(rig,coords,false,t)}}
const api={scene,leafMesh,branchMesh};if(typeof module!=='undefined')module.exports=api;else root.M5Scene=api;
})(typeof window!=='undefined'?window:globalThis);
