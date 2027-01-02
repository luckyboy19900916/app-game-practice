// The quality tier is selected before shader compilation and allocation.
const routeKey='studies:isle:r2'
const tier=new URLSearchParams(location.search).get('quality')
const economy=tier==='low'||(tier!=='high'&&(innerWidth<720||devicePixelRatio>2))
let chapter=0,resting=false,jumpPointer=null
