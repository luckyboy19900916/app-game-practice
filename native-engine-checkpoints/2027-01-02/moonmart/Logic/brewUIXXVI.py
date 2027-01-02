types={k:'Integer' for k in 'MMCafe MMLid MMBrewLine MMHits'.split()}
types.update({k:'Float (double-precision)' for k in 'MMDose MMTarget MMBand'.split()})
types['MMQuiet']='Boolean'
def card(row,x,y,w):
    return f"""(`self.DrawTexture` self "/Game/T_MoonBrew.T_MoonBrew" {x} {y}
       (* s {w:.2f}) (* s {w*.125:.2f}) 0.0 (* 0.03125 (`KismetMathLibrary.Conv_IntToDouble` {row}))
       1.0 0.03125 (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 1.0) "BLEND_Translucent" 1.0 false 0.0 (0 0))"""
def rect(x,y,w,h,r,g,b):
    return f'(`self.DrawRect` self (struct :`R` {r} :`G` {g} :`B` {b} :`A` 0.98) (+ barX (* s {x})) (+ barY (* s {y})) (* s {w}) (* s {h}))'
hud="""
    (if (not (`self.MMQuiet`))
"""+card('(- (`self.MMCafe`) 1)','(* s 30.0)','(* s 34.0)',768)+card('(+ 4 (`self.MMLid`))','(- w (* s 798.0))','(* s 34.0)',768)+card('(`self.MMBrewLine`)','(- (* w 0.5) (* s 429.0))','(- h (* s 142.0))',858)+"""
      (if (< (`self.MMBrewLine`) 14)
        (bind barX (- (* w 0.5) (* s 340.0)))
        (bind barY (- h (* s 187.0)))
        (bind bandL (* 680.0 (- (`self.MMTarget`) (`self.MMBand`))))
        (bind bandW (* 1360.0 (`self.MMBand`)))
        (bind mark (* 680.0 (`self.MMDose`)))
"""+rect(-7,-7,694,38,.009,.019,.022)+rect(0,0,680,24,.086,.148,.15)+rect('0.0',0,'mark',24,.07,.6,.47)+rect('bandL',0,'bandW',24,.99,.49,.065)+rect('(- (* 680.0 (`self.MMTarget`)) 3.0)',0,6,24,1.0,.91,.5)+rect('(- mark 8.0)',-11,16,46,.018,.022,.03)+rect('(- mark 4.0)',-9,8,42,1.0,1.0,.94)+"""
       (else
"""+card('(+ 18 (`self.MMHits`))','(- (* w 0.5) (* s 361.0))','(- h (* s 246.0))',722)+""")))
"""
