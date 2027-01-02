"""In-game contact sheet. The four pictures are read back from the
player's own runtime shutter, never from the development screenshots.
"""
def variables(m):
    m.update({f'PicKey{i}':'Boolean' for i in range(1,5)})
    m.update({k:'Boolean' for k in ['BookOpen','BookKey','HasFrame','RecordTick','IsKeeper']})
    m.update({k:'Integer' for k in ['SessionNumber','Plate','LoadTick','ClipN']})
    m.update({k:'String' for k in ['PhotoFile','PendingName']})
    m.update(RecordTime='Float (double-precision)')
def picture_types():
    return {**{f'MMShot{i}':'Texture2D Object Reference' for i in range(1,5)},'MMBook':'Integer'}
init="""
  (set `self.SessionNumber` (`KismetMathLibrary.RandomIntegerInRange` 1000000 1999999999))
"""
keys="""
(event `Key|I`
 (:`Pressed`
    (if (and (and (`self.Collecting`) (not (`self.BookKey`))) (and (== (`self.Phase`) 0) (not (`self.SkiffSailing`))))
      (set `self.BookKey` true)
      (set `self.BookOpen` (not (`self.BookOpen`)))
      (set `self.Plate` 0)
      (bind player (`GameplayStatics.GetPlayerController` 0))
      (`Controller.SetIgnoreMoveInput` player (`self.BookOpen`))
      (`Controller.SetIgnoreLookInput` player (`self.BookOpen`))
      (`KismetSystemLibrary.PrintString` (select `bool` (`self.BookOpen`) :`true` "ALBUM_OPEN" :`false` "ALBUM_CLOSE") false true)))
 (:`Released` (set `self.BookKey` false)))
"""
for i,key in enumerate(['One','Two','Three','Four'],1):
    keys+=f"""
(event `Key|{key}` (:`Pressed`
  (if (and (`self.BookOpen`) (not (`self.PicKey{i}`)))
    (set `self.PicKey{i}` true)
    (set `self.Plate` (select `bool` (== (`self.Plate`) {i}) :`true` 0 :`false` {i}))
    (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.BuildString_Int` "" "ALBUM_VIEW_" (`self.Plate`) "") false true)))
  (:`Released` (set `self.PicKey{i}` false)))
"""
before="""
    (set `self.RecordTime` (+ (`self.RecordTime`) DeltaSeconds))
    (set `self.IsKeeper` false)
    (set `self.RecordTick` (and (`self.MorningCapture`) (> (`self.RecordTime`) 1.42)))
    (set `/Game/BP_MoonHUD.MMBook` hud (select `bool` (`self.BookOpen`) :`true` (+ (`self.Plate`) 1) :`false` 0))
    (if (> (`self.LoadTick`) 0)
       (set `self.LoadTick` (- (`self.LoadTick`) 1))
       (if (== (`self.LoadTick`) 0)
          (bind folder (`KismetStringLibrary.Concat_StrStr` (`KismetSystemLibrary.GetProjectSavedDirectory`) "Screenshots/Windows/"))
          (bind source (`KismetStringLibrary.Concat_StrStr` folder (`self.PendingName`)))
          (bind currentPhoto (`KismetRenderingLibrary.ImportFileAsTexture2D` source))
          (if (`KismetSystemLibrary.IsValid` currentPhoto)
            (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.Concat_StrStr` "PLATE_LOADED_" (`self.PendingName`)) false true)
            (else (`KismetSystemLibrary.PrintString` (`KismetStringLibrary.Concat_StrStr` "PLATE_ERROR_" source) false true)))
"""
for i in range(1,5):
    before+=f"""          (if (== (`self.ClipN`) {i}) (set `/Game/BP_MoonHUD.MMShot{i}` hud currentPhoto))
"""
before+="""
       ))
    (if (and (`self.BookOpen`) (`self.SnapNow`))
       (set `self.SnapNow` false)
       (set `self.PhotoCooldown` 0.39)
       (`GameplayStatics.PlaySound2D` "/Game/S_MoonShutter.S_MoonShutter" 0.63)
       (if (not (`self.RecordTick`)) (`KismetSystemLibrary.ExecuteConsoleCommand` "Shot"))
       (`KismetSystemLibrary.PrintString` "ALBUM_SHEET_SAVED" false true))
    (if (`self.RecordTick`)
      (bind stamp (`KismetTextLibrary.Conv_TextToString` (`KismetTextLibrary.Conv_IntToText` (`self.MorningFrame`) false false 5 10)))
      (set `self.PhotoFile` (`KismetStringLibrary.Concat_StrStr` (`KismetStringLibrary.Concat_StrStr` "Dawn_" stamp) ".png")))
"""
shutter="""
      (if (`self.IsKeeper`)
        (if (not (`self.RecordTick`))
          (bind roll (`KismetStringLibrary.BuildString_Int` "" "Morning_" (`self.SessionNumber`) "_"))
          (set `self.PhotoFile` (`KismetStringLibrary.BuildString_Int` roll "" (`self.Developed`) ".png")))
        (set `self.PendingName` (`self.PhotoFile`))
        (set `self.ClipN` (`self.Developed`))
        (set `self.LoadTick` 7))
      (if (not (`self.RecordTick`))
        (if (`self.IsKeeper`)
          (bind path (`KismetStringLibrary.Concat_StrStr` (`KismetStringLibrary.Concat_StrStr` "Shot filename=" (`self.PhotoFile`)) " -nosuffix"))
          (`KismetSystemLibrary.ExecuteConsoleCommand` path)
          (else (`KismetSystemLibrary.ExecuteConsoleCommand` "Shot"))))
"""
after="""
    (if (`self.RecordTick`)
      (if (== (`self.MorningFrame`) 0) (`KismetSystemLibrary.PrintString` "MORNING_FILM_FIRST" false true))
      (`KismetSystemLibrary.ExecuteConsoleCommand` (`KismetStringLibrary.Concat_StrStr` (`KismetStringLibrary.Concat_StrStr` "Shot filename=" (`self.PhotoFile`)) " -nosuffix"))
      (set `self.MorningFrame` (+ (`self.MorningFrame`) 1)))
"""

def pos(x,y,w,h):
    return f'(+ (* w 0.5) (* s {x:.2f})) (+ (* h 0.5) (* s {y:.2f})) (* s {w:.2f}) (* s {h:.2f})'
def rect(x,y,w,h,c):
    return f'(`self.DrawRect` self (struct :`R` {c[0]} :`G` {c[1]} :`B` {c[2]} :`A` {c[3]}) {pos(x,y,w,h)})'
def line(row,x,y,width):
    return f'(`self.DrawTexture` self "/Game/T_MoonProof.T_MoonProof" {pos(x,y,width,width*128/1360)} 0.0 {row/8:.3f} 1.0 0.125 (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0) "BLEND_Translucent" 1.0 false 0.0 (0 0))'
def photo(i,x,y,width):
    height=width*9/16
    shadow=rect(x-13,y-8,width+36,height+79,(.009,.016,.023,.82))
    mount=rect(x-14,y-14,width+28,height+76,(.963,.881,.722,1.0))
    opening=rect(x,y,width,height,(.022,.072,.069,1.0))
    caption=line(i-1,x,y+height+2,min(590,width))
    return f"""
    {shadow} {mount} {opening}
    (if (`KismetSystemLibrary.IsValid` (`self.MMShot{i}`))
       (`self.DrawTexture` self (`self.MMShot{i}`) {pos(x,y,width,height)} 0.0 0.0 1.0 1.0
           (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0) "BLEND_Opaque" 1.0 false 0.0 (0 0))
       (else
         (if (> (`self.MMSheet`) {i}) {line(7,x,y+height/2-30,width)}
           (else {line(6,x,y+height/2-30,width)}))))
    {caption}
"""
hud="""
    (`self.DrawRect` self (struct :`R` 0.007 :`G` 0.025 :`B` 0.031 :`A` 0.94) 0.0 0.0 w h)
"""
hud+=line(4,-446,-524,892)+'\n'+line(5,-529,442,1058)
hud+='\n   (if (== (`self.MMBook`) 1)\n'
for i in range(1,5):
    hud+=photo(i,-632+(i-1)%2*658,-403+(i-1)//2*426,606)
hud+='    )\n'
for i in range(1,5):
    hud+=f"""    (if (== (`self.MMBook`) {i+1}) {photo(i,-661,-401,1322)})
"""
