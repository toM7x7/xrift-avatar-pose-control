// Perceptual landmarks measured after reloading the emitted VRMA. Unlike
// joint-limit tests this distinguishes planted mimes from flying gestures.
import assert from 'node:assert/strict'
const top=(frames,f)=>Math.max(...frames.map(f))
const bottom=(frames,f)=>Math.min(...frames.map(f))
export function mimeMeasures({plan,beats1,hand1,look1},{frames,traits}){
 const n=Number(beats1??2)
 const at=u=>frames[Math.round((frames.length-1)*u)].xyz
 const still=top(frames,f=>top([6,7,8,9],i=>f.xyz[i].distanceTo(frames[0].xyz[i])))*1000
 const {seam,maxStep,intervals}=traits
 const height=at(0)[1].y-bottom(frames,f=>f.xyz[1].y)
 const m={seam,maxStep,still,height}
 if(plan==='brace'){
  const high=hand1==='left'?2:3,low=5-high
  const guard=at(.278),hit=at(.421),push=at(.671)
  m.high=guard[high].y-guard[low].y
  m.yield=guard[high].z-hit[high].z
  m.drive=push[high].z-hit[high].z
  m.bend=guard[1].y-at(.505)[1].y
 }else if(plan==='dodge'){
  const sign=look1==='left'?1:-1
  m.swerve=sign*(at(.391)[1].x-at(0)[1].x)
  m.counter=sign*(at(.388)[1].x-at(.388)[sign===1?3:2].x)
  m.return=-sign*(at(.755)[1].x-at(0)[1].x)
 }else if(plan==='wall'){
  const length=2.32+.72*n
  const locked=frames.filter((f,i)=>{
   const t=length*i/(frames.length-1)
   return t>=.91&&t<=length-1.125
  })
  m.drift=1000*top(locked,f=>top([2,3],i=>f.xyz[i].distanceTo(locked[0].xyz[i])))
  const head=t=>at(t/length)[1].z
  m.press=Math.min(...Array.from({length:n},(_,i)=>head(1.341+.72*i)-head(.944+.72*i)))
  m.release=head(length-1.16)-head(length-.615)
 }else if(plan==='flutter'){
  const length=2.37+.88*n
  const y=(t,i=2)=>at(t/length)[i].y
  const strokes=Array.from({length:n},(_,i)=>.608+.88*i)
  m.stroke=Math.min(...strokes.flatMap(t=>[2,3].map(i=>y(t,i)-y(t+.423,i))))
  m.miss=n>1?Math.abs(y(1.51)-y(1.51,3)):null
  m.lean=y(1.073,1)-y(length-.792,1)
 }
 assert.equal(intervals.length,0,'feet left floor')
 return m
}

export function checkMime(intent,m){
 const {plan,beats1}=intent
 assert.ok(m.seam<1e-6&&m.maxStep<1400/60&&m.still<1)
 if(plan==='brace')assert.ok(m.high>.125&&m.yield>.065&&m.drive>.092&&m.bend>.072)
 if(plan==='dodge')assert.ok(m.height>.184&&m.swerve>.196&&m.counter>.49&&m.return>.008)
 if(plan==='wall')assert.ok(m.press>.052&&m.drift<.5&&m.release>.06)
 if(plan==='flutter')assert.ok(m.stroke>.30&&m.lean>.061&&(beats1==='1'||m.miss>.121))
}
