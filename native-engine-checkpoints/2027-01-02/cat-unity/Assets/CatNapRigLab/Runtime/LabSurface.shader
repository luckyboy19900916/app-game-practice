Shader "CatNap/RigLab/LabSurface"
{
    Properties { _Color ("Lab surface color", Color)=(0.65,0.45,0.36,1)
                 _LabMode ("0 oak, 1 rose weave", Float)=0 }
    SubShader
    {
        Tags { "RenderType"="Opaque" }
        LOD 250
        CGPROGRAM
        #pragma surface surf Standard fullforwardshadows addshadow
        #pragma target 3.0
        fixed4 _Color;
        half _LabMode;
        struct Input { float3 worldPos; };
        float hash21(float2 p)
        {
            float3 q=frac(float3(p.x,p.y,p.x)*float3(.1031,.1030,.0973));
            q+=dot(q,q.yzx+33.33);
            return frac((q.x+q.y)*q.z);
        }
        float smoothNoise(float2 p)
        {
            float2 i=floor(p),f=frac(p); f=f*f*(3.0-2.0*f);
            return lerp(lerp(hash21(i),hash21(i+float2(1,0)),f.x),
                        lerp(hash21(i+float2(0,1)),hash21(i+1),f.x),f.y);
        }
        void surf(Input IN,inout SurfaceOutputStandard o)
        {
            float2 p=float2(IN.worldPos.x,-IN.worldPos.z);
            float footprint=max(length(ddx(p)),length(ddy(p)));
            float close=1.0-smoothstep(.005,.029,footprint);
            float broad=smoothNoise(p*4.7);
            float3 color=_Color.rgb;
            if(_LabMode>.5)
            {
                // Original local U palette-inspired woven field, not a fake
                // contact shadow. Actual directional shadows use real geometry.
                float fine=smoothNoise(p*75.0);
                float warp=sin(p.x*270.0+.23*sin(p.y*17.0));
                float weft=sin(p.y*286.0+.24*sin(p.x*15.0));
                float woven=lerp(warp,weft,.5+.42*sin(p.x*133.0)*sin(p.y*141.0));
                color*=.959+.079*broad;
                color*=1.+(.032*woven+.025*(fine-.5))*close;
                o.Smoothness=.075;
            }
            else
            {
                float row=floor((p.y+30.0)/.70), across=frac((p.y+30.0)/.70);
                float piece=floor((p.x+30.0)/3.45+hash21(float2(row,3.2))*5.3);
                float along=frac((p.x+30.0)/3.45+hash21(float2(row,3.2))*5.3);
                float grain=smoothNoise(float2(across*24.,p.x*1.15+row*7.));
                float varied=hash21(float2(row,piece));
                float seam=max(1.-smoothstep(.004,.014,min(across,1.-across)),
                    1.-smoothstep(.0016,.0054,min(along,1.-along)));
                color*=.82+.27*varied+.11*(grain-.5)*close;
                color=lerp(color,color*.69,seam*.42);
                o.Smoothness=.16;
            }
            o.Albedo=color;
            o.Metallic=0;
            o.Alpha=1;
        }
        ENDCG
    }
    Fallback "Standard"
}