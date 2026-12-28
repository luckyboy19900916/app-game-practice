"""H2: one locked oblique painted scene; geometric wind/leaf/contact sample.
Offline silent CPU preview. Requires numpy + Pillow. No browser, no GPU.
Camera deliberately calibrated affine to the painterly parallel rails.
All dynamic positions and car/crown occlusion use this same world.
"""
import argparse, math, json, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
P=pathlib.Path(__file__).parent
W=960; H=540; S=21.0
U=np.array([.86,.510294,0.])
V=np.array([-.390,.657,-.645])
N=np.cross(U,V); N=-N/np.linalg.norm(N) # near camera
# U/V screen right/down. Cross points away? choose toward high z, near side.
if N[2]<0: N=-N
OR=np.array([0.,523.])
M=S*np.array([U[:2],V[:2]])
IV=np.linalg.inv(M)
def proj(p): return np.asarray(p)@np.stack([U,V]).T*S+OR
def inv(xy,z=0):
    xy=np.asarray(xy); z=np.broadcast_to(z,xy.shape[:-1])
    a=xy-OR-z[...,None]*np.array([0.,S*V[2]])
    return np.concatenate((a@IV.T,z[...,None]),axis=-1)
def near(p): return np.asarray(p)@N
def coast(x): return 737-.54*x
def wet(p):
    q=proj(np.column_stack([p[:,:2],np.zeros(len(p))]))
    return q[:,1]>coast(q[:,0])+4
def clamp(x,a=0,b=1): return np.clip(x,a,b)
def gauss(x): return np.exp(-.5*x*x)
def load(n): return Image.open(P/'art'/n).convert('RGBA')
class Sim:
    def __init__(self,seed=4025):
        r=self.r=np.random.default_rng(seed)
        self.t=-1.0; self.events=[]
        # actual painted crown nodes (image x/y); tree bases are on the street.
        roots=np.array([[213,301],[510,163],[695,117],[839,81]],float)
        self.roots=inv(roots)
        nodes=[
           [(38,58),(70,93),(110,118),(151,101),(183,83),(210,56),(252,75),(280,98),(309,79),(349,109),(386,118),(414,129),(117,42),(323,35),(77,29),(239,22)],
           [(437,66),(468,58),(493,85),(527,58),(552,94),(570,62),(596,73),(478,22),(528,19)],
           [(609,29),(636,57),(660,72),(684,49),(718,54),(739,71),(762,53),(682,10)],
           [(779,37),(812,52),(849,27),(882,33),(910,48),(936,37)]]
        # A single wind passes through multiple actual crown volumes, with both lower street and higher canopy flow.
        counts=[410,300,240,125]; pts=[]; roots_ix=[]; groups=[]; rel=[]
        for k,nn in enumerate(counts):
            nd=np.asarray(nodes[k],float); ii=r.integers(0,len(nd),nn)
            xy=nd[ii]+r.normal(0,[10 if k==0 else 6,6 if k==0 else 4],(nn,2))
            # Source height chosen from tree's actual branch depth; no screen-air births.
            # choose z so ground y lies in the tree crown's lateral radius.
            p0=inv(xy)
            cross=self.roots[k,1]+r.normal(0,1.35 if k==0 else .9,nn)
            dz=inv(np.array([[0.,0.]]),1)[0,1]-inv(np.array([[0.,0.]]),0)[0,1]
            height=clamp((cross-p0[:,1])/dz,2.5,13.8)
            p=inv(xy,height)
            pts.append(p); roots_ix.extend([k]*nn)
            # Baseline, leading wave and higher second wave, not a uniform release.
            time=3.15 + .0038*(xy[:,0]-200)+r.normal(0,.62,nn)
            time=clamp(time,2.25,5.20)
            isearly=r.random(nn)<.06; time[isearly]=r.uniform(-.5,2.6,isearly.sum())
            late=r.random(nn)<.24; time[late]=r.uniform(4.30,6.15,late.sum())
            rel.extend(time);groups.extend(ii.tolist())
        A=np.concatenate(pts); na=len(A)
        # A few true existing leaves at visible crown fringes: short, subtle stem tips in the same geometry.
        # These replace ordinary particles; none are new births or added total leaf number.
        self.hero=np.array([0,1,2,3,410,411,412,710,711],int)
        tips=np.array([[396,127],[432,130],[353,116],[300,106],[548,87],[574,80],[515,79],[671,64],[731,70]],float)
        root_ids=np.array([0,0,0,0,1,1,1,2,2])
        for j,i in enumerate(self.hero):
            base=self.roots[root_ids[j]]
            src0=inv(tips[j]); dz=inv([0.,0.],1)[1]-inv([0.,0.],0)[1]
            z=clamp((base[1]+.45-src0[1])/dz,3.2,13.4)
            A[i]=inv(tips[j],z)
            rel[i]=[3.12,3.72,4.08,3.48,3.68,4.33,4.14,4.45,4.92][j]
        # A mature canopy keeps its leaves: retained bodies remain attached, even after the main gust.
        kr=np.random.default_rng(seed+77)
        keep=(kr.random(na)<.22)
        keep[self.hero]=False
        rel=np.asarray(rel); rel[keep]=kr.uniform(8.6,15.0,keep.sum())
        # Existing litter lies on real ground near roots, rail edges and the landward curb.
        gp=[]
        for x in [94,166,222,298,371,463,538,617,694,760,845]:
            y=523-.453*x
            # tree/rail-left collections; moving wind leaves a genuine gap
            for offset,sx,sy,n in [(-28,22,12,56),(37,22,14,43)]:
                yy=clamp(y+offset,80,529)
                xy=r.normal([x,yy],[sx,sy],(n,2))
                good=(xy[:,1]<coast(xy[:,0])-9)&(xy[:,1]>15)&(xy[:,0]>-20)&(xy[:,0]<980)
                gp.append(inv(xy[good],.018))
        gp=np.concatenate(gp); self.na=na
        self.p=np.concatenate([A,gp]); self.src=self.p.copy(); n=len(self.p)
        self.state=np.r_[np.zeros(na,dtype=np.int8),np.full(len(gp),2,dtype=np.int8)] # attached,air,ground,water
        self.tree=np.r_[np.array(roots_ix,dtype=int),np.full(len(gp),-1)]
        self.release=np.r_[rel,np.full(len(gp),np.inf)]
        self.vel=np.zeros_like(self.p)
        self.phase=r.random((n,3))*2*np.pi
        self.spin=r.uniform(.7,3.9,(n,3))*r.choice([-1,1],(n,3))
        self.rsize=r.uniform(.265,.47,n)
        large=r.random(n)<.075; self.rsize[large]*=r.uniform(1.20,1.55,large.sum())
        self.rsize[:na]*=np.where(self.tree[:na]==0,1.25,np.where(self.tree[:na]==1,1.04,.83))
        self.rsize[self.hero]=np.array([.62,.73,.57,.49,.49,.55,.46,.43,.39])
        self.rsize=np.minimum(self.rsize,.80)
        self.rsize[na:]*=.91
        self.tex=r.integers(0,8,n); self.shade=r.uniform(.72,1.09,n)
        self.drag=r.uniform(1.25,2.9,n); self.terminal=r.uniform(.8,2.05,n)
        self.threshold=r.uniform(2.65,6.7,n)
        self.lift_cool=np.zeros(n)
        self.detached=0; self.lifted=0
    def wind(self,p,t):
        x,y,z=p.T
        # The broad front advances along the street. Second rolling front bends higher, not tied to screen car.
        front=gauss((t-(3.55+.026*x+.032*y))/.87)
        high=gauss((t-(4.86+.015*x+.025*y))/.94)
        # cross-street rotating eddies, smooth coherent flow; no fixed strip travels with the vehicle.
        q=.45*x-.26*y-.68*t
        ed=.38*np.sin(q)+.22*np.cos(.41*y+.7*z+1.1*t)
        amp=front+high*.94
        # One oblique wind crosses multiple tree volumes; street-side shear bends the far flow back along the rail.
        # These are spatial field functions, not target positions, screen bands, or separate leaf teleports.
        lane=np.tanh((22.7-x+.25*y+.27*z)/4.2)
        # Near crown's outward pulse crosses the middle, distant crown and street flow approach the moving tram.
        # Lower ground transport stays lateral, high canopy lobe has greater longitudinal shear.
        turn=.8*np.sin(.24*y+.29*z-.95*t)
        ux=.14+(3.8*lane+1.10*ed+turn)*front+(3.05*lane+.85*np.sin(.31*y+.38*z-.8*t))*high
        uy=.18+(2.4+.92*np.cos(.22*x-.51*z+.8*t))*front+(2.05+.92*np.sin(.31*x+.48*z+.66*t))*high
        w=.09+amp*(.43+.71*np.sin(.27*x-.35*y+.56*z+1.85*t))
        # The shallow rising front and delayed upper recirculation separate by height.
        w+=.58*front*np.exp(-((z-2.6)/2.2)**2)
        w-=.29*high*np.exp(-((z-9.2)/3.2)**2)
        # car wake follows actual moving position; near level only, coherent curling field.
        cx,cy=car_world(t)
        dx=x-cx; dy=y-cy
        wake=np.exp(-((dx-3.15)**2/10.6+dy*dy/3.7+z*z/8.5))
        bow=np.exp(-((dx+1.65)**2/3.1+dy*dy/3.4+z*z/2.8))
        ux-=1.35*wake+2.55*bow
        uy+=1.5*wake*np.sin(.68*dx+.45*z+1.4*t)+bow*1.7*np.tanh(dy*3)
        w+=1.08*wake*np.sin(.55*dx+.42*dy+.7)+1.20*bow
        # rising pockets within the canopy-to-street sweep keep volume at window height.
        loft=amp*np.maximum(0,np.sin(.30*x-.47*y-.7*t+.9))
        w+=.94*loft*np.exp(-z*z/46)
        return np.stack([ux,uy,w],axis=1), amp
    def sway(self,p,t,k):
        # Attachment points and visible crown displacement share gust and spring phase.
        w,amp=self.wind(p,t-.11)
        a=(.012+.235*amp)
        out=p.copy(); out[:,0]+=a*(.78+.34*np.sin(4*t+1.4*k+.1*p[:,0]))
        out[:,1]+=a*(.43+.45*np.cos(3.55*t+.9*k+.16*p[:,1]))
        out[:,2]-=.09*amp*(1+.4*np.sin(4.4*t+k))
        return out
    def step(self,dt):
        self.t+=dt;t=self.t; p=self.p; s=self.state
        self.lift_cool=np.maximum(0,self.lift_cool-dt)
        attached=s==0
        if attached.any(): p[attached]=self.sway(self.src[attached],t,self.tree[attached])
        new=attached&(self.release<=t)
        if new.any():
            s[new]=1; self.vel[new]=self.wind(p[new],t)[0]*.32
            self.vel[new,2]=-.22;self.detached+=int(new.sum())
        w,amp=self.wind(p,t)
        g=s==2; speed=np.linalg.norm(w[:,:2],axis=1)
        # Ground leaves first roll along actual surface, then a subset lifts from local aerodynamic threshold.
        self.vel[g,:2]+=(w[g,:2]*.45-self.vel[g,:2])*dt*3.9
        self.vel[g,:2]*=np.where(speed[g,None]>1.4,1.,.76)
        p[g,:2]+=self.vel[g,:2]*dt
        gustlift=(g&(speed>self.threshold)&(w[:,2]>.52)&(self.lift_cool<=0))
        chance=clamp((speed-self.threshold)*.36+np.maximum(w[:,2],0)*.19,0,2.7)*dt
        lift=gustlift&(self.r.random(len(p))<chance)
        s[lift]=1; self.vel[lift,2]=.25+np.minimum(.9,w[lift,2]*.40);self.lifted+=int(lift.sum())
        a=s==1
        if a.any():
            d=self.drag[a,None]; v=self.vel[a]
            v+=(w[a]-v)*d*dt
            v[:,2]-=self.terminal[a]*d[:,0]*dt
            self.vel[a]=v;p[a]+=v*dt
        wa=wet(p); floor=np.where(wa,-.32,.018)
        hit=(s==1)&(p[:,2]<floor)
        hits=hit&wa
        for pos in p[hits]:self.events.append((t,float(pos[0]),float(pos[1])))
        p[hit,2]=floor[hit];s[hit]=np.where(wa[hit],3,2)
        self.vel[hit,2]=0;self.vel[hit,:2]*=.48;self.lift_cool[hit]=.42
        # Ground leaves pushed past actual bank also drop into water.
        cross=(s==2)&wa
        s[cross]=1;p[cross,2]=.021;self.vel[cross,2]=-.12
        f=s==3
        if f.any():
            self.vel[f,:2]+=(w[f,:2]*.075+np.array([.13,.045])-self.vel[f,:2])*dt*.7
            p[f,:2]+=self.vel[f,:2]*dt
            p[f,2]=-.31
        self.events=[e for e in self.events if t-e[0]<2.1]
    def until(self,t):
        while self.t<t-1e-8:self.step(min(1/90,t-self.t))
# Car reference is bounded painted relief. Actual visible wheel contacts align to the painted near rail.
def car_x(t):
    return np.interp(t,[-1,0,2.5,3.5,4.6,5.7,6.5,7.4,8.7,10,13],
                         [1040,989,724,640,532,425,344,247,103,-65,-360])
def car_world(t):
    x=car_x(t);y=535-.437*x
    p=inv([x,y]);return p[:2]
class Render:
    def __init__(self,width=800):
        self.q=width/W; self.w=width; self.h=round(H*self.q); q=self.q
        self.plate=load('night-environment.png').resize((self.w,self.h),Image.Resampling.LANCZOS)
        self.raw=np.array(self.plate)[:,:,:3].astype(np.float32)
        self.tram=load('tram.png');self.boat=load('boat.png')
        ay,ax=np.mgrid[:self.h,:self.w];self.x=ax/q;self.y=ay/q
        self.water=(self.y>coast(self.x)+4)
        self.world=inv(np.stack([self.x,self.y],axis=-1),np.where(self.water,-.32,0))
        self.depth=near(self.world)
        self.ground=np.array(self.depth)
        # The building/sky is a far depth layer; manually traced painterly foreground trunk volumes and lamp posts.
        self.depth[self.y<155]=-24
        outlines=[
          ([(102,115),(165,139),(187,150),(205,134),(225,110),(270,77),(300,57),(341,32),(364,22),(335,55),(300,91),(270,132),(239,169),(230,194),(235,230),(252,280),(278,293),(260,303),(209,312),(139,300),(153,287),(166,243),(172,204),(191,180),(164,162),(115,143)],0),
          ([(460,49),(481,63),(495,88),(499,119),(484,156),(491,164),(515,165),(533,150),(520,118),(526,92),(546,66),(570,44),(530,68),(511,101),(499,83),(489,61)],1),
          ([(662,43),(683,57),(686,82),(680,106),(688,116),(714,114),(711,91),(704,74),(722,55),(740,47),(713,61),(696,73),(692,54)],2)]
        roots=np.array([[213,301],[510,163],[695,117],[839,81]])
        for poly,k in outlines:
            im=Image.new('1',(self.w,self.h));ImageDraw.Draw(im).polygon([(int(x*q),int(y*q)) for x,y in poly],fill=1)
            m=np.array(im,bool);base=inv(roots[k])
            # Near trunk surface depth from world branch height, not a screen y draw order.
            z=clamp((roots[k,1]-self.y)/(S*-V[2]),0,13)
            pt=inv(np.stack([self.x,self.y],-1),z)
            d=near(pt)+.21
            self.depth[m]=np.maximum(self.depth[m],d[m])
        # Crown occluder: warm, genuinely painted foliage area; range from each tree's real base.
        self.crown_weights=[]
        for k,(cx,cy,rx,ry) in enumerate([(220,42,244,106),(515,15,111,91),(680,15,87,70),(850,9,115,58)]):
            radial=gauss((self.x-cx)/rx*1.6)*gauss((self.y-cy)/ry*1.6)
            warm=clamp((self.raw[:,:,0]-self.raw[:,:,2]-8)/45)
            if k==3:warm=clamp(.35+warm)
            wt=radial*warm*clamp((cy+ry*1.35-self.y)/25)
            self.crown_weights.append(wt)
            m=(radial>.35)&(warm>.5)&(self.y<cy+ry)
            z=clamp((roots[k,1]-self.y)/(S*-V[2]),2,12.5)
            d=near(inv(np.stack([self.x,self.y],-1),z))-.22
            self.depth[m]=np.maximum(self.depth[m],d[m])
        self.lamps=[(465,483),(606,408),(743,334),(921,242)]
        for lx,ly in self.lamps:
            ht=60*(1-.10*lx/960); wid=4*(1-.25*lx/960)
            m=(abs(self.x-lx)<wid)&(self.y>ly-ht)&(self.y<ly+2)
            z=clamp((ly-self.y)/(S*-V[2]),0,4)
            d=near(inv(np.stack([self.x,self.y],-1),z))+.08
            self.depth[m]=np.maximum(self.depth[m],d[m])
        atlas=load('leaves.png'); aw,ah=atlas.size
        self.textures=[]
        for j in range(8):
            x=j%4;y=j//4
            a=atlas.crop((round(x*aw/4),round(y*ah/2),round((x+1)*aw/4),round((y+1)*ah/2))).resize((64,64),Image.Resampling.LANCZOS)
            data=np.array(a);data[:,:,3][data[:,:,3]<22]=0
            # actual wet leaf face/back colors; use texture only where alpha exists.
            bins=[]
            for k in range(12):
                lvl=.27+k*.092; rgb=data[:,:,:3].astype(float)
                cool=np.array([.83,.92,1.11]); warm=np.array([1.07,.94,.80])
                tint=cool*(1-k/11)+warm*(k/11)
                b=data.copy();b[:,:,:3]=clamp(rgb*lvl*tint,0,255).astype('uint8')
                bins.append(Image.fromarray(b))
            self.textures.append(bins)
        self.lpos=inv(np.array(self.lamps),0.); self.lpos[:,2]=3.8
    def remap(self,a,x,y):
        x=clamp(x,0,self.w-1.001); y=clamp(y,0,self.h-1.001)
        i=x.astype(int);j=y.astype(int);fx=(x-i)[...,None];fy=(y-j)[...,None]
        return (a[j,i]*(1-fx)*(1-fy)+a[j,i+1]*fx*(1-fy)+a[j+1,i]*(1-fx)*fy+a[j+1,i+1]*fx*fy)
    def surface(self,sim,t):
        # shared local wind changes the actual painted crowns, anchored to stem bases.
        dx=np.zeros_like(self.x);dy=dx.copy()
        for k,wt in enumerate(self.crown_weights):
            root=sim.roots[k:k+1];d=proj(sim.sway(root,t,np.array([k])))-proj(root)
            dx+=wt*d[0,0]*self.q*1.35;dy+=wt*d[0,1]*self.q*1.35
        # Water uses two-dimensional waves and physical hit world coordinates, no stripe translation.
        X=self.world[:,:,0];Y=self.world[:,:,1]
        a=np.sin(3.2*X+.78*Y-3.7*t)+.62*np.sin(1.15*X-4.1*Y+2.15*t+.24*np.sin(X))
        b=.55*np.sin(6.1*X+2.7*Y-4.4*t+.9*np.sin(Y))+.3*np.sin(2.0*X-6.4*Y+3.05*t)
        wx=.22*(a+b); wy=.15*(a-b)
        for tt,x,y in sim.events[-44:]:
            ago=t-tt;dist=np.sqrt((X-x)**2+(Y-y)**2)
            pulse=np.exp(-((dist-ago*1.1)/(.13+.09*ago))**2)*np.exp(-ago*1.6)
            wx+=pulse*.38*np.sin(dist*19)*(X-x)/(dist+.07);wy+=pulse*.32*np.sin(dist*19)*(Y-y)/(dist+.07)
        dx[self.water]+=wx[self.water]*self.q;dy[self.water]+=wy[self.water]*self.q
        base=self.remap(self.raw,self.x*self.q-dx,self.y*self.q-dy)
        # Warm lamp reflected from actual paint; wave normals locally fracture brightness only in reflection.
        warm=clamp((base[:,:,0]-base[:,:,2]-10)/100)
        spec=(.035*a+.024*b)*warm
        base[self.water]*=(1+spec[self.water,None])
        # moving car lamp/pane light on actual wet ground, aligned to world car front and street.
        cx,cy=car_world(t)
        # Underbody and wheel contacts on their real rail, never floating light.
        tx=car_x(t);ty=535-.437*tx
        k=1+.32*clamp((740-tx)/750);sc=134/1315*1.17*k
        w2=inv([tx+386*sc,ty-159*sc])
        cent=(np.array([cx,cy])+w2[:2])*.5
        land=~self.water
        contact=np.exp(-((X-cent[0])**2/4.8+(Y-cent[1]+.40)**2/1.35))*land
        for wh in [np.array([cx,cy]),w2[:2]]:
            contact+=.32*np.exp(-((X-wh[0])**2/.20+(Y-wh[1])**2/.085))*land
        base*=1-.39*clamp(contact)[:,:,None]
        # Two authored headlamp positions projected to the actual ground. Wet texture
        # catches narrow broken light in front of the actual leftbound car, no broad painted glow.
        texture=clamp((base[:,:,0]+base[:,:,1]*.43)/110,.10,.93)
        refl=np.zeros_like(X)
        for sx,sy in [(165,859),(425,880)]:
            lp=inv([tx+(sx-660)*sc,ty+(sy-1105)*sc],.92)
            ahead=X-lp[0]
            lobe=np.exp(-((ahead+1.65)**2/3.3+(Y-lp[1])**2/.31))*clamp((-ahead+.30)/.8)
            streak=np.exp(-((ahead+.50)**2/1.35+(Y-lp[1])**2/.18))
            refl+=(lobe*.85+streak*.55)
        side=np.exp(-((X-cent[0])**2/5.5+(Y-cent[1]-.80)**2/.50))
        base+=(refl+side*.34)[:,:,None]*land[:,:,None]*texture[:,:,None]*np.array([63,31,7])[None,None,:]
        return Image.fromarray(clamp(base,0,255).astype('uint8'),'RGB').convert('RGBA')
    def shadow(self,frame,sim):
        p=sim.p; a=(sim.state==1)&(p[:,2]<2.0)
        d=ImageDraw.Draw(frame,'RGBA')
        for i in np.flatnonzero(a)[::2]:
            gp=p[i].copy();gp[2]=0;xy=proj(gp)*self.q
            if not(0<xy[0]<self.w and 0<xy[1]<self.h and xy[1]/self.q<coast(xy[0]/self.q)):continue
            radius=max(.7,sim.rsize[i]*S*self.q*.52);al=int(31*np.exp(-p[i,2]))
            d.ellipse((xy[0]-radius,xy[1]-radius*.34,xy[0]+radius,xy[1]+radius*.34),fill=(4,7,13,al))
    def sprite(self,frame,depth,im,left,top,sw,sh,dmap):
        sw=max(1,int(sw));sh=max(1,int(sh));x=int(left);y=int(top)
        if x>=self.w or y>=self.h or x+sw<=0 or y+sh<=0:return
        cel=im.resize((sw,sh),Image.Resampling.LANCZOS)
        a=np.array(cel);x0=max(0,x);y0=max(0,y);x1=min(self.w,x+sw);y1=min(self.h,y+sh)
        l=x0-x;r=x1-x;t=y0-y;b=y1-y
        ar=a[t:b,l:r].copy(); dd=dmap(x0,y0,x1,y1)
        z=depth[y0:y1,x0:x1]
        keep=dd>=z-.04;ar[:,:,3]*=keep.astype('uint8')
        frame.alpha_composite(Image.fromarray(ar),(x0,y0))
        z[ar[:,:,3]>180]=dd[ar[:,:,3]>180]
    def cars(self,frame,depth,t):
        x=car_x(t);y=535-.437*x;cx,cy=car_world(t)
        k=(1.0+.32*clamp((740-x)/750));s=134/1315*1.17*k
        sw=1315*s*self.q;sh=1197*s*self.q
        xx=(x-660*s)*self.q;yy=(y-1105*s)*self.q
        def relief(x0,y0,x1,y1):
            a,b=np.meshgrid(np.arange(x0,x1)/self.q,np.arange(y0,y1)/self.q)
            # Side is one real y-plane, front bounded at first wheel minus 1.05m. Roof uses a bounded height.
            px=(a/S-U[1]*cy)/U[0]
            front=cx-1.04
            py=np.full_like(px,cy)
            fm=px<front;py[fm]=(a[fm]/S-U[0]*front)/U[1];px[fm]=front
            z=(b-OR[1]-S*(V[0]*px+V[1]*py))/(S*V[2])
            roof=z>3.6
            roofp=inv(np.stack([a,b],-1),np.full_like(a,3.6))
            px[roof]=roofp[:,:,0][roof];py[roof]=roofp[:,:,1][roof];z[roof]=3.6
            # The bounded painted depth is reconstructed on the same camera ray.
            # A visible car point has a positive height above the rails; this also
            # preserves both authored front lamps rather than clipping against ground.
            actual=inv(np.stack([a,b],-1),clamp(z,.045,3.6))
            return near(actual)+.055
        self.sprite(frame,depth,self.tram,xx,yy,sw,sh,relief)
        # A small painted boat in the river, bounded world relief, visual secondary.
        bx=895+1.4*math.sin(t*.42);by=330+1.2*math.sin(t*.7)
        pp=inv([bx,by],-.27)
        self.sprite(frame,depth,self.boat,(bx-39)*self.q,(by-17)*self.q,78*self.q,28.5*self.q,
            lambda a,b,c,d:np.full((d-b,c-a),near(pp)+.18))
    def leaf_draw(self,frame,depth,sim,t):
        p=sim.p; q=self.q; orient=sim.phase+sim.spin*(t-sim.release.clip(-1,12))[:,None]
        # Attached poses remain continuous through physical release; ground/water leaves actually lie on their plane.
        attached=sim.state==0;flat=(sim.state==2)|(sim.state==3)
        orient[attached]=sim.phase[attached]+.09*np.sin(t*3.1+sim.phase[attached])
        orient[flat,1]=.08*np.sin(sim.phase[flat,1]+t*2);orient[flat,2]=.13*np.sin(sim.phase[flat,2]+t)
        az,tilt,roll=orient.T
        E1=np.stack([np.cos(az),np.sin(az),np.zeros(len(p))],-1)
        E2=np.stack([-np.sin(az)*np.cos(tilt),np.cos(az)*np.cos(tilt),np.sin(tilt)],-1)
        A=E1*np.cos(roll)[:,None]+E2*np.sin(roll)[:,None]
        B=-E1*np.sin(roll)[:,None]+E2*np.cos(roll)[:,None]
        normal=np.cross(A,B)
        cent=proj(p)*q;ds=near(p)
        # Consistent exposure from same lamps and moving car, plus blue ambient fog.
        L=self.lpos[None,:,:]-p[:,None,:];L[:,:,2]+=.1
        d2=np.sum(L*L,axis=2);cos=np.abs(np.sum(normal[:,None,:]*L,axis=2))/np.sqrt(d2+.0001)
        lamp=np.max(np.exp(-d2/14)*(.27+.73*cos),axis=1)
        car=np.array([*car_world(t),1.65]);dv=car-p; cd=np.sum(dv*dv,axis=1)
        carlit=np.exp(-cd/12)*(.24+.76*np.abs(np.sum(dv*normal,axis=1))/np.sqrt(cd+.001))
        # Bias toward believable back faces instead of glowing uniform paper. Distance fog is from world depth.
        # Exposed wet autumn surfaces remain legible against the blue pavement; dark backs
        # and distance retain their contrast. The actual car and lamp geometry still controls highlights.
        face=.54+.21*np.abs(normal[:,2])+.20*np.maximum(0,normal@N)
        bright=(face+.65*lamp+.68*carlit)*sim.shade
        bright[flat]*=.79;bright[sim.state==3]*=.51
        bright[attached]*=.94
        levels=clamp(np.round((bright-.27)/.092),0,11).astype(int)
        # Leaf size never jumps with state. Foreshortened geometry determines each shape.
        side=sim.rsize*S*q
        uv=np.stack([U,V],axis=1)
        uu=(A@uv)*side[:,None]; vv=(B@uv)*side[:,None]
        for i in np.argsort(ds):
            # Only existing attached leaves and real world body, never new screen sprites.
            cx,cy=cent[i];u=uu[i];v=vv[i]
            rx=(abs(u[0])+abs(v[0]))*.62+1;ry=(abs(u[1])+abs(v[1]))*.62+1
            if cx+rx<0 or cy+ry<0 or cx-rx>=self.w or cy-ry>=self.h: continue
            x0=max(0,int(cx-rx));x1=min(self.w,int(math.ceil(cx+rx)));y0=max(0,int(cy-ry));y1=min(self.h,int(math.ceil(cy+ry)))
            if x1<=x0 or y1<=y0:continue
            # two-sided true projected leaf plane; inverse affine is local, never a world ray singularity.
            f=np.column_stack([u,v]);det=np.linalg.det(f)
            if abs(det)<.10:continue
            iv=np.linalg.inv(f)*64; off=iv@np.array([x0-cx,y0-cy])+32
            a=self.textures[sim.tex[i]][levels[i]].transform((x1-x0,y1-y0),Image.Transform.AFFINE,
                   (iv[0,0],iv[0,1],off[0],iv[1,0],iv[1,1],off[1]),Image.Resampling.BILINEAR)
            arr=np.array(a);z=depth[y0:y1,x0:x1]
            # plane depth gradient, shared with car and trunk occlusion
            j,k=np.meshgrid(np.arange(x0,x1)-cx,np.arange(y0,y1)-cy)
            uv0=(iv[0,0]*j+iv[0,1]*k)/64;uv1=(iv[1,0]*j+iv[1,1]*k)/64
            dn=ds[i]+(A[i]@N)*sim.rsize[i]*uv0+(B[i]@N)*sim.rsize[i]*uv1
            mask=dn>=z-.035
            arr[:,:,3]*=mask.astype('uint8')
            if not arr[:,:,3].any():continue
            frame.alpha_composite(Image.fromarray(arr),(x0,y0))
            # alpha silhouette contributes real visibility, not a whole bounding box.
            strong=arr[:,:,3]>205;z[strong]=np.maximum(z[strong],dn[strong])
    def twigs(self,frame,depth,sim,t):
        # Tiny real branch tip extensions, in existing crown colour and rooted at the painted fringe.
        # Scale and motion from the same tree geometry; no large synthetic branch crossing the street.
        for ii,i in enumerate(sim.hero):
            source=sim.src[i:i+1];tree=sim.tree[i:i+1]
            tip=sim.sway(source,t,tree)
            q0=proj(source)[0];q1=proj(tip)[0]
            sign=-1 if ii%3 else 1
            a=q0+np.array([-7.0,-6.0 if sign<0 else -9.0])
            b=q1+np.array([-.7,-.3])
            q=self.q; w=self.w;h=self.h
            aa=a*q;bb=b*q
            if not(0<bb[0]<w and 0<bb[1]<h):continue
            x0=max(0,int(min(aa[0],bb[0])-3));x1=min(w,int(max(aa[0],bb[0])+4))
            y0=max(0,int(min(aa[1],bb[1])-3));y1=min(h,int(max(aa[1],bb[1])+4))
            if x1<=x0 or y1<=y0:continue
            im=Image.new('RGBA',(x1-x0,y1-y0));dd=ImageDraw.Draw(im)
            localA=(aa[0]-x0,aa[1]-y0);localB=(bb[0]-x0,bb[1]-y0)
            mid=((localA[0]+localB[0])*.5,(localA[1]+localB[1])*.5-.6)
            dd.line([localA,mid],fill=(37,24,17,220),width=2)
            dd.line([mid,localB],fill=(46,31,20,215),width=1)
            ar=np.array(im); mask=near(tip)[0]+.15>=depth[y0:y1,x0:x1]-.05
            ar[:,:,3]*=mask.astype('uint8')
            frame.alpha_composite(Image.fromarray(ar),(x0,y0))
    def frame(self,sim,t):
        f=self.surface(sim,t);d=self.depth.copy()
        # composite correct world depth for car/leaf; ground contact shadows below bodies.
        # Shadow layer alpha composites (painting has natural contact background).
        sh=Image.new('RGBA',f.size);self.shadow(sh,sim);f.alpha_composite(sh)
        self.cars(f,d,t);self.twigs(f,d,sim,t);self.leaf_draw(f,d,sim,t)
        return f.convert('RGB')
def main():
    pa=argparse.ArgumentParser()
    pa.add_argument('--out',type=pathlib.Path,required=True);pa.add_argument('--width',type=int,default=800)
    pa.add_argument('--start',type=float,default=2.5);pa.add_argument('--end',type=float,default=7.)
    pa.add_argument('--fps',type=int,default=24);pa.add_argument('--times',nargs='*',type=float)
    a=pa.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    sim=Sim();r=Render(a.width);times=a.times if a.times else [a.start+j/a.fps for j in range(round((a.end-a.start)*a.fps))]
    data=[]
    for j,t in enumerate(times):
        sim.until(t);f=r.frame(sim,t);f.save(a.out/f'frame-{j:04d}.png')
        data.append({'t':t,'attached':int((sim.state==0).sum()),'air':int((sim.state==1).sum()),'ground':int((sim.state==2).sum()),'water':int((sim.state==3).sum()),'total':len(sim.p),'detached':sim.detached,'lifted':sim.lifted})
        print(data[-1],flush=True)
    (a.out/'states-summary.json').write_text(json.dumps(data,indent=2))
if __name__=='__main__':main()
