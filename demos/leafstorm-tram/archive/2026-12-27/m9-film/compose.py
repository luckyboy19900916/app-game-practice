"""M9 / 汀岸晚班车. Assemble from raw world frames only, including the changing bridge; never load a prior movie."""
from pathlib import Path
import hashlib,sys,json,subprocess,importlib.util
from PIL import Image
D=Path(__file__).resolve().parent;Q=D/'output-final'
def sha(b):return hashlib.sha256(b).hexdigest()
def load(n):return json.loads((Q/n).read_text())
assert sha((D/'base/compose_m8.py').read_bytes())=='d52c17f46c3a5428f6da99300c1405e6f0884fd8031f89b645924fd752fc1d3c'
s=importlib.util.spec_from_file_location('bridge_old',D/'base/compose_m8.py');b=importlib.util.module_from_spec(s);s.loader.exec_module(b)
def encoder(w):
 cmd=['ffmpeg','-v','error','-nostats','-y','-f','rawvideo','-pix_fmt','rgb24','-s','780x440','-r','24','-i','pipe:0','-an']
 if w==390:cmd+=['-vf','scale=390:220:flags=lanczos']
 return subprocess.Popen(cmd+['-c:v','libx264','-threads','2','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',str(Q/f'M9-production-{w}.mp4')],stdin=subprocess.PIPE)
canon=load('wide-0-288-state.json');g=load('near-witness.json')
wrows={}
for p in sorted(Q.glob('wide-*.json')):
 if '-state' in p.name:continue
 for r in json.loads(p.read_text())['rows']:
  i=r['i']; assert i not in wrows;wrows[i]=r
assert set(wrows)==set(range(144))|set(range(240,288));assert len(canon['rows'])==288
nimgs={}
for p in sorted(Q.glob('near-image-proof-*.json')):
 for r in json.loads(p.read_text()):
  i=r['frame'];assert i not in nimgs;nimgs[i]=r
assert set(nimgs)==set(range(144,240))
ps=[encoder(780),encoder(390)];rows=[];openingDigest=hashlib.sha256();aIndex=D/'output-b/wide';hasCompare=aIndex.is_dir()
try:
 for i,r in enumerate(canon['rows']):
  assert r['ids']==canon['ids'] and r['leaves']==202 and sum(r['c'].values())==202
  view=r['view'];q={'frame':i,'time':i/24,'view':view,'world':r['whole'],'carWorldZ':r['carZ'],'wideCounts':r['c']}
  if i>=144:q['near']=g['rows'][i-144]
  if view=='near':
   im=Image.open(Q/'near'/f'{i:03d}.png').convert('RGB');assert sha(im.tobytes())==nimgs[i]['raw'] and r['whole']==canon['rows'][i]['whole']
   q['nearImage']=nimgs[i]
  else:
   a=wrows[i];assert a['whole']==r['whole'] and a['carZ']==r['carZ']
   chart=Q/'wide'/f'{i:03d}.png';im=Image.open(chart).convert('RGB')
   if i<96:
    if hasCompare:assert (aIndex/chart.name).read_bytes()==chart.read_bytes(),('approved M9b frame changed',i)
    openingDigest.update(im.tobytes())
   if view=='bridge':
    box=b.bridge(i);q['bridgeCrop390']=list(box);im=im.transform((780,440),Image.Transform.EXTENT,tuple(x*2 for x in box),resample=Image.Resampling.BICUBIC)
   if i>=240:
    p=a['mappedProxy'];assert p['retained'] and p['id']==q['near']['id'] and p['localCenter']==q['near']['center'];q['mappedWetLeaf']=p
  assert im.size==(780,440)
  raw=im.tobytes();q['rawRGB780']=sha(raw)
  for enc in ps:enc.stdin.write(raw)
  rows.append(q)
  if i%24==0:print(i,view,r['carZ'],flush=True)
 for enc in ps:enc.stdin.close();assert enc.wait()==0
except BaseException:
 for enc in ps:
  if enc.poll() is None:enc.terminate()
 raise
assert all(rows[i+1]['carWorldZ']<rows[i]['carWorldZ'] for i in range(287))
assert g['rows'][48]['state']=='air' and g['rows'][49]['state']=='wet';assert all(rows[i]['near']['state']=='wet' and rows[i]['mappedWetLeaf']['retained'] for i in range(240,288))
(Q/'M9-world-witness.json').write_text(json.dumps({'identityHash':canon['ids'],'worldLeaves':202,'mainStory':'physical near C2 distinct from tracked wide canopy parts','sourceOpeningRaw390EquivalentNative780':openingDigest.hexdigest(),'matchedFirst96RawPNGToApprovedM9b':hasCompare,'contactGlobal':g['contactGlobal'],'contact':g['contactLocal'],'frames':rows,'notes':'Camera reposition at 4..6s is a digital reframe and local water shot uses separate coordinates. No movie sources, Web port, or physical device test.'},indent=2))
print('OK M9 raw and 2 H264 movies',len(rows),g['contactGlobal'],openingDigest.hexdigest(),flush=True)
