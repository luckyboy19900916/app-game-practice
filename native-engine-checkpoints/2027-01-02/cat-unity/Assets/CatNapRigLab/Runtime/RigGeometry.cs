using System;
using System.Collections.Generic;
using UnityEngine;

namespace CatNap.RigLab
{
    [Serializable] public sealed class RigContact
    {
        public float planeY, sampleMinGap=9999, frontGap=9999, bellyGap=9999, hipGap=9999, posteriorPairGap=9999;
        public string mesh, posteriorMeshA, posteriorMeshB;
        public int vertex=-1, posteriorVertexA=-1, posteriorVertexB=-1, posteriorBinA=-1, posteriorBinB=-1;
        public Vector3 point, posteriorPointA, posteriorPointB;
        public int samples;
        public bool witnessSpeedValid;
        public float witnessVerticalSpeedBeforeRootCorrection;
        internal RigContact Copy(){return (RigContact)MemberwiseClone();}
    }
    [Serializable] public sealed class RigGrab
    {
        public int skin=-1, triangle=-1, a=-1,b=-1,c=-1;
        public string mesh;
        public Vector3 barycentric, pointAtPick;
        public float bakedCpuVertexError, rayDistance;
    }
    [Serializable] public sealed class RigFullAudit
    {
        public float exactMeshMinGap=9999, witnessMinGap=9999, missedGap, maxCpuBakeDifference;
        public string lowestMesh;
        public int lowestVertex=-1, evaluatedVertices;
        public Vector3 lowestPoint;
    }
    internal sealed class RigGeometry : IDisposable
    {
        readonly Transform actor;
        readonly List<RigSkin> skins=new List<RigSkin>();
        struct Ref { internal int s,v; internal Ref(int skin,int vertex){s=skin;v=vertex;} }
        readonly List<Ref> witness=new List<Ref>();
        readonly HashSet<long> witnessSet=new HashSet<long>();
        readonly float[] bodyGap=new float[16];
        readonly Ref[] bodyVertex=new Ref[16];
        readonly Vector3[] bodyPoint=new Vector3[16];
        float[] previousWitnessY;
        float previousTranslationY;
        bool hadPreviousMeasure;
        internal int SkinCount=>skins.Count;
        internal int WitnessCount=>witness.Count;
        internal RigGeometry(Transform actorRoot,Transform imported)
        {
            actor=actorRoot;
            foreach(var r in imported.GetComponentsInChildren<SkinnedMeshRenderer>(true))
                if(r.enabled && r.gameObject.activeInHierarchy)skins.Add(new RigSkin(r,r.sharedMesh,imported));
            foreach(var r in imported.GetComponentsInChildren<MeshRenderer>(true))
            {
                if(!r.enabled || !r.gameObject.activeInHierarchy)continue;
                var f=r.GetComponent<MeshFilter>(); if(f!=null && f.sharedMesh!=null)
                    skins.Add(new RigSkin(r,f.sharedMesh,imported));
            }
            if(skins.Count==0)throw new InvalidOperationException("No visible actual rig geometry");
        }
        internal void Refresh(){foreach(var s in skins)s.Refresh();}
        // Once at startup for each imported art pose (and midpoint set), not
        // during drag. Select real low surface vertices by section and slope,
        // including each visible part. This is a sparse support proxy, NOT a
        // complete triangle collider or a claim of distributed body force.
        internal void CollectWitnesses()
        {
            Refresh();
            const int bins=16,dirs=5;
            var val=new float[2,bins,dirs];var selected=new Ref[2,bins,dirs];
            for(int k=0;k<2;k++)for(int b=0;b<bins;b++)for(int d=0;d<dirs;d++)val[k,b,d]=float.PositiveInfinity;
            Vector3[] partPoint=new Vector3[5];
            int[] partIndex=new int[5];float[] partValue=new float[5];
            for(int si=0;si<skins.Count;si++)
            {
                RigSkin s=skins[si];
                for(int d=0;d<dirs;d++){partValue[d]=float.PositiveInfinity;partIndex[d]=-1;}
                for(int i=0;i<s.RestVertices.Length;i++)
                {
                    Vector3 p=actor.InverseTransformPoint(s.Point(i));
                    // Canonical lab aligns head toward +Z, body along -Z.
                    int b=Mathf.Clamp(Mathf.FloorToInt((2.0f-p.z)*4f),0,bins-1);
                    int body=s.BodyT[i]>=0f?Mathf.Clamp(Mathf.FloorToInt(s.BodyT[i]*bins),0,bins-1):-1;
                    for(int d=0;d<dirs;d++)
                    {
                        float v=p.y+(d==1? .18f*p.x:d==2?-.18f*p.x:d==3? .18f*p.z:d==4?-.18f*p.z:0f);
                        if(v<val[0,b,d]){val[0,b,d]=v;selected[0,b,d]=new Ref(si,i);}
                        if(body>=0 && v<val[1,body,d]){val[1,body,d]=v;selected[1,body,d]=new Ref(si,i);}
                        if(v<partValue[d]){partValue[d]=v;partIndex[d]=i;partPoint[d]=p;}
                    }
                }
                for(int d=0;d<dirs;d++)if(partIndex[d]>=0)Add(new Ref(si,partIndex[d]));
            }
            for(int k=0;k<2;k++)for(int b=0;b<bins;b++)for(int d=0;d<dirs;d++)
                if(!float.IsInfinity(val[k,b,d]))Add(selected[k,b,d]);
        }
        void Add(Ref r){long id=((long)r.s<<32)|(uint)r.v;if(witnessSet.Add(id))witness.Add(r);}
        internal void RecordRootTranslation(float y){previousTranslationY+=y;}
        internal RigContact Measure(float floor,float dt=0f)
        {
            var result=new RigContact{planeY=floor,samples=witness.Count};
            for(int b=0;b<16;b++){bodyGap[b]=9999f;bodyVertex[b]=new Ref(-1,-1);}
            if(previousWitnessY==null || previousWitnessY.Length!=witness.Count){previousWitnessY=new float[witness.Count];hadPreviousMeasure=false;}
            for(int wi=0;wi<witness.Count;wi++)
            {
                Ref r=witness[wi];RigSkin skin=skins[r.s];Vector3 p=skin.Point(r.v);float gap=p.y-floor;
                float previousY=previousWitnessY[wi]+previousTranslationY;previousWitnessY[wi]=p.y;
                if(gap<result.sampleMinGap){
                    result.sampleMinGap=gap;result.point=p;result.mesh=skin.Label;result.vertex=r.v;
                    result.witnessSpeedValid=hadPreviousMeasure && dt>.00001f;
                    if(result.witnessSpeedValid)result.witnessVerticalSpeedBeforeRootCorrection=(p.y-previousY)/dt;
                }
                float t=skin.BodyT[r.v];if(t<0)continue;
                int b=Mathf.Clamp(Mathf.FloorToInt(t*16f),0,15);
                if(gap<bodyGap[b]){bodyGap[b]=gap;bodyVertex[b]=r;bodyPoint[b]=p;}
                if(b<=4) result.frontGap=Mathf.Min(result.frontGap,gap);
                else if(b<=9) result.bellyGap=Mathf.Min(result.bellyGap,gap);
                else result.hipGap=Mathf.Min(result.hipGap,gap);
            }
            for(int a=8;a<16;a++)for(int b=a+2;b<16;b++)
            {
                float pair=Mathf.Max(bodyGap[a],bodyGap[b]);
                if(pair>=result.posteriorPairGap || bodyVertex[a].s<0 || bodyVertex[b].s<0)continue;
                result.posteriorPairGap=pair;
                result.posteriorBinA=a;result.posteriorBinB=b;
                result.posteriorMeshA=skins[bodyVertex[a].s].Label;result.posteriorMeshB=skins[bodyVertex[b].s].Label;
                result.posteriorVertexA=bodyVertex[a].v;result.posteriorVertexB=bodyVertex[b].v;
                result.posteriorPointA=bodyPoint[a];result.posteriorPointB=bodyPoint[b];
            }
            hadPreviousMeasure=true;previousTranslationY=0f;
            return result;
        }
        internal RigGrab Pick(Ray ray)
        {
            Refresh();
            RigGrab best=null;float closest=float.PositiveInfinity;
            for(int si=0;si<skins.Count;si++)
            {
                RigSkin skin=skins[si];Vector3[] p=skin.SnapshotWorld();int[] tri=skin.Triangles;
                for(int j=0;j<tri.Length;j+=3)
                {
                    int a=tri[j],b=tri[j+1],c=tri[j+2];
                    if(!Intersect(ray,p[a],p[b],p[c],out float d,out Vector3 bary) || d>=closest)continue;
                    closest=d;
                    best=new RigGrab{skin=si,mesh=skin.Label,triangle=j/3,a=a,b=b,c=c,
                        barycentric=bary,rayDistance=d,pointAtPick=ray.GetPoint(d),
                        bakedCpuVertexError=Mathf.Max((p[a]-skin.Point(a)).magnitude,
                            Mathf.Max((p[b]-skin.Point(b)).magnitude,(p[c]-skin.Point(c)).magnitude))};
                }
            }
            return best;
        }
        static bool Intersect(Ray ray,Vector3 a,Vector3 b,Vector3 c,out float d,out Vector3 bary)
        {
            d=0f;bary=Vector3.zero;
            Vector3 e1=b-a,e2=c-a,h=Vector3.Cross(ray.direction,e2);
            float det=Vector3.Dot(e1,h);if(Mathf.Abs(det)<1e-9f)return false;
            float inv=1f/det;Vector3 s=ray.origin-a;float u=inv*Vector3.Dot(s,h);
            if(u<0f || u>1f)return false;
            Vector3 q=Vector3.Cross(s,e1);float v=inv*Vector3.Dot(ray.direction,q);
            if(v<0f || u+v>1f)return false;
            d=inv*Vector3.Dot(e2,q);if(d<.0001f)return false;
            bary=new Vector3(1f-u-v,u,v);return true;
        }
        internal Vector3 Pin(RigGrab g)
        {
            RigSkin s=skins[g.skin];Vector3 b=g.barycentric;
            return b.x*s.Point(g.a)+b.y*s.Point(g.b)+b.z*s.Point(g.c);
        }
        // Explicit one-shot QA only. Actual full baked mesh, not proxy.
        internal RigFullAudit FullAudit(float floor)
        {
            Refresh();var r=new RigFullAudit();
            r.witnessMinGap=Measure(floor).sampleMinGap;
            foreach(var s in skins)
            {
                Vector3[] p=s.SnapshotWorld();
                for(int i=0;i<p.Length;i++)
                {
                    r.evaluatedVertices++;float gap=p[i].y-floor;
                    if(gap<r.exactMeshMinGap){r.exactMeshMinGap=gap;r.lowestMesh=s.Label;r.lowestVertex=i;r.lowestPoint=p[i];}
                    r.maxCpuBakeDifference=Mathf.Max(r.maxCpuBakeDifference,(p[i]-s.Point(i)).magnitude);
                }
            }
            r.missedGap=r.witnessMinGap-r.exactMeshMinGap;return r;
        }
        public void Dispose(){foreach(var s in skins)s.Dispose();}
    }
}