/* Original 8.7 m, two-axle Dongbin night shuttle. Body pivot at street X=0.
 * All lengths are metres, the rig moves along -X. */
export default function transit({T,add,box}){
 const cz=4.56,teal='#057572',ivory='#e3ddbe',rubber='#101b22',amber='#f8aa36',silver='#a7b5b7',navy='#13323c';
 const cyl=new T.CylinderGeometry(1,1,1,28),rail=new T.CylinderGeometry(1,1,1,12);
 const shape=(geo,p,s,color,m='plastic',r=[0,0,0],group='bus',g=.74)=>add(geo,{p:[p[0],p[1],cz+p[2]],s,color,r,group,glow:g},m,'coach');
 const B=(p,s,c,m='plastic',g='bus',r=[0,0,0])=>shape(box,p,s,c,m,r,g);
 const pipe=(a,b,r,c,m='metal',group='bus')=>{
  const A=new T.Vector3(...a),D=new T.Vector3(...b).sub(A),R=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),D.clone().normalize());
  shape(rail,A.addScaledVector(D,.5).toArray(),[r,D.length(),r],c,m,new T.Euler().setFromQuaternion(R).toArray().slice(0,3).map(a=>a*180/Math.PI),group)
 };
 function sign(x,y,z,w,h,rect,yaw=180,lit=true,group='bus'){
  let g=new T.PlaneGeometry(),uv=g.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,(rect[0]+3+(rect[2]-6)*uv.getX(i))/2048,1-(rect[1]+3+(rect[3]-6)*(1-uv.getY(i)))/1024);
  shape(g,[x,y,z],[w,h,1],'#ffffff',lit?'Transitlitprint':'Transitprint',[0,yaw,0],group);
 }
 function outline(x,z,w,h,rad,bottom,depth,c,m){
  let g=new T.Shape(),a=w/2,b=h/2,r=rad;
  g.moveTo(-a+r,-b);g.lineTo(a-r,-b);g.quadraticCurveTo(a,-b,a,-b+r);g.lineTo(a,b-r);g.quadraticCurveTo(a,b,a-r,b);
  g.lineTo(-a+r,b);g.quadraticCurveTo(-a,b,-a,b-r);g.lineTo(-a,-b+r);g.quadraticCurveTo(-a,-b,-a+r,-b);
  shape(new T.ExtrudeGeometry(g,{depth,bevelEnabled:false,curveSegments:6}),[x,bottom,z],[1,1,1],c,m,[-90,0,0]);
 }
 outline(0,0,8.66,2.40,.21,.37,.12,rubber,'plastic');
 outline(0,0,8.64,2.39,.21,.49,.041,'#675b50','plastic');
 outline(0,0,8.71,2.49,.245,2.64,.23,ivory,'metal');
 outline(0,0,8.73,2.52,.24,2.603,.052,teal,'metal');
 outline(.3,0,4.3,1.88,.25,2.87,.18,'#b8c3b4','metal');
 for(let side of [-1,1]){
  for(let x=-1.46;x<2.4;x+=.138)B([x,2.95,side*.942],[.054,.103,.01],rubber)
  for(let x=-4;x<4;x+=.157)B([x,.537,side*.18],[.113,.009,.029],amber)
  B([0,2.57,side*.61],[7.89,.08,.15],rubber);
  B([0,2.526,side*.61],[7.68,.02,.086],'#ffe8b3','light');
  pipe([-3.76,2.235,side*.36],[3.84,2.235,side*.36],.021,amber,'plastic');
  for(let i=-3;i<=3;i++){
   pipe([i,2.23,side*.36],[i,2.615,side*.36],.019,silver);
   for(let j of [-.24,.24]){
    B([i+j,2.14,side*.36],[.032,.18,.022],rubber);
    shape(new T.TorusGeometry(.066,.012,7,12),[i+j,2.009,side*.36],[1,1,1],amber,'plastic',[0,90,0])
   }
  }
 }
 // Body panels between the framed window bays. Leave a real opening in the front kerbside bay.
 for(let side of [-1,1]){
  let edges=[-4.19,-3.38,-2.16,-1.05,.18,1.36,2.58,3.49,4.19];
  for(let k=0;k+1<edges.length;k++){
   let a=edges[k],b=edges[k+1],x=(a+b)/2,w=b-a;
   if(side===-1&&k===1)continue;
   B([x,.863,1.174*side],[w,.914,.075],teal,'metal');
   B([x,1.236,1.185*side],[w,.245,.088],ivory);
   B([x,1.091,1.232*side],[w,.039,.016],amber);
   B([x,.57,1.217*side],[w,.056,.022],rubber);
   B([x,1.978,1.169*side],[w,1.195,.009],'#b9e8ee','glass');
   for(let y of [1.355,2.309,2.544])B([x,y,1.18*side],[w,.054,.065],rubber);
   B([x,2.427,side*1.19],[.024,.19,.026],silver,'metal');
   B([a,1.53,side*1.179],[.036,2.15,.078],rubber);
   B([a,1.98,side*1.176],[.087,1.23,.109],navy);
   B([x,.705,side*1.219],[.123,.047,.018],'#ffb23a','light')
  }
  for(let x of [-4.193,4.193])pipe([x,.48,side*1.10],[x,2.64,side*1.10],.118,ivory,'plastic')
  for(let x of [-1.72,2.57]){
   B([x,.83,side*.92],[1.04,.61,.47],navy);
   const wheel=(r,z,l,c,m='metal')=>shape(cyl,[x,.467,side*z],[r,l,r],c,m,[90,0,0]);
   wheel(.459,1.111,.285,'#13171a','plastic');wheel(.404,1.25,.025,'#242727','plastic');
   wheel(.293,1.27,.022,silver);wheel(.213,1.286,.019,'#44515a');wheel(.124,1.297,.025,'#dce5dd');
   for(let i=0;i<12;i++){
    let a=i*Math.PI/6;
    for(let [r,h,c] of [[.033,.252,rubber],[.013,.17,ivory]])shape(cyl,[x+h*Math.sin(a),.467+h*Math.cos(a),side*1.297],[r,.016,r],c,'metal',[90,0,0])
   }
   shape(new T.TorusGeometry(.491,.04,7,34,Math.PI),[x,.463,side*1.237],[1,1,1],rubber)
  }
  B([0,2.452,1.221*side],[1.97,.31,.029],rubber);
  sign(0,2.448,1.241*side,1.87,.241,[0,0,2048,256],side<0?180:0);
  sign(.0,.837,1.214*side,1.235,.312,[0,256,1024,256],side<0?180:0,false)
  for(let i=0;i<6;i++){
   let x=-1.56+.94*i;
   if(side<0&&i===2)continue;
   B([x,.795,side*.817],[.375,.50,.324],navy);
   B([x,.992,side*.807],[.487,.14,.53],'#367973');
   B([x+.204,1.26,side*.805],[.116,.56,.53],'#22615f','plastic','bus',[0,0,-6]);
   B([x+.158,1.28,side*.81],[.073,.42,.423],'#478886','plastic','bus',[0,0,-6]);
   pipe([x+.215,1.49,side*1.018],[x+.215,1.49,side*.586],.029,amber)
  }
  for(let x of [-2.116,-1.033,1.37,3.52])pipe([x,.55,side*.426],[x,2.623,side*.426],.024,amber,'plastic');
  let end=side*4.292;
  B([end,.844,0],[.091,.89,2.197],teal,'metal');
  B([end,1.825,0],[.025,1.105,2.179],'#c8eef7','glass');
  B([end,2.465,0],[.084,.35,2.163],rubber);
  B([end+side*.057,.457,0],[.122,.167,2.267],navy);
  sign(end+side*.046,2.463,0,2.021,.269,[0,0,2048,256],side*90);
  sign(end+side*.063,.727,0,.469,.129,[1024,768,1024,256],side*90,false)
  for(let z of [-.819,.819]){
   B([end+side*.056,.873,z],[.066,.334,.405],rubber);
   for(let i of [-1,1])B([end+side*.093,.863+i*.068,z],[.022,.091,.311],side<0?'#ffedcf':'#fe3a27','light');
   pipe([-3.994,2.27,z],[-4.369,2.218,z*1.676],.029,navy);
   B([-4.372,1.991,z*1.676],[.136,.477,.206],navy);
   B([-4.297,1.98,z*1.676],[.016,.404,.168],silver,'metal')
  }
 }
 for(let i=0;i<6;i++)B([-4.347,.893+i*.049,0],[.032,.024,1.043],rubber);
 B([-4.16,1.185,.286],[.186,.218,1.464],navy);
 B([-3.68,.767,.717],[.48,.466,.574],'#1a282d');
 B([-3.41,1.367,.71],[.12,.75,.579],navy);
 shape(new T.TorusGeometry(.223,.023,9,32),[-3.957,1.48,.68],[1,1,1],rubber,'plastic',[-90,50,0]);
 pipe([-4.111,1.212,.68],[-3.957,1.48,.68],.036,rubber);
 pipe([-3.957,1.48,.462],[-3.957,1.48,.898],.026,rubber);
 B([-3.616,2.137,1.126],[.033,.304,.026],silver,'metal');
 B([-3.616,1.955,1.126],[.192,.097,.031],rubber);
 B([-2.082,2.256,0],[.04,.22,1.365],rubber);
 sign(-2.055,2.256,0,1.31,.185,[1024,256,1024,256],90);
 B([-2.771,.318,-1.172],[1.213,.086,.343],navy);
 B([-2.771,.365,-1.334],[1.213,.023,.033],amber);
 sign(-2.771,.421,-1.304,1.056,.162,[1024,512,1024,256],180,false)
 sign(.087,1.031,-1.127,.697,.34,[0,512,1024,512],0,false)
 for(let side of [-1,1]){
  let group=side<0?'entryl':'entryr',x=-2.77+.305*side;
  for(let k of [-1,1])B([x+.282*k,1.496,-1.237],[.058,2.18,.077],navy,'metal',group);
  for(let y of [.492,1.17,2.523])B([x,y,-1.237],[.607,.134,.074],navy,'metal',group);
  B([x,1.557,-1.232],[.524,1.986,.017],'#7aa0b1','glass',group);
  B([x,1.18,-1.276],[.609,.039,.015],amber,'plastic',group);
  B([x-.215*side,1.398,-1.184],[.036,.466,.034],amber,'metal',group)
 }
}
