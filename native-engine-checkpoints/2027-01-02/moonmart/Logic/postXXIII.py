"""Dispatch rounds. Centimetres, seconds. The same ballistics drive the sight and paper.
The only game input is a live view ray and either left mouse or X.
"""
def groups(g):
    g.update(Racks='Postkits',Ribbon='Guide',Parcel='Gazette',Predict='Crosshair',GoodAim='Lockring')
    for i in range(3):g['Drop'+str(i)]='Receipt'+str(i)
    for i in range(8):g['Arc'+str(i)]='Trail'+str(i)

def variables(m):
    m.update({k:'Boolean' for k in 'Mailing PressGate Loaded PaperOut CalmAim PressReport MailDebug'.split()})
    m.update({k:'Integer' for k in 'StopNumber GoldCount Missed Tosses TipIndex PostNotice'.split()})
    m.update({k:'Vector Structure' for k in 'RackAt ParcelStart ParcelVel ParcelWind ReachSpot ShotImpact'.split()})
    m.update({k:'Float (double-precision)' for k in 'ChargeSeconds AirTime AirEnd MailPause MailClock MailForce NGateClock HGateClock'.split()})

types={'MMPress':'Integer','MMAdvice':'Integer','MMStamps':'Integer','MMFuel':'Float (double-precision)','MMLocked':'Boolean'}
init="""
  (set `self.Mailing` (and (`self.DawnWorld`) (`KismetSystemLibrary.ParseParam` options "MoonDelivery")))
  (set `self.PressReport` (`KismetSystemLibrary.ParseParam` options "MoonPressLog"))
  (set `self.MailDebug` (`KismetSystemLibrary.ParseParam` options "MoonPressTrace"))
  (if (`self.Mailing`) (set `self.Collecting` false))
"""
keys="""
(event `Key|N`
 (:`Pressed`
   (if (and (and (and (`self.DawnWorld`) (not (`self.SkiffSailing`))) (and (<= (`self.NGateClock`) 0.0) (not (`self.PressGate`)))) (and (== (`self.Phase`) 0) (not (`self.BookOpen`))))
    (set `self.PressGate` true)
    (set `self.NGateClock` 0.31)
    (set `self.Mailing` (not (`self.Mailing`)))
    (set `self.Collecting` (not (`self.Mailing`)))
    (set `self.Loaded` false)
    (set `self.PaperOut` false)
    (set `self.MailPause` 0.0)
    (set `self.ChargeSeconds` 0.0)
    (`KismetSystemLibrary.PrintString` (select `bool` (`self.Mailing`) :`true` "PRESS_ON" :`false` "PRESS_OFF") false true)))
 (:`Released` (set `self.PressGate` false)))
"""
# Keep expressions in the main mission's draw branch so the camera, HUD and
# movement tick read the same view. No success is granted by the route.
def atlas(row,x,y,w,h):
    return f"""(`self.DrawTexture` self "/Game/T_MoonPost.T_MoonPost" {x} {y}
       (* s {w:.2f}) (* s {h:.2f}) 0.0 (* 0.03125 (`KismetMathLibrary.Conv_IntToDouble` {row}))
       1.0 0.03125 (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0) "BLEND_Translucent" 1.0 false 0.0 (0 0))"""
hud="""
   (if (not (`self.MMHide`))
""" +atlas('(- (`self.MMPress`) 1)','(* s 36.0)','(* s 39.0)',876,106.2)+atlas('(+ 20 (`self.MMStamps`))','(- w (* s 641.0))','(* s 39.0)',780,94.5)+atlas('(+ 4 (`self.MMAdvice`))','(- (* w 0.5) (* s 441.0))','(- h (* s 142.0))',882,106.9)+"""
   (if (and (> (`self.MMFuel`) 0.0) (< (`self.MMPress`) 4))
     (`self.DrawRect` self (struct :`R` 0.018 :`G` 0.024 :`B` 0.034 :`A` 0.91) (- (* w 0.5) (* s 254.0)) (- h (* s 172.0)) (* s 508.0) (* s 18.0))
     (bind fill (* s 500.0 (`self.MMFuel`)))
     (bind tint (select `bool` (`self.MMLocked`) :`true` 0.088 :`false` 1.0))
     (bind tone (select `bool` (`self.MMLocked`) :`true` 0.96 :`false` 0.56))
     (if (`self.MMLocked`)
     (`self.DrawRect` self (struct :`R` 0.088 :`G` 0.96 :`B` 0.12 :`A` 1.0) (- (* w 0.5) (* s 250.0)) (- h (* s 168.0)) fill (* s 10.0))
       (else
     (`self.DrawRect` self (struct :`R` 1.0 :`G` 0.56 :`B` 0.12 :`A` 1.0) (- (* w 0.5) (* s 250.0)) (- h (* s 168.0)) fill (* s 10.0))))
     (`self.DrawRect` self (struct :`R` 1.0 :`G` 1.0 :`B` 0.9 :`A` 1.0) (+ (- (* w 0.5) (* s 250.0)) fill) (- h (* s 177.0)) (* s 5.0) (* s 28.0)))
   (if (< (`self.MMPress`) 4)
     (`self.DrawRect` self (struct :`R` 0.021 :`G` 0.033 :`B` 0.041 :`A` 0.66) (- (* w .5) (* s 6.0)) (- (* h .5) (* s 6.0)) (* s 12.0) (* s 12.0))
     (`self.DrawRect` self (struct :`R` 1.0 :`G` 0.89 :`B` 0.48 :`A` 1.0) (- (* w .5) (* s 3.0)) (- (* h .5) (* s 3.0)) (* s 6.0) (* s 6.0))))
""".replace(' .5)',' 0.5)')

def hide(group,why):
    return f'(for itm (`self.{group}`) (`Actor.SetActorHiddenInGame` itm {why}))'
def move(group,condition,at,rot='(`KismetMathLibrary.MakeRotator` 0.0 0.0 0.0)'):
    return f"""(for itm (`self.{group}`)
             (`Actor.SetActorHiddenInGame` itm (not {condition}))
             (if {condition} (`Actor.K2_SetActorLocationAndRotation` itm {at} {rot} false true)))"""
def log(title,val):
    return f'(`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "{title}" {val} "") false true)'
def parabola(p,v,a,t):
    return f'(+ {p} (* {v} {t}) (* {a} (* {t} {t})))'
def probe(i):
    t=f'(* {(.136+i*.106):.3f} eta)'
    lag=round((8-i)*.022,4)
    before=parabola('origin','velocity','halfAccel',t)
    after=parabola('(`self.ParcelStart`)','(`self.ParcelVel`)','(`self.ParcelWind`)',f'(- (`self.AirTime`) {lag})')
    pos=f'(select `bool` predicting :`true` {before} :`false` {after})'
    return move('Arc'+str(i),f'(or predicting (and (`self.PaperOut`) (> (`self.AirTime`) {lag})))',pos)
tick="""
    (set `self.NGateClock` (- (`self.NGateClock`) DeltaSeconds))
    (set `self.HGateClock` (- (`self.HGateClock`) DeltaSeconds))
    (set `/Game/BP_MoonHUD.MMPress` hud 0)
    (if (> (`self.Phase`) 0) (set `self.Mailing` false))
    (if (`self.Mailing`)
      (set `self.MailClock` (+ (`self.MailClock`) DeltaSeconds))
      (set `self.MailPause` (- (`self.MailPause`) DeltaSeconds))
      (bind pOne (== (`self.StopNumber`) 0))
      (bind pTwo (== (`self.StopNumber`) 1))
      (bind pDone (>= (`self.StopNumber`) 3))
      (bind readyToThrow (and (not pDone) (and (not (`self.PaperOut`)) (<= (`self.MailPause`) 0.0))))
      (set `self.RackAt` (select `bool` pOne :`true` (`KismetMathLibrary.MakeVector` -185.0 479.0 119.0) :`false` (select `bool` pTwo :`true` (`KismetMathLibrary.MakeVector` -185.0 -597.0 119.0) :`false` (`KismetMathLibrary.MakeVector` -185.0 -157.0 119.0))))
      (bind aimPoint (`self.RackAt`))
      (bind paperFace (`KismetMathLibrary.GetForwardVector` rot))
      (bind windK (select `bool` pOne :`true` 0.0 :`false` (select `bool` pTwo :`true` 92.0 :`false` -134.0)))
      (bind holdPaper (or (`self.PushWater`) (`self.PushKeyboard`)))
      (bind origin (+ pos (* paperFace 48.0) (`KismetMathLibrary.MakeVector` 0.0 0.0 -19.0)))
      (bind forwardSpan (- (.x aimPoint) (.x origin)))
      (bind atLine (and (> forwardSpan 354.0) (and (< forwardSpan 1520.0) (> (.x paperFace) 0.44))))
      (if (and readyToThrow holdPaper)
        (set `self.Loaded` true)
        (set `self.ChargeSeconds` (+ (`self.ChargeSeconds`) DeltaSeconds))
        (if (>= (`self.ChargeSeconds`) 3.52) (set `self.ChargeSeconds` (- (`self.ChargeSeconds`) 3.52))))
      (set `self.MailForce` (- 1.0 (`KismetMathLibrary.Abs` (- 1.0 (/ (`self.ChargeSeconds`) 1.76)))))
      (bind effort (select `bool` (`self.Loaded`) :`true` (`self.MailForce`) :`false` 0.56))
      (bind muzzleSpeed (+ 601.0 (* effort 1160.0)))
      (bind velocity (+ (* paperFace muzzleSpeed) (`KismetMathLibrary.MakeVector` 0.0 0.0 405.0)))
      (bind halfAccel (`KismetMathLibrary.MakeVector` 0.0 windK -490.0))
      (bind eta (`KismetMathLibrary.FClamp` (/ forwardSpan (`KismetMathLibrary.FMax` 200.0 (.x velocity))) 0.0 3.2))
      (set `self.ReachSpot` """+parabola('origin','velocity','halfAccel','eta')+""")
      (bind missing (`KismetMathLibrary.Vector_Distance` (`self.ReachSpot`) aimPoint))
      (set `self.CalmAim` (and atLine (and (<= missing 49.0) (< eta 2.6))))
      (bind cocking (and readyToThrow (`self.Loaded`)))
      (bind predicting (and cocking atLine))
      (set `self.TipIndex` (select `bool` pOne :`true` 0 :`false` (select `bool` pTwo :`true` 14 :`false` 15)))
      (if cocking (set `self.TipIndex` (select `bool` (`self.CalmAim`) :`true` 2 :`false` 1)))
      (if (not atLine) (set `self.TipIndex` (select `bool` (>= forwardSpan 1520.0) :`true` 11 :`false` 10)))
      (if (and cocking (not holdPaper))
        (if atLine
          (set `self.ParcelStart` origin)
          (set `self.ParcelVel` velocity)
          (set `self.ParcelWind` halfAccel)
          (bind vz (.z velocity))
          (bind groundTime (/ (+ vz (`KismetMathLibrary.Sqrt` (`KismetMathLibrary.FMax` 0.0 (+ (* vz vz) (* 1960.0 (- (.z origin) 7.0)))))) 980.0))
          (set `self.AirEnd` (`KismetMathLibrary.FMin` eta groundTime))
          (set `self.ShotImpact` (`self.ReachSpot`))
          (set `self.AirTime` 0.0)
          (set `self.PaperOut` true)
          (set `self.Tosses` (+ (`self.Tosses`) 1))
          (`GameplayStatics.PlaySound2D` "/Game/S_MoonWet.S_MoonWet" 0.24 1.48)
          """+log('PRESS_FIRE_','(`KismetMathLibrary.MakeVector` muzzleSpeed eta missing)')+"""
          """+log('PRESS_START_','(`self.ParcelStart`)')+"""
          """+log('PRESS_VEL_','(`self.ParcelVel`)')+"""
          """+log('PRESS_WIND_','(`self.ParcelWind`)')+"""
          """+log('PRESS_LAND_','(`self.ShotImpact`)')+"""
        )
        (set `self.Loaded` false)
        (set `self.ChargeSeconds` 0.0))
      """+'\n     '.join(probe(i) for i in range(8))+"""
      """+move('Predict','(and predicting (not (`self.CalmAim`)))','(+ (`self.ReachSpot`) (`KismetMathLibrary.MakeVector` -18.0 0.0 0.0))')+"""
      """+move('GoodAim','(and predicting (`self.CalmAim`))','(+ (`self.ReachSpot`) (`KismetMathLibrary.MakeVector` -19.0 0.0 0.0))')+"""
      (if (`self.PaperOut`)
        (set `self.AirTime` (`KismetMathLibrary.FMin` (`self.AirEnd`) (+ (`self.AirTime`) DeltaSeconds)))
        (set `self.TipIndex` 3)
        (bind ft (`self.AirTime`))
        (bind centre """+parabola('(`self.ParcelStart`)','(`self.ParcelVel`)','(`self.ParcelWind`)','ft')+""")
        (bind tossRotation (`KismetMathLibrary.MakeRotator` (* 28.0 (`KismetMathLibrary.Sin` (* ft 6.1))) (* -623.0 ft) (* 69.0 ft)))
        """+move('Parcel','(`self.PaperOut`)','centre','tossRotation')+"""
        (bind landed (or (>= ft (`self.AirEnd`)) (<= (.z centre) 7.0)))
        (if landed
          """+log('PRESS_CONTACT_','centre')+"""
          (bind gapToSlot (`KismetMathLibrary.Vector_Distance` (`self.ShotImpact`) (`self.RackAt`)))
          (bind delta (- (`self.ShotImpact`) (`self.RackAt`)))
          (set `self.MailPause` 1.34)
          (if (and (<= gapToSlot 49.0) (>= (.z centre) 7.0))
             (set `self.PostNotice` 5)
             (if (<= gapToSlot 19.0)
               (set `self.GoldCount` (+ (`self.GoldCount`) 1))
               (set `self.PostNotice` 4))
             (set `self.StopNumber` (+ (`self.StopNumber`) 1))
             (`GameplayStatics.PlaySound2D` "/Game/S_MoonBell.S_MoonBell" 0.57 1.13)
             (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "PRESS_DELIVERED_" (`self.StopNumber`) "") false true)
             (else
               (bind horizontal (> (`KismetMathLibrary.Abs` (.y delta)) (`KismetMathLibrary.Abs` (.z delta))))
               (set `self.PostNotice` (select `bool` horizontal
                  :`true` (select `bool` (< (.y delta) 0.0) :`true` 6 :`false` 7)
                  :`false` (select `bool` (< (.z delta) 0.0) :`true` 8 :`false` 9)))
               (set `self.Missed` (+ (`self.Missed`) 1))
               (`GameplayStatics.PlaySound2D` "/Game/S_MoonTile.S_MoonTile" 0.44 0.81)
               (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "PRESS_MISS_" (`self.Missed`) "") false true)))
          (set `self.PaperOut` false))
        (else
          (bind drawPaper (+ pos (* paperFace 67.0) (* (`KismetMathLibrary.GetRightVector` rot) 28.0) (* (`KismetMathLibrary.GetUpVector` rot) (- (* effort 7.2) 25.0))))
          (bind posePaper (`KismetMathLibrary.ComposeRotators` (`KismetMathLibrary.MakeRotator` -19.0 -32.0 -28.0) rot))
          """+move('Parcel','(and readyToThrow (and (not (`self.HideHints`)) (not (`self.FinderHeld`))))','drawPaper','posePaper')+"""))
      (if (> (`self.MailPause`) 0.0) (set `self.TipIndex` (`self.PostNotice`)))
      (if (and pDone (<= (`self.MailPause`) 0.0))
          (set `self.TipIndex` (select `bool` (== (`self.GoldCount`) 3) :`true` 13 :`false` 12)))
      (bind beatMark (`KismetMathLibrary.Sin` (* 3.9 (`self.MailClock`))))
      (bind guideRot (`KismetMathLibrary.MakeRotator` (* 14.0 beatMark) 0.0 0.0))
      """+move('Ribbon','(and (not pDone) (and (<= (`self.MailPause`) 0.0) (not (`self.HideHints`))))','(+ aimPoint (`KismetMathLibrary.MakeVector` -11.0 0.0 0.0))','guideRot')+"""
      """+hide('Racks','false')+"""
      """+'\n     '.join(hide('Drop'+str(i),'(<= (`self.StopNumber`) '+str(i)+')') for i in range(3))+"""
      (set `/Game/BP_MoonHUD.MMPress` hud (+ 1 (`self.StopNumber`)))
      (set `/Game/BP_MoonHUD.MMAdvice` hud (`self.TipIndex`))
      (set `/Game/BP_MoonHUD.MMStamps` hud (`self.GoldCount`))
      (set `/Game/BP_MoonHUD.MMFuel` hud (select `bool` cocking :`true` (`self.MailForce`) :`false` 0.0))
      (set `/Game/BP_MoonHUD.MMLocked` hud (`self.CalmAim`))
      (if (`self.PressReport`)
         """+log('PRESS_POS_','pos')+"""
         """+log('PRESS_SCORE_','(`KismetMathLibrary.MakeVector` (`KismetMathLibrary.Conv_IntToDouble` (`self.StopNumber`)) (`KismetMathLibrary.Conv_IntToDouble` (`self.GoldCount`)) (`KismetMathLibrary.Conv_IntToDouble` (`self.Missed`)))')+""")
      (if (and (`self.MailDebug`) (`self.Loaded`))
         """+log('PRESS_TRACE_','(`KismetMathLibrary.MakeVector` (`self.MailForce`) eta missing)')+"""
         """+log('PRESS_TARGET_','(`self.ReachSpot`)')+""")
      (else
        """+'\n       '.join(hide(k,'true') for k in ('Racks Ribbon Parcel GoodAim Predict Drop0 Drop1 Drop2'.split()+['Arc'+str(i) for i in range(8)]))+"""))
"""
