using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using UnityEngine;
using UnityEditor;

namespace CatNap.RigLab.Editor
{
    public static partial class RigLabBuilder
    {
        [Serializable] sealed class MaterialList{public SourceMaterial[] materials;}
        [Serializable] sealed class SourceMaterial
        {
            public string name;public float[] base_color;public float roughness,metallic;
            public int image_count;
        }
        static string Key(string n){return new string(n.Where(c=>char.IsLetterOrDigit(c)||c=='-').Select(char.ToLowerInvariant).ToArray());}
        static float MaxComponent(Vector3 v){return Mathf.Max(Mathf.Abs(v.x),Mathf.Max(Mathf.Abs(v.y),Mathf.Abs(v.z)));}
        static Vector3 Gamma(Vector3 v){return new Vector3(Mathf.LinearToGammaSpace(v.x),Mathf.LinearToGammaSpace(v.y),Mathf.LinearToGammaSpace(v.z));}
        static bool VerifyImportedEarVertexColors(Renderer r)
        {
            // Measured approved R13b GLB COLOR_0 linear ranges; original U has
            // the same source color map. The FBX may carry encoded sRGB values.
            var s=r as SkinnedMeshRenderer;
            if(s==null || s.sharedMesh==null)throw new InvalidOperationException("Ear source requires actual skinned COLOR_0");
            Color[] c=s.sharedMesh.colors;
            if(c.Length!=s.sharedMesh.vertexCount || c.Length<149)throw new InvalidOperationException("Actual FBX ear color channel missing: "+r.name);
            Vector3 lo=new Vector3(1,1,1),hi=Vector3.zero;
            foreach(Color p in c){Vector3 v=new Vector3(p.r,p.g,p.b);lo=Vector3.Min(lo,v);hi=Vector3.Max(hi,v);}
            Vector3 sourceLo=new Vector3(.06480328f,.05126947f,.05448028f),sourceHi=new Vector3(.27889434f,.14126332f,.14126332f);
            float direct=Mathf.Max(MaxComponent(lo-sourceLo),MaxComponent(hi-sourceHi));
            float encoded=Mathf.Max(MaxComponent(lo-Gamma(sourceLo)),MaxComponent(hi-Gamma(sourceHi)));
            bool srgb=encoded<direct;
            if(Mathf.Min(direct,encoded)>.018f)
                throw new InvalidOperationException("Actual imported ear vertex colors do not match source linear or gamma-coded ranges: "+r.name+" "+lo+".."+hi);
            Vector3 mean=Vector3.zero;
            foreach(Color p in c)mean+=srgb?new Vector3(Mathf.GammaToLinearSpace(p.r),Mathf.GammaToLinearSpace(p.g),Mathf.GammaToLinearSpace(p.b)):new Vector3(p.r,p.g,p.b);
            mean/=c.Length;
            if(MaxComponent(mean-new Vector3(.14556f,.08499f,.08640f))>.027f)
                throw new InvalidOperationException("Actual ear source color distribution mismatch: "+r.name+" "+mean);
            Debug.Log("R13 actual source ear COLOR_0 "+r.name+" vertices "+c.Length+" stored range "+lo+".."+hi+" sRGB-coded "+srgb+" actual linear mean "+mean);
            return srgb;
        }
        static void RestoreApprovedMaterialColors(GameObject model)
        {
            const string json=Art+"/unity_materials.json";
            string path=Path.Combine(ProjectRoot(),json);
            if(!File.Exists(path))throw new InvalidOperationException("Missing flat actual art manifest; run the provided read-only-source converter");
            MaterialList exported=JsonUtility.FromJson<MaterialList>(File.ReadAllText(path));
            if(exported==null || exported.materials==null || exported.materials.Length==0)
                throw new InvalidOperationException("Actual material manifest invalid");
            var remap=new Dictionary<Material,Material>();
            int created=0;
            foreach(Renderer r in model.GetComponentsInChildren<Renderer>(true))
            {
                Material[] mats=r.sharedMaterials;
                for(int m=0;m<mats.Length;m++)
                {
                    Material src=mats[m];
                    if(src==null)throw new InvalidOperationException("Actual imported material missing: "+r.name);
                    if(remap.TryGetValue(src,out Material mapped)){mats[m]=mapped;continue;}
                    string k=Key(src.name);
                    SourceMaterial[] candidates=exported.materials.Where(x=>Key(x.name)==k).ToArray();
                    if(candidates.Length!=1)throw new InvalidOperationException("Actual FBX slot not uniquely matched to approved source material: "+src.name);
                    SourceMaterial a=candidates[0];
                    if(a.base_color==null || a.base_color.Length!=4)
                        throw new InvalidOperationException("Missing actual Blender linear Base Color: "+a.name);
                    if(a.image_count>0 && !src.GetTexturePropertyNames().Any(t=>src.GetTexture(t)!=null))
                        throw new InvalidOperationException("Expected embedded source image not present after FBX import: "+a.name);
                    // Clone actual imported material, keeping its true texture
                    // assignments. Source Base Color is Blender scene-linear.
                    // Unity Material.SetColor receives sRGB for Color properties
                    // and converts in a Linear project; supply the gamma equivalent.
                    bool isEar=a.name.StartsWith("Rounded continuous ear cup ",StringComparison.Ordinal);
                    bool encodedEar=isEar && VerifyImportedEarVertexColors(r);
                    Material dst;
                    if(isEar){
                        Shader shader=Shader.Find("CatNap/RigLab/SourceVertexColor");
                        if(shader==null)throw new InvalidOperationException("Missing actual source vertex-color shader");
                        dst=new Material(shader){name=a.name};
                        dst.SetFloat("_SourceIsSRGB",encodedEar?1f:0f);
                    }else dst=new Material(src){name=a.name};
                    Color linear=new Color(a.base_color[0],a.base_color[1],a.base_color[2],a.base_color[3]);
                    Color gamma=isEar?Color.white:linear.gamma;gamma.a=linear.a;
                    if(dst.HasProperty("_Color"))dst.SetColor("_Color",gamma);
                    if(dst.HasProperty("_BaseColor"))dst.SetColor("_BaseColor",gamma);
                    if(dst.HasProperty("_Metallic"))dst.SetFloat("_Metallic",Mathf.Clamp01(a.metallic));
                    if(dst.HasProperty("_Glossiness"))dst.SetFloat("_Glossiness",1f-Mathf.Clamp01(a.roughness));
                    if(dst.HasProperty("_Smoothness"))dst.SetFloat("_Smoothness",1f-Mathf.Clamp01(a.roughness));
                    if(!dst.HasProperty("_Color") && !dst.HasProperty("_BaseColor"))
                        throw new InvalidOperationException("Imported actual shader lacks BaseColor property: "+src.name);
                    string dest=Generated+"/OriginalCatMat_"+created.ToString("00")+".mat";
                    if(AssetDatabase.LoadAssetAtPath<Material>(dest)!=null)throw new InvalidOperationException("Refuse overwrite material: "+dest);
                    AssetDatabase.CreateAsset(dst,dest);created++;
                    remap.Add(src,dst);mats[m]=dst;
                    Debug.Log("Actual source material: "+a.name+" / "+src.name+" / "+dst.shader.name+
                        " source linear "+linear+" roughness "+a.roughness+" metallic "+a.metallic);
                }
                r.sharedMaterials=mats;
            }
            if(created==0)throw new InvalidOperationException("No real approved cat material assignments");
        }
    }
}