// A guard against an unsolicited jump can pass when the editor makes
// nothing. Measure the requested action independently on the same set.
// Development labels were assigned after looking at these older cases.
// This is NOT training data and it is NOT an unseen-language estimate.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {validateMotion} from '../src/authoring/motion-intent.mjs'

// ? asks for information or only excludes a motion. @ remains a miss,
// including when the director cannot yet represent the requested move.
const targets={
 ebb:[101,'? clap shutter ? ? wave ? dance airkick ? ? curtain|bow boost star invert skybeat @ ? ? bow shock ? skip receive levitate'],
 tide:[106,'? clap shutter clap bow @ ? ? ? ? airkick dance-clap|dance-balance-clap @ comfort wild keys airspin ? ? ? wave flip ? refuse clap'],
 drift:[96,'clap comfort ? ? @ shutter violin refuse airkick airkick flip skip nod @ @ ? shock bow drifter scratch comfort shutter bow dogeza ?'],
 shore:[126,'wave ? bow clap flip @ ? @ comfort dance airkick R41 bow compose ? flip refuse receive jump violin wild comfort star lie conduct'],
 quay:[102,'skip comfort clap ? jump jump violin @ balance airkick bow @ bow flip clap tilt wave|R09 levitate-airswim|airswim walk brace'],
 gulf:[125,'clap ? swing|stretch|fold|sidebend drums refuse lie guitar @ @ shock dogeza bow flip tilt airspin @ receive @ @ wild comfort skip nod wave ? bow walk spinkick clap stomp receive wave @ type jump @']
}
const unsupported=new Set(['@','keys','type','drums','guitar'])
const rows=[]
for(const [part,[start,gold]] of Object.entries(targets)){
 const src=JSON.parse(readFileSync(new URL('./air-'+part+'.json',import.meta.url)))
 const cases=src.slice(start-1),labels=gold.split(' ')
 assert.equal(labels.length,cases.length)
 for(const [i,[,text,guard]] of cases.entries()){
  assert.equal(guard,'!pulse')
  const id=part+'.'+(start+i)
  const want=labels[i]
  const result=readRequest(text),intent=result.intent
  const group=want==='?'?'noAct':unsupported.has(want)?'missingAtBaseline':'inLibrary'
  const hit=r=>want==='?'?!r:!!r&&want!=='@'&&want.split('|').includes(r.plan??r.motion)&&
   (id!=='shore.139'||r.leftArm==='up'&&r.rightArm!=='up')
  const first=hit(intent),takes=(result.takes??[]).map(t=>t.intent)
  for(const r of [intent,...takes])if(r)validateMotion(r)
  rows.push({id,group,text,want,first,any:first||takes.some(hit),intent})
 }
}
assert.equal(rows.length,156)
for(const group of ['all','inLibrary','noAct','missingAtBaseline']){
 const a=rows.filter(r=>group==='all'||r.group===group)
 console.log(group,a.length,'first',a.filter(r=>r.first).length,'any',a.filter(r=>r.any).length,
  'wrong action',a.filter(r=>!r.first&&r.intent).length,'unresolved',a.filter(r=>!r.first&&!r.intent).length)
}
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/actor-primary.json',JSON.stringify(rows,null,2)+'\n')
