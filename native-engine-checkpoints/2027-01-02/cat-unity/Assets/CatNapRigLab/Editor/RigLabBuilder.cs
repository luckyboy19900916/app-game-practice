using System;
using System.IO;
using System.Security.Cryptography;
using System.Linq;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine.SceneManagement;

namespace CatNap.RigLab.Editor
{
    // Source-only scaffold: execute solely after a separately approved
    // real Unity project is created. Refuses to operate in original projects.
    public static partial class RigLabBuilder
    {
        const string Base="Assets/CatNapRigLab";
        const string Art=Base+"/Art";
        const string SceneFile=Base+"/RigLab.unity";
        static string ProjectRoot(){return Directory.GetParent(Application.dataPath).FullName;}
        static void Guard()
        {
            string root=ProjectRoot();
            string name=Path.GetFileName(root);
            if(!string.Equals(name,"CatNapAstraR13aUnityRuntimeAnimator",StringComparison.Ordinal) ||
                !Directory.Exists(Path.Combine(root,"ProjectSettings")))
                throw new InvalidOperationException("Run only inside the separately approved real R13 Unity project");
            if(AssetDatabase.IsValidFolder(Art)==false)throw new InvalidOperationException("Missing approved R13 art folder");
        }
        [MenuItem("CatNap/RigLab/Create actual rig scene")]
        public static void CreateScene()
        {
            Guard();
            if(File.Exists(Path.Combine(ProjectRoot(),SceneFile)))throw new InvalidOperationException("Scene exists, refusing overwrite");
            // R13b only: five independently approved actual FBXs. The old
            // combined FBX is deliberately rejected, preserving the frozen
            // source as a separate architecture baseline.
            PlayerSettings.colorSpace=ColorSpace.Linear;
            PlayerSettings.meshDeformation=MeshDeformation.GPUBatched;
            R13bImportSet imported=ImportR13b();
            string path=imported.basePath;
            GameObject prefab=imported.baseModel;
            AnimationClip[] clips=imported.clips;
            Scene scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
            // Same lens, pitch and ordinary meter-scale as U stage5. World Z
            // mirrored Godot RH to Unity LH; environment is an ORIGINAL lab
            // approximation, not an exact screenshot/renderer match.
            Camera camera=MakeStage();
            GameObject root=new GameObject("R13 actual soft-bone black cat");
            root.transform.position=new Vector3(1.5f,.05f,.90f);
            GameObject model=(GameObject)PrefabUtility.InstantiatePrefab(prefab,scene);
            model.name="Imported R13 skinned black cat";
            var artOrientation=new GameObject("Canonical cat orientation");
            artOrientation.transform.SetParent(root.transform,false);
            artOrientation.transform.localPosition=new Vector3(.025f,0f,0f); // actual U black registration
            model.transform.SetParent(artOrientation.transform,false);
            ValidateR13bSamples(model,imported);
            Animator anim=model.GetComponentInChildren<Animator>(true);
            clips[0].SampleAnimation(anim!=null?anim.gameObject:model,clips[0].length*.5f);
            Transform head=Unique(model,"head"),hip=Unique(model,"spine_08");
            Vector3 front=head.position-hip.position;front.y=0;
            if(front.magnitude<.20f)throw new InvalidOperationException("Imported spine orientation/scale invalid");
            // Orient the original actual face toward +Z (U -Z after handedness).
            artOrientation.transform.rotation=Quaternion.FromToRotation(front.normalized,Vector3.forward)*artOrientation.transform.rotation;
            foreach(Animator a in model.GetComponentsInChildren<Animator>(true)){a.applyRootMotion=false;a.enabled=false;}
            // FBX import may create many actual renderer parts. Verify all of
            // them carry an actual skin, not an accidentally static preview.
            SkinnedMeshRenderer[] skinned=model.GetComponentsInChildren<SkinnedMeshRenderer>(true);
            if(skinned.Length==0)throw new InvalidOperationException("Actual FBX imported no SkinnedMeshRenderer");
            Vector3 min=Vector3.one*float.PositiveInfinity,max=Vector3.one*float.NegativeInfinity;
            int verts=0;
            foreach(var r in skinned){
                if(r.sharedMesh==null || r.bones.Length==0)throw new InvalidOperationException("Missing actual mesh/skin: "+r.name);
                verts+=r.sharedMesh.vertexCount;
                // True imported rest vertex bounds, not inflated animation bounds.
                var baked=new Mesh();r.BakeMesh(baked,false);
                foreach(Vector3 p in baked.vertices){Vector3 w=r.transform.TransformPoint(p);min=Vector3.Min(min,w);max=Vector3.Max(max,w);}
                UnityEngine.Object.DestroyImmediate(baked);
            }
            // Actual R13 source RigRest bounds: Z length 2.942925m, X width
            // 1.024228m, Y height .771995m. Do not silently scale a bad import.
            Vector3 size=max-min;
            if(size.z<2.65f || size.z>3.25f || size.x<.85f || size.x>1.20f || size.y<.64f || size.y>.95f)
                throw new InvalidOperationException("Actual imported rest size outside source meter-scale expected: "+size);
            Debug.Log("R13 actual import: "+path+" / "+skinned.Length+" skinned parts, "+verts+
                " imported vertices, bounds "+min+".."+max+", clips "+string.Join(", ",clips.Select(a=>a.name)));
            RestoreApprovedMaterialColors(model);
            var lab=root.AddComponent<RigLabController>();lab.importedModel=model;lab.artClips=clips;lab.view=camera;
            lab.floorY=.05f;lab.liftHeight=.55f;
            using(var sha=SHA256.Create())using(var fb=File.OpenRead(Path.Combine(ProjectRoot(),path)))
                lab.actualArtFbxSha256=BitConverter.ToString(sha.ComputeHash(fb)).Replace("-","").ToLowerInvariant();
            Debug.Log("R13 actual FBX SHA "+lab.actualArtFbxSha256+" / project mesh deformation "+PlayerSettings.meshDeformation);
            EditorSceneManager.MarkSceneDirty(scene);
            if(!EditorSceneManager.SaveScene(scene,SceneFile))throw new InvalidOperationException("Saving actual scene failed");
            EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(SceneFile,true)};
            PlayerSettings.productName="Cat Nap Rig Lab";PlayerSettings.companyName="CatNap";
            PlayerSettings.defaultScreenWidth=1280;PlayerSettings.defaultScreenHeight=720;
            PlayerSettings.fullScreenMode=FullScreenMode.Windowed;
            PlayerSettings.runInBackground=true; // private independent QA; no OS input change
            PlayerSettings.colorSpace=ColorSpace.Linear;
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.Standalone,ScriptingImplementation.Mono2x);
            AssetDatabase.SaveAssets();
            WriteR13bImportReceipt(imported);
            Debug.Log("R13b actual scene created for exploration. Test real player, not this build log.");
        }
        static Transform Unique(GameObject model,string n)
        {
            var t=model.GetComponentsInChildren<Transform>(true).Where(x=>x.name==n).ToArray();
            if(t.Length!=1)throw new InvalidOperationException("Actual imported bone missing/ambiguous: "+n);
            return t[0];
        }
        [MenuItem("CatNap/RigLab/Build actual Windows player")]
        public static void BuildPlayer()
        {
            Guard();
            if(!File.Exists(Path.Combine(ProjectRoot(),SceneFile)))throw new InvalidOperationException("Actual scene not created");
            string dir=Path.Combine(ProjectRoot(),"Build");
            string exe=Path.Combine(dir,"CatNapRigLab.exe");
            if(Directory.Exists(dir))throw new InvalidOperationException("Build folder exists, refusing overwrite");
            Directory.CreateDirectory(dir);
            var opt=new BuildPlayerOptions{scenes=new[]{SceneFile},locationPathName=exe,
                target=BuildTarget.StandaloneWindows64,options=BuildOptions.None};
            BuildReport report=BuildPipeline.BuildPlayer(opt);
            if(report.summary.result!=BuildResult.Succeeded)
                throw new InvalidOperationException("Actual Windows build failed: "+report.summary.result);
            Debug.Log("R13 real Windows player built "+exe+" total "+report.summary.totalSize+" bytes");
        }
    }
}