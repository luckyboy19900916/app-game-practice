"""Read-only source compare and actual decoded frame evidence. References are for QA only."""
from pathlib import Path
import subprocess,sys,json,hashlib
import numpy as np
from PIL import Image,ImageDraw
D=Path(__file__).resolve().parent;Q=D/'qa';root=Path(sys.argv[1]) if len(sys.argv)>1 else D.parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
wide=root/'M1b-film-production';near=root/'M3b-optical-production';art=root/'M4-art-continuity'
assert sha(wide/'qa/M1b-production-390.mp4')=='60ce925f4eaf12257e8fe915c463c3ec2aae36315f4e7f3f7b641bb5796a1113'
assert sha(near/'qa/M3b-optical-390.mp4')=='90306c6a8473c14b020ef5d6d3b48e70b98c7f46046fc0792108ddbf8ff18ca2'
assert sha(near/'qa/M3b-optical-780.mp4')=='b75a4fc0cacb0d5facf5019a2c3e44fb37a5e7f02b4514f5b479e06501abc977'
assert sha(art/'M4-twelve-second-art-edit-390.mp4')=='d05e55d1d656e0d78fd1cbe2ac0cf9e28fb08ebc81cf43c4a3916bf5a5bc1aca'
assert (D/'engines/wide/film.js').read_bytes()==(wide/'film.js').read_bytes()
assert (D/'engines/wide/film-unclamped.js').read_text()==(wide/'film.js').read_text().replace('t=clamp(t,0,4);','t=clamp(t,0,12);')
assert (D/'engines/near/render.py').read_bytes()==(near/'render.py').read_bytes()
for module,original in [('wide',wide),('near',near)]:
 for f in (D/f'engines/{module}/assets').glob('*'):assert sha(f)==sha(original/'assets'/f.name)
r=json.load(open(Q/'M4-world-witness.json'));frames=r['frames'];assert len(frames)==288
assert all(all(f['wideOriginalRawIdentical'].values()) for f in frames[:96])
assert len(set(f['wide']['leafIdSha'] for f in frames))==1
assert all(sum(f['wide']['leafStates'].values())==922 for f in frames)
assert all(abs(f['wide']['carWorldZ']-(19.77688595140797-1.25*f['time']))<1e-9 for f in frames)
assert all(not f['wide']['wideDrawn'] for f in frames[144:240])
old=json.load(open(near/'qa/production-witness.json'))
assert len(old['frames'])==96 and old['contact']==r['nearContactGlobal']['local']
assert all(a['status']==b['near']['status'] and a['projected_center']==b['near']['localProjection'] and a['max_displacement_m']==b['near']['pressurePeakM'] for a,b in zip(old['frames'],frames[144:240]))
assert all(f['wide']['nearProxy']['id']=='right-bank-C2-b-M3b' and f['wide']['nearProxy']['insideWater'] for f in frames[240:])
assert frames[-1]['wide']['worldStateSha']==json.load(open(root/'M4-integration-preflight/world-state-proof.json'))['records'][-1]['stateSha']
def decode(p,w,h,trim=None):
 args=['ffmpeg','-v','error','-threads','2','-i',str(p)]
 if trim:args+=['-vf',f'trim=start_frame={trim[0]}:end_frame={trim[1]},setpts=PTS-STARTPTS']
 args+=['-an','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','pipe:1']
 return np.frombuffer(subprocess.check_output(args),np.uint8).reshape(-1,h,w,3)
def mae(a,b):return float(np.abs(a.astype(np.int16)-b.astype(np.int16)).mean())
a=decode(Q/'M4-production-390.mp4',390,220);b=decode(art/'M4-twelve-second-art-edit-390.mp4',390,220);n=decode(near/'qa/M3b-optical-390.mp4',390,220);w=decode(wide/'qa/M1b-production-390.mp4',390,220)
assert len(a)==len(b)==288 and len(n)==len(w)==96
h=decode(Q/'M4-production-780.mp4',780,440,(144,240));refh=decode(near/'qa/M3b-optical-780.mp4',780,440);assert len(h)==len(refh)==96
out={'wideRawPixelIdentity96At390x219And960x540':True,'wideAndNearSourceAndAssetsUnchanged':True,'wideFinalStateExactlySameAsDirectSeek':True,'nearAll96CentersAndPressureExactlySame':True,'all922LeafIDsContinuous':True,'nearExtraIdentityAndWetMapContinued':True,'carOriginalConstantSpeed':True,'decodedMeanAbsoluteRGBDifference':{'M4First4vsM1b390':round(mae(a[:96],w),5),'M4NearvsM3b390':round(mae(a[144:240],n),5),'M4NearvsM3b780':round(mae(h,refh),5),'M4vsApprovedArtPerShot':{'wide':round(mae(a[:96],b[:96]),5),'bridge':round(mae(a[96:144],b[96:144]),5),'near':round(mae(a[144:240],b[144:240]),5),'return':round(mae(a[240:],b[240:]),5)}},'files':{}}
keys=[0,32,60,95,109,131,143,144,177,191,198,239,240,264,287]
sheet=Image.new('RGB',(1170,5*242),'#171b1c');d=ImageDraw.Draw(sheet)
for j,i in enumerate(keys):
 x=j%3*390;y=j//3*242;sheet.paste(Image.fromarray(a[i]),(x,y+22));d.text((x+4,y+3),f'{i/24:.3f}s | {frames[i]["view"]}',fill='white')
sheet.save(Q/'M4-production-390-decoded-sequence.jpg',quality=95,subsampling=0)
sk=[95,96,109,131,143,144,191,198,239,240,264,287]
sheet=Image.new('RGB',(780,len(sk)*242),'#171b1c');d=ImageDraw.Draw(sheet)
for j,i in enumerate(sk):
 for z,q in enumerate([b,a]):
  x=z*390;y=j*242;sheet.paste(Image.fromarray(q[i]),(x,y+22));d.text((x+4,y+3),f'{i/24:.3f}s | '+('approved art' if z==0 else 'M4 generated'),fill='white')
sheet.save(Q/'M4-production-390-decoded-AB.jpg',quality=94,subsampling=0)
for p in [Q/'M4-production-390.mp4',Q/'M4-production-780.mp4']:
 pr=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name,width,height,avg_frame_rate,nb_frames:format=duration','-of','json',str(p)]))
 assert len(pr['streams'])==1 and pr['streams'][0]['codec_type']=='video' and pr['streams'][0]['nb_frames']=='288' and pr['streams'][0]['avg_frame_rate']=='24/1' and pr['format']['duration']=='12.000000'
 out['files'][p.name]={'bytes':p.stat().st_size,'sha256':sha(p),'probe':pr}
(Q/'M4-production-validation.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
