import {pulseMoves} from '../src/authoring/pulse.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
import {impactHand} from '../src/authoring/bump-link.mjs'
import {actions,validateRoutine,routineFields} from '../src/authoring/routine.mjs'
import {aerialMoves} from '../src/authoring/aerial.mjs'
import {characterMoves} from '../src/authoring/character-actions.mjs'
import {mimeMoves} from '../src/authoring/mime.mjs'
import {reactionMoves} from '../src/authoring/reactions.mjs'

const groups=[
 ['基本',['stomp','jump','collapse','lie','dogeza','wild','dance','wave','bow','cheer','turn']],
 ['着地と片膝',['hero','kneel','balance']],
 ['出会い・移動',['highfive','jog','warp']],
 ['気持ち・時間停止',['nuance',...pulseMoves]],
 ['縄跳び・空中走り',strideMoves],
 ['撮影・操り人形・無重力',stringMoves],
 ['空中の球技と反応',['shot','spike','dunk','comet','receive']],
 ['逆立ちと無重力',['invert','gravity']],
 ['演奏',['violin','conduct']],
 ['空中',aerialMoves],
 ['反応',reactionMoves],
 ['地上の演技',mimeMoves],
 ['日常の演技',characterMoves]
]
export const palette=groups.flatMap(([,ids])=>ids)
export function arrange(intent,indices){
 const source=intent?.motion==='routine'?validateRoutine(intent):[]
 const fields=source.length?routineFields(intent):[]
 const next={motion:'routine'}
 if(!indices.length||indices.length>6)throw Error('場面は1〜6個にしてください。')
 next.plan=indices.map((id,j)=>{
  if(typeof id==='string'&&palette.includes(id))return id
  if(!Number.isInteger(id)||!source[id])throw Error('場面を確認してください。')
  // Keep the same per-scene schema as the text editor and the URL.
  for(const {key} of fields)if(key.endsWith(String(id+1))&&Object.hasOwn(intent,key)){
   next[key.slice(0,-1)+(j+1)]=intent[key]
  }
  return source[id].join('.')
 }).join('-')
 // Reordering the companion reaction should not silently switch a
 // left-handed tap to the right or leave a disconnected timing control.
 const rows=next.plan.split('-')
 for(const [i,id] of indices.entries()){
  const timing='sync'+(i+1)
  if(next[timing]&&(rows[i-1]!=='jump'||indices[i-1]!==id-1||next['impact'+i]))delete next[timing]
  const key='impact'+(i+1)
  if(next[key]==='linked'&&!['bonk','shock'].includes(rows[i+1])){
   next[key]=impactHand(intent,source,id)
  }
 }
 validateRoutine(next)
 return next
}
export function sceneEditor(root,apply){
 const buttons=document.createElement('div')
 buttons.className='body-groups'
 let current,order=[]
 const run=indices=>{
  try{apply(arrange(current,indices));message.textContent=''}
  catch(e){root.closest('details').open=true;message.textContent=e.message;message.scrollIntoView({block:'nearest'})}
 }
 function button(parent,text,click){
  const b=document.createElement('button')
  b.type='button';b.textContent=text;b.onclick=click;parent.append(b)
  return b
 }
 const message=document.createElement('small')
 message.role='status'
 root.append(buttons,message)
 const choices=groups.flatMap(([name,ids])=>{
  const section=document.createElement('div')
  section.className='body-palette'
  section.setAttribute('role','group')
  section.setAttribute('aria-label',name)
  const label=document.createElement('strong')
  label.textContent=name
  section.append(label)
  buttons.append(section)
  return ids.map(k=>button(section,actions[k],()=>run([...order,k])))
 })
 return {
  update(intent){
   current=intent
   order=intent?.motion==='routine'?validateRoutine(intent).map((_,i)=>i):[]
   for(const b of choices)b.disabled=order.length>=6
   message.textContent=order.length?order.length+' 場面　基本は3場面、全身の動作を含めると6場面まで。':'1つ選んで新しく始めます。'
  },
  tools(parent,i){
   if(order.length<2)return
   if(i)button(parent,'前へ',()=>{
    const copy=[...order]
    copy.splice(i-1,0,...copy.splice(i,1))
    run(copy)
   })
   button(parent,'外す',()=>run(order.filter(x=>x!==i)))
  }
 }
}
