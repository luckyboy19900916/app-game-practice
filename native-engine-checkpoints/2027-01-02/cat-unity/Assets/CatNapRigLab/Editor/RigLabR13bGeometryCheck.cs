using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Text;
using UnityEditor;
using UnityEngine;

namespace CatNap.RigLab.Editor
{
    public static partial class RigLabBuilder
    {
        static Dictionary<string,SkinnedMeshRenderer> SkinMap(GameObject model)
        {
            var result=new Dictionary<string,SkinnedMeshRenderer>(StringComparer.Ordinal);
            foreach(var r in model.GetComponentsInChildren<SkinnedMeshRenderer>(true))
            {
                string p=AnimationUtility.CalculateTransformPath(r.transform,model.transform);
                if(r.sharedMesh==null || !r.sharedMesh.isReadable || r.bones.Length==0 || result.ContainsKey(p))
                    throw new InvalidOperationException("Actual imported unreadable/ambiguous skin path "+p);
                result.Add(p,r);
            }
            return result;
        }
        static float MatrixDifference(Matrix4x4 a,Matrix4x4 b)
        {
            float d=0;
            for(int x=0;x<4;x++)for(int y=0;y<4;y++)d=Mathf.Max(d,Mathf.Abs(a[x,y]-b[x,y]));
            return d;
        }
        static float VectorDifference(Vector3[] a,Vector3[] b)
        {
            if(a.Length!=b.Length)throw new InvalidOperationException("Actual imported vertex array length mismatch");
            float d=0;
            for(int i=0;i<a.Length;i++)d=Mathf.Max(d,(a[i]-b[i]).magnitude);
            return d;
        }
        static void CompareImportedRig(GameObject baseModel,GameObject other,R13bTakeRow row)
        {
            var a=SkinMap(baseModel);var b=SkinMap(other);
            if(a.Count!=66 || b.Count!=a.Count || !a.Keys.OrderBy(x=>x).SequenceEqual(b.Keys.OrderBy(x=>x)))
                throw new InvalidOperationException(row.pose+": actual imported 66-skin hierarchy mismatch. Rest "+a.Count+" take "+b.Count);
            row.actualSkinMeshes=b.Count;var bonePaths=new HashSet<string>();row.triangleExact=true;row.bonePathExact=true;
            foreach(var kv in a)
            {
                SkinnedMeshRenderer x=kv.Value,y=b[kv.Key];Mesh u=x.sharedMesh,v=y.sharedMesh;
                if(u.vertexCount!=v.vertexCount || u.subMeshCount!=v.subMeshCount)
                    throw new InvalidOperationException(row.pose+": actual imported topology count mismatch "+kv.Key);
                row.actualVertices+=v.vertexCount;
                if(!u.triangles.SequenceEqual(v.triangles))
                    throw new InvalidOperationException(row.pose+": actual imported triangle correspondence differs "+kv.Key);
                row.meshVertexMaxDifference=Mathf.Max(row.meshVertexMaxDifference,VectorDifference(u.vertices,v.vertices));
                Transform[] ub=x.bones,vb=y.bones;
                Matrix4x4[] um=u.bindposes,vm=v.bindposes;
                if(ub.Length!=vb.Length || ub.Length!=um.Length || vb.Length!=vm.Length)
                    throw new InvalidOperationException(row.pose+": actual skin bind count mismatch "+kv.Key);
                for(int i=0;i<ub.Length;i++){
                    if(ub[i]==null || vb[i]==null)throw new InvalidOperationException("Missing actual skin bone "+kv.Key);
                    string p=AnimationUtility.CalculateTransformPath(ub[i],baseModel.transform);
                    string q=AnimationUtility.CalculateTransformPath(vb[i],other.transform);
                    if(p!=q)throw new InvalidOperationException(row.pose+": actual skin bone path mismatch "+p+" / "+q);
                    bonePaths.Add(q);row.bindMatrixMaxDifference=Mathf.Max(row.bindMatrixMaxDifference,MatrixDifference(um[i],vm[i]));
                }
                var uc=u.GetBonesPerVertex();var vc=v.GetBonesPerVertex();
                var uw=u.GetAllBoneWeights();var vw=v.GetAllBoneWeights();
                if(uc.Length!=vc.Length || uw.Length!=vw.Length || vc.Length!=v.vertexCount)
                    throw new InvalidOperationException("Actual imported weight count mismatch "+kv.Key);
                int cursor=0;
                for(int i=0;i<uc.Length;i++){
                    if(uc[i]!=vc[i] || vc[i]<1 || vc[i]>4)throw new InvalidOperationException("Actual imported weights outside 1..4 "+kv.Key);
                    float sum=0f;
                    for(int j=0;j<vc[i];j++){
                        int k=cursor+j;
                        if(uw[k].boneIndex!=vw[k].boneIndex)throw new InvalidOperationException("Actual imported bone index mismatch "+kv.Key);
                        row.skinWeightMaxDifference=Mathf.Max(row.skinWeightMaxDifference,Mathf.Abs(uw[k].weight-vw[k].weight));
                        sum+=vw[k].weight;
                    }
                    if(Mathf.Abs(sum-1f)>.003f)throw new InvalidOperationException("Actual imported weight sum invalid "+kv.Key);
                    cursor+=vc[i];
                }
                if(cursor!=vw.Length)throw new InvalidOperationException("Actual imported weights not fully consumed "+kv.Key);
                if(u.blendShapeCount!=v.blendShapeCount)throw new InvalidOperationException("Actual imported shape count mismatch "+kv.Key);
                for(int s=0;s<u.blendShapeCount;s++)
                {
                    if(u.GetBlendShapeName(s)!=v.GetBlendShapeName(s) || u.GetBlendShapeFrameCount(s)!=v.GetBlendShapeFrameCount(s))
                        throw new InvalidOperationException("Actual imported shape identity mismatch "+kv.Key);
                    var ud=new Vector3[u.vertexCount];var vd=new Vector3[v.vertexCount];
                    var tmpN=new Vector3[u.vertexCount];var tmpT=new Vector3[u.vertexCount];
                    for(int f=0;f<u.GetBlendShapeFrameCount(s);f++){
                        row.shapeFrameWeightMaxDifference=Mathf.Max(row.shapeFrameWeightMaxDifference,
                            Mathf.Abs(u.GetBlendShapeFrameWeight(s,f)-v.GetBlendShapeFrameWeight(s,f)));
                        u.GetBlendShapeFrameVertices(s,f,ud,tmpN,tmpT);
                        v.GetBlendShapeFrameVertices(s,f,vd,tmpN,tmpT);
                        row.shapePointMaxDifference=Mathf.Max(row.shapePointMaxDifference,VectorDifference(ud,vd));
                    }
                }
            }
            row.actualBonePaths=bonePaths.Count;
            if(row.actualBonePaths<27 || row.meshVertexMaxDifference>.0001f || row.bindMatrixMaxDifference>.0001f ||
                row.skinWeightMaxDifference>.00001f || row.shapePointMaxDifference>.0001f || row.shapeFrameWeightMaxDifference>.0001f)
                throw new InvalidOperationException("Actual imported FBX rest geometry/bind/weight/shape mismatch: "+JsonUtility.ToJson(row));
        }
        sealed class ActualMorph
        {
            internal SkinnedMeshRenderer renderer;
            internal int index;
            internal float restWeight,frameMax;
            internal string name;
        }
        static void ValidateR13bSamples(GameObject model,R13bImportSet set)
        {
            GameObject animRoot=AnimationRoot(model);
            foreach(var a in model.GetComponentsInChildren<Animator>(true)){a.applyRootMotion=false;a.enabled=false;}
            foreach(var a in model.GetComponentsInChildren<Animation>(true))a.enabled=false;
            set.clips[0].SampleAnimation(animRoot,set.clips[0].length*.5f);
            Transform[] transforms=model.GetComponentsInChildren<Transform>(true);
            var index=new Dictionary<Transform,int>();
            Vector3[] lp=new Vector3[transforms.Length],ls=new Vector3[transforms.Length];
            Quaternion[] lr=new Quaternion[transforms.Length];
            for(int i=0;i<transforms.Length;i++){
                index.Add(transforms[i],i);lp[i]=transforms[i].localPosition;lr[i]=transforms[i].localRotation;ls[i]=transforms[i].localScale;
            }
            Transform root=Unique(model,"root"),head=Unique(model,"head"),hips=Unique(model,"spine_08");
            var boneSet=new HashSet<Transform>();var shapes=new List<ActualMorph>();
            foreach(var r in model.GetComponentsInChildren<SkinnedMeshRenderer>(true)){
                foreach(var b in r.bones)boneSet.Add(b);
                Mesh m=r.sharedMesh;
                for(int j=0;j<m.blendShapeCount;j++){
                    float max=0;for(int f=0;f<m.GetBlendShapeFrameCount(j);f++)max=Mathf.Max(max,m.GetBlendShapeFrameWeight(j,f));
                    shapes.Add(new ActualMorph{renderer=r,index=j,frameMax=max,name=m.GetBlendShapeName(j),restWeight=r.GetBlendShapeWeight(j)});
                }
            }
            ActualMorph[] belly=shapes.Where(m=>m.name.IndexOf("BellyLoad",StringComparison.OrdinalIgnoreCase)>=0).ToArray();
            if(belly.Length!=1 || belly[0].frameMax<=0)throw new InvalidOperationException("Actual RigRest FBX does not contain one positive BellyLoad shape");
            var shape=belly[0];
            for(int q=0;q<5;q++)
            {
                for(int i=0;i<transforms.Length;i++){transforms[i].localPosition=lp[i];transforms[i].localRotation=lr[i];transforms[i].localScale=ls[i];}
                foreach(var m in shapes)m.renderer.SetBlendShapeWeight(m.index,m.restWeight);
                AnimationClip actual=set.clips[q];actual.SampleAnimation(animRoot,actual.length*.5f);
                R13bTakeRow row=set.receipt.takes[q];
                row.actualBellyLoadMesh=shape.renderer.name;row.actualBellyLoadName=shape.name;
                row.actualBellyLoadFrameWeight=shape.frameMax;
                row.actualBellyLoadWeight=shape.renderer.GetBlendShapeWeight(shape.index);
                row.actualBellyLoadFraction=row.actualBellyLoadWeight/shape.frameMax;
                row.actualHeadWorld=head.position;row.actualHipWorld=hips.position;
                foreach(var bone in boneSet)
                    row.actualBoneAngleDifference=Mathf.Max(row.actualBoneAngleDifference,Quaternion.Angle(lr[index[bone]],bone.localRotation));
                if((root.localPosition-lp[index[root]]).magnitude>.015f)
                    throw new InvalidOperationException("Actual imported root displacement exceeds rig contract: "+row.pose);
                float tolerance=q<3? .002f:.015f;
                if(float.IsNaN(row.actualBellyLoadFraction) || Mathf.Abs(row.actualBellyLoadFraction-R13bShapeFractions[q])>tolerance)
                    throw new InvalidOperationException("Real Unity BellyLoad sampling mismatch, no forced weight: "+JsonUtility.ToJson(row));
                if(q>0 && row.actualBoneAngleDifference<(q==4? .05f:.5f) && Mathf.Abs(row.actualBellyLoadFraction)<.01f)
                    throw new InvalidOperationException("No actual pose change after import: "+JsonUtility.ToJson(row));
                Debug.Log("R13b real sample "+row.pose+": clip "+actual.name+", "+row.actualBellyLoadName+
                    " actual weight "+row.actualBellyLoadWeight+"/"+row.actualBellyLoadFrameWeight+
                    ", actual bone angle delta "+row.actualBoneAngleDifference);
            }
            // Exact actual imported rest sample before the independent model is aligned/saved.
            for(int i=0;i<transforms.Length;i++){transforms[i].localPosition=lp[i];transforms[i].localRotation=lr[i];transforms[i].localScale=ls[i];}
            foreach(var m in shapes)m.renderer.SetBlendShapeWeight(m.index,m.restWeight);
            set.receipt.allActualSamplesMatch=true;
        }
        static void WriteR13bImportReceipt(R13bImportSet set)
        {
            set.receipt.sceneCreated=true;
            string p=Path.Combine(ProjectRoot(),"R13b-ActualUnityImportReceipt.json");
            using(var fs=new FileStream(p,FileMode.CreateNew,FileAccess.Write,FileShare.Read))
            using(var w=new StreamWriter(fs,new UTF8Encoding(false)))w.Write(JsonUtility.ToJson(set.receipt,true));
            Debug.Log("Actual Unity import receipt: "+p);
        }
    }
}