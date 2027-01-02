import unreal as u,pathlib
exec((pathlib.Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir())).parent/'Tools/base.py').read_text())
lib=u.MaterialEditingLibrary
def import_asset(name,path,sub='Paint'):
 dest='/Game/'+sub
 if not E.does_asset_exist(dest+'/'+name) or os.getenv('REFRESH_ART')=='yes':
  task=prop(u.AssetImportTask(),filename=str(path),destination_name=name,destination_path=dest,automated=True,save=True,replace_existing=True)
  u.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
  log('import '+str(task.get_editor_property('imported_object_paths')))
 return u.load_asset(dest+'/'+name)
def tex(name,path,channel='rgb'):
 asset=import_asset(name,path)
 if not asset:raise ValueError(name)
 if channel=='normal':
  prop(asset,compression_settings=u.TextureCompressionSettings.TC_NORMALMAP,srgb=False)
 elif channel=='rough':
  prop(asset,compression_settings=u.TextureCompressionSettings.TC_MASKS,srgb=False)
 else:prop(asset,srgb=True,compression_settings=u.TextureCompressionSettings.TC_DEFAULT)
 save(asset)
 return asset
def factory(kind):
 name='M_'+kind
 morning=kind.startswith('Morning_')
 if morning:kind=kind[len('Morning_'):]
 path='/Game/Surface/'+name
 if E.does_asset_exist(path):
  m=u.load_asset(path)
  lib.delete_all_material_expressions(m)
 else:m=u.AssetToolsHelpers.get_asset_tools().create_asset(name,'/Game/Surface',u.Material,u.MaterialFactoryNew())
 counters={}
 def ex(c,x=-980,y=None,**kw):
  if y is None:y=counters.get(x,-400);counters[x]=y+220
  return prop(lib.create_material_expression(m,getattr(u,'MaterialExpression'+c),x,y),**kw)
 def link(a,b,k,out=''):
  if not lib.connect_material_expressions(a,out,b,k):raise RuntimeError('link '+str(a)+' '+k)
 def out(a,k,pin=''):
  if not lib.connect_material_property(a,pin,getattr(u.MaterialProperty,'MP_'+k)):raise RuntimeError(k)
 def cst(f):return ex('Constant',-210,r=f)
 def h(code,n=3,**args):
  nodes=[prop(u.CustomInput(),input_name=k) for k in args]
  v=ex('Custom',-540,inputs=nodes,code=code,output_type=getattr(u.CustomMaterialOutputType,'CMOT_FLOAT'+str(n)))
  for key,a in args.items():link(a,v,key)
  return v
 def sample(texture,typ='COLOR'):
  return ex('TextureSample',-1450,texture=texture,sampler_type=getattr(u.MaterialSamplerType,'SAMPLERTYPE_'+typ))
 v=ex('VertexColor');w=ex('WorldPosition');t=ex('Time');uv=ex('TextureCoordinate')
 def lit(a,rough,ambient=.022,metal=0.):
  out(a,'BASE_COLOR')
  out(cst(float(rough)) if type(rough) in (float,int) else rough,'ROUGHNESS')
  if metal:out(cst(metal),'METALLIC')
  if ambient:out(h('return A.rgb*'+str(ambient)+';',A=a),'EMISSIVE_COLOR')
 def rill(B,R,K,D):
  f=h((root/'Tools'/('drizzleXXIX.ush' if morning else 'gutterXVII.ush')).read_text(encoding='utf8'),4,B=B,R=R,W=w,Tm=t,Kind=cst(float(K)))
  out(h('return normalize(float3(F.xy,1.));',F=f),'NORMAL')
  if K>=3:
   lit(h('return D.rgb*F.a;',D=D,F=f),h('return F.b;',1,F=f),.024)
   return
  if morning and K==1:
   D=h("""float u=frac(W.y/380.);
   float scar=1.-smoothstep(.012,.036,abs(u-.121));
   float keep=1.-smoothstep(30.,120.,abs(W.y+334.));
   float m=scar*(.94-.72*keep)*(1.-smoothstep(.009,.067,D.r));
   float fill=clamp(.070+.047*B.x-.036*B.y,.045,.095);
   return lerp(D.rgb,max(D.rgb,float3(fill,fill,fill)),m);""",D=D,W=w,B=B)
  tint=['float3(.48,.53,.62)','float3(.36,.40,.49)','float3(1.,1.,1.)'][K]
  if morning:tint=['float3(.964,.981,.943)','float3(.641,.762,.964)','float3(.767,.757,.703)'][K]
  lit(h('return D.rgb*'+tint+'*F.a;',D=D,F=f),h('return F.b;',1,F=f),.015 if K==2 else .025)
 def unlit():
  prop(m,shading_model=u.MaterialShadingModel.MSM_UNLIT)
 if kind in ('glass','drops'):
  prop(m,blend_mode=u.BlendMode.BLEND_TRANSLUCENT,two_sided=True)
  unlit()
  if kind=='glass':
   # Grazing-angle colour and fine beaded rain.
   view=ex('CameraVectorWS');n=ex('PixelNormalWS')
   beads=h("""float2 p=float2(lerp(W.x,W.y,abs(N.x)),W.z);
    float2 a=p*float2(.34,.23);
    float2 q=floor(a);
    float r=frac(sin(dot(q,float2(12.9898,78.233)))*4375.54);
    float2 s=(frac(a)-float2(.21+.58*r,.21+.54*frac(r*15.3)))*float2(1.,1.2);
    float k=length(s);
    float bead=(1.-smoothstep(.047,.104,k))*step(.71,r);
    float rim=(1.-smoothstep(.01,.048,length(s-float2(-.025,-.041))))*step(.71,r);
    float lane=floor(p.x/6.4);
    float speed=frac(sin(lane*213.151)*1717.231);
    float y=frac(p.y/47.+Tm*(.16+.34*speed)+speed);
    float x=frac(p.x/6.4)-.2-.63*speed+.013*sin(.54*p.y+.53*lane);
    float drop=(1.-smoothstep(.017,.042,length(float2(x,(y-.35)*4.8))))*step(.58,speed);
    float trace=(1.-smoothstep(.002,.019,abs(x)))*smoothstep(.35,.36,y)*(1.-smoothstep(.36,.68,y))*step(.58,speed);
    return float3(bead,rim,drop+trace*.28)*step(-80.,-W.x);""",W=w,N=n,Tm=t)
   out(h('return lerp(float3(.216,.281,.308),float3(.654,.746,.812),saturate(1-abs(dot(Eye.xyz,N.xyz))))+D.g*.168;' if morning else 'return lerp(float3(.035,.105,.14),float3(.11,.23,.32),saturate(1-abs(dot(Eye.xyz,N.xyz))))+float3(.73,.9,1.)*(D.g*.94+D.b*.48);',Eye=view,N=n,D=beads),'EMISSIVE_COLOR')
   out(h('return saturate(.064+D.r*.34+D.g*.53+D.b*.58+pow(1.-abs(dot(Eye.xyz,N.xyz)),3.)*.47);',1,Eye=view,N=n,D=beads),'OPACITY')
  else:
   out(h('return float3(.46,.68,.95)*(.55+C.g*1.2);',C=v),'EMISSIVE_COLOR')
   out(h('return (.14+C.b*.44)*saturate(1.0-abs(U.y-.5)*2.);',1,U=uv,C=v),'OPACITY')
   out(h('float z=frac(C.r-Tm*(.8+.6*C.g))*960.;return float3(0.,z*.135,z);',Tm=t,C=v),'WORLD_POSITION_OFFSET')
 elif kind in ('pedestrian','puppy'):
  actor=ex('ActorPositionWS')
  gait='gait.ush' if kind=='pedestrian' else 'corgi.ush'
  out(h((root/'Tools'/gait).read_text(encoding='utf8'),A=actor,W=w,Tm=t,U=uv),'WORLD_POSITION_OFFSET')
  prop(m,two_sided=True)
  out(h('return C.rgb*(.86+.12*saturate(U.y));',C=v,U=uv),'BASE_COLOR')
  out(h('return lerp(.53,.246,step(.55,U.y));',1,U=uv),'ROUGHNESS')
  out(h('return C.rgb*(.064+.34*step(2.5,U.y));' if kind=='pedestrian' else 'return C.rgb*(.102+.48*step(1.5,U.y));',C=v,U=uv),'EMISSIVE_COLOR')
 elif kind=='paper':
  prop(m,two_sided=True)
  origin=ex('ActorPositionWS')
  # Rabbit ears and the trailing scarf respond to the breeze.
  out(h("""float height=(W.z-A.z);
    float tip=smoothstep(16.,22.,height);
    float wind=sin(5.2*Tm+height*.11)+.28*sin(10.2*Tm);
    float scarf=step(1.6*C.g,C.r)*smoothstep(6.,7.7,height)*(1.-smoothstep(9.,10.,height))*smoothstep(6.,13.,A.y-W.y);
    return float3(.43*wind*tip+.56*scarf*sin(Tm*6.+W.y),-.39*tip*wind,.35*scarf*wind);""",W=w,A=origin,Tm=t,C=v),'WORLD_POSITION_OFFSET')
  paper=h("""float2 p=U.xy*273.;
    float2 k=floor(p*float2(.53,1.46));
    float noise=frac(sin(dot(k,float2(37.21,4.93)))*4375.53);
    return C.rgb*(.89+noise*.108+.042*cos(p.y*.645+p.x*.052));""",U=uv,C=v)
  lit(paper,.44,.13)
 elif kind in ['stepring','stepbead','swash']:
  prop(m,blend_mode=u.BlendMode.BLEND_TRANSLUCENT,two_sided=True)
  unlit()
  origin=ex('ActorPositionWS')
  if kind=='stepbead':
   out(h("""float big=step(15.,A.z);
    float age=max(0.,(A.z-20.*big)*.1);
    float spin=C.r*6.28318;
    float gain=.51+.58*big;
    float y=max(0.,age-.078*C.b);
    float2 spread=y*gain*(48.+137.*C.b)*float2(cos(spin),sin(spin));
    return float3(spread,-A.z-.43+max(-5.,y*((95.+152.*C.g)*gain-490.*y)));""",A=origin,C=v),'WORLD_POSITION_OFFSET')
   out(h("return lerp(float3(.44,.95,1.32),float3(2.29,1.48,.79),C.b)*(.38+C.r);",C=v),'EMISSIVE_COLOR')
   out(h("""float big=step(15.,A.z);
    float age=max(0.,(A.z-20.*big)*.1-.078*C.b);
    float flight=(95.+152.*C.g)*(.51+.58*big)/490.;
    return (1.-smoothstep(.24,.5,length(U.xy-.5)))*.62*smoothstep(.0,.025,age)*(1.-smoothstep(.83,1.,age/flight))*.77;""",1,U=uv,A=origin,C=v),'OPACITY')
  elif kind=='stepring':
   out(h('return float3(0.,0.,-A.z-.11);',A=origin),'WORLD_POSITION_OFFSET')
   out(h('return lerp(float3(.64,.85,1.07),float3(1.25,.91,.43),.5+.5*sin(46.*U.y+14.*U.x));',U=uv),'EMISSIVE_COLOR')
   out(h("""float big=step(15.,A.z);
    float t=saturate((A.z-20.*big)*.1);
    float2 p=(U.xy-.5)*152.;
    float r=length(p)+.43*sin(p.x*.71)+.23*cos(p.y*.53);
    float front=(5.+(77.+31.*big)*t)*(1.-t*.341);
    float ring=1.-smoothstep(.08,.84+t,abs(r-front));
    float back=1.-smoothstep(.0,.41+t,abs(r-front*.67));
    float fade=(1.-smoothstep(.017,.88,t))*(.48+.28*cos(.66*p.x-.22*p.y+t*7.));
    return (.46*ring+.29*back)*fade*smoothstep(.0,.033,t);""",1,U=uv,A=origin),'OPACITY')
  else:
   out(h('return lerp(float3(.21,.53,.76),float3(1.,.75,.33),U.y);',U=uv),'EMISSIVE_COLOR')
   out(h("""float2 p=float2((U.x-.5)*62.-15.,abs(U.y-.5)*34.);
    float q=sin(p.x*1.7+Tm*13.)*.24+.15*cos(p.y*3.56-p.x+Tm*8.);
    float k=abs(p.y-5.+p.x*.22+q);
    float bow=(1.-smoothstep(.05,.83,k))*smoothstep(-44.,-5.,p.x)*(1.-smoothstep(4.,16.,p.x));
    float foam=(1.-smoothstep(.03,.76,abs(k-2.2)))*smoothstep(-40.,-7.,p.x)*(1.-smoothstep(-5.,7.,p.x));
    return (.37*bow+.13*foam)*(.55+.42*cos(p.x*2.+6.*q))*smoothstep(0.,3.,p.y);""",1,U=uv,Tm=t),'OPACITY')
 elif kind=='wheelmist':
  prop(m,blend_mode=u.BlendMode.BLEND_TRANSLUCENT,two_sided=True)
  unlit()
  out(h('return lerp(float3(.10,.19,.27),float3(.53,.66,.75),C.g);',C=v),'EMISSIVE_COLOR')
  out(h("""float age=frac(C.r+Tm*(2.2+C.g*1.2));
   return .45*(1.-smoothstep(.1,.5,length(U.xy-.5)))*(1.-age);""",1,C=v,Tm=t,U=uv),'OPACITY')
  out(h("""float a=frac(C.r+Tm*(2.2+C.g*1.2));
   return float3((1.-2.*step(.5,C.b))*a*(9.+C.g*33.),-a*(34.+frac(C.b*2.)*81.),a*(1.-a)*(19.+76.*C.g));""",C=v,Tm=t),'WORLD_POSITION_OFFSET')
 elif kind=='roadink':
  grain=sample(tex('T_street_Rough',root/'Art/PBR/asphalt_02_Rough.jpg','rough'),'MASKS')
  rill(sample(tex('T_street_nor_dx',root/'Art/PBR/asphalt_02_nor_dx.jpg','normal'),'NORMAL'),grain,2,v)
 elif kind=='light':
  unlit()
  out(h('return min(1.374,C.rgb*1.016);' if morning else 'return min(6.,C.rgb*4.25);',C=v),'EMISSIVE_COLOR')
 elif kind=='sky':
  unlit()
  if morning:
   prop(m,is_sky=True,two_sided=True)
   out(h("""float3 s=normalize(W.xyz);
    float alt=saturate(s.z);
    float3 air=lerp(float3(1.38,1.501,1.594),float3(.146,.344,.682),pow(alt,.66));
    float sunpow=saturate(dot(s,normalize(float3(-.577,.356,.736))));
    float2 p=s.xy/(alt+.12)*1.8;
    float cover=.5+.16*sin(p.y*4.1+1.47*cos(p.x*5.))+.11*sin(1.56*p.x+1.37*p.y)+.12*sin(6.3*p.x-.8*p.y+1.5*sin(p.y*6.5))+.07*sin(p.x*9.+p.y*11.)+.04*sin(p.x*21.+p.y*16.);
    float cloud=smoothstep(.36,.88,cover)*smoothstep(.08,.21,alt);
    return lerp(air,float3(1.34,1.37,1.43),cloud)+float3(1.,.82,.59)*(.58*pow(sunpow,11.)+3.7*pow(sunpow,250.));""",W=w),'EMISSIVE_COLOR')
  else:out(h('float a=saturate(W.z*.00014);return lerp(float3(.055,.089,.17),float3(.002,.009,.03),a);',W=w),'EMISSIVE_COLOR')
 elif kind=='caseglass':
  prop(m,blend_mode=u.BlendMode.BLEND_TRANSLUCENT,two_sided=False,translucency_lighting_mode=u.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
  lit(h('return float3(.15,.104,.067);',U=uv),.049,.04)
  out(cst(.078),'OPACITY')
 elif kind=='coolglass':
  prop(m,blend_mode=u.BlendMode.BLEND_TRANSLUCENT,two_sided=False,translucency_lighting_mode=u.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
  wipe=sample(tex('T_Wipe',root/'Art/Till/wipe.png','rough'),'MASKS')
  # Work in door UV coordinates so condensation travels with the moving glass.
  mist=h("""float2 p=U.xy*float2(82.,173.);
   float2 q=floor(p);
   float seed=frac(sin(dot(q,float2(31.71,18.92)))*6123.89);
   float2 o=frac(p)-.23-.54*float2(seed,frac(11.*seed));
   float rad=.035+.091*frac(6.22*seed);
   float f=saturate(1.-length(o*float2(1.,.72))/rad)*step(.62,seed);
   float shine=saturate(1.-length(o/rad+float2(.23,.39))*1.86)*step(.62,seed);
   float lane=floor(p.x*.38);
   float a=frac(sin(lane*39.85)*813.4);
   float u=frac(p.x*.38)-.14-a*.7+sin(p.y*.32+lane)*.014;
   float v=frac(p.y*.038+a-Tm*(.018+.014*a));
   float river=(1.-smoothstep(.006,.023,abs(u)))*smoothstep(.18,.76,v)*step(v,.76)*step(.54,a);
   float head=saturate(1.-length(float2(u*22.,(v-.76)*149.)))*step(.54,a);
   float2 edge=abs(U.xy-.5)*2.;
   return float3(f+.48*river+head,shine+.52*head,smoothstep(.76,1.,max(edge.x,edge.y)));""",U=uv,Tm=t)
  out(h('return float3(.027,.064,.083)+pow(X.r,3.)*.23+M.z*float3(.081,.163,.188);',X=wipe,M=mist),'BASE_COLOR')
  out(h('return .044+.45*X.r*X.r+.23*M.z;',1,X=wipe,M=mist),'ROUGHNESS')
  out(h('return float3(.58,.85,1.)*(M.y*.93+M.x*.28+M.z*.07);',M=mist),'EMISSIVE_COLOR')
  out(h('return saturate(.066+.32*X.r*X.r+.34*M.x+.42*M.y+.24*M.z);',1,X=wipe,M=mist),'OPACITY')
 elif kind=='leaf29' or (kind=='canopy' and morning):
  # Opaque individual blades for the crown that projects into the crossing.
  # Back-facing leaves carry a small amount of filtered sunlight.
  prop(m,two_sided=True)
  fol=h("""float rib=abs(U.x-.5);
    float mask=1.;
#if PIXELSHADER
    mask=1.-smoothstep(.015,.095,fwidth(U.y));
#endif
    float centre=(1.-smoothstep(.002,.019,rib))*smoothstep(.04,.7,1.-U.y);
    float ribs=pow(saturate(cos(53.*U.y-23.*rib)),8.);
    float tip=smoothstep(.03,.84,U.y);
    float patch=.5+.29*sin(.031*W.y+.018*W.x-.025*W.z)+.21*cos(.042*W.z+.017*W.x);
    float3 blade=C.rgb*float3(.928,.969,1.07);
    blade=lerp(blade,float3(.167,.232,.076),.108);
    float vein=(.091*ribs+.294*centre)*mask;
    return blade*(.687+.151*tip+.204*patch+vein);""",C=v,W=w,U=uv)
  lit(fol,.687,.241)
 elif kind=='canopy':
  prop(m,two_sided=True)
  lit(h("""float st=abs(U.x-.5);
    float midrib=(1.-smoothstep(.0,.016,st))*smoothstep(.04,.7,1.-U.y);
    float veins=pow(saturate(cos(53.*U.y-20.*st)),8.)*(1.-smoothstep(.015,.075,fwidth(U.y)));
    return C.rgb*(.84+.11*veins+.36*midrib+.11*cos(W.y*2.86+W.z*3.49));""",C=v,W=w,U=uv),.609 if morning else .43,.303 if morning else .105)
 elif kind=='Fruitprint':
  lit(sample(tex('T_Fruit',root/'Art/Night/fruit.png')),.42,.045)
 elif kind=='fruit':
  lit(h('float a=frac(sin(dot(floor(W.xyz*3.),float3(21.1,91.3,17.9)))*7963.);return C.rgb*(.8+.13*cos(W.z*1.4+W.y*.5)+.12*a)+smoothstep(.98,1.,a)*.09;',C=v,W=w),.29,.02)
 elif kind=='oak':
  def oak(tag,channel='rgb',typ='COLOR'):
   return sample(tex('T_Oak_'+tag,root/'Art/PBR'/('wood_table_001_'+tag+'.jpg'),channel),typ)
  d=oak('Diffuse');g=oak('Rough','rough','MASKS')
  lit(h('return D.rgb*C.rgb*float3(1.47,1.34,1.15);',D=d,C=v),h('return .19+.39*G.r;',1,G=g),.016)
  out(oak('nor_dx','normal','NORMAL'),'NORMAL')
 elif kind in ('ShiftIXprint','BakeIXprint','CounterIXprint','BakeIXlitprint','CounterIXlitprint','labels','Coldprint','Streetprint','Streetlitprint','Tillprint','Tilllitprint','Fridgeprint','Pantryprint','Nightprint','Nightlitprint','StreetVIprint','StreetVIlitprint','Choiceprint','Choicelitprint','RiversideVIIprint','RiversideVIIlitprint','Transitprint','Transitlitprint','Quaylitprint','Quayprint'):
  folder='Base' if kind=='labels' else kind.replace('litprint','').replace('print','')
  source='labels.png' if kind=='labels' else 'atlas.png'
  a=sample(tex('T_'+folder+('Final' if folder=='Till' else 'Night' if folder=='Transit' else ''),root/'Art'/folder/source))
  if 'litprint' in kind:
   unlit();out(h('return A.rgb*C.rgb*1.43;' if kind in ('BakeIXlitprint','CounterIXlitprint','Tilllitprint','Nightlitprint','Choicelitprint','Transitlitprint','Quaylitprint') else 'return A.rgb*C.rgb*4.5;',A=a,C=v),'EMISSIVE_COLOR')
  elif kind in ('Coldprint','Pantryprint'):
   cold=kind=='Coldprint'
   # Reduce skylight at the rear of each shelf and give beverage labels a clear-coat sheen.
   ao=h("""float dep=saturate((W.x-669.)/26.);
    float ht=frac((W.z-34.6)/38.3);
    float dark=1.-.41*dep-.22*exp(-ht*8.2);
    return lerp(1.,dark,smoothstep(654.,665.,W.x));""" if cold else """
    float dep=saturate((max(W.x-682.,-W.y-494.))/19.);
    float ht=frac((W.z-13.1)/39.);
    return 1.-.43*dep-.23*exp(-ht*7.3);""",1,W=w)
   lit(h('return A.rgb*D;',A=a,D=ao),h('return .218+.087*A.r+.048*A.g;' if cold else 'return .327+.098*A.r;',1,A=a),.038,.115 if cold else .029)
  elif kind=='ShiftIXprint':
   prop(m,two_sided=True)
   grain=sample(tex('T_paving_Rough',root/'Art/PBR/concrete_pavement_Rough.jpg','rough'),'MASKS')
   lit(h('return A.rgb*lerp(.62+.51*G.r,1.,step(2.,W.z));',A=a,G=grain,W=w),.651,.035)
  else:lit(a,.37,.072)
 elif kind=='clay':
  def baseClay(tag,channel='rgb',typ='COLOR'):
   return sample(tex('T_wall_'+tag,root/'Art/PBR'/('concrete_wall_004_'+tag+'.jpg'),channel),typ)
  clay=baseClay('Diffuse');mask=baseClay('Rough','rough','MASKS')
  fineClay=h("""float scar=saturate(.5+.27*sin(W.y*.12+W.z*.06)+.22*sin(.031*W.z-W.y*.047)+.13*sin(W.z*.79))*.19;
   return C.rgb*(.71+1.08*A.rgb)*(1.0-scar);""",A=clay,C=v,W=w)
  if morning:
   fineClay=h("""float y=dot(D.rgb,float3(.28,.57,.15));
    return D.rgb*float3(.829,.871,.897)+float3(.193,.24,.236)*y+float3(.009,.008,.005);""",D=fineClay)
  grainClay=baseClay('nor_dx','normal','NORMAL')
  if morning:rill(grainClay,mask,3,fineClay)
  else:
   lit(fineClay,h('return .41+.45*G.r;',1,G=mask),.035)
   out(grainClay,'NORMAL')
 elif kind in ('brick','wall','paving','street'):
  key={'brick':'dark_brick_wall','wall':'concrete_wall_004','paving':'concrete_pavement','street':'asphalt_02'}[kind]
  def pbr(tag,channel='rgb',typ='COLOR'):
   return sample(tex('T_'+kind+'_'+tag,root/'Art/PBR'/(key+'_'+tag+'.jpg'),channel),typ)
  albedo=pbr('Diffuse');rough=pbr('Rough','rough','MASKS');normal=pbr('nor_dx','normal','NORMAL')
  if kind in ('paving','street'):
   rill(normal,rough,1 if kind=='street' else 0,albedo)
  else:
   tone='return A.rgb*lerp(float3(.47,.51,.57),C.rgb,.25);' if kind=='brick' else 'return A.rgb*lerp(float3(.78,.79,.76),C.rgb,.38);'
   if morning:tone='float3 b=A.rgb; float l=dot(b,float3(.24,.60,.16));return min(b*float3(1.24,1.02,.98)+float3(.105,.056,.033),float3(.347,.274,.224))*(.78+.24*C.rgb);' if kind=='brick' else 'return A.rgb*lerp(float3(.946,.923,.82),C.rgb,.25);'
   if morning:rill(normal,rough,4 if kind=='brick' else 5,h(tone,A=albedo,C=v))
   else:
    lit(h(tone,A=albedo,C=v),rough,.016)
    out(normal,'NORMAL')
 elif kind=='wake':
  prop(m,blend_mode=u.BlendMode.BLEND_TRANSLUCENT,two_sided=True)
  unlit()
  out(h('return float3(.21,.47,.52);',U=uv),'EMISSIVE_COLOR')
  out(h("""float2 q=float2(U.x*18.-6.,(U.y-.5)*9.6);
   float2 p=q-float2(Tm*2.36,0.);
   float v=sin(10.7*p.y+sin(4.12*p.x))+sin(13.*p.x+sin(7.42*p.y+4.14*p.x))+sin(23.4*p.x+35.6*p.y);
   float edge=abs(q.y)-1.92-.24*q.x+.091*sin(p.x*3.18)+v*.06;
   float front=smoothstep(-4.4,-1.5,q.x)*(1.-smoothstep(6.,11.,q.x));
   float propeller=smoothstep(5.8,7.13,q.x)*(1.-smoothstep(8.1,11.8,q.x))*(1.-smoothstep(.48,1.62,abs(q.y)));
   return saturate((front*(1.-smoothstep(.017,.42,abs(edge)))+.76*propeller)*(.32+v*.176));""",1,U=uv,Tm=t),'OPACITY')
 elif kind=='river':
  # Tiny wind shear and longer swells mix reflected skyline colours.
  amp=h("""float2 p = W.xy*.01;
   float2 warp=float2(sin(p.y*1.5+.73*Tm+sin(p.x*.86)),cos(p.x*2.02-p.y*.51-.69*Tm));
   p+=.32*warp;
   float a=.73*sin(p.x*2.46+p.y*.61+Tm*1.9)+.45*sin(p.x*4.63-p.y*.98-Tm*1.41)+.4*cos(p.y*3.8-p.x*.34+Tm);
   float b=.68*sin(p.x*9.38+p.y*2.29-Tm*3.29+a*2.33)+.53*cos(p.x*13.62-p.y*3.4+Tm*2.17)+.31*sin(p.y*7.3-Tm*3.21);
   float c=.72*sin(21.8*p.x+p.y*7.71+a*.75+b*2.2-Tm*2.95)+.5*cos(p.x*33.1+p.y*6.72-Tm*4.)+.23*sin(p.y*33.6+p.x*8.3+Tm*1.93);
   return float3(a,b,c);""",W=w,Tm=t)
  vdir=ex('CameraVectorWS')
  lit(h('return float3(.006,.046,.062)*(.76+A.x*.11+A.z*.088);',A=amp),.094,0.,.22)
  out(h('return normalize(float3(A.y*.044+A.z*.039,A.x*.055+A.y*.035,1.));',A=amp),'NORMAL')
  out(h("""float2 p=W.xy*.01;
   float2 d=normalize(Eye.xy+float2(.0001,.0001));
   float ray=p.y+(172.-p.x)*d.y/min(d.x,-.27)+A.x*.39+A.z*.52;
   float band=saturate(1.-abs(abs(ray)-22.)*.46);
   float stripe=pow(saturate(.59+.27*A.x+.36*A.y+.168*A.z),5.);
   float glow=exp(-abs(p.x-142.)*.049);
   float3 c=lerp(float3(.03,.15,.22),float3(.043,.46,.68),band);
   return float3(.003,.012,.023)+stripe*glow*c*(.26+.93*band)+float3(.163,.069,.026)*glow*pow(saturate(.57-.17*A.x+.315*A.z),8.);""",A=amp,W=w,Eye=vdir),'EMISSIVE_COLOR')
 elif kind=='tile':
  grain=sample(tex('T_paving_Rough',root/'Art/PBR/concrete_pavement_Rough.jpg','rough'),'MASKS')
  mask=h("""float2 p=W.xy;
   float stepId=floor((p.x+15.)/46.);
   float side=1.-2.*fmod(abs(stepId),2.);
   float2 q=float2(frac((p.x+15.)/46.)*46.-23.,p.y-11.*side-6.*sin(stepId*1.2));
   q.y+=q.x*side*.14;
   float edge=length(q*float2(.071,.186));
   float tread=smoothstep(-.3,.6,sin(q.x*2.+.82*abs(q.y)));
   float wet=(1.-smoothstep(.72,1.,edge+G.r*.32))*tread*(1.-smoothstep(100.,369.,p.x));
   return saturate(wet+.24*(1.-smoothstep(42.,129.,length(p))))*step(0.,p.x);""",1,W=w,G=grain)
  lit(h("""float2 p=W.xy/78.;
   float2 u=abs(frac(p)-.5);
   float seed=frac(sin(dot(floor(p),float2(14.47,77.61)))*7821.);
   float edge=min(649.-W.x,490.-abs(W.y));
   float2 fruit=abs(W.xy-float2(470.,-248.))-float2(66.,101.);
   float2 counter=abs(W.xy-float2(237.,-282.))-float2(40.,159.);
   float contact=min(edge,min(max(fruit.x,fruit.y),max(counter.x,counter.y)));
   float grime=lerp(.48,1.,smoothstep(-3.,47.,contact+6.*G.r));
   return C.rgb*grime*(.42+.21*G.r+.072*seed-.29*smoothstep(.483,.496,max(u.x,u.y)))*(1.-.21*M);""",C=v,W=w,G=grain,M=mask),h('return lerp(.115+.23*G.r,.035,M);',1,G=grain,M=mask),.012)
  out(h("""float2 u=frac(W.xy/78.)-.5;
   float2 shoulder=smoothstep(.478,.489,abs(u))*(1.-smoothstep(.489,.499,abs(u)));
   return normalize(float3(shoulder*sign(u)*.29,1.));""",W=w),'NORMAL')
 elif kind=='aroma':
  prop(m,blend_mode=u.BlendMode.BLEND_TRANSLUCENT,two_sided=True)
  unlit()
  out(h('return float3(1.85,1.57,1.23);',Tm=t),'EMISSIVE_COLOR')
  out(h("""float y=1.-U.y;
  float age=y*12.-Tm*2.29+C.r*8.;
  float a=(U.x-.5)+(.105+y*.095)*sin(age*.78)+.066*cos(age*1.64);
  float density=exp2(-a*a*lerp(272.,24.,y));
  return density*(.121+.06*cos(age*1.25))*(1.-smoothstep(.26,.976,y))*smoothstep(0.,.133,y);""",1,U=uv,Tm=t,C=v),'OPACITY')
 elif kind=='glaze':
  # The foot of the moving porcelain darkens only while on the counter.
  # No ghosts remain on the landing pad when a cup is lifted.
  lit(h("""float grain=frac(52.982*frac(dot(floor(W.xy*13.+W.z*19.),float2(.06711056,.00583715))));
    float lip=1.-smoothstep(.01,1.33,abs(W.z-100.));
    return C.rgb*(.954+.051*grain)*(1.-.24*lip);""",C=v,W=w),.232,.034)
 elif kind=='polish':
  lit(v,.222,.039,.61)
 elif kind=='butcher':
  # World cm: Brewbase maps its local X,Z to +Y,-X. Anchor only
  # permanent items; the three serving circles also show cup-ring wear.
  maple=h("""float2 p=float2(W.y+305.,-W.x-149.);
    float fibre=p.y+.093*sin(p.x*.093+.046*p.y)+.052*sin(.262*p.x-.1*p.y);
    float phase=fibre*5.3+.52*sin(fibre*.71)+.28*sin(.149*p.x);
    float2 cell=floor(float2(p.x*1.12,fibre*9.));
    float grain=frac(52.982*frac(dot(cell,float2(.06711056,.00583715))));
    float thin=1.;
#if PIXELSHADER
    thin=1.-smoothstep(.1,.51,fwidth(fibre));
#endif
    float ripple=.026*sin(fibre*1.77)+(.037*cos(phase)+.073*(grain-.5))*thin;
    float seat=1.-smoothstep(99.54,99.821,W.z);
    float plank=.902+ripple;
    if(seat>.001){
     float2 mat=abs(p)-float2(11.25,9.85);
     float2 mat2=abs(p+float2(0.,20.65))-float2(26.52,8.4);
     float2 linen=abs(p-float2(21.94,3.8))-float2(7.31,11.67);
     float gap=min(max(mat.x,mat.y),min(max(mat2.x,mat2.y),max(linen.x,linen.y)));
     float jar=length(p-float2(-32.7,-17.4))-6.52;
     float vase=length(p-float2(25.,-34.4))-3.92;
     float stack=length(p-float2(36.6,-19.14))-3.45;
     float plate=min(length(p-float2(-36.,7.)),length(p-float2(40.,5.)))-6.79;
     float bowl=length(p-float2(-21.,6.35))-6.61;
     float d=min(min(jar,vase),min(stack,min(plate,min(bowl,gap))));
     float shade=.314*(1.-smoothstep(-.4,1.17,d))+.117*(1.-smoothstep(.1,3.11,d));
     plank*=1.-shade*seat;
    }
    float2 q=float2(p.x-clamp(round(p.x/17.5),-1.,1.)*17.5,p.y+20.8);
    float ring=length(q);
    float ringWear=(1.-smoothstep(.014,.38,abs(ring-4.36)))*(.6+.4*sin(1.11*q.x+.78*q.y));
    float rest=(1.-smoothstep(3.43,5.6,ring));
    plank*=1.-(.147*ringWear+.127*rest)*smoothstep(99.75,99.95,W.z);
    return float2(plank,clamp(.407-.071*rest+.34*ripple,.293,.512));""",2,W=w)
  lit(h('return C.rgb*F.x;',C=v,F=maple),h('return F.y;',1,F=maple),.019)
 elif kind=='wood':
  lit(h('return C.rgb*(.73+.17*cos(W.z*4.+sin(W.x*.17)+sin(W.y*.24))+.10*sin(W.z*8.-W.y*.07));',C=v,W=w),.49,.021)
 elif kind=='paint':
  lit(h('return C.rgb*.7;',C=v),.31,.07)
 elif kind=='metal':
  lit(h('return C.rgb*.934+float3(.012,.014,.011);',C=v) if morning else v,h('return .327+.123*frac(sin(dot(floor(W.xyz*1.3),float3(12.7,4.52,18.4)))*924.);' if morning else 'return .235+.063*frac(sin(dot(floor(W.xyz*1.5),float3(22.1,13.4,41.4)))*4121.);',1,W=w),.018,.323 if morning else .72)
 else:
  lit(h('return C.rgb*(.94+.06*frac(sin(dot(floor(W.xyz*1.8),float3(22.1,13.4,41.4)))*4121.));',C=v,W=w),.46,.027)
 # Movable batches share some materials with the static Nanite streetscape.
 if kind in ('metal','clay','brick','wall','wood','oak','plastic','Streetprint','StreetVIprint','paving','fruit','tile','labels','Coldprint','canopy'):
  prop(m,used_with_nanite=True)
 if os.getenv('COMPILE_NOW'):lib.recompile_material(m)
 save(m);log('material '+kind)
cfg=json.loads((root/'Build/city.json').read_text())
kinds=set([o['mat'] for o in cfg['index']]+['sky'])
if os.getenv('MOON_WORLD')=='dawn':kinds.update(os.getenv('ONLY','').split(','))
for k in sorted(kinds):
 if os.getenv('ONLY') and k not in os.getenv('ONLY').split(','):continue
 factory(k)
for zone in ('inside','outside','cabengine','cabwater'):
 import_asset('S_'+zone,root/'Art'/(zone+'.wav'),'Audio')
log('Surfaces complete')
