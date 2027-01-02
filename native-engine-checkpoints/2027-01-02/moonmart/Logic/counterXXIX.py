from pathlib import Path
for script in ['hudXXVI.py','missionXXIII.py','brewXXIX.py']:
 f=Path(__file__).with_name(script)
 exec(f.read_text(encoding='utf8'),{'__name__':'counter','__file__':str(f)})
