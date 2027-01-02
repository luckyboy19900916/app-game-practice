extends Node
# Original non-musical field effects. No sample downloads or music tracks.
var wind:=AudioStreamPlayer.new()
var wheel:=AudioStreamPlayer.new()
var deck:=AudioStreamPlayer.new()
var chime:=AudioStreamPlayer.new()
var gust:=AudioStreamPlayer.new()
var cue:=AudioStreamPlayer.new()
var water:=AudioStreamPlayer.new()
var brook:=0.
var swoops:=[]
var paused:=false
var wood:=.0
var r:=RandomNumberGenerator.new()
var active:=false
const RATE:=24000

func recording(k:int):
	var sample:=AudioStreamWAV.new()
	sample.mix_rate=RATE
	sample.format=AudioStreamWAV.FORMAT_16_BITS
	var size:int=[RATE*6,RATE*2,RATE*2,16800][k]
	var bytes:=PackedByteArray()
	bytes.resize(size*2)
	var dark:=0.
	var soft:=0.
	var old:=0.
	var tick:=0.
	var hit:=0.
	for i in size:
		var t:=float(i)/RATE
		var a:=r.randf_range(-1.,1.)
		var b:=r.randf_range(-1.,1.)
		dark+=.037*(a-dark)
		soft+=.19*(a-soft)
		var x:=0.
		if k==0:
			x=(dark*1.18+soft*.12)*(.8+.15*sin(t*TAU*.5)+.047*cos(t*TAU*2.))
		elif k==1:
			if r.randf()<.0025:tick=.76*absf(b)
			tick*=.978
			x=dark*.38+(a-soft)*tick+(.31*soft-.07*old)
			old=a
		elif k==2:
			var seg:=fmod(t,.05)
			x=exp(-seg*121.)*(.64*sin(TAU*141.*seg)+.27*sin(TAU*285.*seg)+.15*a)+dark*.4
		else:
			# A struck shell with inharmonic modes and a small spring click.
			var metal:=sin(3021.*TAU*t)*.18+sin(1994.*TAU*t)*.36+sin(2051.*TAU*t)*.31
			x=metal*exp(-8.4*t)*minf(1.,t*680.)+.37*b*exp(-124.*t)
			if t>.072:x+=.24*a*exp(-182.*(t-.072))
		x*=minf(1.,minf(i/90.,(size-i-1)/190.))
		bytes.encode_s16(i*2,roundi(clampf(x,-.98,.98)*32767.))
	sample.data=bytes
	if k!=3:
		sample.loop_mode=AudioStreamWAV.LOOP_FORWARD
		sample.loop_end=size
	return sample

func gust_fx(dive:bool):
	var wave=AudioStreamWAV.new()
	wave.mix_rate=RATE
	wave.format=AudioStreamWAV.FORMAT_16_BITS
	var n=roundi(RATE*(.67 if dive else 1.31))
	var data=PackedByteArray()
	data.resize(n*2)
	var damp:=0.
	var ripple:=0.
	for i in n:
		var t=i/float(RATE)
		var u=i/float(n)
		var x=r.randf_range(-1.,1.)
		damp+=lerpf(.023,.334,1.-u if dive else u)*(x-damp)
		ripple+=.011*(damp-ripple)
		var y=(damp-ripple*.63)*1.3
		if dive:y+=sin(TAU*(98.*t-31.*t*t))*.71*exp(-21.*t)+x*exp(-15.*t)*.46
		else:y*=.75+.21*sin(TAU*(3.4*t+1.31*t*t))
		y*=minf(1.,u*(179. if dive else 4.1))*pow(1.-u,1.4 if dive else .62)
		data.encode_s16(i*2,roundi(clampf(y,-.96,.96)*32767.))
	wave.data=data
	return wave

func catch_air(which:int):
	if paused:return
	if which==1:
		cue.play()
	else:
		gust.stream=swoops[1 if which==2 else 0]
		gust.play()

func setup():
	r.seed=15220
	var all:=[wind,wheel,deck,chime]
	for i in all.size():
		var node:AudioStreamPlayer=all[i]
		node.stream=recording(i)
		node.volume_db=-46.
		add_child(node)
		if i<3:node.play()
	swoops=[gust_fx(false),gust_fx(true)]
	add_child(gust)
	gust.volume_db=-6.
	add_child(cue)
	cue.stream=chime.stream
	cue.pitch_scale=1.43
	cue.volume_db=-11.
	var wash=AudioStreamWAV.new()
	wash.mix_rate=RATE
	wash.format=AudioStreamWAV.FORMAT_16_BITS
	var count=RATE*4
	var spray=PackedByteArray()
	spray.resize(count*2)
	var bass=0.
	var mid=0.
	var ebb=0.
	for i in count:
		var w=r.randf_range(-1.,1.)
		var sec=i/float(RATE)
		bass+=.024*(w-bass)
		mid+=.51*(w-mid)
		ebb+=.001*(w-ebb)
		var x=(bass*1.66+mid*.304-ebb*2.+w*.056)*(.81-.096*cos(TAU*sec*.75)+.104*sin(TAU*sec*.5))
		x*=minf(1.,minf(i/60.,(count-i-1)/60.))
		spray.encode_s16(2*i,roundi(clampf(x,-.988,.988)*32767.))
	wash.data=spray
	wash.loop_mode=AudioStreamWAV.LOOP_FORWARD
	wash.loop_end=count
	water.stream=wash
	water.volume_db=-65.
	add_child(water)
	water.play()
	active=true

func bell(ok):
	if paused:return
	chime.volume_db=-9.5 if ok else -14.
	chime.pitch_scale=1.03 if ok else .92
	chime.play()

func mute(m:bool):
	paused=m
	for a in [wind,wheel,deck,chime,gust,cue,water]:a.stream_paused=m

func ride(dt,state):
	if paused or not active:return
	var speed:float=state.speed
	var ratio:=clampf(speed/14.6,0.,1.)
	var close_falls=1.-smoothstep(3.,45.,absf(state.s-329.))
	var bay=1.-smoothstep(9.,31.,minf(absf(state.s-45.),absf(state.s-161.)))
	if "show" in state and state.show:
		close_falls=1. if state.stop==4 else .0
		bay=1. if state.stop==1 else .0
	brook=lerpf(brook,.615*close_falls+.152*bay,1.-exp(-dt*4.32))
	water.volume_db=linear_to_db(.0001+brook)
	water.pitch_scale=.72+.31*close_falls
	wood=lerpf(wood,(1. if state.height>.035 else 0.) if "height" in state else (1. if state.s>139. and state.s<179. else 0.),1.-exp(-dt*9.))
	wind.volume_db=linear_to_db(.053+ratio*.37)
	wind.pitch_scale=.70+.56*ratio
	wheel.volume_db=linear_to_db(.001+ratio*.62*(1.-.79*wood))
	wheel.pitch_scale=.56+ratio*.58
	deck.volume_db=linear_to_db(.001+wood*.25*ratio) if not "height" in state else -60.
	if "height" in state:wind.volume_db+=wood*2.6
	deck.pitch_scale=.2+.99*ratio

# Leave enough audio blocks for Godot's offline movie mixer to release loops.
func fade_out(amount:float):
	for a in [wind,wheel,deck,chime,gust,cue,water]:
		a.volume_db-=45.*amount
		if amount>=1. and a.playing:a.stop()
