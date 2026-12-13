const words={
 驚き:'惊讶 惊 吃惊 震惊 意外',疑い:'疑惑 怀疑 不可思议',落胆:'伤心 难过 失落 沮丧 失望 悲伤',
 共感:'理解 同情 共鸣',納得:'满意 理解 安心',困惑:'困惑 迷茫 不知所措 焦急',
 照れ:'害羞 不好意思 羞 脸红 羞涩',喜び:'开心 高兴 快乐 幸福 喜悦',悔しさ:'懊恼 后悔 遗憾 挫败',
 期待:'期待 兴奋 激动 迫不及待',応援:'鼓舞 支持 振奋',脱力:'疲惫 累 疲劳 疲倦 疲 无力',
 怖がる:'害怕 恐惧 惊恐 恐慌',怒り:'生气 愤怒 气愤 不满',歓迎:'欢迎 亲切 热情',
 感謝:'感激 感谢 感动 温暖',自慢:'自豪 骄傲 得意',緊張:'紧张 焦虑 不安 担心',
 見間違い:'尴尬 惭愧',眠気:'困 困倦 想睡'
}
// Loaded only after the user requests local inference. No prompt is part
// of any fetch. Compare first-token scores of emotion words. The Chinese
// vocabulary is internal. Inputs and displayed suggestions stay Japanese.
import runtime from '../node_modules/@huggingface/transformers/dist/transformers.min.js?url'
import wasm from '../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url'
import mjs from '../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs?url'
const repo='onnx-community/Qwen2.5-0.5B-Instruct'
const revision='22942cb7d7ba4cc81bb4673549ca4d4614469b5e'
let tokenizer,model,baseline
async function load(){
 const {AutoTokenizer,AutoModelForCausalLM,env}=await import(/* @vite-ignore */runtime)
 env.allowLocalModels=false
 env.useBrowserCache=true
 env.backends.onnx.wasm.numThreads=1
 env.backends.onnx.wasm.wasmPaths={wasm:new URL(wasm,self.location.href).href,mjs:new URL(mjs,self.location.href).href}
 tokenizer=await AutoTokenizer.from_pretrained(repo,{revision})
 let last=-1
 model=await AutoModelForCausalLM.from_pretrained(repo,{revision,device:'wasm',dtype:'int8',
  progress_callback:event=>{
   if(event.status!=='progress'||!event.file.endsWith('.onnx'))return
   const percent=Math.min(100,Math.floor(100*event.loaded/512096557))
   if(percent>last){last=percent;postMessage({percent})}
  }})
 postMessage({ready:true})
}
self.onmessage=async({data})=>{
 try{
  if(!model)await load()
  if(!data.text)return
  async function scoresFor(text){
  const input=tokenizer.apply_chat_template([
   {role:'system',content:'根据日语描述的情境判断说话人的感受。用中文描述情绪。'},
   {role:'user',content:text}
  ],{add_generation_prompt:true,tokenize:false})+'我感到非常'
  const batch=tokenizer(input,{add_special_tokens:false})
  let scores
  const collect=(_,logits)=>{
   scores=data.roles.map((role,i)=>{
    const tokens=words[role].split(' ').map(word=>tokenizer.encode(word,{add_special_tokens:false})).filter(ids=>ids.length>0)
    const score=Math.max(...tokens.map(ids=>logits.data[ids[0]]))
    return {i,score}
   })
   return logits
  }
  await model.generate({...batch,max_new_tokens:1,do_sample:false,logits_processor:[collect]})
  if(!scores)throw Error('No candidate')
  return scores
  }
  // Remove part of the model's response bias using a neutral reference.
  baseline??=await scoresFor('今日は一日が終わった。')
  const scores=await scoresFor(data.text)
  const indices=scores.map(({i,score})=>({i,score:score-.7*baseline[i].score}))
   .filter(x=>Number.isFinite(x.score)).sort((a,b)=>b.score-a.score).slice(0,20).map(x=>x.i)
  postMessage({indices})
 }catch(e){console.error(e.message);postMessage({error:true})}
}
