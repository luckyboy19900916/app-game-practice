# I1 real 3D independent representative scene
No D/E/H background imagery or painted tram/crown projection. Only reused self-created D original single-leaf alpha atlas; texture is genuinely UV-mapped to individual bent 3D leaf geometry. Real facade bays, rails, stone curb, canal, boat, branches and attached leaves, rigid rounded tram body/actual wheels, windows and actual practical emitters share one fixed perspective camera and Cycles material/lighting scene. Procedural original stone, wood, copper, enamel and water materials. CPU only; no iMac GPU use, no audio.
Cycle initially tests 2.5/4.2/5.7 keyframes and adequate sample quality before any full representative animation. Comparison against G17 2.5–7s. Geometry/physics counts are diagnostics only, not aesthetic approval. Not real mobile/interactive validation.
`blender -b -t 4 --python I1.py -- --out key --width 800 --samples 16 --times 2.5 4.2 5.7`
`blender -b -t 4 --python I1.py -- --out quality --width 800 --samples 64 --times 5.7`
Only if independent art gate approves: `blender -b -t 4 --python I1.py -- --out sample --width 800 --samples 16 --start 2.5 --end 7 --fps 24`
No public asset downloading or third-party scene use. Remain independent of G/H and all original files.
