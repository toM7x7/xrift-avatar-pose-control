// Offline preparation only. Keep the checkpoint and BVH parser out of the website.
import {readFileSync,writeFileSync} from 'node:fs'
import {loadGenerator} from '../service/sprong-runtime.mjs'
import {chooseTrack,cueFor,seeds} from '../src/authoring/sprong.mjs'
import {actions} from '../src/authoring/routine.mjs'

const gen=await loadGenerator(name=>readFileSync(new URL('../service/public/sprong/'+name,import.meta.url)))
const data={}
for(const id of Object.keys(actions)){
 const prompt=cueFor({row:[id]})
 if(!prompt)continue
 const variants={}
 for(const seed of seeds){
  let take
  for(let attempt=0;attempt<3&&!take;attempt++){
   try{take=chooseTrack(gen,prompt,seed+300*attempt)}
   catch(e){if(!e.message.includes('姿勢が不安定')||attempt===2)throw e}
  }
  const vals=take.flow.flat()
  const bytes=Buffer.alloc(vals.length*2)
  for(const [i,x] of vals.entries())bytes.writeInt16LE(Math.round(32*x),i*2)
  variants[seed]=[take.seed,bytes.toString('base64')]
 }
 data[id]=variants
 console.log(id,...Object.values(variants).map(([n])=>n))
}
const body=JSON.stringify(data)
writeFileSync(new URL('../src/authoring/gesture-bank.json',import.meta.url),body+'\n')
console.log(body.length,'bytes')
