# Layered HUD. Keep the cafe game state distinct from the street.
types.update({k:'Integer' for k in 'MMRounds MMChosen MMAside MMNotice MMTips'.split()})
types.update({k:'Boolean' for k in 'MMRelay MMShelve'.split()})
types['MMWobble']='Float (double-precision)'
def atlas(row,x,y,w):
    n=row if row.isnumeric() else f'(`KismetMathLibrary.Conv_IntToDouble` {row})'
    return f"""(`self.DrawTexture` self "/Game/T_MoonServe.T_MoonServe" {x} {y}
       (* s {w:.2f}) (* s {w*.125:.2f}) 0.0 (* 0.03125 {n})
       1.0 0.03125 (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0) "BLEND_Translucent" 1.0 false 0.0 (0 0))"""
def center(row,y,w):
    return atlas(row,'(- (* w 0.5) (* s '+str(w/2)+'))',y,w)
# Offer an actual continuation from the last brewed cup.
def banner(key):
    return center(key,'(- h (* s 142.0))',858)
hud=hud.replace(card('(`self.MMBrewLine`)','(- (* w 0.5) (* s 429.0))','(- h (* s 142.0))',858),
    '(if (== (`self.MMBrewLine`) 16) '+banner('31')+' (else '+card('(`self.MMBrewLine`)','(- (* w 0.5) (* s 429.0))','(- h (* s 142.0))',858)+'))')
serve="""
    (if (not (`self.MMQuiet`))
"""+atlas('(`self.MMRounds`)','(* s 31.0)','(* s 36.0)',724)+atlas('(+ 4 (`self.MMChosen`))','(- w (* s 790.0))','(* s 36.0)',759)+"""
    (if (< (`self.MMRounds`) 3)
"""+center('(`self.MMAside`)','(* s 37.0)',579)+"""
     (bind barX (- (* w 0.5) (* s 177.0)))
     (bind barY (* s 128.0))
     (bind fill (* 354.0 (`self.MMWobble`)))
"""+rect(-5,-5,364,23,.009,.014,.018)+rect(0,0,354,13,.046,.148,.131)+"""
     (if (> (`self.MMWobble`) 0.7)
"""+rect(0,0,'fill',13,.94,.123,.043)+' (else '+rect(0,0,'fill',13,.99,.57,.1)+'))'+"""
     (else
"""+center('(+ 23 (`self.MMTips`))','(- h (* s 265.0))',775)+"""))
"""+center('(`self.MMNotice`)','(- h (* s 126.0))',820)+""")
"""
# During a portrait keep the cup and the character clear of the normal HUD.
reply=atlas('(`self.MMNotice`)','(* s 27.0)','(* s 41.0)',914)
serve='(if (and (>= (`self.MMNotice`) 15) (<= (`self.MMNotice`) 18)) (if (not (`self.MMQuiet`)) '+reply+') (else '+serve+'))'
serve=serve.replace('barX','restX').replace('barY','restY').replace('fill','serveInk')
hud='(if (== (`self.MMCafe`) 7) '+serve+' (else '+hud+'))'
