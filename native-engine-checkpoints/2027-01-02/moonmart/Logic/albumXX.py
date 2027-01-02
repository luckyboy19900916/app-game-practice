"""Morning street photography. The album measures the player's real view,
not the position of a helper camera or the state of a playback track.
"""
def variables(m):
    m.update({s:'Boolean' for s in ('DawnWorld','Collecting','AlbumKey','BadCrop','MorningTrace','MorningTest','MorningCapture','MorningClean','MorningBad')})
    m.update({s:'Integer' for s in ('Developed','AlbumPrompt','MorningStep','MorningCue','MorningFrame')})
    m.update({s:'Float (double-precision)' for s in ('DevelopTime','PhotoRest','PhotoTime')})
    m.update(Subject='Vector Structure',MorningLook='Vector Structure',MorningGoal='Vector Structure')

init="""
  (set `self.DawnWorld` (== (`GameplayStatics.GetCurrentLevelName` true) "Daybreak"))
  (set `self.Collecting` (`self.DawnWorld`))
  (set `self.MorningTest` (`KismetSystemLibrary.ParseParam` options "MoonPhotoWalk"))
  (set `self.MorningTrace` (`KismetSystemLibrary.ParseParam` options "MoonPhotoLog"))
  (set `self.MorningClean` (`KismetSystemLibrary.ParseParam` options "MoonPhotoClean"))
  (set `self.MorningCapture` (`KismetSystemLibrary.ParseParam` options "MoonPhotoFilm"))
  (set `self.MorningBad` (`KismetSystemLibrary.ParseParam` options "MoonPhotoMiss"))
"""
keys="""
(event `Key|L`
 (:`Pressed` (if (and (and (`self.DawnWorld`) (not (`self.Mailing`))) (and (not (`self.BookOpen`)) (not (`self.AlbumKey`))))
    (set `self.AlbumKey` true)
    (set `self.Collecting` (not (`self.Collecting`)))
    (`KismetSystemLibrary.PrintString` (select `bool` (`self.Collecting`) :`true` "ALBUM_ENTER" :`false` "ALBUM_LEAVE") false true)
    (set `self.LensHint` 0.0)))
 (:`Released` (set `self.AlbumKey` false)))
"""
# Draw a little compass using the same angular measurement as the shutter.
hud="""
  (if (not (`self.MMHide`))
    (`self.DrawTexture` self "/Game/T_MoonDawn.T_MoonDawn" (* s 42.0) (* s 40.0)
      (* s 793.0) (* s 96.0) 0.0 (* 0.0625 (`KismetMathLibrary.Conv_IntToDouble` (- (`self.MMSheet`) 1)))
      1.0 0.0625 (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0) "BLEND_Translucent" 1.0 false 0.0 (0 0))
    (`self.DrawTexture` self "/Game/T_MoonDawn.T_MoonDawn"
      (- (* w 0.5) (* s 420.0)) (- h (* s 139.0))
      (* s 840.0) (* s 102.0) 0.0 (* 0.0625 (`KismetMathLibrary.Conv_IntToDouble` (`self.MMGuide`)))
      1.0 0.0625 (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0) "BLEND_Translucent" 1.0 false 0.0 (0 0))
    (if (< (`self.MMSheet`) 5)
      (bind px (+ (* w 0.5) (* s (`self.MMRight`))))
      (bind py (+ (* h 0.5) (* s (`self.MMDown`))))
      (bind ok (== (`self.MMGuide`) 12))
      (bind hue (select `bool` ok :`true` 1.0 :`false` 0.62))
      (bind sat (select `bool` ok :`true` 0.14 :`false` 1.0))
      (`self.DrawRect` self (struct :`R` 0.014 :`G` 0.039 :`B` 0.039 :`A` 0.73) (- px (* s 10.0)) (- py (* s 10.0)) (* s 20.0) (* s 20.0))
      (if ok
        (`self.DrawRect` self (struct :`R` 0.14 :`G` 1.0 :`B` 0.14 :`A` 1.0) (- px (* s 6.0)) (- py (* s 6.0)) (* s 12.0) (* s 12.0))
        (else
        (`self.DrawRect` self (struct :`R` 1.0 :`G` 0.62 :`B` 0.14 :`A` 1.0) (- px (* s 6.0)) (- py (* s 6.0)) (* s 12.0) (* s 12.0))))
      {reticle}))
"""

# A patient friend waits at the crosswalk until the third image is in the book.
wait="""
    (if (and (`self.Collecting`) (and (< (`self.Developed`) 3) (and (== (`self.Phase`) 0) (== (`self.WalkerAt`) -234.0))))
      (set `self.PauseWalk` 4.2))
"""
# Restrict taking close-ups to the front of the display. Facing the correct way
# from inside the store must never count, even if the target is very close.
measure="""
    (bind opened (and (`self.Collecting`) (and (== (`self.Phase`) 0) (not (`self.SkiffSailing`)))))
    (bind bookPage (select `bool` opened :`true` (+ (`self.Developed`) 1) :`false` 0))
    (set `/Game/BP_MoonHUD.MMSheet` hud bookPage)
    (if opened
      (bind wide (== (`self.Developed`) 0))
      (bind dogshot (== (`self.Developed`) 2))
      (set `self.DevelopTime` (- (`self.DevelopTime`) DeltaSeconds))
      (set `self.Subject` (-165 0 351))
      (if (== (`self.Developed`) 1) (set `self.Subject` (-69 -371 80)))
      (if dogshot (set `self.Subject` (`KismetMathLibrary.MakeVector` (.x pupPos) (.y pupPos) 34.0)))
      (if (== (`self.Developed`) 3) (set `self.Subject` (-57 252 112)))
      (bind want (`KismetMathLibrary.FindLookAtRotation` pos (`self.Subject`)))
      (bind diff (`KismetMathLibrary.NormalizedDeltaRotator` want rot))
      (bind span (`KismetMathLibrary.Vector_Distance2D` pos (`self.Subject`)))
      (bind far (select `bool` wide :`true` 1670.0 :`false` 424.0))
      (bind near (select `bool` wide :`true` 667.0 :`false` (select `bool` dogshot :`true` 84.0 :`false` 77.0)))
      (bind radius (select `bool` wide :`true` 14.5 :`false` 6.62))
      (bind centered (and (< (`KismetMathLibrary.Abs` (.yaw diff)) radius) (< (`KismetMathLibrary.Abs` (.pitch diff)) (* 0.91 radius))))
      (bind clearView (or dogshot (< (.x pos) (- (.x (`self.Subject`)) 57.0))))
      (bind waitingForGreeting (and dogshot (not (`self.MetPup`))))
      (bind inFrame (and (not waitingForGreeting) (and clearView (and centered (and (> span near) (< span far))))))
      (bind lensOkay (select `bool` wide :`true` (not (`self.FinderHeld`)) :`false` (`self.FinderHeld`)))
      (bind accept (and inFrame lensOkay))
      (bind mag (select `bool` (`self.FinderHeld`) :`true` 38.0 :`false` 16.8))
      (set `/Game/BP_MoonHUD.MMRight` hud (`KismetMathLibrary.FClamp` (* mag (.yaw diff)) -784.0 784.0))
      (set `/Game/BP_MoonHUD.MMDown` hud (`KismetMathLibrary.FClamp` (* -1.0 mag (.pitch diff)) -326.0 338.0))
      (set `self.AlbumPrompt` (+ 5 (`self.Developed`)))
      (if (and lensOkay (not waitingForGreeting))
        (set `self.AlbumPrompt` 9)
        (if (> span far) (set `self.AlbumPrompt` 10))
        (if (or (< span near) (not clearView)) (set `self.AlbumPrompt` 11))
        (if accept (set `self.AlbumPrompt` 12)))
      (if (and (`self.SnapNow`) (< (`self.Developed`) 4))
        (set `self.BadCrop` (not accept))
        (set `self.DevelopTime` 1.32)
        (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "ALBUM_AIM_" (`KismetMathLibrary.MakeVector` span (.yaw diff) (.pitch diff)) "") false true)
        (if accept
          (set `self.Developed` (+ (`self.Developed`) 1))
          (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "ALBUM_PRINT_" (`self.Developed`) "") false true)
          (if (== (`self.Developed`) 4)
            (`GameplayStatics.PlaySound2D` "/Game/S_MoonBell.S_MoonBell" 0.64))
          (else
            (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "ALBUM_RETRY_" (`self.Developed`) "") false true))))
      (if (> (`self.DevelopTime`) 0.0)
        (set `self.AlbumPrompt` (select `bool` (`self.BadCrop`) :`true` 13 :`false` 15)))
      (if (>= (`self.Developed`) 4) (set `self.AlbumPrompt` 14))
      (set `/Game/BP_MoonHUD.MMGuide` hud (`self.AlbumPrompt`))
      (if (`self.MorningTrace`)
        (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MORNING_POS_" pos "") false true)
        (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Vector` "" "MORNING_FRAME_" (`KismetMathLibrary.MakeVector` span (.yaw diff) (.pitch diff)) "") false true)
        (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "MORNING_PROMPT_" (`self.AlbumPrompt`) "") false true)))
"""

walk=""
