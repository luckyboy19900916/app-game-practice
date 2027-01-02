from pathlib import Path
for script in ['presswalkXXIII.py','missionXXIII.py']:
 f=Path(__file__).with_name(script)
 exec(f.read_text(encoding='utf8'),{'__name__':'first','__file__':str(f)})
