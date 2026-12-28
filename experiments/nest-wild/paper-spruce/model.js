(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Spruce=api})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const PI=Math.PI, TAU=2*PI, pitch=.23, sinP=Math.sin(pitch), cosP=Math.cos(pitch);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const mod=(v,b)=>((v%b)+b)%b;
  const mix=(a,b,t)=>a+(b-a)*t;
  function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
  function grow(seed=82117){
    const rand=rng(seed);const b=[],p=[],r=(a,z)=>mix(a,z,rand()), trunk=[];
    const add=(x,y,z,w,h,angle,yaw,v,tier,root)=>p.push({id:p.length,x,y,z,w,h,angle,yaw,v,tier,root});
    for(let s=0;s<=10;s++){const t=s/10;trunk.push({x:Math.sin(t*6.2)*.075,y:t*4.8,z:Math.sin(t*4.1+.9)*.04})}
    for(let tier=0; tier<22; tier++){
      const u=tier/22,y=.43+4.18*u;
      const envelope=(1.47*Math.pow(1-u,.99)+.02)*(.89+.18*Math.sin(tier*1.43+1));
      const count=Math.round(mix(8,4,u));const off=tier*2.399963;
      for(let k=0;k<count;k++){
        const a=off+k/count*TAU+r(-.155,.155);
        const outline=1-.18*Math.max(0,1-u*2.65)*(.57+.43*Math.sin(k*3.21+tier*2.06)**2);
        const len=envelope*r(.70,1.29)*outline, dy=r(-.13,.24)+u*.09;
        const x=Math.cos(a),z=Math.sin(a), bx=Math.sin(y*1.26)*.075,root={x:bx,y,z:0};
        const mid={x:bx+x*len*.46,y:y-.065*(1-u),z:z*len*.46}, tip={x:bx+x*len,y:y+dy,z:z*len};
        b.push({a:root,m:mid,b:tip,width:(.046-.029*u)*r(.8,1.3),v:rand()});
        for(let j=0;j<5;j++){
          const t=(j+.95)/5.2; const sy=y+dy*t*t-.09*Math.sin(t*PI);
          const sx=bx+x*t*len,sz=z*t*len; const side=(j+k)%2?1:-1;
          const wing=(1-t)*r(.12,.36)*envelope;
          const point=(s,rate)=>{
            const dx=x*t*len-z*s*wing*rate,dz=z*t*len+x*s*wing*rate;
            const height=sy+r(-.105,.1)+u*.03;
            const width=r(.25,.46)*mix(1.04,.39,u)*mix(.94,1.04,t)*(1-.19*Math.max(0,(t-.62)/.38));
            add(bx+dx,height,dz,width,width*r(.24,.40)*(1-.18*t),r(-.12,.32),a+s*.52,rand(),tier,root);
          };
          point(side,1);
          if(t<.72 || rand()>.5)point(-side,r(.32,.86));
        }
      }
    }
    for(let i=0;i<12;i++){const y=4.5+i*.043,w=mix(.13,.022,i/11);add(r(-w/3,w/3),y,r(-w/3,w/3),w,w*.48,r(-.15,.15),r(0,TAU),rand(),26,{x:0,y:4.55,z:0})}
    return{strokes:p,branches:b,trunk,seed};
  }
  // Close several lifted fans into long uneven pools. Each sector is built
  // on the same branch coordinates as the brush details; it is not a billboard.
  function pigmentPlanes(tree){
    const sectors=6, swing=.34;
    const part=[[.35,1.58],[1.10,2.52],[2.10,3.51],[3.10,4.48],[4.0,4.75]];
    const angle=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
    const out=[];
    for(let k=0;k<sectors;k++){
      const phi=k/sectors*TAU+swing,light=Math.cos(phi+.60);
      for(const [j,[low,high]] of part.entries()){
        const wave=.17*Math.sin(k*1.66+j*2.13);
        const lo=low+wave*.84,hi=high+wave;
        const branches=tree.branches.filter(br=>br.a.y>=lo-.15&&br.a.y<=hi+.12&&Math.cos(angle(br.a,br.b)-phi)>.65);
        if(!branches.length)continue;
        const near=(y)=>{
          let best=null,score=Infinity;
          for(const b of branches){
            const q=Math.abs(b.b.y-y)+Math.abs(1-Math.cos(angle(b.a,b.b)-phi))*.52;
            if(q<score){best=b;score=q;}
          }
          return best;
        };
        const point=(y,t,i)=>{
          const br=near(y),u=angle(br.a,br.b),maxR=Math.hypot(br.b.x-br.a.x,br.b.z-br.a.z);
          const a=mix(phi,u,.35)+.16*Math.sin(j*.91+k*1.27+i*1.32);
          const r=maxR*t*(.94+.13*Math.sin(j*1.18+i*1.65+k*2.25));
          return {x:Math.cos(a)*r+br.a.x*.62,y,z:Math.sin(a)*r};
        };
        const h=hi-lo, shape=[
          [0,.20],[.09,.44],[.13,.76],[.26,.91],[.30,.77],[.42,.97],
          [.52,.73],[.65,.92],[.71,.69],[.85,.84],[.90,.52],[1,.30],
          [.87,.07],[.69,-.13],[.54,.03],[.38,-.12],[.23,-.05],[.11,.08]];
        const tips=shape.map(([u,t],i)=>point(lo+u*h,t,i));
        const anchors=branches.flatMap(br=>[.35,.55,.76,1].map(t=>{
          const q=(a,m,b)=>mix(mix(a,m,t),mix(m,b,t),t);
          const x=q(br.a.x,br.m.x,br.b.x),y=q(br.a.y,br.m.y,br.b.y),z=q(br.a.z,br.m.z,br.b.z);
          return{x,y,z,tier:Math.floor(y*22/4.8)};
        }));
        const center={x:tips.reduce((z,p)=>z+p.x,0)/tips.length,y:(lo+hi)*.5,z:tips.reduce((z,p)=>z+p.z,0)/tips.length};
        out.push({tips,anchors,center,light,level:j,angle:phi,id:3600+k*part.length+j});
      }
    }
    return out;
  }
  const washShelf=[[1.01,1.57],[1.58,2.19],[2.15,2.82],[2.82,3.50],[3.47,4.18]];
  function canopyScallops(tree){
    const seats=[];
    for(const [band,[lo,hi]] of washShelf.entries()){
      const all=tree.branches.map((br,i)=>{
        const dx=br.b.x-br.a.x,dz=br.b.z-br.a.z,len=Math.hypot(dx,dz),yaw=Math.atan2(dz,dx);
        return {br,i,len,yaw,score:len*(.75+Math.cos(yaw*1.97+.44*band+i*.72)*.08+br.v*.17)};
      }).filter(({br})=>br.a.y>=lo&&br.a.y<=hi).sort((a,b)=>b.score-a.score||a.i-b.i);
      const picked=[];
      for(const entry of all){
        if(picked.length>=4)break;
        if(picked.every(q=>Math.cos(q.yaw-entry.yaw)<.47))picked.push(entry);
      }
      for(const [j,{br,i,len,yaw}] of picked.entries()){
        const t=.43+.10*Math.sin(i*1.79), light=Math.cos(yaw+.57);
        const body={x:mix(br.a.x,br.b.x,t),y:mix(br.a.y,br.b.y,t)+.019,z:mix(br.a.z,br.b.z,t)};
        seats.push({...body,branchIndex:i,id:4289+i,tier:Math.floor(body.y*22/4.8),yaw,v:br.v,
          w:len*(.69+(j%2)*.075),h:.309-.031*band+.032*Math.cos(i*.9),angle:(br.b.y-br.a.y)/len+.21-.11*(j%3),light,band});
      }
    }
    return seats;
  }
  function liftedBough(mark){
    // A few staggered vertical spaces, not an equal horizontal sawtooth.
    if(mark.y<1.17||mark.y>4.29||mark.tier===26)return true;
    const r=Math.hypot(mark.x,mark.z),a=Math.atan2(mark.z,mark.x);
    if(r<.18+(1-mark.y/5)*.20)return mark.v>.56||mark.id%4===0;
    const step=(mark.y-.88+.13*Math.sin(a*2.1+mark.y*.7)+.09*Math.cos(a*3.3))/.63;
    const room=mod(step,1);
    return room<.54?(mark.v>.57||mark.id%5===0):(mark.v>.94&&mark.id%3===0);
  }
  const lowerWashBands=[[.410,.654],[.655,.872],[.873,1.038]];
  function lowerBoughs(tree){
    const strokes=[];
    for(const [band,[lo,hi]] of lowerWashBands.entries()){
      const candidates=tree.branches.map((br,i)=>{
        const x=br.b.x-br.a.x,z=br.b.z-br.a.z,len=Math.hypot(x,z),yaw=Math.atan2(z,x);
        return {br,i,len,yaw,merit:len*(.69+.30*br.v+.13*Math.sin(i*2.09+band))};
      }).filter(({br})=>br.a.y>=lo&&br.a.y<=hi).sort((a,b)=>b.merit-a.merit||a.i-b.i);
      const chosen=[];
      for(const c of candidates)if(chosen.length<4&&chosen.every(k=>Math.cos(k.yaw-c.yaw)<.53))chosen.push(c);
      for(const [j,{br,i,len,yaw}] of chosen.entries()){
        const k=.43+.084*Math.sin(i*1.69+j*.41),light=Math.cos(yaw+.55);
        const p={x:mix(br.a.x,br.b.x,k),y:mix(br.a.y,br.b.y,k)+.026,z:mix(br.a.z,br.b.z,k)};
        strokes.push({...p,id:7020+i,branchIndex:i,yaw,band,light,tier:Math.floor(p.y*22/4.8),v:br.v,
          w:len*(.56+.12*br.v+.035*Math.sin(i*2.12)),h:.143+.040*br.v+.019*Math.cos(i*2.14),
          angle:(br.b.y-br.a.y)/len+.11-.13*(j%3),brushK:k});
      }
    }
    return strokes;
  }
  function lowerDryLift(mark){
    if(mark.y<.38||mark.y>1.15||Math.hypot(mark.x,mark.z)<.26)return true;
    const az=Math.atan2(mark.z,mark.x);
    const crease=.52+.22*Math.cos(mark.y*22+az*2.35)+.07*Math.sin(mark.y*41-az*3);
    return mark.v>crease&&(mark.id%5!==3||mark.v>.92);
  }
  // Cast shadow, wrap, and sky are whole regions in the same world as the
  // branches. All finished brush families consult this one field.
  function pigmentZone(o){
    const h=clamp(o.y/4.8,0,1), envelope=Math.max(.19,1.38*(1-h));
    const radial=Math.hypot(o.x,o.z)/envelope, direction=(o.x*.78-o.z*.63)/envelope;
    const tilt=-.10+.25*h+.09*Math.sin(h*4.8+.7);
    const v=clamp(.48+.61*direction+tilt-.23*(1-clamp(radial,0,1)),0,1);
    const lo=clamp((v-.12)/.37,0,1),hi=clamp((v-.53)/.38,0,1);
    const tone=2.14+1.69*lo*lo*(3-2*lo)+1.49*hi*hi*(3-2*hi);
    const nearLow=o.y<1.17?clamp((o.z*.77+o.x*.30)/envelope,0,1)*(1-h):0;
    return{v,tone,nearLow,zone:v<.40?'core':v>.59?'sky':'wrap'};
  }
  function connectedGlazes(tree){
    const directions=[
      [-.18,1.16,.23,.38,.64,1.47,.64,0,.58],[-.19,2.19,.15,.34,.98,1.52,.52,0,.56],[-.11,3.19,.12,.36,1.36,1.28,.36,0,.48],
      [.045,1.51,-.04,.46,.74,1.69,.67,1,.48],[.05,2.66,-.045,.40,1.07,1.48,.48,1,.48],
      [.43,1.47,-.34,.87,.88,1.46,.54,2,.44],[.32,2.51,-.27,.82,1.15,1.46,.47,2,.48],[.15,3.49,-.14,.82,1.42,1.05,.37,2,.43],
    ];
    return directions.map(([x,y,z,az,lean,len,thickness,zone,opacity],i)=>{
      const cost=o=>(o.x-x)**2+(o.y-y)**2*.82+(o.z-z)**2;
      const branch=tree.strokes.reduce((p,q)=>cost(q)<cost(p)?q:p);
      const center={x:mix(x,branch.x,.25),y:mix(y,branch.y,.25),z:mix(z,branch.z,.25)};
      const v={x:Math.cos(az)*Math.cos(lean),y:Math.sin(lean),z:-Math.sin(az)*Math.cos(lean)};
      const endpoint=d=>({x:center.x+v.x*len*d,y:center.y+v.y*len*d,z:center.z+v.z*len*d});
      return{branch,center,a:endpoint(-.56),b:endpoint(.48),thickness,zone,opacity,id:8702+i};
    });
  }
  function camera(yaw,zoom=1){return{c:Math.cos(yaw),s:Math.sin(yaw),yaw,zoom}}
  function project(p,c,f){
    const x=p.x*c.c+p.z*c.s, z=-p.x*c.s+p.z*c.c;
    return {x:f.cx+x*f.scale*c.zoom,y:f.base+(-p.y*cosP+z*sinP)*f.scale*c.zoom,z:z*cosP+p.y*sinP,side:x,fr:z};
  }
  function unprojectGround(x,y,c,f){
    const a=(x-f.cx)/(f.scale*c.zoom), b=(y-f.base)/(f.scale*c.zoom*sinP);
    return{x:a*c.c-b*c.s,y:0,z:a*c.s+b*c.c};
  }
  function orientation(brush,c,f){
    const a=project(brush,c,f),d=project({x:brush.x+Math.cos(brush.yaw),z:brush.z+Math.sin(brush.yaw),y:brush.y+brush.angle},c,f);
    let ar=Math.atan2(d.y-a.y,d.x-a.x);
    if(ar>PI/2)ar-=PI;
    if(ar< -PI/2)ar+=PI;
    return ar;
  }
  function sortProjected(points,c,f){return points.map(o=>({o,...project(o,c,f)})).sort((a,b)=>a.z-b.z||a.o.id-b.o.id)}
  function inside(poly,x,y){
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit;
    }
    return hit;
  }
  function nearest(strokes,x,y){
    for(let k=strokes.length-1;k>=0;k--){
      const q=strokes[k];
      if(q.poly){
        if(q.alpha<.25||!inside(q.poly,x,y))continue;
        let nearest=null,fallback=null,dist=Infinity,last=Infinity;
        for(const p of q.anchors){
          const d=(p.x-x)**2+(p.y-y)**2;
          if(d<last){fallback=p.o;last=d;}
          if(d<dist&&inside(q.poly,p.x,p.y)){nearest=p.o;dist=d;}
        }
        if(nearest||fallback)return nearest??fallback;
        continue;
      }
      if(!q.mask||q.w<=0||q.h<=0||q.alpha<=0)continue;
      const dx=x-q.x,dy=y-q.y,c=Math.cos(q.a),s=Math.sin(q.a);
      const u=.5+(dx*c+dy*s)/q.w,v=.5+(dy*c-dx*s)/q.h;
      if(u<0||v<0||u>=1||v>=1)continue;
      const mx=Math.floor(u*q.mask.w),my=Math.floor(v*q.mask.h);
      const opacity=q.mask.rgba[(my*q.mask.w+mx)*4+3]/255*q.alpha;
      if(opacity>=.25)return q.o;
    }
    return null;
  }
  function ornamentAt(branch,id){
    return{id,x:branch.x,y:Math.max(.13,branch.y-.077),z:branch.z,color:mod(id,5),drop:null};
  }
  function launch(ornaments,time){
    return ornaments.map(o=>o.drop?o:{...o,drop:{time,vx:Math.sin(o.id*2.41)*.54,vy:.23+(o.id%3)*.125,vz:Math.cos(o.id*1.87)*.45}});
  }
  function fall(o,time){
    if(!o.drop)return o;
    const t=Math.max(0,(time-o.drop.time)/1000);const y=o.y+o.drop.vy*t-2.7*t*t;
    if(y<.025)return null;
    return{...o,x:o.x+o.drop.vx*t,y,z:o.z+o.drop.vz*t};
  }
  // A fixed oblique light projects each real branch endpoint onto the snow.
  // Aggregate this footprint into bands of joined wash, not individual branch lines.
  function snowprint(tree){
    const end=5.20, count=22, cast=p=>({x:p.x-p.y*1.04,z:p.z+p.y*.59});
    const samples=tree.branches.flatMap(br=>[br.a,br.m,br.b].map(cast));
    const bands=Array.from({length:count},(_,k)=>{
      const t=k/(count-1),x=.69-t*end;
      const near=samples.filter(q=>Math.abs(q.x-x)<.28);
      const center=(.69-x)*.48-.13;
      const ebb=Math.sin(Math.PI*(.035+.94*t))**.62;
      const low=near.length?Math.min(...near.map(q=>q.z)):center-.12;
      const high=near.length?Math.max(...near.map(q=>q.z)):center+.12;
      return {x,z0:Math.min(center-.11,low)-ebb*(.39+.19*Math.sin(k*1.6)),
        z1:Math.max(center+.14,high)+ebb*(.44+.20*Math.cos(k*1.73))};
    });
    const contour=(start,stop,lo,hi,phase)=>{
      const rows=bands.slice(start,stop);
      const side=(r,i,part)=>({x:r.x+.042*Math.sin(phase+i*1.93),y:0,
        z:mix(r.z0,r.z1,part)+.064*Math.sin(i*1.23+phase)});
      return rows.map((r,i)=>side(r,i,lo)).concat(rows.map((r,i)=>side(r,i,hi)).reverse());
    };
    return{outline:contour(0,count,.01,.99,0),tidelines:[
      contour(2,21,.2,.68,1),contour(6,18,.51,.93,2),contour(0,13,.18,.78,4)],
      root:{x:0,y:0,z:0},tip:{x:bands.at(-1).x,y:0,z:(bands.at(-1).z0+bands.at(-1).z1)*.5}};
  }
  // The footprint's rails provide a common longitudinal coordinate and two
  // irregular banks. Pigment, empty paper, and erosion follow this same snow.
  function shadowSection(print,u,v){
    const rows=print.outline.length/2, q=clamp(u,0,1)*(rows-1),i=Math.floor(q),j=Math.min(i+1,rows-1),t=q-i;
    const a=print.outline[i],b=print.outline[j],d=print.outline[2*rows-1-i],e=print.outline[2*rows-1-j];
    return {x:mix(mix(a.x,b.x,t),mix(d.x,e.x,t),v),y:0,z:mix(mix(a.z,b.z,t),mix(d.z,e.z,t),v)};
  }
  function shadowGlazes(print){
    // Three separated, loaded pulls: under the root, then around rather than
    // across the paper crescent, finally a shallower, almost dry lift upstream.
    const pulls=[
      [.005,.426,.21,.63,.372,1.72,'#4d6ba4','#7897c4','root'],
      [.137,.806,.63,.39,.331,3.02,'#6584b9','#93a9d2','turn'],
      [.485,1,.32,.58,.292,5.61,'#7391bd','#b4c1db','lift'],
    ];
    const glazes=pulls.map(([a,b,v0,v1,thickness,phase,deep,thin,role])=>{
      const inn=[],out=[],n=38;
      for(let i=0;i<=n;i++){
        const t=i/n,u=mix(a,b,t),bell=Math.sin(Math.PI*t)**.58;
        const swing=.103*Math.sin(t*Math.PI+.4)*(role==='root'?.57:.90)+.06*Math.sin(Math.PI*t*2+phase);
        const bow=mix(v0,v1,t)+swing;
        // A few tiny dry bites on both edges. Tight taper at the tail, not
        // an equal-width oval, keeps the three big shapes distinguishable.
        const lip=bell*thickness*(.81+.23*Math.sin(t*6+phase)+.12*Math.sin(t*16+phase*.45));
        const ripple=bell*(.029*Math.sin(t*35+phase)+.013*Math.sin(t*83+phase));
        const tears=bell*(.046*Math.max(0,Math.sin(t*19+phase))**3+.014*Math.cos(t*66-phase));
        const root=role==='root'?.06*(1-t):0;
        inn.push(shadowSection(print,u,clamp(bow-lip-tears-ripple-root,.045,.94)));
        out.push(shadowSection(print,u,clamp(bow+lip+tears+ripple+root,.055,.95)));
      }
      const points=inn.concat(out.reverse());
      return{points,start:shadowSection(print,a+.07,v0),end:shadowSection(print,b-.06,v1),
        center:shadowSection(print,mix(a,b,.52),mix(v0,v1,.52)),deep,thin,role};
    });
    return glazes;
  }
  function snowPigment(print){
    const section=(u,v)=>shadowSection(print,u,v);
    // Larger lobes of granulated pigment, with uneven open edges between them.
    const blooms=[
      [.15,.48,.29,.46,1.68,'#48689e'],[.29,.28,.22,.36,4.11,'#5675ae'],
      [.37,.62,.23,.43,2.12,'#6a88bf'],[.51,.31,.17,.29,5.32,'#5776ab'],
      [.60,.67,.21,.43,4.62,'#7089ba'],[.75,.48,.22,.42,6.12,'#6685b8'],
      [.87,.68,.14,.33,3.57,'#9cacce'],[.19,.72,.21,.42,2.30,'#8da5ce'],
    ].map(([u,v,du,dv,phase,col])=>{
      const points=Array.from({length:33},(_,i)=>{
        const a=i/33*TAU, pert=1+.17*Math.cos(a*3+phase)+.12*Math.sin(a*5-phase)+.09*Math.sin(a*11-phase*2);
        return section(u+du*Math.cos(a)*pert,v+dv*Math.sin(a)*pert);
      });
      return{points,center:section(u,v),col};
    });
    const marks=(cx,cz,rx,rz,lo,hi,width,seed)=>{
      const a=[],b=[],rr=rng(seed);
      for(let i=0;i<=34;i++){
        const t=i/34,angle=mix(lo,hi,t),dx=Math.cos(angle),dz=Math.sin(angle),arc=Math.sin(Math.PI*t)**.76;
        const curl=(.08*Math.sin(t*17+seed)+.05*Math.cos(t*43))*arc;
        const pressure=arc*width*(.20+.84*Math.sin(t*3+.38)+.16*Math.cos(t*18+.3))+(rr()-.5)*.073*arc;
        const pa=rr()*.38-.1,pb=rr()*.38-.1;
        a.push({x:cx+(rx+curl+pa*pressure)*dx,y:0,z:cz+(rz+curl+pa*pressure)*dz});
        b.push({x:cx+(rx+curl-pressure+pb*pressure)*dx,y:0,z:cz+(rz+curl-pressure+pb*pressure)*dz});
      }
      return a.concat(b.reverse());
    };
    const sweeps=[
      [-.12,.38,2.89,3.00,-1.63,-1.04,.29,8,'#a0b6d64d'],
      [-.11,.31,2.95,3.00,-.90,-.28,.22,16,'#8fa7cb36'],
      [-.20,.14,2.47,2.54,-.66,.26,.53,24,'#9bb2d357'],
      [-.14,.46,2.73,2.90,.20,.93,.29,32,'#879fc76b'],
      [-.03,.49,3.04,3.01,1.17,1.79,.38,36,'#b1bfda51'],
      [-.24,.51,2.40,2.80,1.70,2.17,.52,46,'#8a9fc950'],
      [-.19,.29,2.17,2.12,-1.20,-.49,.36,54,'#90a4ca4a'],
      [-.22,.38,1.92,2.27,-.27,.49,.40,60,'#7e9dc779'],
      [-.12,.38,1.61,1.82,.61,1.52,.28,67,'#8a9dc775'],
      [-.74,.86,1.71,1.21,1.30,1.91,.42,78,'#a9b9ce60'],
      [-.21,.26,2.83,3.31,-.39,.21,.15,86,'#a5b6cd4c'],
    ].map(([...row])=>({points:marks(...row.slice(0,8)),col:row[8]}));
    // Wax-resist breaks: narrow uneven curves with rounded pressure release.
    const cuts=[
      [.17,.75,.52,.068,.72,23],[.28,.28,.44,.049,-.63,27],[.41,.58,.54,.071,.53,41],
      [.51,.32,.59,.088,1.02,47],[.61,.82,.49,.063,-.73,53],[.75,.41,.45,.086,.68,61],
      [.84,.71,.33,.070,-.26,67],[.32,.78,.37,.091,1.26,72],[.55,.13,.35,.051,-.62,88],
    ].map(([u,v,len,fat,slant,seed],index)=>{
      const center=section(u,v),rr=rng(seed),lo=[],hi=[];
      for(let i=0;i<=18;i++){
        const t=i/18,bend=Math.sin(Math.PI*t)*(.18+rr()*.13);
        const x=center.x+(t-.5)*len,z=center.z+slant*(t-.5)*len+bend*.44*Math.cos(seed*.33);
        const width=(Math.sin(Math.PI*t)**.73)*fat*(.40+.76*rr());
        lo.push({x:x+slant*width*.56,y:0,z:z-width});
        hi.push({x:x-slant*width*.55,y:0,z:z+width});
      }
      return{points:lo.concat(hi.reverse()),center,opacity:index%4===1?.73:1};
    });
    return{blooms,sweeps,cuts};
  }
  // Broad snow folds in a common ground frame. The angular windows avoid
  // complete concentric rings and move the interrupted folds with the artwork.
  const snowFolds=[
    {x:-.24,z:.31,sx:1.08,sz:.77,r:1.62,w:.32,h:.21,head:.30,spread:1.43,seed:.8},
    {x:-.38,z:.39,sx:1.13,sz:.79,r:2.25,w:.36,h:.26,head:.06,spread:1.95,seed:3.4},
    {x:-.36,z:.46,sx:1.03,sz:.72,r:2.82,w:.41,h:.20,head:.50,spread:1.15,seed:5.4},
    {x:-.11,z:.40,sx:1.08,sz:.68,r:1.85,w:.42,h:.18,head:2.33,spread:.92,seed:1.8},
    {x:-.74,z:.91,sx:1.34,sz:.81,r:2.44,w:.56,h:.13,head:2.78,spread:1.20,seed:4.4},
  ];
  const shadowFolds=snowFolds.concat([
    {x:-.11,z:.15,sx:1.07,sz:.80,r:1.00,w:.25,h:.21,head:2.40,spread:.94,seed:2.1},
    {x:-.24,z:.29,sx:1.22,sz:.83,r:1.63,w:.38,h:.27,head:2.48,spread:.82,seed:4.7},
    {x:-.29,z:.46,sx:1.20,sz:.91,r:2.19,w:.40,h:.25,head:2.58,spread:.74,seed:0.8},
    {x:-.35,z:.61,sx:1.31,sz:.90,r:2.78,w:.50,h:.19,head:2.66,spread:.68,seed:4.7},
  ]);
  function snowReliefAt(x,z,inShadow=false){
    let lift=0;
    for(const f of inShadow?shadowFolds:snowFolds){
      const dx=(x-f.x)/f.sx,dz=(z-f.z)/f.sz,r=Math.hypot(dx,dz);
      if(Math.abs(r-f.r)>f.w*3.8)continue;
      const a=Math.atan2(dz,dx),cos=Math.cos(a-f.head),edge=Math.cos(f.spread);
      if(cos<=edge)continue;
      const span=(cos-edge)/(1-edge), gate=span*span*(3-2*span);
      const sweep=f.r+.16*Math.sin(3*a+f.seed)+.09*Math.cos(a*7-f.seed);
      const gap=.52+.48*Math.sin(a*10.8+f.seed)*Math.sin(a*5.2-2*f.seed);
      const g=gap<.36?.51+.49*gap/.36:1;
      const q=(r-sweep)/f.w;
      lift+=f.h*gate*g*Math.exp(-q*q);
    }
    return lift;
  }
  function trailLine(start,end,step,max=200){const n=Math.min(max,Math.ceil(Math.hypot(end.x-start.x,end.z-start.z)/step));return Array.from({length:n},(_,i)=>({x:mix(start.x,end.x,(i+1)/n),z:mix(start.z,end.z,(i+1)/n),y:.008}))}
  return{PI,TAU,pitch,clamp,mix,mod,rng,grow,snowprint,snowPigment,shadowGlazes,snowReliefAt,pigmentPlanes,canopyScallops,liftedBough,lowerBoughs,lowerDryLift,pigmentZone,connectedGlazes,camera,project,unprojectGround,orientation,sortProjected,inside,nearest,ornamentAt,launch,fall,trailLine};
});
