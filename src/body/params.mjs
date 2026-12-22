// What the engine is told, in units an animator can read. Angles are degrees, lengths fractions of the
// leg, times fractions of a stride. `[a, b]` means a + b·(speed − 1.2 m/s, as dynamically similar for an adult leg of 0.84 m).
// The leg numbers were fitted (scripts/calibrate.mjs) to published mean curves at three speeds only;
// they are design values of this generator, not normal values of the human body. kneeContact was set by hand
// afterwards: the fit wants a straighter knee at landing than the audit accepts at speed.
export const LEG={
 walkRatio:[0.0062,-0.0008],duty:[0.6087,-0.0494],
 strike:[19.0879,11.1634],land:[0,0],toeOff:[49.8166,0.0314],tipOff:[16.025,-3.5893],tipAt:[0.9214,-0.0002],heelRise:[0.3135,-0.0472],heelPow:[3.5502,0.0599],
 kneeContact:[6.3,1.6],kneeLoad:[18.5093,14.4879],kneeMid:[1.868,-0.0412],kneeOff:[27.4062,3.439],
 kneeSwing:[59.7273,5.5032],kneeSwingAt:[0.3457,0.0004],kneeLate:[0.706,0.0368],kneeEnd:[0.1837,0.0609],
 thighEarly:[18.9224,-0.4501],thighPeak:[29.67,5.4543],thighPeakAt:[0.8366,-0.0594],
 ankleEarly:[2.9877,-2.6565],ankleMid:[2.7192,0.775],
}
export const BODY={
 width:.13,        // step width / leg length
 clear:[.014,-.009],     // toe clearance in mid-swing / leg length
 toeOut:6,kneeOut:0,
 toeDrop:90,             // steepest the toes may point down in the air. Lower it when one file must also fit short legs with long feet

 swingSoft:4e-5,  // how much a smooth swing of the knee counts against its wished angles
 crouch:0,         // extra knee flexion carried through stance (deg)
 heave:6,ease:.1,firm:9, // harmonics of the hip height, how much its acceleration is held back, knee below which it counts as straight
 spring:0,         // 0 vaults over the leg (walk) … 1 bounces on it (run)
 pelvisYaw:[4.6,3],pelvisList:[4.2,1.4],pelvisTilt:0,tiltSwing:[1.4,.8],
 lean:[-1.5,2],curl:0,chestYaw:[4.2,3],chestSide:.35,sideLean:0,
 spineLag:.035,
 headPitch:0,headYaw:0,headSide:0,gaze:4,headFree:.12,
 armSwing:[17,14],armBias:-7,armOut:7,armIn:8,elbow:[16,8],elbowSwing:[8,8],armLoose:2.6,shoulderUp:0,shoulderSwing:3,shoulderFwd:0,
 armLate:.02,chestLate:.09, // how far the arm and the chest trail the legs, as a share of the stride
 nod:.8,look:0,    // pitch of the trunk with each step, turn of the head once a stride (deg)
 touch:0,shift:.17, // share of the stance a foot only rests on the floor, and share in which it takes the load
 pronate:-28,wrist:4,wristLoose:.35,fingers:28,
}
export const pick=(p,s)=>Array.isArray(p)?p[0]+p[1]*s:p
