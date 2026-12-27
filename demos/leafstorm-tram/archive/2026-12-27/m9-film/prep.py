from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label, binary_dilation
import json
D=Path(__file__).resolve().parent; A=D/'base/source/engines/wide/assets'; O=D/'assets';O.mkdir(exist_ok=True)
meta=json.loads((A/'meta.json').read_text())['branch']; parts={p['name']:p for p in meta['parts']}
b=Image.new('RGBA',tuple(meta['size']))
for p in parts.values():b.alpha_composite(Image.open(A/(p['name']+'.png')).convert('RGBA'),tuple(p['box'][:2]))
# Single C2 twig in its own texel coordinates, with original authored stem partitions.
# Additional blades split on alpha silhouette at their visible narrow petioles under local ellipses.
orig=np.asarray(b).copy(); h,w=orig.shape[:2]; rgb=orig[:,:,:3].astype('float32');yy,xx=np.mgrid[:h,:w];base=orig.copy();ids=np.zeros((h,w),np.uint8);leaves=[]
for name in ['hero-a','hero-b']:
 p=parts[name]; x,y,x1,y1=p['box'];im=Image.open(A/(name+'.png')).convert('RGBA');al=np.asarray(im)[:,:,3]
 # source branch.png already excludes exact hero shape (not all-pixel deletion of bounding box).
 ids[y:y1,x:x1][al>0]=len(leaves)+1
 leaves.append(dict(name=name,bbox=p['box'],center=p['center'],stem=p['stem']))
 Image.fromarray(np.asarray(im)).save(O/(name+'.png'))
# Insets exclude neighboring twigs/blades. Coordinates measured on a 470px wide source inspection.
s=w/470
regions=[(143,39,18,28,147,62),(210,33,31,34,211,59),(296,67,32,26,279,89),
 (154,109,27,30,148,133),(307,119,31,27,295,145),(380,157,36,34,362,183),
 (39,176,35,38,65,164),(115,190,28,34,118,165),(113,245,37,43,119,209),(329,286,45,44,327,259)]
for ind,(cx,cy,rx,ry,sx,sy) in enumerate(regions):
 lx,ly,ux,uy=[int(max(0,q)) for q in [(cx-rx)*s,(cy-ry)*s,(cx+rx)*s+1,(cy+ry)*s+1]]
 lx,ux=max(lx,0),min(ux,w);ly,uy=max(ly,0),min(uy,h)
 Y,X=yy[ly:uy,lx:ux]/s,xx[ly:uy,lx:ux]/s
 # Loose rectangular alpha component; C2 transparent gaps isolate the actual leaf.
 reg=((X-cx)/rx)**2+((Y-cy)/ry)**2<1.15
 valid=(orig[ly:uy,lx:ux,3]>2)&(ids[ly:uy,lx:ux]==0)&reg
 nlabels,n=label(valid)
 # pick largest local component; original pixels retained, isolated specks excluded
 if n==0:continue
 cnt=np.bincount(nlabels.ravel());cnt[0]=0;mask=nlabels==cnt.argmax()
 if mask.sum()<100:continue
 ys,xs=np.where(mask);x0,x1=lx+xs.min(),lx+xs.max()+1;y0,y1=ly+ys.min(),ly+ys.max()+1
 im=np.zeros((uy-ly,ux-lx,4),np.uint8); im[mask]=orig[ly:uy,lx:ux][mask]
 name='blade-'+str(ind);Image.fromarray(im[y0-ly:y1-ly,x0-lx:x1-lx]).save(O/(name+'.png'))
 ids[ly:uy,lx:ux][mask]=len(leaves)+1
 # Actual support point on the retained original alpha boundary nearest measured petiole.
 j=((X[mask]-sx)**2+(Y[mask]-sy)**2).argmin();stem=[float(lx+xs[j]),float(ly+ys[j])]
 leaves.append(dict(name=name,bbox=[int(x0),int(y0),int(x1),int(y1)],center=[float((x0+x1)/2),float((y0+y1)/2)],stem=stem))
base[ids>0]=0
# replace exact old hero layers with retained branch pixels where they overlap
origbr=np.asarray(Image.open(A/'branch.png').convert('RGBA'));bb=parts['branch']['box'];nx,ny=bb[:2]
for k in [1,2]:
 iy,ix=np.where((ids==k)&(xx>=nx)&(yy>=ny)&(xx<bb[2])&(yy<bb[3]));base[iy,ix]=origbr[iy-ny,ix-nx]
Image.fromarray(base).save(O/'twigs.png');(O/'leaf-index.json').write_text(json.dumps({'size':[w,h],'root':meta['root'],'leaves':leaves},indent=2))
print(len(leaves),[x['name'] for x in leaves])

