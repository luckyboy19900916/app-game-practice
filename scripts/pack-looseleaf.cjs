// Build an offline folder outside the repository. Never replace a previous build.
'use strict'
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process')
const releases=path.resolve(__dirname,'../releases')
const pilot=path.join(releases,'looseleaf-pilot')
function pack(target){
  const relative=path.relative(path.dirname(releases),target)
  if(!path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep))throw Error('Choose a folder outside the repository')
  const {files}=require(path.join(pilot,'candidate.json'))
  fs.mkdirSync(target)
  for(const file of Object.keys(files)){
    fs.mkdirSync(path.dirname(path.join(target,file)),{recursive:true})
    fs.copyFileSync(path.join(releases,file),path.join(target,file),fs.constants.COPYFILE_EXCL)
  }
  for(const file of ['launch.cjs','candidate.json','README.md']){
    fs.copyFileSync(path.join(pilot,file),path.join(target,file),fs.constants.COPYFILE_EXCL)
  }
  execFileSync(process.execPath,[path.join(target,'launch.cjs'),'check'],{windowsHide:true})
  return target
}
if(require.main===module){
  if(process.argv.length!==3)throw Error('Usage: node scripts/pack-looseleaf.cjs <new-directory>')
  console.log('Candidate ready:',pack(path.resolve(process.argv[2])))
}
module.exports=pack
