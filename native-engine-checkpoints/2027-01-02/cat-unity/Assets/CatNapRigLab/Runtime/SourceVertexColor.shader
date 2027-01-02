Shader "CatNap/RigLab/SourceVertexColor"
{
    Properties { _Color ("Source color factor", Color)=(1,1,1,1)
                 _SourceIsSRGB ("Verified vertex colors are sRGB", Float)=0
                 _Metallic ("Metallic", Range(0,1))=0
                 _Smoothness ("Smoothness", Range(0,1))=.14 }
    SubShader
    {
        Tags { "RenderType"="Opaque" }
        Cull Off // actual source GLB ear cup is doubleSided
        LOD 200
        CGPROGRAM
        #pragma surface surf Standard fullforwardshadows addshadow
        #pragma target 3.0
        #include "UnityCG.cginc"
        fixed4 _Color;
        half _SourceIsSRGB,_Metallic,_Smoothness;
        struct Input { float4 color : COLOR; };
        void surf(Input IN,inout SurfaceOutputStandard o)
        {
            float3 actual=IN.color.rgb;
            if(_SourceIsSRGB>.5)actual=GammaToLinearSpace(actual);
            o.Albedo=actual*_Color.rgb;
            o.Metallic=_Metallic;o.Smoothness=_Smoothness;o.Alpha=1;
        }
        ENDCG
    }
    Fallback Off
}