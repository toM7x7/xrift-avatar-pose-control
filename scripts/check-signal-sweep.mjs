// Join only matching, complete sweeps. Verify every requested control
// combination exactly once, no skipped gestures or repeated VRMAs.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {signalCases} from './aerial-gallery.mjs'

const parts=Number(process.argv[2]??1)
assert.ok(Number.isInteger(parts)&&parts>0&&parts<=128)
const folder='artifacts/air/fitted-signal-all/'
const data=[]
for(let p=0;p<parts;p++){
 const suffix=parts===1?'':'-'+(p+1)+'-of-'+parts
 const rows=JSON.parse(read(folder+'metrics'+suffix+'.json'))
 for(const [i,r] of rows.entries())data[i*parts+p]=r
}
const cases=[...signalCases()]
assert.equal(data.length,cases.length)
for(const [i,intent] of cases.entries()){
 const row=data[i]
 assert.deepEqual(row.intent,intent)
 assert.deepEqual(row.issues,[])
 assert.ok(row.gesture)
}
assert.equal(new Set(data.map(r=>r.digest)).size,cases.length)
const high=k=>Math.max(...data.map(r=>r[k]))
const min=k=>Math.min(...data.flatMap(r=>[r.gesture,r.gesture.right,r.gesture.left].map(v=>v?.[k]).filter(Number.isFinite)))
console.log('Distinct VRMA',data.length,'maximum',
 Object.fromEntries(['speed','slide','floor','maxStep','seam'].map(k=>[k,high(k)])))
console.log('Minimum (mm)',Object.fromEntries(['extension','recovery','recoil','alternation','lean','wave','clearance','near','gap','stagger','absorb','restore','sweep','lift','depth','dip','fold','leanForward','profile'].map(k=>[k,Math.round(min(k)*1000)])))
