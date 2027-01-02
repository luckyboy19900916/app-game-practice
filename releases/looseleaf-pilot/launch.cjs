// Looseleaf pilot. Verify both copies before starting either launcher.
// No downloads, setup scripts, storage access or automatic browser launch.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const {spawn}=require('node:child_process')
const manifest=require('./candidate.json')
const options=['check','r3','r2']
const mode=process.argv[2]||'r3'
if(!options.includes(mode)||process.argv.length>3)throw Error('Usage: node launch.cjs [check|r3|r2]')
const dir=fs.existsSync(path.join(__dirname,'looseleaf-r3'))?__dirname:path.resolve(__dirname,'..')
for(const [file,expected] of Object.entries(manifest.files)){
  const full=path.join(dir,file)
  if(createHash('sha256').update(fs.readFileSync(full)).digest('hex')!==expected)
    throw Error('Candidate integrity check failed: '+file+'. Extract a fresh copy.')
}
console.log(manifest.version+' · verified '+Object.keys(manifest.files).length+' files')
if(mode!=='check'){
  const child=spawn(process.execPath,[path.join(dir,'looseleaf-'+mode,'launcher','server.cjs')],{
    stdio:'inherit',windowsHide:true
  })
  const stop=()=>{if(child.exitCode===null)child.kill()}
  process.once('SIGINT',stop)
  process.once('SIGTERM',stop)
  child.once('exit',(code,signal)=>{process.exitCode=signal?1:code})
}
