"""Minimal derived cinematic correction. Reuses already compiled material assets."""
import json,hashlib
from pathlib import Path
import unreal as u
root=Path(u.Paths.project_dir()).resolve()
if root.name!="SeaGiantAstraUE": raise RuntimeError("Wrong project")
source="/Game/SeaGiant/StormAstraFinal"
target="/Game/SeaGiant/StormAstraClean"
assets=u.EditorAssetLibrary
if assets.does_asset_exist(target): raise RuntimeError("Clean already exists")
diag=(root/"qa"/"pawn-diagnostic.log").read_text(encoding="utf-8",errors="replace")
if "PersistentLevel.DefaultPawn_0.MeshComponent = MeshComponent0" not in diag:
    raise RuntimeError("Runtime default pawn not confirmed")
prior=[root/"Content"/"SeaGiant"/(name+".umap") for name in ("Storm","StormAstra","StormAstraFinal")]
hashes={str(p):hashlib.sha256(p.read_bytes()).hexdigest() for p in prior}
world=u.EditorLoadingAndSavingUtils.load_map(source)
if world is None: raise RuntimeError("Source missing")
a={x.get_actor_label():x for x in u.get_editor_subsystem(u.EditorActorSubsystem).get_all_level_actors()}
# The runtime log confirms a DefaultPawn with mesh spawned in the tested level.
# Preserve all actors; move spawn behind the fixed cinematic camera.
cam=a["SG_CineCamera"]
spawn=a["SG_ViewerStart"]
before=spawn.get_actor_location()
spawn.set_actor_location(u.Vector(3200,-1180,600),False,False)
folder="/Game/SeaGiant/FinalMaterials/"
sea=assets.load_asset(folder+"M_Final_M_CineWaveCrest")
moon=assets.load_asset(folder+"M_Final_M_CineGentleEyes")
if not sea or not moon: raise RuntimeError("Precompiled correction materials missing")
# Low-roughness, deep blue-gray PBR crest material; preserves all other actors' texture overrides.
# The earlier animated ocean material stays in StormAstraFinal (not overwritten).
a["SG_DeepSea"].get_component_by_class(u.StaticMeshComponent).set_material(0,sea)
a["SG_Moon"].get_component_by_class(u.StaticMeshComponent).set_material(0,moon)
if not u.EditorLoadingAndSavingUtils.save_map(world,target):
    raise RuntimeError("Save-as failed")
if any(hashlib.sha256(Path(path).read_bytes()).hexdigest()!=digest for path,digest in hashes.items()):
    raise RuntimeError("Prior map changed")
result={"valid":True,"source":source,"target":target,"prior_map_hashes_unchanged":True,
        "runtime_default_pawn_mesh_confirmed":True,"spawn_before":[before.x,before.y,before.z],
        "spawn_after":[3200,-1180,600],"scene_actors_deleted":0,
        "sea_material":sea.get_path_name(),"moon_material":moon.get_path_name(),
        "note":"Sea uses existing low-roughness PBR material, earlier procedural normal retained in prior version; no new material compile requested.",
        "actual_pixels_verified":False}
(root/"qa"/"clean_result.json").write_text(json.dumps(result,indent=2),encoding="utf-8")
u.log("SEA_GIANT_UE_CLEAN_RESULT "+json.dumps(result))