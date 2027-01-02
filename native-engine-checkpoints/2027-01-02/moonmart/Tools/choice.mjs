export default function choice({add,T,part,cold}){
  function decal(x,y,z,w,h,yaw,rect,m='Choiceprint',group='static'){
    let g=new T.PlaneGeometry(),uv=g.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(rect[0]+4+(rect[2]-8)*uv.getX(i))/3072,1-(rect[1]+4+(rect[3]-8)*(1-uv.getY(i)))/2048);
    add(g,{p:[x,y,z],s:[w,h,1],r:[0,yaw,0],color:'#ffffff',group},m,'choice')
  }
  for(let sign of [-1,1])decal(-2.161,1.493,-2.37+sign*.052,.626,.321,sign>0?0:180,[512,1280,1024,512],'Choicelitprint')
  for(let i=0;i<3;i++){
    const x=[0,.078,-.078][i],accent=['#ffa2b5','#bcf488','#ffc45b'][i];
    for(const v of cold.filter(o=>o.group==='pickup')){
      const uv=v.material==='print'?v.uv.map((n,j)=>j%2?n:n+.25*i):v.uv;
      for(const [base,offset] of [['stock',[x,0,0]],['tray',[-1.598,-.075,4.174]],['carry',[0,-1.26,6.79]]]){
        const positions=v.positions.map((n,j)=>n+offset[j%3]);
        const color=({'#e5707a':['#e5707a','#65c89b','#f8aa3c'],'#ee8996':['#ee8996','#7ddbb9','#ffc056']})[v.color]?.[i]||v.color;
        part({...v,positions,uv,color,group:base+i},'Cold')
      }
    }
    add(new T.TorusGeometry(.037,.0022,8,32),{group:'mark'+i,p:[x,1.178,-6.79],r:[90,0,0],s:[1,1,1],color:accent,glow:1.6},'light','choice')
    add(new T.ConeGeometry(.014,.021,4),{group:'mark'+i,p:[x,1.368,-6.751],r:[180,45,0],s:[1,1,1],color:accent,glow:1},'light','choice')
    decal(x,1.142,-6.637,.077,.038,0,[i*1024+512,1024,512,256])
    for(const s of [-1,1]){
      decal(-2.161,1.493,-2.37+s*.057,.626,.321,s>0?0:180,[i*1024,0,1024,512],'Choicelitprint','bill'+i)
      decal(-2.161,1.493,-2.37+s*.057,.626,.321,s>0?0:180,[i*1024,512,1024,512],'Choicelitprint','paid'+i)
      decal(-2.682,1.424,-2.405+s*.002,.12,.234,s>0?0:180,[i*1024,1024,512,1024],'Choiceprint','paid'+i)
      decal(-2.161,1.493,-2.37+s*.057,.626,.321,s>0?0:180,[i*1024,0,1024,512],'BakeIXlitprint','combo'+i)
      decal(-2.161,1.493,-2.37+s*.057,.626,.321,s>0?0:180,[i*1024,512,1024,512],'BakeIXlitprint','slip'+i)
      decal(-2.682,1.424,-2.405+s*.002,.12,.234,s>0?0:180,[i*1024,1024,512,1024],'BakeIXprint','slip'+i)
    }
  }
}
