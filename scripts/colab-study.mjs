// Generate the public snapshot for the comparison notebook. No user files.
import {readFileSync} from 'node:fs'
import {examples} from '../service/examples.mjs'
import {createLearner} from '../service/learner.mjs'
import {readRequest} from '../service/request.mjs'

const book=JSON.parse(readFileSync(new URL('../docs/plans/ttm-colab-pilot.ipynb',import.meta.url),'utf8'))
const old=book.cells.find(c=>c.id==='rows').source.slice(1,-1)
 .map(line=>JSON.parse(line.trim().replace(/,$/,''))).filter(([group])=>group!=='train')
const fresh={
 standing:['話すときの楽な立ち姿で','すっと背を伸ばして待機','そのまま立って少し休もう','いつもの立ち方に戻って'],
 crouch:['膝を曲げたままそこで待って','しゃがんだまま友達の話を聞きたい','かがんでちょっと待ってて','小さくなってその場でじっとして'],
 walk:['かがんで一歩一歩進む','腰を落とした姿勢で前に行きたい','そろっと姿勢を低くして歩いて','こそこそと中腰で前進する'],
 bounce:['スクワットを繰り返したい','膝を何度か曲げて伸ばして','腰を2回上下してみて','ぴょこっとしゃがんで立ち上がって'],
 reject:['腰に手を当てて笑いたい','こっちを向いて待つ','立ったまま拍手して','普通に歩きながらしゃべる','腰を軽く横に振って','足踏みしてほしい','両手を頭の上で合わせる','片膝になって花を摘む']
}
const rows=[...old]
for(const [gold,phrases] of Object.entries(fresh)){
 for(const q of phrases)rows.push([gold==='reject'?'other':'new',gold,q])
}
const model=createLearner()
const evaluation=rows.map(([group,gold,text])=>{
 const result=readRequest(text,undefined,model)
 const current=result.intent?.motion??'reject'
 // Replay each candidate through the actual UI adapter. Empty rest means the
 // model was never called (the grammar or a guard made the decision).
 let rest=''
 const allowed=Object.keys(examples).filter(motion=>{
  // A known label overrides the motion, leaving the Web model's settings
  // in place. Capture the second lookup (the phrase without modifiers).
  let calls=0
  const probe={lookup:q=>{
   if(++calls===1)return undefined
   rest=q
   return motion
  }}
  return readRequest(text,undefined,probe).intent?.motion===motion
 })
 return [group,gold,text,current,rest,allowed]
})
console.log(JSON.stringify({examples,evaluation}))
