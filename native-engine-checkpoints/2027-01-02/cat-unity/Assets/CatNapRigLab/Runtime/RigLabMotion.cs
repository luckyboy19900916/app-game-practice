using UnityEngine;

namespace CatNap.RigLab
{
    public sealed partial class RigLabController
    {
        void TryGrab()
        {
            // Nearest actual deformed triangle, among every real visible part.
            // CPU BakeMesh ONLY on pointer-down; subsequent pin is three vertices.
            RigGrab g=geometry.Pick(view.ScreenPointToRay(mousePixel));
            if(g==null){eventName="pointer_miss";return;}
            if(g.bakedCpuVertexError>.0015f){
                invalidPickCount++;eventName="pointer_rejected_cpu_bake_mismatch";
                Debug.LogError("R13 real triangle pin mismatch: "+JsonUtility.ToJson(g));return;
            }
            grab=g;grabCount++;pressedAt=Clock();releasedAt=firstContactAt=readyAt=-1;
            firstHit=null;impactSpeed=0;holdAge=releaseAge=settleAge=0;
            bank.Capture(holdFrom);
            geometry.Refresh();
            grabStart=g.pointAtPick;pin=geometry.Pin(g);desiredPin=previousTarget=grabStart;
            velocity=Vector3.zero;
            Vector3 local=transform.InverseTransformPoint(grabStart);
            directionIntent=directionBlend=local.x<0f? .18f:.82f;
            state=State.Held;eventName="actual_triangle_grab";
        }
        RigContact CurrentContact(float dt=0f)
        {
            geometry.Refresh();return geometry.Measure(floorY,dt);
        }
        // World translation of the entire actual skin is exact for all measured
        // witness points, so do not rescan simply to apply the root correction.
        static void TranslateContact(RigContact c,Vector3 delta)
        {
            if(c.sampleMinGap<9000f){c.sampleMinGap+=delta.y;c.point+=delta;}
            if(c.frontGap<9000f)c.frontGap+=delta.y;
            if(c.bellyGap<9000f)c.bellyGap+=delta.y;
            if(c.hipGap<9000f)c.hipGap+=delta.y;
            if(c.posteriorPairGap<9000f){
                c.posteriorPairGap+=delta.y;c.posteriorPointA+=delta;c.posteriorPointB+=delta;
            }
        }
        void HoldStep(float dt)
        {
            if(grab==null){state=State.Ready;return;}
            holdAge+=dt;
            // True pin lies at intersection of current mouse ray and a lifted
            // horizontal plane. Height ramps without a screen-space snap.
            Ray ray=view.ScreenPointToRay(mousePixel);
            float lift=liftHeight*Ease(0f,.23f,holdAge);
            float y=grabStart.y+lift;
            if(Mathf.Abs(ray.direction.y)>.0001f){
                float d=(y-ray.origin.y)/ray.direction.y;
                if(d>0f)desiredPin=ray.GetPoint(d);
            }
            Vector3 pointerVelocity=(desiredPin-previousTarget)/Mathf.Max(dt,.0001f);
            previousTarget=desiredPin;
            float sideways=Vector3.Dot(pointerVelocity,transform.right);
            if(Mathf.Abs(sideways)>.13f)
                directionIntent=sideways<0f? .08f:.92f;
            // The last bend is retained gently at a stop, rather than flipping
            // the whole root or oscillating between two pose endpoints.
            directionBlend=Mathf.Lerp(directionBlend,directionIntent,1f-Mathf.Exp(-13f*dt));
            float motion=Mathf.Clamp01(pointerVelocity.magnitude*.28f);
            bank.Mix(scratch,bank.Art[1],bank.Art[2],directionBlend);
            float amount=Ease(0f,.17f,holdAge)*Mathf.Lerp(.80f,1f,motion);
            bank.Mix(target,holdFrom,scratch,amount);
            bank.Spring(target,dt);
            geometry.Refresh();
            Vector3 actual=geometry.Pin(grab);
            contact=geometry.Measure(floorY,dt);
            Vector3 move=desiredPin-actual;
            appliedFloorCorrection=Mathf.Max(0f,Clearance-(contact.sampleMinGap+move.y));
            move.y+=appliedFloorCorrection;
            transform.position+=move;
            TranslateContact(contact,move);geometry.RecordRootTranslation(move.y);
            pin=actual+move;
            Vector3 screen=view.WorldToScreenPoint(pin);
            pinError=Vector2.Distance(new Vector2(screen.x,screen.y),mousePixel);
            Vector3 instant=move/Mathf.Max(dt,.0001f);
            velocity=Vector3.Lerp(velocity,Vector3.ClampMagnitude(instant,3.5f),1f-Mathf.Exp(-15f*dt));
        }
        void Release()
        {
            // Releases preserve actual root momentum and actual pose. No scripted
            // drop or delay before gravity; a fresh grab is legal at any time.
            if(state!=State.Held)return;
            bank.Capture(releaseFrom);
            Vector3 planar=Vector3.ClampMagnitude(new Vector3(velocity.x,0,velocity.z),2.3f);
            velocity=new Vector3(planar.x,Mathf.Clamp(velocity.y,-2.0f,1.2f),planar.z);
            releasedAt=Clock();releaseAge=0;releaseCount++;
            grab=null;pinError=0;state=State.Released;eventName="actual_pointer_release";
        }
        void AirStep(float dt)
        {
            releaseAge+=dt;
            float gap=contact.sampleMinGap;
            // Authored approach posture weighted by actual measured surface
            // distance; target is not a predicted force or a new collider.
            float prepare=Mathf.Max(Ease(.52f,.035f,gap),.75f*Ease(.02f,.19f,releaseAge));
            bank.Mix(target,releaseFrom,bank.Art[3],prepare);
            bank.Spring(target,dt);
            Vector3 old=transform.position;
            velocity.y-=9.81f*dt;
            float drag=Mathf.Exp(-2.1f*dt);
            velocity.x*=drag;velocity.z*=drag;
            transform.position=old+velocity*dt;
            contact=CurrentContact(dt);
            appliedFloorCorrection=0f;
            if(contact.sampleMinGap<=Clearance)
            {
                // This is a real measured source-vertex witness crossing the
                // lab plane, not proof the whole torso makes physical contact.
                // Save the uncorrected crossing and separate root impact speed.
                if(velocity.y<=.05f || contact.sampleMinGap<0f){
                    firstHit=contact.Copy();firstContactAt=Clock();impactSpeed=Mathf.Max(0f,-velocity.y);
                    bank.Capture(impactFrom);state=State.Settling;settleAge=0;
                    velocity.y=0;eventName="sampled_surface_first_hit";
                }
                appliedFloorCorrection=Mathf.Max(0f,Clearance-contact.sampleMinGap);
                Vector3 shift=Vector3.up*appliedFloorCorrection;transform.position+=shift;TranslateContact(contact,shift);geometry.RecordRootTranslation(shift.y);
            }
        }
        void SettleStep(float dt)
        {
            settleAge+=dt;
            bank.SettleTarget(target,impactFrom,scratch,settleAge);
            bank.Spring(target,dt);
            float d=Mathf.Exp(-9f*dt);
            velocity.x*=d;velocity.z*=d;velocity.y=0;
            transform.position+=new Vector3(velocity.x,0,velocity.z)*dt;
            contact=CurrentContact(dt);
            // Floor is a one-sided constraint. If the authored posture lifts a
            // previous witness, follow downward continuously, rather than
            // magnetically teleporting the whole rig onto a single pose.
            float needed=Clearance-contact.sampleMinGap;
            appliedFloorCorrection=needed<0f?Mathf.Max(needed,-.88f*dt):needed;
            Vector3 shift=Vector3.up*appliedFloorCorrection;transform.position+=shift;TranslateContact(contact,shift);geometry.RecordRootTranslation(shift.y);
            if(settleAge>.50f && bank.RestError()<.18f && Mathf.Abs(contact.sampleMinGap-Clearance)<.006f &&
                new Vector2(velocity.x,velocity.z).magnitude<.025f)
            {
                // Last imperceptible residue is snapped only after the real
                // spring is almost zero. Input never waits for this state.
                bank.Immediate(bank.Art[0]);contact=CurrentContact();
                float y=Clearance-contact.sampleMinGap;transform.position+=Vector3.up*y;
                TranslateContact(contact,Vector3.up*y);geometry.RecordRootTranslation(y);
                velocity=Vector3.zero;readyAt=Clock();state=State.Ready;eventName="real_pose_rest";
            }
        }
    }
}