using System;
using System.IO;
using System.Text;
using UnityEngine;

namespace CatNap.RigLab
{
    [Serializable] public sealed class RigSnapshot
    {
        public string schema="R13UnityRigLab.Trace.v1", unity, device, artFbxSha256, state, eventName, fault;
        public int frame,screenWidth,screenHeight,meshCount,boneCount,witnessCount,grabCount,releaseCount,invalidPickCount;
        public double monotonicSeconds,pressedAt,releasedAt,firstContactAt,readyAt;
        public float realFrameDt,simulatedDt,holdAge,releaseAge,settleAge,directionBlend,pinErrorPixels,
            floorCorrection,rootImpactSpeed,restAngleError;
        public bool actualPointerDown,actualPointerHeld,actualPointerUp,initialized,ready;
        public Vector2 mousePixel;
        public Vector3 rootWorld,rootVelocity,desiredPinWorld,pinWorld;
        public RigGrab currentGrab,lastGrab;
        public RigContact currentSampledSurface,firstSampledHitBeforeCorrection;
        public RigFullAudit explicitFullMeshAudit;
        public RigBoneSample[] bones;
        public RigMorphSample[] actualMorphs;
        public float[] actualImportedPoseMaxAngleDelta;
        public string[] actualClipNames;
    }
    internal sealed class RigTrace : IDisposable
    {
        readonly StreamWriter writer;
        RigTrace(StreamWriter w){writer=w;}
        internal static RigTrace OpenFromExplicitArgs(bool qa)
        {
            string p=null;
            foreach(string a in Environment.GetCommandLineArgs())
                if(a.StartsWith("--rig-trace=",StringComparison.Ordinal))p=a.Substring("--rig-trace=".Length);
            if(string.IsNullOrEmpty(p))return null;
            if(!qa)throw new InvalidOperationException("--rig-trace requires --rig-test");
            if(!Path.IsPathRooted(p))throw new InvalidOperationException("Trace path must be absolute");
            string full=Path.GetFullPath(p),dir=Path.GetDirectoryName(full);
            if(!full.StartsWith(Path.GetFullPath(UnityEngine.Application.persistentDataPath) + Path.DirectorySeparatorChar,StringComparison.Ordinal))
                throw new InvalidOperationException("Trace must stay in the application data directory");
            if(string.IsNullOrEmpty(dir) || !Directory.Exists(dir))
                throw new InvalidOperationException("Choose an existing QA-owned trace directory");
            // No implicit folder creation and absolutely no overwrite.
            var fs=new FileStream(full,FileMode.CreateNew,FileAccess.Write,FileShare.Read);
            return new RigTrace(new StreamWriter(fs,new UTF8Encoding(false),64*1024));
        }
        internal void Write(RigSnapshot snap){writer.WriteLine(JsonUtility.ToJson(snap));}
        public void Dispose(){writer.Dispose();}
    }
    public sealed partial class RigLabController
    {
        RigGrab lastGrabForTrace;
        public RigSnapshot QaSnapshot()
        {
            if(grab!=null)lastGrabForTrace=grab;
            string[] names=null;
            if(artClips!=null){names=new string[artClips.Length];for(int i=0;i<names.Length;i++)names[i]=artClips[i]!=null?artClips[i].name:"missing";}
            return new RigSnapshot{
                unity=Application.unityVersion,device=SystemInfo.graphicsDeviceName,artFbxSha256=actualArtFbxSha256,state=state.ToString(),eventName=eventName,fault=fault,
                frame=Time.frameCount,screenWidth=Screen.width,screenHeight=Screen.height,
                meshCount=geometry!=null?geometry.SkinCount:0,
                boneCount=bank!=null?bank.Bones.Length:0,witnessCount=geometry!=null?geometry.WitnessCount:0,
                grabCount=grabCount,releaseCount=releaseCount,invalidPickCount=invalidPickCount,
                monotonicSeconds=Clock(),pressedAt=pressedAt,releasedAt=releasedAt,firstContactAt=firstContactAt,readyAt=readyAt,
                realFrameDt=actualFrameDt,simulatedDt=simulatedDt,holdAge=holdAge,releaseAge=releaseAge,
                settleAge=settleAge,directionBlend=directionBlend,
                pinErrorPixels=pinError,floorCorrection=appliedFloorCorrection,rootImpactSpeed=impactSpeed,
                restAngleError=bank!=null?bank.RestError():-1f,actualPointerDown=pointerDown,actualPointerHeld=pointerHeld,
                actualPointerUp=pointerUp,initialized=initialized,ready=state==State.Ready,
                mousePixel=mousePixel,rootWorld=transform.position,rootVelocity=velocity,
                desiredPinWorld=desiredPin,pinWorld=pin,currentGrab=grab,lastGrab=lastGrabForTrace,
                currentSampledSurface=contact,firstSampledHitBeforeCorrection=firstHit,
                explicitFullMeshAudit=eventName=="explicit_full_mesh_audit"?lastAudit:null,
                bones=bank!=null?bank.Samples():null,actualMorphs=bank!=null?bank.MorphSamples():null,actualImportedPoseMaxAngleDelta=bank!=null?bank.ImportedPoseDelta:null,
                actualClipNames=names};
        }
        public string qa_snapshot(){return JsonUtility.ToJson(QaSnapshot());}
        void WriteTrace()
        {
            if(trace==null)return;
            try{trace.Write(QaSnapshot());}
            catch(Exception e)
            {
                Debug.LogError("RigLab QA trace failed: "+e);trace.Dispose();trace=null;
            }
        }
    }
}