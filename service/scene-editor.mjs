import {actions,validateRoutine} from '../src/authoring/routine.mjs'

export const palette=['stomp','jump','collapse','lie','dogeza','wild','wave','bow','cheer','turn']
export function arrange(intent,indices){
 const source=intent?.motion==='routine'?validateRoutine(intent):[]
 const next={motion:'routine'}
 if(!indices.length||indices.length>6)throw Error('場面は1〜6個にしてください。')
 next.plan=indices.map((id,j)=>{
  if(typeof id==='string'&&palette.includes(id))return id
  if(!Number.isInteger(id)||!source[id])throw Error('場面を確認してください。')
  for(const field of ['rate','size','beats','hand','look','role','hold','recoil','landing','swing']){
   const value=intent[field+(id+1)]
   if(value)next[field+(j+1)]=value
  }
  return source[id].join('.')
 }).join('-')
 validateRoutine(next)
 return next
}
export function sceneEditor(root,apply){
 const buttons=document.createElement('div')
 buttons.className='body-palette'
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
 const choices=palette.map(k=>button(buttons,actions[k],()=>run([...order,k])))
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
