from pathlib import Path
import base64,json
root=Path(__file__).resolve().parent; dest=root/'index.html'
files={k:'data:image/png;base64,'+base64.b64encode((root/'art'/'d'/n).read_bytes()).decode() for k,n in [('plate','night-environment.png'),('tram','tram.png'),('boat','boat.png'),('leaves','leaves.png'),('water','water-neutral.png')]}
meta={'edition':'F','provenance':'Original D artwork generated from C independent project-owned geometric references; no original X images, code or audio embedded.','scene':[960,540]}
src=(root/'index.template.html').read_text().replace('/*__ASSETS__*/{}',json.dumps({'files':files,'metadata':meta},ensure_ascii=False,separators=(',',':')))
for k,n in [('CSS','style.css'),('AUDIO','audio-silent.js'),('MOTION','motion.js'),('ENGINE','engine.js'),('APP','app.js'),('CTRAM','tram-d.js')]: src=src.replace('/*__'+k+'__*/',(root/n).read_text())
assert '/*__' not in src;dest.write_text(src);print('F offline edition:',len(files),'original art assets;',len(src.encode()),'bytes; silent')
