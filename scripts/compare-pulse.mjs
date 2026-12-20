import {pulseTarget} from '../src/authoring/pulse-teacher.mjs'
import {pulseAt} from '../src/authoring/pulse-poses.mjs'
import {pulseParts,signalSize} from '../src/authoring/pulse-basis.mjs'
import assert from 'node:assert/strict'
export function comparePulse(){
 const rows=[]
 let offsets=0
 // All fractions i/997 (excluding both endpoints) are different from
 // all 961 samples used for fitting and curve width selection.
 for(const name in pulseParts){
  if(name==='frozen')continue
  const error=[0,0,0]
  for(let i=0;i<=997;i++){
   const x=i/997,target=pulseTarget(name,x),guess=pulseAt(name,x)
   assert.equal(guess.length,signalSize)
   if(!i||i===997){
    assert.ok(guess.every(v=>v===0))
    continue
   }
   offsets++
   guess.forEach((v,j)=>{
    const col=[6,7,8].includes(j)?0:[17,20,27,30,36,41].includes(j)?2:1
    const deviation=Math.abs(v-target[j])*(col===0?1000:1)
    error[col]=Math.max(error[col],deviation)
   })
  }
  rows.push([name,...error])
 }
 const max=[1,2,3].map(k=>Math.max(...rows.map(row=>row[k])))
 return {offsets,rows,max}
}
