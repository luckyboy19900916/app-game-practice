// Pocket House — a cross-renderer dollhouse built in metres from primitive shapes.
// Run with node room.cjs. The generator is deterministic and has no dependencies.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const room={camera:[6.65,7.85,9.82],target:[0,0.79,0],fov:32.3,sky:'#f4d6b8',fog:'#f6dfc4',fogFar:120,ambient:1.68,sun:2.15,sunPos:[4,9,4.5],bounds:[-3,3,-2.35,2.35],objects:[],lights:[]};
const [wood,oak,honey,shad,nut,bark,ivory,flax,white,butter,yolk,gold,apricot,red,rose,blush,mint,aqua,jade,leaf,fern,pine,dark,ink,navy,sea,pool,lavender,clay,linen,sage,mauve,sienna,peach,maroon]=
'c48052 e0a36a f6be7a ac6241 85482f 633a31 fff1ca f4d590 fffaf0 ffe58c ffb732 df8126 ff9162 d55742 e28178 ffb79c c8edce 8fd8bf 4da38f 8cc457 5da555 347967 294e4c 38272e 345168 37798e 70bccc 9c8fb3 bd6549 f6dfb4 8eb692 db9fa9 a84235 ffd9b5 813847'.split(' ').map(x=>'#'+x);
const base='#e3a572',planks=['#edb57b','#edb27a','#e4a76c','#f2bc82','#e7ab71'],walls=['#ffdbab','#f8ca95'],pale='#f6edcf',bluegrey='#729598';
let group='';
const pi=Math.PI,{sin,cos}=Math,deg=180/pi;
const round=x=>Math.round(x*100000)/100000;
const shape=kind=>(x,y,z,w,h,d,color,r,other)=>{
 const b={shape:kind,p:[x,y,z].map(round),s:[w,h,d].map(round),color};
 if(r)b.r=r.map(round);
 if(group)b.group=group;
 if(other)Object.assign(b,other);
 room.objects.push(b);
};
const B=shape('box'),S=shape('sphere'),C=shape('cyl'),K=shape('cone');
const ball=(x,y,z,d,c,o)=>S(x,y,z,d,d,d,c,null,o);
const bulb=(x,y,z,d,c=ivory)=>ball(x,y,z,d,c,{glow:1.1});
const light=(x,y,z,col,power,range)=>room.lights.push({p:[x,y,z],color:col,power,range});
const soft=(x,z,w,d,y=.0025)=>S(x,y,z,w,.004,d,bark,null,{alpha:.12});
const local=(name,fn)=>{group=name;fn();group=''};
function pad(x,y,z,w,h,d,c,r=.07){ B(x,y,z,w,h,d,c,null,{radius:r}) }
function rail(x,y,z,X,Y,Z,d,c){ // orient cylinder along arbitrary vector (XYZ)
 const l=Math.hypot(X-x,Y-y,Z-z);
 C((X+x)/2,(Y+y)/2,(Z+z)/2,d,l,d,c,[Math.atan2(Z-z,Y-y)*deg,0,-Math.asin((X-x)/l)*deg]);
}
function flower(x,y,z,r,c){
 for(let i=0;i<5;i++)S(x+sin(i*1.2566)*r*.58,y,z+cos(i*1.2566)*r*.58,r*.81,r*.19,r*.94,c,[0,i*72,0]);
 S(x,y+r*.055,z,r*.75,r*.23,r*.75,yolk);
}
function pot(x,y,z,d,c,ht=1){
 C(x,y+d*.343,z,d*.89,d*.686,d*.89,c);
 C(x,y+d*.67,z,d,d*.17,d,c);C(x,y+d*.76,z,d*.8,d*.035,d*.8,bark);
 for(let i=0;i<10;i++){
  let a=i*2.4,s=sin(a),t=cos(a),u=d*(.32+.09*(i%4)),v=d*ht*(.25+.106*i);
  let dx=x+s*u,dz=z+t*u,dy=y+d*.76+v;
  rail(x,y+d*.7,z,dx,dy,dz,.036*d,pine);
  const l=Math.hypot(v*.8,u);
  S(dx+s*u*.27,dy,dz+t*u*.27,d*.43,l*1.12,d*.21,[fern,pine,leaf,jade][i%4],[Math.atan2(t*u,v)*deg,0,-Math.asin(s*u/l*.81)*deg]);
 }
}
const books=[red,pool,flax,jade,blush,ivory,navy,leaf,rose,lavender];
function bookRow(x,y,z,n,d=.20){
 for(let i=0;i<n;i++){
  let w=.052+(i*11%7)*.006,h=(.22+(i*17%9)*.014)*(d/.20),c=books[(i+n)%10];
  B(x+w/2,y+h/2,z,w-.003,h,d,c);
  for(let h2 of [.18,.75])B(x+w/2,y+h*h2,z+d*.504,w*.77,.012,.005,i%3===2?nut:ivory);
  x+=w;
 }
}
function book(x,y,z,w,c,rot=0){
 const a=[0,rot,0];
 B(x,y+.024,z,w,.044,w*.74,ivory,a);
 for(let h of [.003,.048])B(x,y+h,z,w+.009,.008,w*.77,c,a);
 B(x-Math.cos(rot/deg)*w*.495,y+.025,z+Math.sin(rot/deg)*w*.495,.015,.052,w*.77,c,a);
}
function mug(x,y,z,c,s=1){
 C(x,y+.054*s,z,.123*s,.108*s,.123*s,c);
 C(x,y+.110*s,z,.115*s,.008*s,.115*s,ivory);
 C(x,y+.115*s,z,.096*s,.005*s,.096*s,bark);
 for(let i=0;i<8;i++)ball(x+.056*s+sin(i*pi/7)*.04*s,y+.055*s+cos(i*pi/7)*.037*s,z,.022*s,c);
}
function drawers(x,y,z,w,h,d,n,c){
 B(x,y+h/2,z,w,h,d,nut);
 for(let i=0;i<n;i++){
  let cy=y+h/n*(i+.5);
  B(x,cy,z+d/2,w-.023,h/n-.017,.036,c);
  C(x,cy,z+d/2+.027,.045,.04,.045,nut,[90,0,0]);
  ball(x,cy,z+d/2+.059,.054,honey);
 }
}
function postlegs(x,z,w,d,h,r,c){for(let i of [-1,1])for(let j of [-1,1]){
 let a=x+i*w,b=z+j*d;
 C(a,h/2,b,r,h,r,c);C(a,.031,b,r+.004,.06,r+.004,nut);soft(a,b,r*1.8,r*1.8);
}}
function cushion(x,y,z,w,h,d,c,r){S(x,y,z,w,h,d,c,r);S(x,y,z-.032,w*1.03,h*1.025,d*.43,ivory,r)}
// Stacked plinth, individual floorboards and inlaid ends.
pad(-.073,-.21,-.073,6.47,.247,5.17,nut,.14);
pad(-.073,-.276,-.073,6.50,.035,5.20,honey,.13);
pad(-.073,-.102,-.073,6.48,.11,5.18,wood,.13);
B(0,-.04,0,6,.06,4.7,shad);
for(let j=0;j<19;j++){
 let z=-2.35+4.7/19*(j+.5),xl=-3;
 for(let k=0;xl<2.99;k++){
  let xr=Math.min(3,xl+(k===0?.7+(j*7%8)*.205:1.705+.16*((k+j)%3)));
  B((xl+xr)/2,-.031,z,xr-xl-.007,.062,4.7/19-.007,planks[(k+j*3)%5]);
  xl=xr;
 }
}
for(let i of [-1,1])for(let j of [-1,1])C(i*2.72,-.383,j*2.08,.30,.12,.30,bark);
B(0,-.028,2.402,6.2,.056,.104,honey);B(3.052,-.028,0,.104,.056,4.7,honey);
B(-2.135,1.59,-2.45,2.13,3.18,.2,walls[0]);B(2.135,1.59,-2.45,1.93,3.18,.2,walls[0]);
B(.05,.55,-2.45,2.24,1.1,.2,walls[0]);B(.05,3.01,-2.45,2.24,.34,.2,walls[0]);B(-3.1,1.59,0,.20,3.18,4.7,'#f5c79f');
B(0,.43,-2.328,6,.86,.052,pine);B(-2.98,.43,0,.052,.86,4.7,pine);
for(let i=0;i<30;i++)B(-2.9+i*.2,.43,-2.295,.19,.84,.04,i%2?aqua:'#8acfb6');
for(let i=0;i<24;i++)B(-2.949,.43,-2.35+4.7/24*(i+.5),.04,.84,4.7/24-.01,i%2?aqua:'#8acfb6');
for(let [y,h,c] of [[.068,.136,pine],[.855,.054,jade],[.911,.066,ivory],[3.085,.06,oak],[3.16,.105,wood],[3.216,.02,honey]]){
 let width=y>3?.275:.112;
 B(-.04,y,y>3?-2.45:-2.295,6.32,h,width,c);B(y>3?-3.10:-2.946,y,-.02,width,h,4.93,c);
}
for(let [x,z] of [[-3.08,-2.43],[3.03,-2.43],[-3.08,2.31]]){
 B(x,1.59,z,.23,3.18,.23,wood);B(x,3.16,z,.275,.14,.275,honey);B(x,.136,z,.26,.27,.26,nut)
}
// A recessed picture-window with moving-light coloured glass, mullions and side drapes.
const wx=.05;
for(let j of [-1,1]){B(wx+1.164*j,1.96,-2.312,.088,1.91,.106,nut);B(wx,1.96+.915*j,-2.312,2.24,.09,.106,nut)}
for(let x of [-1.075,.05,1.175])B(x,1.965,-2.097,.078,1.783,.105,ivory);
B(wx,2.84,-2.097,2.32,.074,.105,ivory)
B(-.51,2.12,-2.097,1.12,.074,.105,ivory)
// The right sash slides behind the left sash on the way out.
B(wx,1.036,-2.239,2.58,.09,.675,honey);
rail(-1.38,2.958,-2.015,1.48,2.958,-2.015,.037,nut);
for(let j of [-1,1]){
 ball(wx+j*1.42,2.958,-2.015,.101,gold);
 for(let k=0;k<5;k++){
  let x=wx+j*((j>0?1.011:.84)+.091*k),z=-2.007+(k%2)*.038;
  C(x,2.135,z,.139,1.607,.116,k%2?apricot:'#ee7856');
  C(x,1.425,z,.142,.052,.12,butter);
  C(x,2.938,z,.042,.103,.043,flax);
 }
 B(wx+j*(j>0?1.207:1.034),1.715,-1.922,.53,.075,.081,honey);
}
light(.15,2.04,-1.40,'#ffe1a3',2.65,4.7);
pot(-.68,1.085,-2.035,.179,ivory);
pot(-.28,1.085,-2.027,.193,red);
// Picture rail with warm bulbs.
for(let i=0;i<16;i++){
 const pt=t=>[-2.81+.36*t,2.98-.233*Math.abs(sin(t*pi/8)),-1.882];
 const [a,b,c]=pt(i);
 if(i<15)rail(a,b,c,...pt(i+1),.012,bark);
 C(a,b-.028,c,.039,.064,.039,nut);bulb(a,b-.096,c,.09,butter);
}

// Left wall artwork with a miniature landscape made of cut paper.
function leftArt(z,y,w,h,frame,bg,land){
 B(-2.962,y,z,.078,h,w,frame);
 B(-2.914,y,z,.027,h-.072,w-.072,ivory);
 B(-2.888,y,z,.028,h*.79,w*.77,bg);
 S(-2.865,y+.12*h,z+.12*w,.023,.25*w,.25*w,butter);
 for(let i=0;i<3;i++)
  K(-2.855+i*.013,y-h*(.146+i*.047),z+(i-1)*w*.15,.032,h*(.46-i*.09),w*.44,land[i]);
 B(-2.831,y-h*.328,z,.03,h*.132,w*.77,land[2]);
}
leftArt(.10,2.21,1.19,1.08,nut,pool,[pine,jade,aqua]);leftArt(1.23,2.20,.75,.88,oak,blush,[clay,red,apricot]);
B(-2.817,1.475,.51,.368,.077,2.19,honey);
for(let z of [-.376,1.4])B(-2.853,1.346,z,.207,.211,.082,nut);
pot(-2.75,1.515,1.35,.23,red);
for(let z of [-.4,-.13]){
 C(-2.765,1.57,z,.174,.103,.174,ivory);bulb(-2.765,1.66,z,.065);
}
for(let i=0;i<8;i++){
 let h=.204+.1*sin(i)**2;
 B(-2.779,1.515+h/2,.389+i*.074,.22,h,.068,books[i]);
 B(-2.663,1.57,.389+i*.074,.018,.018,.053,flax);
}
for(let i=0;i<9;i++){let y=1.507-i*.075;S(-2.618,y,1.35+.044*cos(pi*i),.062,.143,.083,i%2?fern:leaf,[i%2?30:-30,0,0])}
// Clock and gallery on back wall.
const clock=(x,y,r)=>{
 C(x,y,-2.26,r*2,.14,r*2,nut,[90,0,0]); C(x,y,-2.178,r*1.82,.04,r*1.82,ivory,[90,0,0]);
 for(let i=0;i<12;i++)B(x+r*.73*sin(i*pi/6),y+r*.73*cos(i*pi/6),-2.145,.022,r*.127,.018,wood,[0,0,-30*i]);
 rail(x,y,-2.13,x-.118,y+.065,-2.13,.025,dark);rail(x,y,-2.13,x+.153,y+.104,-2.13,.022,dark);ball(x,y,-2.116,.05,red);
};
clock(2.232,2.20,.372);
for(let [x,y,a,c] of [[1.69,1.84,8,pool],[2.20,1.586,-4,rose],[2.69,1.751,7,leaf]]){
 B(x,y,-2.29,.364,.425,.042,white,[0,0,a]);
 B(x,y+.03,-2.263,.303,.282,.017,c,[0,0,a]);
 S(x+.037,y+.065,-2.24,.129,.129,.022,flax); B(x,y+.21,-2.243,.135,.073,.029,butter,[0,0,11]);
}
light(2.1,2.74,-1.57,'#ffbd70',1.68,3.3);
light(-2.47,2.26,.86,'#ffb97b',1.71,3.35);
// Bright study corner.
local('move_desk',()=>{
 soft(.02,-1.83,2.17,.93);postlegs(.02,-1.83,.925,.283,.735,.088,nut);
 pad(.02,.767,-1.83,2.094,.091,.817,honey,.047);
 B(.02,.653,-1.83,2,.14,.714,wood);
 for(let x of [-.634,.02,.674]){B(x,.648,-1.467,.633,.129,.035,oak);ball(x,.648,-1.427,.048,nut)}
 const x=-.113,z=-1.654;
 pad(x,.83,z,.706,.034,.434,bluegrey,.028);
 for(let i=0;i<4;i++)for(let j=0;j<12;j++) B(x-.278+j*.051,.85,z-.118+i*.041,.042,.009,.034,dark);
 B(x,.85,z+.122,.201,.007,.106,mint);
 B(x,1.060,z-.209,.70,.442,.042,ink);
 B(x,1.064,z-.184,.659,.392,.013,navy,null,{glow:.36});
 for(let i=0;i<6;i++){B(x-.221,1.19-i*.051,z-.172,.068,.018,.011,i%2?blush:butter);B(x-.124+i*.012,1.19-i*.051,z-.172,.096+.049*(i%3),.018,.011,i%3?mint:pool)}
 C(x+.171,1.079,z-.166,.164,.016,.164,apricot,[90,0,0],{glow:.52});
 B(x+.171,1.05,z-.152,.222,.013,.019,butter,[0,0,18]);
 book(-.651,.814,-1.684,.356,sea,1);book(-.649,.869,-1.681,.333,red,-8);
 mug(-.905,.816,-2.101,red);
 C(-.59,.892,-2.075,.135,.157,.135,mint);
 for(let i=0;i<5;i++){let dx=-.642+i*.022;rail(dx,.908,-2.075,dx+(i-2)*.027,1.033+.033*sin(i),-2.075+.029*cos(i),.019,books[i])}
});
local('move_chair',()=>{
 soft(.07,-.986,.698,.604);postlegs(.07,-.986,.192,.177,.446,.047,wood);
 pad(.07,.434,-.986,.597,.074,.525,nut,.088);pad(.07,.50,-.986,.586,.084,.502,apricot,.102);
 for(let x of [-.163,.301])C(x,.712,-.742,.04,.569,.04,nut);
 pad(.07,.867,-.738,.597,.211,.071,oak,.033);pad(.07,1.015,-.738,.60,.06,.082,honey,.033);
 S(.07,.866,-.696,.118,.092,.017,ivory);
});
// Full bookcase with miniature drawers and a lucky bird.
local('move_shelf',()=>{
 const x=-2.137,z=-1.98;
 soft(x,z,1.46,.716);B(x,.89,z-.248,1.397,1.77,.05,shad);
 for(let a of [-.672,.672])B(x+a,.896,z,.073,1.77,.493,oak);
 for(let y of [.066,.51,.908,1.31,1.74])B(x,y,z,1.439,.058,.542,y===1.74?honey:wood);
 for(let a of [-.314,.314])drawers(x+a,.104,z,.61,.358,.495,2,oak);
 bookRow(x-.585,.54,z+.086,13);
 bookRow(x-.606,.938,z+.09,8);book(x+.328,.94,z+.052,.39,pool);book(x+.327,.992,z+.046,.426,butter);pot(x+.322,1.044,z+.116,.156,ivory);
 bookRow(x-.077,1.34,z+.079,10);
 S(x-.353,1.483,z+.05,.248,.231,.202,yolk);ball(x-.353,1.594,z+.083,.165,butter);
 for(let i of [-1,1])ball(x-.353+i*.038,1.602,z+.155,.021,ink);
 S(x-.353,1.568,z+.16,.077,.032,.075,red);
 pot(x-.393,1.772,z+.057,.344,blush);pot(x+.39,1.772,z+.091,.236,ivory);
 for(let i=0;i<10;i++)S(x-.402+.062*cos(pi*i),1.937-i*.054,z+.27+.036*i*.22,.128,.115,.068,i%2?leaf:fern,[0,0,i%2?35:-35]);
});
local('move_nightstand',()=>{
 let x=-1.14,z=-.952;soft(x,z,.714,.668);postlegs(x,z,.256,.19,.19,.048,wood);
 drawers(x,.12,z,.621,.473,.477,2,ivory);pad(x,.61,z,.684,.065,.538,oak,.04);
 C(x,.663,z,.226,.04,.226,gold);C(x,.818,z,.044,.27,.044,honey);bulb(x,.95,z,.225);
 for(let i=0;i<6;i++)C(x,.923+i*.038,z,.396-i*.024,.045,.396-i*.024,butter,null,{glow:.25});
 ball(x,1.155,z,.056,nut);
});
light(-1.14,1,-.804,'#ffac54',1.084,1.60);
// Quilted bed, folded blanket, pillows, duck toy.
local('move_bed',()=>{
 const x=-2.087,z=.88;
 soft(x,z,1.836,2.673);postlegs(x,z,.66,1.081,.27,.102,nut);
 pad(x,.246,z,1.644,.221,2.432,wood,.102);
 pad(x,.35,z,1.66,.048,2.46,honey,.104);
 pad(x,.554,z-1.18,1.632,1.037,.107,wood,.04);
 for(let i=0;i<9;i++)B(x-.696+i*.174,.753,z-1.114,.156,.47,.038,oak);
 for(let i of [-1,1]){C(x+i*.757,.60,z-1.159,.119,1.153,.119,nut);ball(x+i*.757,1.204,z-1.159,.163,honey)}
 pad(x,1.051,z-1.159,1.574,.09,.11,honey,.041);
 pad(x,.472,z,1.601,.253,2.375,ivory,.146);
 for(let i of [-1,1])cushion(x+i*.352,.746,z-.854,.752,.319,.637,white,[-29,0,i*5]);
 pad(x,.624,z+.342,1.681,.201,1.79,red,.129);
 pad(x,.725,z+.315,1.622,.061,1.757,'#f17a59',.129);
 for(let j=0;j<4;j++)for(let i=0;i<5;i++){
  let a=x-.644+i*.322,b=z-.068+j*.334;
  S(a,.748,b,.33,.058,.359,(j+i)%2?apricot:'#f98a65');
  if((j+i)%2)flower(a,.782,b,.069,ivory);
 }
 for(let i of [-1,1])for(let j=0;j<5;j++)
  B(x+i*.84,.553,z-.31+j*.337,.022,.296,.039,blush);
 pad(x,.755,z-.365,1.7,.124,.36,flax,.09);pad(x,.823,z-.267,1.6,.014,.031,ivory,.01);
 for(let i=0;i<2;i++)pad(x,.737,z+1.019+i*.095,1.67,.079,.065,flax,.026);
 // folded tartan at the foot, with individual stitched ends
 pad(x,.816,z+1.038,1.689,.068,.337,sea,.038)
 for(let j=0;j<15;j++){
  const q=x-.784+j*.112
  B(q,.851,z+1.038,.017,.005,.329,j%3?pool:ivory)
  rail(q,.828,z+1.202,q+.011,.695+.020*sin(j*2),z+1.254,.026,ivory)
 }
 for(let j of [-1,1]){
  B(x,.855,z+1.038+j*.099,1.67,.005,.024,mint)
  B(x,.855,z+1.038+j*.064,1.67,.005,.009,ivory)
 }
 let dx=x-.285;
 S(dx,.89,z-.59,.338,.326,.344,yolk);ball(dx,1.084,z-.578,.311,butter);
 for(let i of [-1,1]){ball(dx+i*.069,1.104,z-.445,.031,ink);S(dx+i*.16,.90,z-.58,.103,.144,.198,butter)}
 S(dx,1.045,z-.44,.155,.061,.123,gold);
});
// A rug in rings of indigo, flax and peacock, with woven petals.
for(let [r,y,c] of [[1,.006,navy],[.983,.011,flax],[.943,.016,sea],[.82,.021,mint],[.80,.026,sea],[.778,.031,pool],[.63,.036,'#8cd0cd']])
 C(.124,y,.643,r*2.63,.01,r*2.45,c);
for(let i=0;i<42;i++){
 let a=i*pi/21;
 S(.124+sin(a)*1.16,.025,.643+cos(a)*1.078,.047,.013,.109,i%3===1?apricot:ivory,[0,a*deg+14,0]);
 if(i%3===0)flower(.124+sin(a)*.89,.042,.643+cos(a)*.83,.068,ivory);
}

// Knotted fringe with alternating doubled yarns, sewn accents around rug.
for(let i=0;i<114;i++){
 const a=i*pi/57,r=.05+.014*cos(i*7)
 S(.124+sin(a)*(1.31+r*.46),.009,.643+cos(a)*(1.218+r*.46),.037,.015,r+.047,i%3?ivory:flax,[0,a*deg+6,0])
 const b=a+.026
 S(.124+sin(b)*.982,.041,.643+cos(b)*.92,.028,.012,.016,mint,[0,b*deg,0])
}
// Loveseat, tea trolley, ficus.
local('move_couch',()=>{
 let x=2.137,z=-1.627;
 soft(x,z,1.685,1.278);postlegs(x,z,.596,.381,.251,.083,nut);pad(x,.313,z,1.579,.287,1.103,pine,.159);
 pad(x,.791,z-.40,1.538,.951,.321,jade,.15);pad(x,.525,z+.09,1.363,.242,.847,aqua,.141);
 for(let i of [-1,1]){
  pad(x+i*.686,.586,z,.239,.486,1.077,jade,.119);
  S(x+i*.686,.829,z,.242,.101,1.019,mint);
  for(let j=0;j<27;j++){
   const a=j*2*pi/27
   S(x+i*.356+.264*sin(a),.842+.246*cos(a),z-.038-.048*cos(a),.031,.012,.012,ivory,[0,0,-a*deg])
  }
  cushion(x+i*.356,.829,z-.122,.623,.58,.258,i===1?butter:rose,[-11,0,i*22]);ball(x+i*.356,.813,z+.016,.066,ivory)
 }
});
local('move_cart',()=>{
 let x=2.19,z=.067;soft(x,z,1.38,.884);
 postlegs(x,z,.479,.24,.5,.058,nut);pad(x,.179,z,1.104,.047,.622,wood,.072);
 pad(x,.534,z,1.254,.077,.762,honey,.131);
 book(x+.24,.204,z,.352,red,4);book(x+.235,.257,z,.364,pool,-4);
 C(x-.22,.589,z,.419,.026,.42,ivory);
 for(let i=0;i<4;i++){let a=x-.222+sin(i*pi*.5)*.098,b=z+cos(i*pi*.5)*.098;C(a,.628,b,.134,.037,.134,oak);for(let j=0;j<3;j++)ball(a+sin(j*2.1)*.039,.651,b+cos(j*2.1)*.039,.023,nut)}
 mug(x+.304,.576,z+.116,sea,1.29);mug(x+.18,.576,z-.166,ivory,.93);
});
local('move_plant',()=>{
 soft(2.43,1.666,.863,.866);
 pot(2.43,0,1.666,.559,ivory,1.45);
 C(2.43,.077,1.666,.519,.062,.519,clay);
 C(2.43,.231,1.666,.51,.022,.51,apricot);
});
// Cinnamon the calico. Facing +Z.
local('cat',()=>{
 const x=.3,z=.62;
 
 S(x,.286,z-.063,.515,.509,.475,ivory);
 for(let i of [-1,1]){
  S(x+i*.184,.169,z-.051,.213,.243,.298,i===1?gold:white);
  S(x+i*.095,.191,z+.116,.128,.25,.139,ivory);
  S(x+i*.097,.098,z+.153,.157,.117,.194,white);
  K(x+i*.192,.803,z+.066,.289,.284,.208,i===1?nut:gold,[0,0,i*-12]);
  K(x+i*.204,.828,z+.14,.168,.157,.074,blush,[0,0,-i*12]);
 }
 S(x,.552,z+.072,.644,.506,.5,white);
 S(x-.161,.628,z+.08,.323,.323,.413,gold,[0,0,-23]);
 S(x+.141,.661,z+.092,.275,.237,.385,nut,[0,0,15]);
 for(let i of [-1,1]){
  S(x+i*.112,.561,z+.308,.079,.096,.048,ink);ball(x+i*.112+.008,.578,z+.331,.021,white);
  S(x+i*.183,.495,z+.279,.077,.033,.025,blush);
  S(x+i*.045,.491,z+.31,.116,.091,.056,ivory);
  for(let j of [0,1])rail(x+i*.155,.482+j*.047,z+.286,x+i*.318,.461+j*.078,z+.259,.006,nut);
 }
 S(x,.524,z+.342,.059,.034,.025,clay);
 C(x,.354,z+.024,.437,.064,.411,red);ball(x,.333,z+.244,.083,yolk);
 for(let i=0;i<16;i++){
  let a=i/15*2.76;
  ball(x+.111+sin(a*.75)*.333,.323-.206*cos(a),z-.122-.128*sin(a),.108+.016*sin(a),i<4?nut:i<11?gold:ivory);
 }
});
const colors=new Set(room.objects.map(o=>o.color));
if(room.objects.some(o=>o.s.some(v=>!Number.isFinite(v)||v<=0)||o.p.some(v=>!Number.isFinite(v))||o.r?.some(v=>!Number.isFinite(v))||!/^#[a-f0-9]{6}$/i.test(o.color)))throw Error("Invalid geometry");
console.log(room.objects.length,'parts',colors.size,'colors');
fs.writeFileSync(path.join(__dirname,'room.json'),JSON.stringify(room));



