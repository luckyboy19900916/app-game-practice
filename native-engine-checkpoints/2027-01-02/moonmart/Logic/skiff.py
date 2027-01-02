"""Paper ferry and street contact logic for UE5.9 Blueprint Toolset.
World positions are centimetres. +Y is downstream. The boat stays inside
a 70 cm strip along the kerb. Four reusable bursts share no clock with rain.
"""
def groups(g):
    g.update(Folded='Paper',Streamer='Stream',Pilot='Canal',Flame='Wick')
    for i in range(4):g['Burst'+str(i)]='Ripple'+str(i)

def variables(m):
    m.update({k:'Float (double-precision)' for k in 'CanalY CanalZ Helm LastHelm WakeTime CanalClock StuckTime SailAgain'.split()})
    m.update({k:'Boolean' for k in 'SkiffSailing SailKey PushWater PushKeyboard Stuck AtPier SkiffBoot SkiffTest SkiffSnag SkiffFrames SkiffShots SkiffGuiding SendCard TookCard GroundTrip SkiffReturn SkiffOff SkiffFirst HeldStart'.split()})
    m.update(SkiffStatus='Integer',SkiffPass='Integer',Knocks='Integer',BurstNext='Integer',BurstOrigin='Vector Structure',SplashNow='Boolean',HeavyRain='Boolean',DriftFrame='Integer')
    for i in range(4):
        m['Age'+str(i)]='Float (double-precision)'
        m['Anchor'+str(i)]='Vector Structure'
        m['Force'+str(i)]='Boolean'

hud="""
  (if (and (not (`self.MMHide`)) (> (`self.MMBoat`) 0))
    (bind smallShip (== (`self.MMBoat`) 1))
    (`self.DrawTexture` self "/Game/T_MoonSkiff.T_MoonSkiff"
      (select `bool` smallShip :`true` (- w (* s 969.6)) :`false` (- (* w 0.5) (* s 460.8)))
      (select `bool` smallShip :`true` (* s 137.0) :`false` (- h (* s 121.0)))
      (* s 921.6) (* s 88.0) 0.0 (* 0.125 (`KismetMathLibrary.Conv_IntToDouble` (- (`self.MMBoat`) 1)))
      1.0 0.125 (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0)
      "BLEND_Translucent" 1.0 false 0.0 (0 0))
    (if (not smallShip)
      (`self.DrawRect` self (struct :`R` 0.023 :`G` 0.069 :`B` 0.088 :`A` 0.92) (- (* w 0.5) (* s 408.0)) (- h (* s 41.0)) (* s 816.0) (* s 6.0))
      (`self.DrawRect` self (struct :`R` 0.35 :`G` 0.91 :`B` 0.71 :`A` 1.0) (- (* w 0.5) (* s 408.0)) (- h (* s 41.0)) (* s 816.0 (`self.MMProgress`)) (* s 6.0))))
"""
init="""
  (set `self.SkiffTest` (`KismetSystemLibrary.ParseParam` options "MoonSkiffTest"))
  (set `self.SkiffBoot` (or (`self.SkiffTest`) (`KismetSystemLibrary.ParseParam` options "MoonSkiff")))
  (set `self.SkiffSnag` (`KismetSystemLibrary.ParseParam` options "MoonSnag"))
  (set `self.SkiffFrames` (`KismetSystemLibrary.ParseParam` options "MoonPaperFilm"))
  (set `self.SkiffShots` (`KismetSystemLibrary.ParseParam` options "MoonPaperShots"))
  (set `self.SendCard` (`KismetSystemLibrary.ParseParam` options "MoonPostcard"))
  (set `self.GroundTrip` (`KismetSystemLibrary.ParseParam` options "MoonGround"))
  (set `self.SkiffFirst` true)
""" + ''.join(f"""
  (set `self.Age{i}` 5.0)
  (for spray (`self.Burst{i}`) (`Actor.SetActorHiddenInGame` spray true))
""" for i in range(4))

keys="""
(event `Key|T`
 (:`Pressed` (if (and (not (`self.Mailing`)) (not (`self.SailKey`)))
    (set `self.SailKey` true)
    (set `self.HeldStart` true)))
 (:`Released` (set `self.SailKey` false)))
(event `Key|LeftMouseButton` (:`Pressed` (set `self.PushWater` true)) (:`Released` (set `self.PushWater` false)))
(event `Key|X` (:`Pressed` (set `self.PushKeyboard` true)) (:`Released` (set `self.PushKeyboard` false)))
"""

# Obstacles are measured from real geometry in kerbXVII and skiffXVII.
# Crossing an edge requires the full hull to be in the correct lane. Once
# alongside it the obstacle constrains lateral motion, so it cannot be clipped.
barriers=[(-489.4,49,1),(-187.,34,0),(187.,49,1),(308.,27,0),(431.6,49,1)]
def current_gate(i,g):
    y,r,outside=g
    lane='(> (`self.Helm`) 0.69)' if outside else '(< (`self.Helm`) 0.31)'
    warning=2 if outside else 3
    msg=4 if outside else 5
    guide='true' if outside else 'false'
    floor='(`KismetMathLibrary.FMax` 0.71 (`self.Helm`))' if outside else '(`KismetMathLibrary.FMin` 0.29 (`self.Helm`))'
    return f"""
       (:`{i}`
          (set `self.SkiffStatus` {warning})
          (if (> (`self.CanalY`) {y-r})
            (if (<= oldY {y-r})
              (if (not {lane})
                 (set `self.CanalY` {y-r})
                 (set `self.Stuck` true)
                 (set `self.SkiffStatus` {msg})))
            (if (not (`self.Stuck`)) (set `self.Helm` {floor})))
          (if (> (`self.CanalY`) {y+r})
            (set `self.SkiffPass` {i+1})
            (`KismetSystemLibrary.PrintString` "MOON_SKIFF_CLEAR_{i+1}" false true))
          (if (`self.SkiffTest`)
            (bind pilotNow{i} (and {guide} (or (> (`self.CanalY`) {y-r-65.0}) (> (`self.SkiffPass`) {i}))))
            (if (and (and pilotNow{i} (not (`self.SkiffGuiding`))) (or (not (`self.SkiffSnag`)) (or (> (`self.StuckTime`) 0.65) (not (== {i} 0)))))
               (set `self.SkiffGuiding` true)
               (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key {'LeftMouseButton' if i!=2 else 'X'}"))
            (if (and (not pilotNow{i}) (`self.SkiffGuiding`))
               (set `self.SkiffGuiding` false)
               (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key LeftMouseButton")
               (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key X"))))
"""

# The contact point stays fixed in XY. Its component Z encodes elapsed
# seconds and strength for the vertex stage and is cancelled before drawing.
def burst(i):
    return f"""
    (if (< (`self.Age{i}`) 1.01)
       (for ring (`self.Burst{i}`)
         (bind anchor{i} (`self.Anchor{i}`))
         (bind phaseZ{i} (+ (* 10.0 (`self.Age{i}`)) (select `bool` (`self.Force{i}`) :`true` 20.0 :`false` 0.0)))
         (`Actor.K2_SetActorLocationAndRotation` ring (`KismetMathLibrary.MakeVector` (.x anchor{i}) (.y anchor{i}) phaseZ{i}) (`KismetMathLibrary.MakeRotator` 0.0 0.0 0.0) false true)
         (`Actor.SetActorHiddenInGame` ring (>= (`self.Age{i}`) 0.96)))
       (set `self.Age{i}` (+ (`self.Age{i}`) DeltaSeconds))
       (if (>= (`self.Age{i}`) 1.01) (for dry (`self.Burst{i}`) (`Actor.SetActorHiddenInGame` dry true))))
"""
contact="""
    (if (and (and (not (`self.SkiffSailing`)) (not seated)) (and (> (.x place) -1243.0) (< (.x place) -323.0)))
      (bind landing (and (not midair) (and (`self.WasAir`) (> (`self.FallStrength`) 0.48))))
      (if (or landing (and walking (>= (`self.StepDistance`) 74.0)))
        (set `self.SplashNow` true)
        (set `self.HeavyRain` (or landing (> (`self.TrackRate`) 275.0)))
        (bind heading (`KismetMathLibrary.MakeRotator` 0.0 0.0 (.yaw facing)))
        (bind bias (select `bool` (`self.StrideRight`) :`true` -10.5 :`false` 10.5))
        (set `self.BurstOrigin` (+ place (* (`KismetMathLibrary.GetRightVector` heading) bias) (* (`KismetMathLibrary.GetForwardVector` heading) (select `bool` landing :`true` 29.0 :`false` 16.0))))
        (if landing
           (`GameplayStatics.PlaySound2D` "/Game/S_MoonSplash.S_MoonSplash" 0.69 0.86)
           (`KismetSystemLibrary.PrintString` "MOON_LAND_WATER" false true))))
"""
spray="""
    (if (`self.SplashNow`)
      (set `self.SplashNow` false)
      (switch `int` (`self.BurstNext`)
"""+''.join(f"""
        (:`{i}`
          (set `self.Anchor{i}` (`self.BurstOrigin`))
          (set `self.Force{i}` (`self.HeavyRain`))
          (set `self.Age{i}` 0.0)
          (set `self.BurstNext` {(i+1)%4}))""" for i in range(4))+""")
      (if (`self.TraceWalk`)
        (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MOON_SPLASH_" (`self.BurstOrigin`) "") false true)))
"""+''.join(burst(i) for i in range(4))
def captures():
    # No frame hooks on a normal play-through.
    s=[]
    for k in [15,53,76,90,105,113,125,134,150,168,184,193,197,201,205,209,216,223,240,247,271,284,342,392,440,469,510,548,613,638,657]:
        s.append(f'(if (== (`self.DriftFrame`) {k}) (`KismetSystemLibrary.ExecuteConsoleCommand` "Shot filename=Canal{k}.png -nosuffix"))')
    return '\n        '.join(s)

tick="""
    (bind skipper (`GameplayStatics.GetPlayerController` 0))
    (if (`self.GroundTrip`)
      (bind sec (`self.WaveClock`))
      (bind footView (`KismetMathLibrary.FClamp` (* (- sec 1.23) 0.74) 0.0 1.0))
      (bind roadRise (`KismetMathLibrary.FClamp` (* (- sec 4.6) 1.11) 0.0 1.0))
      (bind pitchTest (+ (* -80.0 footView) (* 38.5 roadRise)))
      (`Controller.SetControlRotation` skipper (`KismetMathLibrary.MakeRotator` 0.0 pitchTest -18.5)))
    (bind eligible (and (== (`self.Phase`) 0) (not (`self.WalkTour`))))
    (set `self.SkiffStatus` (select `bool` (and eligible (< (`self.WaveClock`) 15.0)) :`true` 1 :`false` 0))
    (if (and (`self.SkiffBoot`) (> (`self.WaveClock`) 2.53))
      (set `self.SkiffBoot` false)
      (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key T"))
    (if (`self.HeldStart`)
      (set `self.SkiffBoot` false)
      (set `self.HeldStart` false)
      (if (`self.SkiffSailing`)
        (set `self.SkiffSailing` false)
        (`Actor.SetActorHiddenInGame` pawn false)
        (`Actor.EnableInput` pawn skipper)
        (`PlayerController.SetViewTargetWithBlend` skipper pawn 0.42 "VTBlend_Cubic" 0.0 false)
        (`KismetSystemLibrary.PrintString` "MOON_SKIFF_EXIT" false true)
        (else (if eligible
          (set `self.SkiffSailing` true)
          (set `self.CanalY` -724.0)
          (set `self.Helm` 0.0)
          (set `self.CanalClock` 0.0)
          (set `self.SkiffPass` 0)
          (set `self.Knocks` 0)
          (set `self.Stuck` false)
          (set `self.StuckTime` 0.0)
          (set `self.AtPier` false)
          (set `self.SailAgain` 0.0)
          (set `self.WakeTime` -1.0)
          (`MovementComponent.StopMovementImmediately` locomotion)
          (`Actor.DisableInput` pawn skipper)
          (`Actor.SetActorHiddenInGame` pawn true)
          (for canal (`self.Pilot`)
             (`PlayerController.SetViewTargetWithBlend` skipper canal 0.70 "VTBlend_Cubic" 0.0 false))
          (`KismetSystemLibrary.PrintString` "MOON_SKIFF_PLAY" false true)))))
    (if (`self.SkiffSailing`)
      (set `self.CanalClock` (+ (`self.CanalClock`) DeltaSeconds))
      (if (and (`self.SkiffFirst`) (> (`self.CanalClock`) 0.2))
        (set `self.SkiffFirst` false)
        (if (or (`self.SkiffTest`) (`KismetSystemLibrary.ParseParam` (`KismetSystemLibrary.GetCommandLine`) "MoonSkiff"))
          (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key T")))
      (set `self.LastHelm` (`self.Helm`))
      (set `self.CanalZ` (`self.CanalY`))
      (bind oldY (`self.CanalZ`))
      (bind downwind (or (`self.PushWater`) (`self.PushKeyboard`)))
      (bind steer (select `bool` (and downwind (not (`self.AtPier`))) :`true` 1.0 :`false` 0.0))
      (set `self.Helm` (`KismetMathLibrary.FInterpTo` (`self.Helm`) steer DeltaSeconds 6.4))
      (bind launch (`KismetMathLibrary.FClamp` (* (- (`self.CanalClock`) 1.05) 1.54) 0.0 1.0))
      (bind speed (* launch (+ 84.5 (* 4.6 (`KismetMathLibrary.Sin` (* oldY 0.019))))))
      (set `self.CanalY` (`KismetMathLibrary.FMin` 639.0 (+ oldY (* speed DeltaSeconds))))
      (set `self.Stuck` false)
      (switch `int` (`self.SkiffPass`)
"""+''.join(current_gate(i,b) for i,b in enumerate(barriers))+"""
        (:`5` (set `self.SkiffStatus` 6)
          (if (and (`self.SkiffTest`) (`self.SkiffGuiding`))
             (set `self.SkiffGuiding` false)
             (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key LeftMouseButton")
             (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key X"))))
      (bind beatBoat (* (`self.CanalClock`) 3.71))
      (bind wiggle (`KismetMathLibrary.Sin` beatBoat))
      (bind slip (`KismetMathLibrary.FClamp` (/ (- (`self.Helm`) (`self.LastHelm`)) safeDelta) -3.5 3.5))
      (bind bx (+ -326.6 (* -34.3 (`self.Helm`)) (* 1.1 wiggle)))
      (bind by (`self.CanalY`))
      (bind rippleP (`KismetMathLibrary.MakeVector` bx (- by 8.6) 0.0))
      (if (`self.Stuck`)
        (if (<= (`self.StuckTime`) 0.0)
          (set `self.Knocks` (+ (`self.Knocks`) 1))
          (`GameplayStatics.PlaySound2D` "/Game/S_MoonSplash.S_MoonSplash" 0.76 0.82)
          (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MOON_SKIFF_HIT_" (`self.SkiffPass`) "") false true)
          (set `self.SplashNow` true) (set `self.HeavyRain` true)
          (set `self.BurstOrigin` (`KismetMathLibrary.MakeVector` bx (+ by 12.0) 0.0)))
        (set `self.StuckTime` (+ (`self.StuckTime`) DeltaSeconds))
        (else
          (if (> (`self.StuckTime`) 0.0)
            (`KismetSystemLibrary.PrintString` "MOON_SKIFF_FREE" false true))
          (set `self.StuckTime` 0.0)))
      (set `self.WakeTime` (- (`self.WakeTime`) DeltaSeconds))
      (if (and (not (`self.AtPier`)) (and (< (`self.WakeTime`) 0.0) (or (> slip 1.67) (< slip -1.67))))
        (set `self.WakeTime` 0.37)
        (set `self.SplashNow` true)
        (set `self.HeavyRain` false)
        (set `self.BurstOrigin` rippleP)
        (`GameplayStatics.PlaySound2D` "/Game/S_MoonSplash.S_MoonSplash" 0.42 1.26)
        (`KismetSystemLibrary.PrintString` "MOON_SKIFF_PUSH" false true))
      (if (>= by 638.99)
        (if (not (`self.AtPier`))
          (set `self.AtPier` true)
          (set `self.SplashNow` true) (set `self.HeavyRain` true)
          (set `self.BurstOrigin` rippleP)
          (`GameplayStatics.PlaySound2D` "/Game/S_MoonBell.S_MoonBell" 0.58 1.14)
          (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MOON_SKIFF_WIN_" (`self.Knocks`) "") false true))
        (set `self.SailAgain` (+ (`self.SailAgain`) DeltaSeconds))
        (set `self.SkiffStatus` (select `bool` (== (`self.Knocks`) 0) :`true` 7 :`false` 8))
        (if (and (`self.SendCard`) (and (not (`self.TookCard`)) (> (`self.SailAgain`) 1.93)))
          (set `self.TookCard` true)
          (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key J"))
        (if (and (`self.TookCard`) (> (`self.SailAgain`) 2.15))
          (set `self.TookCard` false)
          (set `self.SendCard` false)
          (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key J"))
        (if (`self.SkiffTest`)
          (if (and (> (`self.SailAgain`) 2.41) (not (`self.SkiffReturn`)))
            (set `self.SkiffReturn` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key T"))))
      (bind bit (`KismetMathLibrary.FClamp` (* 0.55 (`self.SailAgain`)) 0.0 1.0))
      (bind settle (* bit bit (- 3.0 (* 2.0 bit))))
      (bind floating (+ -1.95 (* 0.21 wiggle) (* 0.12 (`KismetMathLibrary.Sin` (* beatBoat 1.87)))))
      (bind hull (`KismetMathLibrary.MakeVector` bx by floating))
      (bind tilt (`KismetMathLibrary.MakeRotator` (+ (* 2.7 wiggle) (* -2.3 slip)) (+ (* 1.4 wiggle) (* 3.3 slip)) (+ (* wiggle 2.2) (* slip 5.32))))
      (for skiff (`self.Folded`)
        (`Actor.SetActorHiddenInGame` skiff false)
        (`Actor.K2_SetActorLocationAndRotation` skiff hull tilt false true))
      (for lamp (`self.Flame`)
        (`Actor.K2_SetActorLocationAndRotation` lamp (`KismetMathLibrary.MakeVector` bx by (+ floating 9.8)) tilt false true))
      (for stream (`self.Streamer`)
        (`Actor.SetActorHiddenInGame` stream (or (or (`self.AtPier`) (`self.Stuck`)) (< launch 0.22)))
        (`Actor.K2_SetActorLocationAndRotation` stream (`KismetMathLibrary.MakeVector` bx by -0.15) (`KismetMathLibrary.MakeRotator` 0.0 0.0 (* slip 2.33)) false true))
      (bind pan (`KismetMathLibrary.Sin` (* 0.74 (`self.CanalClock`))))
      (bind overhead (`KismetMathLibrary.Lerp` (+ 38.0 (* 8.7 pan)) 25.0 settle))
      (bind camPos (`KismetMathLibrary.MakeVector` (`KismetMathLibrary.Lerp` (+ -408.0 (* 8.0 pan)) -404.0 settle) (+ by -73.0 (* 114.0 settle)) overhead))
      (bind look (`KismetMathLibrary.MakeVector` (`KismetMathLibrary.Lerp` (+ -336.0 (* -9.4 (`self.Helm`))) -329.6 settle) (+ by 19.5 (* 9.5 settle)) (+ 5.8 (* 10.2 settle))))
      (for canal (`self.Pilot`)
        (bind skiffLens (cast `CameraComponent` (`Actor.GetComponentByClass` canal "/Script/Engine.CameraComponent")))
        (`CameraComponent.SetFieldOfView` skiffLens (+ 56.0 (* 13.0 settle) (* -10.0 zoom)))
        (`Actor.K2_SetActorLocationAndRotation` canal camPos (`KismetMathLibrary.FindLookAtRotation` camPos look) false true))
      (if (or (`self.SkiffTest`) (`self.TraceWalk`))
        (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MOON_CANAL_" (`KismetMathLibrary.MakeVector` bx by (* DeltaSeconds 1000.0)) "") false true)))
    (if (not (`self.SkiffSailing`))
      (for skiff (`self.Folded`) (`Actor.SetActorHiddenInGame` skiff true))
      (for stream (`self.Streamer`) (`Actor.SetActorHiddenInGame` stream true))
      (for lamp (`self.Flame`) (`Actor.K2_SetActorLocationAndRotation` lamp (-300 0 -700) (`KismetMathLibrary.MakeRotator` 0.0 0.0 0.0) false true))
      (if (`self.SkiffReturn`)
        (set `self.SailAgain` (+ (`self.SailAgain`) DeltaSeconds))
        (if (and (not (`self.SkiffOff`)) (> (`self.SailAgain`) 2.65))
           (set `self.SkiffOff` true)
           (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key T")
           (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key W"))
        (if (and (`self.SkiffOff`) (> (`self.SailAgain`) 4.87))
           (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key W")
           (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MOON_SKIFF_END_" place "") false true)
           (`KismetSystemLibrary.QuitGame` skipper))))
    (if (and (or (`self.GroundTrip`) (or (`self.SkiffShots`) (`self.SkiffFrames`))) (> (`self.WaveClock`) 1.0))
      (if (`self.SkiffFrames`)
        (bind paperN (`KismetTextLibrary.Conv_TextToString` (`KismetTextLibrary.Conv_IntToText` (`self.DriftFrame`) false false 5 10)))
        (`KismetSystemLibrary.ExecuteConsoleCommand` (`KismetStringLibrary.Concat_StrStr` (`KismetStringLibrary.Concat_StrStr` "Shot filename=Canal_" paperN) ".png -nosuffix"))
        (else
        """+captures()+"""))
      (set `self.DriftFrame` (+ (`self.DriftFrame`) 1)))
"""
overlay="""
    (bind boatHud (select `bool` (or (`self.HideHints`) (or (> (`self.MuteFrames`) 0) (`self.FinderHeld`))) :`true` 0 :`false` (`self.SkiffStatus`)))
    (set `/Game/BP_MoonHUD.MMBoat` hud boatHud)
    (set `/Game/BP_MoonHUD.MMProgress` hud (`KismetMathLibrary.FClamp` (/ (+ (`self.CanalY`) 724.0) 1363.0) 0.0 1.0))
"""
