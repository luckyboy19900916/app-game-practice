using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Animations;
using UnityEngine.Playables;

namespace CatNap.RigLab
{
    [Serializable] public sealed class RigBoneSample
    {
        public string name,parent;
        public Vector3 worldPosition,localPosition,localScale;
        public Quaternion localRotation;
    }
    [Serializable] public sealed class RigMorphSample
    {
        public string renderer,name;
        public float actualWeight;
        public float[] actualArtPoseWeights;
    }
    internal sealed class RigPose
    {
        internal readonly Vector3[] P,S;
        internal readonly Quaternion[] R;
        internal readonly float[] Morph;
        internal RigPose(int n,int m){P=new Vector3[n];S=new Vector3[n];R=new Quaternion[n];Morph=new float[m];}
    }
    internal sealed class RigPoseBank
    {
        internal static readonly string[] ClipNames={"RigRest","RigHeldLeft","RigHeldRight","RigLandRear","RigRelax"};
        internal readonly RigPose[] Art=new RigPose[5];
        internal readonly float[] ImportedPoseDelta=new float[5];
        internal readonly Transform[] Bones;
        readonly float[] region;
        readonly float[] frequency;
        readonly Vector3[] angularVelocity;
        struct MorphChannel{internal SkinnedMeshRenderer renderer;internal int index;}
        readonly List<MorphChannel> morphs=new List<MorphChannel>();
        internal RigPose NewPose()=>new RigPose(Bones.Length,morphs.Count);

        internal RigPoseBank(GameObject model,AnimationClip[] clips)
        {
            if(clips==null || clips.Length!=5)throw new InvalidOperationException("Five real art clips required");
            var boneSet=new HashSet<Transform>();
            foreach(var s in model.GetComponentsInChildren<SkinnedMeshRenderer>(true))
            {
                foreach(var b in s.bones)for(Transform p=b;p!=null && p!=model.transform;p=p.parent)boneSet.Add(p);
                if(s.sharedMesh!=null)for(int i=0;i<s.sharedMesh.blendShapeCount;i++)
                    morphs.Add(new MorphChannel{renderer=s,index=i});
            }
            var actual=new List<Transform>();
            foreach(var t in model.GetComponentsInChildren<Transform>(true))if(boneSet.Contains(t))actual.Add(t);
            Bones=actual.ToArray(); if(Bones.Length<9)throw new InvalidOperationException("Missing actual skin skeleton");
            for(int i=0;i<9;i++)RequireBone("spine_"+i.ToString("00"));
            RequireBone("root");RequireBone("head");
            foreach(string limb in new[]{"ear.L","ear.R","foreleg.L","foreleg.R","forepaw.L","forepaw.R",
                "hindleg.L","hindleg.R","hindpaw.L","hindpaw.R"})RequireBone(limb);
            for(int i=0;i<6;i++)RequireBone("tail_"+i.ToString("00"));
            region=new float[Bones.Length]; frequency=new float[Bones.Length];angularVelocity=new Vector3[Bones.Length];
            for(int i=0;i<Bones.Length;i++){
                string n=Bones[i].name;int k=RigSkin.SpineIndex(n);
                float t=k>=0?k/8f:n.StartsWith("tail_")?1f:n.StartsWith("hind")? .92f:
                    n=="head" || n.StartsWith("ear")? .03f:n.StartsWith("fore")? .28f:.5f;
                region[i]=t;
                // Authored pose drives the target; a finite local bone damper,
                // not a realtime candidate search or full rigidbody chain.
                frequency[i]=n.StartsWith("tail_")?2.5f:n.StartsWith("ear")?3.6f:
                    n=="head"?3.8f:n.StartsWith("fore")?4.0f:n.StartsWith("hind")?4.8f:
                    k>=0?Mathf.Lerp(4.1f,5.3f,t):6f;
            }
            RigPose baseline=NewPose();Capture(baseline);
            Animator[] anim=model.GetComponentsInChildren<Animator>(true);
            if(anim.Length!=1 || anim[0].avatar==null || !anim[0].avatar.isValid || anim[0].avatar.isHuman)
                throw new InvalidOperationException("R13a requires one real Generic Animator with valid actual imported Avatar");
            Animator animator=anim[0];
            if(animator.runtimeAnimatorController!=null)
                throw new InvalidOperationException("Unexpected AnimatorController on actual rig sample root");
            if(!animator.gameObject.activeInHierarchy)
                throw new InvalidOperationException("Actual Animator root inactive");
            foreach(var a in model.GetComponentsInChildren<Animation>(true))a.enabled=false;
            animator.applyRootMotion=false;
            animator.cullingMode=AnimatorCullingMode.AlwaysAnimate;
            animator.enabled=true;
            animator.Rebind();
            Debug.Log("R13a runtime actual Animator root "+animator.gameObject.name+" / Avatar "+animator.avatar.name+
                " valid="+animator.avatar.isValid+" / isHuman="+animator.avatar.isHuman);
            try
            {
                for(int q=0;q<5;q++){
                    if(clips[q]==null || clips[q].legacy)throw new InvalidOperationException("Missing actual non-legacy "+ClipNames[q]);
                    Immediate(baseline);
                    Art[q]=NewPose();
                    EvaluateActualClip(animator,clips[q],Mathf.Max(0f,clips[q].length*.5f),Art[q]);
                }
            }
            finally{animator.enabled=false;}
            int rootIndex=IndexOf("root");
            for(int q=1;q<5;q++){
                float delta=0;
                for(int i=0;i<Bones.Length;i++)delta=Mathf.Max(delta,Quaternion.Angle(Art[0].R[i],Art[q].R[i]));
                ImportedPoseDelta[q]=delta;
                float morphDelta=0f;for(int m=0;m<morphs.Count;m++)morphDelta=Mathf.Max(morphDelta,Mathf.Abs(Art[0].Morph[m]-Art[q].Morph[m]));
                if(delta<(q==4? .05f:.5f) && morphDelta<.01f)
                    throw new InvalidOperationException("Imported pose has no actual bone or shape change: "+ClipNames[q]);
                if((Art[0].P[rootIndex]-Art[q].P[rootIndex]).magnitude>.015f)
                    throw new InvalidOperationException("Unexpected root-motion displacement: "+ClipNames[q]);
            }
            ValidateActualBellyLoad();
            Immediate(Art[0]);
        }
        // Official runtime animation path: actual non-Legacy clip wrapped by
        // AnimationClipPlayable and sampled through the actual rig's Animator.
        // The manual graph is alive while data are captured, then destroyed;
        // ordinary input/soft-bone Update still owns the same actual bones.
        void EvaluateActualClip(Animator animator,AnimationClip clip,float at,RigPose sampled)
        {
            PlayableGraph graph=PlayableGraph.Create("R13a actual startup sample "+clip.name);
            try{
                graph.SetTimeUpdateMode(DirectorUpdateMode.Manual);
                AnimationClipPlayable playable=AnimationClipPlayable.Create(graph,clip);
                playable.SetApplyFootIK(false);playable.SetApplyPlayableIK(false);
                AnimationPlayableOutput output=AnimationPlayableOutput.Create(graph,"Actual rig",animator);
                output.SetSourcePlayable(playable);
                graph.Play();playable.SetTime(at);playable.SetSpeed(0);
                graph.Evaluate(0f);
                Capture(sampled);
            }finally{if(graph.IsValid())graph.Destroy();}
        }
        void ValidateActualBellyLoad()
        {
            // Known approved five FBX receipt is a validation target ONLY.
            // Never assign any of these values to a mesh, animation or pose.
            int index=-1;
            for(int i=0;i<morphs.Count;i++)
                if(morphs[i].renderer.sharedMesh.GetBlendShapeName(morphs[i].index).IndexOf("BellyLoad",StringComparison.OrdinalIgnoreCase)>=0){
                    if(index>=0)throw new InvalidOperationException("Ambiguous actual runtime BellyLoad shape");
                    index=i;
                }
            if(index<0)throw new InvalidOperationException("Actual runtime BellyLoad shape missing");
            MorphChannel m=morphs[index];Mesh mesh=m.renderer.sharedMesh;float frameMax=0f;
            for(int f=0;f<mesh.GetBlendShapeFrameCount(m.index);f++)
                frameMax=Mathf.Max(frameMax,mesh.GetBlendShapeFrameWeight(m.index,f));
            if(frameMax<=0f)throw new InvalidOperationException("Actual runtime BellyLoad frame weight invalid");
            float[] verifiedSourceFractions={0f,0f,0f,1f,.26f};
            for(int q=0;q<5;q++){
                float fraction=Art[q].Morph[index]/frameMax;
                if(float.IsNaN(fraction) || Mathf.Abs(fraction-verifiedSourceFractions[q])>(q<3? .002f:.015f))
                    throw new InvalidOperationException("Actual runtime "+ClipNames[q]+" BellyLoad sample mismatch: "+Art[q].Morph[index]+"/"+frameMax);
                Debug.Log("R13a actual runtime "+ClipNames[q]+" angle delta "+ImportedPoseDelta[q]+
                    " actual BellyLoad "+Art[q].Morph[index]+"/"+frameMax);
            }
        }
        int IndexOf(string n){
            int found=-1;string alias=n.Replace('.','_');
            for(int i=0;i<Bones.Length;i++)if(Bones[i].name==n || Bones[i].name==alias){
                if(found!=-1)throw new InvalidOperationException("Ambiguous actual bone: "+n);found=i;
            }
            return found;
        }
        void RequireBone(string n){if(IndexOf(n)<0)throw new InvalidOperationException("Missing actual skin bone: "+n);}
        internal void Capture(RigPose p)
        {
            for(int i=0;i<Bones.Length;i++){Transform b=Bones[i];p.P[i]=b.localPosition;p.R[i]=b.localRotation;p.S[i]=b.localScale;}
            for(int i=0;i<morphs.Count;i++)p.Morph[i]=morphs[i].renderer.GetBlendShapeWeight(morphs[i].index);
        }
        internal void Immediate(RigPose p)
        {
            for(int i=0;i<Bones.Length;i++){
                Transform b=Bones[i];b.localPosition=p.P[i];b.localRotation=p.R[i];b.localScale=p.S[i];angularVelocity[i]=Vector3.zero;
            }
            for(int i=0;i<morphs.Count;i++)morphs[i].renderer.SetBlendShapeWeight(morphs[i].index,p.Morph[i]);
        }
        internal void Mix(RigPose into,RigPose a,RigPose b,float w)
        {
            w=Mathf.Clamp01(w);
            for(int i=0;i<Bones.Length;i++)MixBone(into,a,b,i,w);
            for(int i=0;i<morphs.Count;i++)into.Morph[i]=Mathf.Lerp(a.Morph[i],b.Morph[i],w);
        }
        static void MixBone(RigPose into,RigPose a,RigPose b,int i,float w)
        {
            into.P[i]=Vector3.Lerp(a.P[i],b.P[i],w);
            into.R[i]=Quaternion.Slerp(a.R[i],b.R[i],w);
            into.S[i]=Vector3.Lerp(a.S[i],b.S[i],w);
        }
        static float Ease(float a,float b,float x){float t=Mathf.Clamp01((x-a)/(b-a));return t*t*(3f-2f*t);}
        internal void SettleTarget(RigPose into,RigPose impact,RigPose scratch,float age)
        {
            for(int i=0;i<Bones.Length;i++){
                // Whole posterior relaxes earlier than front, not equal root movement.
                float delay=(1f-region[i])*.105f;
                if(Bones[i].name.StartsWith("tail_"))delay=.10f;
                float arrive=Ease(0f,.075f+delay*.50f,age);
                MixBone(scratch,impact,Art[3],i,arrive);
                float soften=Ease(.06f+delay,.235f+delay,age);
                MixBone(into,scratch,Art[4],i,soften);
                float rest=Ease(.22f+delay,.445f+delay,age);
                // into is safe alias because every element is read once.
                MixBone(into,into,Art[0],i,rest);
            }
            for(int i=0;i<morphs.Count;i++){
                float a=Mathf.Lerp(impact.Morph[i],Art[3].Morph[i],Ease(0f,.075f,age));
                a=Mathf.Lerp(a,Art[4].Morph[i],Ease(.06f,.235f,age));
                into.Morph[i]=Mathf.Lerp(a,Art[0].Morph[i],Ease(.22f,.445f,age));
            }
        }
        internal void Spring(RigPose target,float dt)
        {
            float left=Mathf.Max(0,dt);
            while(left>1e-6f){
                float h=Mathf.Min(left,1f/120f);left-=h;
                for(int i=0;i<Bones.Length;i++){
                    Transform b=Bones[i];float w=frequency[i]*Mathf.PI*2f;
                    Quaternion e=Quaternion.Inverse(b.localRotation)*target.R[i];
                    if(e.w<0f)e=new Quaternion(-e.x,-e.y,-e.z,-e.w);
                    e.ToAngleAxis(out float degrees,out Vector3 axis);
                    if(degrees>180f)degrees-=360f;
                    Vector3 error=Mathf.Abs(degrees)<.001f || axis.sqrMagnitude<.1f?Vector3.zero:axis.normalized*(degrees*Mathf.Deg2Rad);
                    angularVelocity[i]+=(w*w*error-1.84f*w*angularVelocity[i])*h;
                    angularVelocity[i]=Vector3.ClampMagnitude(angularVelocity[i],12f);
                    float rad=angularVelocity[i].magnitude*h;
                    if(rad>1e-7f)b.localRotation=b.localRotation*Quaternion.AngleAxis(rad*Mathf.Rad2Deg,angularVelocity[i].normalized);
                    float f=1f-Mathf.Exp(-w*h);
                    b.localPosition=Vector3.Lerp(b.localPosition,target.P[i],f);
                    b.localScale=Vector3.Lerp(b.localScale,target.S[i],f);
                }
                for(int i=0;i<morphs.Count;i++){
                    var c=morphs[i];float curr=c.renderer.GetBlendShapeWeight(c.index);
                    c.renderer.SetBlendShapeWeight(c.index,Mathf.Lerp(curr,target.Morph[i],1f-Mathf.Exp(-22f*h)));
                }
            }
        }
        internal float RestError()
        {
            float d=0f;for(int i=0;i<Bones.Length;i++)d=Mathf.Max(d,Quaternion.Angle(Bones[i].localRotation,Art[0].R[i]));return d;
        }
        internal RigMorphSample[] MorphSamples()
        {
            var result=new RigMorphSample[morphs.Count];
            for(int i=0;i<result.Length;i++){
                var m=morphs[i];float[] authored=new float[5];
                for(int q=0;q<5;q++)if(Art[q]!=null)authored[q]=Art[q].Morph[i];
                result[i]=new RigMorphSample{renderer=m.renderer.name,name=m.renderer.sharedMesh.GetBlendShapeName(m.index),
                    actualWeight=m.renderer.GetBlendShapeWeight(m.index),actualArtPoseWeights=authored};
            }
            return result;
        }
        internal RigBoneSample[] Samples()
        {
            var a=new RigBoneSample[Bones.Length];
            for(int i=0;i<a.Length;i++){
                Transform b=Bones[i];a[i]=new RigBoneSample{name=b.name,parent=b.parent!=null?b.parent.name:"",
                    worldPosition=b.position,localPosition=b.localPosition,localRotation=b.localRotation,localScale=b.localScale};
            }
            return a;
        }
    }
}