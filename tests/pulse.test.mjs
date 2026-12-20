import {pulseFocus} from '../src/authoring/pulse-mark.mjs'
import {pulseMarks} from '../scripts/pulse-gallery.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {readRequest} from '../service/request.mjs'
import {pulseExamples} from '../service/stage-examples.mjs'
import {revise,suggestions} from '../service/consultation.mjs'
import {pulseGuide,revisePulse} from '../service/pulse-controls.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {makeRoutine,routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {pulseTakes,openingTakes} from '../scripts/pulse-gallery.mjs'
import {pulseScenes} from '../scripts/pulse-scenes.mjs'
import {pulseStory} from '../scripts/pulse-expected.mjs'
import {connecting,pulseParts,signalSize} from '../src/authoring/pulse-basis.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {comparePulse} from '../scripts/compare-pulse.mjs'
import {checkPulse,pulseMeasures} from '../scripts/pulse-metrics.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {pulseFeatures} from '../service/pulse-features.mjs'
import {episodeFeatures} from '../service/episode-features.mjs'
import reader from '../service/pulse-model.json' with {type:'json'}
import event from '../service/episode-model.json' with {type:'json'}
import stories from '../scripts/pulse-stories.json' with {type:'json'}
import episodes from '../scripts/episode-stories.json' with {type:'json'}

const take=(plan,opts)=>({motion:'routine',plan,...opts})
const fields=r=>adjustmentFields(r).map(f=>f.key).sort()
const shown=text=>readRequest(text).intent

test('two independently trained readers agree with the shipped feature definitions',()=>{
 for(const [data,model,encode] of [[stories,reader,pulseFeatures],[episodes,event,episodeFeatures]]){
  assert.notEqual(data.length,0)
  assert.equal(model.labels.at(-1),'ground')
  const seen=new Set()
  for(const [key,...texts] of data){
   assert.ok(model.labels.includes(key))
   assert.equal(texts.length,4)
   for(const t of texts){
    const word=t.normalize('NFKC').toLowerCase().trim()
    assert.ok(!seen.has(word),t)
    seen.add(word)
    const signals=encode(word)
    assert.equal(signals.length,model.detail.length)
    assert.ok(signals.every(Number.isFinite))
   }
  }
 }
})

test('examples turn into their stated action, limb, landing and aftermath',()=>{
 const rows=[take('pulse'),take('pulse',{role1:'wilt'}),take('pulse',{role1:'hasty'}),
  take('pulse',{role1:'rescue'}),take('pulse',{role1:'swing'}),take('pulse',{role1:'dip'}),
  take('pulse',{role1:'hasty',signal1:'stay'}),take('lag',{role1:'paused'}),
  take('lag',{hand1:'left'}),take('lag',{role1:'retry'}),
  take('lag',{role1:'paused',landing1:'glitch',spin1:'right1'}),take('lag-dogeza',{role1:'paused'})]
 assert.equal(pulseExamples.length,rows.length)
 pulseExamples.forEach(([,text],i)=>{
  const {intent,takes}=readRequest(text)
  assert.deepEqual(intent,rows[i],text)
  assert.equal(new Set(takes.map(t=>pulseStory(t.intent))).size,3,text)
  assert.deepEqual(takes[0].intent,intent)
 })
})

test('respect the actor, named skill, contact, negation and verb object',()=>{
 assert.deepEqual(shown('靴の裏は床から離さずに喜びを爆発させて'),take('pulse',{signal1:'stay'}))
 assert.deepEqual(shown('時間が凍結してから地面に戻るジャンプ'),take('lag',{role1:'paused'}))
 assert.deepEqual(shown('ジャンプの途中で固まって手首から力が抜けた'),take('lag'))
 assert.deepEqual(shown('泣きそうになってるときにチャンス！と思ったら勘違い'),take('pulse',{role1:'dip'}))
 assert.deepEqual(shown('お給料入ったぁ！…税金高っ…でも臨時手当もあった！'),take('pulse',{role1:'swing'}))
 assert.deepEqual(shown('地団駄→負けたと思ったら勝ってた→激しいダンス'),take('stomp-pulse-wild',{role2:'rescue'}))
 assert.deepEqual(shown('一回跳んだら見事に新記録が確定')?.plan,'jump-proud-cheer')
 assert.equal(shown('ジャンプだけ、着地したら止めないように')?.plan,'jump')
 for(const text of ['喜びと悲しみを英訳できる？','空中停止の演技を見ていた僕がびっくりする','喜びは禁止、頭を下げるだけでお礼をして','当選結果を待ちつつスマホをのぞき込む','飛び上がったら停止せずに空中で前蹴り']){
  const {intent,takes=[]}=readRequest(text)
  for(const a of [intent,...takes.map(t=>t.intent)])assert.doesNotMatch(a?.plan??'',/(?:^|-)(?:lag|pulse)(?:$|-)/,text)
 }
})

test('the user can change a story before the last beat while preserving an explicit ending',()=>{
 const swing=readRequest('感情がジェットコースター')
 assert.deepEqual(swing.takes.map(t=>[t.intent.plan,t.intent.role1]),[['pulse','swing'],['pulse','dip'],['pulse-collapse','swing']])
 for(const text of ['最後にもう一度喜ぶ感情のジェットコースター','空中でフリーズ、着地したら手を振る']){
  const {intent,takes}=readRequest(text)
  assert.equal(takes.length,3)
  assert.equal(new Set(takes.map(t=>pulseStory(t.intent))).size,3)
  for(const {intent:r} of takes){
   const ids=r.plan.split('-')
   assert.equal(ids.at(-1),intent.plan)
   assert.equal(r['role'+ids.length],intent.role1)
   assert.equal(r['landing'+ids.length],intent.landing1)
  }
 }
})

test('changing a constraint clears only settings that cannot be used',()=>{
 const input=take('pulse-lag',{role1:'swing',spin1:'left1',hand1:'left',size1:'strong',spin2:'right1',hand2:'left',landing2:'glitch'})
 const ground=applyChanges(input,{signal1:'stay'})
 assert.deepEqual(ground,take('pulse-lag',{role1:'swing',hand1:'left',signal1:'stay',spin2:'right1',hand2:'left',landing2:'glitch'}))
 const drop=applyChanges(ground,{role1:'wilt'})
 assert.deepEqual(drop,take('pulse-lag',{role1:'wilt',spin2:'right1',hand2:'left',landing2:'glitch'}))
 assert.deepEqual(fields(take('pulse',{role1:'wilt'})),['hold1','rate1','role1'])
 assert.deepEqual(fields(take('lag')),['hand1','hold1','landing1','rate1','role1','size1','spin1'])
 assert.deepEqual(fields(take('pulse',{signal1:'stay'})),['hand1','hold1','rate1','role1','signal1'])
 const role=adjustmentFields(ground).find(f=>f.key==='role1')
 assert.ok(!role.options.some(o=>o.label.includes('跳んで')))
 assert.throws(()=>validateRoutine({...ground,spin1:'left1'}))
 assert.ok(revisePulse('1場面目を左回転にして',ground)?.error)
 assert.deepEqual(revise('2場面目を巻き戻して',ground).intent,{...ground,role2:'retry'})
 assert.deepEqual(revise('2場面目を着地したらしょんぼり',drop).intent,{...drop,landing2:'wilt'})
 assert.ok(revisePulse('時間を巻き戻して',take('lag-lag'))?.error)
})

test('94 takes have distinct summaries, round-trip links and three meaningful consultation edits',()=>{
 const rows=[...pulseTakes,...pulseScenes]
 assert.equal(rows.length,94)
 assert.equal(new Set(rows.map(routineText)).size,94)
 for(const src of rows){
  assert.match(pulseGuide(src),/ます|です/)
  assert.equal(decodeDraft(encodeDraft(src)),describe(src))
  const revised=new Set()
  for(const text of suggestions(src)){
   const reply=revise(text,src)
   assert.ok(reply?.intent,text+' '+reply?.error)
   validateRoutine(reply.intent)
   const label=routineText(reply.intent)
   assert.notEqual(label,routineText(src),text)
   revised.add(label)
  }
  assert.equal(revised.size,3,routineText(src))
 }
})

test('the frozen hand is still and fitted strokes stay close between teaching samples',()=>{
 assert.equal(Object.keys(pulseParts).length,13)
 assert.equal(signalSize,42)
 for(const x of [0,.1,.35,.56,.9,1]){
  // Frozen is a constraint, with no learned residual.
  const sample=connecting('frozen',x)
  assert.equal(sample.length,42)
  assert.deepEqual(sample,connecting('frozen',0))
 }
 const {offsets,max}=comparePulse()
 assert.equal(offsets,11952)
 assert.ok(max[0]<=.36&&max[1]<=.22&&max[2]<=.002,JSON.stringify(max))
})

test('reopen the VRMA and check the takeoff, expression, return and landing',async()=>{
 for(const intent of [...openingTakes,
  take('pulse',{role1:'swing',signal1:'stay',hand1:'left'}),
  take('pulse',{role1:'dip',hand1:'left',size1:'soft',spin1:'right1',rate1:'slow'}),
  take('lag',{role1:'retry',spin1:'left1',rate1:'fast',hold1:'long',landing1:'glitch'}),
  take('pulse-lag',{role1:'wilt',hand2:'left',spin2:'right1'}),
  shown('靴の裏は床から離さずに喜びを爆発させて'),
  shown('嬉しくなって落ち込んで、大喜びで締めくくる。地面でお願い')]){
  const clip=makeRoutine(intent)
  const motion=await readAir(bakeVrma(clip),{gestures:true,balance:true,music:true})
  for(const step of clip.idle.routine){
   const m=pulseMeasures(motion.frames,step)
   checkPulse(motion,step,m)
   if(step.pulse.grounded)assert.equal(m.jumps.length,0)
  }
 }
})

test('the still frame shows the distinctive moment and leaves the flight clock alone',()=>{
 const what={thrill:'歓喜',rescue:'歓喜',swing:'歓喜',hasty:'手が落ちる',dip:'肩が落ちる',
  wilt:'うなだれる',paused:'止まる',thaw:'手が垂れる',retry:'巻き戻る'}
 for(const row of [...pulseTakes,...pulseScenes]){
  for(const step of makeRoutine(row).idle.routine)if(step.pulse){
   const focus=pulseFocus(step),tag=what[step.pulse.key]
   assert.equal(pulseMarks(step).filter(([,label])=>label===tag).at(-1)[0],focus)
   if(step.air?.segments[0]?.resume){
    const {peak,resume}=step.air.segments[0]
    assert.ok(focus>step.start+peak&&focus<step.start+resume)
   }
  }
 }
})

test('do not mistake a timing cue, a negated loss or a floor constraint for a new event',()=>{
 const t=shown('倒立から飛んだ直後に固まって足で着地してから解凍する')
 assert.equal(t.plan,'gravity')
 assert.equal(t.role1,'freeze')
 assert.deepEqual(shown('負けなしで予選通過！嬉しすぎて飛び上がっちゃう'),take('pulse'))
 assert.deepEqual(shown('絶好調から奈落へ、足は地面につけておく'),take('pulse',{role1:'hasty',signal1:'stay'}))
 assert.deepEqual(shown('大喜びで跳ぶ。下に響くからジャンプなしで')?.signal1,'stay')
 assert.equal(shown('ジャンプは普通で。巻き戻したり停止したりしない')?.plan,'jump')
 assert.deepEqual(shown('腕時計のとこだけ時間停止が解ける空中技'),take('lag'))
 assert.deepEqual(shown('大逆転で喜んだあと、勢い余って土下座'),take('pulse-dogeza',{role1:'rescue'}))
})

test('a short reaction or an already directed story can retain its longer reading',()=>{
 for(const [text,id,role] of [['うれしい！','R31',undefined],['がっかり','R34','wilt']]){
  const r=readRequest(text)
  assert.equal(r.intent.motion,id)
  assert.deepEqual(r.takes[r.selected].intent,r.intent)
  const longer=r.takes.find(t=>t.intent.plan==='pulse')
  assert.ok(longer?.note)
  assert.equal(longer.intent.role1,role)
  assert.equal(decodeDraft(encodeDraft(longer.intent)),describe(longer.intent))
 }
 assert.equal(shown('雲の上から旧友にやっほー').plan,'levitate')
 assert.equal(shown('手を振る途中でフリーズさせたい').motion,'R51')
 assert.equal(shown('手を振る途中でフリーズさせたい').plan,undefined)
 assert.notEqual(shown('思いっきり腰を落としたままで')?.plan,'pulse')
 assert.equal(shown('絶望のどん底から2回ジャンプで大逆転').beats1,'2')
})
