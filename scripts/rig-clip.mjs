// Bind, verify the optional VRMA round trip, then restore the source.
// A numerical change caused by retargeting is allowed only in the copy.
import assert from 'node:assert/strict'
import {createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {fitBody} from '../service/planted-fit.mjs'

export async function bindVerified(vrm,unpack,bytes,intent,fitOn,profile=null){
 const animation=(await unpack(bytes)).userData.vrmAnimations[0]
 const clip=createVRMAnimationClip(animation,vrm)
 const saved=Uint8Array.from(bytes)
 const original=clip.tracks.map(t=>t.values.slice())
 const fit=fitOn&&fitBody(vrm,profile,clip,intent,bytes)
 if(fit){
  fit.apply(true)
  const verify=createVRMAnimationClip((await unpack(fit.bytes)).userData.vrmAnimations[0],vrm)
  assert.equal(verify.tracks.length,clip.tracks.length)
  for(const [j,t] of verify.tracks.entries()){
   const expected=clip.tracks[j]
   assert.equal(t.name,expected.name)
   assert.deepEqual(t.times,expected.times)
   assert.equal(t.values.length,expected.values.length)
   // +0 and -0 represent the same rotation. No tolerance for nonzero differences.
   assert.ok(t.values.every((v,k)=>v===expected.values[k]),t.name)
  }
  assert.ok(Buffer.from(bytes).equals(saved))
 }
 let step=0
 for(const t of clip.tracks){
  if(!t.name.endsWith('.quaternion'))continue
  for(let j=4;j<t.values.length;j+=4){
   const a=t.values
   const cross=a[j]*a[j-4]+a[j+1]*a[j-3]+a[j+2]*a[j-2]+a[j+3]*a[j-1]
   step=Math.max(step,Math.acos(Math.min(1,cross))*360/Math.PI)
  }
 }
 assert.ok(step<=1400/60+.001)
 function restore(){
  if(fit){fit.apply(false);clip.tracks.forEach((t,j)=>assert.deepEqual(t.values,original[j]))}
 }
 return {clip,fit,step,restore}
}
