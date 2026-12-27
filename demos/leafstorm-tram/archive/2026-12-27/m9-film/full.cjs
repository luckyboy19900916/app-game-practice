/* M9 full image producer. Frozen, art-reviewed M9b opens exactly; only a retained near-water mesh
   is newly projected on the return frames, using the same M8 projection (no movie inputs).
   Run state, THEN near geometry, then the visible wide ranges. Node + @napi-rs/canvas. */
const fsx=require('fs'),px=require('path'),cx=require('crypto');const S=x=>cx.createHash('sha256').update(x).digest('hex');
let code=fsx.readFileSync(px.join(__dirname,'wide-b.js'),'utf8'),older=fsx.readFileSync(px.join(__dirname,'base/m8_wide.cjs'),'utf8');
const check=(a,b)=>{if(a!==b)throw Error('frozen source digest '+a+' != '+b)};
const EXPECTED='6adaa07b1def0d0e3b268178db4f194686495027d66ba4bd5447e091ae5a059e';check(S(code),EXPECTED);check(S(older),'bfff45380cc7628d8253d28c1906c66d6fd3ae7df52a0cab1603c2f49e2a93cc');
let mapper=older.slice(older.indexOf('function mapWet('),older.indexOf('\n(async()=>{\n let a={}')).replace('atHeight(sx,sy,WATER)','atHeight(sx,sy,water)');if(!mapper.includes('return report'))throw Error('mapper missing');
function patch(x,a,b){if(x.split(a).length!==2)throw Error('nonunique seam: '+a);return x.replace(a,()=>b)}
code=patch(code,"path.join(DIR,'output-b')","path.join(DIR,'output-final')");
code=patch(code,'async function main(){',mapper+'\nasync function main(){');
code=patch(code,'for(let i=0;i<hi;i++){',`const meshName=path.join(Q,'near-proxy-mesh.json');let mesh=(hi>240&&!state)?JSON.parse(fs.readFileSync(meshName)):null;let canonical=state?null:JSON.parse(fs.readFileSync(path.join(Q,'wide-0-288-state.json'))).rows;for(let i=0;i<hi;i++){let mappedProxy=null;`);
code=patch(code,'worldRender(t);fs.writeFileSync','worldRender(t);if(i>=240)mappedProxy=mapped(f,mesh[String(i)],true);fs.writeFileSync');
code=patch(code,'let car=f.carAt(t);rows.push({i,t,',`let car=f.carAt(t),whole=sha({clock:tn,bank:events,simulation:L}),view=i<96||i>=240?'wide':i<144?'bridge':'near';if(canonical&&(canonical[i].whole!==whole||canonical[i].carZ!==car.z))throw Error('world diverged at '+i);rows.push({i,t,view,mappedProxy,whole,`);
new Function('require','__dirname','process',code)(require,__dirname,process);
