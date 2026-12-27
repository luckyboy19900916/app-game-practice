"""M8 chronological local shot. Import frozen M7b engine byte-identically;
draw visible 0..3.958, continue actual local state through5.958 for return."""
from pathlib import Path
import numpy as np
from PIL import Image
import json,hashlib
import near_M7b_production as n
D=Path(__file__).resolve().parent;Q=D/'qa';F=Q/'near-frames';F.mkdir(parents=True,exist_ok=True)
assert hashlib.sha256((D/'near_M7b_production.py').read_bytes()).hexdigest()=='e51ef1c47a3ccc59427359363dd6b5a7fc9c131d360361483e607862b86110f9'
s=n.Shot();rows=[];proxy={}
for g in range(144,288):
 t=(g-144)/24;P,pose=s.advance(t)
 row={'frame':g,'local':t,'state':s.status,'id':'right-bank-C2-M7b-local','center':P.tolist(),'pose':list(map(float,pose)),'pressurePeak':float(np.max(abs(s.w.h))),'visible':g<240}
 if g<240:
  a=n.draw(t,s,P,pose);assert a.shape==(440,780,3);Image.fromarray(a).save(F/f'{g:03d}.png');row['rawSha']=hashlib.sha256(a.tobytes()).hexdigest()
 else:
  proxy[str(g)]={'id':row['id'],'center':P.tolist(),'position':n.m.geometry(n.m.uv,P,*pose).tolist(),'uv':n.m.uv.tolist(),'tri':n.m.tri.tolist()}
 rows.append(row)
 if g%24==0:print(g,s.status,flush=True)
assert s.event and len(rows)==144 and all(r['state']=='wet'for r in rows[96:])
(Q/'near-witness.json').write_text(json.dumps({'rows':rows,'contactGlobal':6+s.event['t'],'contactLocal':s.event,'nearIdentity':rows[-1]['id']},indent=2))
(Q/'near-proxy-mesh.json').write_text(json.dumps(proxy,separators=(',',':')))
print('near complete',s.event,flush=True)
