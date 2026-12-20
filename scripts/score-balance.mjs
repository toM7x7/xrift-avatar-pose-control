// Standalone routing test. Raw rejection scores and interpretation in
// the product are deliberately measured separately.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {readRequest} from '../service/request.mjs'
const args=process.argv.slice(2)
const base=args.find(x=>x.startsWith('--base='))?.slice(7)??'.'
const files=args.filter(x=>!x.startsWith('--'))
const {rankBalance}=await import(pathToFileURL(resolve(base,'service/balance-language.mjs')))
const model=JSON.parse(readFileSync(resolve(base,'service/balance-model.json')))
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'')
const train=JSON.parse(readFileSync('scripts/balance-stories.json')).flatMap(a=>a.slice(1))
const used=new Set(train.map(norm))
for(const file of files){
 assert.match(file,/^air-[a-z0-9-]+$/)
 const data=readFileSync('scripts/'+file+'.json')
 const rows=JSON.parse(data)
 const scores={},bad=[]
 for(const [,text,plan,mods] of rows){
  assert.ok(!used.has(norm(text)),text)
  used.add(norm(text))
  const j=plan.split('-').indexOf('balance')+1
  const exp=j?mods?.['role'+j]??'catch':'ground'
  const ranked=rankBalance(text)
  const top=ranked.find(r=>r.key!=='ground')
  const negative=ranked.find(r=>r.key==='ground')
  const pick=top.score>=.19&&negative.score-(model.margin??0)*top.score<=model.threshold?top.key:'ground'
  const r=readRequest(text).intent
  const i=r?.plan?.split('-').indexOf('balance')??-1
  const got=i>=0?r['role'+(i+1)]??'catch':'ground'
  const t=scores[exp]??={n:0,rank:0,gate:0,app:0}
  t.n++
  t.rank+=ranked[0].key===exp
  t.gate+=pick===exp
  t.app+=got===exp
  if(got!==exp||args.includes('--details')&&pick!==exp)bad.push([text,exp,ranked[0].key,pick,got].join(' '))
 }
 console.log(file,createHash('sha256').update(data).digest('hex').slice(0,15))
 console.table(scores)
 if(bad.length)console.log(bad.join('\n'))
}
