// Ways of moving, written only in the engine's own words. A style never lists poses: it changes what
// the body is told, and footsteps, balance, pelvis, trunk, head and arms follow from that.
export const GAITS={
 walk:{label:'歩く',note:'かかとから着き、つま先で送り出す',speed:1.25},
 // XRift moves a crouching player at 2 m/s. That is run territory for a bent leg, so it is built as a grounded run.
 crouchRun:{label:'しゃがみ移動',note:'2 m/s は忍び足には速すぎるので、腰を落とした走りとして作る',speed:2,stride:.65,duty:.52,set:{crouch:74,spring:1,land:5,strike:0,heelRise:.24,heelPow:1.5,toeOff:46,tipOff:8,
  kneeSwing:118,kneeSwingAt:.4,kneeLate:.78,kneeEnd:.42,swingSoft:2e-4,thighEarly:50,thighPeak:76,thighPeakAt:.86,ankleEarly:14,ankleMid:16,kneeOff:22,width:.15,clear:.018,toeOut:8,kneeOut:4,
  pelvisTilt:16,lean:34,curl:3,nod:3,headPitch:5,pelvisYaw:6,pelvisList:3,chestYaw:8,armSwing:24,armBias:-2,elbow:72,elbowSwing:14,armOut:25,pronate:-20,fingers:26,armLoose:3.4}},
 sneak:{label:'忍び足',note:'体重を移し終えてから、次の足を出す',speed:.35,stride:2.3,duty:.74,set:{crouch:66,land:20,touch:.09,shift:.2,strike:0,heelRise:.56,heelPow:2,toeOff:34,tipOff:4,kneeSwing:60,kneeSwingAt:.46,kneeLate:.86,kneeEnd:.46,swingSoft:2e-4,
  thighEarly:46,thighPeak:60,thighPeakAt:.7,ankleEarly:4,ankleMid:-4,kneeOff:10,width:.17,clear:.05,toeOut:9,kneeOut:5,pelvisTilt:12,lean:28,curl:6,nod:2,headPitch:3,pelvisYaw:5,pelvisList:3,chestYaw:5,sideLean:-4,look:13,
  armSwing:8,armBias:12,elbow:66,elbowSwing:8,armOut:14,pronate:-62,fingers:26,armLoose:1.6},
  arm:{left:{bias:16,elbow:58,out:16,fingers:16,wrist:-14},right:{bias:4,elbow:88,out:12,fingers:32}}},
}
export const gaitSpec=(id,over={})=>{const s=GAITS[id];return {...s,...over,set:{...s.set,...over.set}}}
