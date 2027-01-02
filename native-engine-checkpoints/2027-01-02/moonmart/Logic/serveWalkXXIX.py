from pathlib import Path
import unreal as ue
logic={'__name__':'logic','__file__':str(Path(__file__).with_name('build_logic.py'))}
exec(Path(logic['__file__']).read_text(encoding='utf-8-sig'),logic)
# Independent player. It has no connection to quest inventory, HUD, points or state.
# Seek a physical location by walking. No teleportation, disabling of collision, or time edits.
members={k:'Boolean' for k in 'Active Film Miss Direct Relay Reverse InStreet'.split()}
members.update({k:'Float (double-precision)' for k in 'Time Here Hold Still Foot'.split()})
members.update({'Aim':'Vector Structure','Goal':'Vector Structure','Idx':'Integer'})
intro=[]
visits=[]
def event(t,c,limit='true',at=None,move=False):
 a=intro if at is None else visits
 m='Fired'+str(len(a))+('B' if at is None else 'T')
 members[m]='Boolean'
 step='true' if at is None else '(== (`self.Idx`) '+str(at)+')'
 clock='Time' if at is None else ('Here' if move else 'Hold')
 a.append(f'(if (and (and {step} {limit}) (and (>= (`self.{clock}`) {t}) (not (`self.{m}`)))) (set `self.{m}` true) {c})')
def send(t,key,span=.144,**k):
 for sign,stamp in [('+',t),('-',round(t+span,4))]:
    event(stamp,f'(`KismetSystemLibrary.ExecuteConsoleCommand` "Input.{sign}key {key}")',**k)
def grab(t,label,limit='true',**k):
 event(t,f'(`KismetSystemLibrary.ExecuteConsoleCommand` "Shot filename={label}.png -nosuffix")',f'(and (not (`self.Film`)) {limit})',**k)
miss='(`self.Miss`)';relay='(`self.Relay`)';quick='(not (`self.Relay`))'
street='(and (not (`self.Direct`)) (not (`self.Relay`)))'
send(.81,'H',limit='(not (`self.Direct`))')
grab(1.87,'Street',limit='(not (`self.Direct`))')
send(2.61,'H',limit='(not (`self.Direct`))')
send(2.955,'O',limit=street)
send(3.0,'U',limit=relay)
grab(3.82,'Counter',limit=relay)
for t,d in [(4.31,1.2),(6.53,1.51),(11.59,1.6),(14.52,.89),(18.88,.96),(21.04,1.76)]:
 send(t,'SpaceBar',span=d,limit=relay)
for t,tag in [(5.17,'Pour'),(7.54,'Milk'),(9.55,'Cup'),(16.35,'Heart'),(24.,'Flower'),(26.33,'EndBrew')]:grab(t,tag,limit=relay)
send(26.85,'SpaceBar',limit=relay)
grab(27.98,'Pickup',limit=relay)
grab(4.04,'Tray',limit=quick)
send(3.57,'SpaceBar',limit=miss)
grab(3.736,'Refuse',limit=miss)
send(4.67,'LeftShift',span=1.518,limit=miss)
grab(5.74,'Spill',limit=miss)
grab(5.92,'Splash',limit=miss)
grab(6.25,'Oops',limit=miss)
grab(6.81,'Walk',limit=quick)
send(3.37,'W',.526,limit=quick)
send(3.55,'D',.318,limit=quick)
send(3.34,'RightMouseButton',.646,limit=quick)
grab(3.88,'Keys',limit=quick)
# Player positions stay in front of the terrace. Aim points are faces, not quest parameters.
stops=[
 ((-374,-588),(-196,-598,134),4.77),
 ((-381,-51),(-177,-28,133),4.43),
 ((-368,449),(-178,458,136),5.39)]
def node(i,idx):
 (x,y),(a,b,c),sec=stops[i]
 span=[4.77,4.43,5.39][idx]
 return f"""(set `self.Goal` ({x} {y} 99)) (set `self.Aim` ({a} {b} {c})) (set `self.Still` {span})"""
route='\n'.join(f'(if (== (`self.Idx`) {i}) (if (`self.Reverse`) {node(2-i,i)} (else {node(i,i)})))' for i in range(3))
for i in range(3):
 send(.21,['Three','Two','One'][i],at=i,limit='(`self.Reverse`)',move=True)
 grab(.73,['Approach','Path','Stroll'][i],at=i,move=True)
 # Walk to a table with another order selected. The mouse must find the right guest in the world.
 send(.08, ['Three','One','Two'][i],span=.12,at=i,limit='(not (`self.Miss`))')
 send(.325,'LeftMouseButton',span=.126,at=i)
 grab(.48,['Near','Red','Blue'][i],at=i)
 send(1.225,'E' if i==1 else 'SpaceBar',at=i)
 grab(1.537,['Offer','OfferB','OfferC'][i],at=i)
 grab(2.38,['First','Second','Third'][i],at=i)
 grab(2.944,['Guest1','Guest2','Guest3'][i],at=i)
 send(3.129,'H',at=i)
 grab(3.24,['Cat','Panda','Bunny'][i],at=i)
 send(3.86,'H',at=i)
grab(4.33,'Finish',at=2)
# Enhanced Input removes any forced key with FlushPressedKeys(). The release of
# H at 4.004 s would otherwise turn a held Three into a second synthetic press
# at real-time update rates. Leave a full tick of separation even at 15 Hz.
send(4.105,'Three',.107,at=1,limit=miss)
grab(4.307,'Paid',at=1,limit=miss)
send(5.065,'R',at=2,limit=miss)
grab(5.28,'Reset',at=2,limit=miss)
send(.18,'U',at=3)
grab(1.11,'Out',at=3)
send(1.44,'N',at=3,limit=miss)
grab(2.,'Press',at=3,limit=miss)
event(2.32,'(`KismetSystemLibrary.PrintString` "SERVE_ROUTE_END" false true) (`KismetSystemLibrary.QuitGame` pc)','true',3)
introText='\n'.join(intro)
visitText='\n'.join(visits)
body=f"""
(event `self.ReceiveBeginPlay`
 (bind param (`KismetSystemLibrary.GetCommandLine`))
 (set `self.Active` (`KismetSystemLibrary.ParseParam` param "MoonServeWalk"))
 (set `self.Miss` (`KismetSystemLibrary.ParseParam` param "MoonServeMiss"))
 (set `self.Direct` (`KismetSystemLibrary.ParseParam` param "MoonServe"))
 (set `self.Relay` (`KismetSystemLibrary.ParseParam` param "MoonRelayWalk"))
 (set `self.Reverse` (`KismetSystemLibrary.ParseParam` param "MoonServeReverse"))
 (set `self.Film` (or (`KismetSystemLibrary.ParseParam` param "MoonPhotoFilm") (`KismetSystemLibrary.ParseParam` param "MoonServePure")))
 (if (`self.Active`) (`KismetSystemLibrary.ExecuteConsoleCommand` "DisableAllScreenMessages")))
(event `self.ReceiveTick` (params (DeltaSeconds))
 (if (`self.Active`)
  (bind pc (`GameplayStatics.GetPlayerController` 0))
  (bind hero (cast `Character` (`GameplayStatics.GetPlayerPawn` 0)))
  (bind dt (`KismetMathLibrary.FMin` DeltaSeconds 0.069))
  (set `self.Time` (+ (`self.Time`) dt))
  (if (`self.Film`) (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Double` "" "ROOM_DT_" DeltaSeconds "") false true))
  {introText}
  (if (> (`self.Time`) 69.0) (`KismetSystemLibrary.PrintString` "DELIVERY_STALL" false true) (`KismetSystemLibrary.QuitGame` pc))
  (if (and (`KismetSystemLibrary.IsValid` hero) (>= (`self.Time`) (select `bool` (`self.Relay`) :`true` 28.47 :`false` 4.71)))
    (set `self.Here` (+ (`self.Here`) dt))
    (bind loc (`Actor.K2_GetActorLocation` hero))
    (bind feet (`Character.CharacterMovement` hero))
    (if (< (`self.Idx`) 3)
      {route}
      (bind gaze (`KismetMathLibrary.MakeVector` (.x loc) (.y loc) (+ (.z loc) 63.0)))
      (bind eye (`KismetMathLibrary.FindLookAtRotation` gaze (`self.Aim`)))
      (`Controller.SetControlRotation` pc (`KismetMathLibrary.RInterpTo` (`Controller.GetControlRotation` pc) eye dt 4.21))
      (if (> (`KismetMathLibrary.Vector_Distance2D` loc (`self.Goal`)) 13.0)
        (bind go (`KismetMathLibrary.Vector_Normal2D` (- (`self.Goal`) loc)))
        (`Pawn.AddMovementInput` hero go 1.0 true)
        (set `self.Foot` (+ (`self.Foot`) dt))
        (if (> (`self.Foot`) 0.393) (set `self.Foot` 0.0) (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "WALKING_" loc "") false true))
       (else
        (`MovementComponent.StopMovementImmediately` feet)
        (set `self.Hold` (+ (`self.Hold`) dt))
        (if (>= (`self.Hold`) (`self.Still`))
          (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "ROUTE_STEP_" (`self.Idx`) "") false true)
          (set `self.Hold` 0.0)
          (set `self.Here` 0.0)
          (set `self.Idx` (+ (`self.Idx`) 1)))))
      (else (set `self.Hold` (+ (`self.Hold`) dt))))
    {visitText})))
"""
logic['build_bp']('BP_ServeWalk',ue.Actor,members,[],body)
