from pathlib import Path
for script in ['hudXXVI.py','brewXXIX.py','serveXXIX.py','serveWalkXXIX.py']:
 f=Path(__file__).with_name(script)
 exec(f.read_text(encoding='utf8'),{'__name__':'final','__file__':str(f)})
