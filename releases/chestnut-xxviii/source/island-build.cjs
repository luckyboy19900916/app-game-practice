'use strict'
const fs=require('fs'),p=require('path')
module.exports=(oldRoom,three)=>{
 const read=f=>fs.readFileSync(f,'utf8')
 const preview=process.argv.includes('--preview')
 const lab={moonrock:'StoneLab',moonlodge:'LodgeLab',moonpine:'PineLab'}
 const modules=['soil','kitten','islekit','lacquerwater','moonrock','moonlodge','moonpine','shoregrass','lugwort','veranda','egret','brocade','lotus','whisper','moonui','willow','cha','fireflies','teascreen','teatime','viewfinder','skywrite','skiff','boughs','harbor','riverlights','ferryscreen','ramble','ferry','trailcat','trailgarden','trailpath','trailui','trailshow','trailwalk','sprinkle','isle']
 const island=modules.map(n=>{
  let f=n+'.js'
  if(!fs.existsSync(f)&&preview)f=lab[n]?'../'+lab[n]+'/'+n+'.js':''
  if(!f)return ''
  return read(f)
 }).join('\n;\n')
 let html=read('shell.html').replace('<script type="module">/*game*/</script>','<script type="module">/*both*/</script>')
 const old=oldRoom.slice(three.length)
 const gate=`
 function crossTo(hash){
  if(location.hash!==hash)location.hash=hash
  location.reload()
 }
 const route=location.hash.toLowerCase()
 if(route==='#isle'||(!route&&/*isle*/)){
   document.getElementById('ui').hidden=true
   document.title='栖月屿 · 提灯归阁'
   ${island}
 }else{
   document.title='栗子的小屋 · 窗边日记'
   ${old}
   const islandOpen=document.getElementById('openIsle')
   islandOpen.onclick=()=>crossTo('#isle')
   window.addEventListener('keydown',e=>{if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat&&e.code==='KeyI')crossTo('#isle')})
 }
 `
 for(const file of ['Room.html','Isle.html']){
   if(file==='Isle.html')html=html.replace('正在拉开窗帘…','湖上起雾了，正在点灯…').replace('栗子的小屋 · 窗边日记','栖月屿 · 提灯归阁').replace('background:#fbf1dc;display:grid;place-items:center;color:#604236','background:#142d51;display:grid;place-items:center;color:#ffedcd')
   const code=three+gate.replace('/*isle*/',file==='Isle.html'?'true':'false')
   fs.writeFileSync(file,html.replace('/*both*/',()=>code)+'\n<!-- '+read('vendor/LICENSE')+' -->')
 }
}
