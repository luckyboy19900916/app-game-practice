from pathlib import Path
import unreal as ue
logic={'__name__':'logic','__file__':str(Path(__file__).with_name('build_logic.py'))}
exec(Path(logic['__file__']).read_text(encoding='utf-8-sig'),logic)
# Daybreak uses X towards the windows, Y across the street and Z up, in cm.
stops=[(-224,-601,4),(-214,-30,4),(-223,466,4)]
groups=['Brewwork','Tablecam','Runnertray','Choosering','Toastburst','Spillbeads']+[s+str(i) for i in range(3) for s in ['Tableblock','Guest','Guesthead','Guesteye','Guestpaw','Badge','Brewcup','Brewtop']]
members={k:'Array of Actor Object Reference' for k in groups}
members.update({k:'Integer' for k in 'Stars Next Count Note HitTable'.split()})
members.update({k:'Boolean' for k in 'Active Begin Trace Dolly WentIn Paid0 Paid1 Paid2 Stain0 Stain1 Stain2 ShowOff MovingCup Quiet LastPoint LastUse LastOne LastTwo LastThree LastR LastH LastU LastO'.split()})
members.update({k:'Float (double-precision)' for k in 'Elapsed Clock StepDistance Pace LastYaw Lean Slope Tilt Lift Energy Hold Wait Spill Cloud Wave JumpOld'.split()})
members.update({k:'Vector Structure' for k in 'LastPosition Launch'.split()})
init='\n '.join(f'(bind first{k} (`GameplayStatics.GetAllActorsWithTag` "MM_{k}")) (set `self.{k}` first{k})' for k in groups)
blank='\n '.join(f'(for gone (`self.{k}`) (`Actor.SetActorHiddenInGame` gone true))' for k in groups[2:] if not k.startswith('Tableblock'))
def say(s):
 return f'(`KismetSystemLibrary.PrintString` "{s}" false true)'
def snd(n,d=.52,p=1.):
 return f'(`GameplayStatics.PlaySound2D` "/Game/S_Moon{n}.S_Moon{n}" {d} {p})'
def log(s,v,kind='Double'):
 return f'(`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_{kind}` "" "{s}" {v} "") false true)'
def key(s):return f'(`PlayerController.IsInputKeyDown` pc (struct :`KeyName` "{s}"))'
def pick(a,b,c,k='(`self.Next`)'):return f'(select `bool` (== {k} 0) :`true` {a} :`false` (select `bool` (== {k} 1) :`true` {b} :`false` {c}))'
flat='(`KismetMathLibrary.MakeRotator` 0.0 0.0 0.0)'
def item(k,p,angle=flat,visible='true',scale=None):
 x=f'(`Actor.K2_SetActorLocationAndRotation` piece {p} {angle} false true)'
 if scale:x+=f' (`Actor.SetActorScale3D` piece {scale})'
 return f'(for piece (`self.{k}`) (`Actor.SetActorHiddenInGame` piece (not {visible})) (if {visible} {x}))'
def block(i,on):
 x,y,z=stops[i]
 return f'(for proxy (`self.Tableblock{i}`) (`Actor.K2_SetActorLocationAndRotation` proxy ({x+24} {y} {z+68 if on else -995}) {flat} false true))'
def resetButton(i):
 return f'(set `self.Paid{i}` false) (set `self.Stain{i}` false)'
reset=f"""
   (set `self.Next` 0) (set `self.Count` 0) (set `self.Stars` 0)
   (set `self.MovingCup` false) (set `self.Quiet` false)
   (if (`self.Dolly`) (`PlayerController.SetViewTargetWithBlend` pc hero 0.15 "VTBlend_Linear" 0.0 false))
   (set `self.Dolly` false) (set `self.WentIn` false)
   (set `self.Wave` 0.0) (set `self.Clock` 0.0) (set `self.Cloud` -1.0) (set `self.HitTable` -1)
   (set `self.Hold` 0.0) (set `self.StepDistance` 0.0)
   (set `self.Wait` 0.0) (set `self.Spill` -2.0) (set `self.Note` 8)
   (set `self.Pace` 0.0) (set `self.Energy` 0.0) (set `self.Lean` 0.0)
   (set `self.LastUse` tap)
   (set `self.LastYaw` (.yaw (`Controller.GetControlRotation` pc)))
   (set `self.LastPosition` (`Actor.K2_GetActorLocation` hero))
   {''.join(resetButton(i) for i in range(3))}
"""
# Icons over the cup rims on the tray are backed by the actual saucer geometry.
def seat(i):
 x,y,z=stops[i]
 return f"""
     (bind base{i} (`KismetMathLibrary.MakeVector` {x}.0 {y}.0 {z}.0))
     (bind turn{i} (`KismetMathLibrary.FClamp` (* -0.036 (- (.y loc) {y}.0)) -12.0 12.0))
     (bind reward{i} (and (== (`self.HitTable`) {i}) (> (`self.Cloud`) 0.0)))
     (bind lift{i} (select `bool` reward{i} :`true` 1.0 :`false` (select `bool` (== (`self.Next`) {i}) :`true` (select `bool` (> (`self.Wave`) 0.0) :`true` 1.69 :`false` 0.61) :`false` 0.18)))
     (bind bob{i} (`KismetMathLibrary.Sin` (+ (* t 2.91) {i}.0)))
     (bind nod{i} (select `bool` reward{i} :`true` (* -6.65 (`KismetMathLibrary.Abs` (`KismetMathLibrary.Sin` (* 6.42 (`self.Cloud`))))) :`false` (* 2.14 bob{i})))
     (bind head{i} (`KismetMathLibrary.MakeRotator` (* -2.87 bob{i}) nod{i} turn{i}))
     (bind wrist{i} (`KismetMathLibrary.MakeRotator` (* lift{i} 12.4 (`KismetMathLibrary.Sin` (+ (* t 7.14) {i}.0))) 0.0 0.0))
     {item('Guest'+str(i),'base'+str(i))}
     (bind pivot{i} (+ base{i} (`KismetMathLibrary.MakeVector` 59.0 0.0 116.0)))
     (bind gaze{i} (+ pivot{i} (* (`KismetMathLibrary.GetForwardVector` head{i}) -24.0) (* (`KismetMathLibrary.GetUpVector` head{i}) {[24.04,23.81,24.94][i]})))
     (bind flash{i} (`KismetMathLibrary.Abs` (`KismetMathLibrary.Sin` (+ (* t {1.183-i*.104:.3f}) {0.13+1.21*i:.3f}))))
     (bind blink{i} (`KismetMathLibrary.FClamp` (* 11.3 flash{i}) 0.068 1.0))
     {item('Guesthead'+str(i),f'pivot{i}',f'head{i}')}
     {item('Guesteye'+str(i),f'gaze{i}',f'head{i}',scale=f'(`KismetMathLibrary.MakeVector` 1.0 1.0 blink{i})')}
     {item('Guestpaw'+str(i),f'(+ base{i} (`KismetMathLibrary.MakeVector` 55.3 21.6 102.6))',f'wrist{i}')}
     (bind pad{i} (+ base{i} (`KismetMathLibrary.MakeVector` -9.5 0.0 89.01)))
     {item('Badge'+str(i),'pad'+str(i))}
     (bind final{i} (+ pad{i} (`KismetMathLibrary.MakeVector` 0.0 0.0 0.47)))
     (bind goal{i} (+ base{i} (`KismetMathLibrary.MakeVector` 16.0 0.0 125.0)))
     (bind cup{i} {f'(+ platform (* trayRight {(i-1)*18.87:.2f}))' if i!=1 else '(+ platform (* eye 0.35))'})
"""
def aim(i):
 return f"""
       (bind towards{i} (`KismetMathLibrary.Vector_Normal2D` (- goal{i} loc)))
       (bind projected{i} (+ (* (.x eye) (.x towards{i})) (* (.y eye) (.y towards{i}))))"""
def click(i):
 j=(i+1)%3;h=(i+2)%3
 return f"""
       (if (and (> projected{i} 0.936) (and (> projected{i} projected{j}) (> projected{i} projected{h})))
         (if (`self.Paid{i}`)
             (set `self.Note` 20) (set `self.Wait` 1.1) {say('SERVE_PAID_'+str(i))}
             (else
               (set `self.Next` {i}) (set `self.Wait` 0.0)
               (set `self.Wave` 1.13)
               {snd('Tile',.29,1.33+.13*i)}
               {say('SERVE_POINT_'+str(i))} {log('SERVE_DOT_','projected'+str(i))})))"""
def select(i):
 k=['One','Two','Three'][i]
 return f"""(if (and {key(k)} (not (`self.Last{k}`)))
    (if (`self.Paid{i}`)
       (set `self.Note` 20) (set `self.Wait` 1.1) {say('SERVE_PAID_'+str(i))}
       (else (set `self.Next` {i}) (set `self.Wait` 0.0) {snd('Tile',.31,1.53)} {say('SERVE_PICK_'+str(i))})))"""
def award(i):
 j=(i+1)%3;h=(i+2)%3
 return f"""
   (if (== (`self.HitTable`) {i})
      (set `self.Paid{i}` true)
      (if (not (`self.Stain{i}`)) (set `self.Stars` (+ (`self.Stars`) 1)))
      (set `self.Note` (select `bool` (`self.Stain{i}`) :`true` 18 :`false` {15+i}))
      (set `self.Next` (select `bool` (`self.Paid{j}`) :`true` {h} :`false` {j}))
      {log('SERVE_LAND_'+str(i)+'_','final'+str(i),'Vector')}
      {snd('Bell',.46,[1.14,1.33,1.55][i])})"""
def position(i):
 return f"""
    (bind flying{i} (and (`self.MovingCup`) (== (`self.Next`) {i})))
    (bind slide{i} (+ (* (`self.Launch`) (- 1.0 ease)) (* final{i} ease) upCurve))
    (bind pos{i} (select `bool` (`self.Paid{i}`) :`true` final{i} :`false` (select `bool` flying{i} :`true` slide{i} :`false` cup{i})))
    (bind rot{i} (select `bool` (or flying{i} (`self.Paid{i}`)) :`true` {flat} :`false` trayRot))
    (bind shown{i} (or (or flying{i} (`self.Paid{i}`)) (< drop 28.0)))
    {item('Brewcup'+str(i),'pos'+str(i),'rot'+str(i),'shown'+str(i))}
    {item('Brewtop'+str(i),'pos'+str(i),'rot'+str(i),'shown'+str(i))}"""
hud={'MMCafe':'7','MMChosen':'(select `bool` finished :`true` 3 :`false` (`self.Next`))','MMRounds':'(`self.Count`)','MMWobble':'(`self.Energy`)','MMTips':'(`self.Stars`)','MMQuiet':'(`self.Quiet`)','MMNotice':'(`self.Note`)','MMAside':'guide'}
sync='\n'.join(f'(set `/Game/BP_MoonHUD.{k}` panel {v})' for k,v in hud.items())
body=f"""
(event `self.ReceiveBeginPlay`
 (bind params (`KismetSystemLibrary.GetCommandLine`))
 (set `self.Begin` (`KismetSystemLibrary.ParseParam` params "MoonServe"))
 (set `self.Trace` (`KismetSystemLibrary.ParseParam` params "MoonServeLog"))
 {init})
(event `self.ReceiveTick` (params (DeltaSeconds))
 (bind pc (`GameplayStatics.GetPlayerController` 0))
 (bind hero (cast `Character` (`GameplayStatics.GetPlayerPawn` 0)))
 (bind panel (cast `/Game/BP_MoonHUD` (`PlayerController.GetHUD` pc)))
 (if (and (`KismetSystemLibrary.IsValid` hero) (`KismetSystemLibrary.IsValid` panel))
   (bind feet (`Character.CharacterMovement` hero))
   (bind tap (or {key('SpaceBar')} {key('E')}))
   (bind use (and tap (not (`self.LastUse`))))
   (bind left (and {key('U')} (not (`self.LastU`))))
   (bind noMission (and (and (== (`/Game/BP_MoonHUD.MMCafe` panel) 0) (== (`/Game/BP_MoonHUD.MMPress` panel) 0)) (and (and (< (`/Game/BP_MoonHUD.MMBoat` panel) 2) (== (`/Game/BP_MoonHUD.MMBook` panel) 0)) (< (`/Game/BP_MoonHUD.MMHint` panel) 3))))
   (set `self.Elapsed` (+ (`self.Elapsed`) DeltaSeconds))
   (if (not {key('U')}) (set `/Game/BP_MoonHUD.MMShelve` panel false))
   (bind automatic (and (`self.Begin`) (> (`self.Elapsed`) 0.56)))
   (bind toggle (and {key('O')} (not (`self.LastO`))))
   (if (and (not (`self.Active`)) (or (`/Game/BP_MoonHUD.MMRelay` panel) (or automatic (and toggle noMission))))
    (set `self.Active` true)
    (`Actor.SetActorHiddenInGame` hero true)
    (set `self.Begin` false) (set `self.WentIn` false)
    (for shop (`self.Brewwork`) (`Actor.DisableInput` shop pc))
    (if (or (`/Game/BP_MoonHUD.MMRelay` panel) (> (.x (`Actor.K2_GetActorLocation` hero)) -299.0))
       (`Actor.K2_SetActorLocationAndRotation` hero (-376 -287 99) {flat} false true)
       (`Controller.SetControlRotation` pc (`KismetMathLibrary.MakeRotator` 0.0 -5.0 -52.0)))
    (set `/Game/BP_MoonHUD.MMRelay` panel false)
    (set `self.JumpOld` (`CharacterMovementComponent.JumpZVelocity` feet))
    (set `CharacterMovementComponent.JumpZVelocity` feet 0.0)
    {''.join(block(i,True) for i in range(3))}
    {reset}
    {say('SERVE_ENTER')} {snd('Tile',.53,1.01)})
   (if (and (`self.Active`) left)
     (if (`self.Dolly`) (`PlayerController.SetViewTargetWithBlend` pc hero 0.0 "VTBlend_Linear" 0.0 false))
     (set `self.Dolly` false)
     (set `self.Active` false)
     (`Actor.SetActorHiddenInGame` hero false)
     (set `/Game/BP_MoonHUD.MMShelve` panel true)
     (set `/Game/BP_MoonHUD.MMCafe` panel 0)
     (set `CharacterMovementComponent.JumpZVelocity` feet (`self.JumpOld`))
     (set `CharacterMovementComponent.MaxWalkSpeed` feet 182.0)
     (for shop (`self.Brewwork`) (`Actor.EnableInput` shop pc))
     {''.join(block(i,False) for i in range(3))}
     {blank}
     {say('SERVE_LEAVE')})
   (if (`self.Active`)
     (if {key('Escape')} (`KismetSystemLibrary.QuitGame` pc))
     (if (and {key('H')} (not (`self.LastH`))) (set `self.Quiet` (not (`self.Quiet`))) {say('SERVE_TOGGLE')})
     (if (and {key('R')} (not (`self.LastR`))) {reset} {say('SERVE_RESET')})
     (bind dt (`KismetMathLibrary.FClamp` DeltaSeconds 0.001 0.075))
     (set `self.Clock` (+ (`self.Clock`) dt))
     (bind t (`self.Clock`))
     (bind loc (`Actor.K2_GetActorLocation` hero))
     (bind facing (`Controller.GetControlRotation` pc))
     (bind gaze (`PlayerCameraManager.GetCameraLocation` (`GameplayStatics.GetPlayerCameraManager` 0)))
     (bind eye (`KismetMathLibrary.GetForwardVector` facing))
     (bind right (`KismetMathLibrary.GetRightVector` facing))
     (bind up (`KismetMathLibrary.GetUpVector` facing))
     (bind careful {key('RightMouseButton')})
     (bind run {key('LeftShift')})
     (bind locked (or (`self.Dolly`) (or (`self.MovingCup`) (> (`self.Spill`) 0.0))))
     (set `CharacterMovementComponent.MaxWalkSpeed` feet (select `bool` locked :`true` 0.0 :`false` (select `bool` careful :`true` 95.0 :`false` (select `bool` run :`true` 348.0 :`false` 188.0))))
     (bind step (`KismetMathLibrary.Vector_Distance2D` loc (`self.LastPosition`)))
     (bind speed (`KismetMathLibrary.FClamp` (/ step (`KismetMathLibrary.FMax` DeltaSeconds 0.001)) 0.0 370.0))
     (bind yaw (`KismetMathLibrary.NormalizeAxis` (- (.yaw facing) (`self.LastYaw`))))
     (bind angular (`KismetMathLibrary.FClamp` (/ yaw (* dt 177.0)) -1.0 1.0))
     (set `self.Lean` (`KismetMathLibrary.FInterpTo` (`self.Lean`) angular dt 5.67))
     (set `self.Pace` (`KismetMathLibrary.FInterpTo` (`self.Pace`) (/ speed 188.0) dt 9.7))
     (set `self.StepDistance` (+ (`self.StepDistance`) step))
     (bind walk (* (`self.StepDistance`) 0.044))
     (bind swing (* (`self.Pace`) (`KismetMathLibrary.Sin` walk)))
     (bind bob (* (`self.Pace`) (`KismetMathLibrary.Sin` (* walk 2.0))))
     (set `self.Spill` (- (`self.Spill`) dt))
     (set `self.Cloud` (- (`self.Cloud`) dt))
     (set `self.Wait` (- (`self.Wait`) dt))
     (set `self.Wave` (- (`self.Wave`) dt))
     (bind wobble (* (`KismetMathLibrary.Abs` (`self.Lean`)) 0.58))
     (bind strain (+ (* 0.243 (`self.Pace`)) (* 0.77 (`KismetMathLibrary.FMax` 0.0 (- (`self.Pace`) 1.05))) wobble))
     (set `self.Energy` (`KismetMathLibrary.FClamp` (`KismetMathLibrary.FInterpTo` (`self.Energy`) strain dt 3.5) 0.0 1.0))
     (bind finished (== (`self.Count`) 3))
     (bind dropping (`KismetMathLibrary.FClamp` (* 2.0 (- 1.33 (`self.Cloud`))) 0.0 1.0))
     (bind dipping (select `bool` (`self.MovingCup`) :`true` (`KismetMathLibrary.FClamp` (* 2.38 (`self.Hold`)) 0.0 1.0) :`false` (`KismetMathLibrary.FClamp` (* 1.96 (+ 0.47 (`self.Cloud`))) 0.0 1.0)))
     (bind drop (select `bool` finished :`true` 62.0 :`false` (* 38.0 dipping)))
     (bind tilt (+ (* 4.35 (`self.Lean`)) (* 0.94 swing) (* 6.7 (`KismetMathLibrary.FMax` 0.0 (`self.Spill`)))))
     (bind slope (+ 9.8 (* 0.38 bob) (* 0.93 (`self.Pace`))))
     (bind trayRot (`KismetMathLibrary.ComposeRotators` (`KismetMathLibrary.MakeRotator` tilt slope 0.0) facing))
     (bind trayRight (`KismetMathLibrary.GetRightVector` trayRot))
     (bind platform (+ gaze (* eye 59.3) (* right (+ (* 0.49 swing) (* 1.65 (`self.Lean`)))) (* up (- (+ -25.7 (* 0.48 bob) (* 0.19 (`KismetMathLibrary.Sin` (* t 2.41)))) drop))))
     {''.join(seat(i) for i in range(3))}
     (if (and (not (`self.Dolly`)) (and (not finished) (not (`self.MovingCup`))))
       {''.join(select(i) for i in range(3))}
       (if (and {key('LeftMouseButton')} (not (`self.LastPoint`)))
         {''.join(aim(i) for i in range(3))}
         {''.join(click(i) for i in range(3))}))
     (bind chosen {pick('goal0','goal1','goal2')})
     (bind palm {pick('cup0','cup1','cup2')})
     (bind diff (- chosen loc))
     (bind dist (`KismetMathLibrary.Vector_Distance2D` loc chosen))
     (bind dir (`KismetMathLibrary.Vector_Normal2D` diff))
     (bind steer (+ (* (.x right) (.x dir)) (* (.y right) (.y dir))))
     (bind center (+ (* (.x eye) (.x dir)) (* (.y eye) (.y dir))))
     (bind guide (select `bool` (> center 0.91) :`true` 28 :`false` (select `bool` (< steer 0.0) :`true` 27 :`false` 29)))
     (bind near (and (< dist 193.0) (< (.x loc) -278.0)))
     (bind aligned (> center 0.768))
     (bind calm (and (< speed 72.0) (< (`self.Energy`) 0.37)))
     (bind ready (and (and near aligned) (and calm (<= (`self.Spill`) 0.0))))
     (if (and (not (`self.Dolly`)) (and (not finished) (not (`self.MovingCup`))))
        (if (and (>= (`self.Energy`) 0.934) (<= (`self.Spill`) -0.52))
           (set `self.Spill` 0.675) (set `self.Energy` 0.33)
           {''.join(f'(if (== (`self.Next`) {i}) (set `self.Stain{i}` true))' for i in range(3))}
           (set `self.Wait` 1.35) (set `self.Note` 12)
           {snd('Splash',.47,1.28)} {log('SERVE_SPILL_','(`self.Next`)','Int')})
        (if (<= (`self.Wait`) 0.0)
          (set `self.Note` (select `bool` ready :`true` 10 :`false`
             (select `bool` near :`true` (select `bool` aligned :`true` 11 :`false` 14) :`false`
                (select `bool` (> (`self.Pace`) 1.29) :`true` 30 :`false`
                  (select `bool` (< dist 335.0) :`true` 9 :`false` 8))))))
        (if use
          (if ready
            (set `self.MovingCup` true)
            (set `self.Hold` 0.0)
            (set `self.HitTable` (`self.Next`))
            (set `self.Launch` palm)
            (set `self.WentIn` false)
            (set `self.Note` 21) (set `self.Wait` 0.0)
            (`MovementComponent.StopMovementImmediately` feet)
            {log('SERVE_HANDOFF_','(`self.Next`)','Int')}
            {log('SERVE_LOC_','loc','Vector')}{log('SERVE_CAM_','eye','Vector')}
            {log('SERVE_RANGE_','dist')}{log('SERVE_FACE_','center')}{log('SERVE_SWAY_','(`self.Energy`)')}{log('SERVE_SPEED_','speed')}
            {snd('Tile',.32,1.37)}
           (else
             (set `self.Wait` 0.87)
             (set `self.Note` (select `bool` near :`true` (select `bool` aligned :`true` 11 :`false` 14) :`false` 13))
             {say('SERVE_REJECT')} {snd('Can',.22,.68)}))))
     (if (`self.MovingCup`)
       (set `self.Hold` (+ (`self.Hold`) dt))
       (if (and (not (`self.WentIn`)) (>= (`self.Hold`) 0.234))
           (set `self.WentIn` true)
           (set `self.Dolly` true)
           (bind frame {pick('base0','base1','base2')})
           (bind stand (+ frame (`KismetMathLibrary.MakeVector` -153.0 {pick('-27.0','28.0','-24.0')} 145.8)))
           (bind focus (+ frame (`KismetMathLibrary.MakeVector` 25.0 0.0 126.2)))
           (for cam (`self.Tablecam`)
             (`Actor.K2_SetActorLocationAndRotation` cam stand (`KismetMathLibrary.FindLookAtRotation` stand focus) false true)
             (`PlayerController.SetViewTargetWithBlend` pc cam 0.62 "VTBlend_Cubic" 2.0 true)))
       (if (>= (`self.Hold`) 0.812)
          (set `self.MovingCup` false)
          (set `self.Wait` 1.57)
          (set `self.Cloud` 1.436)
          (set `self.Count` (+ (`self.Count`) 1))
          {''.join(award(i) for i in range(3))}
          (if (== (`self.Count`) 3)
            {log('SERVE_COMPLETE_','(`self.Stars`)','Int')}
            {log('SERVE_CLOCK_','t')}
            {snd('Pay',.56,1.09)})))
     (if (and (`self.Dolly`) (and (not (`self.MovingCup`)) (< (`self.Cloud`) 0.043)))
       (set `self.Dolly` false)
       (`PlayerController.SetViewTargetWithBlend` pc hero 0.53 "VTBlend_Cubic" 2.0 false))
     (if (and finished (not (`self.Dolly`))) (set `self.Note` 19))
     (if (and (not (`self.Dolly`)) (and (>= (`self.Note`) 15) (<= (`self.Note`) 18))) (set `self.Note` 22) (set `self.Wait` 0.0))
     (bind phase (`KismetMathLibrary.FClamp` (/ (`self.Hold`) 0.812) 0.0 1.0))
     (bind ease (* phase phase (- 3.0 (* 2.0 phase))))
     (bind upCurve (`KismetMathLibrary.MakeVector` 0.0 0.0 (* 13.7 (`KismetMathLibrary.Sin` (* 3.14159265 phase)))))
     {''.join(position(i) for i in range(3))}
     {item('Runnertray','platform','trayRot','(< drop 28.0)')}
     {item('Choosering','palm','trayRot','(and (not (`self.Dolly`)) (and (not finished) (not (`self.MovingCup`))))')}
     (bind rainAt (`KismetMathLibrary.FClamp` (- 0.675 (`self.Spill`)) 0.0 0.675))
     (bind trail (+ palm (* right (* rainAt 26.0)) (* up (- (+ 9.5 (* 83.0 rainAt)) (* 263.0 rainAt rainAt)))))
     {item('Spillbeads','trail','trayRot','(> (`self.Spill`) 0.0)')}
     (bind place {pick('final0','final1','final2','(`self.HitTable`)')})
     (bind arc (- 1.436 (`self.Cloud`)))
     (bind toast (+ place (`KismetMathLibrary.MakeVector` 0.0 0.0 (+ 6.0 (* 35.0 arc)))))
     (bind spin (`KismetMathLibrary.MakeRotator` 0.0 0.0 (* 82.0 arc)))
     (bind scale (`KismetMathLibrary.FClamp` (* 1.1 (`KismetMathLibrary.Sin` (* 3.91 arc))) 0.02 1.11))
     {item('Toastburst','toast','spin','(and (> (`self.Cloud`) 0.63) (> arc 0.0))','(`KismetMathLibrary.MakeVector` scale scale scale)')}
     {sync}
     (if (`self.Trace`) {log('SERVE_DT_','DeltaSeconds')})
     (set `self.LastPosition` loc)
     (set `self.LastYaw` (.yaw facing)))
   (set `self.LastU` {key('U')})
   (set `self.LastPoint` {key('LeftMouseButton')})
   (set `self.LastH` {key('H')})
   (set `self.LastR` {key('R')})
   (set `self.LastO` {key('O')})
   (set `self.LastOne` {key('One')})
   (set `self.LastTwo` {key('Two')})
   (set `self.LastThree` {key('Three')})
   (set `self.LastUse` tap)))
"""
Path(logic['__file__']).resolve().parent.parent.joinpath('QA','serve.dsl').write_text(body,encoding='utf8')
logic['build_bp']('BP_Serve',ue.Actor,members,[],body)
