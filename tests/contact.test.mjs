import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readRequest} from '../service/request.mjs'
import {revise,suggestions} from '../service/consultation.mjs'
import {arrange} from '../service/scene-editor.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {makeRoutine,routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bumpTeacher} from '../src/authoring/bump-teacher.mjs'
import {bumpAt} from '../src/authoring/bump-poses.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {checkBump,contactScene} from '../scripts/bump-metrics.mjs'
import {hasContact} from '../scripts/contact-check.mjs'
import {contactTakes} from '../scripts/contact-gallery.mjs'
import {bumpTakes,duckTakes} from '../scripts/bump-gallery.mjs'
import approved from '../scripts/contact-approved.json' with {type:'json'}
import bumps from '../scripts/bump-approved.json' with {type:'json'}
import ducks from '../scripts/duck-approved.json' with {type:'json'}

function roundtrip(r){
 validateRoutine(r)
 assert.equal(decodeDraft(encodeDraft(r)),describe(r))
 return r
}
const ask=s=>roundtrip(readRequest(s).intent)
const change=(r,s)=>roundtrip(revise(s,r,readRequest).intent)
const linked='右膝を上げて浮遊中におでこをぶつけて左手で押さえる'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
test('witnesses, inanimate objects and non-contact actions keep their own role',()=>{
 for(const s of ['頭を打ったのは友人で自分は無事だった','先輩の頭にタライが当たるのを目撃した',
  '仲間が跳び上がって天井に頭をぶつけるのを心配する','頭をぶつけたぬいぐるみを慰める',
  'ゴツンと音がするドアをノックする','頭の上で手を叩きながら小さくジャンプ','ジャンプの頭文字を教えて']){
  const {intent,takes=[]}=readRequest(s)
  assert.ok(![intent,...takes.map(t=>t.intent)].some(hasContact),s)
 }
 assert.equal(ask('先輩の頭にタライが当たるのを目撃した').plan,'shock-tilt')
 assert.equal(ask('仲間が跳び上がって天井に頭をぶつけるのを心配する').plan,'shock-reach.tilt')
})
test('avoidance, failed avoidance and a later tap are separate timelines',()=>{
 const miss=readRequest('空中で二回転して頭を下げて看板をくぐる')
 assert.equal(miss.intent.plan,'airspin')
 assert.equal(new Set(miss.takes.map(t=>t.intent.plan)).size,3)
 for(const {intent:r} of miss.takes){
  assert.equal(r.impact1,'avoid')
  assert.equal(r.turns1,'2')
  roundtrip(r)
 }
 for(const {intent:r} of readRequest('二段ジャンプで天井を避けて一礼').takes)
  assert.ok(r.plan.endsWith('-bow')&&r.impact1==='avoid')
 for(const s of ['ジャンプ中に額を打つのを避けきれず衝突','跳んで避けようとしたけど結局頭を打った']){
  const r=ask(s)
  assert.equal(r.impact1,'linked')
  assert.equal(r.plan,'jump-shock-bonk')
 }
 assert.equal(ask('二段跳びして、頭をぶつけかけたけどセーフだった').impact1,'avoid')
 const after=ask('ダブルジャンプのあと両足が床に着いてから頭を強打')
 assert.equal(after.plan,'boost-shock-bonk')
 assert.equal(after.impact1,undefined)
 assert.equal(ask('歩きスマホで頭を柱にゴツン').plan,'bonk')
})
test('only the relevant control is changed by editing a head pat or reordering its scenes',()=>{
 const r=ask(linked)
 assert.deepEqual([r.plan,r.hand1,r.hand3,r.impact1],['levitate-shock-bonk','right','left','linked'])
 assert.equal(routineFields(r).find(f=>f.key==='impact1').label,'ぶつかるタイミング')
 assert.deepEqual(change(r,'右手で頭を押さえる'),{...r,hand3:'right'})
 assert.ok(suggestions(r).includes('頭を下げてよける'))
 const after=change(r,'着地後に頭をぶつける')
 assert.equal(after.impact1,undefined)
 assert.deepEqual(change(after,'空中で頭をぶつける'),r)
 const duck=change(r,'頭を下げてよける')
 assert.deepEqual(duck,{motion:'routine',plan:'levitate',hand1:'right',impact1:'avoid'})
 assert.deepEqual(change(duck,'空中の障害物を外して'),{motion:'routine',plan:'levitate',hand1:'right'})
 assert.equal(change(duck,'空中で頭をぶつける').impact1,'right')
 const other=change(r,'オチは拍手喝采')
 assert.equal(other.impact1,undefined)
 assert.equal(other.hand1,'right')
 assert.equal(other.plan,'levitate-wave-curtain')
 assert.deepEqual(roundtrip(arrange(r,[0])),{motion:'routine',plan:'levitate',hand1:'right',impact1:'left'})
 const shifted=roundtrip(arrange(r,['wave',0,1,2]))
 assert.equal(shifted.impact2,'linked')
 assert.deepEqual(arrange(shifted,[1,2,3]),r)
 assert.throws(()=>validateRoutine({motion:'routine',plan:'boost',impact1:'linked'}))
 for(const invalid of [{plan:'flip',impact1:'left'},{plan:'boost',impact1:'maybe'},{plan:'lie',impact1:'avoid'}])
  assert.throws(()=>validateRoutine({motion:'routine',...invalid}))
})
test('photographed teachers still match the learning inputs and compact curves',()=>{
 const rows=[...bumpTakes,...duckTakes],audit=[...bumps,...ducks]
 assert.equal(audit.length,rows.length)
 const keys=new Set()
 const old=globalThis.__AIR_TEACHERS__
 try{
  globalThis.__AIR_TEACHERS__=true
  rows.forEach((r,i)=>{
   const k=(r.impact1==='avoid'?'duck-':'')+r.plan
   assert.deepEqual(audit[i].intent,r)
   if(keys.has(k))return
   assert.equal(hash(bakeVrma(makeRoutine(r))),audit[i].digest)
   keys.add(k)
   for(let j=1;j<480;j+=2){
    const a=bumpAt(k,j/480),b=bumpTeacher(k,j/480)
    assert.equal(a.length,26)
    for(let m=0;m<26;m++)assert.ok(Math.abs(a[m]-b[m])<.25,k+' '+m)
   }
  })
  assert.equal(keys.size,8)
 }finally{
  if(old===undefined)delete globalThis.__AIR_TEACHERS__
  else globalThis.__AIR_TEACHERS__=old
 }
})
test('the trained matching examples still describe the saved motion and its timing',async()=>{
 assert.equal(contactTakes.length,approved.length)
 for(const [i,{kind,intent}] of contactTakes.entries()){
  const {failed,clip}=perform(roundtrip(intent))
  assert.ok(!failed)
  const bytes=bakeVrma(clip)
  assert.deepEqual(approved[i],{kind,intent,digest:hash(bytes)})
  const {frames,traits}=await readAir(bytes)
  assert.ok(traits.seam<1e-6&&traits.maxStep<1400/60+.001)
  const steps=clip.idle.routine
  if(kind==='miss'||kind==='strike')checkBump(contactScene(frames,steps,0))
  if(kind==='strike'){
   assert.ok(steps[0].play&&steps.every(t=>t.play===steps[0].play))
   assert.ok(Math.abs(steps.at(-1).start+steps.at(-1).length-clip.idle.duration)<1e-6)
  }else assert.ok(steps.every(t=>!t.play))
 }
})
test('a repeated ordinary jump changes only its last flight',async()=>{
 const r={motion:'routine',plan:'jump',beats1:'3',rate1:'fast',swing1:'down',size1:'soft'}
 const a=makeRoutine(r)
 const f=await readAir(bakeVrma(a))
 for(const impact1 of ['avoid','left','right']){
  const b=makeRoutine({...r,impact1})
  const g=await readAir(bakeVrma(b))
  assert.equal(g.frames.length,f.frames.length)
  assert.equal(g.traits.intervals.length,3)
  checkBump(contactScene(g.frames,b.idle.routine,0))
  for(let k=0;k<Math.floor(f.frames.length*.5);k+=3){
   assert.ok(f.frames[k].xyz.every((p,i)=>p.distanceTo(g.frames[k].xyz[i])<.0002))
  }
 }
})
