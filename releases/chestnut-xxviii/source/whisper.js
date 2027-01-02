function makeIsleAudio(){
  // Local single-channel foley. Generate at half the film sample rate; there
  // is no useful energy above 10 kHz. All playback uses the context clock.
  const rate=24000,tau=2*Math.PI,{sin,cos,exp,min,max}=Math
  let ctx,bus,gate,muted=false,shade=0,seed=41807,lastMix=-Infinity
  let dusk=1,breeze=.32,nextCall=0,nextWash=0,unavailable=false
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=(a,b)=>a+(b-a)*random(),sat=x=>max(0,min(1,x))
  const clips=Object.create(null),recent=Object.create(null)
  const layers=[]
  // The difference of two low-pass responses gives each contact a different
  // scale, from air in the reeds to the weight of water hitting the bank.
  function wash(d,offset,duration,low,high,gain,rise,decay=2,flutter=0){
    const a=1-exp(-tau*high/rate),b=1-exp(-tau*low/rate)
    const start=Math.floor(offset*rate),n=Math.floor(duration*rate)
    let x=0,y=0
    for(let j=0;j<n&&j+start<d.length;j++){
      x+=((2*random()-1)-x)*a
      y+=(x-y)*b
      const t=j/rate,u=t/duration
      const e=min(1,t/rise)*(1-u)*exp(-decay*u)
      const pulse=flutter?1+flutter*(.55*sin(43*t)+.26*sin(86*t+1.6)+.19*sin(172*t+2.4)):1
      d[start+j]+=(x-y)*gain*e*pulse
    }
  }
  // Excited air cavities in falling drops get smaller as they collapse.
  function bubble(d,offset,hz,duration,gain){
    const j0=Math.floor(offset*rate),n=Math.floor(duration*rate)
    const slope=pick(.14,.48)
    let a=0
    for(let j=0;j<n&&j0+j<d.length;j++){
      const u=j/n
      a+=tau*hz*(1+slope*u*(2-u))/rate
      d[j+j0]+=gain*min(1,j/18)*(1-u)*exp(-4.9*u)*(sin(a)+.11*sin(1.92*a))
    }
  }
  function spray(d,offset,duration,n,intensity){
    for(let i=0;i<n;i++){
      const k=random(),u=k*k,f=pick(410,1780)*(1+.81*u)
      bubble(d,offset+duration*u,f,pick(.026,.079),intensity*pick(.36,1)*(1-.75*u))
    }
  }
  function shape(d,target,loop){
    const n=d.length
    if(loop){
      const seam=1200
      for(let j=0;j<seam;j++){
        const w=j/seam
        d[j]=d[j]*w+d[n-seam+j]*(1-w)
      }
      d=d.subarray(0,n-seam)
    }
    let energy=0,peak=0,dc=0
    for(let i=0;i<d.length;i++){
      // Remove pressure drift. Short early reflections for one-shot sources.
      let v=d[i]
      if(!loop){
        if(i>=971)v+=.173*d[i-971]
        if(i>=1687)v+=.093*d[i-1687]
        if(i>=3356)v+=.064*d[i-3356]
        v*=min(1,i*.015,(d.length-1-i)*.0031)
      }
      dc+=(v-dc)*.012
      v-=dc
      energy+=v*v;peak=max(peak,Math.abs(v));d[i]=v
    }
    const mul=min(target/Math.sqrt(energy/d.length+1e-10),.57/max(peak,.00001))
    const buffer=ctx?ctx.createBuffer(1,d.length,rate):new AudioBuffer({numberOfChannels:1,length:d.length,sampleRate:rate}),out=buffer.getChannelData(0)
    for(let j=0;j<d.length;j++)out[j]=d[j]*mul
    return buffer
  }
  function bed(kind,length){
    const data=new Float32Array(Math.round(length*rate)+1200)
    const [lo,hi]=[[180,1870],[84,531],[690,4900],[839,7190]][kind]
    const a=1-exp(-tau*hi/rate),b=1-exp(-tau*lo/rate)
    let x=0,y=0,envelope=.85
    for(let j=0;j<data.length;j++){
      x+=(random()*2-1-x)*a
      y+=(x-y)*b
      if((j&31)===0)envelope=.85+.09*sin(j*.000757)+.057*sin(j*.0016+sin(j*.00037))
      data[j]=(x-y)*envelope
    }
    if(kind===0){
      // A shallow layer of pebbles scatters the return flow.
      for(let i=0;i<341;i++)bubble(data,pick(0,length),pick(417,2260),pick(.019,.052),pick(.108,.583))
      for(let i=0;i<23;i++)spray(data,pick(0,length),pick(.08,.184),8,.27)
    }
    if(kind===3){
      for(let i=0;i<836;i++){
        const t=pick(0,length)
        wash(data,t,pick(.018,.086),1140,5880,pick(.44,2),.0018)
        if(i%5===0)bubble(data,t,pick(1714,3385),pick(.013,.043),pick(.08,.63))
      }
    }
    if(kind===2){
      for(let i=0;i<48;i++)wash(data,pick(0,length),pick(.06,.5),1600,6930,pick(.35,1.55),.045)
    }
    return shape(data,.1,true)
  }
  function effect(name){
    const [len,rms]={
      step:[.18,.012],stone:[.147,.009],ratchet:[.178,.019],oar:[.66,.026],tea:[.252,.03],china:[.54,.028],glow:[.487,.032],tap:[.48,.051],leap:[.71,.071],splash:[1.13,.073],light:[.81,.052],
      flap:[.84,.068],purr:[2.84,.078],release:[1.87,.064],
      cricket:[1.34,.0082],frog:[.89,.012],wash:[1.78,.024]
    }[name]
    const d=new Float32Array(Math.floor(len*rate))
    const air=(...a)=>wash(d,...a),drop=(...a)=>bubble(d,...a)
    if(name==='step'){
      air(.001,.088,137,780,1,.024)
      air(.015,.147,127,371,.49,.036)
      spray(d,.059,.064,5,.055)
    }else if(name==='stone'){
      air(.002,.095,631,2382,.79,.02)
      air(.017,.121,99,358,.43,.021)
      spray(d,.018,.092,9,.087)
    }else if(name==='ratchet'){
      air(.0,.072,712,2272,.71,.005)
      drop(.011,pick(818,999),.058,.141)
      air(.037,.064,318,1064,.41,.004)
    }else if(name==='tea'){
      air(0,.213,811,4660,.37,.03)
      for(let n=0;n<19;n++)drop(n*.0082,pick(368,1725),pick(.03,.09),pick(.045,.13))
    }else if(name==='china'){
      air(.002,.049,620,4052,.32,.002)
      for(let [hz,amp] of [[807,.23],[1925,.13],[3629,.058],[5470,.03]]){
        let f=tau*hz*pick(.989,1.013)
        for(let i=0;i<d.length;i++){
          const t=i/rate
          d[i]+=amp*min(1,t*762)*sin(f*t)*exp(-t*(13+hz*.002))
        }
      }
    }else if(name==='glow'){
       air(.002,.22,1105,5679,.13,.017)
       drop(.013,pick(950,1390),.25,.071)
       spray(d,.102,.21,6,.048)
    }else if(name==='tap'){
      drop(.002,pick(406,558),.131,.247)
      air(.004,.14,492,2160,.39,.002)
      drop(.045,pick(879,1322),.097,.071)
      spray(d,.084,.187,6,.06)
      air(.02,.42,306,1060,.153,.023)
    }else if(name==='leap'){
      air(0,.265,95,583,2,.025)
      air(.034,.436,638,3980,.55,.033)
      air(.123,.257,830,5890,.39,.028)
      drop(.03,183,.137,.25)
      spray(d,.083,.49,34,.21)
    }else if(name==='oar'){
        air(.004,.49,147,1110,.66,.061,1.44)
        air(.038,.38,654,4352,.28,.109)
        spray(d,.118,.367,17,.083)
        drop(.216,pick(461,721),.12,.106)
      }else if(name==='splash'){
      air(0,.42,90,424,2.84,.008)
      air(.009,.53,252,2328,1.27,.018)
      air(.04,.92,785,4720,.52,.044)
      air(.243,.62,143,1210,.64,.094)
      for(let k=0;k<12;k++)drop(pick(.02,.26),pick(153,535),.158,pick(.06,.21))
      spray(d,.118,.799,72,.27)
      spray(d,.393,.404,17,.16)
    }else if(name==='light'){
      // A wick catches with a dry snap, then a small puff and tiny sparks.
      air(0,.056,1450,5540,.59,.0014)
      air(.011,.127,229,1203,1.07,.009)
      air(.017,.717,248,874,.94,.057)
      air(.033,.42,1090,4100,.18,.051)
      for(let i=0;i<13;i++)air(pick(.069,.459),pick(.006,.024),1380,6400,pick(.06,.28),.001)
    }else if(name==='flap'){
      // Paired downstroke / feather recovery. No repeating loop.
      for(const [t,v] of [[0,1],[.28,.77],[.56,.44]]){
        air(t,.201,100,663,1.73*v,.061,1.32)
        air(t+.025,.167,750,3070,.298*v,.037,1.91,.68)
        air(t+.143,.084,490,1650,.38*v,.018)
      }
    }else if(name==='release'){
      air(0,1.73,86,519,1.43,.38,.64)
      air(.081,1.536,384,1432,.44,.265,1.53,.16)
      air(.096,.8,906,3350,.19,.154,1.48,.24)
      for(let i=0;i<27;i++)air(pick(.01,.86),pick(.014,.138),1562,5390,pick(.025,.176),.004)
    }else if(name==='purr'){
      // Breath alternates with irregular throat pulsation and chest resonance.
      let phase=0,slow=0,rough=0,p=0,q=0
      for(let j=0;j<d.length;j++){
        const t=j/rate,lung=sin(t*3.51+.24)
        phase+=(24.8+lung*1.42+.46*sin(t*11.7)+.23*sin(t*57))/rate
        slow+=(random()*2-1-slow)*.051
        rough+=(random()*2-1-rough)*.24
        const u=phase%1,v=exp(-8.1*u)
        p+=tau*(112.2+9.8*lung+slow*21)/rate
        q+=tau*(171+7*lung+rough*45)/rate
        d[j]=(.17+.83*Math.sqrt(Math.abs(lung)))*min(1,t*7.1,(len-t)*2.78)*
          ((.37+v*2.36)*slow+(.048+v*.11)*rough+(sin(p)*.61+sin(q)*.34+sin(p*2.04)*.16)*v)
      }
    }else if(name==='wash'){
      air(.012,1.53,167,1274,1,.324,.8)
      air(.19,1.26,832,3970,.26,.25,.8)
      air(.53,1.13,309,2031,.46,.17,1.16)
      spray(d,.35,1.02,55,.095)
    }else if(name==='cricket'){
      // Brief stridulation: a narrow noisy band in separated, uneven runs.
      const carrier=pick(3550,4410)
      for(let i=0;i<3;i++){
        const start=pick(.0,.061)+.39*i,span=pick(.152,.273)
        let ph=0,z=0
        for(let j=0;j<span*rate;j++){
          const t=j/rate
          z+=(random()*2-1-z)*.097
          ph+=tau*(carrier+124*z+57*sin(t*71))/rate
          d[Math.floor(start*rate)+j]+=sin(ph)*(.59+z)*Math.pow(.5+.5*sin(t*236+1.3*sin(t*46)),1.7)*sin(Math.PI*t/span)
        }
      }
    }else if(name==='frog'){
      let ph=0,z=0
      for(let j=0;j<d.length;j++){
        const t=j/rate,e=sin(Math.PI*min(1,t/.616))
        z+=(random()*2-1-z)*.07
        ph+=tau*(155+29*e+15*z+6*sin(76*t))/rate
        d[j]=e*e*(.49+.51*sin(t*156+sin(t*18)))*(.23*sin(ph)+.37*sin(ph*2)+.2*sin(ph*3.14)+.5*z)
      }
    }
    return shape(d,rms,false)
  }
  function route(buffer,loop,level,pan,speed){
    const source=ctx.createBufferSource()
    const gain=ctx.createGain()
    source.buffer=buffer
    source.playbackRate.value=speed
    source.loop=loop
    source.connect(gain)
    gain.gain.value=level
    if(ctx.createStereoPanner&&ctx.destination.channelCount!==1){
      const balance=ctx.createStereoPanner()
      balance.pan.value=max(-1,min(1,pan))*.77
      gain.connect(balance);balance.connect(bus)
    }else gain.connect(bus)
    source.start(ctx.currentTime)
    return gain.gain
  }
  let gateLevel=-1
  function level(){
    const value=muted?0:1-shade
    if(ctx&&gateLevel!==value){
      gate.gain.setTargetAtTime(value,ctx.currentTime,.034)
      gateLevel=value
    }
  }
  const background=[[0,5.77,-.27],[1,6.67,.16],[2,4.85,.42],[3,5.173,.03]],prebuilt=[]
  function prepare(){
    if(ctx||typeof AudioBuffer!=='function')return
    try{for(const [i,duration] of background)prebuilt[i]=bed(i,duration)}catch{}
  }
  function enable(){
    if(unavailable)return
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext
      if(!Audio){unavailable=true;return}
      try{ctx=new Audio()}catch{return}
      // This small saturator only catches coincident wave crests. The final
      // mute is after processing so there is no delayed tail when closing.
      bus=ctx.createWaveShaper()
      const curve=new Float32Array(4097)
      for(let i=0;i<curve.length;i++)curve[i]=.866*Math.tanh((i/2048-1)*1.54)
      bus.curve=curve
      gate=ctx.createGain()
      gate.gain.value=0
      bus.connect(gate);gate.connect(ctx.destination)
      for(const [kind,duration,pan] of background){
        layers.push(route(prebuilt[kind]||bed(kind,duration),true,0,pan,1))
      }
      const now=ctx.currentTime
      nextCall=now+1.23;nextWash=now+.31
      level()
    }
    if(ctx.state!=='running')ctx.resume()?.catch(()=>{})
  }
  function play(name,vol,pan,vary=.062){
    // Rotate through a small pool of differently sized droplets; continuously
    // varying the playback rate disentangles overlapping tails.
    const count=({step:4,stone:5,ratchet:2,oar:4,tea:5,glow:3,china:3,tap:4,splash:2,leap:2,wash:3,cricket:2,light:2}[name]||1)
    const pool=clips[name]??={buffers:[],i:0}
    if(!pool.buffers[pool.i])pool.buffers[pool.i]=effect(name)
    route(pool.buffers[pool.i],false,vol,pan,pick(1-vary,1+vary))
    pool.i=(pool.i+1)%count
  }
  let activity=0,lastCue=-10
  function cue(name,pan=0){
    if(!ctx||muted||shade>=.999)return
    const gap={step:.113,stone:.087,ratchet:.061,oar:.367,tea:.114,glow:.22,china:.2,tap:.087,leap:.16,splash:.148,light:.093,flap:.247,purr:1.6,release:.52}[name]
    if(!(gap>0))return
    const now=ctx.currentTime
    if(now-(recent[name]??-10)<gap)return
    recent[name]=now
    // Dense input retains the first transient and lets later drops recede.
    activity*=exp(-(now-lastCue)/.39)
    lastCue=now
    const scale=1/Math.sqrt(1+activity*activity*.55)
    activity+=({tap:.52,light:.6,release:1.5,purr:1.33}[name]||1)
    play(name,scale,pan)
  }
  function step(t,night,wind){
    if(!ctx)return
    const now=ctx.currentTime
    if(now-lastMix<.092)return
    lastMix=now
    dusk=sat(night);breeze=sat(wind)
    const surge=.5+.34*sin(1.61*t+.72*sin(t*.53))+.16*sin(t*2.74)
    const gust=.51+.31*cos(.68*t+sin(t*.43))+.18*sin(t*1.8)
    layers[0].setTargetAtTime(.083+.044*surge+.029*breeze,now,.16)
    layers[1].setTargetAtTime(.034+.147*breeze*(.38+gust),now,.21)
    layers[3].setTargetAtTime(.236*drizzle.value*(.92+.09*surge),now,.16)
    layers[2].setTargetAtTime((.012+.092*breeze*gust)*(1-.27*dusk),now,.18)
    if(muted||shade>.998)return
    if(now>=nextWash){
      play('wash',pick(.64,.99),pick(-.8,.44),.19)
      nextWash=now+pick(1.73,3.83)-.39*breeze
    }
    if(now>=nextCall){
      if(dusk>.15)play(random()>.31?'cricket':'frog',dusk*pick(.52,.85),pick(-1,1),.135)
      nextCall=now+pick(1.61,3.91)+.5*(1-dusk)
    }
  }
  return {prepare,enable,step,cue,
    mute(value){muted=!!value;level();return muted},
    fade(value){shade=sat(value);level()}
  }
}
