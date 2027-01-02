using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Security.Cryptography;
using UnityEditor;
using UnityEngine;

namespace CatNap.RigLab.Editor
{
    public static partial class RigLabBuilder
    {
        static readonly string[] R13bNames={"RigRest","RigHeldLeft","RigHeldRight","RigLandRear","RigRelax"};
        static readonly string[] R13bExactSha={
            "015d0a116f183ed9fbe69af16156ec681049a8caa6e4a58ceccb0d58cd476d05",
            "3a1923577950f8e5f131a35ebdf23c4cb1ad648f14921403b59421943e725d52",
            "037398a7c27a52d47d4c8901d639610c147527504175f2340178eb4cf2257616",
            "0fde622843f9575d1966cb2aecb97b879c1ff60622f2812ef4e54169a27c0d26",
            "930bd9d3115bb3baf00326578dfd52f12dea9d33ef8b0293c2ac3ced4281c1cb"};
        const string R13bReceiptSha="a4d744dfcc2942495c2ac6de07a68ca84c417c5393f7e9f3f0b688fb605ce6b9";
        static readonly float[] R13bShapeFractions={0f,0f,0f,1f,.26f};

        [Serializable] sealed class R13bTakeRow
        {
            public string pose,fbxPath,sha256,actualBoneClip,actualShapeClip,actualPoseClip;
            public string[] actualAvailableClips;
            public bool mergedActualTracks,triangleExact,bonePathExact;
            public int actualBoneCurves,actualBellyLoadCurves,actualSkinMeshes,actualVertices,actualBonePaths;
            public float meshVertexMaxDifference,skinWeightMaxDifference,bindMatrixMaxDifference,
                shapePointMaxDifference,shapeFrameWeightMaxDifference;
            public string actualBellyLoadMesh,actualBellyLoadName;
            public float actualBellyLoadWeight,actualBellyLoadFrameWeight,actualBellyLoadFraction,actualBoneAngleDifference;
            public Vector3 actualHeadWorld,actualHipWorld;
        }
        [Serializable] sealed class R13bImportReceipt
        {
            public string schema="R13aUnityRigImport.v1",artBlenderReceiptSha256,actualSourceManifestSha256,baseFbxSha256;
            public string actualBaseAnimatorRoot,actualBaseAvatar;
            public bool actualBaseAvatarValid;
            public bool sceneCreated,allActualTopologyMatches,allActualSamplesMatch;
            public R13bTakeRow[] takes;
        }
        sealed class R13bImportSet
        {
            internal string basePath;
            internal GameObject baseModel;
            internal AnimationClip[] clips;
            internal R13bImportReceipt receipt;
        }
        static string ShaFile(string p)
        {
            using(var sha=SHA256.Create())using(var f=File.OpenRead(p))
                return BitConverter.ToString(sha.ComputeHash(f)).Replace("-","").ToLowerInvariant();
        }
        static R13bImportSet ImportR13b()
        {
            string artReceipt=Path.Combine(ProjectRoot(),Art+"/unity_clip_fbx_receipt.json");
            string artManifest=Path.Combine(ProjectRoot(),Art+"/rig_manifest.json");
            if(!File.Exists(artReceipt) || ShaFile(artReceipt)!=R13bReceiptSha)
                throw new InvalidOperationException("Missing/mismatched approved R13b Blender five-FBX receipt");
            if(!File.Exists(artManifest))throw new InvalidOperationException("Missing actual R13b source art manifest");
            if(!AssetDatabase.IsValidFolder(Generated))AssetDatabase.CreateFolder(Base,"Generated");
            string[] models=AssetDatabase.FindAssets("t:Model",new[]{Art}).Select(AssetDatabase.GUIDToAssetPath)
                .Where(p=>p.EndsWith(".fbx",StringComparison.OrdinalIgnoreCase)).Distinct().ToArray();
            if(models.Length!=5)throw new InvalidOperationException("Require exactly five individually approved FBXs; combined FBX is prohibited");
            var set=new R13bImportSet{clips=new AnimationClip[5],receipt=new R13bImportReceipt{
                artBlenderReceiptSha256=R13bReceiptSha,actualSourceManifestSha256=ShaFile(artManifest),takes=new R13bTakeRow[5]}};
            var prefabs=new GameObject[5];var paths=new string[5];
            for(int i=0;i<5;i++){
                string n=R13bNames[i];
                var match=models.Where(p=>Path.GetFileNameWithoutExtension(p)==n).ToArray();
                if(match.Length!=1)throw new InvalidOperationException("Actual approved individual FBX missing/ambiguous: "+n);
                string p=paths[i]=match[0];string sha=ShaFile(Path.Combine(ProjectRoot(),p));
                if(sha!=R13bExactSha[i])throw new InvalidOperationException("Approved "+n+" SHA mismatch: "+sha);
                var importer=AssetImporter.GetAtPath(p) as ModelImporter;
                if(importer==null)throw new InvalidOperationException("No actual ModelImporter: "+p);
                importer.animationType=ModelImporterAnimationType.Generic;
                // Actual R13 Player failure: NoAvatar (0) creates neither
                // Avatar nor Animator. Generate the Generic Avatar from each
                // actual source rig instead of sampling non-Legacy clips naked.
                importer.avatarSetup=ModelImporterAvatarSetup.CreateFromThisModel;
                importer.importAnimation=true;importer.importBlendShapes=true;
                importer.animationCompression=ModelImporterAnimationCompression.Off;
                importer.resampleCurves=true;
                importer.isReadable=true;importer.optimizeGameObjects=false;
                importer.materialImportMode=ModelImporterMaterialImportMode.ImportStandard;
                importer.SaveAndReimport();
                prefabs[i]=AssetDatabase.LoadAssetAtPath<GameObject>(p);
                if(prefabs[i]==null)throw new InvalidOperationException("Missing actual imported FBX: "+p);
                set.receipt.takes[i]=new R13bTakeRow{pose=n,fbxPath=p,sha256=sha};
            }
            set.basePath=paths[0];set.baseModel=prefabs[0];set.receipt.baseFbxSha256=R13bExactSha[0];
            var baseRoot=AnimationRoot(set.baseModel);
            Animator actual=baseRoot.GetComponent<Animator>();
            set.receipt.actualBaseAnimatorRoot=baseRoot.name;set.receipt.actualBaseAvatar=actual.avatar.name;
            set.receipt.actualBaseAvatarValid=actual.avatar.isValid;
            Debug.Log("R13a actual imported Generic Animator: "+baseRoot.name+" Avatar "+actual.avatar.name+" valid="+actual.avatar.isValid);
            for(int i=0;i<5;i++)
            {
                var row=set.receipt.takes[i];
                CompareImportedRig(set.baseModel,prefabs[i],row);
                AnimationClip[] all=AssetDatabase.LoadAllAssetsAtPath(paths[i]).OfType<AnimationClip>()
                    .Where(a=>!a.name.StartsWith("__preview__",StringComparison.Ordinal)).ToArray();
                row.actualAvailableClips=all.Select(a=>a.name).ToArray();
                AnimationClip[] named=all.Where(a=>a.name==row.pose ||
                    a.name.EndsWith("|"+row.pose,StringComparison.Ordinal)).ToArray();
                // Some actual importers name the sole FBX take differently.
                // Accept a sole imported take only; never guess among several.
                AnimationClip[] chosen=named.Length>0?named:all.Length==1?all:Array.Empty<AnimationClip>();
                if(chosen.Length==0)throw new InvalidOperationException(row.pose+": no unambiguous real imported clip. Actual "+string.Join(", ",row.actualAvailableClips));
                set.clips[i]=ChooseActualTrackClip(chosen,row,baseRoot,i);
            }
            set.receipt.allActualTopologyMatches=true;
            return set;
        }
        static GameObject AnimationRoot(GameObject model)
        {
            Animator[] a=model.GetComponentsInChildren<Animator>(true);
            if(a.Length!=1 || a[0].avatar==null || !a[0].avatar.isValid || a[0].avatar.isHuman)
                throw new InvalidOperationException("Actual valid Generic Animator/Avatar missing or ambiguous: "+model.name);
            return a[0].gameObject;
        }
        static bool BoneBinding(EditorCurveBinding b)
        {
            return b.type==typeof(Transform) && (b.propertyName.IndexOf("Rotation",StringComparison.OrdinalIgnoreCase)>=0 ||
                b.propertyName.IndexOf("Position",StringComparison.OrdinalIgnoreCase)>=0 ||
                b.propertyName.IndexOf("Euler",StringComparison.OrdinalIgnoreCase)>=0);
        }
        static bool BellyBinding(EditorCurveBinding b)
        {
            return b.type==typeof(SkinnedMeshRenderer) && b.propertyName.StartsWith("blendShape.",StringComparison.Ordinal) &&
                b.propertyName.IndexOf("BellyLoad",StringComparison.OrdinalIgnoreCase)>=0;
        }
        static bool SameBinding(EditorCurveBinding a,EditorCurveBinding b)=>a.path==b.path && a.type==b.type && a.propertyName==b.propertyName;
        static AnimationClip ChooseActualTrackClip(AnimationClip[] candidates,R13bTakeRow row,GameObject baseRoot,int q)
        {
            var bone=candidates.Where(c=>AnimationUtility.GetCurveBindings(c).Any(BoneBinding)).ToArray();
            if(bone.Length!=1)throw new InvalidOperationException(row.pose+": expected one actual bone animation take, got "+bone.Length);
            AnimationClip chosen=bone[0];row.actualBoneClip=chosen.name;
            EditorCurveBinding[] mainBindings=AnimationUtility.GetCurveBindings(chosen);
            var shape=candidates.Where(c=>AnimationUtility.GetCurveBindings(c).Any(BellyBinding)).ToArray();
            if(shape.Length>1)throw new InvalidOperationException(row.pose+": ambiguous actual BellyLoad takes; no guessed selection");
            if(shape.Length==1){
                row.actualShapeClip=shape[0].name;
                if(shape[0]!=chosen){
                    // Source curves only. If Unity separates the genuine bone
                    // and shape actions, combine exactly those imported curves.
                    // We do not synthesize a weight from the receipt or retarget
                    // guessed paths. Actual samples below must match artist QA.
                    AnimationClip merged=new AnimationClip{name=row.pose+"_ActualImportedTracks",frameRate=chosen.frameRate};
                    foreach(var b in mainBindings)AnimationUtility.SetEditorCurve(merged,b,AnimationUtility.GetEditorCurve(chosen,b));
                    foreach(var b in AnimationUtility.GetObjectReferenceCurveBindings(chosen))
                        AnimationUtility.SetObjectReferenceCurve(merged,b,AnimationUtility.GetObjectReferenceCurve(chosen,b));
                    foreach(var b in AnimationUtility.GetCurveBindings(shape[0]).Where(BellyBinding)){
                        if(mainBindings.Any(x=>SameBinding(x,b)))throw new InvalidOperationException("Conflicting imported BellyLoad curve "+row.pose);
                        AnimationUtility.SetEditorCurve(merged,b,AnimationUtility.GetEditorCurve(shape[0],b));
                    }
                    string dest=Generated+"/"+merged.name+".anim";
                    if(AssetDatabase.LoadAssetAtPath<AnimationClip>(dest)!=null)throw new InvalidOperationException("Refuse overwrite actual-track merge: "+dest);
                    AssetDatabase.CreateAsset(merged,dest);chosen=merged;row.mergedActualTracks=true;
                }
            }
            else if(R13bShapeFractions[q]>0.01f)
                throw new InvalidOperationException(row.pose+": actual nonzero BellyLoad curve missing after Unity import");
            var bindings=AnimationUtility.GetCurveBindings(chosen);
            row.actualBoneCurves=bindings.Count(BoneBinding);row.actualBellyLoadCurves=bindings.Count(BellyBinding);
            row.actualPoseClip=chosen.name;
            foreach(EditorCurveBinding b in bindings)
            {
                Transform t=string.IsNullOrEmpty(b.path)?baseRoot.transform:baseRoot.transform.Find(b.path);
                if(t==null)throw new InvalidOperationException(row.pose+": actual curve path not present on RigRest: "+b.path);
                if(b.type==typeof(SkinnedMeshRenderer) && t.GetComponent<SkinnedMeshRenderer>()==null)
                    throw new InvalidOperationException(row.pose+": actual shape path has no base renderer: "+b.path);
            }
            return chosen;
        }
    }
}