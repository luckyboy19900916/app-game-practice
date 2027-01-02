using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using UnityEngine;
using UnityEngine.Experimental.Rendering;

namespace CatNap.RigLab.QA
{
    [Serializable] internal sealed class CaptureConfig
    {
        public string schema="R13UnityRigLab.CaptureConfig.v1",directory,mode,unity,gpu,graphicsApi,renderTextureFormat,artFbxSha256;
        public string triggerEvent;
        public int scheduledHz,scheduledSlots,expectedWidth,expectedHeight,actualWidth,actualHeight,
            initialGrabCount,initialReleaseCount,triggerFrame=-1;
        public double durationSeconds,armedMono=-1,triggerMono=-1,actualPressedAt=-1,actualReleasedAt=-1;
        public bool graphicsUVStartsAtTop,renderTextureSRGB;
        public string pixelContract="Actual rendered ScreenCapture RT RGBA32 readback; PNG preserves RGB bytes, drops invisible alpha; no rescale/row flip";
    }
    [Serializable] internal sealed class CaptureRow
    {
        public int slot,actualFrameId=-1,actualGrabCount,actualReleaseCount,byteCount,pngBytes;
        public int rgbMin=-1,rgbMax=-1,sourceAlphaMin=-1,sourceAlphaMax=-1;
        public double scheduledOffsetSeconds,observedMono=-1,actualCaptureMono=-1,readbackCompletedMono=-1,
            actualPressedAt=-1,actualReleasedAt=-1,actualFirstContactAt=-1,actualReadyAt=-1;
        public float actualFrameDt,actualPinErrorPixels;
        public bool actualPointerDown,actualPointerUp,actualPointerHeld;
        public Vector2 actualMousePixel;
        public Vector3 actualRootWorld;
        public string state,eventName,status="not_scheduled",note,png,pngSha256;
    }
    [Serializable] internal sealed class CaptureReceipt
    {
        public string schema="R13UnityRigLab.Capture.v1",stopReason,failureReason;
        public CaptureConfig config;
        public bool complete,valid,readbackDeadlineExceeded,orientationVerified=false;
        public int scheduledSlots,actualReadbackCount,encodedFrameCount,missingOrInvalidSlots,distinctRenderedFrameIds,
            distinctPngHashes,flatSuspectFrames;
        public int firstFrameId=-1,lastFrameId=-1;
        public double captureStoppedMono=-1,actualFirstCaptureMono=-1,actualLastCaptureMono=-1,maxReadbackLagMs,maxCaptureGapMs;
        public string indexFile="capture_index.jsonl";
        public string orientationNote="Lossless row order unchanged. QA must verify actual orientation and ordinary visual window independently.";
    }
    internal static class CaptureOutput
    {
        internal static void WriteNew(string path,string value)
        {
            using(var f=new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.Read))
            using(var w=new StreamWriter(f,new UTF8Encoding(false)))w.Write(value);
        }
        static void WriteNewBytes(string path,byte[] bytes)
        {
            using(var f=new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.Read))f.Write(bytes,0,bytes.Length);
        }
        static string Sha(byte[] b)
        {
            using(var h=SHA256.Create())return BitConverter.ToString(h.ComputeHash(b)).Replace("-","").ToLowerInvariant();
        }
        static uint UIntBE(byte[] b,int offset){return ((uint)b[offset]<<24)|((uint)b[offset+1]<<16)|((uint)b[offset+2]<<8)|b[offset+3];}
        static void CheckPng(byte[] p,int width,int height)
        {
            if(p==null || p.Length<32 || p[0]!=137 || p[1]!=80 || p[2]!=78 || p[3]!=71 ||
                UIntBE(p,16)!=(uint)width || UIntBE(p,20)!=(uint)height)
                throw new InvalidOperationException("Actual PNG encoder produced invalid/wrong dimensions");
        }
        internal static void Begin(CaptureConfig c,CaptureRow[] rows,byte[][] pixels,CaptureReceipt summary,Action<string,bool> done)
        {
            var thread=new Thread(()=>{
                string error=null;
                try{
                    // All requests have ended or been explicitly abandoned.
                    // No main-thread image encoding, screenshot wait, or disk
                    // compression during the real input/capture interval.
                    var frames=new HashSet<int>();var digests=new HashSet<string>();
                    byte[] rgb=new byte[c.actualWidth*c.actualHeight*3];
                    using(var fs=new FileStream(Path.Combine(c.directory,summary.indexFile),FileMode.CreateNew,FileAccess.Write,FileShare.Read))
                    using(var idx=new StreamWriter(fs,new UTF8Encoding(false)))
                    {
                        double previous=-1;
                        for(int i=0;i<rows.Length;i++){
                            CaptureRow r=rows[i];
                            if(r.status=="readback_ok"){
                                summary.actualReadbackCount++;
                                try{
                                    byte[] rgba=pixels[i];
                                    if(rgba==null || rgba.Length!=c.actualWidth*c.actualHeight*4)
                                        throw new InvalidOperationException("Missing completed raw pixels");
                                    int mn=255,mx=0,amin=255,amax=0;
                                    for(int src=0,dst=0;src<rgba.Length;src+=4,dst+=3){
                                        byte rr=rgba[src],gg=rgba[src+1],bb=rgba[src+2],aa=rgba[src+3];
                                        rgb[dst]=rr;rgb[dst+1]=gg;rgb[dst+2]=bb;
                                        mn=Math.Min(mn,Math.Min(rr,Math.Min(gg,bb)));mx=Math.Max(mx,Math.Max(rr,Math.Max(gg,bb)));
                                        amin=Math.Min(amin,aa);amax=Math.Max(amax,aa);
                                    }
                                    r.rgbMin=mn;r.rgbMax=mx;r.sourceAlphaMin=amin;r.sourceAlphaMax=amax;
                                    // Unity documents EncodeArrayToPNG as thread-safe.
                                    // Output RGB exactly retains the visible RGB channel
                                    // bytes. No synthetic orientation correction.
                                    byte[] png=ImageConversion.EncodeArrayToPNG(rgb,GraphicsFormat.R8G8B8_UNorm,
                                        (uint)c.actualWidth,(uint)c.actualHeight,(uint)(c.actualWidth*3));
                                    CheckPng(png,c.actualWidth,c.actualHeight);
                                    string name="slot"+r.slot.ToString("D4")+"_frame"+r.actualFrameId.ToString("D7")+".png";
                                    WriteNewBytes(Path.Combine(c.directory,name),png);
                                    r.png=name;r.pngBytes=png.Length;r.pngSha256=Sha(png);
                                    r.status=(mx-mn<2)?"encoded_flat_suspect":"encoded";
                                    if(mx-mn<2)summary.flatSuspectFrames++;
                                    summary.encodedFrameCount++;
                                    frames.Add(r.actualFrameId);digests.Add(r.pngSha256);
                                    if(summary.firstFrameId<0){summary.firstFrameId=r.actualFrameId;summary.actualFirstCaptureMono=r.actualCaptureMono;}
                                    if(previous>=0)summary.maxCaptureGapMs=Math.Max(summary.maxCaptureGapMs,(r.actualCaptureMono-previous)*1000.0);
                                    previous=r.actualCaptureMono;summary.lastFrameId=r.actualFrameId;summary.actualLastCaptureMono=r.actualCaptureMono;
                                    summary.maxReadbackLagMs=Math.Max(summary.maxReadbackLagMs,(r.readbackCompletedMono-r.actualCaptureMono)*1000.0);
                                }catch(Exception e){r.status="encode_error";r.note=e.ToString();}
                            }
                            if(r.status!="encoded")summary.missingOrInvalidSlots++;
                            pixels[i]=null; // bounded buffer released only once finished
                            idx.WriteLine(JsonUtility.ToJson(r));
                        }
                    }
                    summary.distinctRenderedFrameIds=frames.Count;summary.distinctPngHashes=digests.Count;
                    summary.complete=true;
                    summary.valid=summary.encodedFrameCount==summary.scheduledSlots &&
                        summary.distinctRenderedFrameIds==summary.scheduledSlots && summary.missingOrInvalidSlots==0 &&
                        !summary.readbackDeadlineExceeded;
                    WriteNew(Path.Combine(c.directory,"capture_summary.json"),JsonUtility.ToJson(summary,true));
                }catch(Exception e){
                    error=e.ToString();summary.failureReason=error;summary.valid=false;summary.complete=false;
                    try{WriteNew(Path.Combine(c.directory,"capture_summary.json"),JsonUtility.ToJson(summary,true));}catch{}
                }finally{done(error,summary.valid && summary.complete);}
            }){IsBackground=true,Name="R13 QA post-capture PNG encoder",Priority=System.Threading.ThreadPriority.BelowNormal};
            thread.Start();
        }
        internal static void TryFail(CaptureConfig c,string state,string reason)
        {
            if(c==null || !Directory.Exists(c.directory))return;
            try{
                var s=new CaptureReceipt{config=c,complete=false,valid=false,stopReason=state,failureReason=reason,
                    scheduledSlots=c.scheduledSlots,missingOrInvalidSlots=c.scheduledSlots};
                WriteNew(Path.Combine(c.directory,"capture_summary.json"),JsonUtility.ToJson(s,true));
            }catch{}
        }
        internal static void TryIncomplete(CaptureConfig c,string state)
        {
            if(c==null || !Directory.Exists(c.directory))return;
            try{
                WriteNew(Path.Combine(c.directory,"capture_incomplete.json"),
                    JsonUtility.ToJson(new CaptureReceipt{config=c,complete=false,valid=false,stopReason=state},true));
            }catch{}
        }
    }
}