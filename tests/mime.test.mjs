import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeRoutine,routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {mimeMoves} from '../src/authoring/mime.mjs'
import {mimeAt} from '../src/authoring/mime-poses.mjs'
import {mimeTeacher} from '../src/authoring/mime-teacher.mjs'
import {mimeMeasures,checkMime} from '../scripts/mime-metrics.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {arrange,palette} from '../service/scene-editor.mjs'

test('each ground performance has only relevant controls, preserved by the editor',()=>{
 for(const id of mimeMoves)assert.ok(palette.includes(id))
 const intent={motion:'routine',plan:'brace-dodge-wall-flutter',hand1:'left',look2:'left',beats3:'1',beats4:'3'}
 assert.deepEqual(routineFields(intent).map(f=>f.key),['rate1','size1','hand1','rate2','size2','look2','rate3','size3','beats3','rate4','size4','beats4'])
 assert.deepEqual(arrange(intent,[3,0,2,1]),{motion:'routine',plan:'flutter-brace-wall-dodge',beats1:'3',hand2:'left',beats3:'1',look4:'left'})
 for(const invalid of [{hand2:'left'},{hand1:'both'},{beats4:'0'},{beats1:'3'},{look1:'right'},{plan:'wall.wave'}])
  assert.throws(()=>validateRoutine({...intent,...invalid}))
})

test('the learned curves reproduce unseen phases of all eight physical teachers',()=>{
 for(const id of mimeMoves)for(const n of ['brace','dodge'].includes(id)?[2]:[1,2,3]){
  const key=id+n
  for(let i=0;i<=960;i++){
   const u=i/960
   const emitted=mimeAt(key,u)
   const original=mimeTeacher(id,n,u)
   assert.equal(emitted.length,29)
   emitted.forEach((v,j)=>{
    const tol=j<3?.36:[16,17,18,24,25,26].includes(j)?.002:j===28?.003:.22
    assert.ok(Math.abs(v-original[j])<tol,key+' '+i+' '+j)
   })
  }
 }
})

test('the final VRMA keeps both feet planted and hits each physical landmark',async()=>{
 for(const plan of mimeMoves){
  const intent={motion:'routine',plan}
  const clip=makeRoutine(intent)
  const motion=await readAir(bakeVrma(clip))
  checkMime(intent,mimeMeasures(intent,motion))
 }
})

test('joining a duck and a forceful shield with a jump does not snap to a different stance',()=>{
 const intent={motion:'routine',plan:'dodge-brace-boost-curtain',size1:'strong',rate1:'fast',hand2:'left'}
 const {out}=reviewLoop(makeRoutine(intent))
 for(const body of Object.values(out.bodies)){
  assert.deepEqual(body.verdicts.filter(v=>['warn','fail'].includes(v.status)),[])
 }
})
