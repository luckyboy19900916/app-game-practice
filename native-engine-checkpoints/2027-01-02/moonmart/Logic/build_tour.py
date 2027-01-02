"""Optional Development-only playback helper. Pass -MoonTour to opt in.
-MoonFrames requests every game frame from t=1.5 s. -MoonShots saves waypoints.
Normal playback writes no screenshots.
-MoonClean toggles the native HUD off. Use with -benchmark -fps=30.
"""
from pathlib import Path
import unreal as ue
folder=Path(__file__).resolve().parent
logic={'__file__':str(folder/'build_logic.py'),'__name__':'logic'}
exec(Path(logic['__file__']).read_text(encoding='utf-8-sig'),logic)
# World X and Y, world point to look toward, hold seconds, trigger time, press E
stops=[
    (-1150,385,0,0,194,3.65,2.25,False),
    (-784,166,-545,-283,87,1.85,1.40,False),
    (-322,95,-547,-175,83,6.74,3.02,False),
    (-156,0,-4,-9,146,1.68,.75,True),
    (133,0,643,0,203,.01,0,False),
    (332,-21,656,-305,133,1.36,.98,False),
    (526,0,660,0,136,1.62,.74,True),
    (526,0,680,0,126,1.84,1.08,True),
    (526,0,645,-7,146,2.24,.83,False),
    (526,0,203,-185,129,1.42,1.05,False),
    (131,-27,222,-104,140,2.47,1.89,False),
    (135,-215,236,-198,135,1.96,1.03,True),
    (142,-228,235,-232,144,1.71,1.10,False),
    (118,-102,220,-100,143,1.66,1.22,False),
    (-293,32,-745,120,151,.12,.1,False),
    (-293,32,-142,-449,94,1.62,1.22,False),
    (-293,32,50,-29,181,2.25,1.65,False),
    (-178,43,-162,895,166,.02,0,False),
    (-169,671,-121,913,154,.1,.05,False),
    (-164,750,-117,915,152,.02,0,False),
    (-258,909,-103,912,143,1.97,1.36,True),
    (-224,909,-438,1664,158,2.12,1.5,False),
    (-223,909,-409,1019,154,3.36,2.95,False),
    (-223,909,-440,909,146,1.72,.91,True),
    (-223,909,-440,909,146,4.45,3.79,False),
    (-223,909,-440,909,146,3.9,1.61,False),
    (-223,909,-440,909,146,2.91,1.62,True),
    (11344,0,12800,107,199,2.21,1.62,False),
    (11946,96,12800,-476,126,1.67,1.15,False),
    (12341,15,12831,-626,121,2.18,1.62,False),
    (12411,-477,12803,-537,163,2.04,1.33,True),
    (12411,-477,13316,-863,124,4.2,3.12,False),
    (12411,-477,13690,-1455,109,5.38,4.53,False),
    (12411,-477,14300,-2950,132,3.75,2.72,False)
]
def coords(i,s):
    x,y,tx,ty,tz,stay,point,key=s
    return f"""
    (:`{i}`
      (set `self.Destination` ({x} {y} 0))
      (set `self.LookTarget` ({tx} {ty} {tz}))
      (set `self.HoldTime` {stay})
      (set `self.CueTime` {point})
      (set `self.PressKey` {str(key).lower()}))"""
def test_walk():
    # A QA path with no teleport or controller rotation, all inputs to the real player.
    events=[(1.55,'+key W'),(1.38,'+key LeftShift'),(.42,'+key SpaceBar'),(.12,'-key SpaceBar'),
            (.52,'-key LeftShift'),(.29,'-key W'),(.6,'+key V'),(.38,'-key V'),(.14,'+key W'),
            (.92,'-key W'),(.29,'+key RightMouseButton'),(.64,'+key J'),(.36,'-key J'),
            (.22,'-key RightMouseButton'),(.52,'+key V'),(.12,'-key V')]
    return '\n'.join(f'(`KismetSystemLibrary.Delay` {dt}) (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.{key}")' for dt,key in events)
def build_tour():
    members={k:'Boolean' for k in ['NightTrip','RecordFrames','PressKey','CueReached','KeyHeld','SelectOnce','SelectTwice','Examined','PutBack','FirstF','NextF','LastQ','FinalTake']}
    members.update({k:'Float (double-precision)' for k in ['HoldTime','CueTime','Waited','Elapsed']})
    members.update(Step='Integer',Frame='Integer',Destination='Vector Structure',LookTarget='Vector Structure')
    members.update(TryBun='Boolean',UndoBun='Boolean',BagPress='Boolean',BagUndo='Boolean',TakeShots='Boolean')
    members.update(SaidHello='Boolean',DogPhoto='Boolean',SkipGreeting='Boolean')
    members.update({n:'Boolean' for n in ['PhotoTrip','SavePhotos','VisitFlower','PupClose','PupSnap','PupRelease','PupBack','PetalClose','PetalSnap','PetalRelease','PetalBack','Framed']})
    return logic['build_bp']('BP_MoonTour',ue.Actor,members,['SelectStop'],f"""
(fn `SelectStop`
  (switch `int` (`self.Step`)
  {''.join(coords(i,s) for i,s in enumerate(stops))}))
(event `self.ReceiveBeginPlay`
  ; Disabled during ordinary gameplay
  (bind cmd (`KismetSystemLibrary.GetCommandLine`))
  (if (`KismetSystemLibrary.ParseParam` cmd "MoonTour")
    (set `self.SavePhotos` (`KismetSystemLibrary.ParseParam` cmd "MoonPhotos"))
    (set `self.PhotoTrip` (or (`self.SavePhotos`) (`KismetSystemLibrary.ParseParam` cmd "MoonLens")))
    (set `self.SelectTwice` (`KismetSystemLibrary.ParseParam` cmd "MoonPomelo"))
    (set `self.SelectOnce` (or (`self.SelectTwice`) (`KismetSystemLibrary.ParseParam` cmd "MoonLime")))
    (set `self.PutBack` (`KismetSystemLibrary.ParseParam` cmd "MoonReturn"))
    (set `self.UndoBun` (`KismetSystemLibrary.ParseParam` cmd "MoonUndo"))
    (set `self.TryBun` (or (`self.UndoBun`) (`KismetSystemLibrary.ParseParam` cmd "MoonBun")))
    (set `self.NightTrip` (`KismetSystemLibrary.ParseParam` cmd "MoonNight"))
    (set `self.RecordFrames` (`KismetSystemLibrary.ParseParam` cmd "MoonFrames"))
    (set `self.TakeShots` (`KismetSystemLibrary.ParseParam` cmd "MoonShots"))
    (set `self.SkipGreeting` (`KismetSystemLibrary.ParseParam` cmd "MoonSkipHello"))
    (`self.SelectStop` self)
    (`KismetSystemLibrary.ExecuteConsoleCommand` "DisableAllScreenMessages")
    (if (`KismetSystemLibrary.ParseParam` cmd "MoonClean")
      (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key H")
      (`KismetSystemLibrary.Delay` 0.08)
      (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key H"))
    (else
      (`self.SetActorTickEnabled` self false)
      (if (`KismetSystemLibrary.ParseParam` cmd "MoonWalkTest")
        {test_walk()}
        (`KismetSystemLibrary.Delay` 0.8)
        (`KismetSystemLibrary.PrintString` "MOON_WALK_TEST_DONE" false true)
        (`KismetSystemLibrary.QuitGame` (`GameplayStatics.GetPlayerController` 0))))))
(event `self.ReceiveTick` (params (DeltaSeconds))
  (set `self.Elapsed` (+ (`self.Elapsed`) DeltaSeconds))
  (bind pc (`GameplayStatics.GetPlayerController` 0))
  (bind pawn (`GameplayStatics.GetPlayerPawn` 0))
  (if (> (`self.Elapsed`) 125.0)
    (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MOON_TOUR_TIMEOUT_" (`self.Step`) "") false)
    (`KismetSystemLibrary.QuitGame` pc))
  (if (`KismetSystemLibrary.IsValid` pawn)
    (bind hero (cast `Character` pawn))
    (bind mover (`Character.CharacterMovement` hero))
    (set `CharacterMovementComponent.MaxWalkSpeed` mover 214.0)
    (bind loc (`Actor.K2_GetActorLocation` hero))
    ; Capture HUD after native rendering. The numbered PNGs sort in frame order.
    (if (and (`self.RecordFrames`) (>= (`self.Elapsed`) 1.5))
      (bind label (`KismetTextLibrary.Conv_TextToString` (`KismetTextLibrary.Conv_IntToText` (`self.Frame`) false false 5 10)))
      (bind file (`KismetStringLibrary.Concat_StrStr` (`KismetStringLibrary.Concat_StrStr` "Shot filename=MoonFrame_" label) ".png -nosuffix"))
      (`KismetSystemLibrary.ExecuteConsoleCommand` file)
      (set `self.Frame` (+ (`self.Frame`) 1)))
    ; Controller rotation is damped. Movement uses the pawn's normal capsule and walk component.
    (bind eye (`KismetMathLibrary.MakeVector` (.x loc) (.y loc) (+ (.z loc) 63.0)))
    (bind aim (`KismetMathLibrary.FindLookAtRotation` eye (`self.LookTarget`)))
    (`Controller.SetControlRotation` pc (`KismetMathLibrary.RInterpTo` (`Controller.GetControlRotation` pc) aim DeltaSeconds 2.73))
    (if (and (== (`self.Step`) 26) (`self.CueReached`))
      (set `self.LookTarget` (12800 -114 203)))
    (if (and (> (`KismetMathLibrary.Vector_Distance2D` loc (`self.Destination`)) 17.0)
             (not (and (== (`self.Step`) 26) (`self.CueReached`))))
      (bind direction (`KismetMathLibrary.Vector_Normal2D` (- (`self.Destination`) loc)))
      (`Pawn.AddMovementInput` hero direction 1.0 true)
      (else
        (`MovementComponent.StopMovementImmediately` mover)
        (set `self.Waited` (+ (`self.Waited`) DeltaSeconds))
        (if (and (`self.PhotoTrip`) (== (`self.Step`) 2))
          (if (and (not (`self.PupClose`)) (> (`self.Waited`) 3.69))
            (set `self.PupClose` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key RightMouseButton"))
          (if (and (`self.SavePhotos`) (and (not (`self.PupSnap`)) (> (`self.Waited`) 4.46)))
            (set `self.PupSnap` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key J"))
          (if (and (not (`self.PupRelease`)) (> (`self.Waited`) 4.91))
            (set `self.PupRelease` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key J"))
          (if (and (not (`self.PupBack`)) (> (`self.Waited`) 5.5))
            (set `self.PupBack` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key RightMouseButton")))
        (if (`self.VisitFlower`)
          (if (and (not (`self.PetalClose`)) (> (`self.Waited`) 1.86))
            (set `self.PetalClose` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key RightMouseButton"))
          (if (and (and (`self.TakeShots`) (not (`self.RecordFrames`))) (and (not (`self.Framed`)) (> (`self.Waited`) 2.58)))
            (set `self.Framed` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Shot filename=MoonFinder.png -nosuffix"))
          (if (and (`self.SavePhotos`) (and (not (`self.PetalSnap`)) (> (`self.Waited`) 3.23)))
            (set `self.PetalSnap` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key J"))
          (if (and (not (`self.PetalRelease`)) (> (`self.Waited`) 3.66))
            (set `self.PetalRelease` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key J"))
          (if (and (not (`self.PetalBack`)) (> (`self.Waited`) 4.31))
            (set `self.PetalBack` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key RightMouseButton")))
        (if (== (`self.Step`) 2)
          (if (> (`self.Waited`) 1.55) (set `self.LookTarget` (-251 -192 90)))
          (if (> (`self.Waited`) 3.13) (set `self.LookTarget` (select `bool` (`self.PhotoTrip`) :`true` (-279 -153 23) :`false` (-279 -153 53))))
          (if (and (not (`self.SkipGreeting`)) (and (not (`self.SaidHello`)) (> (`self.Waited`) 3.91)))
            (set `self.SaidHello` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key G"))
          (if (and (> (`self.Waited`) 4.06) (< (`self.Waited`) 4.18))
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key G"))
          (if (and (not (`self.DogPhoto`)) (> (`self.Waited`) 4.3))
            (set `self.DogPhoto` true)
            (if (and (`self.TakeShots`) (not (`self.RecordFrames`)))
              (`KismetSystemLibrary.ExecuteConsoleCommand` "Shot filename=MoonHello.png -nosuffix")))
          (if (> (`self.Waited`) 5.52) (set `self.LookTarget` (-224 -190 99))))
        (if (and (== (`self.Step`) 7) (and (`self.SelectOnce`) (> (`self.Waited`) 0.10)))
          (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key Q")
          (set `self.SelectOnce` false))
        (if (and (== (`self.Step`) 7) (and (not (`self.FirstF`)) (> (`self.Waited`) 0.26)))
          (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key Q")
          (set `self.FirstF` true))
        (if (and (== (`self.Step`) 7) (and (`self.SelectTwice`) (> (`self.Waited`) 0.46)))
          (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key Q")
          (set `self.SelectTwice` false))
        (if (and (== (`self.Step`) 7) (and (not (`self.NextF`)) (> (`self.Waited`) 0.61)))
          (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key Q")
          (set `self.NextF` true))
        (if (and (== (`self.Step`) 10) (`self.TryBun`))
          (if (and (not (`self.BagPress`)) (> (`self.Waited`) 0.91))
            (set `self.BagPress` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key B"))
          (if (and (> (`self.Waited`) 1.08) (< (`self.Waited`) 1.21))
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key B"))
          (if (and (`self.UndoBun`) (and (not (`self.BagUndo`)) (> (`self.Waited`) 1.46)))
            (set `self.BagUndo` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key B"))
          (if (and (> (`self.Waited`) 1.62) (< (`self.Waited`) 1.77))
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key B")))
        (if (and (== (`self.Step`) 8) (not (`self.Examined`)))
          (set `self.Examined` true)
          (if (`self.PutBack`)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key E")
            (else (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key F"))))
        (if (and (== (`self.Step`) 8) (and (`self.Examined`) (> (`self.Waited`) 0.15)))
          (if (< (`self.Waited`) 0.30)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key E")
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key F"))
          (if (and (`self.PutBack`) (and (not (`self.LastQ`)) (> (`self.Waited`) 0.74)))
            (set `self.LastQ` true)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key Q"))
          (if (and (> (`self.Waited`) 0.96) (< (`self.Waited`) 1.13))
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key Q"))
          (if (and (not (`self.FinalTake`)) (> (`self.Waited`) 1.50))
            (set `self.FinalTake` true)
            (if (`self.PutBack`)
              (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key E")
              (else (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key F"))))
          (if (and (> (`self.Waited`) 1.74) (< (`self.Waited`) 1.9))
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key F")
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key E")))
        (if (and (not (`self.CueReached`)) (>= (`self.Waited`) (`self.CueTime`)))
          (set `self.CueReached` true)
          (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MOON_TOUR_STOP_" (`self.Step`) "") false)
          (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MOON_TOUR_POS_" loc "") false)
          (if (and (`self.TakeShots`) (and (not (`self.RecordFrames`)) (> (`self.HoldTime`) 0.45)))
            (if (`self.VisitFlower`)
              (`KismetSystemLibrary.ExecuteConsoleCommand` "Shot filename=MoonFlowers.png -nosuffix")
              (else (`KismetSystemLibrary.ExecuteConsoleCommand` (`KismetStringLibrary.BuildString_Int` "" "Shot filename=MoonStop_" (`self.Step`) ".png -nosuffix")))))
          (if (`self.PressKey`)
            (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.+key E")
            (set `self.KeyHeld` true)))
        (if (and (`self.KeyHeld`) (> (`self.Waited`) (+ (`self.CueTime`) 0.11)))
          (`KismetSystemLibrary.ExecuteConsoleCommand` "Input.-key E")
          (set `self.KeyHeld` false))
        (if (>= (`self.Waited`) (`self.HoldTime`))
          (set `self.Waited` 0.0)
          (set `self.CueReached` false)
          (if (`self.VisitFlower`)
            (set `self.VisitFlower` false)
            (else (set `self.Step` (+ (`self.Step`) 1))))
          (if (or (>= (`self.Step`) {len(stops)}) (and (>= (`self.Step`) 17) (not (`self.NightTrip`))))
            (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MOON_TOUR_DONE_FRAMES_" (`self.Frame`) "") false)
            (`KismetSystemLibrary.QuitGame` pc)
            (else
              (`self.SelectStop` self)
              (if (and (== (`self.Step`) 3) (and (`self.PhotoTrip`) (not (`self.PetalBack`))))
                (set `self.VisitFlower` true)
                (set `self.PressKey` false)
                (set `self.Destination` (-225 187 0))
                (set `self.LookTarget` (-55 252 109))
                (set `self.CueTime` 1.52)
                (set `self.HoldTime` 5.14)))))))))
""")
if __name__=='__main__':build_tour()
