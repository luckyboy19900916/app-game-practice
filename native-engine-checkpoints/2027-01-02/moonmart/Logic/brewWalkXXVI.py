from pathlib import Path
import unreal as ue
logic={'__name__':'logic','__file__':str(Path(__file__).with_name('build_logic.py'))}
exec(Path(logic['__file__']).read_text(encoding='utf-8-sig'),logic)

# Blind human-style input only. No reference to the player state machine or HUD.
members={'Time':'Float (double-precision)','Active':'Boolean','Miss':'Boolean','Film':'Boolean','PreviousTime':'Float (double-precision)'}
events=[]
def run(t,c,mode='true'):
    n=len(events)
    m=f'Fired{n}'
    members[m]='Boolean'
    events.append(f'(if (and (and (>= (`self.Time`) {float(t)}) (not (`self.{m}`))) {mode}) (set `self.{m}` true) {c})')
def send(t,key,span=.139,mode='true'):
    for sign,at in [('+',t),('-',round(t+span,4))]:
        run(at,f'(`KismetSystemLibrary.ExecuteConsoleCommand` "Input.{sign}key {key}")',mode)
def grab(t,label):
    run(t,f'(`KismetSystemLibrary.ExecuteConsoleCommand` "Shot filename={label}.png -nosuffix")','(not (`self.Film`))')
miss='(`self.Miss`)'
ok='(not (`self.Miss`))'
send(.94,'SpaceBar',.216,miss)
grab(1.6,'TooLittle')
send(2.46,'SpaceBar',2.45,miss)
grab(4.92,'TooMuch')
send(3.37,'U',.14,ok)
send(.85,'H',.16,ok)
send(3.06,'H',.17,ok)
grab(1.98,'Shop')
grab(2.83,'Street')
grab(4.82,'Station')
for t,span in [(5.96,1.20),(8.44,1.51),(13.92,1.6),(16.85,.89),(21.44,.96),(23.62,1.76)]:
    send(t,'SpaceBar',span)
for t,name in [(6.82,'Pour'),(7.65,'Ready'),(9.57,'Milk'),(10.96,'Cup'),(12.55,'Serve'),(13.59,'Second'),(15.18,'Pour2'),(17.43,'Milk2'),(19.08,'Heart'),(21.06,'Third'),(22.14,'Pour3'),(24.75,'Milk3'),(26.6,'Sun'),(28.89,'End')]:
    grab(t,name)
send(29.45,'H')
grab(30.15,'Counter')
send(30.45,'H')
send(30.83,'R',.138,miss)
grab(31.47,'Reset')
send(32.05,'U')
grab(32.86,'Returned')
send(33.33,'N',.148,miss)
grab(34.02,'Delivery')
run(34.39,'(`KismetSystemLibrary.QuitGame` pc)')
tests='\n'.join(events)
body=f"""
(event `self.ReceiveBeginPlay`
 (bind options (`KismetSystemLibrary.GetCommandLine`))
 (set `self.Active` (`KismetSystemLibrary.ParseParam` options "MoonBrewWalk"))
 (set `self.Miss` (`KismetSystemLibrary.ParseParam` options "MoonBrewMiss"))
 (set `self.Film` (or (`KismetSystemLibrary.ParseParam` options "MoonPhotoFilm") (`KismetSystemLibrary.ParseParam` options "MoonBrewPure")))
 (if (`self.Active`)
  (`KismetSystemLibrary.ExecuteConsoleCommand` "DisableAllScreenMessages")))
(event `self.ReceiveTick` (params (DeltaSeconds))
 (if (`self.Active`)
  (bind pc (`GameplayStatics.GetPlayerController` 0))
  (set `self.Time` (+ (`self.Time`) DeltaSeconds))
  (if (`self.Film`) (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Double` "" "CAFE_DT_" DeltaSeconds "") false true))
  {tests}))
"""
logic['build_bp']('BP_BrewWalk',ue.Actor,members,[],body)
