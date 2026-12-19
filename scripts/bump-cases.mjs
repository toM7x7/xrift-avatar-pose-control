// Deterministic coverage. The quick grid exercises every pair of choices,
// in addition to the full gallery. --all enumerates the Cartesian product.
import {routineFields} from '../src/authoring/routine.mjs'
import {overheadMoves} from '../src/authoring/bump.mjs'
import {bumpTakes,duckTakes} from './bump-gallery.mjs'
function* vary(intent,duck,fields=routineFields(intent)){
 if(!fields.length){yield intent;return}
 const [{key,options,defaultValue},...tail]=fields
 for(const {value} of options){
  if(key==='impact1'&&(!value||duck!==(value==='avoid')))continue
  yield* vary(defaultValue===value?intent:{...intent,[key]:value},duck,tail)
 }
}
export function bumpCases(all=false,duck=false){
 if(!all)return duck?duckTakes:bumpTakes
 return ['jump',...overheadMoves].flatMap(plan=>[...vary({motion:'routine',plan},duck)])
}
export function bumpGrid(duck=false){
 const grid=[]
 for(const plan of ['jump',...overheadMoves]){
  const fields=routineFields({plan}),base={motion:'routine',plan}
  function pairs(row){
   const ids=fields.map(({key,defaultValue})=>key+'='+String(row[key]??defaultValue))
   return ids.flatMap((id,j)=>ids.slice(j+1).map(t=>id+'/'+t))
  }
  const options=[...vary(base,duck)].map(row=>[row,pairs(row)])
  const pool=new Set(options.flatMap(([,keys])=>keys))
  function add(row,keys=pairs(row)){
   for(const key of keys)pool.delete(key)
   grid.push(row)
  }
  for(const row of duck?duckTakes:bumpTakes)if(row.plan===plan)add(row)
  // Worst combination for the velocities near the head tap and for
  // toe clearance. Both arms and both directions need separate tests.
  for(const [row,keys] of options){
   if(row.rate1!=='fast'||row.size1!=='soft'||row.landing1||row.hold1&&row.hold1!=='short')continue
   if(plan==='levitate'&&(row.hold1!=='short'||!row.spin1?.endsWith('2')))continue
   add(row,keys)
  }
  while(pool.size){
   let best=0,candidate
   for(const item of options){
    let n=0
    for(const key of item[1])if(pool.has(key))n++
    if(n>best){best=n;candidate=item}
   }
   if(!candidate)throw Error('uncovered control pair')
   add(...candidate)
  }
 }
 const key=r=>JSON.stringify(Object.entries(r).sort())
 return [...new Map(grid.map(row=>[key(row),row])).values()]
}
