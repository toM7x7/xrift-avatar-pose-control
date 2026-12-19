// A short study of explicit endings. One request, three readings.
// Derive the recipes through the same entry point as the editor.
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import cases from './air-finish.json' with {type:'json'}
import {endShots} from './ending-gallery.mjs'

export function finishShots(){
 return cases.filter(([group])=>group==='結末').flatMap(([,s,plan])=>{
  const {intent:primary,takes}=readRequest(s)
  assert.equal(primary.plan,plan)
  assert.equal(takes.length,3)
  return takes.map(({intent})=>{
   const [first,next,last]=makeRoutine(intent).idle.routine
   if(first.air){
    const shots=endShots(intent)
    if(intent.signal1){
     const {start,duration}=first.air.segments[0]
     // Catch the crest of the gesture rather than the apex of the hip.
     const phase={pulse:.526,flail:.37}[intent.signal1]??.248
     shots.seconds[0]=+(start+duration*phase).toFixed(4)
    }
    return shots
   }
   assert.equal(first.row[0],'jump')
   const seconds=[first.length*first.peak,first.length*.77,
    next.start+next.length*(next.peak??.5),
    next.row[0]==='stagger'?next.start+.595*next.length:last.start+.15*last.length,
    last.start+last.length*(last.peak??.5)]
   return {intent,title:routineText(intent),seconds:seconds.map(t=>+t.toFixed(4)),phases:['空中','着地','反応','つなぎ','結末']}
  })
 })
}
