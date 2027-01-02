extends RefCounted
# The course is parameterised by distance along the lake, in metres toward -Z.
# Lateral offsets point toward +X. Metres travelled use 3D arc length.
const length := 300.0
func center_x(s:float)->float:
	return 6.7*sin((s-6.0)*0.073) + 8.6*sin(s*0.033+0.84) + 1.4*sin(0.118*s+1.06)

func deck(s:float)->float:
	var downhill := clampf((139.0-s)/157.0,0.0,1.0)
	var lift := smoothstep(179.0,231.0,s)*(1.0-smoothstep(233.0,301.0,s))
	var rolling := (0.74*sin(s*0.115)+0.31*cos(s*0.17))*smoothstep(1.0,18.0,139.0-s)
	var crown := sin(clampf((s-139.0)/40.0,0.0,1.0)*PI)
	return 1.83+22.2*smoothstep(0.0,1.0,downhill)+rolling+lift*(3.48+0.71*sin(s*.106))+.32*crown*crown

func point(s:float,l:float=0.0)->Vector3:
	var crown := -0.040*minf(1.0,l*l/6.5025)
	var roll := sin((s-6.0)*0.073)*0.033*l
	return Vector3(center_x(s)+l,deck(s)+crown+roll,-s)

func bank(s:float,l:float)->Vector3:
	if absf(l)<=2.55:return point(s,l)
	var side := signf(l)
	var p := point(s,side*2.55)
	p.x=center_x(s)+l
	var r := absf(l)-2.55
	var grain := 0.16*sin(1.15*l+0.38*s)+0.11*cos(0.86*s-0.4*l)+0.24*cos(0.35*l-.3*s)
	if l<0.0:
		var flat := 0.0
		for zone in [Vector2(28,61),Vector2(91,120),Vector2(184,232),Vector2(263,323)]:
			flat=maxf(flat,smoothstep(zone.x-9.0,zone.x,s)*(1.-smoothstep(zone.y,zone.y+9.0,s)))
		var rise := maxf(0.0,r-lerpf(0.7,9.8,flat))
		p.y+=.096*smoothstep(.0,.9,r)+rise*(.44+.123*sin(.12*s)+.105*cos(.082*s-.21*l))
		p.y+=smoothstep(0.,4.,r)*(grain*(1.-.77*flat)+smoothstep(7.,29.,r)*(1.4*sin(.085*s+.12*l)+1.1*cos(.232*s)))
	else:
		var quay := maxf(smoothstep(2.,9.,s)*(1.-smoothstep(30.,37.,s)),smoothstep(66.,73.,s)*(1.-smoothstep(100.,107.,s)))
		var edge := maxf(.0,r-lerpf(1.1,10.6,quay))
		p.y+=.09*smoothstep(0.,.96,r)+grain*smoothstep(.1,5.,r)*(1.-.82*quay)
		p.y=lerpf(p.y,-1.18+.5*grain,smoothstep(0.,lerpf(5.4,15.6,smoothstep(2.,16.,p.y)),edge))
	return p

func forward(s:float,l:float=0.0)->Vector3:
	return (point(s+.05,l)-point(s-.05,l)).normalized()

func curvature(s:float)->float:
	var a:=forward(s-.3)
	var b:=forward(s+.3)
	return (b.x-a.x)/.6
