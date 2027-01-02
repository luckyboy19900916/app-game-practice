"""Camera controls and stride integration for BP_Mission. Distances in cm.
The native first-person camera is attached to a mesh head socket. Recompute
our displacement relative to the unmodified socket anchor, never the player.
"""
def variables(m):
    f='Float (double-precision)'
    m.update({n:f for n in ['LensZoom','LensHint','StrideWeight','MotionGain','LoadIn','Lean','PreviousAngle','FallStrength','OldPace','TrackRate','StrideLength','BaseAngle','PhotoCooldown']})
    m.update({n:'Boolean' for n in ['WantFinder','ViewReady','FinderHeld','SmoothView','StrideRight','WasAir','QuickStep','SnapKey','SnapNow','StableKey','TraceWalk','WalkTour']})
    m.update(ViewHome='Vector Structure',LensRow='Integer',MuteFrames='Integer')

def reticle():
    pieces=[]
    for side in [-1,1]:
        for y in [-1,1]:
            x=side*802-(34 if side==1 else 0)
            yt=y*439-(2 if y==1 else 0)
            pieces.append((x,yt,34,2))
            pieces.append((side*802-(2 if side==1 else 0),y*439-(33 if y==1 else 0),2,33))
    pieces.extend([(-13,-1,7,2),(6,-1,7,2),(-1,-13,2,7),(-1,6,2,7)])
    return '\n      '.join(f'(`self.DrawRect` self (struct :`R` 0.83 :`G` 1.0 :`B` 0.97 :`A` 0.65) (+ (* w 0.5) (* s {x}.0)) (+ (* h 0.5) (* s {y}.0)) (* s {ww}.0) (* s {hh}.0))' for x,y,ww,hh in pieces)

hud="""
  (if (not (`self.MMHide`))
    (if (`self.MMFinder`)
      {marks})
    (if (> (`self.MMCard`) 0)
      (bind small (== (`self.MMCard`) 2))
      (`self.DrawTexture` self "/Game/T_MoonLens.T_MoonLens"
        (select `bool` small :`true` (- (* w 0.5) (* s 268.8)) :`false` (- w (* s 585.6)))
        (select `bool` small :`true` (- h (* s 118.0)) :`false` (* s 52.0))
        (* s 537.6) (* s 76.8) 0.0 (* 0.2 (`KismetMathLibrary.Conv_IntToDouble` (- (`self.MMCard`) 1)))
        1.0 0.2 (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0)
        "BLEND_Translucent" 1.0 false 0.0 (0 0))))
""".format(marks=reticle())

init="""
  (bind options (`KismetSystemLibrary.GetCommandLine`))
  (set `self.LensHint` 5.4)
  (set `self.LensRow` 1)
  (set `self.WalkTour` (`KismetSystemLibrary.ParseParam` options "MoonTour"))
  (set `self.TraceWalk` (`KismetSystemLibrary.ParseParam` options "MoonTrace"))
  (set `self.SmoothView` (`KismetSystemLibrary.ParseParam` options "MoonStable"))
"""
keys="""
(event `Key|RightMouseButton`
 (:`Pressed` (set `self.WantFinder` true))
 (:`Released` (set `self.WantFinder` false)))
(event `Key|V`
 (:`Pressed`
   (if (not (`self.StableKey`))
     (set `self.StableKey` true)
     (set `self.SmoothView` (not (`self.SmoothView`)))
     (set `self.LensHint` 1.48)
     (set `self.LensRow` (select `bool` (`self.SmoothView`) :`true` 3 :`false` 4))
     (`KismetSystemLibrary.PrintString` (select `bool` (`self.SmoothView`) :`true` "MOON_POISE_ON" :`false` "MOON_POISE_OFF") false true)))
 (:`Released` (set `self.StableKey` false)))
(event `Key|J`
 (:`Pressed`
   (if (and (not (`self.SnapKey`)) (<= (`self.PhotoCooldown`) 0.0))
     (set `self.SnapKey` true)
     (set `self.SnapNow` true)))
 (:`Released` (set `self.SnapKey` false)))
(event `Key|LeftShift` (:`Pressed` (set `self.QuickStep` true)) (:`Released` (set `self.QuickStep` false)))
"""
overlay="""
    (set `self.LensHint` (- (`self.LensHint`) DeltaSeconds))
    (set `self.PhotoCooldown` (- (`self.PhotoCooldown`) DeltaSeconds))
    (if (> (`self.MuteFrames`) 0)
      (set `self.MuteFrames` (- (`self.MuteFrames`) 1)))
    (if (`self.SnapNow`)
      (set `self.SnapNow` false)
      (set `self.PhotoCooldown` 0.39)
      (set `self.MuteFrames` 2)
      (set `self.LensHint` 1.27)
      (set `self.LensRow` 5)
      (`GameplayStatics.PlaySound2D` "/Game/S_MoonShutter.S_MoonShutter" 0.63)
      (`KismetSystemLibrary.ExecuteConsoleCommand` "Shot")
      (`KismetSystemLibrary.PrintString` "MOON_SHUTTER" false true))
    (set `/Game/BP_MoonHUD.MMFinder` hud (`self.FinderHeld`))
    (set `/Game/BP_MoonHUD.MMCard` hud
      (select `bool` (> (`self.LensHint`) 0.0) :`true` (`self.LensRow`) :`false` (select `bool` (`self.FinderHeld`) :`true` 2 :`false` 0)))
    (set `/Game/BP_MoonHUD.MMHide` hud (or (`self.HideHints`) (> (`self.MuteFrames`) 0)))
"""

gait="""
    ; Read the viewed character rather than moving the capsule or changing aim.
    (bind camera (cast `CameraComponent` (`Actor.GetComponentByClass` pawn "/Script/Engine.CameraComponent")))
    (bind walkerBody (cast `Character` pawn))
    (bind locomotion (`Character.CharacterMovement` walkerBody))
    (bind facing (`Controller.GetControlRotation` (`GameplayStatics.GetPlayerController` 0)))
    (if (not (`self.ViewReady`))
      (set `self.ViewHome` (`SceneComponent.RelativeLocation` camera))
      (set `self.BaseAngle` (`CameraComponent.FieldOfView` camera))
      (set `self.PreviousAngle` (.yaw facing))
      (set `self.ViewReady` true)
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MOON_HOME_" (`self.ViewHome`) "") false true))
    (bind seated (and (>= (`self.Phase`) 7) (< (`self.Phase`) 9)))
    (bind midair (`NavMovementComponent.IsFalling` locomotion))
    (bind walking (and (not midair) (and (not seated) (< foot 72.0))))
    ; Multiple hardware events can occur in one frame when another key is released.
    ; Commit just the final view state, so shutter confirmation stays visible.
    (if (and (`self.WantFinder`) (not (`self.FinderHeld`)))
      (set `self.FinderHeld` true)
      (set `self.LensHint` 0.0)
      (`KismetSystemLibrary.PrintString` "MOON_LENS_IN" false true))
    (if (and (`self.FinderHeld`) (not (`self.WantFinder`)))
      (set `self.FinderHeld` false)
      (`KismetSystemLibrary.PrintString` "MOON_LENS_OUT" false true))
    (bind press (select `bool` (`self.FinderHeld`) :`true` 1.0 :`false` 0.0))
    (set `self.LensZoom` (`KismetMathLibrary.FInterpTo` (`self.LensZoom`) press DeltaSeconds 11.0))
    (bind zoom (* (`self.LensZoom`) (`self.LensZoom`) (- 3.0 (* 2.0 (`self.LensZoom`)))))
    (if (not (`self.WalkTour`))
      (bind gaitMax (select `bool` (`self.QuickStep`) :`true` 333.0 :`false` (- 182.0 (* 27.0 (`self.IndoorMix`)))))
      (set `CharacterMovementComponent.MaxWalkSpeed` locomotion (`KismetMathLibrary.Lerp` gaitMax 99.0 zoom)))
    ; Keep sub-step distance after contact. Both foot audio and sway use this phase.
    (bind safeDelta (`KismetMathLibrary.FMax` DeltaSeconds 0.001))
    (set `self.TrackRate` (select `bool` walking :`true` (`KismetMathLibrary.FMin` 420.0 (/ foot safeDelta)) :`false` 0.0))
    (set `self.StrideLength` (`KismetMathLibrary.FClamp` (+ 38.0 (* 0.175 (`self.TrackRate`))) 59.0 104.0))
    (if walking (set `self.StepDistance` (+ (`self.StepDistance`) (* foot (/ 74.0 (`self.StrideLength`))))))
    (if (>= (`self.StepDistance`) 74.0)
      (set `self.StepDistance` (- (`self.StepDistance`) 74.0))
      (set `self.StrideRight` (not (`self.StrideRight`)))
      (bind stepTone (select `bool` (`self.StrideRight`) :`true` 0.972 :`false` 1.034))
      (if inside
        (`GameplayStatics.PlaySound2D` "/Game/S_MoonTile.S_MoonTile" 0.29 stepTone)
        (else (`GameplayStatics.PlaySound2D` "/Game/S_MoonWet.S_MoonWet" 0.33 stepTone)))
      (if (or (`self.TraceWalk`) (`KismetSystemLibrary.ParseParam` (`KismetSystemLibrary.GetCommandLine`) "MoonFrames"))
        (`KismetSystemLibrary.PrintString` (select `bool` inside :`true` "MOON_TILE" :`false` "MOON_WET") false true)))
    (set `self.PlayerLocation` place)
    ; Low-pass horizontal transfer and braking. A hard landing has a soft recovery.
    (bind target (`KismetMathLibrary.FClamp` (/ (`self.TrackRate`) 197.0) 0.0 1.30))
    (set `self.StrideWeight` (`KismetMathLibrary.FInterpTo` (`self.StrideWeight`) target DeltaSeconds 10.0))
    (bind yawDiff (`KismetMathLibrary.NormalizeAxis` (- (.yaw facing) (`self.PreviousAngle`))))
    (set `self.Lean` (`KismetMathLibrary.FInterpTo` (`self.Lean`) (`KismetMathLibrary.FClamp` (/ yawDiff (* safeDelta 172.0)) -1.0 1.0) DeltaSeconds 8.5))
    (set `self.PreviousAngle` (.yaw facing))
    (set `self.LoadIn` (`KismetMathLibrary.FInterpTo` (`self.LoadIn`) 0.0 DeltaSeconds 9.0))
    (if midair
      (set `self.FallStrength` (`KismetMathLibrary.FClamp` (/ (.z (`Actor.GetVelocity` pawn)) -310.0) 0.0 1.0))
      (else (if (`self.WasAir`)
        (set `self.LoadIn` (`self.FallStrength`)))))
    (set `self.WasAir` midair)
    (set `self.OldPace` (`KismetMathLibrary.FInterpTo` (`self.OldPace`) (`self.StrideWeight`) DeltaSeconds 5.1))
    (set `self.MotionGain` (`KismetMathLibrary.FInterpTo` (`self.MotionGain`)
      (select `bool` (or seated (`self.SmoothView`)) :`true` 0.0 :`false` (- 1.0 (* 0.961 zoom))) DeltaSeconds 13.0))
    (bind half (* 0.042453954778 (`self.StepDistance`)))
    (bind beat (* 2.0 half))
    (bind power (`self.StrideWeight`))
    (bind side (* (select `bool` (`self.StrideRight`) :`true` 1.0 :`false` -1.0) power (`KismetMathLibrary.Sin` half)))
    (bind easeStop (- (`self.OldPace`) power))
    (bind air (* 0.184 (- 1.0 (* 0.65 power)) (`KismetMathLibrary.Sin` (* 1.71 (`self.WaveClock`)))))
    (bind vertical (+ air (* -1.145 power (`KismetMathLibrary.Cos` (- beat 0.58))) (* -0.18 power (`KismetMathLibrary.Sin` (* 2.0 beat))) (* -2.32 (`self.LoadIn`)) (* -1.09 easeStop)))
    (bind lateral (- (* 1.42 side) (* 1.71 (`self.Lean`))))
    (bind longi (+ (* 0.47 power (`KismetMathLibrary.Sin` beat)) (* 1.8 easeStop)))
    (bind yawOnly (`KismetMathLibrary.MakeRotator` 0.0 0.0 (.yaw facing)))
    (bind inWorld (* (+ (* (`KismetMathLibrary.GetRightVector` yawOnly) lateral)
      (* (`KismetMathLibrary.GetForwardVector` yawOnly) longi) (`KismetMathLibrary.MakeVector` 0.0 0.0 vertical)) (`self.MotionGain`)))
    (bind rig (`SceneComponent.GetSocketTransform` (`SceneComponent.GetAttachParent` camera) "head" "RTS_World"))
    ; Lean over the front of the capsule only for a steep look at the boots.
    (bind tiltDown (`KismetMathLibrary.NormalizeAxis` (.pitch facing)))
    (bind neck (`KismetMathLibrary.FClamp` (/ (- -52.0 tiltDown) 30.0) 0.0 1.0))
    (bind shiftNeck (* 15.9 neck neck (- 3.0 (* 2.0 neck))))
    (bind leaned (+ inWorld (* (`KismetMathLibrary.GetForwardVector` yawOnly) shiftNeck)))
    (bind inRig (`KismetMathLibrary.InverseTransformDirection` rig leaned))
    (`SceneComponent.K2_SetRelativeLocation` camera (+ (`self.ViewHome`) inRig) false true)
    (`CameraComponent.SetFieldOfView` camera (`KismetMathLibrary.Lerp` (`self.BaseAngle`) 43.0 zoom))
    (for seat (`self.Seats`)
      (bind glass (cast `CameraComponent` (`Actor.GetComponentByClass` seat "/Script/Engine.CameraComponent")))
      (`CameraComponent.SetFieldOfView` glass (`KismetMathLibrary.Lerp` 87.0 43.0 zoom)))
    (if (`self.TraceWalk`)
      (bind actual (`KismetMathLibrary.TransformDirection` rig (- (`SceneComponent.RelativeLocation` camera) (`self.ViewHome`))))
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MOON_RIG_" actual "") false true)
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MOON_LIVE_" (`KismetMathLibrary.MakeVector` (`self.TrackRate`) (`self.StepDistance`) (`PlayerCameraManager.GetFOVAngle` (`GameplayStatics.GetPlayerCameraManager` 0))) "") false true))
"""
