from pathlib import Path
file=Path(__file__).with_name("build_logic.py")
env={"__file__":str(file),"__name__":"logic"}
exec(file.read_text(encoding='utf-8-sig'),env)
env['build_mission']()
