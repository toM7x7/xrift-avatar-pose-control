// Pipe stdout to a JSON file and pass it to review-imagination.mjs.
// Optional arguments are JSON reports from the three independent text audits.
import {readFileSync} from 'node:fs'
import {readRequest} from '../service/request.mjs'
import {revise} from '../service/consultation.mjs'
import {resolveBeat} from '../service/imagination.mjs'
import {library} from '../service/acting-references.mjs'
import {parseScore} from '../planner/score.mjs'

const out=Object.values(library).flatMap(([, ...scores])=>scores.map(parseScore))
for(const score of ['open proud sway 2','open shock','scratch turn','turn dip 1','nod dip 2',
 'cheer dance 2','open tilt sway 2','open sway 2','cheer wild 2','wave proud sway 2 both','cheer jump 1']){
 for(const style of ['',' slow soft',' fast strong'])out.push(parseScore(score+style))
}
const {takes}=readRequest('なんかムカつく感じの喜び方を作って')
for(const {intent} of takes){
 out.push(intent)
 for(const rate of ['slow','fast',null]){
  const t={...intent}
  t.plan.split('-').forEach((_,i)=>{
   const j=i+1
   if(rate){
    t['rate'+j]=rate
    t['size'+j]=rate==='slow'?'soft':'strong'
   }else{
    delete t['rate'+j]
    delete t['size'+j]
   }
  })
  out.push(t)
 }
}
let edited=takes[0].intent
for(const phrase of ['最後は照れ隠しに','最後を削除','最初に驚きを追加','最後の間を長く']){
 edited=revise(phrase,edited,resolveBeat).intent
 if(!edited)throw Error(phrase)
 out.push(edited)
}
for(const text of ['勇気を出して告白したら振られた','パーティーが終わって燃え尽きた','みんなが来てくれてありがとう','勝ったと思ったら負けてた']){
 const {intent}=readRequest(text)
 if(intent?.motion==='routine')out.push(intent)
}
for(const file of process.argv.slice(2)){
 const report=JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
 for(const row of report.rows)if(row.intent?.motion==='routine')out.push(row.intent)
}
console.log(JSON.stringify(out))
