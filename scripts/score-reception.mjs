// Compare outcome labels before interpretation, hit guards or staging.
// Input is just the last clause. A correctly timed fall, for example,
// still needs a separate motion check.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=process.argv[2]
const review=process.argv.includes('--fresh')?'outcome':process.argv.includes('--ambiguity')?'ambiguity':'endings'
const data=JSON.parse(readFileSync('scripts/review-'+review+'.json'))
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s、。,.?!]/g,'')
const seen=new Set(JSON.parse(readFileSync('scripts/ending-stories.json')).flatMap(r=>r.slice(1).map(norm)))
for(const [,s] of data){
 assert.ok(!seen.has(norm(s)),s)
 seen.add(norm(s))
}
assert.ok(data.every(r=>r.length===2))
const details=process.argv.includes('--details')
for(const name of [...(root&&!root.startsWith('--')?[root]:[]),'.']){
 const {rankOutcome}=await import(pathToFileURL(resolve(name,'service/air-story.mjs')))
 const labels={},failed=[]
 for(const [expected,text] of data){
  const [row,runner]=rankOutcome(text)
  const ok=row.key===expected
  const a=labels[expected]??=[0,0]
  a[0]+=Number(ok);a[1]++
  if(!ok)failed.push([text,expected,row.key,row.score.toFixed(2),runner.key,runner.score.toFixed(2)])
 }
 console.log(name,data.length-failed.length,data.length,JSON.stringify(labels))
 if(details)for(const row of failed)console.log(...row)
}
