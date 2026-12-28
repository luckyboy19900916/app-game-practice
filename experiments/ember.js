// 夜航听灯 · 北岬灯塔。对白、姿态和操作都只用场景的时钟。
function ember(store,reduced=false){
  const PI=Math.PI, sin=Math.sin, cos=Math.cos;
  const unit=t=>clamp(t,0,1);
  function ease(t){t=unit(t);return t*t*(3-2*t);}
  const pulse=(t,a,b,d)=>ease((t-a)/d)*ease((b-t)/d);
  const bell=(x,y)=>Math.exp(-x*x-y*y);
  const gold='#ffdfa3',ivory='#fff4db';
  let w=1338,h=720,small=false,hold,hot,look,woods,stage,keeper;

  // Per-syllable articulation. Columns are jaw excursion, lip spread, rounding,
  // lift of the upper lip and tip of tongue. The transitions overlap consonants.
  const vowels={
    a:[.98,.33,0,.62,.06],e:[.61,.12,.05,.4,.18],i:[.32,.82,0,.67,.42],
    o:[.68,-.08,.82,.22,.11],u:[.36,-.24,1,.05,.10],v:[.28,.14,.72,.10,.41],
    n:[.28,.16,.07,.29,.8],g:[.38,.22,.04,.32,.28],m:[0,0,.09,0,0],
    f:[.12,.42,0,.93,.28],s:[.21,.69,0,.74,.72],h:[.39,.03,.13,.36,.15],
    rest:[0,0,0,0,0]
  };
  // Distinguish the unstressed particle, the call across the water and
  // the reply. Consonants and syllable lengths still share the same clock.
  const accents={
    ge:[.73,.23,.025,.51,.14],zhe:[.39,.06,.12,.19,.3],
    lang:[.965,.39,.025,.54,.08],han:[1,.04,0,.6,.06],
    san:[.86,.50,0,.54,.16],sheng:[.54,.06,.12,.24,.21]
  };
  // In “陪着你” the jaw opens twice under the smile, then the vowel
  // narrows into a stretched /i/. Elsewhere “着” stays unstressed.
  const comfort={
    pei:[.78,.41,.01,.58,.13],
    zhe:[.76,.14,.08,.28,.21],
    ni:[.53,.81,.01,.70,.41]
  };
  function line(question,tag,phrases,finish){
    let text='',t=0;
    const beats=[],cues=[],rounded=[],keys=[[0,vowels.rest]];
    for(const [part,sounds,smile,brow,yaw,roll,action] of phrases){
      cues.push({t,smile,brow,yaw,roll,action});
      const syllables=sounds.split(' ');
      for(const char of part){
        text+=char;
        beats.push({t,char});
        if('，。！？'.includes(char)){
          const length=char==='，'?.26:.42;
          keys.push([t+.085,vowels.rest],[t+length-.06,vowels.rest]);
          t+=length;
          continue;
        }
        const word=syllables.shift();
        const onset=word.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcswy])/g)?.[0]||'';
        const final=word.slice(onset.length);
        const first=/[bpm]/.test(onset)?'m':onset==='f'?'f':/^[zcsjqx]/.test(onset)?'s':
          /[dtnl]/.test(onset)?'n':onset==='w'?'u':onset==='y'?'i':'h';
        const vowel=final.includes('a')?'a':final.includes('o')?'o':final.includes('e')?'e':
          final.includes('v')?'v':final.includes('u')&&final!=='ui'?'u':'i';
        const tail=final.at(-1),end=vowels[tail]||vowels[vowel];
        const d=(.206+.012*(word.length-2)+.014*sin(text.length*2.7))*(syllables.length?1:1.26);
        const warm=action==='comfort'&&comfort[word];
        if(word==='wo'||word==='wu')rounded.push(t);
        const onsetShape=warm&&word==='ni'?[.13,.37,.045,.18,.81]:vowels[first];
        keys.push([t+.014,onsetShape]);
        if(first==='m')keys.push([t+.050,vowels.m]);
        keys.push([t+d*.52,warm||accents[word]||vowels[vowel]]);
        // A nasal ending keeps the jaw partly open until the next syllable.
        if(tail==='n'||tail==='g'||tail==='i'||tail==='u')keys.push([t+d*.83,end]);
        t+=d;
      }
    }
    // Break before speaking, so the second row never displaces the first.
    let split=0;
    for(let i=1;i<text.length;i++){
      if('，。！？'.includes(text[i-1])&&Math.abs(2*i-text.length)<Math.abs(2*split-text.length))split=i;
    }
    return {question,tag,text,beats,cues,keys,rounded,duration:t,finish,split};
  }

  // A finished answer unlocks a follow-up in that thread. An interrupted line
  // has no effect on either branch until the listener explicitly resumes it.
  const stories=[
    [
      line('在等谁？','小船',[
        ['等一艘蓝色的小船。','deng yi sou lan se de xiao chuan',.22,.55,-.2,.12],
        ['她一靠岸，','ta yi kao an',.52,.25,.07,-.18],
        ['就会隔着浪，','jiu hui ge zhe lang',.19,.14,-.38,-.3,'wave'],
        ['喊我三声。','han wo san sheng',.19,.57,.015,-.09,'call']
      ],{pause:0,until:.72,look:0,down:0,yaw:0,pitch:.024,roll:-.009,smile:.38,inhale:.67}),
      line('她是谁？','女儿',[
        ['我女儿。','wo nv er',.22,.36,.01,-.035,'nod'],
        ['我出海时，','wo chu hai shi',.32,.24,-.67,-.21],
        ['她数着浪花，','ta shu zhe lang hua',.5,.65,.31,.52],
        ['等我回家。','deng wo hui jia',.24,.08,.28,.46]
      ],{pause:-1.45,until:.012,look:.221,down:.304,yaw:.182,pitch:.109,roll:.034,drop:2.55,smile:.26}),
      line('回来了吗？','归航',[
        ['你看，','ni kan',.53,.61,-.77,-.32],
        ['那三下短闪！','na san xia duan shan',.83,.63,-.44,-.16],
        ['是她在说，','shi ta zai shuo',.62,.35,.02,.57],
        ['爸，','ba',.93,.62,.27,.54],
        ['我回来啦。','wo hui lai la',1,.47,.03,.11]
      ],{pause:.16,until:.71,look:.01,down:0,yaw:.016,pitch:.061,roll:.026,smile:.61})
    ],
    [
      line('灯会灭吗？','灯火',[
        ['会呀。','hui ya',.58,.68,.02,.23],
        ['等太阳出来，','deng tai yang chu lai',.28,.33,-.37,-.19],
        ['我就把灯熄了。','wo jiu ba deng xi le',.54,.59,.01,.05],
        ['可今夜，','ke jin ye',.13,.53,.04,-.09],
        ['让它陪着你。','rang ta pei zhe ni',.55,.13,.18,.72,'comfort']
      ],{pause:0,until:1.39,look:.326,down:.144,yaw:.39,pitch:.035,roll:.046,smile:.36,nod:.074}),
      line('雾太大呢？','海雾',[
        ['看那层雾，','kan na ceng wu',.07,.42,-.75,-.33],
        ['亮一下，','liang yi xia',.46,.74,-.85,-.20,'signal'],
        ['暗一下。','an yi xia',.22,.27,-.88,-.14,'dim'],
        ['是光绕了个弯，','shi guang rao le ge wan',.46,.52,-.84,-.23],
        ['来找你。','lai zhao ni',.16,.65,-.97,-.19]
      ],{pause:-1.4,until:.62,eyeReturn:.13,look:-.345,down:-.044,yaw:-.297,pitch:-.023,roll:-.041,smile:.17}),
      line('一起等吗？','等船',[
        ['好。','hao',.92,.79,.21,.61],
        ['你坐这儿，','ni zuo zhe er',.55,.53,.63,.18],
        ['挨着我。','ai zhe wo',.76,.11,.09,.52],
        ['我们一起，','wo men yi qi',.62,.37,-.59,-.34],
        ['看第一艘船进港。','kan di yi sou chuan jin gang',.4,.15,-.30,-.23]
      ],{pause:.08,until:2.26,look:-.265,down:-.055,yaw:-.286,pitch:-.039,roll:-.035,smile:.33})
    ]
  ];
  const rates=[1,.72,1.3],rateKeys=['normal','slow','fast'];
  const pose={open:0,jaw:0,spread:0,round:0,lift:0,tongue:0,smile:.09,cheek:.09,brow:0,
    yaw:0,neck:0,root:0,shoulder:0,drape:0,drop:0,pitch:0,roll:0,
    eyeX:0,eyeY:0,leftLid:0,rightLid:0,breath:0,inhale:0,fire:1,
    beam:0,sweep:0,emphasis:0,press:0,pucker:0,lidSmile:.09};
  const s={mode:'listen',time:0,age:0,since:0,rate:0,direct:false,step:[0,0],topic:-1,
    cursor:0,caption:'',entered:0,span:0,turns:0,pose};
  // A bookmark belongs to its column. The transient closing gesture can
  // finish, be interrupted, or be replaced without affecting either clock.
  const saved=[null,null];
  let speech,cut,returnLook,turnFrom,resumeAt=0,resumeSpan=0,guided=false,hintUntil=0,speedUntil=0,changedAt=-1,compact=0;
  const ratesVisible=()=>s.age<speedUntil||rateKeys.includes(hold?.id);
  const nextRate=()=>(s.rate+1)%rates.length;
  function gazeStatus(){
    const age=returnLook?s.age-returnLook.at:Infinity;
    if(look||age<.075)return '视线跟随';
    if(age<.62)return '视线回正';
    return s.direct?'保持对视':'自然视线';
  }

  function status(){
    if(resumeAt&&(s.mode==='cue'||(s.mode==='speak'&&s.since<.95)))return '正在续说';
    return s.mode==='speak'?'正在回答':s.mode==='cue'?'正在回应':s.mode==='cut'?'已打断':
      s.mode==='end'?'正在告别':s.mode==='off'?'已结束':'选一句问他';
  }
  function options(){
    if(s.mode==='off')return ['开始对话'];
    return stories.map((thread,i)=>s.topic===i?(s.mode==='cut'?'接着说':'打断'):
      saved[i]?'续说·'+thread[s.step[i]].tag:thread[s.step[i]].question);
  }
  function change(mode){
    turnFrom=mode==='cue'&&s.mode==='listen'&&s.turns&&!resumeAt&&!look&&!returnLook?{...pose}:null;
    s.mode=mode;s.since=0;
  }
  function stop(){
    if(s.topic>=0&&s.entered)saved[s.topic]={cursor:s.cursor,entered:s.entered,span:s.span};
    cut={...pose,time:0};
    look=null;returnLook=null;
    change('cut');
  }
  function choose(action){
    if(action==='rates'){
      speedUntil=ratesVisible()?0:Infinity;
      return;
    }
    const level=rateKeys.indexOf(action);
    if(action==='speed'||level>=0){
      s.rate=level>=0?level:nextRate();
      changedAt=s.age;
      speedUntil=level>=0?s.age+.58:0;
      return;
    }
    speedUntil=0;
    if(action==='eyes'){
      s.direct=!s.direct;look=null;returnLook=null;turnFrom=null;hintUntil=s.age+2.7;
      return;
    }
    if(s.mode==='end')return;
    if(s.mode==='off'){
      if(action==='start'){
        s.time=0;s.topic=-1;s.cursor=0;s.entered=0;s.turns=0;s.step=[0,0];
        change('listen');
      }
      return;
    }
    const speaking=s.mode==='speak'||s.mode==='cue';
    if(action==='end'){
      stop();saved.fill(null);resumeAt=0;s.topic=-1;s.cursor=0;s.entered=0;s.span=0;s.caption='';speech=null;
      change('end');return;
    }
    if(action==='interrupt'){if(speaking)stop();return;}
    const same=s.topic===action;
    if(speaking){
      stop();
      if(same)return;
    }
    const resume=saved[action];
    saved[action]=null;
    s.topic=action;speech=stories[action][s.step[action]];
    s.cursor=resume?.cursor??0;s.entered=resume?.entered??0;
    resumeAt=s.entered;resumeSpan=s.span=resume?.span??0;
    s.caption=speech.text.slice(0,s.entered);
    change('cue');
  }
  function playSyllable(weight=1,at=s.cursor){
    const keys=speech.keys;
    let j=0;
    while(j+2<keys.length&&keys[j+1][0]<at)j++;
    const [a,from]=keys[j],[b,to]=keys[j+1],u=ease((at-a)/(b-a));
    pose.open=weight*mix(from[0],to[0],u);pose.spread=weight*mix(from[1],to[1],u);
    pose.lift=weight*mix(from[3],to[3],u);
    pose.tongue=weight*mix(from[4],to[4],u);
    // The lips start gathering for “我” and “雾” during the preceding
    // syllable. Keep the consonant seal and the original jaw timing.
    let round=mix(from[2],to[2],u);
    for(const start of speech.rounded){
      const t=at-start;
      round=mix(round,ease((t+.14)/.208),pulse(t,-.14,.093,.044));
    }
    pose.round=weight*round;
  }
  // A blink takes 85 ms to close, dwells briefly, then opens more slowly.
  // It runs on its own clock even when the remaining dialogue is slowed down.
  function blink(t){
    t%=26;
    for(const at of [1.804,5.183,8.953,12.148,15.475,17.462,22.047,24.38]){
      if(t>=at-.085&&t<at+.163)return ease((t-at+.085)/.085)*ease((at+.163-t)/.13);
    }
    return 0;
  }
  function tick(dt){
    s.age+=dt;s.since+=dt;
    if(s.mode!=='off'&&s.mode!=='end')s.time+=dt;
    compact=unit(compact+dt*(speech?5:-1/.68));
    if(s.mode==='end'&&s.since>=.68)change('off');
    if(s.mode==='cue'&&s.since>=.36){
      const late=s.since-.36;
      change('speak');s.since=late;
    }
    const forming=s.mode==='cue'&&resumeAt>0;
    if(s.mode==='speak'){
      s.cursor=Math.min(speech.duration,s.cursor+Math.min(s.since,dt)*rates[s.rate]);
      playSyllable();
      const {beats,split}=speech,at=s.cursor+.022;
      while(s.entered<beats.length&&beats[s.entered].t<=at)s.entered++;
      s.caption=speech.text.slice(0,s.entered);
      // Centre a short answer under the mouth. Reserve the next letter
      // gradually between beats, then lock the row at its planned break.
      s.span=split;
      if(s.entered<split){
        const from=beats[s.entered-1].t,to=beats[s.entered].t;
        s.span=s.entered+(at-from)/(to-from);
      }
      if(resumeAt&&resumeAt<split){
        // The first new letter lands exactly on the waiting underline.
        const start=beats[resumeAt].t+.082;
        const glide=ease((at-start)/Math.min(.22,beats[resumeAt+1].t-start));
        s.span=mix(Math.max(resumeSpan,resumeAt),s.span,glide);
      }
      if(s.cursor>=speech.duration){
        s.step[s.topic]=(s.step[s.topic]+1)%stories[s.topic].length;
        s.turns++;s.topic=-1;
        change('listen');
      }
    }else if(forming){
      // Form the interrupted vowel again without consuming the next letter.
      playSyllable(ease((s.since-.185)/.175));
      // Stopping again on the newly underlined letter can interrupt the
      // glide itself. Settle that missing space during the next intake.
      if(resumeSpan<resumeAt&&resumeAt<=speech.split){
        s.span=mix(resumeSpan,resumeAt,ease((s.since-.04)/.28));
      }
    }else if(s.mode==='cue'){
      playSyllable(1,s.since-.36);
    }else if(s.mode==='listen'&&s.since>=1.55)s.caption='';
    const talking=s.mode==='speak',t=s.age,k=reduced?.28:1;
    const finish=speech?.finish;
    const p=pose;
    let yaw=0,roll=0,pitch=0,glance=0,lowerGaze=0,smile=.1,brow=.02,drop=0,inhale=0;
    let beam=0,emphasis=0;
    if(talking||forming){
      let cue=speech.cues[0];
      for(const next of speech.cues)if(s.cursor>=next.t)cue=next;
      smile=cue.smile;brow=cue.brow;
      yaw=cue.yaw*.29;roll=cue.roll*.17;
      const beat=s.cursor-cue.t,left=speech.duration-s.cursor;
      if(smile>.64)smile*=.78+.22*ease(beat/.56);
      pitch=.051*pulse(beat,.035,.61,.27)-.026*pulse(beat,.57,1.2,.33);
      glance=cue.yaw*.37;
      if(cue.action==='wave'){
        smile+=.24*pulse(beat,.12,.86,.27);
        emphasis=pulse(beat,.76,1.28,.18);
        brow+=.27*emphasis;
      }else if(cue.action==='call'){
        // A wide, low “喊” precedes the smile on “三声”.
        emphasis=1-ease((beat-.15)/.17);
        smile+=.53*ease((beat-.21)/.35)-.24*ease((beat-.57)/.32);
      }else if(cue.action==='comfort'){
        // Raise the brow on “让它”, tilt into “陪”, then lift the
        // corners on “你”. The smile settles after the lips meet.
        brow+=.53*pulse(beat,.035,.92,.35);
        roll*=.24+.87*ease((beat-.32)/.51)-.11*ease((beat-1.10)/.32);
        smile+=.16*ease(beat/.42)+.26*ease((beat-.55)/.51)-.13*ease((beat-1.20)/.32);
      }else if(cue.action==='nod'){
        // Hold the listener's gaze and nod once on “女儿”.
        const nod=pulse(beat,.14,.94,.33);
        pitch=.106*nod-.014;drop=2.7*nod;
        brow+=.24*pulse(beat,-.08,.56,.27);
        smile+=.22*ease((beat-.50)/.35);
        inhale=.23*nod;
      }else if(cue.action==='signal'){
        beam=ease(beat/.32);
        p.sweep=ease(beat/1.05);
        pitch=-.045*beam;lowerGaze=-.044*beam;
      }else if(cue.action==='dim'){
        beam=1-ease(beat/.28);
        p.sweep=1;
        pitch=.031-.076*beam;lowerGaze=-.044*beam;
      }
      // Lift the chin on “三声”. Save the broad, tilted smile for “陪着你”.
      if(finish.inhale)pitch-=.056*pulse(left,.05,.97,.33);
      // A negative pause brings the reaction into the last phrase. Look
      // down remembering home, or follow the beam out into the fog.
      if(-left>finish.pause){
        const at=-left-finish.pause,eyes=ease(at/.215),turn=ease((at-.117)/.54);
        glance=mix(glance,finish.look,eyes);lowerGaze=finish.down*eyes;
        yaw=mix(yaw,finish.yaw,turn);roll=mix(roll,finish.roll,turn);
        pitch=mix(pitch,finish.pitch,turn);drop=(finish.drop||0)*turn;
        const back=ease(((finish.eyeReturn??finish.until)+left)/.25);
        glance*=back;lowerGaze*=back;
      }
      if(forming){
        // Find the listener first. Only the second half of this unscaled
        // pause prepares the interrupted vowel, with the subtitle frozen.
        const ready=ease((s.since-.14)/.18);
        yaw*=ready;roll*=ready;drop*=ready;
        pitch=mix(-.037,pitch,ready);
        lowerGaze=mix(-.094,lowerGaze,ready);
        smile=mix(.14,smile,ease((s.since-.076)/.24));
        brow+=.24*(1-ready);
      }
    }else if(s.mode==='cue'){
      pitch=.059*sin(s.since/.36*PI);brow=.54;
    }else if(s.mode==='listen'&&s.turns>0){
      // The completed line owns the reaction, even after its follow-up
      // unlocks. Eyes arrive before the head and return to the listener first.
      const eyes=ease((s.since-finish.pause)/.103)*ease(((finish.eyeReturn??finish.until)-s.since)/.204);
      const turn=pulse(s.since,finish.pause+.108,finish.until+.39,.39);
      glance=finish.look*eyes;lowerGaze=finish.down*eyes;
      yaw=finish.yaw*turn;roll=finish.roll*turn;pitch=finish.pitch*turn;
      drop=(finish.drop||0)*turn;
      smile+=finish.smile*pulse(s.since,-.6,finish.until+.32,.54);
      if(finish.nod){
        // While listening for the beacon the eyes fall, then the chin.
        // The small translation is along the neck, independent of the jaw.
        roll=mix(.122,roll,ease((s.since-.106)/.374));
        lowerGaze*=ease((s.since-.434)/.198);
        const nod=pulse(s.since,.515,finish.until+.192,.31);
        pitch+=finish.nod*nod;drop=6.9*nod;
        smile-=.128*nod;
      }
      if(finish.inhale)inhale=finish.inhale*pulse(s.since,0,.81,.37);
    }else if(s.mode==='end'||s.mode==='off'){
      pitch=.09*pulse(s.since,0,.67,.32)*(s.mode==='end'?1:0);smile=.36;
    }
    if(!talking&&s.mode!=='cue'){
      const idle=s.since%14.6;
      glance-=.184*pulse(idle,4.21,6.1,.26);
      yaw-=.114*pulse(idle,4.36,6.34,.66);
      roll-=.062*pulse(idle,4.32,6.72,.69);
      brow+=.21*pulse(idle,8.87,10.36,.41);
    }
    p.inhale=mix(p.inhale,inhale,1-Math.exp(-dt*12));
    p.beam=mix(p.beam,beam*k,1-Math.exp(-dt*13));
    if(!beam&&p.beam<.001)p.beam=0;
    p.emphasis=mix(p.emphasis,emphasis,1-Math.exp(-dt*22));
    p.breath=(sin(1.38*t+.27*sin(t*.71))+.1*sin(t*2.76)+p.inhale)*k;
    p.fire=1+k*(.062*sin(t*2.83)+.044*sin(t*7.38+.9*sin(t*1.35))+.021*sin(t*11.01));
    p.leftLid=blink(t);p.rightLid=blink(t-.008);
    const micro=(sin(2.35*t)+.46*sin(4.02*t+.9))*.005;
    yaw+=micro+.009*sin(t*.86);
    pitch+=.008*p.breath+.007*sin(t*2.63);
    roll+=.008*sin(t*1.63+.8);
    if(s.direct){yaw*=.18;pitch*=.48;drop=glance=lowerGaze=0;}
    if(returnLook&&t-returnLook.at>=1.04)returnLook=null;
    const aim=look||returnLook;
    let eyeX=glance*k-p.yaw*.61,eyeY=-p.pitch*.56+(lowerGaze-.039*pulse(t%7.25,2.06,2.84,.18))*k;
    if(aim){
      // Hand gaze back before the skull. While the head is still catching
      // up, compensate against its destination to avoid a counter-glance.
      const age=look?0:t-returnLook.at;
      const eyes=ease((age-.075)/.48),head=ease((age-.204)/.58);
      const settle=ease((age-.77)/.27);
      eyeX=mix(aim.x*.445*k-p.yaw*.61,mix((glance-.61*yaw)*k,eyeX,settle),eyes);
      eyeY=mix(aim.y*.124*k,mix((lowerGaze-.56*pitch)*k,eyeY,settle),eyes);
      yaw=mix(aim.x*.4,yaw,head);pitch=mix(aim.y*.093,pitch,head);
      roll=mix(-aim.x*.084,roll,head);drop*=head;
      smile=Math.max(smile,.33*(1-head));brow+=.2*(1-eyes);
    }
    eyeX=clamp(eyeX+micro*k,-.295,.295);
    if(cut){
      cut.time+=dt;
      const lips=1-ease(cut.time/.148);
      if(lips>0||(!talking&&s.mode!=='cue')){
        p.open=cut.open*lips;p.spread=cut.spread*lips;p.round=cut.round*lips;
        p.lift=cut.lift*lips;p.tongue=cut.tongue*lips;
      }
      // Reaching for the face or resuming immediately supersedes the
      // resting pose, but the mouth still gets time to close.
      if(aim||forming)cut.release=true;
    }
    if(cut&&!cut.release&&cut.time<.36){
      const head=1-ease(cut.time/.36),eyes=1-ease(cut.time/.16);
      p.smile=mix(.11,cut.smile,head);
      p.yaw=cut.yaw*head;p.pitch=cut.pitch*head+.021*k*sin(PI*head);p.roll=cut.roll*head;
      p.eyeX=cut.eyeX*eyes-p.yaw*.64*(1-eyes);p.eyeY=cut.eyeY*eyes;
      p.drop=cut.drop*head;
    }else if(turnFrom){
      // When the listener follows up mid-glance, the eyes lead the
      // returning head. Ease from its real angle, including neck flexion.
      const turn=ease((s.since-.026)/.334),eyes=ease(s.since/.15);
      p.yaw=mix(turnFrom.yaw,yaw*k,turn);p.pitch=mix(turnFrom.pitch,pitch*k,turn);
      p.roll=mix(turnFrom.roll,roll*k,turn);p.drop=mix(turnFrom.drop,drop*k,turn);
      p.eyeX=mix(turnFrom.eyeX,micro*k-.12*p.yaw,eyes);
      p.eyeY=mix(turnFrom.eyeY,eyeY,eyes);
      p.smile=mix(turnFrom.smile,smile,ease(s.since/.34));
    }else{
      const orient=1-Math.exp(-dt*(forming?14:s.mode==='listen'?10:6.7)),gaze=1-Math.exp(-dt*23);
      p.yaw=mix(p.yaw,yaw*k,orient);p.pitch=mix(p.pitch,pitch*k,orient);
      p.drop=mix(p.drop,drop*k,orient);
      p.roll=mix(p.roll,roll*k,1-Math.exp(-dt*5.2));
      p.eyeX=mix(p.eyeX,eyeX,gaze);p.eyeY=mix(p.eyeY,eyeY,gaze);
      p.smile=mix(p.smile,smile,1-Math.exp(-dt*7));
    }
    p.jaw=mix(p.jaw,p.open,1-Math.exp(-dt*28));
    p.pucker=mix(p.pucker,p.round,1-Math.exp(-dt*(p.round>p.pucker?25:14)));
    const strain=p.jaw*(1-p.round);
    p.press=mix(p.press,strain,1-Math.exp(-dt*(strain>p.press?24:12)));
    // The neck follows the skull. The cheek takes longer to release than
    // the lip corner, so its lower-lid crease lingers after the last word.
    p.neck=mix(p.neck,.68*p.yaw,1-Math.exp(-dt*12.2));
    p.root=mix(p.root,.54*p.neck,1-Math.exp(-dt*10.4));
    const reach=.47+.16*ease((Math.abs(p.root)-.04)/.085);
    p.shoulder=mix(p.shoulder,reach*p.root,1-Math.exp(-dt*9.1));
    p.drape=mix(p.drape,p.shoulder,1-Math.exp(-dt*8.6));
    if(cut&&!cut.release){
      const tidy=1-ease((cut.time-.16)/.34);
      p.root=cut.root*tidy;p.shoulder=cut.shoulder*tidy;
      p.drape=cut.drape*(1-ease((cut.time-.23)/.29));
    }
    if(cut?.time>=.52)cut=null;
    p.cheek=mix(p.cheek,p.smile,1-Math.exp(-dt*(p.smile>p.cheek?11.8:4.7)));
    p.lidSmile=mix(p.lidSmile,p.cheek,1-Math.exp(-dt*(p.cheek>p.lidSmile?18:8)));
    p.brow=mix(p.brow,brow,1-Math.exp(-dt*9.5));
    return true;
  }

  function buildKeeper(art){
    const T=THREE;
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,5000);
    camera.position.z=2200;
    const head=new T.Group(),torso=new T.Group();
    scene.add(head,torso);
    const portrait=new T.Texture(art);
    portrait.colorSpace=T.SRGBColorSpace;portrait.needsUpdate=true;
    const warm=new T.DirectionalLight(0xffc28b,1.58);
    warm.position.set(-4,1.1,3.8);
    const rim=new T.DirectionalLight(0x9feaff,1.19);
    rim.position.set(5,2,-1);
    const fill=new T.HemisphereLight(0xfff5e9,0xc3b3af,2.61);
    const high=new T.DirectionalLight(0xffeed9,.56);
    high.position.set(0,4,2);
    scene.add(warm,rim,fill,high);

    function mesh(group,geometry,material){
      const shape=new T.Mesh(geometry,material);
      group.add(shape);return shape;
    }
    function surface(group,points,indices,material,uv,colors){
      const g=new T.BufferGeometry();
      g.setIndex(indices);
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.computeVertexNormals();
      return mesh(group,g,material);
    }
    function shell(shine){
      return new T.MeshPhongMaterial({map:portrait,vertexColors:true,alphaTest:.27,
        specular:shine,shininess:22,side:T.DoubleSide});
    }
    // Measurements are in the keeper's own portrait coordinates. Y runs down
    // the texture. The transverse axis of the head runs between the ears.
    const jawEdge=[[302,659],[317,665],[329,699],[342,724],[356,748],[374,764],
      [407,782],[438,804],[476,825],[506,837],[542,842],[583,842],[615,838],
      [643,829],[678,810],[712,783],[742,760],[762,741],[775,718],[788,677],[805,658]];
    const lips=[[471,689],[491,689.5],[510,688],[532,684.7],[545,684.4],[568,686.5],
      [582,685.1],[601,682.9],[615,683.8],[638,686.4],[653,686],[661,687]];
    const lids=[
      [[402,439,439],[411,433,439],[420,427,442],[432,421,445],[447,417,448],
        [460,416,448],[472,418,447.4],[484,422,445],[494,429,443],[502,439,443],[507,444,444]],
      [[627,444,444],[633,438,443],[643,427,444],[655,420,446],[668,416,448],
        [679,416,448.5],[695,419,446],[709,425,443],[720,432,440],[728,439,439]]
    ];
    function contour(table,x,col=1){
      let j=0;
      while(j+2<table.length&&x>table[j+1][0])j++;
      const a=table[j],b=table[j+1];
      return mix(a[col],b[col],unit((x-a[0])/(b[0]-a[0])));
    }
    function relief(x,y){
      const a=x-562,u=Math.abs(a),v=(y-445)/464;
      let z=232*Math.sqrt(Math.max(.102,1-.70*(a/282)**2-.65*v*v));
      z-=58*ease((y-577)/242)*ease((u-111)/139);
      z+=17*bell((u-138)/88,(y-531)/73);   // cheekbones
      z+=9*bell((u-109)/94,(y-375)/30)-14*bell((u-108)/69,(y-439)/42);
      z+=33*bell((x-565)/29,(y-503)/97);    // bridge, tip and wings of the nose
      z+=51*bell((x-566)/47,(y-555)/39)+21*bell((u-45)/20,(y-578)/24);
      z-=13*bell((u-34)/12,(y-587)/8)+9*bell(a/43,(y-610)/12);
      z+=10*bell(a/82,(y-652)/53)-4*bell(a/10,(y-639)/22);
      z+=13*bell(a/69,(y-673)/14)+19*bell(a/63,(y-703)/13);
      z+=30*bell(a/100,(y-781)/46)-6*bell(a/66,(y-730)/11);
      z-=20*ease((y-804)/40);
      z+=24*bell((x-440)/131,(y-178)/109)+13*bell((x-696)/121,(y-120)/71);
      // The band drops behind the temple. At ear height the leather pad
      // has an elliptical section and the brass cap curves back to its axle.
      // A turning cheek can occlude both, entirely through the depth test.
      const d=Math.abs(x-556)+.154*(y-540);
      const radius=Math.sqrt(Math.max(.12,1-((y-537)/119)**2));
      const cap=Math.sqrt(Math.max(0,1-(Math.max(0,d-307)/49)**2));
      const cup=-97+radius*(128*cap-13*bell((d-271)/9,0)-9*ease((d-300)/13));
      z=mix(z,-42,ease((u-166)/175)*(1-ease((y-355)/139)));
      z=mix(z,cup,ease((d-223)/54)*pulse(y,316,704,104));
      return z;
    }
    const points=[],indices=[],fringe=[],uv=[],colors=[],skin=[],xs=[],upperLip=[],lowerLip=[],jawShadow=[],corners=[],brass=[];
    for(let i=171;i<951;){
      xs.push(i);i+=i<300||i>=820?8:i<385||i>=745?6:3;
    }
    for(const table of [...lids,lips,jawEdge])for(const [x] of table)if(!xs.includes(x))xs.push(x);
    xs.sort((a,b)=>a-b);
    const globes=[455.5,673.3];
    let prev;
    for(const x of xs){
      const side=x<564?-1:1,eye=side<0?0:1,dx=x-globes[eye];
      const upper=contour(lids[eye],x),lower=contour(lids[eye],x,2),gap=lower-upper;
      const seam=contour(lips,x),edge=contour(jawEdge,x);
      const scale=Math.min(1,(edge-620)/125);
      const row=[],u=x-566,abs=Math.abs(u),m=abs/95;
      function vertex(y,part){
        const lid=part==='upper'||part==='lower',above=part==='upper';
        const nearEye=Math.abs(dx)<68&&Math.abs(y-432)<68;
        const lip=part==='lip'||part==='chin',chin=part==='chin';
        const v=y-seam;
        if(y>730)y=mix(620+110*scale,edge,(y-730)/112);
        else if(y>620)y=620+(y-620)*scale;
        const underside=ease((y-edge+39)/39)*(1-ease((abs-144)/82));
        let z=relief(x,y)-17*underside;
        const socket=nearEye?(1-ease((Math.abs(dx)-48)/19))*(1-ease((Math.abs(y-432)-18)/34)):0;
        if(socket){
          const ballZ=145+Math.sqrt(Math.max(0,66*66-dx*dx-(y-432)**2));
          z=mix(z,ballZ+2.3,socket);
          z=Math.max(z,ballZ+1.66);
        }
        const idx=points.length/3,px=x-560,py=500-y;
        points.push(px,py,z);row.push(idx);
        uv.push(x/1122,1-y/1402);
        // Keep the photographic detail, deepen the far side and the socket rim.
        const tone=1-.12*ease((x-585)/217)-.16*ease((245-y)/222)-.38*underside;
        colors.push(tone,tone,tone*.99);
        if(x<310&&y>306&&y<678){
          const rim=bell((x-246)/51,(y-505)/154);
          brass.push({idx,tone,rim,y:y+.23*(x-246)});
        }
        if(y<288||x<310||x>810)return;
        const lidMask=lid&&gap>0?(above?ease((y-387)/(upper-390)):ease((483-y)/(480-lower))):0;
        const squint=lidMask*gap*(above?.086:-.207);
        const blinkDist=(above?.822:-.178)*gap*lidMask;
        const track=(above?.78:.32)*gap*lidMask;
        const brow=bell((Math.abs(x-564)-109)/78,(y-369)/33)*(1-ease((y-384)/27));
        const cheek=bell((abs-135)/68,(y-531)/77);
        const closedCheek=lid?bell((abs-135)/68,(y+blinkDist-531)/77):cheek;
        const underEye=y-469+.095*(abs-117);
        const crease=y>451?bell((abs-133)/55,0)*
          (4.1*bell((underEye+7)/7,0)-3.4*bell(underEye/5,0)):0;
        const outer=bell((abs-179)/32,(y-448)/32)*ease((abs-160)/21);
        const ray=y-446-.32*(abs-163);
        const fan=outer*(3.45*bell((ray+6)/6,0)-3.6*bell(ray/5.4,0));
        const wing=bell((abs-51)/26,(y-575)/32)*ease(abs/30);
        const fold=bell((abs-103)/45,(y-634)/77);
        // A soft cheek pad sits just outside the fold running from the
        // nose wing to the corner of the mouth. Both lips share this field.
        const pad=bell((abs-137)/53,(y-625)/72)*ease((y-490)/92);
        const ridge=abs-69-57*sin(unit((y-573)/116)*PI/2);
        const furrow=bell((y-632)/74,0)*(4*bell((ridge-17)/24,0)-6*bell(ridge/11,0));
        const local=lip?1-ease((abs-79)/83):0;
        const lipside=local*(1-ease((Math.abs(v)-8)/(chin?89:57)));
        const aperture=Math.max(0,1-m*m)**.78;
        const corner=bell((abs-91)/54,(y-687)/47);
        // Both sides of the cheek MUST have the same continuous hinge field.
        // Only inside the lip corners do the upper and lower boundaries split.
        const hinge=ease((y-604)/179)*(1-ease((abs-172)/68));
        const jaw=mix(hinge,chin?1:0,aperture*(1-ease(Math.abs(v)/67)));
        const chinPad=ease((y-699)/91)*(1-ease((abs-152)/73));
        const jawSide=bell((abs-164)/69,(y-704)/83)*ease(abs/92)*(1-ease((abs-189)/54));
        if(lip&&abs>48&&abs<143&&Math.abs(v)<15){
          const shade=ease((abs-48)/25)*bell((abs-85)/31,v/6.7);
          corners.push({idx,tone,shade});
        }
        skin.push({idx:idx*3,px,py,z,side,dx,socket,squint,blinkDist,track,brow,
          cheek,closedCheek,crease,outer,fan,wing,fold,pad,furrow,corner,jaw,hinge,
          chinPad,jawSide,seal:(abs-57)/32,call:ease((abs-47)/38),inertia:ease((y-691)/57),
          stretch:u*lipside,purse:lipside*aperture,
          rise:lip&&!chin?lipside*aperture:0,
          drop:chin?lipside*aperture:0});
      }
      for(let y=0;y<330;y+=12)vertex(y);
      for(let y=336;y<=392;y+=7)vertex(y);
      for(const d of [16,9,5,2,0])vertex(upper-d,'upper');
      const socketRow=row.length-1;
      if(gap)vertex(lower,'lower');else row.push(row.at(-1));
      for(const d of [2,5,9,15,23,32])vertex(lower+d,'lower');
      for(let y=486;y<=620;y+=5)vertex(y);
      for(const d of [56,48,40,34,29,25,21,17,13,10,7,5,3,1.4,0])vertex(seam-d,'lip');
      const lipRow=row.length-1;
      if(x>=471&&x<=661)upperLip.push(3*row[lipRow]);
      if(x>471&&x<661)vertex(seam,'chin');else row.push(row.at(-1));
      if(x>=471&&x<=661)lowerLip.push(3*row[lipRow+1]);
      for(const d of [1.4,3,5,7,10,13,16,20,24,29,35,41])vertex(seam+d,'chin');
      for(let y=733;y<842;y+=6)vertex(y,'chin');
      vertex(842,'chin');
      if(jawEdge.some(a=>a[0]===x))jawShadow.push([0,0,3*row.at(-1)]);
      if(prev)for(let r=0;r+1<row.length;r++){
        if(r===socketRow||r===lipRow)continue;
        const batch=r<21?fringe:indices;
        batch.push(prev[r],prev[r+1],row[r],prev[r+1],row[r+1],row[r]);
      }
      prev=row;
    }
    // Keep subpixel silver strands translucent above the brow. The skin,
    // lips and brass below still write a solid edge to the depth buffer.
    const hair=shell(0x171612);
    hair.alphaTest=.055;hair.transparent=true;hair.forceSinglePass=true;
    const face=surface(head,points,indices.concat(fringe),[shell(0x191310),hair],uv,colors);
    face.geometry.addGroup(0,indices.length,0);
    face.geometry.addGroup(indices.length,fringe.length,1);
    const deform=face.geometry.getAttribute('position');
    deform.setUsage(T.DynamicDrawUsage);
    const skinColor=face.geometry.getAttribute('color').setUsage(T.DynamicDrawUsage);
    const normals=face.geometry.getAttribute('normal').setUsage(T.DynamicDrawUsage);
    // Accumulate area-weighted normals in the two existing mesh buffers.
    function updateNormals(v,triangles,attribute){
      const n=attribute.array;
      n.fill(0);
      for(let i=0;i<triangles.length;i+=3){
        const a=3*triangles[i],b=3*triangles[i+1],c=3*triangles[i+2];
        const ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2];
        const vx=v[c]-v[a],vy=v[c+1]-v[a+1],vz=v[c+2]-v[a+2];
        const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
        n[a]+=x;n[a+1]+=y;n[a+2]+=z;
        n[b]+=x;n[b+1]+=y;n[b+2]+=z;
        n[c]+=x;n[c+1]+=y;n[c+2]+=z;
      }
      for(let i=0;i<n.length;i+=3){
        const x=n[i],y=n[i+1],z=n[i+2];
        const length=Math.sqrt(x*x+y*y+z*z)||1;
        n[i]=x/length;n[i+1]=y/length;n[i+2]=z/length;
      }
      attribute.needsUpdate=true;
    }

    // Independent neck and coat. Extend the sleeves around the shoulders,
    // curving the cloth away from the clavicles and around the brass toggles.
    const body=[],patch=[],cloth=[],dye=[],garment=[];
    const toCollar=new T.Matrix4();
    const rows=70;
    for(let i=0;i<=184;i++){
      const x=-359+i*10,a=x-560,u=Math.abs(a),extra=Math.max(0,-x,x-1121);
      const sample=x<0?-x*.22:x>1121?1121-(x-1121)*.22:x;
      const edge=mix(contour(jawEdge,sample)+2,a<0?713:707,ease((u-205)/16));
      const under=(1-ease((u-180)/47))*(edge-608);
      for(let j=0;j<=rows;j++){
        const f=j/rows,source=mix(edge,1650,f),y=source-under*(1-ease(f/.24));
        const taper=.14*ease((950-y)/252)*(1-ease((u-220)/89));
        const X=a*(1+.18*ease(u/446)-taper);
        const Y=y-(111*ease(u/550)+28*ease((y-720)/350))*ease((y-710)/346)
          +extra*(.95+.00246*extra);
        let z=26+44*ease((y-725)/180)+121*ease((y-853)/259)-.00059*a*a;
        z+=60*bell((u-307)/104,(y-1015)/168)+21*bell((u-244)/128,(y-1282)/46);
        z-=26*ease((y-1310)/190);
        const neck=(1-ease((u-210)/12))*(1-ease((y-770)/180));
        // Keep the throat behind the mandible throughout its arc. The
        // neck narrows towards the ears and merges into the raised collar.
        const follow=(1-ease((u-155)/73))*(1-ease((Y-731)/248));
        z-=follow*(64+.00095*a*a);
        body.push(X,500-Y,z);
        const U=mix(sample,560+.75*a,neck);
        const V=source<1401?mix(source,889+.35*(y-760),neck):1401-(source-1401)*.17;
        cloth.push((U+.2)/1122,1-V/1402);
        const occlusion=ease((u-157)/68)*(1-ease((y-757)/99));
        const shade=(.73+.27*ease(f/.112))*(1-.64*ease(extra/313))*(1-.65*occlusion);
        const edgeLight=bell((u-518)/221,(source-1066)/82);
        dye.push(shade*(1.15+edgeLight*(a<0?.91:.12)),shade*(1.17+edgeLight*.53),
          shade*(1.12+edgeLight*(a>0?1.23:.44)));
        // Blend down the same knitted surface from the upper neck to the
        // clavicles. The lapel follows last and dies away above the toggles.
        const upper=(1-ease((source-1032)/182))*(1-ease((u-553)/245));
        if(upper){
          const base=(1-follow)*(1-ease((u-183)/137))*(1-ease((Y-827)/191));
          const shoulder=(1-follow-base)*upper;
          const fold=shoulder*ease((source-919)/201);
          const crest=shoulder*bell((u-424)/235,(source-983)/204);
          const shade=(1-ease((u-183)/81))*(1-ease((Y-958)/101));
          garment.push({idx:dye.length-3,X,Y,z,follow,base,turn:shoulder-fold,fold,
            side:a<0?-1:1,crest,shade});
        }
        if(!i||!j)continue;
        const n=i*(rows+1)+j;
        patch.push(n-rows-2,n-rows-1,n-1,n-rows-1,n,n-1);
      }
    }
    const coat=surface(torso,body,patch,shell(0x090d11),cloth,dye);
    const neckColor=coat.geometry.attributes.color.setUsage(T.DynamicDrawUsage);
    const neckPos=coat.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
    const neckNormal=coat.geometry.attributes.normal.setUsage(T.DynamicDrawUsage);

    // Project the iris on a spherical eyeball. Dark radial fibres, the limbus
    // and the small secondary reflection all rotate with it. The brighter
    // reflection is on the cornea and travels less than the pupil.
    const N=256,texels=new Uint8Array(N*N*4);
    for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k+=4){
      const x=132*((i+.5)/N-.5),y=132*(.5-(j+.5)/N)+.5;
      const r=Math.hypot(x,y),a=Math.atan2(y,x);
      const shade=(.61+.4*ease((y+14)/26))*(1-.23*ease((Math.abs(x)-22)/32));
      const fibre=.16*sin(a*61+.49*sin(r*.73))+.092*sin(a*109+r*.22)+.081*sin(a*81-r*.23);
      const iris=ease((22.6-r+.26*cos(a*31))/3.2);
      const irisLight=(.68+fibre+.31*sin(a))*ease((21-r)/5.7)*ease((r-9.16)/2.7);
      const glint=bell((x-3.1)/2.74,(y+4.2)/2.12);
      const sclera=(.91+.036*sin(a*33+sin(r*.3))+.032*cos(r*.33+7*a))*shade;
      texels[k]=mix(162*sclera+5,17+80*irisLight,iris)+glint*133;
      texels[k+1]=mix(137*sclera,10+49*irisLight,iris)+glint*149;
      texels[k+2]=mix(130*sclera,8+27*irisLight,iris)+glint*174;
      texels[k+3]=255;
    }
    const irisMap=new T.DataTexture(texels,N,N);
    irisMap.colorSpace=T.SRGBColorSpace;irisMap.magFilter=T.LinearFilter;
    irisMap.minFilter=T.LinearMipmapLinearFilter;irisMap.generateMipmaps=true;irisMap.needsUpdate=true;
    const eyeMat=new T.MeshBasicMaterial({map:irisMap,vertexColors:true});
    const white=new T.MeshBasicMaterial({color:0xffe6c6});
    const eyes=globes.map((x,side)=>{
      const eye=new T.Group();
      eye.position.set(x-560,68,145);head.add(eye);
      const lens=new T.SphereGeometry(66,56,40),p=lens.attributes.position;
      const light=new T.BufferAttribute(new Float32Array(p.count*3).fill(1),3).setUsage(T.DynamicDrawUsage);
      lens.setAttribute('color',light);
      const front=[];
      for(let i=0;i<p.count;i++){
        lens.attributes.uv.setXY(i,.5+p.getX(i)/132,.5+p.getY(i)/132);
        if(p.getZ(i)>0&&Math.abs(p.getY(i))<37)front.push(i);
      }
      const globe=mesh(eye,lens,eyeMat);
      const glint=mesh(eye,new T.SphereGeometry(1,12,8),white);
      glint.scale.set(2.42,1.84,.37);
      return {globe,glint,side,p,light,front};
    });

    // The opening is a hole in the skin. A recessed oral cavity, a moving
    // tongue and two dental arches are occluded directly by the lips.
    const bowl=new T.SphereGeometry(1,60,32),wall=bowl.attributes.position,lining=[];
    for(let i=0;i<wall.count;i++){
      const scatter=bell(wall.getX(i)*1.95,(wall.getY(i)+.29)*3.2);
      lining.push(.005+.053*scatter,.0016+.006*scatter,.0023+.007*scatter);
    }
    bowl.setAttribute('color',new T.Float32BufferAttribute(lining,3));
    const inside=mesh(head,bowl,new T.MeshBasicMaterial({vertexColors:true}));
    inside.scale.set(151,75,47);inside.position.set(5,-196,109);
    const muscle=new T.SphereGeometry(1,36,22);
    const musclePos=muscle.attributes.position,flesh=[],surfaceOfTongue=[];
    for(let i=0;i<musclePos.count;i++){
      const x=musclePos.getX(i),z=musclePos.getZ(i);
      const groove=bell(x*6,(z-.3)*2.1);
      musclePos.setY(i,musclePos.getY(i)-.13*groove);
      const wet=(.12+.86*ease((z+.08)/.74)*(1-ease(Math.abs(x))))*(1-.32*groove)
        +.19*bell((x+.22)/.17,(z-.77)/.15);
      flesh.push(wet,wet*.9,wet*.85);
      if(musclePos.getY(i)>0&&z>-.5)surfaceOfTongue.push({i,x:x*73,y:musclePos.getY(i)*24,z:z*27,wet});
    }
    surfaceOfTongue.sort((a,b)=>a.x-b.x);
    muscle.setAttribute('color',new T.Float32BufferAttribute(flesh,3));
    const tongueColor=muscle.attributes.color.setUsage(T.DynamicDrawUsage);
    muscle.computeVertexNormals();
    const tongue=mesh(head,muscle,new T.MeshPhongMaterial({
      color:0x953940,vertexColors:true,specular:0x391415,shininess:36
    }));
    tongue.scale.set(73,24,27);
    const mandible=new T.Group();head.add(mandible);
    const crownMat=new T.MeshPhongMaterial({vertexColors:true,specular:0x16100b,shininess:38,side:T.DoubleSide});
    const incisors=[];
    let teethColor;
    for(const lower of [false,true]){
      const vertices=[],quads=[],enamel=[];
      for(const side of [-1,1]){
        let offset=.22;
        for(const width of (lower?[18,16,15,14,13,11,9]:[26,19,17,14,11,9])){
          const center=side*(offset+width/2);
          for(let j=0;j<=9;j++)for(let i=0;i<=8;i++){
            const t=j/9,u=(i-4)/4,x=center+u*(width-.27)*.5;
            const arch=(x/92)**2,round=Math.abs(u)**4;
            const edge=684.08-4.72*arch-2.43*round+.78*sin(center*.19)+.31*u;
            const y=lower?edge+17+t*21+2*round:edge-(1-t)*21;
            const z=211-29*arch-2.65*round-3*Math.abs(2*t-1)**5-(lower?13:0);
            vertices.push(x+5,500-y,z);
            const f=(lower?.24:.74)*(.45+.55*ease(t/.87))*(1-.51*round)*
              (1-.93*ease((Math.abs(x)-12)/74))*(.96+.04*cos(center*.23));
            if(!lower)incisors.push({x:x+5,y:500-y,z,i:enamel.length/3,f});
            enamel.push(.86*f,.68*f,.53*f);
            if(i&&j){
              const n=vertices.length/3-1;
              quads.push(n-10,n-1,n-9,n-1,n,n-9);
            }
          }
          offset+=width;
        }
      }
      const arch=surface(lower?mandible:head,vertices,quads,crownMat,null,enamel);
      if(lower)arch.position.set(0,64,12);
      else teethColor=arch.geometry.attributes.color.setUsage(T.DynamicDrawUsage);
    }
    incisors.sort((a,b)=>a.x-b.x);
    let lastRound=0,lastBeam=0;
    function articulate(q){
      const v=deform.array;
      const arc=.177+.026*q.emphasis;
      const angle=arc*q.open,sa=sin(angle),ca=cos(angle)-1;
      const slow=arc*q.jaw,sj=sin(slow),cj=cos(slow)-1;
      const lift=5.8*q.open+6.6*q.lift+2.3*q.smile*q.open;
      // Lower lip rolls up over the descending arch, keeping stressed
      // vowels distinct from a wider gape and preserving the consonant seal.
      const purse=q.round+.61*Math.max(0,q.pucker-q.round);
      const round=ease((purse-.22)/.62);
      const rollUp=(8.3-2.8*q.emphasis)*q.open+1.6*q.lift+2.8*q.spread-5.9*round*ease(q.open/.27);
      const tilt=q.smile*clamp(q.roll/.106,-1,1);
      const squint=.36+1.16*q.lidSmile;
      const gazeY=q.eyeY*(1+.61*ease((q.eyeY-.116)/.112));
      // Wide vowels draw the corners apart and carry the sides of the
      // jaw down with the chin. The cheek relaxes as the lips gather.
      const pull=q.jaw*(1-.66*round);
      const call=.95*q.emphasis*pull*(1-ease((q.spread-.07)/.30));
      const width=.089*q.spread*(1-.78*purse)+.137*q.smile*(1-.59*round)-.32*purse+.05*pull-.115*call;
      const descent=(10+4*q.jaw+4.8*q.emphasis)*q.jaw;
      const gather=q.cheek*(1+.11*q.spread-.13*round-.16*pull)+.28*q.press+.15*q.lift;
      // Draw the soft pad inward and down behind the moving corners.
      // The cheek's slower release keeps the lips from moving in isolation.
      const padY=9.6*gather+3.1*q.smile-14.4*pull-5.6*q.pucker;
      const padX=4.2*gather+1.9*q.spread+4.7*q.press-9.6*q.pucker;
      const creaseDepth=1.52*gather+(.36+.46*q.emphasis)*pull;
      const ala=5.1*gather+3.1*q.lift+.9*q.inhale+2.7*q.press;
      const cornerLift=24*q.smile+4.6*q.spread-4.1*pull*q.emphasis;
      for(let j=0;j<skin.length;j++){
        const a=skin[j],i=a.idx;
        const S=mix(sa,sj,a.inertia),C=mix(ca,cj,a.inertia),gap=mix(q.open,q.jaw,a.inertia);
        // Pursing closes each corner inward. The centre of the lower lip
        // stays free to descend over the teeth for the rounded vowels.
        const seal=Math.max(round&&round*ease(a.seal+purse*.93),call*a.call);
        const hinge=mix(a.jaw,a.hinge,seal);
        const dy=hinge*((a.py+64)*C-(a.z+12)*S-8*gap)-a.chinPad*descent-a.jawSide*9.7*pull;
        const dz=hinge*((a.py+64)*S+(a.z+12)*C+7.5*gap);
        const close=a.side<0?q.leftLid:q.rightLid;
        const lid=a.blinkDist*close+(1-close)*(a.squint*squint+a.track*gazeY);
        const brow=a.brow*(q.brow*12+Math.abs(tilt)*5+a.side*tilt*15);
        const cheek=mix(a.cheek,a.closedCheek,close);
        // Follow the oblique pull from each lip corner to the cheekbone.
        // Lift the nose wing and bunch the skin outside the eye socket.
        const tension=gather*(1+.105*a.side*tilt);
        const smile=a.corner*(cornerLift+4*a.side*tilt)*(1-.42*round)+(a.fold*6.6+cheek*17.4)*q.cheek+
          (3.4*cheek+4.8*a.outer)*tension+a.wing*ala+
          cheek*(4.4*q.press-5.2*pull)+a.fold*(4.8*q.lift-3.1*pull);
        const Y=a.py+dy+smile+brow+(a.rise*lift+a.drop*rollUp)*(1-seal)-lid+a.pad*padY;
        let Z=a.z+dz+15*purse*a.purse+(9.5*cheek+a.crease)*q.cheek+a.furrow*creaseDepth;
        Z+=(cheek*4.4+a.pad*6.3+a.fan-1.8*a.wing)*tension-(5.3*a.pad+1.7*cheek)*q.pucker;
        if(lid&&a.socket){
          Z+=a.socket*(Math.sqrt(Math.max(0,4356-a.dx*a.dx-(Y-68)**2))-
            Math.sqrt(Math.max(0,4356-a.dx*a.dx-(a.py-68)**2)));
        }
        v[i]=a.px+a.stretch*width+a.side*((cheek*5.2+a.fold*4.8)*q.cheek+a.pad*padX+
          a.wing*(3.9*tension+2.7*pull)-q.pucker*(1.9*a.wing+4.6*a.fold)+a.jawSide*9.4*pull);
        v[i+1]=Y;v[i+2]=Z;
      }
      // The dark crease at the lip corner loses its shadow on rounded sounds.
      if(round!==lastRound){
        for(const {idx,tone,shade} of corners){
          const light=tone*(1+1.25*shade*round);
          skinColor.setXYZ(idx,light,light,light*.99);
        }
        skinColor.needsUpdate=true;lastRound=round;
      }
      // The passing beacon glances off the brass, clear of the eyes.
      if(q.beam||lastBeam){
        const band=418+179*q.sweep;
        for(const {idx,tone,rim,y} of brass){
          const light=q.beam*rim*(.36+1.7*bell((y-band)/54,0));
          skinColor.setXYZ(idx,tone+.87*light,tone+1.18*light,.99*tone+1.43*light);
        }
        skinColor.needsUpdate=true;lastBeam=q.beam;
      }
      deform.needsUpdate=true;
      updateNormals(v,face.geometry.index.array,normals);
      mandible.rotation.x=angle;
      mandible.position.set(0,-64-8*q.open,-12+7.5*q.open);
      tongue.position.set(5,-225-7*q.open+14*q.tongue,171+5*q.tongue);
      // Cast the moving lip's shadow onto the dental arch. The front rim
      // catches the key light first, with the canines receding into shade.
      let column=0;
      for(const tooth of incisors){
        const x=tooth.x+q.yaw*(tooth.z-223);
        while(column+2<upperLip.length&&v[upperLip[column+1]]<x)column++;
        const a=upperLip[column],b=upperLip[column+1];
        const y=mix(v[a+1],v[b+1],unit((x-v[a])/(v[b]-v[a])));
        const f=tooth.f*(1-.83*round)*(.09+.91*ease((y-tooth.y+q.pitch*(tooth.z-223)+1.6)/7.4));
        teethColor.setXYZ(tooth.i,.86*f,.68*f,.53*f);
      }
      teethColor.needsUpdate=true;
      column=0;
      for(const point of surfaceOfTongue){
        const depth=point.z+tongue.position.z-221;
        const x=point.x+tongue.position.x+q.yaw*depth;
        while(column+2<lowerLip.length&&v[lowerLip[column+1]]<x)column++;
        const a=lowerLip[column],b=lowerLip[column+1];
        const y=mix(v[a+1],v[b+1],unit((x-v[a])/(v[b]-v[a])));
        const f=point.wet*(.23+.77*ease((point.y+tongue.position.y-y-q.pitch*depth+1)/11));
        tongueColor.setXYZ(point.i,f,f*.86,f*.82);
      }
      tongueColor.needsUpdate=true;
      for(const {globe,glint,side,p,light,front} of eyes){
        globe.rotation.set(q.eyeY,q.eyeX,0,'YXZ');
        globe.updateMatrix();
        const e=globe.matrix.elements,close=side?q.rightLid:q.leftLid;
        for(const i of front){
          const X=e[0]*p.getX(i)+e[4]*p.getY(i)+e[8]*p.getZ(i);
          const Y=e[1]*p.getX(i)+e[5]*p.getY(i)+e[9]*p.getZ(i);
          const top=contour(lids[side],globes[side]+X),bottom=contour(lids[side],globes[side]+X,2);
          const edge=mix(top,bottom,.822*close+(.086*squint+.78*gazeY)*(1-close));
          const base=mix(bottom,top,.178*close+(.207*squint-.32*gazeY)*(1-close));
          const shade=(.18+.82*ease((432-Y-edge+1)/12))*(.31+.69*ease((base-431+Y)/8));
          const cast=shade*(1-.12*close),corner=ease((Math.abs(X)-27)/23);
          light.setXYZ(i,cast*(1-.32*corner),cast*(1-.56*corner),cast*(1-.59*corner));
        }
        light.needsUpdate=true;
        const x=-4.04+42*q.eyeX,y=5.18-42*q.eyeY;
        glint.position.set(x,y,Math.sqrt(4356-x*x-y*y)+.72);
      }
      white.color.setRGB(.99,.78*q.fire,.57*q.fire);
      head.rotation.set(q.pitch,q.yaw,q.roll,'YXZ');
      head.position.set(-79*q.roll-14*sin(q.yaw),2.38*q.breath-q.drop,1.9*q.breath);
      torso.position.y=7.8*q.breath;
      torso.scale.x=1+.0033*q.breath;torso.rotation.x=.008*q.breath;
      // Project the deformed jaw into the coat's local coordinates. Its
      // shadow should move even when the shoulders are still catching up.
      head.updateMatrix();torso.updateMatrix();
      const m=toCollar.copy(torso.matrix).invert().multiply(head.matrix).elements;
      for(const point of jawShadow){
        const i=point[2],x=v[i],y=v[i+1],z=v[i+2];
        point[0]=m[0]*x+m[4]*y+m[8]*z+m[12];
        point[1]=500-(m[1]*x+m[5]*y+m[9]*z+m[13]);
      }
      const fabric=neckPos.array;
      for(let j=0;j<garment.length;j++){
        const {idx,X,Y,z,follow,base,turn,fold,side,crest,shade}=garment[j];
        const a=q.neck*follow+q.root*base+q.shoulder*turn+q.drape*fold;
        const s=sin(a),c=cos(a),pull=side*q.shoulder*crest;
        const x=X*c+(z+118)*s-side*245*Math.max(0,pull);
        const y=Y+112*pull+q.drop*.62*follow;
        fabric[idx]=x;fabric[idx+1]=500-y;fabric[idx+2]=(z+118)*c-X*s-118;
        let f=1-2.25*pull;
        if(shade)f*=1-.71*shade*(1-ease((y-contour(jawShadow,x)+28)/133));
        neckColor.setXYZ(idx/3,dye[idx]*f,dye[idx+1]*f,dye[idx+2]*f);
      }
      updateNormals(fabric,coat.geometry.index.array,neckNormal);
      neckPos.needsUpdate=true;neckColor.needsUpdate=true;
      warm.intensity=1.58*q.fire;
    }
    return {
      draw(c){
        const scale=small?.416:.429;
        camera.left=-w/(2*scale);camera.right=-camera.left;
        camera.top=500+(small?59:64)/scale;camera.bottom=camera.top-h/scale;
        camera.updateProjectionMatrix();
        articulate(pose);
        const renderer=stage.renderer(c,w,h);
        renderer.render(scene,camera);
        c.drawImage(renderer.domElement,0,0,w,h);
      },
      dispose(){
        const materials=new Set(),geometry=new Set();
        scene.traverse(item=>{
          if(!item.isMesh)return;
          if(Array.isArray(item.material))for(const m of item.material)materials.add(m);
          else materials.add(item.material);
          geometry.add(item.geometry);
        });
        for(const g of geometry)g.dispose();
        for(const m of materials)m.dispose();
        portrait.dispose();irisMap.dispose();
      }
    };
  }

  // The head is lit and drawn anew at each pose. The fog, wind-bent branches
  // and compass behind it can share one cached exposure.
  function forest(ctx){
    const scale=small?2:1.42,W=Math.round(w*scale),H=Math.round(h*scale);
    function layer(a,b){
      const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(a,b):
        ctx.canvas.ownerDocument?.createElement('canvas')||new ctx.canvas.constructor(a,b);
      canvas.width=a;canvas.height=b;return canvas;
    }
    const canvas=layer(W,H),c=canvas.getContext('2d');
    const air=layer(Math.ceil(w/2),Math.ceil(h/2)),fog=air.getContext('2d');
    const pixels=fog.createImageData(air.width,air.height);
    let seed=78352;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const field=Array.from({length:4096},()=>random()-.5);
    function noise(x,y){
      const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b);
      const n=(a+64*b)&4095;
      return mix(mix(field[n],field[(n+1)&4095],u),mix(field[(n+64)&4095],field[(n+65)&4095],u),v);
    }
    for(let j=0,k=0;j<air.height;j++)for(let i=0;i<air.width;i++,k+=4){
      const x=(i/air.width-.5)*(small?878:1338),y=j*2;
      const n=noise(x/186,y/92)*.55+noise(x/95,y/49)*.24+noise(x/52,y/14)*.11;
      const glow=bell(x/420,(y-278)/239)*(1+n*.64);
      const lamp=bell((x+87)/241,(y-330)/109)*(1+n*.68);
      const cool=bell((x-255)/277,(y-226)/183);
      const grain=(random()-.5)*1.9;
      pixels.data[k]=4+glow*43+lamp*44+cool*3.1+grain;
      pixels.data[k+1]=15+glow*70+lamp*24+cool*15+grain;
      pixels.data[k+2]=17+glow*59+lamp*6+cool*20+grain;
      pixels.data[k+3]=255;
    }
    fog.putImageData(pixels,0,0);
    c.drawImage(air,0,0,W,H);
    const trees=layer(W,H),b=trees.getContext('2d');
    b.scale(W/w,H/h);b.translate(w/2,0);
    b.scale(small?.46:1,1);
    function branch(x,y,dx,dy,span,dense){
      const length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length;
      const arc=(random()-.6)*length*.56;
      function at(t){return [x+dx*t+nx*arc*t*(1-t),y+dy*t+ny*arc*t*(1-t)];}
      const count=Math.floor(length*(dense?.16:.092));
      b.beginPath();
      b.moveTo(x,y);b.quadraticCurveTo(x+(dx+nx*arc)*.5,y+(dy+ny*arc)*.5,x+dx,y+dy);
      b.lineWidth=span*.047;b.stroke();
      for(let j=0;j<count;j++){
        const side=j%2?1:-1,t=(j+random()*.83)/count;
        if(random()<.125)continue;
        const [X,Y]=at(t);
        const size=span*(.76+random()*.57)*Math.pow(1-t,.53);
        const forward=size*(.28+random()*.85),across=size*side;
        const ex=X+forward*ny+across*nx,ey=Y-forward*nx+across*ny;
        const ox=ex+side*size*.14*nx,oy=ey+size*.23;
        b.beginPath();b.moveTo(X,Y);
        b.quadraticCurveTo(ex,ey,ox,oy);
        b.quadraticCurveTo(ex+size*.061*ny,ey-size*.061*nx,X+ny*2.7,Y-nx*2.7);b.fill();
      }
    }
    for(let depth=0;depth<3;depth++){
      b.clearRect(-850,0,1700,h);
      b.fillStyle=b.strokeStyle=['#113231','#061f21','#041416'][depth];
      for(const side of [-1,1]){
        const count=[19,8,4][depth];
        for(let i=0;i<count;i++){
          const x=side*([176,243,304][depth]+(i+random()*.63)*460/count);
          const lean=side*(random()-.34)*.33;
          const radius=[3,6,12][depth]*(.75+random()*1.23);
          b.beginPath();b.moveTo(x-radius*1.52,657);b.lineTo(x+radius*1.52,657);
          b.lineTo(x-lean*706+radius*.42,-49);b.lineTo(x-lean*706-radius*.42,-49);
          b.closePath();b.fill();
          for(let j=0;j<6-depth;j++){
            const Y=72+random()*446,X=x-lean*(657-Y);
            const reach=(.46+random())*[66,92,155][depth];
            const D=random()>.5?-1:1;
            branch(X,Y,D*reach,-(random()+.25)*reach*.57,reach*.27,false);
          }
        }
      }
      if(depth===2){
        branch(-494,-37,258,263,116,true);
        branch(-484,374,307,-99,75,true);
        branch(-606,517,304,-188,103,true);
        branch(492,1,-250,257,115,true);
        branch(596,410,-348,-156,88,true);
        branch(596,555,-254,-216,96,true);
      }
      c.save();c.globalAlpha=[.35,.57,.72][depth];
      c.filter='blur('+([3.8,2.4,1.05][depth]*scale)+'px)';
      c.drawImage(trees,0,0);c.restore();
    }
    c.scale(W/w,H/h);c.translate(w/2,0);
    // A lantern room is barely visible between the trees. Its lower
    // silhouette fades into the haze, leaving the flash as the main cue.
    const lensX=small?-158:-351,lensY=small?192:244;
    c.save();c.translate(lensX,lensY);
    if(small)c.scale(.69,.69);
    const haze=c.createRadialGradient(0,8,1,0,8,77);
    haze.addColorStop(0,'#98a99666');haze.addColorStop(1,'#426a6100');
    c.fillStyle=haze;c.fillRect(-78,-70,156,156);
    const iron='#102525';
    path(c,[-8,11,8,11,15,85,-15,85],null,0,ramp(c,11,74,['#142b2b','#102324df','#12292a00']));
    path(c,[4,11,8,11,15,85,9,85],null,0,ramp(c,11,74,['#83927b88','#57747300']));
    path(c,[-12,8,12,8,8,14,-8,14],null,0,iron);
    path(c,[-9,-5,0,-12,9,-5],null,0,iron);
    path(c,[0,-11,0,-16],iron,1.2);
    box(c,-6,-5,12,13,.4,'#89643a',iron,2);
    path(c,[-12,8,-12,3,12,3,12,8],iron,1);
    for(let i=-6;i<=6;i+=3)path(c,[i,3,i,8],iron,.8);
    c.restore();
    c.fillStyle=ramp(c,0,h,['#03131498','#03131400','#07171808','#040f12c9','#030c0cff']);
    c.fillRect(-w/2,0,w,h);
    const vignette=c.createRadialGradient(0,287,145,0,287,small?355:697);
    vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#0108098c');
    c.fillStyle=vignette;c.fillRect(-w/2,0,w,h);
    c.save();c.translate(0,small?239:269);
    const r=small?188:250;
    const brass='#edce8f',light='#fbf6db';
    oval(c,0,0,r,r,null,brass+'41',.94);
    oval(c,0,0,r-15,r-15,null,brass+'19',.64);
    for(let j=0;j<180;j++){
      const length=j%5===0?9:j%2===0?3.5:2;
      path(c,[0,8-r,0,8-r+length],j%5===0?light+'53':light+'47',.8);
      c.rotate(tau/180);
    }
    for(let j=0;j<8;j++){
      const k=j%2?5:7;
      path(c,[0,-r-12,-k,-r,0,17-r,k,-r,0,-r-12],brass+'63',.95,'#122c29ac');
      path(c,[0,-r-6,-k*.43,-r,0,9-r,0,-r-6],null,0,brass+'49');
      oval(c,0,-r,1.55,1.55,brass+'a6');
      c.rotate(PI/4);
    }
    c.restore();
    const sprites=[0,1].map(near=>{
      const img=layer(64,64),g=img.getContext('2d'),t=g.createRadialGradient(32,32,0,32,32,32);
      for(const [at,color] of near?[[0,'#f3cf80b0'],[.46,'#eba34352'],[1,'#dd813800']]:
        [[0,'#fff7c6'],[.095,'#ffeeabcd'],[.19,'#ffb45370'],[.49,'#ff964522'],[1,'#e6893800']])t.addColorStop(at,color);
      g.fillStyle=t;g.fillRect(0,0,64,64);return img;
    });
    const dust=Array.from({length:small?35:82},(_,i)=>({
      near:i%12===0,x:random()*w,y:random()*(h+90),phase:random()*tau,
      size:i%12===0?10+random()*15:3+random()*11,speed:5+random()*20
    }));
    // Bake one softly scattering cone from the same mist as the forest.
    const ray=layer(384,128),mist=ray.getContext('2d'),beam=mist.createImageData(384,128);
    for(let i=0,k=0;i<128;i++)for(let j=0;j<384;j++,k+=4){
      const u=j/383,v=(i-63.5)/(5+45*u);
      const density=.82+.17*noise(j/45,i/17)+.09*noise(j/13,i/9);
      const gleam=.28*Math.exp(-.6*v*v)+.72*Math.exp(-3.2*v*v);
      beam.data[k]=255;beam.data[k+1]=217;beam.data[k+2]=148;
      beam.data[k+3]=78*density*gleam*(1-ease((u-.24)/.76));
    }
    mist.putImageData(beam,0,0);
    return {canvas,sprites,dust,ray,lensX,lensY};
  }
  function sparks(c,front){
    const t=reduced?0:s.age;
    c.save();c.globalCompositeOperation='lighter';
    for(const a of woods.dust){
      if(a.near!==front)continue;
      const y=h+45-((a.y+t*a.speed)%(h+90)),x=a.x+sin(t*.72+a.phase)*12+.5*sin(t*4.3+a.phase);
      const mask=1-ease((y-402)/110);
      const clear=1-mask*(1-ease((Math.abs(x-w/2)-157)/48));
      if(clear<=.01)continue;
      const size=a.size*(.94+.08*cos(t*2+a.phase));
      c.globalAlpha=clear*(a.near?.33:.79)*(.63+.36*sin(t*1.36+a.phase));
      c.drawImage(woods.sprites[+a.near],x-size,y-size,size*2,size*2);
    }
    c.restore();
  }

  function controls(){
    const top=small?31:39,y=small?653:664;
    const items=[
      {id:'eyes',x:w-(small?220:249),y:top,width:small?88:108,h:44,icon:'eyes',text:gazeStatus()},
      {id:'rates',x:w-(small?124:139),y:top,width:small?94:98,h:44,icon:'rates',text:'语速 '+rates[s.rate]+'×'},
      {id:'speed',x:w-(small?40:48),y:top,width:small?64:72,h:44,icon:'speed',text:'换至'}
    ];
    if(ratesVisible()){
      const step=small?60:68;
      for(const [j,i] of [1,0,2].entries())items.push({
        id:rateKeys[i],x:w-(small?6:10)-(2.5-j)*step,y:top+50,width:step-5,h:44,
        slot:j,text:rates[i]+'×',bright:i===s.rate
      });
    }
    if(s.mode==='off'){
      items.push({id:'start',x:w/2,y,width:184,h:48,icon:'call',text:'开始对话',bright:true});
    }else if(s.mode!=='end'){
      const width=small?119:152,gap=small?7:12,end=small?89:118;
      const x=w/2-(2*width+2*gap+end)/2;
      for(const [i,text] of options().entries()){
        const icon=text==='打断'?'stop':text==='接着说'?'play':i===0?'boat':'lamp';
        items.push({id:i,x:x+width/2+i*(width+gap),y,width,h:48,icon,text,bright:i===s.topic,stored:saved[i]});
      }
      items.push({id:'end',x:x+2*(width+gap)+end/2,y,width:end,h:48,icon:'end',text:small?'结束':'结束对话'});
    }
    return items;
  }
  function symbol(c,id,x,y,color,size=1){
    c.save();c.translate(x,y);c.scale(size,size);
    const line=(p,k=1.5)=>path(c,p,color,k);
    if(id==='lamp'){
      line([-7,9,7,9]);line([-4.4,8,-2.5,-1,2.5,-1,4.4,8]);
      line([-3,-1,-3,-5,3,-5,3,-1]);line([-4,-5,0,-9,4,-5]);
      line([-5,-3,-8.7,-2]);line([5,-3,8.7,-2]);line([-3,6,3,2],1.2);
    }else if(id==='boat'){
      line([-8,3,8,3,4.6,7,-4.6,7,-8,3]);
      line([0,2,0,-8,-6.7,0,0,0]);line([3,-5,6.6,0,3,0,3,-5]);
    }else if(id==='eyes'){
      c.strokeStyle=color;c.lineWidth=1.45;c.beginPath();c.moveTo(-9,0);
      c.bezierCurveTo(-3,-8,3,-8,9,0);c.bezierCurveTo(3,8,-3,8,-9,0);c.stroke();
      oval(c,0,0,2.7,2.7,null,color,1.3);
    }else if(id==='speed'){
      for(let i=0;i<2;i++){
        c.strokeStyle=color;c.lineWidth=1.55;c.beginPath();c.arc(0,0,8,PI*1.04,PI*1.85);c.stroke();
        line([2.4,-3.3,7.2,-3.3,7.2,-8.1]);c.rotate(PI);
      }
    }else if(id==='stop'){
      box(c,-5.7,-6.5,3.8,13,1.6,color);box(c,1.9,-6.5,3.8,13,1.6,color);
    }else if(id==='play')path(c,[-4,-7,7,0,-4,7],null,0,color);
    else if(id==='end'||id==='call'){
      c.rotate(id==='call'?-.74:0);
      c.strokeStyle=color;c.lineWidth=1.56;
      c.beginPath();c.moveTo(-9,2);c.bezierCurveTo(-9,-5,9,-5,9,2);
      c.lineTo(8.7,4.2);c.lineTo(4.4,3.1);c.lineTo(3.9,.45);
      c.quadraticCurveTo(0,-.8,-3.9,.45);c.lineTo(-4.4,3.1);c.lineTo(-8.7,4.2);c.closePath();c.stroke();
      if(id==='end')line([-6.5,-7.5,6.5,6.5]);
    }
    c.restore();
  }
  function button(c,b){
    const {id,x,y,width,h,bright,icon,text}=b,top=id==='speed'||id==='eyes'||id==='rates';
    const hit=hot===id,pressed=hold?.id===id&&hold.inside;
    const red=id==='end',size=top?(small?13:14):(small?15:16);
    c.save();c.translate(x,y);
    if(b.slot!==undefined){
      box(c,-width/2,-22,width,44,17,bright?gold:hit||pressed?'#28413b':'#061716f6',bright?ivory:'#b9cebb69',1);
      label(c,text,0,0,small?13:14,bright?'#3e2c17':ivory,bright?600:500,'center');
      c.restore();return;
    }
    if(pressed)c.scale(.966,.966);
    const active=id==='rates'&&ratesVisible()||id==='eyes'&&s.direct;
    const choice=red?['#a44841','#8d302f']:bright?['#ffe9b2','#ebbd73']:
      hit||pressed||active?['#28413b','#0e2524']:['#102826d9','#081919e3'];
    const ink=bright?'#3e2c17':red?'#fff5e3':top?'#e1e4d7':b.stored?gold:ivory;
    const stroke=hit||active?'#ffe5a7a4':bright?'#ffebc5':red?'#df887a55':top?'#c5dac34d':b.stored?'#f4cd8ad9':'#dbc89b80';
    box(c,-width/2,-h/2,width,h,h/2,ramp(c,-h/2,h,choice),stroke,1);
    if(pressed)box(c,-width/2,-h/2,width,h,h/2,'#00000037');
    if(id==='rates'){
      const edge=width/2-13,dy=active?2.3:-2.3;
      label(c,text,-7,.45,size,s.age-changedAt<.68?gold:ivory,600,'center');
      path(c,[edge-4,dy,edge,-dy,edge+4,dy],gold,1.6);
      c.restore();return;
    }
    if(id==='speed'){
      symbol(c,icon,-15,-7.7,gold,.76);
      label(c,text,8,-7.5,size-1,ink,500,'center');
      label(c,rates[nextRate()]+'×',0,8.5,size,gold,600,'center');
      c.restore();return;
    }
    c.font='500 '+size+'px '+uiFont;
    const word=c.measureText(text).width;
    const gap=small?5:7,iconWidth=small?16:19;
    const shortcut=small?'':icon==='stop'?'空格':icon==='play'?'回车':'';
    const offset=shortcut?-21:text.endsWith('？')?(small?2:3):0;
    symbol(c,icon,-(word+gap)/2+offset,0,red||bright?ink:gold,iconWidth/19);
    label(c,text,(iconWidth+gap)/2+offset,.45,size,ink,bright||red?600:500,'center');
    if(shortcut){
      const keyX=(word+iconWidth+gap)/2+5;
      box(c,keyX-17,-10,34,20,5,'#fff3d25c','#77441480',1);
      label(c,shortcut,keyX,.2,12,'#603c18',500,'center');
    }
    c.restore();
  }
  function subtitles(c){
    const asking=s.mode==='cue'&&!s.entered;
    const text=asking?speech.question:s.caption;
    if(!text)return;
    const size=small?16:19,bottom=small?505:522;
    const {split}=speech;
    const tail=speech.text.length-split;
    const span=s.span+Math.max(0,tail-split)*ease((s.span-3)/(split-3));
    const marker=resumeAt<split?2*resumeAt-s.span:0;
    const width=Math.max(112,speech.question.length*size+38,Math.max(span,marker)*size+44);
    const resuming=resumeAt>0&&(s.mode==='cue'||s.mode==='speak');
    const focus=resuming?(s.mode==='cue'?1:1-ease((s.since-1.08)/.49)):0;
    const second=text.length>split;
    // The first glyph and its backing enter together. Only the bottom
    // padding settles afterwards. Never reserve a blank second row.
    const unfold=second?reduced?1:.68+.32*ease((s.cursor+.022-speech.beats[split].t)/.115):0;
    c.save();
    if(s.mode==='listen')c.globalAlpha=1-ease((s.since-1.17)/.38);
    const paused=s.mode==='cut';
    box(c,(w-width)/2,bottom-60,width,38+22*unfold,11,
      '#061716ed',paused?'#e1c48971':'#aabda137',1.05);
    if(asking)label(c,text,w/2,bottom-41.5,size,gold,500,'center');
    else for(let i=0;i<=(second||resuming&&resumeAt===split?1:0);i++){
      const start=i?split:0,end=i?speech.text.length:split;
      const x=w/2-(i?tail:s.span)*size/2,y=bottom-41.5+i*23;
      const row=text.slice(start,end),read=clamp(resumeAt-start,0,row.length);
      if(!focus){
        label(c,row,x,y,size,paused?'#c4b79e':'#f4f3e8',500);
        continue;
      }
      // Keep old text legible. The small brass mark under the next
      // character stays in place as the interrupted word comes back.
      c.globalAlpha=1-.39*focus;
      label(c,row.slice(0,read),x,y,size,'#f4f3e8',500);
      c.globalAlpha=1;
      const next=x+read*size;
      label(c,row.slice(read),next,y,size,'#f4f3e8',500);
      if(resumeAt>=start&&resumeAt<end){
        c.globalAlpha=focus;
        label(c,row.slice(read,read+1),next,y,size,gold,600);
        box(c,next+2,y+size*.55,size-4,2,1,gold);
      }
    }
    c.restore();
  }
  function timer(){
    const whole=Math.floor(s.time);
    return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0');
  }
  function hud(c){
    const x=w/2,y=small?31:39;
    c.save();
    const logo=small?24:35;
    path(c,[logo-13,y,logo,y-17,logo+13,y,logo,y+17,logo-13,y],gold,1.15);
    symbol(c,'lamp',logo,y,gold,.9);
    label(c,small?'夜航听灯':'夜 航 听 灯',logo+23,y+1,small?16:18,ivory,600,'left',printFont);
    subtitles(c);
    const shift=s.mode==='end'?ease(s.since/.68):s.mode==='off'?1:0;
    const mark=(small?501:514)-33*shift;
    c.save();c.globalAlpha=speech?0:1-compact;
    label(c,'北  岬  电  台',x,mark,small?12:13,gold,500,'center');
    for(const d of [-1,1]){
      const tx=x+56*d;
      path(c,[tx,mark,tx+35*d,mark],'#e8c67d94',1);
      path(c,[tx-3,mark,tx,mark-3,tx+3,mark,tx,mark+3],null,0,gold);
    }
    c.restore();
    const trim=ease(compact);
    const title='灯塔守夜人',ty=mark+(small?47:49);
    const step=(small?37:41)-trim*3,titleSize=(small?35:39)-trim*3;
    c.save();c.shadowColor='#080a09a6';c.shadowBlur=8;c.shadowOffsetY=3;
    const color=ramp(c,ty-28,57,['#fffef3','#fff6db','#e4c69f']);
    for(let i=0;i<title.length;i++)label(c,title[i],x+(i-2)*step,ty,titleSize,color,500,'center',printFont);
    c.restore();
    if(s.mode==='off')label(c,'雾还没散。再聊一会儿？',x,small?567:584,small?15:16,ivory,500,'center');
    const topic=s.topic>=0&&(resumeAt||saved[1-s.topic])?speech.tag+' · ':'';
    const text=topic+status()+'  '+timer(),baseline=small?602:617;
    const note='本地预设对白 · 无收音 · 无模型',size=small?14:15;
    if(s.mode==='off'||(s.mode==='listen'&&!s.turns)){
      c.font='500 '+size+'px '+uiFont;
      const split=x+(c.measureText(text).width-c.measureText(note).width)/2,gap=small?10:14;
      label(c,text,split-gap,baseline+.4,size,gold,600,'right');
      path(c,[split,baseline-6,split,baseline+6],'#dec18f8c',1);
      label(c,note,split+gap,baseline+.4,size,ivory);
    }else label(c,text,x,baseline+.4,size,gold,600,'center');
    if(s.mode==='end'){
      c.save();c.globalAlpha=.6;
      button(c,{id:'end',x,y:small?653:664,width:162,h:48,icon:'end',text:'结束对话'});
      c.restore();
    }
    for(const b of controls())button(c,b);
    if(s.mode!=='end'&&s.mode!=='off'&&!look&&!returnLook&&!ratesVisible()&&
       (!guided||hot==='eyes'||s.age<hintUntil)){
      c.save();
      c.globalAlpha=!guided||hot==='eyes'?1:ease((hintUntil-s.age)/.65);
      const tx=w-(small?99:210),ty=small?73:84;
      path(c,[tx-13,ty,tx+5,ty],gold,1.3);
      path(c,[tx-9,ty-4,tx-13,ty,tx-9,ty+4],gold,1.3);
      path(c,[tx+1,ty-4,tx+5,ty,tx+1,ty+4],gold,1.3);
      label(c,small?'横拖引导视线':'横拖人物，引导视线',tx+12,ty+.4,small?13:14,'#ebe1c7');
      c.restore();
    }
    c.restore();
  }

  function draw(c){
    woods??=forest(c);
    c.save();
    c.drawImage(woods.canvas,0,0,w,h);
    if(pose.beam){
      c.save();
      c.globalCompositeOperation='lighter';
      c.globalAlpha=.76*pose.beam;
      c.translate(w/2+woods.lensX,woods.lensY);
      c.rotate((small?.73:-.14)+.46*pose.sweep);
      c.drawImage(woods.ray,0,-64,small?242:453,128);
      c.drawImage(woods.sprites[1],-54,-54,108,108);
      c.drawImage(woods.sprites[0],-24,-24,48,48);
      c.restore();
    }
    sparks(c,false);
    const art=globalThis.emberArt?.[0];
    if(art?.naturalWidth){
      stage??=makeStage3D();
      keeper??=buildKeeper(art);
      keeper.draw(c);
    }
    c.fillStyle=ramp(c,small?410:431,small?311:293,
      ['#020e0c00','#030f0e2e','#030b0b93','#020a0aaf','#020909e7']);
    c.fillRect(0,small?410:431,w,h);
    sparks(c,true);hud(c);
    c.restore();
  }
  function blur(){hold=null;hot=null;look=null;returnLook=null;speedUntil=0;}
  function resize(width){
    if((width<660)===small)return;
    small=width<660;w=small?390:1338;h=small?730:720;
    blur();woods=null;
  }
  function hit(p){
    return controls().find(b=>Math.abs(p.x-b.x)<=b.width/2&&Math.abs(p.y-b.y)<=b.h/2)?.id;
  }
  function gaze(p){
    hintUntil=0;speedUntil=0;returnLook=null;turnFrom=null;
    // On the phone, a drag from the bridge of the nose to either brass
    // earpiece covers the full turn without leaving the portrait.
    look={x:clamp((p.x-w/2)/(small?140:395),-1,1),y:clamp((p.y-246)/179,-1,1)};
  }
  function down(p){
    if(hold)return;
    const id=hit(p);
    if(id!==undefined){
      hold={pointer:p.id,id,inside:true,text:id===0||id===1?options()[id]:''};
    }else{
      speedUntil=0;
      if(p.y>59&&p.y<(small?454:469)){
        hold={pointer:p.id,id:'look',x:p.x};gaze(p);
      }
    }
  }
  function move(p){
    if(!hold||hold.pointer!==p.id)return;
    if(hold.id==='look'){
      if(Math.abs(p.x-hold.x)>12)hold.dragged=true;
      gaze(p);
    }
    else hold.inside=hold.id===hit(p);
  }
  function up(p,cancel=false){
    if(!hold||hold.pointer!==p.id)return;
    const {id,inside,text,dragged}=hold;
    const activate=!cancel&&inside&&(p.x===undefined||hit(p)===id);
    hold=null;
    if(id==='look'){
      if(look){
        if(dragged&&!cancel)guided=true;
        returnLook={...look,at:s.age-(cancel?.18:0)};
      }
      look=null;return;
    }
    if(!activate)return;
    if(text&&text!==options()[id])return;
    choose(id);
  }
  function key(k,repeat){
    const enter=s.mode==='off'?'start':s.mode==='cut'?s.topic:
      s.mode==='listen'&&saved[0]?0:s.mode==='listen'&&saved[1]?1:'interrupt';
    const action=({'1':0,'2':1,' ':'interrupt',s:'speed',S:'speed',g:'eyes',G:'eyes',
      Escape:'end',Enter:enter})[k];
    if(action===undefined)return false;
    if(!repeat)choose(action);
    return true;
  }
  function describe(){
    const gaze=pose.yaw>.084?'右望':pose.yaw<-.084?'左望':'回正';
    const mouth=pose.open<.04?'合唇':pose.round>.69?'圆口':pose.open>.64?'张口':'微张';
    const eyes=pose.leftLid>.85?'闭眼':'睁眼';
    let topics=s.topic<0?'':'，当前提问「'+speech.question+'」';
    for(let i=0;i<2;i++)if(saved[i]&&i!==s.topic){
      const line=stories[i][s.step[i]];
      topics+='，可续说「'+line.question+'」，上次说到「'+line.text.slice(0,saved[i].entered)+'」';
    }
    return '灯塔守夜人，'+status()+' '+timer()+'，'+mouth+'、'+eyes+'、'+gaze+
      (pose.smile>.62?'、微笑':'')+'，语速 '+rates[s.rate]+'×，点语速查看，点换档或按 S 循环切换，下一档 '+rates[nextRate()]+'×，'+gazeStatus()+
      (ratesVisible()?'，可点选 0.72×、1×、1.3×':'')+
      '，完成 '+s.turns+' 轮'+topics+'，'+(s.caption?'字幕「'+s.caption+'」':'无字幕')+
      (s.mode==='end'?'':'，可选'+options().join('、'))+'。本地预设对白，无收音，无模型。';
  }
  function replay(frame){
    const keys={64:'1',600:'2',1092:'1',1176:'s',1230:' ',1274:'1',1315:'s',1482:'2',1839:'Escape'};
    if(keys[frame])key(keys[frame],false);
    return frame>=1910;
  }
  function dispose(){keeper?.dispose();stage?.dispose();keeper=null;stage=null;woods=null;}
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,tick,down,move,up,
    key,blur,describe,replay,dispose,hover(p){hot=p?hit(p):null;}};
}
