using System;
using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace CatNap.RigLab
{
    // Scene builder supplies the real imported FBX and clips. This lab has no
    // puzzle progression, hidden scripted input, or automated player.
    public sealed partial class RigLabController : MonoBehaviour
    {
        public GameObject importedModel;
        public AnimationClip[] artClips;
        public Camera view;
        public string actualArtFbxSha256;
        public float floorY=.05f;
        public float liftHeight=.55f;
        public bool qaShow;
        const float Clearance=.003f;
        enum State { Initializing, Ready, Held, Released, Settling, Error }
        State state=State.Initializing;
        RigGeometry geometry;
        RigPoseBank bank;
        RigPose target,scratch,holdFrom,releaseFrom,impactFrom;
        RigContact contact=new RigContact(), firstHit;
        RigGrab grab;
        RigTrace trace;
        RigFullAudit lastAudit;
        Vector3 startPosition,velocity,grabStart,previousTarget,pin,desiredPin;
        Vector2 mousePixel;
        float holdAge,releaseAge,settleAge,directionBlend=.5f,directionIntent=.5f;
        float simulatedDt,actualFrameDt,pinError,appliedFloorCorrection,impactSpeed;
        double pressedAt=-1,releasedAt=-1,firstContactAt=-1,readyAt=-1;
        int releaseCount,grabCount,invalidPickCount;
        string eventName="init",fault;
        bool pointerDown,pointerUp,pointerHeld,qaTest,initialized;
        public bool Initialized=>initialized;
        static float Ease(float a,float b,float x){float t=Mathf.Clamp01((x-a)/(b-a));return t*t*(3f-2f*t);}
        static double Clock()=>Time.realtimeSinceStartupAsDouble;

        void Start()
        {
            try
            {
                qaTest=Array.IndexOf(Environment.GetCommandLineArgs(),"--rig-test")>=0;
                trace=RigTrace.OpenFromExplicitArgs(qaTest);
                if(importedModel==null || view==null)throw new InvalidOperationException("Actual FBX/model and fixed camera are required");
                QualitySettings.vSyncCount=0;Application.targetFrameRate=60;
                foreach(var r in importedModel.GetComponentsInChildren<SkinnedMeshRenderer>(true)){
                    Bounds b=r.localBounds;b.Expand(1f);r.localBounds=b;r.updateWhenOffscreen=true;
                }
                bank=new RigPoseBank(importedModel,artClips);
                geometry=new RigGeometry(transform,importedModel.transform);
                if(geometry.SkinCount==0)throw new InvalidOperationException("No actual skin or bound mesh");
                target=bank.NewPose();scratch=bank.NewPose();holdFrom=bank.NewPose();releaseFrom=bank.NewPose();impactFrom=bank.NewPose();
                // Build one sparse set from the five actual sampled poses and
                // pairwise midpoints needed by the authored release. No new
                // samples, BakeMesh, candidate searches or full scans per tick.
                for(int i=0;i<5;i++){bank.Immediate(bank.Art[i]);geometry.CollectWitnesses();}
                foreach(var pair in new[]{new Vector2Int(0,1),new Vector2Int(0,2),new Vector2Int(1,2),
                    new Vector2Int(1,3),new Vector2Int(2,3),new Vector2Int(3,4),new Vector2Int(4,0)}){
                    bank.Mix(target,bank.Art[pair.x],bank.Art[pair.y],.5f);
                    bank.Immediate(target);geometry.CollectWitnesses();
                }
                if(geometry.WitnessCount==0)throw new InvalidOperationException("No genuine mesh support samples");
                bank.Immediate(bank.Art[0]);
                geometry.Refresh();contact=geometry.Measure(floorY);
                if(contact.sampleMinGap>=9000f)throw new InvalidOperationException("No finite rest support metric");
                transform.position+=Vector3.up*(Clearance-contact.sampleMinGap);
                startPosition=transform.position;
                ResetCat();
                initialized=true;
                eventName="actual_import_ready";
                Debug.Log("R13 actual rig initialized. Bones="+bank.Bones.Length+" VisibleMeshes="+geometry.SkinCount+
                    " RealWitnesses="+geometry.WitnessCount+" and five actual sampled clips.");
                WriteTrace();
            }
            catch(Exception e){Fault(e);}
        }
        void ResetCat()
        {
            bank.Immediate(bank.Art[0]);transform.position=startPosition;velocity=Vector3.zero;
            holdAge=releaseAge=settleAge=0;grab=null;firstHit=null;lastAudit=null;
            directionBlend=directionIntent=.5f;pinError=0;impactSpeed=0;
            pressedAt=releasedAt=firstContactAt=-1;readyAt=Clock();
            state=State.Ready;
            geometry.Refresh();contact=geometry.Measure(floorY);
            appliedFloorCorrection=0;
            eventName="reset";
        }
        void Update()
        {
            if(!initialized || state==State.Error)return;
            try
            {
                actualFrameDt=Time.unscaledDeltaTime;
                simulatedDt=Mathf.Clamp(actualFrameDt,.000001f,.10f);
                eventName="";
                ReadInput(out bool reset,out bool audit);
                if(reset){ResetCat();WriteTrace();return;}
                if(pointerDown && state!=State.Held)TryGrab();
                if(state==State.Held)
                {
                    HoldStep(simulatedDt);
                    if(pointerUp || !pointerHeld)Release();
                }
                else if(state==State.Released)AirStep(simulatedDt);
                else if(state==State.Settling)SettleStep(simulatedDt);
                if(audit && qaTest){
                    lastAudit=geometry.FullAudit(floorY);eventName="explicit_full_mesh_audit";
                    Debug.Log("RigLab explicit full mesh audit: "+JsonUtility.ToJson(lastAudit));
                }
                WriteTrace();
            }
            catch(Exception e){Fault(e);}
        }
        void ReadInput(out bool reset,out bool audit)
        {
            reset=audit=false;pointerDown=pointerUp=pointerHeld=false;
#if ENABLE_INPUT_SYSTEM
            if(Mouse.current!=null){
                mousePixel=Mouse.current.position.ReadValue();
                pointerDown=Mouse.current.leftButton.wasPressedThisFrame;
                pointerUp=Mouse.current.leftButton.wasReleasedThisFrame;
                pointerHeld=Mouse.current.leftButton.isPressed;
            }
            if(Keyboard.current!=null){reset=Keyboard.current.rKey.wasPressedThisFrame;audit=Keyboard.current.f8Key.wasPressedThisFrame;}
#elif ENABLE_LEGACY_INPUT_MANAGER
            mousePixel=Input.mousePosition;
            pointerDown=Input.GetMouseButtonDown(0);pointerUp=Input.GetMouseButtonUp(0);pointerHeld=Input.GetMouseButton(0);
            reset=Input.GetKeyDown(KeyCode.R);audit=Input.GetKeyDown(KeyCode.F8);
#else
            throw new InvalidOperationException("No enabled Unity mouse input backend in this project");
#endif
        }
        void Fault(Exception e)
        {
            state=State.Error;fault=e.ToString();eventName="fault";
            Debug.LogError("R13 RigLab: "+fault);
            WriteTrace();trace?.Dispose();trace=null;
        }
        void OnDestroy(){trace?.Dispose();geometry?.Dispose();}
        void OnGUI()
        {
            Color old=GUI.color;
            GUI.color=new Color(1f,.96f,.91f,.94f);
            var text=new GUIStyle(GUI.skin.label){fontSize=16,alignment=TextAnchor.UpperLeft};
            GUI.Label(new Rect(18,14,650,28),"CAT NAP  /  RIG STUDY     Drag a cat  ·  Release  ·  R reset",text);
            if(state==State.Error){
                GUI.color=new Color(1f,.49f,.4f);GUI.Label(new Rect(18,45,Mathf.Max(Screen.width-40,200),95),
                    "Rig import not verified. See Player log.\n"+(fault??""),GUI.skin.label);
            }else if(qaShow && qaTest)
                GUI.Label(new Rect(18,42,700,25),"State "+state+"   pin "+pinError.ToString("F2")+"px   sampled gap "+(contact.sampleMinGap*1000f).ToString("F1")+"mm",text);
            GUI.color=old;
        }
    }
}