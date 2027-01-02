using System;
using System.Collections;
using System.Globalization;
using System.IO;
using UnityEngine;
using UnityEngine.Rendering;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace CatNap.RigLab.QA
{
    // Optional QA-only observer. No scene/pipeline/controller changes, no
    // input injection, no synchronous readback, no ordinary game-side capture.
    public sealed class RigFrameCapture : MonoBehaviour
    {
        const int Width=1280,Height=720,Hz=24,Pool=4;
        const double Interval=1.0/Hz;
        CaptureConfig cfg;
        RigLabController lab;
        RenderTexture[] rt;
        bool[] busy;
        byte[][] pixels;
        CaptureRow[] rows;
        int pending;
        bool finalized,started,encoderDone,receiptValid;
        string encoderError;
        CaptureReceipt receipt;
        readonly WaitForEndOfFrame eof=new WaitForEndOfFrame();
        static double Now()=>Time.realtimeSinceStartupAsDouble;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void AttachOnlyWhenExplicit()
        {
            string[] args=Environment.GetCommandLineArgs();
            string dir;
            try{dir=Arg(args,"--rig-capture=");}catch(Exception e){Debug.LogError("R13 capture args: "+e);return;}
            if(string.IsNullOrEmpty(dir))return;
            if(Array.IndexOf(args,"--rig-test")<0){
                Debug.LogError("Rig capture requires explicit --rig-test; no capture was created.");return;
            }
            CaptureConfig c=null;
            try{
                if(Application.isEditor || Application.isBatchMode)
                    throw new InvalidOperationException("Capture requires actual visible standalone Player");
                if(!Path.IsPathRooted(dir))throw new InvalidOperationException("Capture path must be absolute");
                string full=Path.GetFullPath(dir).TrimEnd(Path.DirectorySeparatorChar,Path.AltDirectorySeparatorChar);
                if(!full.StartsWith(Path.GetFullPath(UnityEngine.Application.persistentDataPath) + Path.DirectorySeparatorChar,StringComparison.Ordinal) ||
                    Directory.Exists(full) || File.Exists(full) ||
                    string.IsNullOrEmpty(Path.GetDirectoryName(full)) || !Directory.Exists(Path.GetDirectoryName(full)))
                    throw new InvalidOperationException("Choose a new nonexisting directory in the local QA project area, with existing parent");
                string mode=Arg(args,"--rig-capture-mode=")??"release";
                if(mode!="release" && mode!="full")throw new InvalidOperationException("Capture mode must be release or full");
                double seconds=mode=="release"?2.1:4.5;
                string duration=Arg(args,"--rig-capture-seconds=");
                if(duration!=null && !double.TryParse(duration,NumberStyles.Float,CultureInfo.InvariantCulture,out seconds))
                    throw new InvalidOperationException("Invalid capture seconds");
                if(double.IsNaN(seconds) || double.IsInfinity(seconds) || seconds<.5 || seconds>6.0)
                    throw new InvalidOperationException("Capture duration must be 0.5..6 seconds");
                c=new CaptureConfig{directory=full,mode=mode,durationSeconds=seconds,scheduledHz=Hz,
                    expectedWidth=Width,expectedHeight=Height,scheduledSlots=(int)Math.Ceiling(seconds*Hz),
                    unity=Application.unityVersion,gpu=SystemInfo.graphicsDeviceName,
                    graphicsApi=SystemInfo.graphicsDeviceType.ToString(),graphicsUVStartsAtTop=SystemInfo.graphicsUVStartsAtTop};
                Directory.CreateDirectory(full);
                var go=new GameObject("Optional R13 actual QA frame capture");
                go.AddComponent<RigFrameCapture>().cfg=c;
            }catch(Exception e){
                Debug.LogError("R13 capture not enabled: "+e);
                if(c!=null && Directory.Exists(c.directory))CaptureOutput.TryFail(c,"setup_failed",e.ToString());
            }
        }
        static string Arg(string[] args,string prefix)
        {
            string value=null;
            foreach(string a in args)if(a.StartsWith(prefix,StringComparison.Ordinal)){
                if(value!=null)throw new InvalidOperationException("Duplicate capture argument: "+prefix);
                value=a.Substring(prefix.Length);
            }
            return value;
        }
        IEnumerator Start()
        {
            double waitStart=Now();
            while(lab==null || !lab.Initialized || Screen.width!=Width || Screen.height!=Height)
            {
                if(lab==null)lab=FindFirstObjectByType<RigLabController>();
                if(Now()-waitStart>30.0){
                    Fail("not_armed","Actual lab or exact 1280x720 window not ready");yield break;
                }
                yield return null;
            }
            if(!SystemInfo.supportsAsyncGPUReadback){
                Fail("unsupported","AsyncGPUReadback unavailable; no synchronous fallback");yield break;
            }
            string setupError=null;
            try{
                cfg.actualWidth=Screen.width;cfg.actualHeight=Screen.height;
                rt=new RenderTexture[Pool];busy=new bool[Pool];
                for(int i=0;i<Pool;i++){
                    rt[i]=new RenderTexture(Width,Height,0,RenderTextureFormat.ARGB32){
                        name="Rig QA screen capture "+i,antiAliasing=1,useMipMap=false,autoGenerateMips=false};
                    if(!rt[i].Create())throw new InvalidOperationException("Capture texture allocation failed");
                }
                cfg.renderTextureSRGB=rt[0].sRGB;
                cfg.renderTextureFormat=rt[0].graphicsFormat.ToString();
                rows=new CaptureRow[cfg.scheduledSlots];pixels=new byte[rows.Length][];
                // Bounded storage allocated before actual QA input. No pixel
                // allocations, PNG compression or disk writes during recording.
                for(int i=0;i<rows.Length;i++){
                    rows[i]=new CaptureRow{slot=i,scheduledOffsetSeconds=i*Interval};
                    pixels[i]=new byte[Width*Height*4];
                }
                RigSnapshot baseline=lab.QaSnapshot();cfg.initialGrabCount=baseline.grabCount;
                cfg.initialReleaseCount=baseline.releaseCount;cfg.artFbxSha256=baseline.artFbxSha256;
                cfg.armedMono=Now();
                CaptureOutput.WriteNew(Path.Combine(cfg.directory,"capture_armed.json"),JsonUtility.ToJson(cfg,true));
                Debug.Log("R13 CAPTURE ARMED: wait for genuine "+cfg.mode+" input. "+cfg.directory);
            }catch(Exception e){setupError=e.ToString();}
            if(setupError!=null){Fail("allocation_failed",setupError);yield break;}

            // Wait for genuine pointer edge. The lab's actual Update has run
            // before EndOfFrame. We query state only on the edge (no continuous
            // expensive trace or hidden scripted hand).
            RigSnapshot trigger=null;
            while(trigger==null)
            {
                yield return eof;
                if(!ExactWindow()){Fail("dimension_changed","No resizing or resampling; capture refused");yield break;}
                if(Now()-cfg.armedMono>120.0){Fail("trigger_timeout","No genuine expected pointer event while armed");yield break;}
                if(!PointerEdge())continue;
                RigSnapshot s=lab.QaSnapshot();
                bool actual=cfg.mode=="release"?
                    s.releaseCount>cfg.initialReleaseCount && s.eventName=="actual_pointer_release":
                    s.grabCount>cfg.initialGrabCount && s.eventName=="actual_triangle_grab";
                if(actual)trigger=s;
            }
            started=true;
            cfg.triggerFrame=trigger.frame;cfg.triggerEvent=trigger.eventName;
            cfg.triggerMono=Now();cfg.actualPressedAt=trigger.pressedAt;cfg.actualReleasedAt=trigger.releasedAt;
            int next=0,lastFrame=-1;
            string stopReason=null;
            while(next<rows.Length)
            {
                double now=Now();
                if(!ExactWindow()){stopReason="dimension_changed";break;}
                if(now>=cfg.triggerMono+cfg.durationSeconds){stopReason="duration_elapsed_before_remaining_slots";break;}
                int latest=Math.Min(rows.Length-1,(int)Math.Floor((now-cfg.triggerMono)/Interval+1e-7));
                if(latest>=next)
                {
                    // One genuine rendered frame at most. Never duplicate pixels
                    // or interpolate a missing schedule slot.
                    while(next<latest){Miss(next,"schedule_missed_long_frame",now);next++;}
                    if(Time.frameCount==lastFrame)Miss(next,"duplicate_render_frame_refused",now);
                    else {
                        lastFrame=Time.frameCount;
                        RigSnapshot s=next==0?trigger:lab.QaSnapshot();
                        Request(next,s,now);
                    }
                    next++;
                }
                if(next<rows.Length)yield return eof;
            }
            if(next<rows.Length)while(next<rows.Length){Miss(next,stopReason??"capture_aborted",Now());next++;}
            double finish=Now(),waitUntil=finish+6.0;
            while(pending>0 && Now()<waitUntil)yield return null;
            bool timeout=pending>0;
            // Mark timed-out slots explicitly. Late callbacks never alter the
            // frozen rows or buffers once background persistence has begun.
            if(timeout)foreach(var row in rows)if(row.status=="requested"){
                row.status="readback_timeout";row.note="pending at 6s deadline; no invented frame";
            }
            finalized=true;
            ReleaseIdleTextures();
            receipt=new CaptureReceipt{schema="R13UnityRigLab.Capture.v1",config=cfg,
                scheduledSlots=rows.Length,complete=false,valid=false,captureStoppedMono=finish,
                readbackDeadlineExceeded=timeout,stopReason=stopReason??"scheduled_slots_finished"};
            string startError=null;
            try{
                CaptureOutput.Begin(cfg,rows,pixels,receipt,(err,valid)=>{
                    encoderError=err;receiptValid=valid;System.Threading.Volatile.Write(ref encoderDone,true);
                });
            }catch(Exception e){startError=e.ToString();}
            if(startError!=null){Fail("encoder_start_failed",startError);yield break;}
            while(!System.Threading.Volatile.Read(ref encoderDone))yield return null;
            Debug.Log(receiptValid?"R13 CAPTURE RECEIPT READY: "+cfg.directory:
                "R13 CAPTURE INCOMPLETE/INVALID: "+(encoderError??cfg.directory));
        }
        bool ExactWindow()=>Screen.width==Width && Screen.height==Height;
        bool PointerEdge()
        {
#if ENABLE_INPUT_SYSTEM
            return Mouse.current!=null && (cfg.mode=="release"?
                Mouse.current.leftButton.wasReleasedThisFrame:Mouse.current.leftButton.wasPressedThisFrame);
#elif ENABLE_LEGACY_INPUT_MANAGER
            return cfg.mode=="release"?Input.GetMouseButtonUp(0):Input.GetMouseButtonDown(0);
#else
            return false;
#endif
        }
        void Miss(int i,string reason,double observed)
        {
            rows[i].status=reason;rows[i].observedMono=observed;
            rows[i].note="No pixel data. Do not synthesize a frame.";
        }
        void Request(int i,RigSnapshot s,double scheduledNow)
        {
            CaptureRow row=rows[i];
            int free=-1;for(int t=0;t<Pool;t++)if(!busy[t]){free=t;break;}
            if(free<0){Miss(i,"gpu_queue_full",scheduledNow);return;}
            if(s.frame!=Time.frameCount){Miss(i,"phase_frame_id_mismatch",scheduledNow);return;}
            row.actualFrameId=Time.frameCount;row.actualCaptureMono=Now();
            row.observedMono=scheduledNow;row.state=s.state;row.eventName=s.eventName;
            row.actualPointerDown=s.actualPointerDown;row.actualPointerUp=s.actualPointerUp;row.actualPointerHeld=s.actualPointerHeld;
            row.actualPressedAt=s.pressedAt;row.actualReleasedAt=s.releasedAt;
            row.actualFirstContactAt=s.firstContactAt;row.actualReadyAt=s.readyAt;
            row.actualGrabCount=s.grabCount;row.actualReleaseCount=s.releaseCount;
            row.actualFrameDt=s.realFrameDt;row.actualMousePixel=s.mousePixel;row.actualRootWorld=s.rootWorld;row.actualPinErrorPixels=s.pinErrorPixels;
            row.status="requested";busy[free]=true;pending++;
            int slot=free;
            try{
                ScreenCapture.CaptureScreenshotIntoRenderTexture(rt[slot]);
                AsyncGPUReadback.Request(rt[slot],0,TextureFormat.RGBA32,request=>Completed(i,slot,request));
            }catch(Exception e){
                row.status="request_exception";row.note=e.ToString();busy[slot]=false;pending--;
            }
        }
        void Completed(int i,int slot,AsyncGPUReadbackRequest request)
        {
            busy[slot]=false;pending=Math.Max(0,pending-1);
            if(finalized){DestroySlot(slot);return;}
            CaptureRow row=rows[i];row.readbackCompletedMono=Now();
            try{
                if(request.hasError){row.status="readback_error";row.note="AsyncGPUReadback.hasError";return;}
                if(request.width!=Width || request.height!=Height){
                    row.status="readback_wrong_dimensions";row.note=request.width+"x"+request.height;return;
                }
                var data=request.GetData<byte>();
                if(data.Length!=pixels[i].Length){row.status="readback_wrong_bytes";row.note=data.Length.ToString();return;}
                // One bounded memcpy from completed request (no GPU wait).
                // The returned NativeArray belongs to Unity for this callback;
                // it is not retained after return.
                data.CopyTo(pixels[i]);row.byteCount=data.Length;row.status="readback_ok";
            }catch(Exception e){row.status="callback_exception";row.note=e.ToString();}
        }
        void DestroySlot(int i)
        {
            if(rt!=null && rt[i]!=null && !busy[i]){rt[i].Release();Destroy(rt[i]);rt[i]=null;}
        }
        void ReleaseIdleTextures(){if(rt!=null)for(int i=0;i<rt.Length;i++)DestroySlot(i);}
        void Fail(string state,string reason)
        {
            finalized=true;ReleaseIdleTextures();
            Debug.LogError("R13 CAPTURE "+state+": "+reason);
            CaptureOutput.TryFail(cfg,state,reason);
        }
        void OnApplicationQuit()
        {
            if(cfg!=null && !System.Threading.Volatile.Read(ref encoderDone) && !File.Exists(Path.Combine(cfg.directory,"capture_summary.json")))
                CaptureOutput.TryIncomplete(cfg,started?"player_quit_before_persistence":"player_quit_before_trigger");
        }
        void OnDestroy(){ReleaseIdleTextures();}
    }
}