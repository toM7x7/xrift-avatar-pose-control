import {planText} from './plan.mjs'
import {reserve} from './score.mjs'
import {DurableObject} from 'cloudflare:workers'

export class Budget extends DurableObject{
 async take(){
  return this.ctx.storage.transaction(async tx=>{
   const prev=await tx.get('daily')
   const next=reserve(prev,Date.now())
   if(!next)return {ok:false,reason:prev.count>=25?'quota':'cooldown'}
   await tx.put('daily',next)
   return {ok:true}
  })
 }
}
const origin='https://tom7x7.github.io'
export default {
 async fetch(req,env){
  const json=(body,status=200)=>Response.json(body,{status,headers:{
   'access-control-allow-origin':origin,'access-control-allow-methods':'POST',
   'access-control-allow-headers':'content-type','cache-control':'no-store'
  }})
  if(new URL(req.url).pathname!=='/plan'||req.headers.get('origin')!==origin)return json({},403)
  if(req.method==='OPTIONS')return json({})
  if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||!req.headers.has('content-length')||Number(req.headers.get('content-length'))>800)return json({},400)
  const text=(await req.json().catch(()=>null))?.text
  if(typeof text!=='string'||!text.trim()||text.length>80||/[\x00-\x08]/.test(text))return json({},400)
  try{
   const [status,body]=await planText(text,env)
   return json(body,status)
  }catch{return json({},503)}
 }
}
