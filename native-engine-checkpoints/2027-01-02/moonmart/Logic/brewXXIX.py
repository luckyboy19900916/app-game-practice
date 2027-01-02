from pathlib import Path
import unreal as ue
logic={'__name__':'logic','__file__':str(Path(__file__).with_name('build_logic.py'))}
exec(Path(logic['__file__']).read_text(encoding='utf-8-sig'),logic)

# One local frame at the counter. +X is away, +Y right, +Z up in UE cm.
# Only the camera and tabletop are borrowed. All existing missions persist.
groups='Brewcam Brewwork Brewbase Brewpot Brewjug Brewdark Brewpale Brewblack Brewcream Brewcup0 Brewcup1 Brewcup2 Brewtop0 Brewtop1 Brewtop2 Brewsplash'.split()
members={k:'Array of Actor Object Reference' for k in groups}
members.update({k:'Boolean' for k in 'Active Start LastU LastR LastH Pouring Latch Quiet LastSpace'.split()})
members.update({k:'Integer' for k in 'Stage Cup Advice Perfect'.split()})
members.update({k:'Float (double-precision)' for k in 'Duration Measure Wait Dose Band Target Flow Phase Clock Chance Tilt MilkIn Zoom Ladle Rattle'.split()})
def cmd(s):
    return f'(`KismetSystemLibrary.PrintString` "{s}" false true)'
def sound(s,g=.5,f=1.0):
    return f'(`GameplayStatics.PlaySound2D` "/Game/S_Moon{s}.S_Moon{s}" {g} {f})'
def when(name):
    return f'(`PlayerController.IsInputKeyDown` pc (struct :`KeyName` "{name}"))'
def pick(a,b,c):
    return f'(select `bool` (== (`self.Cup`) 0) :`true` {a} :`false` (select `bool` (== (`self.Cup`) 1) :`true` {b} :`false` {c}))'
init='\n'.join(f'(bind first{k} (`GameplayStatics.GetAllActorsWithTag` "MM_{k}")) (set `self.{k}` first{k})' for k in groups)
blank='\n'.join(f'(for vanish (`self.{k}`) (`Actor.SetActorHiddenInGame` vanish true))' for k in groups[2:])
zero='(`KismetMathLibrary.MakeRotator` 0.0 0.0 0.0)'
def item(group,visible='true',pos='(-149 -305 100)',rot=zero,scale=None):
    transform=f'(`Actor.K2_SetActorLocationAndRotation` mesh {pos} {rot} false true)'
    if scale:transform+=f' (`Actor.SetActorScale3D` mesh {scale})'
    return f'(for mesh (`self.{group}`) (`Actor.SetActorHiddenInGame` mesh (not {visible})) (if {visible} {transform}))'
def cups(i):
    done=f'(> (`self.Cup`) {i})'
    show=f'(>= (`self.Cup`) {i})'
    at=f'(`KismetMathLibrary.MakeVector` (+ -149.0 (* slide{i} 20.8)) (+ -305.0 (* slide{i} {(i-1)*17.5:.1f})) (+ 100.0 (* 3.5 (`KismetMathLibrary.Sin` (* slide{i} 3.14159)))))'
    cap=f'(or {done} (and (== (`self.Cup`) {i}) reveal))'
    return f"""(bind slide{i} (select `bool` {done} :`true` 1.0 :`false` (select `bool` reveal :`true` travel :`false` 0.0)))
      (bind place{i} {at})
      {item('Brewcup'+str(i),show,'place'+str(i))}
      {item('Brewtop'+str(i),cap,'place'+str(i))}"""
hud={
 'MMCafe':'(+ 1 (`self.Cup`))', 'MMLid':'(`self.Cup`)','MMBrewLine':'(`self.Advice`)','MMHits':'(`self.Perfect`)',
 'MMDose':'(`self.Measure`)','MMTarget':'(`self.Target`)','MMBand':'(`self.Band`)','MMQuiet':'(`self.Quiet`)'
}
ui='\n'.join(f'(set `/Game/BP_MoonHUD.{k}` panel {v})' for k,v in hud.items())
reset="""
    (set `self.Quiet` false) (set `self.Pouring` false) (set `self.Latch` held)
    (set `self.Cup` 0) (set `self.Stage` 0) (set `self.Advice` 8) (set `self.Perfect` 0)
    (set `self.Wait` 0.0) (set `self.Dose` 0.0) (set `self.Measure` 0.0)
    (set `self.Tilt` 0.0) (set `self.MilkIn` 0.0) (set `self.Zoom` 0.0)
    (set `self.Clock` 0.0)
"""
body=f"""
(event `self.ReceiveBeginPlay`
 (bind opts (`KismetSystemLibrary.GetCommandLine`))
 (set `self.Start` (`KismetSystemLibrary.ParseParam` opts "MoonBrew"))
 {init})
(event `self.ReceiveTick` (params (DeltaSeconds))
 (bind pc (`GameplayStatics.GetPlayerController` 0))
 (bind person (`GameplayStatics.GetPlayerPawn` 0))
 (bind panel (cast `/Game/BP_MoonHUD` (`PlayerController.GetHUD` pc)))
 (if (and (`KismetSystemLibrary.IsValid` person) (`KismetSystemLibrary.IsValid` panel))
  (bind keyU {when('U')}) (bind keyR {when('R')}) (bind keyH {when('H')}) (bind held {when('SpaceBar')})
  (set `self.Duration` (+ (`self.Duration`) DeltaSeconds))
  (bind deliver (and (and held (not (`self.LastSpace`))) (and (`self.Active`) (== (`self.Cup`) 3))))
  (if deliver (set `/Game/BP_MoonHUD.MMRelay` panel true) {cmd('BREW_TO_STREET')})
  (bind canOpen (and (< (`/Game/BP_MoonHUD.MMBoat` panel) 2) (< (`/Game/BP_MoonHUD.MMHint` panel) 3)))
  (if (or deliver (and (and (not (== (`/Game/BP_MoonHUD.MMCafe` panel) 7)) (not (`/Game/BP_MoonHUD.MMShelve` panel))) (and (or (and (`self.Start`) (> (`self.Duration`) 0.26)) (and keyU (not (`self.LastU`)))) (or canOpen (`self.Active`)))))
    (set `self.Start` false)
    (set `self.Active` (not (`self.Active`)))
    (if (`self.Active`)
      {cmd('BREW_ENTER')}
      {reset}
      (`Actor.DisableInput` person pc)
      (for shop (`self.Brewwork`) (`Actor.DisableInput` shop pc))
      (for lens (`self.Brewcam`) (`PlayerController.SetViewTargetWithBlend` pc lens 0.0 "VTBlend_Linear" 0.0 false))
      (else
       {cmd('BREW_LEAVE')}
       (set `/Game/BP_MoonHUD.MMCafe` panel 0)
       {blank}
       (`Actor.EnableInput` person pc)
       (for shop (`self.Brewwork`) (`Actor.EnableInput` shop pc))
       (`PlayerController.SetViewTargetWithBlend` pc person 0.0 "VTBlend_Linear" 0.0 false))))
  (set `self.LastU` keyU)
  (set `self.LastSpace` held)
  (if (`self.Active`)
    (if {when('Escape')} (`KismetSystemLibrary.QuitGame` pc))
    (if (and keyR (not (`self.LastR`))) {reset} {cmd('BREW_RESET')})
    (set `self.LastR` keyR)
    (if (and keyH (not (`self.LastH`))) (set `self.Quiet` (not (`self.Quiet`))))
    (set `self.LastH` keyH)
    (set `self.Clock` (+ (`self.Clock`) DeltaSeconds))
    (if (not held) (set `self.Latch` false))
    (if (> (`self.Wait`) 0.0)
     (set `self.Wait` (- (`self.Wait`) DeltaSeconds))
     (if (<= (`self.Wait`) 0.0)
       (if (== (`self.Stage`) 2)
         (set `self.Cup` (+ (`self.Cup`) 1))
         (set `self.Stage` 0) (set `self.Dose` 0.0)
         {sound('Tile',.36,1.45)}
         (if (== (`self.Cup`) 3)
            (set `self.Advice` 16)
            (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "BREW_FINISHED_" (`self.Perfect`) "") false true)
            {sound('Bell',.64,1.27)}))
       (set `self.Measure` 0.0)
       (if (< (`self.Cup`) 3) (set `self.Advice` (+ 8 (`self.Stage`))))))
    (bind coffee (== (`self.Stage`) 0))
    (set `self.Target` (select `bool` coffee :`true` {pick(.54,.72,.43)} :`false` {pick(.68,.4,.79)}))
    (set `self.Band` {pick(.104,.087,.073)})
    (if (and (< (`self.Cup`) 3) (<= (`self.Wait`) 0.0))
     (if (and held (not (`self.Latch`)))
       (if (not (`self.Pouring`))
          (set `self.Rattle` 0.0) {cmd('BREW_START')})
       (set `self.Pouring` true)
       (set `self.Rattle` (- (`self.Rattle`) DeltaSeconds))
       (if (<= (`self.Rattle`) 0.0)
          (set `self.Rattle` 0.178)
          (`GameplayStatics.PlaySound2D` "/Game/S_MoonDrip.S_MoonDrip" 0.48 (+ 0.91 (* 0.31 (`self.Measure`)))))
       (set `self.Measure` (`KismetMathLibrary.FMin` 1.0 (+ (`self.Measure`) (* DeltaSeconds 0.45)))))
     (if (and (`self.Pouring`) (or (not held) (>= (`self.Measure`) 1.0)))
      (set `self.Pouring` false)
      (set `self.Latch` held)
      (bind offBy (`KismetMathLibrary.Abs` (- (`self.Measure`) (`self.Target`))))
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Double` "" "BREW_RELEASE_" (`self.Measure`) "") false true)
      (if (<= offBy (`self.Band`))
        (bind pure (<= offBy 0.036))
        (if pure (set `self.Perfect` (+ (`self.Perfect`) 1)))
        (set `self.Advice` (select `bool` coffee :`true` (select `bool` pure :`true` 13 :`false` 12) :`false` (select `bool` pure :`true` 15 :`false` 14)))
        (set `self.Wait` (select `bool` coffee :`true` 0.83 :`false` 2.94))
        (if coffee (set `self.Dose` (`self.Measure`)) {sound('Tile',.28,1.88)}
          (else {sound('Bell',.51,1.07)} {cmd('BREW_SERVED')}))
        (set `self.Stage` (+ 1 (`self.Stage`)))
        (set `self.Measure` 0.0)
        (else
          (set `self.Wait` 1.04)
          (set `self.Advice` (select `bool` (< (`self.Measure`) (`self.Target`)) :`true` 10 :`false` 11))
          {sound('Can',.36,.79)} {cmd('BREW_RETRY')}))))
    {ui}
    (bind reveal (== (`self.Stage`) 2))
    (bind finished (== (`self.Cup`) 3))
    (bind serving (or finished reveal))
    (bind sliding (`KismetMathLibrary.FClamp` (- 1.0 (/ (`self.Wait`) 0.73)) 0.0 1.0))
    (bind travel (* sliding sliding (- 3.0 (* 2.0 sliding))))
    (bind flow (`self.Pouring`))
    (bind cream (== (`self.Stage`) 1))
    (bind black (== (`self.Stage`) 0))
    (set `self.MilkIn` (`KismetMathLibrary.FInterpTo` (`self.MilkIn`) (select `bool` (or cream reveal) :`true` 1.0 :`false` 0.0) DeltaSeconds 4.93))
    (set `self.Tilt` (`KismetMathLibrary.FInterpTo` (`self.Tilt`) (select `bool` flow :`true` 1.0 :`false` 0.0) DeltaSeconds 10.35))
    (set `self.Zoom` (`KismetMathLibrary.FInterpTo` (`self.Zoom`) (select `bool` (and reveal (> (`self.Wait`) 0.88)) :`true` 1.0 :`false` (select `bool` flow :`true` 0.28 :`false` 0.0)) DeltaSeconds 3.28))
    (bind now (`self.Clock`))
    (bind z (`self.Zoom`))
    (bind wave (`KismetMathLibrary.Sin` (* now 0.82)))
    (bind tgt (select `bool` finished :`true` -132.0 :`false` -149.0))
    (bind camAt (`KismetMathLibrary.MakeVector` (+ (select `bool` finished :`true` -191.5 :`false` -201.0) (* z 23.4) (* 1.37 wave)) (+ -305.0 (* -3.36 wave) (* 5.6 z)) (+ (select `bool` finished :`true` 151.0 :`false` 146.2) (* -1.9 z))))
    (bind look (`KismetMathLibrary.MakeVector` tgt -305.0 (- 111.3 (* 5.87 z))))
    (for lens (`self.Brewcam`)
      (`Actor.K2_SetActorLocationAndRotation` lens camAt (`KismetMathLibrary.FindLookAtRotation` camAt look) false true)
      (bind glass (cast `CameraComponent` (`Actor.GetComponentByClass` lens "/Script/Engine.CameraComponent")))
      (`CameraComponent.SetFieldOfView` glass (- (select `bool` finished :`true` 54.0 :`false` 62.0) (* 21.25 z))))
    {item('Brewbase')}
    {''.join(cups(i) for i in range(3))}
    (bind frac (`KismetMathLibrary.FClamp` (/ (`self.Measure`) (`self.Target`)) 0.0 1.0))
    (bind base (+ 100.85 (* 6.2 (select `bool` black :`true` (`self.Measure`) :`false` (`self.Dose`)))))
    (bind level (select `bool` black :`true` base :`false` (`KismetMathLibrary.Lerp` base 108.4 frac)))
    (bind foamy (and cream (> (`self.Measure`) 0.038)))
    (bind surf (`KismetMathLibrary.MakeVector` -149.0 -305.0 level))
    (bind span (+ 0.795 (* 0.024 (- level 100.0))))
    (bind radius (`KismetMathLibrary.MakeVector` span span 1.0))
    {item('Brewblack','(and (not (or serving foamy)) (> level 100.91))','surf',zero,'radius')}
    {item('Brewcream','foamy','surf',zero,'radius')}
    (bind tilt (`self.Tilt`))
    (bind lift (- 1.0 tilt))
    (bind ml (`self.MilkIn`))
    (bind dripX (+ -149.0 (* 1.55 (`KismetMathLibrary.Sin` (* now 6.2)))))
    (bind dripY (+ -305.0 (* 1.84 (`KismetMathLibrary.Cos` (* now 6.2)))))
    (bind spout (+ 117.88 (* lift 5.51) (* -1.12 ml)))
    (bind kettle (`KismetMathLibrary.MakeVector` dripX (- dripY (* 2.39 lift) (* 41.0 ml)) spout))
    (bind pitcher (`KismetMathLibrary.MakeVector` dripX (+ dripY (* 2.47 lift) (* 43.0 (- 1.0 ml)) (select `bool` serving :`true` 42.0 :`false` 0.0)) spout))
    (bind rotateL (`KismetMathLibrary.MakeRotator` (* 21.0 tilt) 0.0 0.0))
    (bind rotateR (`KismetMathLibrary.MakeRotator` (* -45.0 tilt) 0.0 0.0))
    (bind jet (`KismetMathLibrary.MakeVector` dripX (select `bool` black :`true` (.y kettle) :`false` (.y pitcher)) level))
    (bind stretch (`KismetMathLibrary.MakeVector` 1.0 1.0 (* 0.05 (+ 0.51 (- spout level)))))
    {item('Brewpot','(and (not serving) (< ml 0.97))','kettle','rotateL')}
    {item('Brewjug','(and (not serving) (> ml 0.03))','pitcher','rotateR')}
    {item('Brewdark','(and flow black)','jet',zero,'stretch')}
    {item('Brewpale','(and flow cream)','jet',zero,'stretch')}
    {item('Brewsplash','flow','jet')}
  )))
"""

logic['build_bp']('BP_Brew',ue.Actor,members,[],body)
