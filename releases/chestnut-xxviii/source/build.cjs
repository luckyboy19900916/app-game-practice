'use strict'
const fs=require('node:fs')
process.chdir(__dirname)
require('./room.cjs')
const read=f=>fs.readFileSync(f,'utf8')
const src=read('vendor/three.module.min.js'),end=src.lastIndexOf('export{')
const names=src.slice(end+7,src.lastIndexOf('}')).split(',').map(item=>item.replace(/(\S+) as (\S+)/,'$2:$1')).join(',')
const js='const T=(()=>{'+src.slice(0,end)+';return {'+names+'}})();\nconst data='+read('room.json')+';\n'+['canopy.js','hills.js','kingfisher.js','paperboat.js','letter.js','garden.js','craft.js','kitten.js','studio.js','sunroom.js','keepsakes.js','bell.js','understory.js','glow.js','leap.js','game.js'].map(read).join('\n')
const three='const T=(()=>{'+src.slice(0,end)+';return {'+names+'}})();\n'
require('./island-build.cjs')(js,three)
