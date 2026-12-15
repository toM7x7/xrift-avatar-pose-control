// Offline development experiment only. No user data or external network.
// node scripts/try-local-jury.mjs requires both weights already installed.
import {mkdir,writeFile} from 'node:fs/promises'
import {startLocalModels} from './serve-local-motion.mjs'
import {library} from '../service/acting-references.mjs'
import {parseScore} from '../planner/score.mjs'
import {validateRoutine,connectScenes} from '../src/authoring/routine.mjs'
import {directAndReview} from '../src/authoring/critic.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

const director='qwen2.5:0.5b',reviewer='smollm2:135m'
const examples=[
 ['優勝カップを誇らしげに掲げた。底が抜けてびっくり。','pride','shock','joy'],
 ['入場券をなくしてがっかりしたけど、再発行できてほっとした。','sad','relief','anger'],
 ['舞台の袖で緊張していたのに、拍手を浴びて大喜び。','nervous','joy','sad'],
 ['初対面の人に挨拶。名前を間違えたので深く謝罪。','greet','sorry','party'],
 ['目覚まし時計の爆音にびっくり。休日だと気づいて安心した。','shock','relief','fear'],
 ['太陽みたいな笑顔で大喜びした直後、風船がしぼむように落胆。','joy','sad','pride'],
 ['ゼリーのように揺れてから、糸が切れた人形のように脱力。','float','tired','joy'],
 ['考え込んでも答えは霧の中。次の瞬間すべてに納得。','confused','agree','anger'],
 ['忘れ物を届けてくれた人に感謝してから、駅でお別れ。','thanks','farewell','pride'],
 ['眠くてまぶたが落ちる。布団の下から猫が飛び出して仰天。','sleep','shock','thanks'],
 ['自慢の発明を披露したら、自分の靴下が飛び出して赤面。','pride','shy','joy'],
 ['抽選に当たって舞い上がった後で、景品が自分の忘れ物だと知って気まずくなった。','joy','awkward','relief']
]
// Fixed synthetic scripts. Neither model receives the answer key.
const labels='ABC'
const options=examples.flatMap(([text,a,b,c],i)=>{
 const choices=[[a,b],[b,a],[a,c]]
 if(Math.floor(i/3)%2)choices.reverse()
 return [0,1].map(round=>{
  const j=(i+round)%3
  const menu=choices.slice(j).concat(choices.slice(0,j))
  const table=menu.map(([x,y],n)=>labels[n]+' '+library[x][0]+' -> '+library[y][0]).join('\n')
  return {text,table,round,menu,gold:labels[menu.findIndex(([x,y])=>x===a&&y===b)]}
 })
})

async function pick(model,row){
 const system=model===director?
  'あなたは短い無言劇の演出家です。短文の主人公を演じます。主人公の最初の気持ちと最後の気持ちが順に合う案を一つ選択します。':
  'Review a silent performance. Choose the script that matches both the start and the ending of the Japanese story. Fix the proposed choice if wrong. Keep it if correct.'
 const content=row.text+'\n'+row.table+(model===director?'':'\nProposed choice: '+row.first)
 const result=await local.chat({model,messages:[{role:'system',content:system},{role:'user',content}],
  options:{seed:42,num_ctx:1024,num_predict:18,num_gpu:0,num_thread:2,temperature:0},
  format:{type:'object',properties:{pick:{type:'string',enum:[...labels]}},required:['pick'],additionalProperties:false}
 })
 const {pick}=JSON.parse(result.message.content)
 if(![...labels].includes(pick))throw Error('Invalid model choice')
 return pick
}

const started=Date.now()
const runs=[]
const local=await startLocalModels()
try{
 for(const model of [director,reviewer]){
  const tag=local.tags.find(t=>t.name===model)
  if(!tag)throw Error('Missing local model '+model)
  const began=Date.now()
  try{
   for(const row of options)row[model===director?'first':'final']=await pick(model,row)
  }finally{
   await local.release(model)
  }
  runs.push({model,digest:tag.digest,ms:Date.now()-began})
  console.log(model,'completed',options.length,'calls')
 }
}finally{await local.close()}
const count=f=>options.filter(f).length
const stats={trials:options.length,examples:examples.length,
 director:count(r=>r.first===r.gold),reviewed:count(r=>r.final===r.gold),
 fixed:count(r=>r.first!==r.gold&&r.final===r.gold),broken:count(r=>r.first===r.gold&&r.final!==r.gold),
 agreement:count(r=>r.first===r.final),agreedCorrect:count(r=>r.first===r.final&&r.final===r.gold),
 byPosition:Object.fromEntries(['gold','first','final'].map(k=>[k,[...labels].map(v=>count(r=>r[k]===v))])),
 ms:Date.now()-started}
const chosen=(row,k)=>row.menu[labels.indexOf(row[k])].join('-')
const pairs=options.filter(r=>!r.round).map((r,i)=>[r,options[2*i+1]])
const stable=k=>pairs.filter(([a,b])=>chosen(a,k)===chosen(b,k)).length
stats.stableDirector=stable('first')
stats.stableReviewed=stable('final')
// Only report unanimous, order-stable, reference-matching, physically
// screened scripts as candidates for later visual review. Never train here.
const candidates=[]
for(const [a,b] of pairs){
 if(![a,b].every(r=>r.first===r.gold&&r.final===r.gold))continue
 const intent=parseScore(a.menu[labels.indexOf(a.gold)].map(k=>library[k][4]).join(';'))
 validateRoutine(intent)
 const base=directAndReview(intent)
 if(base.failed||base.issues.length)continue
 connectScenes(base.clip.idle.routine)
 const {out,failed}=reviewLoop(base.clip)
 if(failed||Object.values(out.bodies).some(b=>b.verdicts.some(v=>['warn','fail'].includes(v.status))))continue
 candidates.push({text:a.text,intent})
}
const dir=new URL('../artifacts/server/',import.meta.url)
await mkdir(dir,{recursive:true})
await writeFile(new URL('local-jury.json',dir),JSON.stringify({runs,stats,options,candidates},null,2)+'\n')
console.log(JSON.stringify({stats,candidates},null,2))
