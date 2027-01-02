function summerUI(cb){
 const deck=document.createElement('div');deck.id='summer'
 deck.innerHTML=`
 <style>
 #moon-ui #mi-name{gap:10px}
 #moon-ui #mi-tea{background:#fff0c9;color:#583110;height:44px;box-shadow:0 3px 16px #061b3644;text-shadow:none;letter-spacing:2px;padding:0 18px;font-weight:600;gap:12px}
 #moon-ui #mi-tea:hover{background:#ffdd94;transform:translateY(-2px)}
 #moon-ui #mi-play{color:#ffefc6;background:var(--glass);border:1px solid #f7e2aa55;height:37px;gap:7px;font-size:14px;font-weight:500;padding:0 15px}
 #moon-ui #mi-play:hover{background:#31576bdb}
 #mi-tea svg{width:21px;height:21px}
 #mi-pair{display:flex;align-items:center;gap:12px;margin-top:5px}
 #summer{position:fixed;inset:0;pointer-events:none;color:#fff8e8;font-size:14px;letter-spacing:.08em}
 #summer .teaglass{background:linear-gradient(116deg,#072239ee,#102238b8);border-radius:27px;backdrop-filter:blur(12px);box-shadow:inset 0 0 0 1px #fbf6eb20,0 5px 27px #031b321c}
 #teastage{position:absolute;left:var(--mx);top:var(--my);display:flex;align-items:center;height:42px;padding:0 17px;gap:14px}
 #teastage b{padding-left:14px;border-left:1px solid #ffe6ad4d;font:600 16px/1.2 Georgia;color:#ffcf7b}
 #summerCaption{position:absolute;left:50%;bottom:var(--my);transform:translateX(-50%);padding:10px 22px;max-width:95vw;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;width:max-content;font-size:15px;line-height:1.58}
 #teaAnswer{display:flex;align-items:center;gap:11px;height:27px}
 #teaAnswer i{display:flex;border:1px solid #ffe2af96;color:#ffe1ae;border-radius:50%;width:21px;height:21px;align-items:center;justify-content:center;font:600 14px/1 Georgia}
 #teaAnswer i.on{background:#ffe4a7;color:#3f2816;box-shadow:0 0 11px #ffa5447d;border-color:transparent;text-shadow:none}
 #summer #watchAgain{font-size:13px;color:#ffdb91;height:34px;margin:-4px;padding:0 10px 0 13px;gap:4px;letter-spacing:1px}
 #moon-ui #summer .teaKey{opacity:1;position:absolute;transform:translate(-50%,-50%);padding:0 0 1px 1px;width:43px;height:43px;font:500 21px/1 Georgia;border:1px solid currentColor;color:var(--c);box-shadow:0 0 19px #0817287a,0 0 0 4px #19263f41;background:#041429c7;pointer-events:none}
 #moon-ui #summer .teaKey.ready{pointer-events:auto}
 #moon-ui #summer .teaKey.ready:hover,#moon-ui #summer .teaKey.lit{background:var(--c);color:#17222a;text-shadow:none;border-color:var(--c);box-shadow:0 0 24px var(--c)}
 #teaFeed{width:100%;font-size:13px;display:flex;align-items:center;gap:12px;justify-content:center;color:#ffdf91;margin-bottom:1px}
 #teaFeed div{position:relative;height:7px;border-radius:7px;background:#456076;width:min(47vw,256px)}
 #teaFeed span{font:600 15px/1.2 Georgia;width:41px;text-align:center}
 #teaFeed b,#teaFeed i{display:block;position:absolute;top:0;left:0;height:100%;border-radius:8px}
 #teaFeed i{background:#f5b647;border:1px solid #ffdc8b;top:-2px;height:11px;box-shadow:0 0 10px #d9943f70}
 #teaFeed b{background:#f6ecd999}
 #teaFeed em{position:absolute;width:4px;height:19px;top:-6px;background:#fff7df;box-shadow:1px 1px 3px #413125aa;border-radius:4px;transform:translateX(-50%)}
 #teaSeal{position:absolute;left:var(--mx);bottom:var(--my);filter:drop-shadow(1px 2px 8px #03162c88)}
 #teaSeal h2{font:500 clamp(26px,3.2vw,53px)/1.3 'STKaiti','KaiTi','Songti SC','SimSun',serif;letter-spacing:.14em;margin:0 0 7px}
 #teaSeal p{margin:0 0 16px;line-height:1.53;font-size:14px;letter-spacing:1px}
 #teaSeal div{display:flex;gap:9px}
 #moon-ui #teaSeal button{padding:0 16px;height:40px;font-size:14px;color:#ffefd3;background:#0c243cd7;box-shadow:inset 0 0 0 1px #fff2bf52}
 #moon-ui #teaSeal #teaVisit{color:#5e341d;background:#fff0c9;text-shadow:none}
 #moon-ui #teaSeal button:hover{background:#626447}
 #moon-ui #teaSeal #teaVisit:hover{background:#ffd081}
 @media(max-width:760px){#mi-pair{flex-direction:column;align-items:start;gap:8px;margin-top:0}#moon-ui #mi-tea{height:39px;padding:0 13px;gap:8px;font-size:14px}#moon-ui #mi-play{height:33px;font-size:13px}#mi-name small{display:none}#moon-ui #mi-name{gap:7px}#summerCaption{font-size:13px;padding:10px 15px}#teaSeal p{font-size:13px}}
 @media(max-width:574px){#teastage{top:calc(var(--my) + 51px);right:var(--mx);left:auto;font-size:12px;height:32px;gap:10px;padding:0 12px}#summerCaption,#teaSeal{bottom:6vh}#teaSeal h2{font-size:30px}#teaSeal p{margin-bottom:11px}#teaAnswer{gap:7px}}
 @media(max-height:530px){#moon-ui #mi-name{gap:4px;bottom:var(--my)}#moon-ui #mi-name h1{font-size:25px}#moon-ui #mi-tea{height:32px;font-size:12px}#mi-tea svg{width:15px}#mi-pair{gap:6px}#moon-ui #mi-play{height:30px;font-size:12px}#teastage{height:33px}#summerCaption{padding:5px 16px;font-size:12px;gap:2px;bottom:11px}#teaSeal p{margin-bottom:8px}#teaSeal h2{font-size:24px}}
 </style>
 <div id="teastage" class="teaglass"><span id="teaName"></span><b id="teaTotal"></b></div>
 <div id="summerCaption" class="teaglass">
  <span id="teaHint" role="status"></span>
  <div id="teaAnswer"><i></i><i></i><i></i><i></i><i></i><button id="watchAgain" title="再看一次 · Q"><svg viewBox="0 0 24 24"><path d="M3 6v6h6M4 11a8 8 0 1 1 3 8"/></svg>重看</button></div>
  <div id="teaFeed"><div><b></b><i></i><em></em></div><span></span></div>
 </div>
 <div id="teaSeal">
  <h2>月下留客</h2>
  <p id="teaCard"></p>
  <div><button id="teaVisit">回茶寮</button><button id="teaReplay">再来一壶</button><button id="teaEnd">回小岛</button></div>
 </div>
 `+['#b1ffcf','#ffdb8d','#b0eaff'].map((c,i)=>'<button type="button" class="teaKey" style="--c:'+c+'" aria-label="呼唤第'+(i+1)+'只萤火">'+(i+1)+'</button>').join('')
 deck.hidden=true;ui.box.appendChild(deck)
 const ids=['watchAgain','teaVisit','teaReplay','teaEnd']
 for(let [i,a] of ['again','zoom','tea','home'].entries())$(ids[i]).onclick=e=>{e.currentTarget.blur();act(a)}
 const markers=[...deck.querySelectorAll('.teaKey')],slots=[...$('teaAnswer').querySelectorAll('i')]
 for(let [i,b] of markers.entries())b.onclick=e=>{b.blur();cb(i)}
 const write=(el,t)=>{if(el.textContent!==t)el.textContent=t}
 const bar=$('teaFeed')
 return function update({mode,roundNo,highlight,seq,results,index,levels,zone,down,points,record,errors,flowers}){
    if(mode==='idle'){deck.hidden=true;return}
    deck.hidden=false
    const demo=mode==='listen',play=mode==='echo',memory=play||demo,done=mode==='feast',pour=mode==='pour'||mode==='drain',compact=innerWidth<590
    $('teastage').hidden=done||(!memory&&!pour)
    $('summerCaption').hidden=!memory&&!pour
    $('teaSeal').hidden=!done
    $('teaAnswer').hidden=!memory
    $('watchAgain').hidden=!play
    $('teaFeed').hidden=!pour
    write($('teaName'),memory?(roundNo?'引萤 · 松间':'引萤 · 湖畔'):index?'月满 · 二盏':'花朝 · 初盏')
    write($('teaTotal'),String(points).padStart(3,'0'))
    let line=demo?'记住萤火亮起的顺序':play?(compact?'按顺序轻点萤火':'依次点击萤火　或按数字键 1、2、3'):mode==='drain'?'茶满溢出了，换盏再试':down?(levels[index]<zone-.082?'快到金区时松手':levels[index]<=zone+.082?'松手，落盏！':'倒多了，松手重试'):(compact?'按住画面斟茶，在金区松手':'按住画面或空格斟茶，白线进入金区时松手')
    if(pour&&levels[index]>0&&!down&&mode==='pour')line='还差一点，继续按住补满'
    if(memory||pour)write($('teaHint'),line)
    for(let [i,b] of markers.entries()){
       b.hidden=!memory
       b.disabled=!play
       if(!memory)continue
       let [x,y]=screen(moths.flies[i].g.position)
       b.style.left=x+'px';b.style.top=(y+clamp(innerHeight*.064,31,68))+'px'
       b.classList.toggle('lit',highlight===i)
       b.classList.toggle('ready',play)
    }
    for(let [i,v] of slots.entries()){
       v.hidden=i>=seq.length
       v.classList.toggle('on',results.length>i)
       write(v,i<results.length?String(results[i]+1):'')
    }
    if(pour){
       let width=(100*clamp(levels[index])).toFixed(1)+'%'
       bar.querySelector('i').style.left=((zone-.082)*100)+'%'
       bar.querySelector('i').style.width='16.4%'
       bar.querySelector('b').style.width=bar.querySelector('em').style.left=width
       write(bar.querySelector('span'),String(round(levels[index]*100))+'%')
    }
    if(done){
       write($('teaVisit'),zoom?'赏星图':'回茶寮')
       write($('teaCard'),points+' 分　'+(errors?'失误 '+errors:'一气呵成')+'　正好 '+flowers+'/2　最佳 '+record)
    }
 }
}
