// Build into a NEW directory. Never write Godot import files into the archived project.
const fs=require('node:fs'), path=require('node:path')
const root=path.resolve(__dirname,'../..')
const base=path.join(__dirname,'../2026-12-28/sea-giant-godot')
const out=process.argv[2]&&path.resolve(process.argv[2])
const control=process.argv[3]==='--control'
const relative=out&&path.relative(root,out)
if(!out||fs.existsSync(out)||(!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative)))
  throw Error('Choose a new directory outside the checkout. Optional --control builds the V4 observer.')
fs.mkdirSync(out,{recursive:true})
for(const name of fs.readdirSync(base)){
  if(!name.startsWith('.'))fs.cpSync(path.join(base,name),path.join(out,name),{recursive:true})
}
const copy=name=>fs.copyFileSync(path.join(__dirname,name),path.join(out,name))
function replace(name,before,after){
  const file=path.join(out,name),s=fs.readFileSync(file,'utf8')
  if(!s.includes(before))throw Error('Unexpected V4 source: '+name)
  fs.writeFileSync(file,s.replace(before,after))
}
copy('observer.gd')
if(!control){
  copy('story.gd')
  copy('guide.gd')
  replace('main.gd','res://giant.gd','res://guide.gd')
}
replace('main.tscn','res://main.gd',control?'res://observer.gd':'res://story.gd')
fs.mkdirSync(path.join(out,'qa'))
console.log(control?'V4 + timer':'V5 candidate',out)
