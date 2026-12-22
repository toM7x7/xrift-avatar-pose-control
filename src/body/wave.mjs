// One gesture, "wave to someone", done by different people. Only body parameters differ.
// `contract` says which physical rules the clip is allowed to break, and why (see audit.mjs).
const base={D:4.6,side:'right',time:{start:.55,rise:.5,hold:1.9,fall:.62,prep:.05},
 wave:{f:2.3,count:4,up:4,fore:20,hand:10,drag:.4,trunk:.12,fade:.85},
 pose:{uEl:-18,uAz:72,fEl:74,fAz:66,shoulder:10,wrist:-6,curl:5,spread:6},
 loose:{shoulder:2.6,elbow:3,wrist:3.2,damp:.8},
 body:{width:.2,toeOut:9,knee:6,weight:.18,weightUp:.34,list:4.5,lean:2,chestYawUp:-5,sideUp:-3,headSide:0,headSideUp:4,headPitch:0,headPitchUp:-3,wander:.8},other:{}}
const make=s=>({...base,...s,time:{...base.time,...s.time},wave:{...base.wave,...s.wave},pose:{...base.pose,...s.pose},loose:{...base.loose,...s.loose},body:{...base.body,...s.body}})
export const WAVES={
 plain:make({label:'ふつうに',note:'基準'}),
 shy:make({label:'人見知り',note:'肘を体につけ、手首だけで小さく。体は斜め、目線は一度だけ相手へ',D:5,time:{start:1.0,rise:.62,hold:1.35,fall:.42,prep:0},
  wave:{f:2.5,count:3.2,up:0,fore:8,hand:13,drag:.3,trunk:0,fade:.6,from:.9},pose:{uEl:-74,uAz:48,fEl:62,fAz:20,shoulder:9,wrist:-2,curl:24,spread:2,palm:[-.25,0,1],hang:{uEl:-74,uAz:34,fEl:-52,fAz:-14}},loose:{shoulder:2.2,elbow:2.6,wrist:3.4,damp:.95},
  body:{width:.205,toeOut:-13,knee:9,weight:.5,weightUp:-.12,list:3.4,lean:4,curl:9,round:9,shrug:5,chestYaw:-20,chestYawUp:9,pelvisYaw:-13,headYaw:-16,headPitch:20,headPitchUp:-7,headSide:-5,headSideUp:-4,wander:.8,kneeOut:-8},
  keys:{headYaw:[[1.25,.4,2.2,.5,25]],headPitch:[[1.25,.4,2.2,.5,-9]],shrug:[[1,.4,3.1,.5,7]]},other:{to:'elbow',palm:[-.35,.1,-1],grip:.105,pole:[1,-.75,.55],curl:50,wrist:20}}),
 friend:make({label:'親友との再会',note:'両手を振り上げ、2 回跳ぶ。沈む→伸びる→着地で受ける',D:4.2,both:true,time:{start:.42,rise:.42,hold:2.15,fall:.8,prep:.16},
  wave:{f:2.6,count:6.2,up:12,fore:28,hand:12,drag:.45,trunk:.55,fade:.9,from:.55},pose:{turn:2,arc:34,uEl:46,uAz:66,fEl:76,fAz:80,shoulder:20,wrist:-14,curl:0,spread:11},loose:{shoulder:3.4,elbow:3.6,wrist:3.4,damp:.62},
  body:{width:.25,toeOut:14,knee:8,weight:0,weightUp:0,list:4,lean:3,leanUp:-7,sideUp:0,chestYawUp:0,headPitch:0,headPitchUp:-9,headSideUp:5,wander:1.1},
  hops:[{t:.82,height:.105,rise:.03,dip:.13,land:.12,absorb:.2},{chain:true,height:.085,rise:.03,push:.2,land:.13,settle:.6}],point:34,apart:.09}),
 proud:make({label:'偉そうに',note:'胸を張って片手は腰。手は肩の高さで、ゆっくり手首から回す',D:6,time:{start:.7,rise:1.0,hold:2.7,fall:.95,prep:0},
  wave:{f:.8,count:2.1,up:0,fore:8,hand:20,drag:.1,trunk:0,fade:1,from:.95},pose:{uEl:-42,uAz:78,fEl:72,fAz:62,shoulder:3,wrist:-12,curl:15,spread:2,palm:[-.1,.05,1]},loose:{shoulder:1.5,elbow:1.7,wrist:1.9,damp:1},
  body:{width:.31,toeOut:19,knee:4,weight:-.45,weightUp:.12,list:6.5,pelvisTilt:-3,pelvisYaw:8,lean:-15,curl:-9,chestYaw:20,chestYawUp:-6,side:3,headPitch:-22,headPitchUp:-4,headYaw:-13,headSide:6,round:-11,wander:.6,leftFwd:.09},
  keys:{headPitch:[[2.4,.5,3.0,.6,5]]},other:{to:'hip',pole:[1,-.1,-.35],palm:[-.9,-.2,-.4],curl:46,wrist:34}}),
 drunk:make({label:'酔っ払い',note:'重心が先に流れて、足が後から踏み直す。振りの大きさも間隔も揃わない',D:6.4,time:{start:.9,rise:.75,hold:3.2,fall:.8,prep:.12},
  wave:{f:1.45,count:4.6,up:15,fore:33,hand:14,drag:.75,trunk:.5,odd:.42,drift:.13,fade:.9,from:.6},pose:{uEl:14,uAz:70,fEl:62,fAz:74,shoulder:14,wrist:6,curl:20,spread:5},loose:{shoulder:1.5,elbow:1.5,wrist:1.6,damp:.5},
  body:{width:.24,toeOut:20,knee:14,weight:0,sway:.5,swayN:2,list:7,lean:7,leanUp:-6,curl:7,side:0,sideUp:7,headPitch:10,headPitchUp:-12,headSide:0,headSideUp:13,loll:1.5,headF:.95,wander:2.4,damp:.5,counter:-.35},
  steps:[{side:'right',t0:1.02,t1:1.44,x:-.12,z:.12,yaw:-8,lift:.055},{side:'right',t0:4.2,t1:4.62,home:true,lift:.05}],keys:{weight:[[.55,.4,1.6,.5,.75],[3.75,.4,4.85,.5,.7]]},other:{uEl:-62,uAz:74,fEl:-34,fAz:60,balance:1,palm:[-.3,-.9,0],curl:18}}),
 robot:make({label:'ロボット',note:'関節が一つずつ順番に動いて、止まる。追従も重心移動もない',D:6,time:{start:.9,rise:.5,hold:3.3,fall:.5,prep:0},stepped:{tick:.4,move:.3,ring:.05},
  wave:{f:1.25,count:3,flip:true,up:0,fore:24,hand:0,drag:0,trunk:0,fade:1,from:2.2},pose:{uEl:-2,uAz:88,fEl:88,fAz:88,shoulder:0,wrist:0,curl:0,spread:0,hang:{uEl:-86,uAz:84,fEl:-6,fAz:4,wrist:0},restCurl:0},loose:{shoulder:6,elbow:6,wrist:6,damp:1},
  body:{width:.2,toeOut:0,knee:3,weight:0,weightUp:0,list:0,lean:0,chestYawUp:0,sideUp:0,headSideUp:0,headPitchUp:0,wander:0,counter:0,breathLift:0},breath:{amp:0},
  keys:{headYaw:[[.4,.1,4.9,.1,-24]],chestYaw:[[.8,.1,5.2,.1,-10]]},other:{uEl:-86,uAz:84,fEl:-6,fAz:4,wrist:0,curl:0,palm:[-1,0,0]},contract:{smooth:'関節が一つずつ急に動いて止まる役'}}),
 ghost:make({label:'幽霊',note:'床を使わない。体が先に流れ、腕と手首が遅れて垂れる',D:6.4,both:true,apart:.35,apartAmp:.3,float:{height:.40,bob:.035,drift:.06,trail:1,knee:22,point:56},time:{start:.8,rise:1.5,hold:2.2,fall:1.5,prep:0},
  wave:{f:.72,count:2,up:6,fore:24,hand:20,drag:.8,trunk:.35,fade:1,from:.7},pose:{arc:0,uEl:-34,uAz:40,fEl:14,fAz:10,shoulder:7,wrist:64,curl:26,spread:3,palm:[0,-1,.12],hang:{uEl:-56,uAz:46,fEl:-12,fAz:8,wrist:60}},loose:{shoulder:.85,elbow:.85,wrist:.9,damp:.62},
  body:{lean:9,curl:9,pelvisTilt:-4,side:0,sideUp:6,headPitch:18,headPitchUp:-4,headSide:7,headSideUp:9,headF:.6,wander:1.8,round:10,shrug:3,damp:.6},breath:{amp:0},
  other:{uEl:-52,uAz:26,fEl:-4,fAz:4,palm:[0,-1,.1],wrist:58,curl:30},contract:{ground:'浮いている役',gravity:'浮いている役'}}),
 tired:make({label:'疲れ切った',note:'息を吐いてから、肘を上げずに前腕だけ。下ろすときは力を抜いて落とす',D:6.2,time:{start:1.5,rise:1.0,hold:1.05,fall:.36,prep:0},sigh:{t:.35,amp:2.2},
  wave:{f:1.1,count:1.25,up:0,fore:18,hand:20,drag:.6,trunk:.05,fade:.3,from:.95},pose:{uEl:-72,uAz:52,fEl:26,fAz:34,shoulder:0,wrist:16,curl:24,spread:2,palm:[-.1,-.05,1]},loose:{shoulder:1.5,elbow:1.35,wrist:1.35,damp:.45},
  body:{width:.18,toeOut:12,knee:27,crouch:.0,weight:.5,weightUp:.08,list:7,pelvisTilt:-6,lean:19,leanUp:-3,curl:21,round:13,shrug:-8,headPitch:36,headPitchUp:-15,headSide:7,headSideUp:3,headF:1,wander:1.1,damp:.75},
  keys:{headPitch:[[4.35,.5,5.0,.8,7]],lean:[[4.2,.4,4.9,.9,4]]},other:{uEl:-84,uAz:50,fEl:-76,fAz:24,curl:30}}),
}

// Jumps for looking at the audit: the same body, once within the rules and twice outside them.
const leap=s=>make({D:3.4,both:true,wave:{f:1,count:0},pose:{turn:1.8,arc:40,uEl:52,uAz:58,fEl:74,fAz:60,shoulder:16,wrist:-8,curl:8,spread:7},loose:{shoulder:3.2,elbow:3.2,wrist:3.2,damp:.8},body:{width:.21,toeOut:10,knee:7,weight:0,weightUp:0,list:0,lean:4,leanUp:-5,chestYawUp:0,sideUp:0,headSideUp:0,headPitchUp:-6,wander:.3},point:34,...s})
export const JUMPS={
 jump:leap({label:'ジャンプ',arms:[[.45,.26,.66,.3,-.2],[.86,.3,1.12,.55,.8]],hops:[{t:1.0,height:.26,rise:-.02,slack:.1,dip:.25,land:.26,absorb:.26,settle:.75,load:.4,push:.22}]}),
 double:leap({label:'二段ジャンプ',note:'空中でもう一度跳ぶ',D:4,arms:[[.45,.26,.66,.3,-.2],[.84,.3,1.0,.3,.55],[1.16,.36,1.74,.62,1]],tuck:[[1,.24,1.26,.34,.7],[1.5,.28,1.72,.26,.42]],keys:{headPitch:[[1.2,.2,1.5,.2,-15],[1.62,.25,2.2,.5,14]]},
  hops:[{t:1.0,height:.34,rise:-.045,slack:.12,dip:.27,land:.29,absorb:.28,settle:.8,load:.4,push:.22,again:{apex:1.15,height:.34,kick:.11}}],contract:{gravity:'空中でもう一度踏み切る技'}}),
 moon:leap({label:'ふわりと跳ぶ',note:'重力を 3 割にする',D:4.4,gravity:.3,arms:[[.45,.26,.66,.3,-.2],[.86,.4,1.7,.9,.8]],hops:[{t:1.0,height:.36,rise:-.02,slack:.1,dip:.2,land:.16,absorb:.3,settle:.7,load:.34,push:.24}],contract:{gravity:'月の上のような跳び方'}}),
}
