// Adapted from SprongMotion runtime v1.1.0 examples/05_wasm.mjs.
// Copyright 2026 Seger Endendijk (segerend.nl). Apache-2.0.
// Motion Note changes: checked reads and allocations, fixed duration, worker
// lifetime and per-prompt cache. See public/sprong/runtime-{LICENSE,NOTICE}.txt.
const hashes={
 'model.gguf':'68fbd311a0d7d75f60508b35254171583c85880e7e124140457b57ac84c5de9d',
 'runtime.wasm':'27f94f3ea9779a73fa2fd72fd028a49d6064cafb20ccf1266af9bf3195179676'
}
export async function checked(name,bytes){
 if(!globalThis.crypto?.subtle)throw Error('アレンジにはHTTPSまたはlocalhostが必要です')
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
 if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==hashes[name])
  throw Error('SprongMotionの配信ファイルを確認できませんでした')
 return bytes
}
export async function loadGenerator(read){
 const wasm=await checked('runtime.wasm',await read('runtime.wasm'))
 const stub=()=>0
 const {instance}=await WebAssembly.instantiate(wasm,{
  env:{emscripten_notify_memory_growth:stub},
  wasi_snapshot_preview1:{fd_close:stub,fd_write:stub,fd_read:stub,fd_seek:stub}
 })
 const sm=instance.exports
 sm._initialize()
 const memory=()=>new Uint8Array(sm.memory.buffer)
 function alloc(n){
  const p=sm.malloc(n)
  if(!p)throw Error('SprongMotionの作業メモリが不足しています')
  return p
 }
 const file=await checked('model.gguf',await read('model.gguf'))
 const model=alloc(52),motion=alloc(68),data=alloc(file.length)
 memory().set(file,data)
 sm.sm_load_model_from_memory(model,data,file.length)
 sm.free(data)
 if(!sm.sm_is_model_valid(model))throw Error('SprongMotionのモデルを読み込めませんでした')
 return (prompt,seed)=>{
  const bytes=new TextEncoder().encode(prompt+'\0')
  const ptr=alloc(bytes.length)
  memory().set(bytes,ptr)
  try{sm.sm_generate_motion(motion,model,ptr,3,seed)}
  finally{sm.free(ptr)}
  if(!sm.sm_is_motion_valid(motion))throw Error('SprongMotionで動きを作れませんでした')
  const out=sm.sm_export_motion_bvh_text(motion,100)
  sm.sm_unload_motion(motion)
  if(!out)throw Error('SprongMotionの関節を変換できませんでした')
  try{
   const heap=memory(),end=heap.indexOf(0,out)
   if(end<out||end-out>500000)throw Error('SprongMotionの出力が不正です')
   return new TextDecoder().decode(heap.subarray(out,end))
  }finally{sm.sm_free(out)}
 }
}
let ready
export function browserGenerator(){
 if(!ready)ready=loadGenerator(async name=>{
  const base=new URL(import.meta.env.BASE_URL,self.location.origin)
  const response=await fetch(new URL('sprong/'+name,base),{credentials:'omit',redirect:'error'})
  if(!response.ok)throw Error('SprongMotionのファイルを取得できませんでした')
  return new Uint8Array(await response.arrayBuffer())
 }).then(fn=>{
  const cache=new Map()
  return (prompt,seed)=>{
   const key=seed+' '+prompt
   const bvh=cache.get(key)??fn(prompt,seed)
   cache.delete(key)
   if(cache.size>=12)cache.delete(cache.keys().next().value)
   cache.set(key,bvh)
   return bvh
  }
 }).catch(e=>{ready=null;throw e})
 return ready
}
