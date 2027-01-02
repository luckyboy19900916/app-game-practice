using System;
using UnityEngine;

namespace CatNap.RigLab
{
    // Same actual Unity bind matrices/weights as the renderer. Used only for the
    // three grabbed vertices and a bounded set of genuine surface witnesses.
    internal sealed class RigSkin : IDisposable
    {
        internal readonly Renderer Renderer;
        internal readonly SkinnedMeshRenderer Skinned;
        internal readonly Mesh Source;
        internal readonly Vector3[] RestVertices;
        internal readonly int[] Triangles;
        internal readonly string Label;
        internal readonly float[] BodyT; // -1 = not a main-body witness.
        readonly Matrix4x4[] binds, matrices;
        readonly Transform[] bones;
        readonly byte[] counts;
        readonly int[] starts;
        readonly BoneWeight1[] weights;
        readonly Shape[] shapes;
        readonly Mesh baked;

        sealed class Shape
        {
            internal float[] Frame;
            internal Vector3[][] Delta;
            internal Vector3 Offset(int i, float w)
            {
                if (Mathf.Abs(w) < 1e-6f || Frame.Length == 0) return Vector3.zero;
                if (w <= Frame[0])
                    return Delta[0][i] * (w / Mathf.Max(1e-6f, Frame[0]));
                for (int k=1;k<Frame.Length;k++)
                    if(w<=Frame[k]) return Vector3.LerpUnclamped(Delta[k-1][i],Delta[k][i],
                        (w-Frame[k-1])/Mathf.Max(1e-6f,Frame[k]-Frame[k-1]));
                int last=Frame.Length-1;
                if(last==0) return Delta[0][i]*(w/Mathf.Max(1e-6f,Frame[0]));
                return Vector3.LerpUnclamped(Delta[last-1][i],Delta[last][i],
                    (w-Frame[last-1])/Mathf.Max(1e-6f,Frame[last]-Frame[last-1]));
            }
        }
        internal RigSkin(Renderer r, Mesh m, Transform rig)
        {
            Renderer=r; Skinned=r as SkinnedMeshRenderer; Source=m; Label=r.name;
            if(m==null || !m.isReadable) throw new InvalidOperationException("Unreadable rig mesh: "+Label);
            RestVertices=m.vertices; Triangles=m.triangles;
            BodyT=new float[RestVertices.Length];
            for(int v=0;v<BodyT.Length;v++) BodyT[v]=-1f;
            if(Skinned==null)
            {
                // A rigid decoration is permitted only as a genuine bone attachment.
                if(!HasBoneParent(r.transform,rig))
                    throw new InvalidOperationException("Unbound visible mesh: "+Label);
                return;
            }
            Skinned.quality=SkinQuality.Bone4;
            bones=Skinned.bones; binds=m.bindposes;
            if(bones.Length==0 || bones.Length!=binds.Length)
                throw new InvalidOperationException("Invalid bind matrices: "+Label);
            matrices=new Matrix4x4[bones.Length];
            for(int i=0;i<bones.Length;i++) if(bones[i]==null)
                throw new InvalidOperationException("Missing skin bone: "+Label);
            var cb=m.GetBonesPerVertex(); var wb=m.GetAllBoneWeights();
            if(cb.Length!=RestVertices.Length)
                throw new InvalidOperationException("Missing vertex skin weights: "+Label);
            counts=new byte[cb.Length]; starts=new int[cb.Length]; weights=new BoneWeight1[wb.Length];
            for(int i=0;i<wb.Length;i++) weights[i]=wb[i];
            int cursor=0;
            string n=Label.ToLowerInvariant();
            bool namedBody=n.Contains("belly") || n.Contains("torso") || n.Contains("shoulder contour");
            bool namedOther=n.Contains("tail") || n.Contains("ear") || n.Contains("paw") ||
                n.Contains("toe") || n.Contains("eye") || n.Contains("nose") || n.Contains("whisker") ||
                n.Contains("forearm") || n.Contains("elbow") || n.Contains("hindleg") || n.Contains("face");
            for(int v=0;v<counts.Length;v++)
            {
                byte c=cb[v]; starts[v]=cursor; counts[v]=c;
                if(c<1 || c>4 || cursor+c>weights.Length)
                    throw new InvalidOperationException("Rig requires normalized 1..4 skin weights: "+Label);
                float sum=0, bodyW=0, weightedT=0;
                for(int j=0;j<c;j++)
                {
                    BoneWeight1 bw=weights[cursor+j];
                    if(bw.boneIndex<0 || bw.boneIndex>=bones.Length || bw.weight<0f)
                        throw new InvalidOperationException("Invalid skin index: "+Label);
                    sum+=bw.weight;
                    int k=SpineIndex(bones[bw.boneIndex].name);
                    if(k>=0){bodyW+=bw.weight; weightedT+=bw.weight*k/8f;}
                }
                if(Mathf.Abs(sum-1f)>.003f)
                    throw new InvalidOperationException("Skin weight normalization error: "+Label);
                if(bodyW>.65f && (namedBody || !namedOther)) BodyT[v]=weightedT/bodyW;
                cursor+=c;
            }
            if(cursor!=weights.Length) throw new InvalidOperationException("Skin weight count mismatch: "+Label);
            shapes=new Shape[m.blendShapeCount];
            var scratchN=new Vector3[RestVertices.Length]; var scratchT=new Vector3[RestVertices.Length];
            for(int s=0;s<shapes.Length;s++){
                int f=m.GetBlendShapeFrameCount(s);
                var sh=new Shape {Frame=new float[f],Delta=new Vector3[f][]};
                for(int j=0;j<f;j++){
                    sh.Frame[j]=m.GetBlendShapeFrameWeight(s,j);
                    if(sh.Frame[j]<=0f || (j>0 && sh.Frame[j]<=sh.Frame[j-1]))
                        throw new InvalidOperationException("Unsupported corrective shape frames: "+Label);
                    sh.Delta[j]=new Vector3[RestVertices.Length];
                    m.GetBlendShapeFrameVertices(s,j,sh.Delta[j],scratchN,scratchT);
                }
                shapes[s]=sh;
            }
            baked=new Mesh {name="RigLab pointer snapshot"};
        }
        static bool HasBoneParent(Transform t,Transform stop)
        {
            for(Transform p=t.parent;p!=null && p!=stop;p=p.parent)
                if(SpineIndex(p.name)>=0 || p.name=="head" || p.name.StartsWith("ear.") ||
                    p.name.StartsWith("fore") || p.name.StartsWith("hind") || p.name.StartsWith("tail_"))
                    return true;
            return false;
        }
        internal static int SpineIndex(string n)
        {
            if(n.StartsWith("spine_",StringComparison.Ordinal) && n.Length==8 &&
                int.TryParse(n.Substring(6),out int k) && k>=0 && k<=8) return k;
            return -1;
        }
        internal void Refresh()
        {
            if(Skinned==null)return;
            for(int i=0;i<matrices.Length;i++) matrices[i]=bones[i].localToWorldMatrix*binds[i];
        }
        internal Vector3 Point(int i)
        {
            Vector3 p=RestVertices[i];
            if(Skinned==null) return Renderer.transform.TransformPoint(p);
            for(int s=0;s<shapes.Length;s++)p+=shapes[s].Offset(i,Skinned.GetBlendShapeWeight(s));
            Vector3 world=Vector3.zero;
            for(int j=0;j<counts[i];j++){
                BoneWeight1 bw=weights[starts[i]+j];
                world+=bw.weight*matrices[bw.boneIndex].MultiplyPoint3x4(p);
            }
            return world;
        }
        // Called ONLY at actual pointer-down or explicit QA one-shot. Unity
        // BakeMesh runs CPU even with GPU skinning; never call on normal Update.
        internal Vector3[] SnapshotWorld()
        {
            Vector3[] p;
            if(Skinned!=null){Skinned.BakeMesh(baked,false);p=baked.vertices;}
            else p=(Vector3[])RestVertices.Clone();
            if(p.Length!=RestVertices.Length)throw new InvalidOperationException("Baked topology changed: "+Label);
            Matrix4x4 m=Renderer.transform.localToWorldMatrix;
            for(int v=0;v<p.Length;v++)p[v]=m.MultiplyPoint3x4(p[v]);
            return p;
        }
        public void Dispose(){if(baked!=null)UnityEngine.Object.Destroy(baked);}
    }
}