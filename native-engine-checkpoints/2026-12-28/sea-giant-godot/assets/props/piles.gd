extends RefCounted
## Cut oak with uneven bark, a slightly off-center growth-ring cap, and soft hemp.
const F=preload("res://assets/props/forms.gd")
static func material(endgrain:bool)->ShaderMaterial:
	var shader:=Shader.new()
	shader.code="""shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;
uniform bool top_cut=false;
varying vec3 wp;
void vertex(){wp=VERTEX;}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.545);}
float n2(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void fragment(){
float a=atan(wp.x,wp.z);vec2 p=wp.xz;
if(top_cut){
 vec2 c=p-vec2(.044,-.029);float r=length(c);float phi=atan(c.y,c.x);
 float distort=.013*sin(phi*3.+r*4.)+.009*n2(c*10.);
 float ring=.5+.5*sin((r+distort)*131.+1.4*sin(r*14.));
 float grain=.13*pow(ring,5.)+.10*n2(c*44.);
 float split=smoothstep(.68,1.,cos(phi*7.+sin(r*12.)*.065+1.6))*smoothstep(.10,.34,r);
 ALBEDO=mix(vec3(.216,.172,.119),vec3(.126,.091,.065),clamp(.19+grain*2.0+split*.67,0.,1.));
 ROUGHNESS=.88;
}else{
 float jitter=.9*n2(vec2(a*4.5,wp.y*1.9))+.08*sin(wp.y*23.);
 float grain=.5+.5*sin(a*37.+jitter*3.3);
 float strands=.52*n2(vec2(a*26.+jitter,wp.y*3.4))+.48*pow(grain,5.);
 float dry=smoothstep(-.06,.60,wp.y+.12*sin(a*3.));
 vec3 wood=mix(vec3(.071,.061,.040),vec3(.156,.102,.068),dry);
 wood=mix(wood,vec3(.075,.052,.036),strands*.76);
 ALBEDO=wood*(.86+.19*n2(vec2(a*6.,wp.y*2.)));
 ROUGHNESS=mix(.39,.84,dry);
}SPECULAR=.29;}"""
	var mat:=ShaderMaterial.new()
	mat.shader=shader
	mat.set_shader_parameter("top_cut",endgrain)
	return mat

static func build(parent:Node3D,posts:Array[Vector3])->void:
	var wood:=material(false)
	var cap:=material(true)
	var hemp:=F.paint("756B52",.90)
	var faded:=F.paint("8B8065",.90)
	var seam:=F.paint("493A30",.88)
	for j in range(posts.size()):
		var pos:=posts[j]
		var p:=F.pivot(parent,"WeatheredPile"+str(j+1),Vector3(pos.x,0,pos.z))
		var radius:=.422+.037*(j%2)
		var n:=32
		var rings:Array=[]
		for v in [Vector2(-1.22,.83),Vector2(-.29,.90),Vector2(-.08,.95),Vector2(.25,.99),Vector2(.54,1.01),Vector2(.761,1.013),Vector2(.814,1.004)]:
			var r:=PackedVector3Array()
			for k in range(n):
				var a:=TAU*k/n
				var rr:float=radius*float(v.y)*(1+.032*sin(3*a+j)+.016*sin(7*a-.9*j)+.022*sin(5*a+.54*v.x))
				r.push_back(Vector3(sin(a)*rr, v.x+.011*sin(5*a+j)*v.y,cos(a)*rr*.96))
			rings.append(r)
		F.mesh_grid(p,"TimberFlutes",rings,wood)
		var cr:Array=[rings[-1]]
		for r in [.968,.91,.48,.18,.008]:
			var rr:=PackedVector3Array()
			for k in range(n):
				var o:Vector3=rings[-1][k]
				var y:=lerpf(.849,.833,smoothstep(.90,.97,r))
				rr.push_back(Vector3(o.x*r,y+.002*sin(k*.46+j)*r,o.z*r))
			cr.append(rr)
		F.mesh_grid(p,"SawnEndgrain",cr,cap)
		# Two piles are bare. The remainder retain one or two unpolished rope wraps,
		# worn low below the foot surface, never luminous or brass like a bollard.
		if j!=1 and j!=3:
			var turns:=1.90 if j==0 else 1.35
			var points:Array=[];var widths:Array=[]
			for k in range(65):
				var u:=float(k)/64.
				var a:=u*TAU*turns+.79*j+.51
				var r:float=radius*(1.026+.030*sin(3*a+j)+.016*sin(7*a-.9*j)+.021*sin(5*a+.22))
				var y:=.32+.074*u+.039*sin(a+.81*j)
				points.append(Vector3(sin(a)*r,y,cos(a)*r*.96))
				widths.append(.016+(0.002*sin(9.*a)))
			F.sweep(p,"CoirBinding",points,widths,hemp,9)
			var end:Vector3=points[-1]
			F.sweep(p,"LooseRopeEnd",[end,end+Vector3(.017,-.056,.004),end+Vector3(.042,-.136,.026),end+Vector3(.051,-.204,.014)],[.017,.014,.011,.005],faded,8)
		# Checking and radial clefts carved from top to bark silhouette.
		for k in range(2):
			var a:=1.28+1.97*k+.32*j
			var r:float=radius*(.993+.032*sin(3*a+j)+.016*sin(7*a-.9*j))
			var c:=Vector3(sin(a)*r,.832,cos(a)*r*.96)
			var b:=Vector3(c.x*.53,.851,c.z*.53)
			F.sweep(p,"WeatherCheck",[b,b.lerp(c,.55)+Vector3(.006,.008,-.005),c,Vector3(c.x,.726-.028*k,c.z)],[.002,.004,.006,.0025],seam,6)

