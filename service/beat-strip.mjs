// Keep the full editable plan in the URL. Focus is a view setting only.
import {encounterMoves} from '../src/authoring/encounter.mjs'
import {nuanceRoles} from '../src/authoring/nuance.mjs'
import {actions} from '../src/authoring/routine.mjs'
export function beatStrip(root,options,onSelect){
 const list=root.querySelector('[role=group]')
 let current=1
 function update(intent){
  const parts=intent?.plan?.split('-')??[]
  const active=parts.length>1&&parts.some(id=>id==='nuance'||encounterMoves.includes(id))
  root.hidden=!active
  list.replaceChildren()
  if(!active){current=1;return}
  if(current>parts.length)current=parts.length
  const draw=()=>{
   let index=0
   for(const el of options.children){
    if(el.dataset.scene)index=Number(el.dataset.scene)
    el.hidden=!!current&&!!index&&index!==current
   }
   for(const b of list.children)b.setAttribute('aria-pressed',Number(b.dataset.index)===current)
  }
  for(const [i,id] of [...parts,''].entries()){
   const j=id?i+1:0
   const label=id==='nuance'?nuanceRoles[intent['role'+j]??'peek']:id?id.split('.').map(k=>actions[k]).join('＋'):'全場面'
   const b=document.createElement('button')
   b.type='button'
   b.dataset.index=String(j)
   if(j){
    const order=document.createElement('b')
    order.textContent=j
    b.append(order)
   }
   b.append(label)
   b.onclick=()=>{
    current=j
    draw()
    onSelect(j)
   }
   list.append(b)
  }
  draw()
 }
 return {update,get active(){return root.hidden?0:current},reset(){current=1},select(j){current=j}}
}
