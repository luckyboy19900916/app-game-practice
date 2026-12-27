"""Unified procedural 288-frame timeline. No video is consumed by rendering.
Requires Node + @napi-rs/canvas, Python scipy/numpy/PIL, FFmpeg."""
from pathlib import Path
import os,json,sys,math,subprocess,hashlib,time
from PIL import Image
import numpy as np
D=Path(__file__).resolve().parent;Q=D/'qa';Q.mkdir(exist_ok=True)
sys.path.insert(0,str(D/'engines'/'near'));from render import Shot,frame,geometry,uv,tri,proj
def smooth(t):
 t=min(1,max(0,t));return t*t*t*(10+t*(-15+6*t))
def bridge(i):
 t=i/24;r=smooth((t-4.28)/1.52);width=390*math.exp(-r*math.log(390/135));left=390-width;top=96*left/255;height=width*9/16
 return left,top,390,top+height
def encoder(name,w,h):
 return subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r','24','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',str(Q/name)],stdin=subprocess.PIPE)
def hashraw(im):return hashlib.sha256(im.tobytes()).hexdigest()
def write_line(proc,a):
 proc.stdin.write(json.dumps(a,separators=(',',':'))+'\n');proc.stdin.flush();r=proc.stdout.readline();assert r,'wide process closed';return json.loads(r)
def main():
 # All render artifacts are ours; no shuffling encoded clips. Temporary buffers overwritten each frame.
 hi=Q/'wide-buffer-960.png';lo=Q/'wide-buffer-390.png'
 wide=subprocess.Popen(['node',str(D/'wide_worker.cjs')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1);ready=json.loads(wide.stdout.readline());assert ready['ready'] and ready['leaves']==922
 shot=Shot();out390=encoder('M4-production-390.mp4',390,220);out780=encoder('M4-production-780.mp4',780,440)
 rows=[];near_contact=None;initial_id=ready['initialIdSha'];t0=time.time()
 # Optional authorized prior raw image directories are used only for pixel equality checks, never for rendering.
 refroot=Path(os.environ['M4_WIDE_REFERENCE']) if os.environ.get('M4_WIDE_REFERENCE') else None
 try:
  for i in range(288):
   t=i/24;view='wide' if i<96 or i>=240 else ('bridge' if i<144 else 'near');mesh=None;P=None;pose=None
   if i>=144:
    P,pose=shot.advance(t-6)
    if shot.event and near_contact is None:near_contact={'identity':'right-bank-C2-b-M3b','time':6+shot.event['t'],'local':shot.event,'narrative_wind_event':'evening-gust-01 (independent localized field, not shared geometric simulation)'}
    if i>=240:mesh={'center':P.tolist(),'position':geometry(uv,P,*pose).tolist(),'uv':uv.tolist(),'tri':tri.tolist()}
   # Keep rendering protocol ordered; wide continues even while not selected.
   r=write_line(wide,{'i':i,'t':t,'renderHi':view!='near','renderLo':i<96,'hiPath':str(hi),'loPath':str(lo),'mesh':mesh})
   assert r['frame']==i and r['leafIdSha']==initial_id and abs(r['worldTime']-t)<.0001
   rec={'frame':i,'time':t,'view':view,'wide':r}
   if i>=144:
    rec['near']={'identity':'right-bank-C2-b-M3b','localTime':t-6,'status':shot.status,'position':P.tolist(),'orientation':list(map(float,pose)),'pressurePeakM':float(abs(shot.w.h).max()),'localProjection':proj(P).tolist()}
   if view=='near':
    im780=Image.fromarray(frame(t-6,shot.w,P,pose,True));im390=im780.resize((390,220),Image.Resampling.LANCZOS)
    rec['nearRaw780Sha']=hashraw(im780)
   else:
    im=Image.open(hi).convert('RGB')
    if view=='bridge':
      box=bridge(i);fac=im.width/390;viewport=tuple(v*fac for v in box);rec['bridgeCrop390']=box
      im390=im.transform((390,220),Image.Transform.EXTENT,viewport,resample=Image.Resampling.BICUBIC)
      im780=im.transform((780,440),Image.Transform.EXTENT,viewport,resample=Image.Resampling.BICUBIC)
    else:
      im780=im.resize((780,440),Image.Resampling.LANCZOS);im390=Image.open(lo).convert('RGB') if i<96 else im.resize((390,220),Image.Resampling.LANCZOS)
      if i<96 and refroot is not None:
       keys=[('390',im390),('960',im)]
       rec['wideOriginalRawIdentical']={}
       for k,v in keys:
        ref=refroot/f'frames-{k}'/f'frame-{i:03}.png';z=Image.open(ref).convert('RGB')
        rec['wideOriginalRawIdentical'][k]=(hashraw(v)==hashraw(z))
       assert all(rec['wideOriginalRawIdentical'].values()),(i,rec['wideOriginalRawIdentical'])
      if i<96:
       padded=Image.new('RGB',(390,220));padded.paste(im390,(0,0));im390=padded
   rec['outputRaw390Sha']=hashraw(im390);rec['outputRaw780Sha']=hashraw(im780)
   out390.stdin.write(im390.tobytes());out780.stdin.write(im780.tobytes());rows.append(rec)
   if i%24==0:print(f'{i}/288 {view}, carZ {r["carWorldZ"]:.3f}',flush=True)
  out390.stdin.close();out780.stdin.close();assert out390.wait()==0 and out780.wait()==0
  wide.stdin.write('{"exit":true}\n');wide.stdin.flush();wide.stdin.close();assert wide.wait()==0
 except BaseException:
  for p in (out390,out780,wide):
   if p.poll() is None:p.terminate()
  raise
 assert len(rows)==288 and near_contact and rows[240]['wide']['nearProxy'] and rows[-1]['wide']['nearProxy']
 report={'note':'Actual dual procedural render. No MP4 used as runtime input. Shared global frame timeline; two artist-local coordinate/wind models.','frames':rows,'nearContactGlobal':near_contact,'sourceWideOriginalRawReferenceCompared':bool(refroot),'seconds_elapsed':time.time()-t0}
 (Q/'M4-world-witness.json').write_text(json.dumps(report,indent=2))
 print('render complete',len(rows),report['seconds_elapsed'],flush=True)
if __name__=='__main__':main()
