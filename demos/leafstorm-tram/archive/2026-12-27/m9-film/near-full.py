"""M9: run immutable M7b physical shot; no movie inputs, no generated motion. Geometry runs 6..12s even while offscreen.
--geometry freezes true controls/return mesh before water optics. --frames L:H with approved art optics emits actual stills.
The no-impulse comparator uses same position/geometry but has no contact pressure; original vs new RGB are compared before touch.
"""
from pathlib import Path
import sys, importlib.util, json, hashlib
import numpy as np
from PIL import Image
D=Path(__file__).resolve().parent;Q=D/'output-final';Q.mkdir(exist_ok=True);F=Q/'near';F.mkdir(exist_ok=True)
def sha(x):return hashlib.sha256(x).hexdigest()
assert sha((D/'base/near_M7b_production.py').read_bytes())=='e51ef1c47a3ccc59427359363dd6b5a7fc9c131d360361483e607862b86110f9'
spec=importlib.util.spec_from_file_location('kM7b',D/'base/near_M7b_production.py');n=importlib.util.module_from_spec(spec);spec.loader.exec_module(n)
geom='--geometry' in sys.argv;assert geom or '--frames' in sys.argv
fArg='0:0' if geom else sys.argv[sys.argv.index('--frames')+1];lo,hi=map(int,fArg.split(':'))
oldwater=n.m.water
if not geom:
 opt=importlib.util.spec_from_file_location('artWater',D/'optics.py');module=importlib.util.module_from_spec(opt);opt.loader.exec_module(module);module.install(n)
 newwater=n.m.water;assert newwater is not oldwater
 can=json.loads((Q/'near-witness.json').read_text())
s=n.Shot();control=n.Shot(False);rows=[];proxy={};proof=[]
for g in range(144,288 if geom else hi):
 t=(g-144)/24;P,pose=s.advance(t);p0,q0=control.advance(t)
 assert np.array_equal(P,p0) and np.array_equal(pose,q0),g
 row={'frame':g,'local':t,'state':s.status,'id':'right-bank-C2-M7b-local','center':P.tolist(),'pose':list(map(float,pose)),'pressurePeak':float(np.max(abs(s.w.h))),'pressureWorld':sha(s.w.h.tobytes()),'controlPressure':float(np.max(abs(control.w.h))),'visible':g<240}
 assert row['controlPressure']==0;rows.append(row)
 if geom and g>=240:proxy[str(g)]={'id':row['id'],'center':P.tolist(),'position':n.m.geometry(n.m.uv,P,*pose).tolist(),'uv':n.m.uv.tolist(),'tri':n.m.tri.tolist()}
 if not geom:
  assert row==can['rows'][g-144],g
  if lo<=g<hi:
   assert g<240
   img=n.draw(t,s,P,pose);assert img.shape==(440,780,3)
   h=sha(img.tobytes());Image.fromarray(img).save(F/f'{g:03d}.png');rec={'frame':g,'raw':h,'pressureWorld':row['pressureWorld']}
   # Actual deterministic image controls during air, onset, reflection break, settlement, eventual undulation.
   if g in [144,163,181,191,192,193,194,196,199,202,208,215,228,239]:
    n.m.water=oldwater;prev=n.draw(t,s,P,pose);n.m.water=newwater;no=n.draw(t,control,p0,q0)
    rec.update(orig=sha(prev.tobytes()),control=sha(no.tobytes()),newVsOldPixels=int(np.count_nonzero(np.max(np.abs(img.astype(np.int16)-prev),axis=2)>5)),newVsZeroPixels=int(np.count_nonzero(np.max(np.abs(img.astype(np.int16)-no),axis=2)>5)))
    if s.event is None:assert np.array_equal(img,prev) and np.array_equal(img,no),('before touch optics changed',g)
   proof.append(rec)
 if g%24==0:print(g,s.status,round(row['pressurePeak'],7),flush=True)
if geom:
 assert s.event and len(rows)==144 and all(r['state']=='wet' for r in rows[96:])
 (Q/'near-witness.json').write_text(json.dumps({'rows':rows,'contactGlobal':6+s.event['t'],'contactLocal':s.event,'nearIdentity':rows[-1]['id']},indent=2))
 (Q/'near-proxy-mesh.json').write_text(json.dumps(proxy,separators=(',',':')))
else:
 (Q/f'near-image-proof-{lo}-{hi}.json').write_text(json.dumps(proof,indent=2))
 print('near frames:',len(proof),flush=True)
print('near done',s.event and (s.event['t'],s.event['pixel']),flush=True)
