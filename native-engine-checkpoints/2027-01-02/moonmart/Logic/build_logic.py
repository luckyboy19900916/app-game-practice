"""Rebuild the cooked gameplay Blueprints from UE 5.9 Editor command line.
Editor plugins: PythonScriptPlugin, BlueprintToolsets. No runtime plugins.
The mission, HUD, texture and four cues are the only assets needed in /Game.
"""
import unreal as ue
from pathlib import Path
folder=Path(__file__).resolve().parent
lens={'__file__':str(folder/'lens.py')}
exec((folder/'lens.py').read_text(encoding='utf8'),lens)
post={'__file__':str(folder/'postXXIII.py')}
exec((folder/'postXXIII.py').read_text(encoding='utf8'),post)
skiff={'__file__':str(folder/'skiff.py')}
exec((folder/'skiff.py').read_text(encoding='utf8'),skiff)
album={'__file__':str(folder/'albumXX.py')}
exec((folder/'albumXX.py').read_text(encoding='utf8'),album)
album['keys']=album['keys'].replace('(if (and (`self.DawnWorld`)','(if (and (and (not (`self.Mailing`)) (`self.DawnWorld`))')
album['hud']=album['hud'].format(reticle=lens['reticle']())
proof={'__file__':str(folder/'proofXX.py')}
exec((folder/'proofXX.py').read_text(encoding='utf8'),proof)
lens['overlay']=lens['overlay'].replace('(`KismetSystemLibrary.ExecuteConsoleCommand` "Shot")',proof['shutter'])
album['measure']=album['measure'].replace('(set `self.BadCrop` (not accept))','(set `self.BadCrop` (not accept)) (set `self.IsKeeper` accept)')
skiff['keys']=skiff['keys'].replace('(if (not (`self.SailKey`))','(if (and (not (`self.BookOpen`)) (not (`self.SailKey`)))')
lens['gait']=lens['gait'].replace('    (if (>= (`self.StepDistance`) 74.0)',skiff['contact']+'    (if (>= (`self.StepDistance`) 74.0)')
lib=ue.BlueprintEditorLibrary
assets=ue.EditorAssetLibrary
tools=ue.AssetToolsHelpers.get_asset_tools()
graph=ue.get_default_object(ue.BlueprintDslToolset)
ed=ue.get_default_object(ue.BlueprintToolset)

def build_bp(name, parent, members, functions, body):
    path='/Game/'+name
    if assets.does_asset_exist(path):
        asset=ue.load_asset(path)
    else:
        factory=ue.BlueprintFactory()
        factory.set_editor_property('parent_class',parent)
        asset=tools.create_asset(name,'/Game',ue.Blueprint,factory)
    assert asset is not None, name
    names=set(lib.list_member_variable_names(asset,False))
    for key,typ in members.items():
        if key not in names:
            assert lib.add_member_variable(asset,key,lib.pin_type_from_text(typ)),key
    for key in functions:
        if not lib.find_graph(asset,key):
            assert lib.add_function_graph(asset,key),key
    lib.compile_blueprint(asset)
    result=graph.call_method('Write',(asset.get_path_name(),body,''))
    if not result.revision:raise RuntimeError(name+' graph write failed')
    findings=ed.call_method('CompileBlueprint',(asset, True))
    if findings:raise RuntimeError(name+' '+str(findings))
    assert assets.save_loaded_asset(asset,False),name
    ue.log('MOON LOGIC: '+name+' saved '+str(result.revision))
    return asset

def import_file(file):
    task=ue.AssetImportTask()
    src=folder/'Data'/file
    assert src.is_file(),src
    task.set_editor_properties(dict(automated=True, replace_existing=True, save=False, destination_path='/Game', filename=str(src)))
    tools.import_asset_tasks([task])
    asset=ue.load_asset('/Game/'+src.stem)
    if not asset:raise ValueError(file)
    if src.suffix=='.png':
        asset.set_editor_properties(dict(
            compression_settings=ue.TextureCompressionSettings.TC_EDITOR_ICON,
            lod_group=ue.TextureGroup.TEXTUREGROUP_UI,
            filter=ue.TextureFilter.TF_BILINEAR,
            mip_gen_settings=ue.TextureMipGenSettings.TMGS_NO_MIPMAPS,
            never_stream=True, srgb=True))
    assert assets.save_loaded_asset(asset,False),src
    return asset

brew={'__file__':str(folder/'brewUIXXVI.py')}
exec((folder/'brewUIXXVI.py').read_text(encoding='utf8'),brew)
exec((folder/'serveUiXXIX.py').read_text(encoding='utf8'),brew)
def build_hud():
    import_file('T_MoonServe.png')
    import_file('T_MoonBrew.png')
    import_file('T_MoonPier.png')
    import_file('T_MoonBake.png')
    import_file('T_MoonHello.png')
    import_file('T_MoonLens.png')
    import_file('T_MoonSkiff.png')
    import_file('T_MoonDawn.png')
    import_file('T_MoonProof.png')
    import_file('T_MoonPost.png')
    return build_bp('BP_MoonHUD',ue.HUD,{**brew['types'],**post['types'],**proof['picture_types'](),'MMGuide':'Integer','MMSheet':'Integer','MMRight':'Float (double-precision)','MMDown':'Float (double-precision)','MMHint':'Integer','MMHide':'Boolean','MMFlavor':'Integer','MMBun':'Boolean','MMHello':'Integer','MMCard':'Integer','MMFinder':'Boolean','MMBoat':'Integer','MMProgress':'Float (double-precision)'},[], f"""
(event `self.ReceiveDrawHUD` (params (SizeX) (SizeY))
  ; Size the 78-frame Chinese instruction atlas to the current viewport
  (bind w (`KismetMathLibrary.Conv_IntToDouble` SizeX))
  (bind h (`KismetMathLibrary.Conv_IntToDouble` SizeY))
  (bind s (`KismetMathLibrary.FMin` (/ w 1920.0) (/ h 1080.0)))
  (bind row (`KismetMathLibrary.Conv_IntToDouble` (`self.MMHint`)))
  (bind isPaid (== (`self.MMHint`) 8))
  (bind payChoice (or (== (`self.MMHint`) 7) (and isPaid (`self.MMBun`))))
  (bind payY (select `bool` isPaid :`true` 0.666666666667 :`false` (select `bool` (`self.MMBun`) :`true` 0.333333333333 :`false` 0.0)))
  (if (> (`self.MMCafe`) 0)
   {brew['hud']}
   (else
  (if (> (`self.MMPress`) 0)
   {post['hud']}
   (else
  (if (> (`self.MMBook`) 0)
    {proof['hud']}
    (else
    (if (> (`self.MMSheet`) 0)
    {album['hud']}
    (else
  {skiff['hud']}
  (if (< (`self.MMBoat`) 2) {lens['hud']})
  (if (and (< (`self.MMBoat`) 2) (and (not (`self.MMHide`)) (not (`self.MMFinder`))))
   (if (> (`self.MMHello`) 0)
    (`self.DrawTexture` self "/Game/T_MoonHello.T_MoonHello"
       (* s 48.0) (* s 52.0) (* s 576.0) (* s 80.0) 0.0
       (select `bool` (== (`self.MMHello`) 2) :`true` 0.5 :`false` 0.0)
       1.0 0.5 (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0)
       "BLEND_Translucent" 1.0 false 0.0 (0 0)))
   (if payChoice
    (`self.DrawTexture` self "/Game/T_MoonBake.T_MoonBake"
       (- (* w 0.5) (* s 386.0)) (- h (* s 170.0))
       (* s 772.0) (* s 144.0) (/ (`KismetMathLibrary.Conv_IntToDouble` (`self.MMFlavor`)) 3.0) payY 0.333333333333 0.333333333333
       (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0)
       "BLEND_Translucent" 1.0 false 0.0 (0 0))
   (else
    (`self.DrawTexture` self "/Game/T_MoonPier.T_MoonPier"
       (- (* w 0.5) (* s 386.0)) (- h (* s 170.0))
       (* s 772.0) (* s 144.0) (/ (`KismetMathLibrary.Conv_IntToDouble` (`self.MMFlavor`)) 3.0) (/ row 26.0) 0.333333333333 0.038461538461538
       (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0)
       "BLEND_Translucent" 1.0 false 0.0 (0 0))))))))))))))
""")

def build_mission():
    import_file('S_MoonCollar.wav')
    import_file('S_MoonShutter.wav')
    import_file('S_MoonSplash.wav')
    for cue in ['Door','Cooler','Can','Pay','Brake','Drive','Wet','Tile','Bell','Ferry']:
        import_file('S_Moon'+cue+'.wav')
    groups={'Doors':'Door','Chillers':'Cooler','Cars':'Car','Buses':'Bus','BoardL':'Entryl','BoardR':'Entryr','Seats':'Ride'}
    groups.update(Boats='Ferry',Wake='Foam',Chimes='Chime',RainFX='Rain',HumFX='Hum')
    groups.update(Croissants='Bun',Packets='Packet')
    groups.update(FrontWheels='Axlefront',RearWheels='Axleback',StopLights='Stoplamps',TireSpray='Tirespray',TaxiBody='Cabproxy')
    groups.update(MotorFX='Enginehum',WheelFX='Puddles')
    skiff['groups'](groups)
    post['groups'](groups)
    groups.update(RainWalk='Walker',Corgi='Puppy')
    for key in ('Stock','Carry','Mark','Tray','Bill','Paid','Combo','Slip'):
        for i in range(3):groups[key+str(i)]=key+str(i)
    show=['(for item (`self.Croissants`) (`Actor.SetActorHiddenInGame` item (`self.Food`)))',
          '(for item (`self.Packets`) (`Actor.SetActorHiddenInGame` item (not (and (`self.Food`) (and (== (`self.Phase`) 3) nearTill)))))']
    for i in range(3):
        selected=f'(== (`self.Flavor`) {i})'
        for key,condition in {
          'Stock':f'(not (and {selected} (>= (`self.Phase`) 3)))',
          'Mark':f'(and {selected} (== (`self.Phase`) 2))',
          'Tray':f'(and {selected} (and (== (`self.Phase`) 3) (and nearTill (not (`self.Inspect`)))))',
          'Bill':f'(and {selected} (and (not (`self.Food`)) (and (== (`self.Phase`) 3) nearTill)))',
          'Paid':f'(and {selected} (and (not (`self.Food`)) (>= (`self.Phase`) 4)))',
          'Combo':f'(and {selected} (and (`self.Food`) (and (== (`self.Phase`) 3) nearTill)))',
          'Slip':f'(and {selected} (and (`self.Food`) (>= (`self.Phase`) 4)))',
          'Carry':f'(and {selected} (and (not (`self.FinderHeld`)) (or (`self.Inspect`) (and (== (`self.Phase`) 3) (not nearTill)))))'
        }.items():
            action=f'(`Actor.SetActorHiddenInGame` item (not {condition}))'
            if key=='Carry':action+=f' (if {condition} (`Actor.K2_SetActorLocationAndRotation` item hold pose false true))'
            show.append(f'(for item (`self.{key}{i}`) {action})')
    display='\n    '.join(show)
    members={name:'Array of Actor Object Reference' for name in groups}
    lens['variables'](members)
    skiff['variables'](members)
    album['variables'](members)
    post['variables'](members)
    proof['variables'](members)
    members.update(Food='Boolean',FoodGate='Float (double-precision)')
    members.update(WalkerAt='Float (double-precision)',PauseWalk='Float (double-precision)',GreetTime='Float (double-precision)',NearPup='Boolean',MetPup='Boolean',FlavorKeyDown='Boolean')
    members.update(CarVelocity='Float (double-precision)', WheelAngle='Float (double-precision)', YieldWait='Float (double-precision)', Waiting='Boolean', Halted='Boolean')
    members.update({name:'Float (double-precision)' for name in ['DoorOpen','CoolerOpen','DoorOld','CoolerOld','CarY','CarOld','BusClock','BusAt','SlideAt']})
    members.update(InputGate='Float (double-precision)',InspectGate='Float (double-precision)',Flavor='Integer',Inspect='Boolean',Spin='Float (double-precision)',Phase='Integer',MMHint='Integer',PlayerLocation='Vector Structure',HideHints='Boolean')
    init='\n'.join(f'  (bind group{v} (`GameplayStatics.GetAllActorsWithTag` "MM_{v}"))\n  (set `self.{k}` group{v})' for k,v in groups.items())
    members.update(FerryClock='Float (double-precision)',WaveClock='Float (double-precision)',StepDistance='Float (double-precision)',IndoorMix='Float (double-precision)')
    def slide(prefix,group,distance,rate,opening):
        def smooth(n):
            k='(`self.'+prefix+n+'`)'
            return f'(* {k} {k} (- 3.0 (* 2.0 {k})))'
        return f"""
    (set `self.{prefix}Old` (`self.{prefix}Open`))
    (set `self.{prefix}Open` (`KismetMathLibrary.FClamp` (+ (`self.{prefix}Open`)
      (* (select `bool` {opening} :`true` {rate} :`false` -{rate}) DeltaSeconds)) 0.0 1.0))
    (if (!= (`self.{prefix}Open`) (`self.{prefix}Old`))
      (for item (`self.{group}`)
        (`Actor.K2_AddActorWorldOffset` item
          (`KismetMathLibrary.MakeVector` 0.0 (* {distance} (- {smooth('Open')} {smooth('Old')})) 0.0)
          false true)))
"""
    busMove=[]
    for group,ratio in [('Buses','0.0'),('BoardL','-58.0'),('BoardR','58.0'),('Seats','0.0')]:
        busMove.append(f"""(for coach (`self.{group}`)
        (`Actor.SetActorHiddenInGame` coach (< (`self.Phase`) 6))
        (`Actor.K2_SetActorLocationAndRotation` coach 
          (`KismetMathLibrary.MakeVector` 0.0 (+ (`self.BusAt`) (* {ratio} (`self.SlideAt`))) 0.0) 
          (`KismetMathLibrary.MakeRotator` 0.0 0.0 0.0) false true))""" if group!='Seats' else """(for eye (`self.Seats`)
        (`Actor.K2_SetActorLocationAndRotation` eye
          (`KismetMathLibrary.MakeVector` -479.0 (+ (`self.BusAt`) 9.0) 183.0)
          (`KismetMathLibrary.MakeRotator` 0.0 1.5 -14.0) false true))""")
    ride='\n    '.join(busMove)
    return build_bp('BP_Mission',ue.Actor,members,['Interact'],f"""
(event `self.ReceiveBeginPlay`
  ; Input, Chinese HUD and cached actor groups
  (bind pc (`GameplayStatics.GetPlayerController` 0))
  (`self.EnableInput` self pc)
  (`PlayerController.ClientSetHUD` pc "/Game/BP_MoonHUD.BP_MoonHUD_C")
{init}
{lens['init']}
{skiff['init']}
{album['init']}
{proof['init']}
{post['init']}
  (set `self.WalkerAt` -1520.0)
  (set `self.CarVelocity` 260.0)
  (set `self.Flavor` 0))
{lens['keys']}
{skiff['keys']}
{album['keys']}
{proof['keys']}
{post['keys']}
(event `Key|Q` (:`Pressed`
  ; A held key can repeat after 0.205 s at high frame rates. Rearm only on key-up.
  (if (not (`self.FlavorKeyDown`)) (set `self.FlavorKeyDown` true)
    (if (and (== (`self.Phase`) 2) (== (`self.MMHint`) 5))
    (set `self.Flavor` (select `bool` (>= (`self.Flavor`) 2) :`true` 0 :`false` (+ (`self.Flavor`) 1)))
    (`GameplayStatics.PlaySound2D` "/Game/S_MoonCan.S_MoonCan" 0.22)
    (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MOON_FLAVOR_" (`self.Flavor`) "") false true))))
  (:`Released` (set `self.FlavorKeyDown` false)))
(event `Key|G` (:`Pressed`
  (if (and (not (`self.SkiffSailing`)) (and (`self.NearPup`) (not (`self.MetPup`))))
    (set `self.PauseWalk` 2.84)
    (set `self.GreetTime` 2.48)
    (set `self.MetPup` true)
    (`GameplayStatics.PlaySound2D` "/Game/S_MoonCollar.S_MoonCollar" 0.69)
    (`KismetSystemLibrary.PrintString` "MOON_CORGI_HELLO" false true))))
(event `Key|B` (:`Pressed`
  (if (and (<= (`self.FoodGate`) 0.0) (and (== (`self.Phase`) 3) (== (`self.MMHint`) 7)))
    (set `self.FoodGate` 0.21)
    (set `self.Food` (not (`self.Food`)))
    (`GameplayStatics.PlaySound2D` "/Game/S_MoonCan.S_MoonCan" 0.23 0.72)
    (`KismetSystemLibrary.PrintString` (select `bool` (`self.Food`) :`true` "MOON_BAG_ADD" :`false` "MOON_BAG_REMOVE") false true))))
(event `Key|F` (:`Pressed`
  (if (<= (`self.InspectGate`) 0.0) (set `self.InspectGate` 0.285)
    (if (or (>= (`self.Phase`) 9) (and (>= (`self.Phase`) 3) (< (`self.Phase`) 6)))
    (set `self.Inspect` (not (`self.Inspect`)))
    (set `self.Spin` 0.0)
    (`KismetSystemLibrary.PrintString` (select `bool` (`self.Inspect`) :`true` "MOON_INSPECT" :`false` "MOON_CLOSE") false true)))))
(event `Key|E` (:`Pressed`
  (if (and (and (not (`self.SkiffSailing`)) (not (`self.BookOpen`))) (<= (`self.InputGate`) 0.0)) (set `self.InputGate` 0.285)
    (if (not (`self.Mailing`)) (`self.Interact` self)))))
(event `Key|H` (:`Pressed` (if (<= (`self.HGateClock`) 0.0) (set `self.HGateClock` 0.28) (set `self.HideHints` (not (`self.HideHints`))))))
(event `Key|R` (:`Pressed`
    (bind level (`GameplayStatics.GetCurrentLevelName` true))
    (`GameplayStatics.OpenLevel` (`KismetStringLibrary.Conv_StringToName` level) true "")))
(event `Key|Escape` (:`Pressed` (`KismetSystemLibrary.QuitGame` (`GameplayStatics.GetPlayerController` 0) "Quit" false)))
(event `self.ReceiveTick` (params (DeltaSeconds))
  (if (> (`self.InputGate`) 0.0) (set `self.InputGate` (- (`self.InputGate`) DeltaSeconds)))
  (if (> (`self.FoodGate`) 0.0) (set `self.FoodGate` (- (`self.FoodGate`) DeltaSeconds)))
  (if (> (`self.InspectGate`) 0.0) (set `self.InspectGate` (- (`self.InspectGate`) DeltaSeconds)))
  ; Lane center is -540 cm. Query the live player's location from the previous tick.
  ; A little hysteresis keeps the taxi from surging as the player clears the curb.
  (bind taxiActive (< (`self.Phase`) 6))
  (bind forwardGap (- (+ (.y (`self.PlayerLocation`)) 1394.2) (`self.CarY`)))
  (bind lane (and (> (.x (`self.PlayerLocation`)) -994.0) (< (.x (`self.PlayerLocation`)) -362.0)))
  (bind obstruction (and taxiActive (and lane (and (> forwardGap -93.0) (< forwardGap 493.0)))))
  (set `self.YieldWait` (select `bool` obstruction :`true` 0.56 :`false` (`KismetMathLibrary.FMax` 0.0 (- (`self.YieldWait`) DeltaSeconds))))
  (bind braking (> (`self.YieldWait`) 0.0))
  (if (and braking (not (`self.Waiting`))) (`KismetSystemLibrary.PrintString` "MOON_TAXI_BRAKING" false true))
  (if (and (`self.Waiting`) (not braking))
    (`KismetSystemLibrary.PrintString` "MOON_TAXI_RESUME" false true)
    (set `self.Halted` false))
  (set `self.Waiting` braking)
  (bind stopForce (select `bool` (< forwardGap 205.0) :`true` 586.0 :`false` 245.0))
  (bind acceleration (select `bool` braking :`true` (- 0.0 stopForce) :`false` 163.0))
  (set `self.CarVelocity` (`KismetMathLibrary.FClamp` (+ (`self.CarVelocity`) (* acceleration DeltaSeconds)) 0.0 260.0))
  (if (and braking (and (not (`self.Halted`)) (< (`self.CarVelocity`) 0.1)))
    (set `self.Halted` true)
    (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Double` "" "MOON_TAXI_STOP_CM_" forwardGap "") false true))
  (set `self.CarOld` (`self.CarY`))
  (bind travel (* (`self.CarVelocity`) DeltaSeconds))
  (set `self.CarY` (+ (`self.CarY`) travel))
  (if (>= (`self.CarY`) 3700.0) (set `self.CarY` (- (`self.CarY`) 4200.0)))
  (set `self.WheelAngle` (+ (`self.WheelAngle`) (* travel 1.6026804)))
  (if (>= (`self.WheelAngle`) 360.0) (set `self.WheelAngle` (- (`self.WheelAngle`) 360.0)))
  (bind spin (`KismetMathLibrary.MakeRotator` (`self.WheelAngle`) 0.0 0.0))
  (bind vehicleOffset (`KismetMathLibrary.MakeVector` 0.0 (- (`self.CarY`) (`self.CarOld`)) 0.0))
  (for car (`self.Cars`)
    (`Actor.SetActorHiddenInGame` car (not taxiActive))
    (`Actor.K2_AddActorWorldOffset` car vehicleOffset false true))
  (for proxy (`self.TaxiBody`)
    (`Actor.K2_SetActorLocationAndRotation` proxy (`KismetMathLibrary.MakeVector` -540.0 (- (`self.CarY`) 1600.0) (select `bool` taxiActive :`true` 71.0 :`false` -900.0)) (`KismetMathLibrary.MakeRotator` 0.0 0.0 0.0) false true))
  (for wheel (`self.FrontWheels`)
    (`Actor.SetActorHiddenInGame` wheel (not taxiActive))
    (`Actor.K2_SetActorLocationAndRotation` wheel (`KismetMathLibrary.MakeVector` -540.0 (- (`self.CarY`) 1466.3) 36.4) spin false true))
  (for wheel (`self.RearWheels`)
    (`Actor.SetActorHiddenInGame` wheel (not taxiActive))
    (`Actor.K2_SetActorLocationAndRotation` wheel (`KismetMathLibrary.MakeVector` -540.0 (- (`self.CarY`) 1733.7) 36.4) spin false true))
  (for glow (`self.StopLights`)
    (`Actor.SetActorHiddenInGame` glow (not (and taxiActive braking)))
    (`Actor.K2_AddActorWorldOffset` glow vehicleOffset false true))
  (for spray (`self.TireSpray`)
    (`Actor.SetActorHiddenInGame` spray (not (and taxiActive (> (`self.CarVelocity`) 85.0))))
    (`Actor.K2_AddActorWorldOffset` spray vehicleOffset false true))
  ; Ease both doors in world space, including any tagged collision proxies
  {slide('Door','Doors',192.0,1.55,'(> (`self.Phase`) 0)')}
  {slide('Cooler','Chillers',105.0,2.0,'(== (`self.Phase`) 2)')}
  ; Choose the current prompt only when the local player exists
  (bind pawn (`GameplayStatics.GetPlayerPawn` 0))
  (if (`KismetSystemLibrary.IsValid` pawn)
    (bind place (`Actor.K2_GetActorLocation` pawn))
    (bind foot (`KismetMathLibrary.Vector_Distance2D` (`self.PlayerLocation`) place))
    (bind inside (and (> (.x place) 20.0) (< (.x place) 1400.0)))
    {lens['gait']}
    {skiff['tick']}
    {skiff['spray']}
    {album['wait']}
    ; A fixed route on the pavement. Step length and cadence use the same distance.
    (set `self.GreetTime` (`KismetMathLibrary.FMax` 0.0 (- (`self.GreetTime`) DeltaSeconds)))
    (if (> (`self.PauseWalk`) 0.0)
      (set `self.PauseWalk` (- (`self.PauseWalk`) DeltaSeconds))
      (if (<= (`self.PauseWalk`) 0.0)
        (`KismetSystemLibrary.PrintString` "MOON_CORGI_ONWARD" false true))
     (else
      (bind walkNext (+ (`self.WalkerAt`) (* 122.0 DeltaSeconds)))
      (if (and (< (`self.WalkerAt`) -234.0) (>= walkNext -234.0))
        (set `self.WalkerAt` -234.0)
        (set `self.PauseWalk` 7.5)
        (set `self.MetPup` false)
        (`KismetSystemLibrary.PrintString` "MOON_CORGI_WAIT" false true)
        (else
          (set `self.WalkerAt` (select `bool` (> walkNext 1830.0) :`true` -1820.0 :`false` walkNext))))))
    (bind lampDx (- (`KismetMathLibrary.Abs` (`self.WalkerAt`)) 744.0))
    (bind passLamp (`KismetMathLibrary.FClamp` (- 1.0 (/ (* lampDx lampDx) 33489.0)) 0.0 1.0))
    ; Walk along the curb around the flower stall, clear of photographers at the door.
    (bind flowerArc (`KismetMathLibrary.FClamp` (- 1.0 (* 0.00315 (`KismetMathLibrary.Abs` (- (`self.WalkerAt`) 151.0)))) 0.0 1.0))
    (bind petalBend (* 83.0 flowerArc flowerArc (- 3.0 (* 2.0 flowerArc))))
    (bind lampBend (* passLamp passLamp 77.0))
    (bind sideAdjust (+ lampBend petalBend))
    (bind ownerPos (`KismetMathLibrary.MakeVector` (- -226.0 sideAdjust) (`self.WalkerAt`) (`self.GreetTime`)))
    (bind pupPos (`KismetMathLibrary.MakeVector` (- -287.0 (+ (* lampBend 0.43) petalBend)) (+ (`self.WalkerAt`) 93.0) (`self.GreetTime`)))
    (bind upright (`KismetMathLibrary.MakeRotator` 0.0 0.0 0.0))
    (for walker (`self.RainWalk`)
      (`Actor.SetActorHiddenInGame` walker (>= (`self.Phase`) 7))
      (`Actor.K2_SetActorLocationAndRotation` walker ownerPos upright false true))
    (for dog (`self.Corgi`)
      (`Actor.SetActorHiddenInGame` dog (>= (`self.Phase`) 7))
      (`Actor.K2_SetActorLocationAndRotation` dog pupPos upright false true))
    (set `self.NearPup` (and (and (> (`self.PauseWalk`) 0.0) (< (`self.Phase`) 6)) (and (< (.x place) -35.0) (< (`KismetMathLibrary.Vector_Distance2D` pupPos place) 425.0))))
    (bind carpos (`KismetMathLibrary.MakeVector` -540.0 (- (`self.CarY`) 1600.0) 71.0))
    (bind cabdist (`KismetMathLibrary.Vector_Distance2D` place carpos))
    (bind speedRatio (/ (`self.CarVelocity`) 260.0))
    (bind cabnear (`KismetMathLibrary.FClamp` (- 1.0 (/ cabdist 1320.0)) 0.0 1.0))
    (bind eqScale (* (select `bool` taxiActive :`true` 1.0 :`false` 0.0) (- 1.0 (* 0.82 (`self.IndoorMix`))) cabnear cabnear))
    (bind motorGain (* eqScale (+ 0.36 (* speedRatio 0.33))))
    (bind waterGain (* eqScale speedRatio 0.69))
    (bind engineRate (+ 0.87 (* 0.54 speedRatio)))
    (for item (`self.MotorFX`)
      (bind motor (`AmbientSound.AudioComponent` (cast `AmbientSound` item)))
      (`AudioComponent.SetVolumeMultiplier` motor motorGain)
      (`AudioComponent.SetPitchMultiplier` motor engineRate))
    (for item (`self.WheelFX`)
      (`AudioComponent.SetVolumeMultiplier` (`AmbientSound.AudioComponent` (cast `AmbientSound` item)) waterGain))
    (if (and (< (`self.WaveClock`) 16.0) (`KismetSystemLibrary.ParseParam` (`KismetSystemLibrary.GetCommandLine`) "MoonFrames"))
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MOON_CAB_FX_" (`KismetMathLibrary.MakeVector` motorGain waterGain engineRate) "") false true))
    (set `self.IndoorMix` (`KismetMathLibrary.FInterpTo` (`self.IndoorMix`) (select `bool` inside :`true` 1.0 :`false` 0.0) DeltaSeconds 4.7))
    (for item (`self.RainFX`)
      (`AudioComponent.SetVolumeMultiplier` (`AmbientSound.AudioComponent` (cast `AmbientSound` item)) (select `bool` (and (>= (`self.Phase`) 7) (<= (`self.Phase`) 8)) :`true` 0.24 :`false` (select `bool` (`self.DawnWorld`) :`true` (- 0.109 (* (`self.IndoorMix`) 0.071)) :`false` (- 0.57 (* (`self.IndoorMix`) 0.425))))))
    (for item (`self.HumFX`)
      (`AudioComponent.SetVolumeMultiplier` (`AmbientSound.AudioComponent` (cast `AmbientSound` item)) (* (`self.IndoorMix`) 0.41)))
    ; Surface contact is evaluated by the stride pass, before nearby interactions.
    (bind nearDoor (< (`KismetMathLibrary.Vector_Distance2D` (`self.PlayerLocation`) (0 0 0)) 235.0))
    (bind nearCooler (< (`KismetMathLibrary.Vector_Distance2D` (`self.PlayerLocation`) (643 0 0)) 190.0))
    (bind nearTill (< (`KismetMathLibrary.Vector_Distance2D` (`self.PlayerLocation`) (207 -153 0)) 195.0))
    (if (and (== (`self.Phase`) 4) (< (.x (`self.PlayerLocation`)) -135.0))
      (set `self.Phase` 5)
      (`KismetSystemLibrary.PrintString` "MOON_STAGE_5_COMPLETE" false true))
    (bind nearStop (< (`KismetMathLibrary.Vector_Distance2D` (`self.PlayerLocation`) (-199 912 0)) 164.0))
    (if (>= (`self.Phase`) 6)
      (set `self.BusClock` (+ (`self.BusClock`) DeltaSeconds)))
    (if (< (`self.Phase`) 7)
      (bind slow (`KismetMathLibrary.FClamp` (- 1.0 (/ (`self.BusClock`) 4.0)) 0.0 1.0))
      (set `self.BusAt` (+ 1189.0 (* 1930.0 slow slow)))
      (set `self.SlideAt` (`KismetMathLibrary.FClamp` (* (- (`self.BusClock`) 4.05) 1.45) 0.0 1.0))
      (else
        (bind go (`KismetMathLibrary.FClamp` (/ (- (`self.BusClock`) 1.08) 8.2) 0.0 1.0))
        (set `self.BusAt` (- 1189.0 (* 2310.0 go go (- 3.0 (* 2.0 go)))))
        (set `self.SlideAt` (`KismetMathLibrary.FClamp` (- 1.0 (* (`self.BusClock`) 1.44)) 0.0 1.0))
        (if (and (== (`self.Phase`) 7) (> (`self.BusClock`) 9.3))
          (set `self.Phase` 8)
          (`KismetSystemLibrary.PrintString` "MOON_STAGE_8_WINDOW_END" false true))))
    {ride}
    (bind atPier (< (`KismetMathLibrary.Vector_Distance2D` (`self.PlayerLocation`) (12457 -517 0)) 237.0))
    (set `self.WaveClock` (+ (`self.WaveClock`) DeltaSeconds))
    (if (>= (`self.Phase`) 10)
      (set `self.FerryClock` (+ (`self.FerryClock`) DeltaSeconds))
      (if (and (== (`self.Phase`) 10) (> (`self.FerryClock`) 10.0))
        (set `self.Phase` 11)
        (`KismetSystemLibrary.PrintString` "MOON_STAGE_11_NIGHT_COMPLETE" false true)))
    (bind drift (`KismetMathLibrary.FClamp` (/ (- (`self.FerryClock`) 0.81) 18.0) 0.0 1.0))
    (bind tide (`KismetMathLibrary.Sin` (* (`self.WaveClock`) 1.36)))
    (bind pendulum (* 27.0 (`KismetMathLibrary.Sin` (* (`self.FerryClock`) 9.7)) (`KismetMathLibrary.FClamp` (- 1.0 (/ (`self.FerryClock`) 2.71)) 0.0 1.0)))
    (for bell (`self.Chimes`)
      (`Actor.K2_SetActorLocationAndRotation` bell (12542.5 -464.0 218.6) (`KismetMathLibrary.MakeRotator` pendulum 0.0 0.0) false true))
    (for trail (`self.Wake`)
      (`Actor.SetActorHiddenInGame` trail (< drift 0.08))
      (`Actor.K2_SetActorLocationAndRotation` trail
       (`KismetMathLibrary.MakeVector` (+ 12818.0 (* drift 1830.0)) (- -525.0 (* drift drift 5220.0)) -107.0)
       (`KismetMathLibrary.MakeRotator` 0.0 0.0 (* drift 28.0)) false true))
    (for boat (`self.Boats`)
      (`Actor.K2_SetActorLocationAndRotation` boat 
       (`KismetMathLibrary.MakeVector` (+ 12818.0 (* drift 1830.0)) (- -525.0 (* drift drift 5220.0)) (+ -110.0 (* 4.85 tide)))
       (`KismetMathLibrary.MakeRotator` 0.0 (* 0.39 tide) (* drift 28.0)) false true))
    (switch `int` (`self.Phase`)
      (:`0` (set `self.MMHint` (select `bool` nearDoor :`true` 1 :`false` 0)))
      (:`1` (set `self.MMHint` (select `bool` (< (`self.DoorOpen`) 0.99) :`true` 11 :`false` (select `bool` nearCooler :`true` 3 :`false` 2))))
      (:`2` (set `self.MMHint` (select `bool` (< (`self.CoolerOpen`) 0.99) :`true` 4 :`false` (select `bool` nearCooler :`true` 5 :`false` 10))))
      (:`3` (set `self.MMHint` (select `bool` nearTill :`true` 7 :`false` (select `bool` nearCooler :`true` 12 :`false` 6))))
      (:`4` (set `self.MMHint` 8))
      (:`5` (set `self.MMHint` (select `bool` nearStop :`true` 15 :`false` 9)))
      (:`6` (set `self.MMHint` (select `bool` (< (`self.BusClock`) 4.86) :`true` 16 :`false` (select `bool` nearStop :`true` 17 :`false` 20))))
      (:`7` (set `self.MMHint` 18))
      (:`8` (set `self.MMHint` 19))
      (:`9` (set `self.MMHint` (select `bool` atPier :`true` 22 :`false` 21)))
      (:`10` (set `self.MMHint` 23))
      (:`11` (set `self.MMHint` 24)))
    (if (`self.Inspect`)
      (set `self.Spin` (+ (`self.Spin`) (* 32.0 DeltaSeconds)))
      (set `self.MMHint` (select `bool` (== (`self.Phase`) 3) :`true` 13 :`false` 14)))
    (bind mgr (`GameplayStatics.GetPlayerCameraManager` 0))
    (bind rot (`PlayerCameraManager.GetCameraRotation` mgr))
    (bind pos (`PlayerCameraManager.GetCameraLocation` mgr))
    (bind offset (select `bool` (`self.Inspect`) :`true` 0.0 :`false` 19.8))
    (bind down (select `bool` (`self.Inspect`) :`true` 0.0 :`false` -8.0))
    (bind depth (select `bool` (`self.Inspect`) :`true` 26.0 :`false` 37.0))
    (bind hold (+ pos (* (`KismetMathLibrary.GetForwardVector` rot) depth) (* (`KismetMathLibrary.GetRightVector` rot) offset) (* (`KismetMathLibrary.GetUpVector` rot) down)))
    (bind pose (`KismetMathLibrary.ComposeRotators` (`KismetMathLibrary.MakeRotator` 0.0 0.0 (`self.Spin`)) rot))
    {display}
    (bind hud (cast `/Game/BP_MoonHUD` (`PlayerController.GetHUD` (`GameplayStatics.GetPlayerController` 0))))
    (set `/Game/BP_MoonHUD.MMHint` hud (`self.MMHint`))
    (set `/Game/BP_MoonHUD.MMHello` hud (select `bool` (`self.NearPup`) :`true` (select `bool` (`self.MetPup`) :`true` 2 :`false` 1) :`false` 0))
    (set `/Game/BP_MoonHUD.MMBun` hud (`self.Food`))
    (set `/Game/BP_MoonHUD.MMFlavor` hud (`self.Flavor`))
    {proof['before']}
    {album['measure']}
    {lens['overlay']}
    {proof['after']}
    {skiff['overlay']}
    {post['tick']}
    (if (== (`/Game/BP_MoonHUD.MMCafe` hud) 7)
     (for walker (`self.RainWalk`) (`Actor.SetActorHiddenInGame` walker true))
     (for dog (`self.Corgi`) (`Actor.SetActorHiddenInGame` dog true)))))
(fn `Interact`
  ; Only the four highlighted actions advance the mission
  (if (and (== (`self.MMHint`) 1) (== (`self.Phase`) 0))
    (set `self.Phase` 1)
    (`GameplayStatics.PlaySound2D` "/Game/S_MoonDoor.S_MoonDoor" 0.68)
    (`KismetSystemLibrary.PrintString` "MOON_STAGE_1_DOOR" false true)
    (elif (and (== (`self.MMHint`) 3) (== (`self.Phase`) 1))
      (set `self.Phase` 2)
      (`GameplayStatics.PlaySound2D` "/Game/S_MoonCooler.S_MoonCooler" 0.77)
      (`KismetSystemLibrary.PrintString` "MOON_STAGE_2_COOLER" false true)
    (elif (and (== (`self.MMHint`) 5) (== (`self.Phase`) 2))
      (set `self.Phase` 3)
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MOON_PICK_" (`self.Flavor`) "") false true)
      (`GameplayStatics.PlaySound2D` "/Game/S_MoonCan.S_MoonCan" 0.76)
      (`KismetSystemLibrary.PrintString` "MOON_STAGE_3_CAN" false true)
    (elif (and (== (`self.MMHint`) 12) (== (`self.Phase`) 3))
      (set `self.Phase` 2)
      (set `self.Food` false)
      (`GameplayStatics.PlaySound2D` "/Game/S_MoonCooler.S_MoonCooler" 0.58)
      (`KismetSystemLibrary.PrintString` "MOON_RETURN" false true)
    (elif (and (== (`self.MMHint`) 7) (== (`self.Phase`) 3))
      (set `self.Phase` 4)
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MOON_TOTAL_" (+ (select `bool` (== (`self.Flavor`) 0) :`true` 15 :`false` 12) (select `bool` (`self.Food`) :`true` 8 :`false` 0)) "") false true)
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MOON_PAY_" (`self.Flavor`) "") false true)
      (`GameplayStatics.PlaySound2D` "/Game/S_MoonPay.S_MoonPay" 0.7)
      (`KismetSystemLibrary.PrintString` "MOON_STAGE_4_PAID" false true)
    (elif (and (== (`self.MMHint`) 15) (== (`self.Phase`) 5))
      (set `self.BusClock` 0.0)
      (set `self.Phase` 6)
      (`GameplayStatics.PlaySound2D` "/Game/S_MoonBrake.S_MoonBrake" 0.92)
      (`KismetSystemLibrary.PrintString` "MOON_STAGE_6_BUS" false true)
    (elif (and (== (`self.MMHint`) 17) (== (`self.Phase`) 6))
      (set `self.Phase` 7)
      (set `self.BusClock` 0.0)
      (bind userpc (`GameplayStatics.GetPlayerController` 0))
      (`Controller.SetIgnoreMoveInput` userpc true)
      (for viewSeat (`self.Seats`)
        (`PlayerController.SetViewTargetWithBlend` userpc viewSeat 0.0 "VTBlend_Linear" 0.0 false)
        (`PlayerCameraManager.StartCameraFade` (`GameplayStatics.GetPlayerCameraManager` 0) 1.0 0.0 0.55 (struct :`R` 0.0 :`G` 0.0 :`B` 0.0 :`A` 1.0) false false)
        (`KismetSystemLibrary.PrintString` "MOON_VIEW_WINDOW" false true))
      (`GameplayStatics.PlaySound2D` "/Game/S_MoonDrive.S_MoonDrive" 0.87)
      (`KismetSystemLibrary.PrintString` "MOON_STAGE_7_RIDE" false true)
    (elif (and (== (`self.MMHint`) 19) (== (`self.Phase`) 8))
      (set `self.Phase` 9)
      (bind pierpc (`GameplayStatics.GetPlayerController` 0))
      (bind runner (`GameplayStatics.GetPlayerPawn` 0))
      (`Actor.K2_SetActorLocationAndRotation` runner (11344 0 102) (`KismetMathLibrary.MakeRotator` 0.0 0.0 -9.0) false true)
      (`Controller.SetControlRotation` pierpc (`KismetMathLibrary.MakeRotator` 0.0 1.0 -9.0))
      (`PlayerController.SetViewTargetWithBlend` pierpc runner 0.0 "VTBlend_Linear" 0.0 false)
      (`Controller.SetIgnoreMoveInput` pierpc false)
      (`PlayerCameraManager.StartCameraFade` (`GameplayStatics.GetPlayerCameraManager` 0) 1.0 0.0 0.71 (struct :`R` 0.0 :`G` 0.0 :`B` 0.0 :`A` 1.0) false false)
      (`KismetSystemLibrary.PrintString` "MOON_STAGE_9_PARK" false true)
    (elif (and (== (`self.MMHint`) 22) (== (`self.Phase`) 9))
      (set `self.Phase` 10)
      (`GameplayStatics.PlaySound2D` "/Game/S_MoonBell.S_MoonBell" 0.63)
      (`GameplayStatics.PlaySound2D` "/Game/S_MoonFerry.S_MoonFerry" 0.72)
      (`KismetSystemLibrary.PrintString` "MOON_STAGE_10_BELL" false true)))))))))))
""")
def build_all():
    build_hud()
    build_mission()
if __name__=='__main__':build_all()
