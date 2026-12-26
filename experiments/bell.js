// 雪夜铃屋 · all geometry and sound are generated locally. y is up, the snow is at y=0.
// The clockwork, camera and the three clappers are independent. There is no audio track.
function bell(store,reduced=false){
  const {PI,abs,sqrt,hypot,sin,cos,atan2,asin,exp,min,max,floor,ceil,round,imul}=Math;
  const s={turn:0,view:0,mode:'wind',teeth:0,power:0,flight:.87,rung:0,muted:false,audio:'ready',
    last:-1,message:'',strikes:0};
  const items=[
    {name:'狐狸',x:.21,y:.298,z:1.034,bearing:.04},
    {name:'木屋',x:1.311,y:.536,z:-.203,bearing:1.51},
    {name:'雪人',x:-1.257,y:.496,z:.362,bearing:-1.005}
  ];
  const places=['全景','雪地','树梢','半景'];
  let w=1280,h=720,small=false,clock=0,tip=0,press,velocity=0,zoom,ending=-1,burst=0,
      ringing=[9,9,9],keyJump=0,windWait=0,settle=0,frame,scene,shadow,sky,canvas;
  let seed=5011;
  const rand=()=>((seed=imul(1664525,seed)+1013904223>>>0)/4294967296);
  const wrap=a=>atan2(sin(a),cos(a));
  const ease=t=>t*t*(3-2*t);
  // Focal length, distance, height of the point in focus and pitch in radians.
  const shots=[[1060,11.38,.54,.145],[1435,4.76,.302,.138],[1140,4.42,1.986,.062],[1240,5.85,1.022,.119]];
  const mobile=[[910,10.96,.52,.148],[836,4.441,.603,.19],[766,4.47,1.76,.09],[832,5.89,.89,.113]];
  let lens=shots[0],endTurn=0,endPower=0,eddy=0;
  function camera(angle,params=lens){
    const far=clamp(((small?10.96:11.38)-params[1])/(small?.724:1.482),0,1);
    const orbit=clamp((9.809-params[1])/3.37,0,1);
    // Keep the key near the finger as the camera slides around the winding shaft.
    const slide=reduced?0:ease(far)*(1-ease(orbit));
    const drift=reduced?0:small?.113*slide:mix(-.11,.206,ease(far))*(1-ease(orbit));
    if(angle===undefined)angle=s.turn+drift;
    if(angle==='drum')angle=mix(.136*sin(s.turn),s.turn,ease(orbit))+drift;
    if(angle==='table')angle=.11*sin(s.turn)+drift;
    const [f,d0,y0,pitch]=params,a=cos(angle),b=sin(angle),u=sin(pitch),t=cos(pitch);
    // Track the house as it comes forward, leaving room above the chimney.
    const side=small?0:clamp((f-1264)/171,0,1)*sin(s.turn)**4;
    const right=sin(s.turn)>0?side:0;
    // Pull back along the portrait axis to fit the snowman and both eaves.
    const near=small?clamp((6.277-d0)/1.836,0,1)*clamp((1.1-y0)*2.02,0,1):0;
    const narrow=near*max(0,sin(s.turn))**4,front=near*max(0,cos(s.turn))**6;
    const y=y0+.294*right+.048*side+.095*narrow+.166*front;
    const d=d0+.254*right+.031*side+.977*narrow+1.145*front;
    const cx=w/2+68*side-184*right+(small?19:24)*slide+4*narrow+3*front;
    return {f,d,y,a,b,u,t,cx,cy:small?370:360,X:b*t*d,Y:y+u*d,Z:a*t*d};
  }
  function project(C,x,y,z){
    y-=C.y;
    const z1=C.b*x+C.a*z,inv=1/(C.d-C.t*z1-C.u*y);
    return [C.cx+(C.a*x-C.b*z)*C.f*inv,C.cy+(C.u*z1-C.t*y)*C.f*inv,inv];
  }
  function focus(view,time=.8,starting=false){
    const target=(small?mobile:shots)[view];
    s.view=view;
    if(reduced){lens=target;zoom=null;}
    else zoom={from:lens,target,time,age:0,starting};
  }

  // The brass rim, windows, cast shadows and textile patterns share the same world coordinates.
  const GOLD=1,SNOW=2,FELT=3,KNIT=4,SHINY=5,WINDOW=6,TIMBER=7,BRICK=8,
        GROUND=9,NEEDLES=10,DOTS=11,PARCEL=12,STRIPE=13,DRUM=14,
        BARK=15,SLAB=16,TABLE=17,STAR=18,PEPPERMINT=19,GRAIN=20,DRIFT=21,PACKED=22;
  const gold=0xf5c15d,red=0xc50c25,brass=0xc68636,cream=0xfff0cc,ink=0x291e27,white=0xfbf8f6,
        wood=0x532c24,green=0x114b3a,fur=0xe59645,teal=0x00867c;
  function build(){
    const points=[],indices=[],ids=[],flags=[],surfaces=[null],balls=[],lights=[],contacts=[],needles=[],glints=[];
    let ox=0,oy=0,oz=0,ca=1,sa=0;
    function place(x=0,y=0,z=0,a=0){ox=x;oy=y;oz=z;ca=cos(a);sa=sin(a);}
    function V(x,y,z){
      const i=points.length;
      points.push(ox+x*ca+z*sa,oy+y,oz+z*ca-x*sa);
      return i;
    }
    function surface(color,m=0,kind=0,x=0,y=0,z=0,u=0,v=0,t=0){
      const i=surfaces.length;
      if(m===WINDOW&&!kind){x=ox;z=oz;}
      let preview=0;
      if(!kind&&(m===NEEDLES||m===TIMBER||m===0)){
        const l=.681+.202*abs(v)+.16*max(0,-.326*u+.824*v+.462*t)+(m===GRAIN?.114:0);
        preview=0xff000000|(min(255,l*(color&255))<<16)|(min(255,l*(color>>8&255))<<8)|min(255,l*(color>>16));
      }
      surfaces.push({r:color>>16,g:color>>8&255,b:color&255,m,kind,x,y,z,u,v,t,ca,sa,preview});
      return i;
    }
    function face(a,b,c,d,color,m,id=0,flag=0){
      if(!id){
        const x=points[b]-points[a],y=points[b+1]-points[a+1],z=points[b+2]-points[a+2];
        const i=points[c]-points[a],j=points[c+1]-points[a+1],k=points[c+2]-points[a+2];
        const X=y*k-z*j,Y=z*i-x*k,Z=x*j-y*i,L=hypot(X,Y,Z)||1;
        id=surface(color,m,0,0,0,0,X/L,Y/L,Z/L);
      }
      indices.push(a,b,c);ids.push(id);flags.push(flag);
      if(d!==null){indices.push(a,c,d);ids.push(id);flags.push(flag);}
    }
    function cube(x,y,z,X,Y,Z,color,m=0,roll=0,tilt=0){
      const co=cos(roll),si=sin(roll),ct=cos(tilt),st=sin(tilt),p=[];
      for(let j=0;j<8;j++){
        const i=(j&1?.5:-.5)*X,a=(j&2?.5:-.5)*Y,b=(j&4?.5:-.5)*Z,k=ct*a-st*b;
        p.push(V(x+i*co-k*si,y+i*si+k*co,z+a*st+b*ct));
      }
      for(const [a,b,c,d] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]])
        face(p[a],p[b],p[c],p[d],color,m,0,1);
    }
    // Analytic ellipsoids avoid tessellation and keep beads round even in close-up.
    function ball(x,y,z,X,Y,Z,color,m=0){
      balls.push(surface(color,m,1,ox+ca*x+sa*z,oy+y,oz+ca*z-sa*x,1/(X*X),1/(Y*Y),1/(Z*Z)));
    }
    function bead(x,y,z,r,color=gold,m=GOLD){ball(x,y,z,r,r,r,color,m);}
    function light(x,y,z,r,color='255,165,49',circuit=-1){
      lights.push({x:ox+ca*x+sa*z,y:oy+y,z:oz+ca*z-sa*x,r,color,circuit,phase:rand()*tau});
    }
    function contact(x,z,rx,rz,strength=.34){
      contacts.push([ox+ca*x+sa*z,oz+ca*z-sa*x,rx,rz,strength]);
    }
    function rod(x,y,z,X,Y,Z,r,color,m=0,n=7,r2=r){
      const len=hypot(X-x,Y-y,Z-z),a=(X-x)/len,b=(Y-y)/len,c=(Z-z)/len,H=hypot(a,c);
      const i=H?c/H:1,k=H?-a/H:0,ax=V(x,y,z),bx=V(X,Y,Z);
      const id=r===r2?surface(color,m,2,points[ax],points[ax+1],points[ax+2],a*ca+c*sa,b,c*ca-a*sa):0;
      let p,q;
      for(let j=0;j<=n;j++){
        const C=cos(tau*j/n),S=sin(tau*j/n),u=i*C+b*k*S,v=(c*i-a*k)*S,w=k*C-b*i*S;
        const A=V(x+u*r,y+v*r,z+w*r),B=V(X+u*r2,Y+v*r2,Z+w*r2);
        if(j){
          face(p,A,B,q,color,m,id,r<.0055?2:1);
          if(n>=7){face(ax,A,p,null,color,m,0,1);face(bx,q,B,null,color,m,0,1);}
        }
        p=A;q=B;
      }
    }
    function lathe(x,y,z,profile,color,m,n=40){
      let prev,ry,rr;
      for(const [dy,r] of profile){
        const row=[];
        for(let i=0;i<n;i++)row.push(V(x+r*cos(tau*i/n),y+dy,z+r*sin(tau*i/n)));
        if(prev){
          const id=dy===ry?surface(color,m,0,0,0,0,0,1,0):
            surface(color,m,3,ox+ca*x+sa*z,oy+y,oz+ca*z-sa*x,0,(rr-r)/(dy-ry),0);
          for(let i=0;i<n;i++){const j=(i+1)%n;face(prev[i],row[i],row[j],prev[j],color,m,id,1);}
        }
        prev=row;ry=dy;rr=r;
      }
    }
    // Stationary winding mechanism on a polished drum and a slice of end-grain timber.
    cube(0,-2.16,-.16,13.07,.18,7.18,0x75452f,TABLE);
    let last;
    for(let i=0;i<=194;i++){
      const a=i/194*tau,r=3.038+.066*sin(a*7)+.033*sin(a*19)+.047*cos(a*3)+.011*sin(59*a);
      const crease=.019*cos(a*83)+.013*sin(a*67),lip=.086+.012*sin(13*a)+.019*cos(26*a);
      const row=[[0,-1.552],[r-.215+crease,-1.552],[r-.101+crease,-1.574],[r+crease,-1.552-lip],
        [r+.061+crease*1.72,-1.866+crease],[r+.073+crease*1.333,-2.007],[r+.011,-2.082]]
        .map(([R,y])=>V(R*cos(a),y,R*sin(a)));
      if(last){
        face(last[0],row[1],last[1],null,0xc49163,SLAB);
        for(let j=2;j<row.length;j++)face(last[j-1],row[j-1],row[j],last[j],0xc48b58,j<4?SLAB:BARK);
      }
      last=row;
    }
    lathe(0,0,0,[[-1.535,1.77],[-1.27,1.733],[-.25,1.685],[-.10,1.68]],red,DRUM,96);
    lathe(0,0,0,[[-1.558,1.749],[-1.552,1.79],[-1.525,1.824],[-1.486,1.835],[-1.451,1.825],
      [-1.416,1.80],[-1.407,1.772],[-1.4,1.747],[-1.364,1.755],[-1.35,1.735]],gold,GOLD,112);
    lathe(0,0,0,[[-.16,1.686],[-.138,1.705],[-.107,1.708],[-.084,1.691],[-.058,1.666],[-.058,0]],gold,GOLD,112);
    lathe(0,0,0,[[-.40,1.69],[-.39,1.70],[-.38,1.69]],brass,GOLD,100);
    for(let j=0;j<16;j++){
      const step=tau/16,a=j*step,b=a+step;
      const r=j%2?1.736:1.811,R=j%2?1.811:1.736,y=j%2?-.25:-1.415,Y=j%2?-1.415:-.25;
      // Cylindrical tethers follow the shell; the head of each pin protrudes.
      for(let i=0;i<5;i++){
        const f=i/5,g=(i+1)/5;
        rod(mix(r,R,f)*sin(mix(a,b,f)),mix(y,Y,f),mix(r,R,f)*cos(mix(a,b,f)),
            mix(r,R,g)*sin(mix(a,b,g)),mix(y,Y,g),mix(r,R,g)*cos(mix(a,b,g)),.028,gold,GOLD,6);
      }
      bead(r*sin(a),y,r*cos(a),j%2?.103:.077,gold);
      for(let i=0;i<6;i++){
        const q=a+step*i/6;
        bead(1.70*sin(q),-.387,1.7*cos(q),.020,gold);
        bead(1.795*sin(q),-1.42,1.795*cos(q),.019,gold);
      }
      if(!(j%2)){
        bead(1.738*sin(a),-1.17,1.738*cos(a),.045,gold);
        bead(1.76*sin(a),-1.17,1.76*cos(a),.031,ink,SHINY);
      }
    }
    const fixed=points.length,fixedBalls=balls.length;
    lathe(0,0,0,[[-.128,1.564],[-.086,1.63],[-.064,1.652],[-.031,1.626],[-.009,1.561],[0,1.33],[0,0]],white,GROUND,96);
    // Snow curls over the rim in low, wind-sculpted banks. Their crests overlap,
    // with an uneven, tapered skirt where each one folds under the next.
    for(let i=0;i<19;i++){
      const a=tau*(i+rand()*.41)/19,r=1.453+rand()*.107;
      place(r*sin(a),0,r*cos(a),a+.38*sin(a*12));
      const span=.162+rand()*.181,rise=.011+rand()*.016,width=.118+rand()*.118;
      const center=V(.053,rise+.007,-.021),bend=(rand()-.5)*.117;
      let edge;
      for(let j=0;j<=17;j++){
        const f=tau*j/17,k=1+.117*sin(3*f+a*3)+.063*cos(5*f+a)+.033*cos(7*f-a*8);
        const x=span*cos(f)*k,z=width*sin(f)*k+bend*cos(f);
        const u=rise+.005*cos(3*f+a)+.004*sin(f+a*11);
        const row=[V(x*.717,u,z*.717),V(x*.944,u-.011,z*.944),V(x,-.014,z),V(x*.91,-.037,z*.91)];
        if(edge){
          face(center,row[0],edge[0],null,white,DRIFT);
          for(let k=1;k<row.length;k++)face(edge[k-1],row[k-1],row[k],edge[k],white,DRIFT);
        }
        edge=row;
      }
    }
    place();
    for(let j=0;j<3;j++){
      const a=.121-j*.058+(j%2?.048:-.019),r=1.123+j*.094;
      ball(a,0,r,.038,.006,.033,0xb6b1a7,SNOW);
      for(const d of [-1,0,1])ball(a+d*.028,0,r+.056-abs(d)*.011,.011,.003,.014,0xcac1b7,SNOW);
    }
    // Snow-covered post house. Four façades, including a wood pile and a bell bracket.
    const hx=.682,hz=-.384;
    place(hx,0,hz);
    contact(0,0,.69,.574,.492);
    cube(0,.348,0,.969,.681,.722,0xffe6c8,GRAIN);
    cube(0,.073,0,1.015,.15,.752,0x8c7971,BRICK);
    for(const dir of [-1,1]){
      const x=dir*.486;
      face(V(x,.663,-.36),V(x,1.102,0),V(x,.663,.36),null,0xffe9cf,GRAIN);
      for(const z of [-.35,-.174,.174,.35])cube(x,.39,z,.053,.545,.033,wood,TIMBER);
      for(const y of [.15,.369,.639,.725])cube(x,y,0,.056,.031,y>.69?.62:.738,wood,TIMBER);
      for(const k of [-1,1]){
        cube(x,.862,.108*k,.047,.30,.028,wood,TIMBER,0,-k*.68);
        cube(x,.806,.133*k,.05,.16,.028,wood,TIMBER);
      }
      cube(x*1.072,.871,0,.096,.405,.022,wood,TIMBER);
      const z=dir*.362;
      for(const u of [-.468,-.258,.029,.212,.461])cube(u,.39,z,.044,.57,.047,wood,TIMBER);
      for(const y of [.15,.373,.623])cube(0,y,z,.982,.033,.059,wood,TIMBER);
      for(const tx of [-.42,.197])cube(tx,.539,z,.03,.225,.043,wood,TIMBER,dir*.677);
      // Slabs meet at a ridge, fluffy overhangs cast a small shadow on the eaves.
      cube(0,.856,dir*.24,1.128,.074,.738,wood,TIMBER,0,dir*.83);
      cube(0,.898,dir*.26,1.154,.09,.75,white,SNOW,0,dir*.83);
      for(let i=0;i<13;i++){
        ball(-.529+i*.088,.624,dir*.513,.051+rand()*.049,.022+rand()*.028,.035,white,SNOW);
        if(rand()<.714){
          const px=-.532+i*.09+.025*rand();
          rod(px,.625,dir*.517,px+.004,.569-rand()*.081,dir*.519,.016,0xd4e1f3,SNOW,6,.001);
          rod(px+.024,.62,dir*.518,px+.027,.568-rand()*.02,dir*.52,.009,0xe5eaf2,SNOW,5,.001);
        }
      }
      for(const i of [-1,1])cube(i*.538,.853,dir*.245,.082,.107,.758,wood,TIMBER,0,dir*.83);
      cube(dir*.552,.891,0,.051,.365,.042,wood,TIMBER);
    }
    ball(0,1.173,0,.584,.049,.097,white,SNOW);
    for(let i=0;i<9;i++)ball(-.453+i*.104,1.201,0,.092,.012+.011*cos(i*13.9),.041,white,SNOW);
    cube(.262,.997,-.153,.125,.578,.132,0x876f63,BRICK);
    cube(.262,1.27,-.153,.153,.045,.147,0x60443c,TIMBER);
    cube(.26,1.293,-.153,.168,.029,.154,white,SNOW);
    rod(.262,1.301,-.153,.262,1.369,-.153,.041,0xc35334,0,12);
    rod(.262,1.354,-.153,.262,1.375,-.153,.053,0xab452b,0,12);
    for(const [dx,dz,angle] of [[.263,.396,0],[-.291,.396,0],[.519,0,PI/2],[-.519,.006,-PI/2],
        [.222,-.396,PI],[-.222,-.396,PI]]){
      place(hx+dx,0,hz+dz,angle);
      cube(0,.39,0,.179,.214,.038,0xffbe48,WINDOW);
      for(const k of [-1,0,1]){
        cube(k*.095,.388,.023,.013,.236,.029,wood,TIMBER);
        cube(0,.397+k*.111,.026,.207,.015,.029,wood,TIMBER);
        if(k){
          cube(k*.133,.389,.008,.056,.202,.032,green,TIMBER);
          for(let j=0;j<4;j++)cube(k*.133,.321+j*.044,.026,.056,.015,.014,0x0d493b,TIMBER);
        }
      }
      cube(0,.271,.027,.245,.031,.087,wood,TIMBER);
      ball(.003,.291,.049,.12,.021,.048,white,SNOW);
      light(0,.39,.066,.243,'255,126,21',1);
    }
    place(hx,0,hz);
    cube(-.038,.269,.401,.224,.474,.068,wood,TIMBER);
    cube(-.038,.263,.442,.178,.422,.027,0xb71720,TIMBER);
    cube(-.038,.394,.461,.113,.113,.018,0xffa93c,WINDOW);
    cube(-.038,.394,.475,.119,.012,.013,wood);
    cube(-.038,.394,.475,.012,.119,.013,wood);
    bead(.023,.247,.474,.018,gold);
    for(let i=0;i<20;i++){
      const a=tau*i/20;bead(-.038+.067*cos(a),.338+.061*sin(a),.486,.023,i%5?green:red);
    }
    cube(-.04,.537,.479,.302,.046,.2,wood,TIMBER,0,.18);
    cube(-.04,.565,.479,.31,.033,.207,white,SNOW,0,.18);
    for(let i=0;i<3;i++)cube(-.038,.044-i*.01,.492+i*.055,.291,.081-i*.02,.119,0x95847c,BRICK);
    for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
      const z=(i+.5*j-1.5)*.064;
      rod(.504,.036+.057*j,z,.632+rand()*.023,.036+.057*j,z,.033,wood,TIMBER,9);
      bead(.644,.036+.057*j,z,.03,0xe5a76c,TIMBER);
    }
    cube(.582,.205,0,.204,.035,.337,wood,TIMBER,-.12);
    cube(.582,.23,0,.212,.031,.347,white,SNOW,-.12);
    rod(.479,.622,.181,.646,.622,.181,.015,ink);
    rod(.493,.544,.181,.602,.613,.181,.01,ink);
    bead(.63,.621,.181,.026);
    // Warm station lantern with a flared brass hood, four pillars and a glowing core.
    place(.568,0,.40);
    contact(0,0,.14,.14,.425);
    lathe(0,0,0,[[0,.087],[.043,.084],[.063,.055],[.207,.034],[.248,.021],[.63,.018],[.68,.041],
      [.698,.061],[.72,.057]],0x251d21,SHINY,14);
    for(let j=0;j<5;j++)rod(0,[.043,.116,.265,.651,.716][j],0,0,[.055,.128,.281,.662,.724][j],0,j===4?.068:j?.032:.081,gold,GOLD,12);
    for(const x of [-1,1])for(const z of [-1,1]){
      rod(x*.044,.715,z*.044,x*.062,.902,z*.062,.007,ink);
      rod(x*.023,.659,z*.023,x*.046,.716,z*.046,.005,ink,SHINY,5);
      bead(x*.063,.898,z*.063,.008,brass);
    }
    lathe(0,0,0,[[.68,.041],[.705,.074],[.713,.071],[.719,.059]],0x251d21,SHINY,8);
    lathe(0,0,0,[[.715,.061],[.89,.081]],0xffdd8f,WINDOW,4);
    lathe(0,0,0,[[.89,.098],[.91,.094],[.952,.032],[.968,.021]],ink,SHINY,8);
    bead(0,.967,0,.026);
    light(0,.809,.073,.331,'255,163,43',1);

    // Plush mail fox. Facial sewing, a knitted scarf and cream felt patches are real parts.
    place(.189,0,.786,.08);
    contact(0,.018,.246,.243,.53);
    ball(.177,.133,-.139,.125,.095,.105,0xbd562b,FELT);
    ball(.253,.201,-.128,.074,.132,.076,fur,FELT);
    ball(.259,.291,-.13,.061,.071,.061,cream,FELT);
    ball(0,.208,0,.164,.195,.145,fur,FELT);
    ball(0,.204,.076,.133,.167,.087,cream,FELT);
    for(const k of [-1,1]){
      ball(k*.145,.205,.033,.059,.13,.061,fur,FELT);
      contact(k*.112,.166,.126,.112,.261);
      ball(k*.112,.074,.112,.078,.079,.124,fur,FELT);
      ball(k*.112,.073,.22,.059,.054,.021,cream,FELT);
      for(let j=0;j<16;j++){
        const a=tau*j/16;
        bead(k*.112+.052*cos(a),.073+.045*sin(a),.232,.003,0x956038);
      }
      rod(k*.123,.574,-.01,k*.167,.754,-.022,.109,0xcf652e,FELT,17,.018);
      bead(k*.168,.75,-.023,.022,0x643122,FELT);
      face(V(k*.11,.613,.101),V(k*.164,.72,.035),V(k*.183,.616,.091),null,0xffd4ae,FELT);
    }
    ball(0,.496,0,.222,.187,.178,fur,FELT);
    for(const k of [-1,1]){
      ball(k*.091,.441,.088,.122,.083,.086,cream,FELT);
      ball(k*.074,.524,.158,.028,.03,.021,ink,SHINY);
      bead(k*.074-.008,.536,.177,.0065,white,WINDOW);
      ball(k*.124,.475,.166,.026,.008,.006,0xec946b,FELT);
      rod(k*.045,.571,.17,k*.071,.583,.161,.0042,wood,0,6);
      rod(k*.071,.583,.161,k*.094,.573,.158,.0042,wood,0,6);
      for(let j=0;j<=5;j++){
        const a=j/5;
        bead(k*.041*a,.426-.012*sin(a*PI)+a*.003,.214-.004*a,.0048,ink);
      }
    }
    ball(0,.448,.17,.079,.056,.042,cream,FELT);
    ball(0,.468,.206,.038,.024,.021,0x301818,SHINY);
    rod(0,.451,.212,0,.427,.212,.003,ink);
    lathe(0,0,0,[[.294,.129],[.304,.159],[.32,.174],[.357,.18],[.381,.161],[.393,.109]],teal,KNIT,36);
    cube(.075,.231,.151,.068,.206,.032,teal,KNIT,.18);
    for(let i=0;i<5;i++)rod(.068+i*.013,.136,.152,.073+i*.013,.109,.152,.005,teal);
    rod(0,.35,.174,0,.35,.247,.017,brass,GOLD);
    bead(0,.349,.248,.017);
    // Snow keeper with a high hat and pompon. Its right twig is the third bell hook.
    place(-.945,0,.21,-.055);
    contact(0,0,.352,.295,.461);
    ball(0,.017,0,.261,.031,.227,white,PACKED);
    ball(0,.192,0,.212,.20,.208,white,PACKED);
    ball(.017,.452,-.013,.167,.167,.163,white,PACKED);
    ball(.004,.68,0,.153,.149,.153,white,PACKED);
    for(let i=0;i<3;i++)bead(.022,.407+i*.052,.15-.009*abs(i-1),.017,ink,SHINY);
    for(const d of [-1,1]){
      bead(d*.054,.714,.137,.016,ink,SHINY);
      bead(d*.054-.004,.719,.15,.003,white,WINDOW);
    }
    for(let i=-3;i<=3;i++)bead(i*.019,.635+.003*i*i,.144-abs(i)*.002,.007,ink);
    rod(.008,.684,.135,.021,.679,.313,.025,0xf27626,0,10,.002);
    lathe(0,0,0,[[.528,.121],[.538,.155],[.567,.166],[.608,.151],[.618,.132]],red,KNIT,32);
    for(let i=0;i<2;i++)rod(0,.551+i*.025,0,0,.559+i*.025,0,.166-i*.004,cream,KNIT,30);
    cube(.106,.48,.133,.053,.155,.023,red,KNIT,.38);
    lathe(0,0,0,[[.773,0],[.77,.205],[.785,.21],[.798,.175],[.798,.113],
      [.947,.119],[.955,.118],[.956,0]],0x26202b,0,28);
    rod(0,.805,0,0,.835,0,.118,red,KNIT,28);
    ball(0,.957,0,.121,.013,.126,white,SNOW);
    ball(-.128,.796,.067,.05,.024,.044,white,SNOW);
    bead(.048,.83,.115,.023,red,SHINY);
    rod(.117,.439,.052,.299,.571,.096,.014,wood,TIMBER,7,.009);
    rod(.227,.517,.077,.244,.589,.096,.011,wood,TIMBER,7,.006);
    rod(-.113,.461,.046,-.293,.582,.126,.015,wood,TIMBER,7,.011);
    rod(-.292,.581,.125,-.357,.603,.138,.011,wood,TIMBER,7,.008);
    rod(-.27,.564,.113,-.28,.627,.126,.011,wood,TIMBER,7,.005);
    rod(-.299,.59,.131,-.303,.558,.17,.008,brass,GOLD);
    for(const [x,z,r,a,col,pattern,ribbon] of [
      [-.165,.837,.303,.039,0xc51b31,DOTS,gold],[-.562,.847,.263,-.207,0x173763,PARCEL,cream],
      [.697,.671,.232,.185,0x325245,STRIPE,gold],[-.805,.671,.167,.188,0xc89848,0,red],
      [-.20,-.749,.238,.092,0x176964,DOTS,gold],[.066,-.892,.184,-.217,0xb3202a,STRIPE,cream]]){
      place(x,0,z,a);
      contact(0,0,r*.861,r*.861,.433);
      const H=r*(pattern===DOTS?1.175:.904),m=ribbon===gold?GOLD:SHINY;
      cube(0,H*.38,0,r,H*.765,r,col,pattern);
      cube(0,H*.765,0,r*1.013,H*.046,r*1.013,0x411818);
      cube(0,H*.898,0,r*1.063,H*.219,r*1.063,col,pattern);
      for(const d of [-1,1]){
        for(const [y,h,rim] of [[.382,.768,.503],[.894,.227,.538]]){
          cube(0,H*y,d*r*rim,r*.151,H*h,.007,ribbon,m);
          cube(d*r*rim,H*y,0,.007,H*h,r*.151,ribbon,m);
        }
        // Loop the two ribbons around a folded centre, with a loose cut tail.
        for(let wing=0;wing<2;wing++){
          let prev;
          const angle=wing?1.19+a:.19-a,co=cos(angle),si=sin(angle);
          for(let i=0;i<=15;i++){
            const t=tau*i/15,u=d*r*(wing?.148:.194)*(1-cos(t));
            const v=H+r*(.084-.047*cos(t)+.093*sin(t)+.053*(1-cos(t))*(1+d*.23));
            const z=.078*r*d*sin(t),w=.101*r*(.742-.277*cos(t));
            const p=[];
            for(const e of [-1,0,1]){
              const b=z+w*e;
              p.push(V(u*co-b*si,v+(e?.013*r*e*cos(t):r*.022),b*co+u*si));
            }
            if(prev)for(let k=0;k<2;k++)face(prev[k],prev[k+1],p[k+1],p[k],ribbon,m);
            prev=p;
          }
        }
        let edge;
        for(let j=0;j<=8;j++){
          const t=j/8,X=d*r*t*.414,Z=r*(.384*t+.049*sin(6.7*t)),Y=H+r*(.056+.067*sin(5*t)+t*.042);
          const ends=[V(X-.044*r,Y,Z+.073*r),V(X+.044*r,Y+.034*r,Z-.073*r)];
          if(edge)face(edge[0],edge[1],ends[1],ends[0],ribbon,m);
          edge=ends;
        }
      }
      cube(0,H+.005,0,r*.153,.008,r*1.067,ribbon,m);
      cube(0,H+.005,0,r*1.067,.01,r*.153,ribbon,m);
      ball(0,H+.031,0,r*.084,r*.071,r*.093,ribbon,m);
    }
    for(const [x,z,a] of [[-.797,.91,.4],[.515,.924,-.38]]){
      place(x,0,z,a);
      rod(0,.005,0,0,.246,0,.019,white,PEPPERMINT,10);
      let prev=[0,.246,0];
      for(let j=1;j<=12;j++){
        const c=j/12*PI,p=[-.067+.067*cos(c),.246+.067*sin(c),0];
        rod(...prev,...p,.019,j%2?white:red,0,8);prev=p;
      }
    }

    // Eight asymmetric whorls. Each spray is folded along the spine and split into side shoots.
    place(-.217,0,-.107);
    contact(0,0,.694,.694,.32);
    rod(0,0,0,0,1.94,0,.092,wood,TIMBER,11,.019);
    const pine=[0x0d351c,0x144426,0x235327,0x295a2a,0x174422,0x2d5b29];
    const greens=[0x254619,0x386126,0x214521,0x699c61,0x2b621e,0x1e4f23];
    const enamel=[0xba0028,0xe9d9c1,gold,0xb8122c,brass,0xdcdec9,0x10655d,0xc41c31,gold];
    for(let level=0;level<8;level++){
      const radius=[.697,.635,.588,.492,.417,.352,.28,.184][level];
      const Y=[.413,.604,.841,1.008,1.271,1.473,1.669,1.865][level],H=.253-level*.019;
      lathe(0,0,0,[[Y-H-.09,radius*.316],[Y-H*.88,radius*.601],[Y-.076,radius*.471],[Y+.127,radius*.11]],0x0b2f17,0,15);
      const count=18-level;
      for(let j=0;j<count;j++){
        const a=tau*(j+level*.419+rand()*.359)/count,C=cos(a),S=sin(a),R=radius*(.779+rand()*.314+.048*cos(3*a+level)),
          dy=H*(.596+rand()*.59),W=radius*(.193+rand()*.101),curl=(rand()-.444)*.057,lean=rand()-.5;
        const up=v=>Y-dy*(.626*v+.374*v*v)+curl*v*v;
        const point=(v,u,rise)=>{
          const w=W*(u+lean*v*v*.434);
          return V(C*R*v-S*w,up(v)+rise-.039*u*u,S*R*v+C*w);
        };
        // A shorter, darker spray peeks out just below the main stem.
        const lower=point(.118,.15,-.072),joint=point(.41,.288,-.094),end=point(.772,.593,-.137);
        for(const d of [-1,1]){
          const side=point(.571,.511+d*.572,-.117);
          face(lower,joint,side,null,pine[(j+level)%4],NEEDLES);
          face(joint,end,side,null,pine[(j+level+1)%3],NEEDLES);
        }
        const p=point(.136,0,.007),q=point(1,0,0),mid=point(.613,0,.032);
        for(const d of [-1,1]){
          const edge=point(.678,d*.46,-.018);
          face(p,mid,edge,null,pine[floor(rand()*pine.length)],NEEDLES);
          face(edge,q,mid,null,pine[floor(rand()*pine.length)],NEEDLES);
          for(let k=0;k<6;k++){
            const t=k*.084+.331,jump=.874-.097*k+.177*rand(),tip=t+.103+rand()*.123;
            const A=point(t,0,.048),B=point(t+.111,d*.143,.028),D=point(tip,d*jump,.003);
            face(A,B,D,null,pine[floor(rand()*pine.length)],NEEDLES);
            const dust=rand(),frosted=rand()<.371+.263*cos(a*3+level);
            // A curved stem carries six opposing pairs of needles. The lee side
            // stays green while clumps of rime trace the exposed side of a twig.
            const stem=point(t-.053,0,.054),crown=point(tip+.015,d*jump,.031);
            needles.push(stem,crown,frosted?0xa9d0ac:0x426b24,.004);
            for(let f=0;f<6;f++){
              const g=(f+rand()*.71)/6,v=t+(tip-t)*g,z=d*jump*g,rise=.064-.034*g;
              const spine=point(v,z,rise),length=.046+.036*rand(),spread=.128+.056*rand();
              for(const wing of [-1,1]){
                const ice=frosted&&(wing===d||f>3||dust<.47);
                const end=point(v+length+wing*d*.025,z+d*jump*.132+wing*spread*(1-.39*g),rise-.012+.009*wing*d);
                const color=ice?f%2?0xeff4e9:0xc2ded5:greens[(j+k+f+wing+1)%6];
                needles.push(spine,end,color,ice?.0042+dust*.0036:.0035+dust*.0019);
              }
            }
            if(k>1){
              const a=point(t-.11,d*.074,.054),b=point(t,d*.117,.043);
              face(a,b,point(tip+.031,d*jump*.64,-.013),null,(j+k+level)%7?0x358158:0xe1e6d5,NEEDLES,0,2);
            }
          }
        }
        if(rand()<.407){
          const t=.631+rand()*.22,y=up(t)+.057,r=.015+.045*rand();
          ball(C*R*t,y-.011,S*R*t,r,.009+.011*rand(),r*1.062,white,SNOW);
          if(r>.039){
            ball(C*R*t-S*.037,y-.012,S*R*t+C*.037,r*.711,.014,r*.58,white,SNOW);
            ball(C*R*t+S*.036,y-.008,S*R*t-C*.036,r*.661,.008,r*.492,white,SNOW);
            ball(C*R*t+S*.052,y-.022,S*R*t-C*.052,.009,.012,.008,white,SNOW);
          }
        }
        if((j+level)%3===0||rand()<.112){
          const c=enamel[floor(rand()*enamel.length)],r=(.021+rand()*.032)*(1-level*.031);
          const x=C*R*.977,z=S*R*.977,y=up(.917)-r*.572;
          const metal=c===gold||c===brass,drop=(j+level)%7===2?1.312:1;
          ball(x,y,z,r,r*drop,r,c,metal?GOLD:SHINY);
          bead(x,y+r*drop,z,r*.351);bead(x,y+r*(drop+.261),z,r*.183,brass);
          light(x,y,z,r*3.15,metal?'255,168,24':c===0xba0028||c===0xc41c31?'255,28,12':'158,222,228',floor(level*.35));
        }
      }
    }
    let prev;
    const beadSizes=[.023,.012,.016,.029,.016,.012,.022,.014];
    for(let i=0;i<240;i++){
      const f=i/239,a=f*5.31*tau+.4,Y=.332+1.545*f+.046*cos(a*3);
      const r=.528*(1-f)+.083+.021*cos(tau*(Y-.17)/.221);
      const p=[r*cos(a),Y,r*sin(a)];
      if(prev)rod(...prev,...p,.006,brass,GOLD,4);
      const size=beadSizes[i%8]*(.899+.251*rand())*(1-.18*f);
      bead(...p,size,i%7?gold:brass);
      if(i%12===2)light(...p,.099,'255,193,48',floor(f*2.99));
      if(i===56||i===102||i===144)glints.push([ox+p[0],p[1],oz+p[2]]);
      prev=p;
    }
    rod(0,1.777,0,0,2.104,0,.017,gold,GOLD);
    const tips=[];
    for(let i=0;i<10;i++){
      const a=i/10*tau,r=i%2?.082:.201;
      tips.push(V(sin(a)*r,2.075+cos(a)*r,0));
    }
    for(const d of [-1,1]){
      const center=V(0,2.075,.068*d);
      for(let i=0;i<10;i++)face(tips[i],tips[(i+1)%10],center,null,gold,STAR);
    }
    light(0,2.084,.091,.276,'255,170,41',3);
    return {points:new Float32Array(points),screen:new Float32Array(points.length),indices:new Uint32Array(indices),
      ids:new Uint32Array(ids),flags:new Uint8Array(flags),surfaces,balls,lights,contacts,needles,glints,fixed,fixedBalls};
  }


  function buffer(c,W,H){
    const target=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):
      typeof document!=='undefined'?document.createElement('canvas'):new c.canvas.constructor(W,H);
    target.width=W;target.height=H;
    return target;
  }
  // Rasterize opaque facets first. Store reciprocal camera depth, so a flake or light can
  // be compared directly with the object it crosses, even at the edge of a close-up.
  function raster(out,C,base,casting=false){
    const {W,H,depth,id,scale,fast}=out,{points,screen,indices,ids,flags,surfaces,balls,fixed,fixedBalls}=scene;
    const fx=C.f*scale,cx=C.cx*scale,cy=C.cy*scale,table=camera('table');
    depth.fill(0);
    for(let i=casting?fixed:0;i<points.length;i+=3){
      const cam=i<24?table:i<fixed?base:C;
      const x=points[i],y=points[i+1]-cam.y,z=points[i+2],z1=x*cam.b+z*cam.a;
      const inv=1/(cam.d-z1*cam.t-y*cam.u);
      screen[i]=cx+(cam.a*x-cam.b*z)*fx*inv;
      screen[i+1]=cy+(z1*cam.u-y*cam.t)*fx*inv;
      screen[i+2]=inv;
    }
    for(let i=0;i<indices.length;i+=3){
      const A=indices[i],B=indices[i+1],D=indices[i+2],mat=ids[i/3];
      if(casting&&A<fixed||fast&&flags[i/3]===2)continue;
      let y0=screen[A+1],y1=screen[B+1],y2=screen[D+1];
      if(min(y0,y1,y2)>H||max(y0,y1,y2)<0)continue;
      let x0=screen[A],x1=screen[B],x2=screen[D];
      if(min(x0,x1,x2)>W||max(x0,x1,x2)<0)continue;
      if(fast&&flags[i/3]===1&&(x1-x0)*(y2-y0)>=(x2-x0)*(y1-y0))continue;
      let z0=screen[A+2],z1=screen[B+2],z2=screen[D+2],temp;
      if(y0>y1){temp=y0;y0=y1;y1=temp;temp=x0;x0=x1;x1=temp;temp=z0;z0=z1;z1=temp;}
      if(y1>y2){temp=y1;y1=y2;y2=temp;temp=x1;x1=x2;x2=temp;temp=z1;z1=z2;z2=temp;}
      if(y0>y1){temp=y0;y0=y1;y1=temp;temp=x0;x0=x1;x1=temp;temp=z0;z0=z1;z1=temp;}
      const start=max(0,ceil(y0-.5)),end=min(H,ceil(y2-.5));
      if(start>=end)continue;
      const k=(x2-x0)/(y2-y0),dx=x1-x0-k*(y1-y0);
      if(abs(dx)<1e-7)continue;
      const dz=(z2-z0)/(y2-y0),step=(z1-z0-dz*(y1-y0))/dx;
      const top=(x1-x0)/(y1-y0),bot=(x2-x1)/(y2-y1);
      for(let y=start;y<end;y++){
        const d=y+.5-y0,L=x0+d*k,R=y+.5<y1?x0+d*top:x1+(y+.5-y1)*bot;
        const lo=max(0,ceil(min(L,R)-.5)),hi=min(W,ceil(max(L,R)-.5));
        let z=z0+d*dz+(lo+.5-L)*step;
        for(let p=y*W+lo,to=y*W+hi;p<to;p++,z+=step){
          if(z>depth[p]){id[p]=mat;depth[p]=z;}
        }
      }
    }
    // Intersect a pinhole-camera ray with each ellipsoid. Only pixels within the
    // object's projected bounds need the quadratic. Distances are in camera space.
    for(let i=casting?fixedBalls:0;i<balls.length;i++){
      const mat=balls[i],o=surfaces[mat],cam=i<fixedBalls?base:C;
      const z=cam.b*o.x+cam.a*o.z,y=o.y-cam.y,D=cam.d-cam.t*z-cam.u*y;
      const x0=(cam.a*o.x-cam.b*o.z)/D,y0=(cam.u*z-cam.t*y)/D;
      const X=cx+fx*x0,Y=cy+fx*y0;
      const r=1/sqrt(min(o.u,o.t)),ry=1/sqrt(o.v),rad=fx/(D-max(r,ry));
      const rx=rad*(r+abs(x0)*max(r,ry)),rh=rad*(ry+cam.u*r+abs(y0)*max(r,ry));
      const x1=max(0,floor(X-rx)),x2=min(W,ceil(X+rx)),y1=max(0,floor(Y-rh)),y2=min(H,ceil(Y+rh));
      if(x2<=x1||y2<=y1)continue;
      if(fast&&rx<4&&X>0&&Y>0&&X<W&&Y<H&&depth[floor(Y)*W+floor(X)]>1/(D-max(r,ry)))continue;
      const a=o.ca*cam.a+o.sa*cam.b,b=cam.b*o.ca-cam.a*o.sa;
      const ex=(cam.X-o.x)*o.ca-(cam.Z-o.z)*o.sa,ey=cam.Y-o.y,ez=(cam.X-o.x)*o.sa+(cam.Z-o.z)*o.ca;
      const qx=ex*o.u,qy=ey*o.v,qz=ez*o.t,c=ex*qx+ey*qy+ez*qz-1;
      for(let j=y1;j<y2;j++){
        const dy=(cy-j-.5)/fx,v=cam.t+dy*cam.u,d=dy*cam.t-cam.u;
        for(let k=x1;k<x2;k++){
          const dx=(k+.5-cx)/fx,u=dx*a-b*v,t=-dx*b-a*v;
          const B=qx*u+qy*d+qz*t,F=B*B-(u*u*o.u+d*d*o.v+t*t*o.t)*c;
          if(F<=0)continue;
          const inv=(sqrt(F)-B)/c,p=j*W+k;
          if(inv>depth[p]){depth[p]=inv;id[p]=mat;}
        }
      }
    }
  }
  function shadows(){
    const C=camera(-.628,[1610,8.52,.782,.971]);
    C.cx=C.cy=448;
    const N=896,depth=new Float32Array(N*N);
    raster({W:N,H:N,depth,id:new Uint32Array(N*N),scale:1},C,C,true);
    const ao=new Float32Array(512*512);
    for(const [x,z,r,R,dark] of scene.contacts){
      const X=x*128+256,Z=z*128+256,rx=r*128,rz=R*128;
      for(let j=max(0,floor(Z-rz*1.6));j<min(512,Z+rz*1.6);j++)for(let i=max(0,floor(X-rx*1.6));i<min(512,X+rx*1.6);i++){
        const dx=(i-X)/rx,dz=(j-Z)/rz;
        ao[j*512+i]+=dark*exp(-1.5*(dx*dx+dz*dz));
      }
    }
    const noise=new Float32Array(65536),oak=new Float32Array(4096),rings=new Float32Array(4096),bark=new Float32Array(2048*48);
    for(let i=0;i<65536;i++)noise[i]=rand()-.5;
    // Vary earlywood, latewood and the width of the winter growth lines. The
    // table is sawn along the grain, the stump across it. Each has a separate scale.
    for(let i=0;i<4096;i++){
      const u=i*.024,v=u+.134*sin(u*.68)+.059*sin(u*3.2);
      oak[i]=.581+.133*sin(v*.912)+.082*sin(v*1.978)+.036*sin(v*4.77)+.013*sin(v*9.739)+.053*noise[floor(v*1.64)];
      const q=i*.0096+.412*sin(i*.00941)+.341*sin(i*.00271),k=q-round(q);
      rings[i]=.982+.052*noise[round(q)+71]-.151/(1+94*k*k);
    }
    // A ridge bends around knots as the bark peels. Isolated crevices split into
    // short cracks and chips at different heights, including on the dark side.
    for(let i=0;i<2048;i++){
      const a=tau*i/2048,swirl=sin(9*a)+.59*sin(31*a);
      const slope=sin(12*a)+.617*cos(39*a)+.413*cos(87*a);
      for(let j=0;j<48;j++){
        const f=j/48;
        const u=floor(i+7*swirl+11*f*(1-f)*slope+6*f*f*swirl+1.84*noise[(i>>2)+((j>>2)<<9)]);
        const split=floor(u/3),vein=floor(u/11),chip=noise[(u*31+(j>>2))&65535];
        const v=noise[(vein*311)&65535],w=noise[(split*41+(j>>4))&65535];
        const pit=noise[(split*11+(j>>3)+61)&65535];
        const groove=pit<-.321?.141:pit>.435?-.083:0;
        bark[i+2048*j]=.371+.241*v+.13*w-groove+.062*chip+
          (chip>.468?.115:0)-.107*f-.155*max(0,f-.722);
      }
    }
    return {C,depth,ao,noise,oak,rings,bark};
  }
  function illuminate(out,cam,base,start,end){
    const {depth,id,W,pixels,scale,fast}=out,{surfaces}=scene,{C,depth:map,ao,noise,oak,rings,bark}=shadow;
    const F=cam.f*scale,cx=cam.cx*scale,cy=cam.cy*scale,table=camera('table');
    const lx=-.326,ly=.824,lz=.462;
    for(let j=start,p=start*W;j<end;j++){
      const v=(cy-j-.5)/F,forward=cam.t+cam.u*v,dy=cam.t*v-cam.u;
      for(let i=0;i<W;i++,p++){
        const iz=depth[p];
        if(!iz){pixels[p]=0;continue;}
        const o=surfaces[id[p]];
        if(fast&&o.preview){pixels[p]=o.preview;continue;}
        const m=o.m,D=1/iz,u=(i+.5-cx)/F;
        const y=cam.Y+dy*D,c=m===TABLE?table:y<-.102?base:cam;
        const dx=c.a*u-c.b*forward,dz=-c.b*u-c.a*forward,x=c.X+dx*D,z=c.Z+dz*D;
        let nx=o.u,ny=o.v,nz=o.t,r=o.r,g=o.g,b=o.b;
        if(o.kind){
          const X=x-o.x,Y=y-o.y,Z=z-o.z;
          if(o.kind===1){
            const U=(X*o.ca-Z*o.sa)*o.u,T=(X*o.sa+Z*o.ca)*o.t;
            nx=U*o.ca+T*o.sa;ny=Y*o.v;nz=T*o.ca-U*o.sa;
          }else if(o.kind===2){
            const h=nx*X+ny*Y+nz*Z;
            nx=X-h*nx;ny=Y-h*ny;nz=Z-h*nz;
          }else{
            nx=X;nz=Z;
            if(m===GOLD&&y>-.17&&y<-.056){
              // A rolled metal rim reflects the snow above and the lacquer below.
              const u=clamp((y+.112)/.053,-.982,.982);
              ny=u*sqrt((X*X+Z*Z)/(1-u*u));
            }else ny*=sqrt(X*X+Z*Z);
          }
          const length=1/sqrt(nx*nx+ny*ny+nz*nz+1e-16);
          nx*=length;ny*=length;nz*=length;
        }
        let eye=-nx*dx-ny*dy-nz*dz;
        if(eye<0){nx=-nx;ny=-ny;nz=-nz;eye=-eye;}
        const sun=nx*lx+ny*ly+nz*lz;
        let shadowed=0;
        if(y>=-.011&&sun>0&&(!fast||m===GROUND)){
          const z1=x*C.b+z*C.a,Y=y-C.y,k=1/(C.d-C.t*z1-C.u*Y);
          const sx=round(C.cx+(x*C.a-z*C.b)*C.f*k),sy=round(C.cy+(z1*C.u-C.t*Y)*C.f*k);
          if(sx>1&&sx<894&&sy>1&&sy<894){
            const e=sx+896*sy,d=k+.011*k*k;
            shadowed=((map[e]>d)+(map[e-1]>d)+(map[e+1]>d)+(map[e-896]>d)+(map[e+896]>d))*.2;
          }
        }
        const lit=max(0,sun)*(1-shadowed*.83),facing=clamp(eye,0,1);
        let shade=.57+.407*lit+.106*ny+.089*facing,shine=0,warm=0;
        const X=x*o.ca-z*o.sa,Z=z*o.ca+x*o.sa;
        const grain=fast?0:noise[((floor((x-z*.39)*403)&255)<<8)+(floor((y+z*.87)*357)&255)];
        if(m===GOLD||m===STAR||m===SHINY){
          // Broad strip lights reflected into curved metal, plus pin-like highlights.
          const X=nx*c.a-nz*c.b,V=nz*c.a+nx*c.b;
          const rx=X*2*facing+u,ry=ny*2*facing+dy,rz=V*2*facing-forward;
          const A=ry-.536+rx*(.47+.147*x)+.171*x+.068*z,B=rx+.557+rz*.17+.209*x,E=rx-.718+ry*.223;
          const spot=1/(1+23*((rx+.554+.279*x)**2+(ry-.572+.134*z)**2+(rz-.49)**2));
          const strip=.941/(1+21*A*A)+.192/(1+77*B*B)+.182/(1+102*E*E)+.869*spot;
          const fresnel=1-facing;
          if(m===SHINY){
            shine=strip*strip*35+28*fresnel*fresnel+74*spot;
            shade+=.08;
            if(o.kind===1&&o.z<.59){
              const frost=1/(1+61*((rx+.569)**2+(ry-.48)**2+(rz-.65)**2));
              shade*=.839+.119*ry;
              shine+=156*frost+18/(1+26*(ry+.818)**2);
            }
          }else{
            const F=ry+.525+rx*.214;
            shade=.327+.302*lit+.148*ny+.126*facing+.527*strip+.26/(1+48*F*F);
            shine=65*strip*strip+fresnel*fresnel*47+spot*109+grain*6;
            if(m===STAR){
              shade=shade*.68+.187;shine=shine*.523+6;
            }else if(y>0){
              // Most beads mirror the tree. Only those under the softbox glint.
              const reflection=.646+.245*lit+.183*spot;
              const fir=clamp(.416-ry*1.214,0,1);
              shade=shade*reflection+.066-.128*fir;
              shine=shine*reflection*.687+7+15/(1+111*(rx+.234)**2);
              g+=fir*8;b-=fir*15;
            }else{
              const grazing=abs(X)-.877;
              const edge=1/(1+236*grazing*grazing);
              shade=shade*.891+.092*edge;
              shine=shine*(.68+.72*edge)+22*edge;
              if(o.kind===3&&y>-.19){
                const snow=clamp(ry*2.36-.367,0,1),red=clamp(-ry*3.06-.343,0,1);
                const shadeLine=1/(1+88*(ry+.063)*(ry+.063));
                const window=1/(1+39*(rx+.573)*(rx+.573))+1/(1+82*(rx-.743)*(rx-.743));
                const stud=1/(1+133*(X-.464)*(X-.464))+1/(1+271*(X+.809)*(X+.809));
                shade=.314+.229*snow+.167*window+.212*stud-.143*shadeLine+.077*lit;
                shine=38*snow+12*window+81*window*snow+22*edge+39*stud;
                r+=red*88;g-=red*51;b-=red*11;
              }
            }
            if(m===GOLD&&y<-1.325){
              const d=y+1.452;
              const edge=abs(X)-.933;
              shine+=(49+128/(1+371*edge*edge))/(1+5900*d*d);
            }
          }
        }else if(m===DRUM){
          const X=nx*c.a-nz*c.b,V=nz*c.a+nx*c.b,v=X+.148,R=X-.548;
          shade=.512+.494*V+.16/(1+27*R*R)+.118/(1+48*v*v)-.364*(y+1.23)*(y+1.23);
          r=166;g=3;b=26;
          const f=X+.013,k=y+1.305;
          shine=49/(1+62*f*f+16*k*k)+9*X*X;
          warm=34/(1+77*(1.361+y)*(1.361+y));
        }else if(m===DRIFT){
          const edge=clamp(.664-y*16,.14,1);
          shade=.942-.146*edge*edge+.031*lit+.019*grain;
          b+=edge*7-7;g-=2;
        }else if(m===GROUND||m===SNOW||m===PACKED){
          shade=.702+.173*ny+.108*lit+.033*facing+.025*grain;
          if(m===GROUND){
            const stain=ao[(floor(z*128+256)<<9)+floor(x*128+256)]||0;
            shade-=.046+min(.416,stain)+.051*shadowed;
            if(y>0)shade+=.049*(1-ny);
            g-=3;b-=8;
            const tx=x-.568,tz=z-.40;
            warm=32/(1+13*(tx*tx+tz*tz));b+=10*shadowed+21*stain;
          }else{
            const edge=1-facing;
            shade-=.057*edge*edge;
            if(y<.066)shade-=.011;
            if(m===PACKED&&!fast){
              // Cool contact shadows where the snowballs press against the
              // neck, scarf and brim. A few coarse grains glitter in side light.
              const fold=.129/(1+1503*(y-.039)**2)+.133/(1+1391*(y-.327)**2)+
                .181/(1+2014*(y-.568)**2)+.135/(1+2189*(y-.783)**2);
              shade-=fold+.041*shadowed-.059*grain;
              b+=fold*59;g+=fold*22;
              if(grain>.471)shine+=19*lit;
            }
          }
          b+=13*(1-ny);g+=3*(1-ny);
        }else if(m===GRAIN||m===TIMBER){
          const a=(abs(nz)>abs(nx)?x:z);
          if(m===GRAIN)shade+=.095;
          if(!fast){
            shade+=.059*grain+.015*sin((a+y*.21)*302+.8*sin(y*31));
            if(m===TIMBER){
              const fibre=oak[floor(4892*(a+y*.063)+2*sin(y*69))&4095];
              shade+=(fibre-.587)*.363+.094*grain;
            }else{
              const plaster=noise[((floor(a*105)&255)<<8)+(floor(y*117)&255)];
              shade+=plaster*.071-.168/(1+312*(y-.175)**2)-.078/(1+567*(y-.609)**2);
            }
          }
          if(m===GRAIN){
            const q=z+.384,d=x-.683;
            warm=35/(1+87*(q*q+(y-.39)**2))+26/(1+62*(d*d+(y-.34)**2));
          }
        }else if(m===BRICK){
          const row=floor(y*35),side=abs(nx)>abs(nz)?z:x;
          const k=side*16+row*.483;
          shade+=(y*35-row<.103||k-floor(k)<.06?-.201:noise[(row*34+floor(k))&255]*.29)+.103*grain;
        }else if(m===WINDOW){
          if(y>.27&&y<.51&&z<.183){
            const pane=(x-o.x)*o.ca-(z-o.z)*o.sa;
            const fire=1/(1+97*(y-.34)**2+199*pane*pane);
            r=225+51*fire;g=59+161*fire;b=9+96*fire;
            const fold=(abs(pane)-.069)*159;
            shade=abs(pane)>.064?.698+.14*sin(fold):1;
            shine=38*fire+6*grain;
          }else{
            shade=.874+.141*ny;shine=26+47*max(0,1-abs(y-.808)*9);
          }
        }else if(m===FELT){
          const fuzz=noise[((floor((x+z*.8)*271)&255)<<8)+(floor((z*.73-y)*299)&255)];
          shade+=.06+grain*.22+fuzz*.17+min(1-y,.9)*.01;
          if(grain<-.412)shade-=.347*abs(fuzz);
        }else if(m===KNIT){
          shade+=.052;
          if(!fast){
            const u=o.kind===3?atan2(nx,nz)*8.59:(X*.893+Z*.69)*61;
            const rib=abs(u-round(u)),row=y*59+rib*.982;
            shade+=.136*cos(row*tau)+.11*cos(u*tau)+.107*grain;
            if(row-floor(row)<.159)shine+=19*lit;
          }
        }else if(m===NEEDLES){
          shade+=.013+.18*grain+.055*sin(418*(x+y+z));
        }else if(m===PEPPERMINT){
          if(sin(y*231+atan2(nx,nz)*5)>.102){g=9;b=35;}
        }else if(m===DOTS||m===PARCEL||m===STRIPE){
          const u=abs(nx*o.ca-nz*o.sa)>.57?Z:X;
          if(m===STRIPE)shade+=sin(414*(y-u*.56))>.026?.55:-.041;
          else{
            const v=abs(ny)>.6?Z:y,f=m===DOTS?31:17;
            const U=u*f+floor(v*f)*.5,T=v*f;
            const a=abs(U-floor(U)-.5),b2=abs(T-floor(T)-.5);
            if(m===DOTS?a*a+b2*b2<.009:(a+b2<.21||max(a,b2)<.175&&abs(a-b2)<.027)){
              r=247;g=220;b=184;
            }
          }
          shade+=.071*grain+.071;
        }else if(m===TABLE){
          const local=abs(x)-4.309,along=z-(x>0?.791:2.091);
          const knot=along/(.063+.086*local*local+along*along);
          const step=(z+.032*x+.047*knot)*446+1.7*noise[floor((z+4)*3.63)&255];
          shade=oak[floor(step)&4095]+grain*.011;
          shade*=clamp((sqrt(x*x+z*z)-2.51)*1.063,.11,1);
          g+=9;b+=13;
        }else if(m===SLAB||m===BARK){
          const R=sqrt((x+.145)**2+(z-.142)**2),a=atan2(x,z);
          if(m===SLAB){
            const sample=R+.021*sin(a*7)+.027*sin(a*4+R*2)+(fast?0:.012*cos(a*14+R)+.003*sin(a*64+R*11));
            const rim=clamp((-1.551-y)*12,0,1),base=sqrt(x*x+z*z);
            shade=rings[floor(sample*1189)&4095]+grain*.021;
            shade*=clamp((base-1.742)*8.21,.357,1)*(.918+.076*lit-.208*rim);
            warm=29/(1+26*(base-1.851)**2);
          }else{
            const row=clamp(floor((-1.613-y)*106),0,47);
            shade=bark[(floor(a*325.949)&2047)+(row<<11)]+.03*grain+.073*lit-.086*(1-facing);
            if(y>-1.659)warm=11;
          }
        }
        const R=min(255,max(0,r*shade+shine+warm)),G=min(255,max(0,g*shade+shine*.919+warm*.592)),
          B=min(255,max(0,b*shade+shine*.85+3-warm*.127));
        pixels[p]=0xff000000|(B<<16)|(G<<8)|R;
      }
    }
  }
  let preview,detail,painted=0;
  function world(c,C,moving){
    if(!scene){scene=build();shadow=shadows();}
    const W=moving?(small?338:630):round(clamp(c.canvas.width,small?656:1472,small?856:1760));
    const H=round(h*W/w);
    // A ratchet event changes its own pose first. Keep the current high-resolution
    // backing until the camera actually moves, so its click and counter line up.
    const same=frame&&frame.turn===s.turn&&frame.lens===lens;
    if(same&&frame.W>=W)return;
    let next=moving?preview:detail;
    if(!next||next.W!==W||next.H!==H){
      const layer=buffer(c,W,H),ctx=layer.getContext('2d'),image=ctx.createImageData(W,H);
      const film=buffer(c,W,H),paint=film.getContext('2d');
      paint.scale(W/w,H/h);paint.lineJoin=paint.lineCap='round';
      next={W,H,fast:moving,scale:W/w,layer,ctx,image,film,paint,pixels:new Uint32Array(image.data.buffer),
        depth:new Float32Array(W*H),id:new Uint32Array(W*H)};
      if(moving)preview=next;else detail=next;
      painted=0;
    }
    const base=camera('drum');
    // Keep snow and the clock running while the final high-resolution pass settles.
    // A changed pose discards unfinished rows. A cold seek still gets a complete frame.
    const refining=same&&frame.fast&&!moving&&!reduced;
    if(!refining)painted=0;
    if(!painted)raster(next,C,base);
    const end=refining?min(H,painted+ceil(H/6)):H;
    illuminate(next,C,base,painted,end);
    if(end<H){painted=end;return;}
    painted=0;frame=next;
    {
      // Split, depth-tested needle strokes retain perspective width at close range.
      const {needles,screen}=scene,{depth,pixels}=frame;
      for(let j=0;j<needles.length;j+=moving?28:4){
        const a=needles[j],b=needles[j+1],color=needles[j+2];
        let x=screen[a],y=screen[a+1],z=screen[a+2];
        const dx=screen[b]-x,dy=screen[b+1]-y,dz=screen[b+2]-z,n=ceil(max(abs(dx),abs(dy)));
        if(!n||max(x,screen[b])<0||min(x,screen[b])>=W||max(y,screen[b+1])<0||min(y,screen[b+1])>=H)continue;
        const diameter=needles[j+3]*z*C.f*frame.scale,step=abs(dx)>abs(dy)?W:1;
        const broad=diameter>1.515,whiteTip=color>0xa00000;
        const tx=dx/n,ty=dy/n,tz=dz/n;
        for(let i=0;i<n;i++,x+=tx,y+=ty,z+=tz){
          if(x<0||x>=W-1||y<0||y>=H-1)continue;
          const p=floor(y)*W+floor(x);
          if(z<=depth[p])continue;
          depth[p]=z;
          pixels[p]=whiteTip&&i>n*.8?0xfff1f8fd:0xff000000|color;
          if(broad&&z>depth[p+step]&&(whiteTip||i<.68*n)){
            depth[p+step]=z;
            pixels[p+step]=0xff000000|((pixels[p+step]>>>1)&0x7f7f7f)+((color>>>1)&0x7f7f7f);
            if(diameter>2.42&&i===n-1&&p>step&&z>depth[p-step]){
              depth[p-step]=z;pixels[p-step]=0xffe6f4f2;
            }
          }
        }
      }
    }
    frame.ctx.putImageData(frame.image,0,0);
    const bowl=dome(C),paint=frame.paint;
    studio(paint,C,bowl);
    paint.drawImage(frame.layer,0,0,w,h);
    // Specular bloom at the two tangent points of the lower brass lip.
    for(const dir of [-1,1]){
      const [x,y,z]=project(camera(0),dir*1.744,-1.442,.52);
      const r=.331*z*C.f;
      if(y-r>h)continue;
      paint.save();paint.globalCompositeOperation='lighter';
      glow(paint,x,y,r*1.951,'255,146,52',.128);
      glow(paint,x,y,r,'255,192,87',dir===1?.481:.365);
      paint.restore();
    }
    paint.save();inside(paint,C,bowl);glass(paint,bowl);paint.restore();
    frame.turn=s.turn;frame.lens=lens;
    return frame;
  }


  const flakes=Array.from({length:1131},()=>[rand()*tau,.081+rand()*.889,rand(),.041+rand()*.065,rand()]);
  // Fine crystals stay closer to the axis, filling the air above the branches.
  for(let i=0;i<257;i++){
    const [a,r,t,v,q]=flakes[i];
    flakes.push([a+1.754,r*.673,1-t,v*.805,q*.464]);
  }
  function glow(c,x,y,r,color,strength){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    for(const [f,a] of [[0,1],[.17,.71],[.466,.295],[1,0]])g.addColorStop(f,'rgba('+color+','+a*strength+')');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function dome(C){
    const R=2.092,Y=(1.256-C.y)*C.t,D=C.d-(1.256-C.y)*C.u,Q=D*D-R*R;
    const rx=C.f*R/sqrt(Q);
    return {x:C.cx,y:C.cy-C.f*D*Y/Q,rx,ry:rx*sqrt(1+Y*Y/Q)};
  }
  function inside(c,C,bowl){
    c.beginPath();c.ellipse(bowl.x,bowl.y,bowl.rx,bowl.ry,0,0,tau);c.clip();
    // The projected meniscus, not a rectangular clipping plane, cuts off snowfall at the drum.
    c.beginPath();c.moveTo(0,0);c.lineTo(w,0);
    const base=camera(0),r=sqrt(2.092**2-1.256**2);
    const tangent=asin(clamp((r*r+1.256*C.Y)/(r*base.Z),0,1));
    for(let i=0;i<=36;i++){
      const a=tangent+i/36*(PI-2*tangent),p=project(base,r*cos(a),0,r*sin(a));
      if(!i)c.lineTo(w,p[1]);
      c.lineTo(p[0],p[1]);if(i===36)c.lineTo(0,p[1]);
    }
    c.closePath();c.clip();
  }
  function studio(c,C,bowl){
    const {x,y,rx,ry}=bowl;
    c.fillStyle='#020101';c.fillRect(0,0,w,h);
    glow(c,x,project(C,0,-1.465,0)[1],.37*w,'167,84,34',.149);
    c.save();inside(c,C,bowl);
    if(!sky)sky=night(c);
    c.translate(x,y);c.scale(rx,ry);
    c.drawImage(sky,-1,-1,2,2);
    const moon=-.685+.123*max(0,1-abs(C.y-1.022)*2.512);
    c.globalCompositeOperation='lighter';
    glow(c,-.337,moon,.258,'255,196,93',.46);
    glow(c,-.337,moon,.166,'255,226,161',.561);
    c.globalCompositeOperation='source-over';
    oval(c,-.337,moon,.067,.067,'#f2e7d2');
    c.restore();
  }
  function night(c){
    const layer=buffer(c,1280,1280),ctx=layer.getContext('2d');
    ctx.translate(640,640);ctx.scale(640,640);
    ctx.fillStyle=ramp(ctx,-1,1.21,['#060d1b','#010918','#010611','#030203']);
    ctx.fillRect(-1,-1,2,2);
    // The reflected room and moon remain in camera space. The cabin turns beneath them.
    const halo=ctx.createRadialGradient(0,0,.79,0,0,1);
    for(const [u,color] of [[0,'#1c374800'],[.46,'#17345922'],[.737,'#435f8921'],[.882,'#96afd242'],
      [.907,'#92bfed33'],[.927,'#142d511c'],[1,'#a8c9ff80']])halo.addColorStop(u,color);
    oval(ctx,0,0,1,1,halo);
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<93;i++){
      const X=-.616+i*.0123,Y=-.543-.046*cos(3.2*X+.56)-.017*cos(17.5*X)-.013*sin(30*X);
      const H=.153+.035*cos(X*14+2.056),R=.11+.019*cos(X*8.01);
      const alpha=.052*sin(PI*i/93)*(1-.371*X);
      ctx.save();ctx.translate(X,Y);ctx.rotate(.493-.112*cos(10*X));
      ctx.scale(R,H);
      glow(ctx,0,0,1,'16,161,117',alpha*1.327);
      glow(ctx,-.047,-.286,.944,'37,67,142',alpha*.653);
      ctx.restore();
    }
    return layer;
  }
  function visible(x,y,z,allow=.006){
    const ix=floor(x*frame.scale),iy=floor(y*frame.scale);
    if(ix<0||ix>=frame.W||iy<0||iy>=frame.H)return false;
    return frame.depth[iy*frame.W+ix]<=z+allow*z*z;
  }
  function glass(c,bowl){
    const {x,y,rx,ry}=bowl;
    c.save();c.translate(x,y);c.scale(rx,ry);
    const fog=c.createRadialGradient(0,0,.85,0,0,1);
    fog.addColorStop(0,'#b3d5ff00');fog.addColorStop(.71,'#96c3ff0b');fog.addColorStop(.93,'#edffff13');fog.addColorStop(1,'#d1e4ff39');
    oval(c,0,0,1,1,fog);
    // Diffuse reflections from two studio windows are independent of the model's yaw.
    c.save();c.rotate(.132+.118*sin(s.turn));
    glow(c,-.333,-.328,.263,'246,215,166',.066);
    for(let i=0;i<9;i++){
      const d=(i/8-.5)*.032;
      for(const [y1,h1,a] of [[-.506,.295,.018],[-.186,.168,.013]]){
        c.beginPath();c.moveTo(-.475+d,y1-d);c.lineTo(-.228-d,y1-.048-d);
        c.quadraticCurveTo(-.274-d,y1+h1*.324,-.271-d,y1+h1-.074+d);
        c.lineTo(-.491+d,y1+h1+d);c.quadraticCurveTo(-.503+d,y1+h1*.517,-.475+d,y1-d);
        c.fillStyle='rgba(255,230,202,'+a+')';c.fill();
      }
    }
    c.restore();
    for(const [r,a,b,alpha,l] of [[.995,-2.57,-1.673,.214,.003],[.969,-2.302,-1.066,.125,.005],
        [.989,-.783,.511,.24,.004],[.96,-.216,.468,.096,.011],[.982,2.61,3.54,.224,.005]]){
      const theta=.038*sin(s.turn);
      c.beginPath();c.arc(0,0,r,a+theta,b+theta);
      c.strokeStyle='rgba(182,218,248,'+alpha+')';c.lineWidth=l;c.stroke();
    }
    c.restore();
  }
  let flakeLight;
  function snowfall(c,C){
    if(!flakeLight){
      flakeLight=buffer(c,48,48);
      const paint=flakeLight.getContext('2d'),g=paint.createRadialGradient(24,24,0,24,24,24);
      g.addColorStop(0,'#fffefa');g.addColorStop(.31,'#eef5ffe1');
      g.addColorStop(.53,'#ddedff7a');g.addColorStop(1,'#c7e4ff00');
      paint.fillStyle=g;paint.fillRect(0,0,48,48);
    }
    const snowTime=reduced?0:clock,phase=reduced?0:s.flight,soft=[];
    // Batch the individual flakes by opacity. All are born inside the dome and
    // tested against the depth buffer, including the out-of-focus foreground.
    for(let band=0;band<5;band++){
      c.globalAlpha=.427+band*.127;c.fillStyle=band===0?'#c9dbed':'#fafaff';c.beginPath();
      for(let i=band;i<flakes.length;i+=5){
        const [a,r,t,v,q]=flakes[i],height=(t-snowTime*v+phase*.017)%1;
        const y=.011+3.208*(height<0?height+1:height);
        const radius=r*sqrt(max(0,4.213-(y-1.256)**2));
        const angle=a+.226*sin(snowTime*.699+a*3.5)+.185*phase-eddy*r+(reduced?0:burst*.26*q);
        const x=radius*cos(angle),z=radius*sin(angle),u=C.b*x+C.a*z,b=y-C.y;
        const Z=1/(C.d-C.t*u-C.u*b);
        const X=C.cx+(C.a*x-C.b*z)*C.f*Z,Y=C.cy+(C.u*u-C.t*b)*C.f*Z;
        if(!visible(X,Y,Z))continue;
        const near=clamp((C.d*Z-1)*2.4,0,1);
        const k=clamp(C.f*Z*(.0024+.0057*q*q)*(1+near*(band<2?.861:.137)),.723,band<2?5.2:3.47);
        if(k>2.42&&near>.26&&band<2){soft.push(X,Y,k*1.81);continue;}
        c.moveTo(X+k,Y);c.arc(X,Y,k,0,tau);
      }
      c.fill();
    }
    // Bursts travel together at the front of the sphere. Individual particles
    // retain their own depth, so a group disperses as it turns past the toys.
    for(let i=0;i<9;i++){
      const a=i*2.399+.174*phase+.21*sin(snowTime*.91+3*i)+eddy;
      const height=(i*.382+.85-snowTime*.087)%1;
      for(let j=0;j<9;j++){
        const psi=a+.137*sin(7*j+i+.563*snowTime);
        const y=.174+2.892*(height<0?height+1:height)+.133*cos(j*2.48+.743*snowTime);
        if(y<.151||y>3.173)continue;
        const r=sqrt(4.093-(y-1.256)**2)*(.849+.13*cos(j*2.33+i));
        const x=r*sin(psi),z=r*cos(psi),front=C.b*x+C.a*z;
        if(front<.126)continue;
        const [X,Y,Z]=project(C,x,y,z);
        if(visible(X,Y,Z))soft.push(X,Y,clamp((.012+.006*sin(j*9.5+i))*C.f*Z*(.71+.293*front),1.37,10));
      }
    }
    c.globalAlpha=.738;
    for(let i=0;i<soft.length;i+=3){
      const x=soft[i],y=soft[i+1],r=soft[i+2];
      c.drawImage(flakeLight,x-r,y-r,r*2,r*2);
    }
    c.globalAlpha=1;
    for(let i=0;i<10;i++){
      const time=(i*.1+snowTime*.419)%1;
      const [x,y,z]=project(C,.942+(.198+eddy*.438)*time+.097*time*sin(time*8+snowTime),1.357+.72*time,-.537+.14*time);
      if(visible(x,y,z))glow(c,x,y,C.f*z*(.044+.113*time),'191,202,209',.363*(1-time));
    }
  }
  function sparkle(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.moveTo(x,y-r);
    for(let j=0;j<4;j++){
      const a=j*PI*.5;
      c.quadraticCurveTo(x,y,x+r*cos(a),y+r*sin(a));
    }
    c.fill();
  }
  function lamps(c,C){
    c.save();c.globalCompositeOperation='lighter';
    // Moving light climbs the garland. The star reflects the airship only as
    // it passes, so the top of the tree goes dark between passes.
    const power=reduced?0:min(1,s.power*5.77);
    const pass=power*clamp((cos(s.flight-s.turn+.18+eddy*.36*power)-.968)*31.25,0,1)**2;
    // Three polished bulbs catch the side light as the snowman comes into view.
    // The branch can hide the source even while the next bulb shines through.
    const facing=clamp(1-abs(wrap(s.turn+1.053))/.814,0,1);
    if(facing>.025){
      for(let j=0;j<scene.glints.length;j++){
        const [X,Y,Z]=project(C,...scene.glints[j]);
        if(!visible(X,Y,Z,.062))continue;
        const pulse=.5+.5*cos(s.flight*5.287+j*2.344);
        const intensity=ease(facing)*(.096+power*(.153+.751*pulse*pulse));
        const R=C.f*Z*(j===1?.451:.367);
        glow(c,X,Y,R*1.47,'255,108,14',intensity*.167);
        glow(c,X,Y,R*.879,'255,155,35',intensity*.329);
        glow(c,X,Y,R*.476,'255,190,69',intensity*.815);
        glow(c,X,Y,R*.207,'255,229,169',intensity*1.28);
        sparkle(c,X,Y,R*.121*intensity,'#fffada');
      }
    }
    const height=.562+1.105*(.5+.5*cos(s.flight*1.734-.592));
    const sweep=power*max(0,cos(s.flight*2.64+.092))**3;
    for(const {x,y,z,r,color,circuit,phase} of scene.lights){
      const [X,Y,Z]=project(C,x,y,z);
      if(!visible(X,Y,Z,r*.34))continue;
      const on=circuit===3?s.rung===7:s.rung&(1<<circuit);
      const size=r*Z*C.f;
      if(circuit===3){
        glow(c,X,Y,size,'255,157,31',.047+pass*.486);
        if(pass>.03){
          glow(c,X,Y,size*.397,'255,217,117',.786*pass);
          sparkle(c,X,Y,size*.316*pass,'#fff6ce');
        }
        continue;
      }
      const dt=ringing[circuit]-.17-.139*abs(sin(phase));
      const pulse=on&&dt>0?max(0,1-dt*1.12):0;
      const a=(r>.212?.202:.037)+(on?.086:0)+pulse*(r>.21?.357:.177)+(reduced?0:.031*sin(clock*2.9+phase));
      glow(c,X,Y,size*(1+pulse*.516),color,a);
      if(r===.099&&sweep>.029){
        const level=max(0,1-abs(height-y)/.116)*sweep;
        if(level>0){
          glow(c,X,Y,size*2.116,'255,139,23',level*.644);
          glow(c,X,Y,size*.969,'255,210,111',level*.692);
          sparkle(c,X,Y,size*.33*level,'#fff7bd');
        }
      }
      if(r<.19){
        const p=sin((reduced?0:clock)*1.48+phase);
        const q=on?max(0,p*19-18.342):max(0,p*52-51.664);
        if(q>0)sparkle(c,X,Y,size*q*.441,'#fff8d8');
        if(on)oval(c,X,Y,size*.043,size*.043,'#ffeda2');
      }
    }
    c.restore();
  }
  // An airmail dirigible circles the top of the tree. Points on its ribs and gondola
  // are transformed separately so the propeller really crosses from far side to near.
  function airship(c,C){
    const a=s.flight+eddy*.36*min(1,s.power*5.77),r=.917;
    const pos=t=>[r*sin(t),2.396+.094*cos(2*t+.45),r*cos(t)];
    const [x,y,z]=pos(a);
    const point=(u,v,t)=>project(C,x-u*cos(a)+t*sin(a),y+v,z+u*sin(a)+t*cos(a));
    const [X,Y,Z]=point(0,0,0),size=Z*C.f;
    if(Y<-.21*size||Y>h+.21*size)return;
    // Gilded dust from the propeller has a narrow, bright core. Older flecks
    // spread out behind the gondola and dim as they travel to the far side.
    for(let band=0;band<5;band++){
      c.globalAlpha=1-band*.166;c.fillStyle=band%2?'#fff9c6':'#ffce53';c.beginPath();
      for(let i=0;i<40;i++){
        const t=(band+i/40)*.2,d=a+.218+t*1.265;
        const width=.013+.067*t;
        const [U,V,W]=project(C,r*sin(d)+width*cos(i*24.76+band),
          2.339+.094*cos(2*d+.45)+width*(sin(i*11.11+band*2.99)+.61*cos(i*31.7+a*2.24)),r*cos(d));
        if(!visible(U,V,W))continue;
        const radius=max(.547,C.f*W*(.0049+.00336*cos(i*67.51+band*1.707)));
        c.moveTo(U+radius,V);c.arc(U,V,radius,0,tau);
      }
      c.fill();
    }
    c.globalAlpha=1;
    for(let i=0;i<8;i++){
      const d=a+.268+i*.122,[x,y,z]=pos(d);
      const [U,V,W]=project(C,x,y-.048+.03*sin(i*31.5+a),z);
      if(!visible(U,V,W))continue;
      glow(c,U,V,.079*C.f*W,'255,171,45',.177-i*.016);
      sparkle(c,U,V,C.f*W*(.011+.008*sin(i*24.77+a*5)),'#fff9bc');
    }
    if(!visible(X,Y,Z,.095))return;
    c.save();
    const poly=(dots,col,stroke,width=.004)=>path(c,dots.flatMap(p=>p.slice(0,2)),stroke,max(.41,size*width),col);
    const body=point(.024,0,0),view=cos(a-s.turn);
    for(const j of [-1,1]){
      poly([point(-.137,.029*j,0),point(-.242,.119*j,0),point(-.266,.098*j,0),point(-.227,0,0)],'#a72125','#efbb58');
    }
    for(const k of [-1,1]){
      for(const i of [-1,1])poly([point(.142*i,-.37*.1,k*.079),point(.061*i,-.115,k*.021)],null,'#fce5a2',.003);
    }
    poly([point(-.084,-.109,.031),point(.101,-.109,.031),point(.058,-.159,.022),point(-.064,-.152,.022)],'#923423','#eda949',.007);
    for(let i=-1;i<=1;i++){
      const p=point(.042*i,-.129,.032);
      oval(c,p[0],p[1],size*.009,size*.008,'#fff1ae');
    }
    // Sort the painted fabric panels by depth. The convex hull hides the far ribs.
    const panels=[];
    const rib=(u,a)=>point(.22*cos(u),.09*sin(u)*cos(a),.093*sin(u)*sin(a));
    const ridges=[];
    for(let i=0;i<12;i++){
      const row=[];
      for(let j=0;j<=10;j++)row.push(rib(j*PI/10,i*tau/12));
      ridges.push(row);
    }
    for(let i=0;i<12;i++){
      const front=ridges[i],back=ridges[(i+1)%12];
      const t=.671+.244*cos((i+.5)*tau/12);
      const rgb=i%2?[255,216,125]:[222,24,36];
      panels.push({pts:front.concat([...back].reverse()),z:front[5][2]+back[5][2],
        color:'rgb('+rgb.map(x=>round(t*x)).join(',')+')'});
    }
    panels.sort((a,b)=>a.z-b.z);
    for(const {pts,color} of panels)poly(pts,color,color,.002);
    const shine=point(.067,.043,view>=0?.064:-.064);
    glow(c,shine[0],shine[1],size*.111,'255,206,117',.362);
    for(const u of [.55,1.47,2.599]){
      const row=[];
      for(let j=0;j<=16;j++){
        const phase=(j/16-.5)*PI+PI*.5*(view>=0?1:-1);
        row.push(rib(u,phase));
      }
      poly(row,null,'#ffda78',.006);
    }
    const p=point(-.259,0,0),angle=a*31;
    if(abs(view)>.05){
      const u=point(-.259,.059*cos(angle),.059*sin(angle)),v=point(-.259,-.059*cos(angle),-.059*sin(angle));
      poly([u,v],null,'#f7d291',.008);
      oval(c,p[0],p[1],size*.011,size*.011,'#f2ae45');
    }
    const lamp=point(0,-.159,0);
    glow(c,lamp[0],lamp[1],.09*size,'255,156,26',.691);
    sparkle(c,body[0]-.019*size,body[1]-.042*size,.041*size,'#ffeb9c');
    c.restore();
  }


  // Physical effects only. A trusted event on this canvas opens the output. Replay,
  // focus and visibility events never unlock a speaker or resume a suspended sound.
  let ac,output,armed=false,lastClick=-1,lastRatchet=-1;
  const voices=new Set(),samples=new Map();
  function unlock(e){
    if(!e.isTrusted||document.hidden)return;
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context){s.audio='unavailable';return;}
    if(s.muted&&e.type==='keydown'&&e.key.toLowerCase()!=='m')return;
    if(s.muted&&e.type==='pointerdown'){
      const box=canvas.getBoundingClientRect();
      if((e.clientX-box.left)*w/box.width<w-82||(e.clientY-box.top)*h/box.height>79)return;
    }
    try{
      if(!ac){
        ac=new Context();
        output=ac.createGain();output.connect(ac.destination);
      }
      armed=true;
      output.gain.value=.78;
      s.audio='active';
      if(ac.state!=='running')ac.resume().catch(()=>{armed=false;s.audio='unavailable';});
    }catch{armed=false;s.audio='unavailable';}
  }
  function silence(){
    armed=false;
    if(output)output.gain.value=0;
    for(const node of voices)node.stop();
    voices.clear();
    if(ac?.state==='running')ac.suspend().catch(()=>{});
    if(s.audio==='active')s.audio='ready';
  }
  function attach(el){
    canvas=el;
    canvas.addEventListener('pointerdown',unlock,true);
    canvas.addEventListener('keydown',unlock,true);
    canvas.addEventListener('blur',blur);
    return ()=>{
      canvas.removeEventListener('pointerdown',unlock,true);
      canvas.removeEventListener('keydown',unlock,true);
      canvas.removeEventListener('blur',blur);
      silence();ac?.close().catch(()=>{});
    };
  }
  function sound(kind,pan=0){
    if(!armed||s.muted||!ac)return;
    const now=ac.currentTime;
    if(kind==='gear'){
      if(now-lastRatchet<.018)return;
      lastRatchet=now;
    }
    if(kind==='turn'||kind==='tick'){
      if(kind==='tick'&&s.last>=0&&ringing[s.last]<1.144)return;
      if(now-lastClick<.064)return;
      lastClick=now;
    }
    try{
      const metal=typeof kind==='number',last=metal&&s.rung===7,id=last?kind+3:kind;
      if(!samples.has(id)){
        const rate=ac.sampleRate;
        const buffer=ac.createBuffer(1,ceil(rate*(metal?last?3.376:2.36:.156)),rate),data=buffer.getChannelData(0);
        const freq=metal?[938,612,1175][kind]:kind==='gear'?487:kind==='turn'?344:kind==='tick'?690:282;
        const force=kind==='gear'?.365:kind==='tick'?.034:kind==='turn'?.054:.19;
        if(metal){
          // Frequency ratio, impact amplitude and damping for each shell.
          // The loose clapper rebounds once. The porch bell has a low hum,
          // while the thin bell on the twig sustains two close upper modes.
          const tail=last?.679:1;
          const modes=[
            [[1,.162,4.22*tail],[1.013,.078,4.22*tail],[2.613,.155,8.67],[4.191,.104,15.27],[2.613,.079,41,.054]],
            [[1,.199,3.192*tail],[1.0021,.063,3.192*tail],[.486,-.154,3.192*tail],[1.651,.068,6.14],[2.438,.095,13.71]],
            [[1,.206,3.084*tail],[1.0037,.092,3.084*tail],[2.788,.129,5.362],[5.129,.063,9.51]]
          ];
          // Integrate each damped resonator with constant coefficients. This
          // avoids evaluating oscillators and exponential envelopes per sample.
          for(const [ratio,A,damping,delay=0] of modes[kind]){
            const a=tau*freq*ratio/rate,r=exp(-damping/rate),k=2*r*cos(a),loss=r*r;
            const start=round(delay*rate),end=min(data.length,start+ceil(10*rate/damping));
            let x=0,y=-A*sin(a)/r;
            for(let i=start;i<end;i++){
              const next=k*x-loss*y;
              data[i]+=x;y=x;x=next;
            }
          }
          const attack=exp(-[1570,940,1463][kind]/rate),fall=exp(-[316,211,445][kind]/rate);
          let noise=1131,previous=0,excitation=[.168,.183,.073][kind],quiet=1;
          for(let i=0;i<min(data.length,ceil(rate*.067));i++){
            const x=(noise=imul(noise,16807)>>>0)/2147483648-1;
            const impact=kind===1?.51*x+.49*previous:x;
            data[i]=(data[i]+impact*excitation)*(1-quiet)*(kind===1?1+excitation*1.27:1);
            previous=x;quiet*=attack;excitation*=fall;
          }
        }else{
          let noise=1131,previous=0;
          for(let i=0;i<data.length;i++){
            const t=i/rate,x=(noise=imul(noise,16807)>>>0)/2147483648-1,p=t*tau*freq;
            const r=t-.034;
            data[i]=force*((.56*x+.197*previous+.331*sin(4.137*p))*exp(-393*t)+
              (.67*sin(p)+.385*sin(2.56*p))*exp(-99*t)+(r>0?(.27*x+.41*sin(1.141*p))*exp(-184*r):0));
            previous=x;
          }
        }
        samples.set(id,buffer);
      }
      const node=ac.createBufferSource();
      node.buffer=samples.get(id);
      if(ac.createStereoPanner){
        const p=ac.createStereoPanner();p.pan.value=clamp(pan,-.78,.78);
        node.connect(p);p.connect(output);
      }else node.connect(output);
      voices.add(node);node.onended=()=>voices.delete(node);
      node.start(now);
    }catch{silence();s.audio='unavailable';}
  }

  function say(text,seconds=1.5){s.message=text;tip=seconds;}
  function mute(){
    s.muted=!s.muted;
    if(s.muted)silence();else sound('gear');
    say(s.muted?'已静音':s.audio==='unavailable'?'当前设备无声':'已开启声音');
  }
  function reset(){
    for(const node of voices)node.stop();
    voices.clear();
    Object.assign(s,{turn:0,mode:'wind',teeth:0,power:0,flight:.87,rung:0,last:-1,message:'',strikes:0});
    ringing=[9,9,9];press=null;velocity=0;ending=-1;tip=0;keyJump=0;windWait=0;burst=0;eddy=0;
    focus(0,.71);
  }
  function wind(){
    if(s.mode==='won')reset();
    if(s.teeth===3)return;
    s.teeth++;s.power=min(3,s.power+1);keyJump=.851;burst=.58;tip=0;s.message='';
    sound('gear');
    if(s.teeth===3)windWait=press?.type==='key'?.491:.202;
    else if(!reduced&&s.view===0){
      const target=small?[924,10.96-s.teeth*.362,.52-.026*s.teeth,.148-.004*s.teeth]:
        [1093,11.38-s.teeth*.741,.54-.038*s.teeth,.145-.006*s.teeth];
      zoom={from:lens,target,time:small?.602:1.18,age:0};
    }
  }
  function start(){
    if(s.teeth===3&&s.mode==='wind'){
      s.mode='seek';windWait=0;tip=0;s.message='';
      if(s.view!==1)focus(1,1.808,true);
    }
  }
  function turn(delta){
    const was=floor(s.turn*4);
    s.turn=wrap(s.turn+delta);
    // Let the suspended snow keep swirling after a drag. The base and the
    // targets stay put, so the static scene can reuse its high-resolution pass.
    if(!reduced)eddy=clamp(eddy+.357*delta,-.173,.173);
    if(was!==floor(s.turn*4))sound('turn',delta*.45);
    tip=0;s.message='';ending=-1;
  }
  const collected=()=>[0,1,2].filter(i=>s.rung&(1<<i)).length;
  function bellPoint(i){
    const {x,y,z}=items[i];
    return project(camera(),x,y,z);
  }
  // Facing each station is part of the game. Hidden bells cannot be activated by
  // guessing their old screen positions. This also works without first painting.
  function exposed(i){
    const ref=items[i],a=wrap(s.turn-ref.bearing);
    if(abs(a)>[.872,.807,.843][i])return false;
    const [x,y]=bellPoint(i);
    return x>26&&x<w-26&&y>9&&y<h-62;
  }
  function nextBell(){
    const remaining=[0,1,2].filter(i=>(s.rung&(1<<i))===0);
    const gap=i=>abs(wrap(items[i].bearing-s.turn));
    return (remaining.length?remaining:[0,1,2]).sort((a,b)=>gap(a)-gap(b))[0];
  }
  function strike(i){
    if(s.mode==='wind'){say('先给底座上弦');return;}
    if(!exposed(i)){say('横拖雪景，让铃转到面前');return;}
    if(ringing[i]<.195)return;
    const done=s.rung===7;
    s.rung|=1<<i;s.strikes++;s.last=i;ringing[i]=0;burst=1;
    sound(i,(bellPoint(i)[0]-w/2)*1.61/w);
    if(!done&&s.rung===7){
      ending=0;endTurn=s.turn;endPower=s.power;s.mode='won';velocity=0;
      say(items[i].name+'的铃响了  ·  三铃点亮',1.387);
      s.power=max(s.power,.511);
    }else say(items[i].name+'的铃响了',.913);
  }
  function zoomNext(){
    ending=-1;velocity=0;
    focus([1,3,0,2][s.view],[1.55,.964,1.324,1.061][s.view]);
    say(places[s.view],.77);
  }
  function control(){
    const [x,y,z]=project(camera('drum'),0,-.789,1.744);
    return {key:[x,y],size:clamp(z*lens[0]*.329,31,76),sound:[w-44,43],zoom:[w-103,43],
      reset:s.mode==='won'&&(s.view===2||s.view===0&&lens[1]<9.12)?[134,small?43:h-43]:[w/2,h-(small?76:43)],
      bells:items.map((_,i)=>bellPoint(i).slice(0,2))};
  }
  function hit(p){
    const a=control(),near=([x,y],r)=>hypot(x-p.x,y-p.y)<=r;
    if(near(a.sound,28))return 'sound';
    if(near(a.zoom,28))return 'zoom';
    if(s.mode==='won'&&!s.message&&abs(p.y-a.reset[1])<32&&abs(p.x-a.reset[0])<121)return 'reset';
    if(s.mode==='wind'&&s.view===0&&near(a.key,1.365*a.size))return 'key';
    if(s.mode==='wind'&&abs(p.y-a.reset[1])<32&&abs(p.x-w/2)<154)return 'key';
    for(let i=0;i<3;i++){
      if(exposed(i)&&near(a.bells[i],max(small?31:34,lens[0]*bellPoint(i)[2]*.104)))return i;
    }
    return 'globe';
  }
  function down(p){
    if(press)return false;
    const type=hit(p);
    if(type==='globe'||typeof type==='number'){
      ending=-1;velocity=0;
    }
    const [x,y]=control().key;
    press={type,id:p.id,x:p.x,y:p.y,left:p.x,moved:false,angle:atan2(p.y-y,p.x-x),twist:0,
      teeth:s.teeth,power:s.power,lens,last:clock,velocity:0};
    return true;
  }
  function move(p){
    if(!press||press.id!==p.id)return false;
    const q=press,dx=p.x-q.x;
    if(q.moved&&q.type!=='key'&&p.x===q.left)return false;
    if(!q.moved&&hypot(dx,p.y-q.y)<5)return false;
    q.moved=true;
    if(q.type==='key'){
      const [x,y]=control().key,a=atan2(p.y-y,p.x-x);
      if(hypot(q.x-x,q.y-y)>control().size*.664)q.twist+=wrap(a-q.angle);
      q.angle=a;
      const progress=max(abs(q.twist)*.975,abs(dx)/(small?32:47));
      while(s.teeth<3&&s.teeth<q.teeth+floor(progress))wind();
    }else if(q.type==='globe'||typeof q.type==='number'){
      const change=(q.left-p.x)*(small?3.388:4.15)/w;
      turn(change);
      const dt=clock-q.last;
      if(dt>0)q.velocity=mix(q.velocity,clamp(change/dt,-3.6,3.6),.5);
      q.last=clock;q.left=p.x;
    }
    return true;
  }
  function up(p,cancelled=false){
    if(!press||press.id!==p.id)return false;
    if(!cancelled&&Number.isFinite(p.x))move(p);
    const q=press;press=null;
    if(cancelled||!Number.isFinite(p.x)){
      if(cancelled&&q.type==='key'&&q.moved){
        s.power=q.power;s.teeth=q.teeth;windWait=s.teeth===3?.491:0;keyJump=0;
        if(!reduced&&s.view===0)zoom={from:lens,target:q.lens,time:.29,age:0};
      }
      velocity=0;settle=0;return true;
    }
    if(q.type==='key'){
      if(!q.moved||q.teeth===s.teeth)wind();
      if(s.teeth===3&&q.moved)start();
    }else if(q.moved){
      if(!reduced&&clock-q.last<.076)velocity=q.velocity;
    }else if(hit(p)===q.type){
      if(q.type==='sound')mute();
      else if(q.type==='zoom')zoomNext();
      else if(q.type==='reset')reset();
      else if(typeof q.type==='number')strike(q.type);
      else if(s.mode==='wind')say('轻点金钥匙，或拖动上弦');
      else if(s.mode==='seek'){
        const next=nextBell();
        if(s.view===2||s.view===0)focus(1);
        else if(zoom&&s.view===1)return true;
        else if(exposed(next))say('轻敲'+items[next].name+'的金铃');
        else say('横拖，把'+items[next].name+'转到面前');
      }else focus(0);
    }
    return true;
  }
  function blur(){
    if(press)up(press,true);
    velocity=0;silence();
    return true;
  }
  function key(k,repeat=false,e){
    if(e?.metaKey||e?.ctrlKey||e?.altKey)return false;
    k=k.toLowerCase();
    if(k==='arrowleft'||k==='arrowright'){
      velocity=0;turn((k==='arrowright'?1:-1)*(repeat?.099:.314));
    }else if(!['arrowup','arrowdown','v','enter',' ','r','escape','m'].includes(k))return false;
    else if(!repeat){
      if(k==='m')mute();
      else if(k==='r')reset();
      else if(k==='escape'||k==='arrowdown'){ending=-1;focus(0,1.16);}
      else if(k==='v'||k==='arrowup')zoomNext();
      else if(s.mode==='wind')wind();
      else if(s.mode==='won')reset();
      else {
        const i=nextBell();
        if(!exposed(i)&&(s.view===2||s.view===0))focus(1);
        else strike(i);
      }
    }
    return true;
  }
  function resize(width){
    const narrow=width<660;
    if(narrow===small)return;
    if(press)up(press,true);
    small=narrow;w=small?430:1280;h=small?800:720;
    lens=(small?mobile:shots)[s.view];zoom=null;frame=preview=detail=null;painted=0;press=null;velocity=0;
    return true;
  }
  function tick(dt){
    clock+=dt;
    eddy*=exp(-dt*1.847);
    if(tip>0){tip-=dt;if(tip<=0)s.message='';}
    for(let j=0;j<3;j++)ringing[j]+=dt;
    keyJump=max(0,keyJump-dt*3.4);burst=max(0,burst-dt*.726);
    if(press?.type!=='key'){
      if(windWait>0){windWait-=dt;if(windWait<=0)start();}
      if(s.power>0){
        const speed=.632*min(1,sqrt(s.power*1.72));
        const old=floor(s.flight*6);
        s.power=max(0,s.power-dt*(ending<0?1/15:max(1/15,endPower/10.153)));
        s.flight-=dt*speed;
        if(floor(s.flight*6)!==old&&(ending<0||ending>2.6))sound('tick');
        if(!s.power&&s.mode!=='won'){
          s.mode='wind';s.teeth=0;windWait=0;focus(0,1.146);say('发条停了，点钥匙续弦',2.2);
        }
      }
    }
    if(abs(velocity)>.02){
      turn(velocity*dt);velocity*=exp(-dt*7.77);
    }else velocity=0;
    if(ending>=0){
      const last=ending;
      ending+=dt;
      if(last<.926&&ending>=.926)focus(2,2.214);
      if(ending>1&&!reduced)s.turn=endTurn*(1-ease(clamp((ending-1)/2.052,0,1)));
      if(last<6.284&&ending>=6.284)focus(0,3.813);
      if(ending>=10.153){ending=-1;if(!reduced)s.turn=0;s.power=0;}
    }
    if(zoom){
      zoom.age+=dt;
      const progress=clamp(zoom.age/zoom.time,0,1);
      const f=zoom.starting?progress*(.798+.202*progress):progress;
      // Enter gently and keep the last part of the dolly smooth.
      const t=zoom.time<1.5?ease(f):f<.25?f*f/.375:f>.75?1-(1-f)**2/.375:(f-.125)/.75;
      const A=zoom.from,B=zoom.target;
      lens=A.map((v,i)=>mix(v,B[i],t));
      // Interpolate projected size, rather than world distance, for a smooth dolly.
      lens[1]=lens[0]/mix(A[0]/A[1],B[0]/B[1],t);
      if(f>=1){lens=zoom.target;zoom=null;}
    }
    if(zoom||velocity||(press?.moved&&press.type!=='key'))settle=.099;else settle=max(0,settle-dt);
    return !reduced||!!zoom||s.power>0||!!press||tip>0||keyJump>0||ending>=0||burst>0;
  }


  function brassGradient(c,r){
    const g=c.createLinearGradient(-r,0,r,0);
    for(const [f,v] of [[0,'#8e4916'],[.115,'#df8f23'],[.288,'#fff5b4'],[.425,'#ffd262'],
        [.701,'#be7213'],[.866,'#ffec9c'],[1,'#9b4e17']])g.addColorStop(f,v);
    return g;
  }
  function chimes(c,C){
    for(let i=0;i<3;i++){
      const {x,y,z}=items[i],[X,Y,Z]=project(C,x,y,z);
      if(!visible(X,Y,Z,.019))continue;
      const t=ringing[i],lit=s.rung&(1<<i),required=s.mode==='seek'&&!zoom&&exposed(i)&&!lit;
      const size=Z*C.f*(small&&i===1?.074:small&&i===0?.069:.056);
      const swing=reduced?0:sin(t*22.2+.49)*exp(-t*3.23);
      const [hookX,hookY]=project(C,x,y+(i===1?.088:.067),z);
      path(c,[hookX,hookY,X,Y-size*.82],'#5b3518',max(.8,size*.16));
      path(c,[hookX,hookY,X,Y-size*.82],'#ffdb75',max(.49,size*.076));
      oval(c,hookX,hookY,size*.16,size*.139,'#9b2516','#ffce6f',.75);
      const pulse=reduced?0:.5+.5*sin(clock*4.68);
      const tint=i===2?'40,190,255':i===1?'255,98,19':'255,178,38';
      if(required||t<1.17){
        const r=max(21,size*1.418);
        const pulseTime=clamp(1-t/.937,0,1);
        const accent=i===1?'103,29,6':'16,62,132';
        // Briefly darken the rim around the struck bell. Pale snow and a lit
        // window otherwise wash out the first bright wave of the strike.
        if(i&&pulseTime>0)glow(c,X,Y,r*2.85,accent,pulseTime*.797);
        glow(c,X,Y,r*(2.038+pulseTime),required?'255,167,42':tint,required?.521:.274+pulseTime*.521);
        if(t<.841){
          c.save();c.globalCompositeOperation='lighter';
          glow(c,hookX,hookY,r*1.569,tint,pulseTime*.941);
          sparkle(c,hookX,hookY,(reduced?.31:.62)*r*pulseTime,'#fffada');c.restore();
        }
        const R=r+3*pulse+(required||reduced?0:t*47);
        if(required){
          c.strokeStyle='#4d26096f';c.lineWidth=3.6;
          c.beginPath();c.arc(X,Y,R,0,tau);c.stroke();
        }
        c.beginPath();
        for(let j=0;j<4;j++){
          const a=j*PI*.5;
          c.moveTo(X+R*cos(a+.147),Y+R*sin(a+.147));c.arc(X,Y,R,a+.147,a+1.414);
        }
        if(i&&pulseTime>0){
          c.lineWidth=small?5.3:6.1;c.strokeStyle='rgba('+accent+','+pulseTime*.843+')';c.stroke();
        }
        c.strokeStyle='rgba('+(required?'255,230,149':i===2?'164,250,255':'255,215,97')+','+
          (required?.712+pulse*.24:max(0,1-t))+')';
        c.lineWidth=i&&!required?2.74:1.5;c.stroke();
        sparkle(c,X+R*.721,Y-R*.721,5.2+3.1*pulse,'#fff1c1');
      }
      c.save();
      if(!required&&t>1.17&&s.mode==='seek'&&!exposed(i))c.globalAlpha=.62;
      c.translate(X,Y-size*.985);c.scale(size,size);c.rotate(swing*.547);
      const gold=brassGradient(c,1);
      oval(c,0,.118,.171,.218,null,'#fcdf7b',.089);
      c.beginPath();c.moveTo(-.988,1.488);
      c.bezierCurveTo(-.431,1.25,-.932,.318,0,.244);
      c.bezierCurveTo(.932,.318,.431,1.25,.988,1.488);
      c.closePath();c.fillStyle=gold;c.fill();
      c.lineWidth=.043;c.strokeStyle='#ffdf86';c.stroke();
      oval(c,0,1.487,1.021,.17,'#50251b',gold,.09);
      oval(c,-swing*.45,1.64,.225,.225,'#d67513','#ffec8c',.06);
      path(c,[-.631,1.115,0,1.153,.631,1.115],lit?'#00a77b':'#9a4716',.109);
      oval(c,-.313,.672,.091,.171,'#fffad7');c.restore();
      if(t<1.15&&!reduced){
        c.globalAlpha=max(0,1-t*.926);
        for(let j=0;j<9;j++){
          const a=j/9*tau,r=size*(1.371+t*3.56);
          const dx=X+r*cos(a),dy=Y+r*sin(a)-22*t;
          if(i===2){
            const R=4.26+size*.17;
            c.beginPath();
            for(let k=0;k<3;k++){
              const u=R*cos(a+k*PI/3+t),v=R*sin(a+k*PI/3+t);
              c.moveTo(dx-u,dy-v);c.lineTo(dx+u,dy+v);
            }
            c.lineWidth=3.36;c.strokeStyle='#0876bf';c.stroke();
            c.lineWidth=1.58;c.strokeStyle='#ecffff';c.stroke();
          }else if(i===1){
            sparkle(c,dx,dy,7.92+size*.172,'#c13407');
            sparkle(c,dx,dy,5.63+size*.147,'#fff6b8');
          }else sparkle(c,dx,dy,2+size*.115,'#fff2ba');
        }
        c.globalAlpha=1;
      }
    }
  }
  function winder(c){
    const {key:[x,y],size:r}=control();
    const yaw=camera('drum').a;
    if(y>h||yaw<.2)return;
    const active=s.mode==='wind',held=press?.type==='key';
    c.save();c.translate(x,y);c.scale(yaw,1);
    const brass=brassGradient(c,r);
    oval(c,0,5,r*.805,r*.743,'#410d12b1');
    oval(c,0,0,r*.773,r*.73,'#612013',brass,4.2);
    oval(c,0,0,r*.594,r*.58,'#320f0c','#af641b',1.31);
    for(let i=0;i<3;i++){
      const start=-PI*.5+i*tau/3+.109;
      c.beginPath();c.arc(0,0,r*.88,start,start+tau/3-.227);
      c.lineWidth=2.7;c.strokeStyle=i<s.teeth&&(s.power>0)?'#fff5cd':'#ab4e219e';c.stroke();
    }
    if(active)glow(c,0,0,r*1.766,'255,172,46',.32+(held?.171:0)+(reduced?0:.075*sin(clock*3.47)));
    if(held)c.scale(.941,.941);
    const t=s.power*PI*.5-(reduced?0:PI*.5*keyJump*keyJump)+
      (press?.type==='key'?(abs(press.twist)*.975%1)*.52:0);
    c.rotate(t);
    for(const offset of [2.91,0]){
      const g=offset?'#803803':brassGradient(c,r);
      path(c,[-.476*r,offset,.476*r,offset],g,r*.257);
      for(const d of [-1,1]){
        oval(c,d*r*.697,offset,.37*r,.382*r,null,g,r*.157);
        if(!offset)oval(c,d*r*.697,-1,.37*r,.382*r,null,'#ffe898',.991);
      }
    }
    oval(c,0,0,.274*r,.274*r,brass,'#ffea9b',1.71);
    path(c,[-.13*r,0,.13*r,0],'#844223',1.511);
    c.restore();
  }
  function hint(){
    if(s.message)return s.message;
    if(s.mode==='won')return '三铃点亮  ·  再玩一次';
    if(s.mode==='wind')return s.teeth<3?'轻点或转动发条   '+s.teeth+' / 3':press?.type==='key'?'松开，让机芯转动':'发条上满   3 / 3';
    if(zoom&&s.view===1)return zoom.starting?'发条上满，机芯启动':'靠近雪地';
    if(s.view===2)return '点放大镜回到全景';
    const i=nextBell();
    if(exposed(i))return '轻敲'+items[i].name+'的金铃';
    const pending=items.filter((_,j)=>!(s.rung&(1<<j)));
    const left=pending.find(q=>wrap(q.bearing-s.turn)>0),right=pending.find(q=>wrap(q.bearing-s.turn)<0);
    if(left&&right)return '左滑找'+left.name+'  ·  右滑找'+right.name;
    return (wrap(items[i].bearing-s.turn)>0?'向左拖':'向右拖')+'，寻找'+items[i].name+'的铃';
  }
  function describe(){
    return places[s.view]+'。'+hint()+'。已点亮 '+collected()+'/3。'+
      (s.muted?'已静音。':s.audio==='unavailable'?'无声模式。':s.audio==='active'?'声音开启。':'操作后出声。');
  }
  function interfaceLayer(c){
    const {sound:[x,y],zoom:[u,v]}=control(),cream='#ffefc6';
    for(const [X,Y,type] of [[x,y,'sound'],[u,v,'zoom']]){
      oval(c,X,Y,23,23,press?.type===type?'#8f592dcd':'#15110de3','#f7d8a547',1.1);
    }
    oval(c,u-2,v-2,7.833,7.833,null,cream,1.73);
    path(c,[u+4,v+4,u+10,v+10],cream,2.1);
    path(c,[u-5.3,v-2,u+1.3,v-2],cream,1.58);
    if(!s.view)path(c,[u-2,v-5.3,u-2,v+1.3],cream,1.58);
    path(c,[x-11,y-3,x-7,y-3,x-1,y-8,x-1,y+8,x-7,y+3,x-11,y+3],null,1,cream);
    if(s.muted||s.audio==='unavailable'){
      path(c,[x+3.5,y-4,x+11,y+4],cream,1.77);path(c,[x+3.5,y+4,x+11,y-4],cream,1.77);
    }else{
      for(const r of [7,11.331]){
        c.beginPath();c.arc(x-.883,y,r,-.833,.833);c.strokeStyle=cream;c.lineWidth=1.85;c.stroke();
      }
    }
    const message=hint(),size=small?16:18,[x1,baseline]=control().reset;
    const low=!small&&s.mode==='seek',half=low?21:24;
    const y1=small&&s.mode==='seek'&&s.view===1?646:baseline+(low?13:0);
    c.font='500 '+size+'px '+uiFont;
    const width=max(191,c.measureText(message).width+(s.mode==='seek'?94:48));
    const left=x1-width/2;
    box(c,left,y1-half,width,half*2,half,'#150e0bf2','#e1b97770',1.2);
    if(s.mode==='seek'){
      for(let j=0;j<3;j++){
        const X=left+22+j*14,lit=s.rung&(1<<j);
        oval(c,X,y1-1,4,4,lit?'#ffcd5c':'#452811','#f8ca75',1.14);
        if(lit)glow(c,X,y1-1,10,'255,176,45',.43);
      }
      c.beginPath();c.moveTo(left+23,y1+half-1);c.lineTo(left+23+(width-46)*s.power/3,y1+half-1);
      c.lineWidth=2;c.strokeStyle='#ebba62';c.stroke();
    }
    label(c,message,x1+(s.mode==='seek'?24:0),y1+.5,size,cream,500,'center');
  }
  function draw(c){
    const C=camera();
    c.save();
    world(c,C,!!zoom||!!velocity||settle>0||(press?.moved&&press.type!=='key')||ending>1&&ending<4.2);
    c.drawImage(frame.film,0,0,w,h);
    lamps(c,C);airship(c,C);chimes(c,C);snowfall(c,C);
    winder(c);interfaceLayer(c);
    c.restore();
  }
  function replay(frame){
    function tap([x,y]){down({x,y,id:1});up({x,y,id:1});}
    function slide(at,duration,from,to){
      if(frame<at||frame>at+duration)return;
      const change=to-from,part=ease((frame-at)/duration);
      const x=w*(.5+(.5-part)*change/(small?3.388:4.15)),y=small?307:302;
      if(frame===at)down({x,y,id:1});else move({x,y,id:1});
      if(frame===at+duration)up({x,y,id:1});
    }
    if(frame===89||frame===196)tap(control().key);
    if(frame>=343&&frame<=447){
      const {key:[x,y],size}=control(),a=1.34*ease((frame-343)/104);
      const p={id:1,x:x+size*.931*cos(a),y:y+size*.931*sin(a)};
      if(frame===343)down(p);else move(p);
      if(frame===447)up(p);
    }
    if(frame===720)tap(bellPoint(0));
    slide(902,193,0,1.512);
    if(frame===1256)tap(bellPoint(1));
    if(frame===1473)tap(control().zoom);
    slide(1488,148,1.512,.077);
    if(frame===1885)key('ArrowDown');
    if(frame===1928)tap(control().zoom);
    slide(1975,191,.077,-.998);
    if(frame===2384)tap(bellPoint(2));
    return frame>=3330;
  }
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,down,move,up,blur,attach,key,tick,describe,replay,control};
}
