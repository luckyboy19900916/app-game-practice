/* D tram. Original alpha painted cel, perspective-scaled motion and live wet-road illumination.
   Wheel contact is fitted to the D master plate's near rail, not to the canvas bounding box. */
(()=>{'use strict';const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;let depthCels=[];
async function prepare(im){const n=16,w=650,h=Math.round(w*im.height/im.width);depthCels=await Promise.all(Array.from({length:n+1},async (_,i)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const d=i/n;g.filter='brightness('+(0.81+.17*d)+') saturate('+(0.85+.15*d)+')';g.drawImage(im,0,0,w,h);return typeof createImageBitmap==='function'?await createImageBitmap(c):c}))}
function pose(st){const tx=st.tramX,k=1-cl((tx+20)/846),s=1.07+.50*k;return {x:tx,y:510-.43*tx+.16*Math.sin(st.time*14.5),scale:s,depth:k}}
const gradientCache=new Map();
function radialTexture(stops){const key=stops.map(x=>x.join(':')).join('|');if(gradientCache.has(key))return gradientCache.get(key);const cv=document.createElement('canvas');cv.width=cv.height=96;const g=cv.getContext('2d'),q=g.createRadialGradient(48,48,0,48,48,48);for(const [n,col]of stops)q.addColorStop(n,col);g.fillStyle=q;g.fillRect(0,0,96,96);if(gradientCache.size>150)gradientCache.clear();gradientCache.set(key,cv);return cv}
function oval(c,x,y,rx,ry,angle,inner,outer){const im=radialTexture([[0,inner],[.45,inner],[1,outer]]);c.save();c.translate(x,y);c.rotate(angle);c.imageSmoothingQuality='low';c.drawImage(im,-rx,-ry,2*rx,2*ry);c.restore()}
function glow(c,x,y,r,alpha){const im=radialTexture([[0,'rgba(255,248,209,'+alpha+')'],[.23,'rgba(247,188,91,'+(alpha*.65)+')'],[1,'rgba(233,151,60,0)']]);c.save();c.imageSmoothingQuality='low';c.drawImage(im,x-r,y-r,r*2,r*2);c.restore()}
function draw(c,img,st){if(!img||st.showTram===false||st.tramX< -190||st.tramX>1040)return false;const p=pose(st),t=st.time,lit=(.25+.75*cl(st.dusk??1)),s=p.scale;const o=[-32,-112],sz=[134,122],lamps=[[-15.7,-23.8],[11.7,-20.6]];c.save();c.translate(p.x,p.y);c.scale(s,s);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 // Ground shadow follows the undercarriage, and the wheel contact cores sit on the rail.
 oval(c,35,-11,71,14,-.41,'rgba(4,8,14,.64)','rgba(6,10,17,0)');oval(c,38,1,8,2.4,-.4,'rgba(7,9,13,.82)','rgba(5,8,14,0)');oval(c,77,-15,8,2.2,-.4,'rgba(7,9,13,.84)','rgba(5,8,14,0)');
 if(st.layers?.[6]){c.save();c.globalCompositeOperation='screen';
  // Each open warm window spills onto the road beside the moving cabin. The reflected bands
  // are broken by the local wet stone texture; not a static light pole or attached decal.
  for(let j=0;j<6;j++){let xx=16+j*12,yy=9-j*5.3;oval(c,xx,yy+5,16,6,-.40,'rgba(199,115,40,'+(.17*lit)+')','rgba(198,107,43,0)');for(let k=0;k<10;k++){let dy=k*1.65,phase=j*2.91+k*1.77+t*1.32,gx=xx+Math.sin(phase*.76)*2.4-dy*.06,gy=yy+dy;let wet=st.wet?.(p.x+gx*s,p.y+gy*s)??.5;if(Math.sin(phase+j*.91)<-.30)continue;let a=(1-dy/20)*wet*lit;let w=(2.4+2.6*Math.sin(phase*.73)**2);c.fillStyle='rgba(235,150,62,'+(a*.30)+')';c.fillRect(gx-w/2,gy,w,.74)}}
  // Two headlamps illuminate wet rails ahead and form independent elongated broken reflections.
  for(let j=0;j<2;j++){let [lx,ly]=lamps[j];oval(c,lx-22,13+(j?.5:-4.5),46,14,-.42,'rgba(195,123,47,'+(.27*lit)+')','rgba(213,130,42,0)');oval(c,lx-4,9+j*4,14,29,0,'rgba(244,165,58,'+(.17*lit)+')','rgba(222,133,45,0)');
   for(let k=0;k<36;k++){let dy=5+k*1.2,phase=k*2.07+j*4+t*1.31,gx=lx-2-dy*.16+Math.sin(phase*.86)*(1.0+dy*.065),gy=dy-1+j*2.2;let wet=st.wet?.(p.x+gx*s,p.y+gy*s)??.55;if(Math.sin(phase+dy*.15)<-.59)continue;let a=(1-k/40)*lit*(.35+.65*wet)*(.50+.50*Math.cos(phase)**2),w=(1.4+3.5*Math.cos(phase*.72)**2)*(1+dy*.011);c.fillStyle='rgba(238,143,45,'+(a*.38)+')';c.fillRect(gx-w*1.3,gy,w*2.6,1.45);c.fillStyle='rgba(255,209,121,'+(a*.79)+')';c.fillRect(gx-w*.65,gy,w*1.3,.70);if(wet>.52&&k%3===0){c.fillStyle='rgba(255,244,205,'+(a*.68)+')';c.fillRect(gx-w*.22,gy-.16,w*.44,.50)}}}
  c.restore()}
 // Depth-sensitive tonal veil keeps far carriage part of the damp blue atmosphere.
 c.save();c.globalAlpha=.92+.08*p.depth;const cel=depthCels[Math.round(p.depth*(depthCels.length-1))]||img;c.imageSmoothingQuality='medium';c.drawImage(cel,o[0],o[1],sz[0],sz[1]);c.restore();if(st.layers?.[6]){c.save();c.globalCompositeOperation='screen';for(const [x,y] of lamps)glow(c,x,y,15,.48*lit);c.restore()}c.restore();return true}
window.DTram={draw,pose,prepare};})();
