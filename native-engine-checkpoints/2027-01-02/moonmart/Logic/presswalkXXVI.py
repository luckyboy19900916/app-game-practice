from pathlib import Path
import unreal as ue
logic={'__name__':'logic','__file__':str(Path(__file__).with_name('build_logic.py'))}
exec(Path(logic['__file__']).read_text(encoding='utf-8-sig'),logic)
# Position, world target, hold time, gallery number. XY = street depth, width.
shots=[
 ((-1150,385),(-130,0,202),3.39,0),
 ((-1113,275),(-185,479,126),4.64,1),
 ((-1090,-330),(-185,-655,126),4.71,2),
 ((-890,-69),(-185,-72,126),4.36,3),
 ((-697,-177),(-352,-404,13),1.55,4),
 ((-422,-202),(-185,-157,119),2.82,5),
 ((-343,-250),(-89,-356,154),1.12,6),
 ((-251,-350),(-66,-353,80),2.64,7),
 ((-241,87),(-16,193,158),2.33,8),
 ((-562,197),(-135,-67,296),3.06,9)
]
def vec3(loc):
 return '('+' '.join(str(n) for n in loc)+')'
def node(i):
 (x,y),target,duration,frame=shots[i]
 return f"""(if (== (`self.Idx`) {i})
    (set `self.Goal` ({x} {y} 99))
    (set `self.Aim` {vec3(target)})
    (set `self.Still` {duration})
    (set `self.Photo` {frame}))"""
def event(n,stamp,commands,cond='true'):
 return f"""(if (and (and (>= (`self.Hold`) {stamp}) (not (`self.Sent{n}`))) {cond})
    (set `self.Sent{n}` true)
    {commands})"""
def button(k):
 return f'(`KismetSystemLibrary.ExecuteConsoleCommand` "Input.{k}")'
def grab(s):
 return f'(`KismetSystemLibrary.ExecuteConsoleCommand` "Shot filename={s}.png -nosuffix")'
def at(n):return f'(== (`self.Photo`) {n})'
def tap(n,t,key,stage):
 return event(n,t,button('+key '+key),at(stage))+'\n'+event(n+20,round(t+.124,3),button('-key '+key),at(stage))
def show(n,t,name,stage):
 return event(n,t,grab(name),f'(and (not (`self.Film`)) {at(stage)})')
clicks=[show(0,1.91,'ShopWalk',0),show(1,2.67,'Street',0)]
for i in (1,2,3):
 key="LeftMouseButton" if i!=2 else "X"
 # The key-up instant comes from the travelled distance and a nominal
 # 795 ms arc, with no access to the mission Blueprint's actual state.
 t=1.295
 clicks.append(event(3*i,t,button('+key '+key),at(i)))
 clicks.append(f"""
       (if (and {at(i)} (and (not (`self.Sent{3*i+1}`))
            (>= (`self.Hold`) (+ {t} (* 1.76 (/ (- (/ (- (`KismetMathLibrary.Vector_Distance` gaze (`self.Aim`)) 48.0) 0.795) 601.0) 1160.0))))))
          (set `self.Sent{3*i+1}` true)
          {button('-key '+key)})""")
 clicks.append(show(3*i+2,3.31,'Arrival'+str(i),i))
clicks+=[show(12,2.10,'Pressed',1),show(13,2.39,'Air',1),show(14,2.63,'Across',1),
   show(15,2.16,'Crosswind',2),show(16,2.47,'Side',2),show(17,1.62,'Aim3',3),show(18,1.876,'Throw3',3),show(19,4.03,'Delivered',3),
   show(20,1.07,'Patch',4),show(21,1.76,'Box',5),
   tap(22,2.13,'N',5),show(23,2.58,'BackToAlbum',5),show(24,.88,'Cloth',6),
   event(25,.61,button('+key RightMouseButton'),at(7)),show(26,1.79,'Bun',7),event(27,2.13,button('-key RightMouseButton'),at(7)),
   show(28,2.08,'Homeward',8),show(29,1.8,'Windows',9),tap(30,2.08,'N',9),show(31,2.74,'Restored',9),
   tap(32,.21,'H',4),tap(33,2.04,'H',5),tap(34,.19,'H',6),tap(35,2.0,'H',9)]
# A deliberate early release uses the same down and up commands as a successful throw.
issue='(and (`self.Miss`) '+at(0)+')'
clicks.extend([event(36,.96,button('+key X'),issue),event(37,1.106,button('-key X'),issue),event(38,2.32,grab('Low'),issue),show(39,2.35,'FirstCatch',3),show(40,2.87,'LastHit',3),show(41,2.59,'WindTrace',2)])
members={'Idx':'Integer','Photo':'Integer','Aim':'Vector Structure','Goal':'Vector Structure','Hold':'Float (double-precision)','Still':'Float (double-precision)','Elapsed':'Float (double-precision)','Frames':'Integer','Active':'Boolean','Film':'Boolean','Miss':'Boolean','Clean':'Boolean'}
members.update({f'Sent{n}':'Boolean' for n in range(58)})
nodes='\n  '.join(node(i) for i in range(len(shots)))
tests='\n         '.join(clicks)
unset='\n         '.join(f'(set `self.Sent{i}` false)' for i in range(58))
body=f"""
(event `self.ReceiveBeginPlay`
 (bind params (`KismetSystemLibrary.GetCommandLine`))
 (set `self.Active` (`KismetSystemLibrary.ParseParam` params "MoonPressWalk"))
 (set `self.Film` (or (`KismetSystemLibrary.ParseParam` params "MoonPhotoFilm") (`KismetSystemLibrary.ParseParam` params "MoonPressPure")))
 (set `self.Miss` (`KismetSystemLibrary.ParseParam` params "MoonPressMiss"))
 (set `self.Clean` (`KismetSystemLibrary.ParseParam` params "MoonPhotoClean"))
 (if (`self.Active`)
   (`KismetSystemLibrary.ExecuteConsoleCommand` "DisableAllScreenMessages")
   (if (`self.Clean`) {button('+key H')} {button('-key H')})))
(event `self.ReceiveTick` (params (DeltaSeconds))
 (if (`self.Active`)
   (bind pc (`GameplayStatics.GetPlayerController` 0))
   (bind hero (cast `Character` (`GameplayStatics.GetPlayerPawn` 0)))
   (set `self.Elapsed` (+ (`self.Elapsed`) DeltaSeconds))
   (if (or (> (`self.Elapsed`) 55.0) (>= (`self.Idx`) {len(shots)}))
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "PRESS_ROUTE_END_" (`self.Idx`) "") false true)
      (set `self.Active` false)
      (`KismetSystemLibrary.QuitGame` pc))
   (if (and (`self.Active`) (`KismetSystemLibrary.IsValid` hero))
     {nodes}
     (bind here (`Actor.K2_GetActorLocation` hero))
     (bind feet (`Character.CharacterMovement` hero))
     (set `CharacterMovementComponent.MaxWalkSpeed` feet 224.0)
     (bind gaze (`KismetMathLibrary.MakeVector` (.x here) (.y here) (+ (.z here) 63.0)))
     (bind eye (`KismetMathLibrary.FindLookAtRotation` gaze (`self.Aim`)))
     (`Controller.SetControlRotation` pc (`KismetMathLibrary.RInterpTo` (`Controller.GetControlRotation` pc) eye DeltaSeconds 4.92))
     (if (> (`KismetMathLibrary.Vector_Distance2D` here (`self.Goal`)) 16.5)
       (bind go (`KismetMathLibrary.Vector_Normal2D` (- (`self.Goal`) here)))
       (`Pawn.AddMovementInput` hero go 1.0 true)
       (else
         (`MovementComponent.StopMovementImmediately` feet)
         (set `self.Hold` (+ (`self.Hold`) DeltaSeconds))
         {tests}
         (if (>= (`self.Hold`) (`self.Still`))
           (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "PRESS_STEP_" (`self.Idx`) "") false true)
           (set `self.Hold` 0.0)
           {unset}
           (set `self.Idx` (+ (`self.Idx`) 1)))))
     )))
"""
logic['build_bp']('BP_PressWalk',ue.Actor,members,[],body)
