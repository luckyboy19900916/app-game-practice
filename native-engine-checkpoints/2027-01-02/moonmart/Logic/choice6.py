from pathlib import Path
d6=Path(__file__).parent
if 'info' not in globals():info=print
for path6,func6 in [('build_logic','build_hud'),('build_logic','build_mission'),('build_tour','build_tour')]:
 f6=d6/(path6+'.py')
 scope6={'__name__':path6,'__file__':str(f6)}
 exec(f6.read_text(encoding='utf-8-sig'),scope6)
 scope6[func6]()
 info('SAVED',path6,func6)
