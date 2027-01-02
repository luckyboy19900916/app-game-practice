"""Optional route for the morning map, enabled only by -MoonPhotoWalk.
Controller rotation and AddMovementInput drive the playable character.
All captures go through its standard key bindings and camera crop test.
"""
from pathlib import Path
import unreal as ue
logic={'__name__':'logic','__file__':str(Path(__file__).with_name('build_logic.py'))}
exec(Path(logic['__file__']).read_text(encoding='utf-8-sig'),logic)
# Position, world target, hold time, gallery number. XY = street depth, width.
shots=[
 ((-1150,385),(-130,0,202),3.88,0),
 ((-829,124),(-534,-256,86),1.13,4),
 ((-343,-250),(-89,-356,154),.77,5),
 ((-251,-350),(-66,-367,80),3.54,1),
 ((-278,71),(-285,-141,46),4.13,2),
 ((-343,249),(-64,253,113),3.53,3),
 ((-489,281),(-149,-7,317),7.34,6),
 ((-850,37),(-135,35,284),2.49,7),
 ((-1190,-142),(-120,97,187),2.36,8)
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
def shot(i,condition='true',at=.7):
 return event(20+i,at,grab('Focus'+str(i)),f'(and (== (`self.Photo`) {i}) (and (not (`self.Film`)) {condition}))')
def send(n,t,k,cond='true'):
 return event(n,t,button(k),cond)
def show(n,t,name,cond='true'):
 return event(n,t,grab(name),f'(and (not (`self.Film`)) {cond})')
intro='(== (`self.Photo`) 0)'
issue='(and (`self.Miss`) '+intro+')'
bread='(== (`self.Photo`) 1)'
pup='(== (`self.Photo`) 2)'
flowers='(== (`self.Photo`) 3)'
last='(== (`self.Photo`) 8)'
close='(and (>= (`self.Photo`) 1) (<= (`self.Photo`) 3))'
clicks=[
  send(0,.37,'+key RightMouseButton',issue),send(1,1.03,'+key J',issue),send(2,1.19,'-key J',issue),
  send(3,1.56,'-key RightMouseButton',issue),
  send(4,2.65,'+key J',intro),send(5,2.84,'-key J',intro),
  send(6,.42,'+key RightMouseButton',close),send(7,1.61,'+key G',pup),send(8,1.74,'-key G',pup),
  send(9,2.04,'+key J',close),send(10,2.21,'-key J',close),
  send(11,2.87,'-key RightMouseButton',close),
  send(12,.12,'+key L','(== (`self.Photo`) 7)'),send(13,.23,'-key L','(== (`self.Photo`) 7)'),
  send(14,.91,'+key L','(== (`self.Photo`) 7)'),send(15,1.05,'-key L','(== (`self.Photo`) 7)'),
  show(16,1.4,'Retry',issue),show(17,1.09,'BreadAim',bread),show(18,2.73,'AlbumDone',flowers),
  show(19,.54,'Regular','(== (`self.Photo`) 7)'),
  show(30,1.21,'Friend',pup),show(31,1.95,'Happy',pup),
  show(32,2.06,'AlbumGuide',intro)
 ]+[shot(i,at=(2.31 if i==0 else 1.46 if 1<=i<=3 else .61)) for i in range(len(shots))]
book='(== (`self.Photo`) 6)'
for i,(stamp,k) in enumerate([(.93,'+key I'),(1.09,'-key I'),(2.48,'+key Three'),(2.59,'-key Three'),(4.24,'+key Three'),(4.34,'-key Three'),(5.51,'+key J'),(5.64,'-key J'),(6.38,'+key I'),(6.54,'-key I')]):
 clicks.append(send(i+33,stamp,k,book))
clicks.extend([show(43,1.8,'ContactSheet',book),show(44,3.58,'Enlarged',book)])
members={'Idx':'Integer','Photo':'Integer','Aim':'Vector Structure','Goal':'Vector Structure','Hold':'Float (double-precision)','Still':'Float (double-precision)','Elapsed':'Float (double-precision)','Frames':'Integer','Active':'Boolean','Film':'Boolean','Miss':'Boolean','Clean':'Boolean'}
members.update({f'Sent{n}':'Boolean' for n in range(45)})
nodes='\n  '.join(node(i) for i in range(len(shots)))
tests='\n         '.join(clicks)
unset='\n         '.join(f'(set `self.Sent{i}` false)' for i in range(45))
body=f"""
(event `self.ReceiveBeginPlay`
 (bind params (`KismetSystemLibrary.GetCommandLine`))
 (set `self.Active` (`KismetSystemLibrary.ParseParam` params "MoonPhotoWalk"))
 (set `self.Film` (`KismetSystemLibrary.ParseParam` params "MoonPhotoFilm"))
 (set `self.Miss` (`KismetSystemLibrary.ParseParam` params "MoonPhotoMiss"))
 (set `self.Clean` (`KismetSystemLibrary.ParseParam` params "MoonPhotoClean"))
 (if (`self.Active`)
   (`KismetSystemLibrary.ExecuteConsoleCommand` "DisableAllScreenMessages")
   (if (`self.Clean`) {button('+key H')} {button('-key H')})))
(event `self.ReceiveTick` (params (DeltaSeconds))
 (if (`self.Active`)
   (bind pc (`GameplayStatics.GetPlayerController` 0))
   (bind hero (cast `Character` (`GameplayStatics.GetPlayerPawn` 0)))
   (set `self.Elapsed` (+ (`self.Elapsed`) DeltaSeconds))
   (if (or (> (`self.Elapsed`) 52.0) (>= (`self.Idx`) {len(shots)}))
      (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MORNING_ROUTE_END_" (`self.Idx`) "") false true)
      (set `self.Active` false)
      (`KismetSystemLibrary.QuitGame` pc))
   (if (and (`self.Active`) (`KismetSystemLibrary.IsValid` hero))
     {nodes}
     (bind here (`Actor.K2_GetActorLocation` hero))
     (bind feet (`Character.CharacterMovement` hero))
     (set `CharacterMovementComponent.MaxWalkSpeed` feet 212.0)
     (bind gaze (`KismetMathLibrary.MakeVector` (.x here) (.y here) (+ (.z here) 63.0)))
     (bind eye (`KismetMathLibrary.FindLookAtRotation` gaze (`self.Aim`)))
     (`Controller.SetControlRotation` pc (`KismetMathLibrary.RInterpTo` (`Controller.GetControlRotation` pc) eye DeltaSeconds 3.14))
     (if (> (`KismetMathLibrary.Vector_Distance2D` here (`self.Goal`)) 16.5)
       (bind go (`KismetMathLibrary.Vector_Normal2D` (- (`self.Goal`) here)))
       (`Pawn.AddMovementInput` hero go 1.0 true)
       (else
         (`MovementComponent.StopMovementImmediately` feet)
         (set `self.Hold` (+ (`self.Hold`) DeltaSeconds))
         {tests}
         (if (>= (`self.Hold`) (`self.Still`))
           (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MORNING_STEP_" (`self.Idx`) "") false true)
           (set `self.Hold` 0.0)
           {unset}
           (set `self.Idx` (+ (`self.Idx`) 1)))))
     )))
"""
logic['build_bp']('BP_SunPath',ue.Actor,members,[],body)
