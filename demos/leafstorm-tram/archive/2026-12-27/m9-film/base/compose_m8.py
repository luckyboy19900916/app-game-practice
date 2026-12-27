"""Encode one chronological real state-render sequence into both sizes.
No previous MP4 or prior filmed imagery is read as a runtime input."""
from pathlib import Path
import subprocess,json,hashlib,math
from PIL import Image
D=Path(__file__).resolve().parent;Q=D/'qa'
def smooth(t):t=min(1,max(0,t));return t*t*t*(10+t*(-15+6*t))
def bridge(i):
 t=i/24;r=smooth((t-4.28)/1.52);width=390*math.exp(-r*math.log(390/135));left=390-width;top=96*left/255;return left,top,390,top+width*9/16
def sha(x):return hashlib.sha256(x).hexdigest()
def encoder(name,scale=False):
 spec=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','780x440','-r','24','-i','pipe:0','-an']
 if scale:spec+=['-vf','scale=390:220:flags=lanczos']
 return subprocess.Popen(spec+['-c:v','libx264','-threads','3','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',str(Q/name)],stdin=subprocess.PIPE)
def main():
 canon=json.loads((Q/'wide-canonical.json').read_text());near=json.loads((Q/'near-witness.json').read_text());assert len(canon['rows'])==288 and len(near['rows'])==144
 wide={}
 for p in Q.glob('wide-render-witness-*.json'):
  for r in json.loads(p.read_text())['rows']:
   assert r['frame'] not in wide
   wide[r['frame']]=r
 expected=set(range(144))|set(range(240,288));assert set(wide)==expected
 rows=[];p780=encoder('M8-production-780.mp4');p390=encoder('M8-production-390.mp4',True)
 try:
  for i,r in enumerate(canon['rows']):
   row=dict(r);view=row['view']
   if i>=144:row['near']=near['rows'][i-144]
   if view=='near':
    im=Image.open(Q/'near-frames'/f'{i:03d}.png').convert('RGB');assert sha(im.tobytes())==row['near']['rawSha']
   else:
    w=wide[i];assert w['worldStateSha']==r['worldStateSha'] and w['carWorldZ']==r['carWorldZ'];im=Image.open(Q/'wide-frames'/f'{i:03d}.png').convert('RGB')
    if view=='bridge':box=bridge(i);row['bridgeCrop390']=box;im=im.transform((780,440),Image.Transform.EXTENT,tuple(x*2 for x in box),resample=Image.Resampling.BICUBIC)
    if i>=240:row['nearProxy']=w['nearProxy'];assert row['nearProxy']['retained'] and row['nearProxy']['id']==row['near']['id']
   assert im.size==(780,440)
   b=im.tobytes();p780.stdin.write(b);p390.stdin.write(b);row['outputRaw780Sha']=sha(b);rows.append(row)
   if i%24==0:print(i,view,round(row['carWorldZ'],3),flush=True)
  for p in (p780,p390):p.stdin.close();assert p.wait()==0
 except BaseException:
  for p in (p780,p390):
   if p.poll() is None:p.terminate()
  raise
 assert len(rows)==288 and all(r['ids']==928 and r['idsSha']==canon['initial']for r in rows)
 assert all(rows[i+1]['carWorldZ']<rows[i]['carWorldZ']for i in range(287))
 assert rows[240]['near']['state']==rows[287]['near']['state']=='wet'
 (Q/'M8-world-witness.json').write_text(json.dumps({'frames':rows,'nearContactGlobal':near['contactGlobal'],'nearContactLocal':near['contactLocal'],'wideOriginalIdentitySha':canon['initial'],'note':'Independent local coordinates/wind; near actor mapped onto original water at return, not an exact common 3D camera or same wide leaf. Frame 0..287 canonical wide state continuous and rendered replicas checked by full state SHA.'},indent=2))
 print('M8 actual render complete',len(rows))
if __name__=='__main__':main()
