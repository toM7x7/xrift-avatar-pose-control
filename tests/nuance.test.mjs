import assert from 'node:assert/strict'
import test from 'node:test'
import {makeRoutine,routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {nuanceTiming,transfer} from '../src/authoring/nuance.mjs'
import {readRequest} from '../service/request.mjs'
import {applyChanges} from '../service/controls.mjs'
import {nuanceExamples} from '../service/stage-examples.mjs'
import {nuanceGuide,reviseNuance,nuanceReplies} from '../service/nuance-controls.mjs'
import {moments} from '../service/meaning.mjs'
import {rankFeelings} from '../service/rank-feelings.mjs'
import {arrange} from '../service/scene-editor.mjs'
import {describe,encodeDraft,decodeDraft} from '../service/draft.mjs'
import {canAnimate} from '../src/authoring/sprong.mjs'
import {firstNuances,nuanceTakes} from '../scripts/nuance-gallery.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {observeStance} from '../scripts/observe-stance.mjs'

const base={motion:'routine',plan:'nuance'}
const expect=s=>{const r=readRequest(s);assert.ok(r.intent,s+' '+r.error);return r.intent}
const check=r=>{validateRoutine(r);assert.equal(decodeDraft(encodeDraft(r)),describe(r))}
test('public examples read as their displayed reaction and keep all settings on reload',()=>{
 const keys=['peek','recoil','relief','joy','shy','resolve','loss','pride','peek','recoil','loss','relief']
 for(const [i,[title,s]] of nuanceExamples.entries()){
  const r=readRequest(s)
  assert.equal(r.intent?.role1,keys[i],title+' '+JSON.stringify(r.intent))
  check(r.intent)
  for(const take of r.takes??[])check(take.intent)
  assert.ok(!r.takes||r.takes.length<=3)
 }
 for(const r of nuanceTakes){
  check(r)
  assert.equal(routineFields(r).length,6)
  assert.equal(canAnimate(r),false)
  assert.equal(moments(r).length,1)
  for(const text of nuanceReplies(r))check(reviseNuance(text,r).intent)
 }
})
test('specific commands, information, exclusions and existing motions keep priority over guesses',()=>{
 for(const [s,k] of [['ジャンプ','jump'],['波動拳','release'],['激しいダンス','wild'],['親友が元気？って手を振りながら来た','approach']]){
  assert.equal(expect(s).plan,k)
 }
 for(const [s,k] of [['おはよう','R09'],['おはようっていったと思ったら知らない人だった','A51'],['土下座','dogeza']])assert.equal(expect(s).motion,k)
 for(const s of ['びっくりの意味を教えて','私はびっくりしないで','右手を上げないで','やめて','説明して','何か適当に','足を動かさず後ずさり','安心する動きを入れずに','驚きは禁止','手を振る方法を教えて','びっくりしてからしゃがまないで','a'.repeat(400)]){
  assert.ok(!readRequest(s).intent?.plan?.includes('nuance'),s)
 }
 assert.ok(!readRequest('あれは何だろう',undefined,{lookup:()=> 'reject'}).intent)
 assert.equal(rankFeelings('！').score,0)
 assert.equal(rankFeelings('わくわく').key,rankFeelings('ワクワク').key)
})
test('a sequence is parsed as ordered independent beats; consultation touches only its addressed scene',()=>{
 const s=expect('そっと覗いてからびっくり')
 assert.deepEqual(s,{...base,plan:'nuance-nuance',role1:'peek',size1:'soft',role2:'recoil'})
 assert.deepEqual(expect('左足で一歩後ずさりしてびっくり'),{...base,role1:'recoil',signal1:'back',hand1:'left'})
 assert.deepEqual(expect('足は動かさないでびっくり'),{...base,role1:'recoil',signal1:'stay'})
 assert.deepEqual(expect('やる気→落胆→決意'),{...base,plan:'nuance-nuance-nuance',role1:'resolve',role2:'loss',role3:'resolve'})
 const a=reviseNuance('最後は余韻を長く',s).intent
 assert.deepEqual(a,{...s,hold2:'long'})
 const b=reviseNuance('最初だけ左側で',a).intent
 assert.deepEqual(b,{...a,hand1:'left'})
 const c=reviseNuance('2場面目は安心にして',b).intent
 assert.deepEqual(c,{...b,role2:'relief'})
 const d=applyChanges(c,{signal2:'forward'})
 assert.match(nuanceGuide(d,2),/右足で前へ/)
 assert.deepEqual(arrange(d,[1,0]),{motion:'routine',plan:'nuance-nuance',role2:'peek',size2:'soft',hand2:'left',hold1:'long',role1:'relief',signal1:'forward'})
 assert.equal(reviseNuance('余韻を短く',d),undefined)
 for(const r of [s,a,b,c,d])check(r)
})
test('all foot, rate, reach, hold and side combinations have continuous anchors at both takeoffs',()=>{
 let count=0
 for(const intent of firstNuances)for(const hand1 of ['left','right'])
 for(const signal1 of ['stay','forward','back'])for(const rate1 of ['slow','fast',null])
 for(const size1 of [null,'soft','strong'])for(const hold1 of [null,'short','long']){
  const {length,nuance:n}=nuanceTiming({...intent,hand1,signal1,rate1,size1,hold1},1)
  assert(n.prep<n.peak&&n.peak<n.settle&&n.settle<n.release&&n.release<length)
  for(const t of [0,length]){
   const {place,lift,heel,load}=transfer(n,t)
   assert(Math.abs(place)+Math.abs(lift)+Math.abs(heel)+Math.abs(load)<1e-7)
  }
  if(signal1!=='stay'){
   assert.equal(n.d,hand1==='left'?1:-1)
   assert.equal(Math.sign(n.stride),signal1==='forward'?1:-1)
   for(const t of [n.out,n.back]){
    const tip=transfer(n,t)
    assert(tip.load>.95)
    assert(tip.heel>0)
    assert(Math.abs(transfer(n,t-.0001).heel-tip.heel)<.05)
   }
   for(let i=0;i<=Math.round(60*length);i++){
    const f=transfer(n,i/60)
    if(f.place>1e-5&&f.place<1-1e-5)assert.ok(f.lift>.005)
    assert.ok(f.load<=1+1e-8)
   }
  }else assert.equal(n.stride,0)
  count++
 }
 assert.equal(count,1296)
})
test('the learned stance correction works on unseen combinations; handheld loops are still grounded',()=>{
 for(const [role1,signal1] of [['loss','forward'],['peek','back']]){
  const intent={...base,role1,signal1,hand1:'left',size1:'strong',rate1:'slow'}
  const run=uncorrected=>{
   const clip=makeRoutine(intent)
   const n=clip.idle.routine[0].nuance
   n.uncorrected=uncorrected
   const d=observeStance(n)
   const r=reviewLoop(clip,null,d.record)
   assert(!r.failed)
   return d.finish()
  }
  const a=run(true),b=run(false)
  assert(b.minimum>20&&b.minimum>a.minimum&&b.rms<a.rms)
  assert(b.dynamic>a.dynamic)
 }
})
