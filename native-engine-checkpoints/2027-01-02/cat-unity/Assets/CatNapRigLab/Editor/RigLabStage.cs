using System;
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;

namespace CatNap.RigLab.Editor
{
    public static partial class RigLabBuilder
    {
        const string Generated=Base+"/Generated";
        static Camera MakeStage()
        {
            if(!AssetDatabase.IsValidFolder(Generated))AssetDatabase.CreateFolder(Base,"Generated");
            RenderSettings.ambientMode=AmbientMode.Flat;
            RenderSettings.ambientLight=new Color(.70f,.67f,.62f,1f);
            RenderSettings.fog=false;
            var camera=new GameObject("Fixed stage 5 lens").AddComponent<Camera>();
            camera.tag="MainCamera";camera.fieldOfView=31.5f;camera.nearClipPlane=.1f;camera.farClipPlane=100f;
            camera.clearFlags=CameraClearFlags.SolidColor;camera.backgroundColor=Hex("#d1c6b7");
            camera.allowHDR=true;
            const float pitch=1.18f;
            float distance=6.13f/(2f*Mathf.Tan(camera.fieldOfView*Mathf.Deg2Rad*.5f));
            Vector3 look=new Vector3(.30f,.14f,.24f);
            camera.transform.position=look+new Vector3(0f,Mathf.Sin(pitch),-Mathf.Cos(pitch))*distance;
            camera.transform.LookAt(look);
            // Approx U stage5 palette, meter-scale rug, ordinary fixed lens.
            // Real dynamic shadow on the actual skin, no fake footprint.
            MakeLight("Warm window",new Vector3(-.42f,1f,.46f),Hex("#ffebd0"),.90f,true);
            MakeLight("Oak bounce",new Vector3(4f,5.7f,-6.8f),Hex("#f2daca"),.26f,false);
            MakeLight("Quiet sky fill",new Vector3(-6.8f,5.1f,-2.1f),Hex("#d9e7eb"),.31f,false);
            QualitySettings.shadows=ShadowQuality.All;QualitySettings.shadowDistance=28f;
            QualitySettings.shadowResolution=ShadowResolution.High;
            var floor=GameObject.CreatePrimitive(PrimitiveType.Cube);floor.name="Warm wood lab floor";
            floor.transform.position=new Vector3(0,.019f,0);floor.transform.localScale=new Vector3(35f,.052f,35f);
            floor.GetComponent<Renderer>().sharedMaterial=StageMaterial("WarmOak",new Color(.34f,.22f,.13f),0);
            // Original plane y=.05, original Y-up meter dimensions, reflected Z.
            MakeRoundSurface("Quiet rose rug",new Vector3(.20f,.048f,-.175f),
                new Vector2(2.70f,3.475f),.56f,StageMaterial("RoseApron",new Color(.427f,.282f,.220f),1));
            MakeRoundSurface("Playable rose field",new Vector3(.25f,.05f,.42f),
                new Vector2(2.36f,2.57f),.34f,StageMaterial("RoseField",new Color(.345f,.181f,.183f),1));
            return camera;
        }
        static Color Hex(string s){return ColorUtility.TryParseHtmlString(s,out Color c)?c:Color.gray;}
        static void MakeLight(string label,Vector3 from,Color color,float strength,bool shadows)
        {
            Light l=new GameObject(label).AddComponent<Light>();l.type=LightType.Directional;
            l.transform.rotation=Quaternion.LookRotation(-from.normalized,Vector3.up);
            l.color=color;l.intensity=strength;l.shadows=shadows?LightShadows.Soft:LightShadows.None;
            if(shadows){l.shadowStrength=.83f;l.shadowBias=.03f;l.shadowNormalBias=.15f;l.shadowNearPlane=.15f;}
        }
        static Material StageMaterial(string name,Color c,int mode)
        {
            string dest=Generated+"/"+name+".mat";
            var existing=AssetDatabase.LoadAssetAtPath<Material>(dest);if(existing!=null)return existing;
            var shader=Shader.Find("CatNap/RigLab/LabSurface");
            if(shader==null || GraphicsSettings.currentRenderPipeline!=null)shader=Shader.Find(GraphicsSettings.currentRenderPipeline!=null?"Universal Render Pipeline/Lit":"Standard");
            if(shader==null)shader=Shader.Find("Universal Render Pipeline/Lit");
            if(shader==null)throw new InvalidOperationException("No actual lit shader for lab");
            var m=new Material(shader){name=name,color=c.gamma};
            if(m.HasProperty("_BaseColor"))m.SetColor("_BaseColor",c.gamma);
            if(m.HasProperty("_Metallic"))m.SetFloat("_Metallic",0f);
            if(m.HasProperty("_Glossiness"))m.SetFloat("_Glossiness",.10f);
            if(m.HasProperty("_Smoothness"))m.SetFloat("_Smoothness",.10f);
            if(m.HasProperty("_LabMode"))m.SetFloat("_LabMode",mode);
            AssetDatabase.CreateAsset(m,dest);return m;
        }
        static void MakeRoundSurface(string n,Vector3 center,Vector2 half,float radius,Material mat)
        {
            var obj=new GameObject(n);obj.transform.position=center;
            const int per=12;const int ring=per*4;
            var v=new Vector3[ring+1];var normals=new Vector3[ring+1];var uv=new Vector2[ring+1];var tri=new int[ring*3];
            normals[0]=Vector3.up;uv[0]=new Vector2(.5f,.5f);
            int idx=1;
            for(int corner=0;corner<4;corner++)
            {
                // 0:+x,+z / 1:-x,+z / 2:-x,-z / 3:+x,-z
                float cx=corner==0 || corner==3?half.x-radius:-half.x+radius;
                float cz=corner==0 || corner==1?half.y-radius:-half.y+radius;
                for(int j=0;j<per;j++){
                    float t=(corner*90f+90f*j/(per-1))*Mathf.Deg2Rad;
                    v[idx]=new Vector3(cx+radius*Mathf.Cos(t),0,cz+radius*Mathf.Sin(t));
                    normals[idx]=Vector3.up;uv[idx]=new Vector2(.5f+v[idx].x/(half.x*2f),.5f+v[idx].z/(half.y*2f));idx++;
                }
            }
            for(int i=0;i<ring;i++){
                tri[3*i]=0;tri[3*i+1]=1+(i+1)%ring;tri[3*i+2]=1+i;
            }
            var mesh=new Mesh{name=n+" actual surface",vertices=v,normals=normals,uv=uv,triangles=tri};
            mesh.RecalculateBounds();
            string path=Generated+"/"+(n.StartsWith("Quiet")?"RugApron":"RugField")+".asset";
            if(AssetDatabase.LoadAssetAtPath<Mesh>(path)!=null)throw new InvalidOperationException("Generated surface already exists: "+path);
            AssetDatabase.CreateAsset(mesh,path);
            obj.AddComponent<MeshFilter>().sharedMesh=mesh;obj.AddComponent<MeshRenderer>().sharedMaterial=mat;
        }
    }
}