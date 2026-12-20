import assert from 'node:assert/strict'
import test from 'node:test'
import {readRequest} from '../service/request.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'
import {courtReplies,courtGuide,reviseCourt} from '../service/court-controls.mjs'
import {courtExamples} from '../service/stage-examples.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {makeRoutine,routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {comebackAt} from '../src/authoring/comeback-poses.mjs'
import {courtAt} from '../src/authoring/court-poses.mjs'
import {courtTakes} from '../scripts/court-gallery.mjs'
import {comebackTakes} from '../scripts/comeback-gallery.mjs'
import {gameScenes} from '../scripts/court-scenes.mjs'

const action=(plan,params={})=>({motion:'routine',plan,...params})
function play(text,expected){
 const reply=readRequest(text)
 assert.ok(reply.intent,text+' '+reply.error)
 validateRoutine(reply.intent)
 for(const [name,want] of Object.entries(expected))assert.equal(reply.intent[name]??null,want,text+' '+name)
 return reply
}

test('separate the jump, ball, performer and receiver',()=>{
 play('コーナーの3ポイントを高めのジャンプで決めて',{plan:'shot',size1:'strong'})
 play('トスをもらったのでジャンプして砂に向かってはたく',{plan:'spike'})
 play('両手で左に一周ダンク、着地は静かに',{plan:'dunk',hand1:'both',spin1:'left1',landing1:'soft'})
 play('魔法の弾をかがんでスルー、振り返って見送る',{plan:'receive',recoil1:'evade'})
 play('顔で止めそうになったシュートをしゃがんで回避',{plan:'receive',recoil1:'evade'})
 play('先輩の強烈なアタックが自分に向かってきた。つかむしかない',{plan:'receive',recoil1:null})
 play('空中で長く浮いて巨大な光の玉を投げ下ろす',{plan:'comet',hold1:'long'})
 play('右回転ダンクで外した球を拾うように両腕でキャッチ',{plan:'dunk',spin1:'right1',hand1:null,recoil1:'catch'})
 play('バスケのシュートが入ったので両手を腰に当てて胸を張る',{plan:'shot-proud',role2:'akimbo'})
 play('シュートからのダンクを連続で',{plan:'shot-dunk'})
})
test('a logo, a different game or a camera operator cannot cast the player',()=>{
 for(const s of ['ロングシュートのフォームを撮影する人','スパイクの靴底を確認するしぐさ',
  'ダンクを決めたお兄さんへ感謝のお辞儀','シュートのやり方を教えて','三点倒立でしかできない表現',
  'スリーって書いたパネルに手を振る','ボールに自分がなって跳ねる','ドッジボールをしている人を指差して笑う']){
  assert.doesNotMatch(readRequest(s).intent?.plan??'',/dunk|shot|spike|comet|receive/,s)
 }
})
test('the same flight can yield three stories while a specified ending stays fixed',()=>{
 const a=play('シュートしたらまさか自分に跳ね返ってきた',{plan:'shot',recoil1:'face'})
 assert.deepEqual(a.takes.map(r=>r.intent.recoil1),['face','evade','catch'])
 const b=play('放ったメテオが跳ね返っておでこに直撃',{plan:'comet',recoil1:'face'})
 assert.equal(new Set(b.takes.map(t=>t.intent.plan)).size,3)
 assert.ok(b.takes.every(t=>t.intent.recoil1==='face'))
 for(const [,s] of courtExamples){
  const {intent,takes}=play(s,{})
  assert.deepEqual(takes[0].intent,intent)
  assert.equal(takes.length,new Set(takes.map(t=>t.title)).size)
  for(const t of takes)assert.equal(t.title,routineText(t.intent))
 }
})
test('replacing a reaction clears only that scene’s direction and exposes applicable controls',()=>{
 const src=action('receive-dunk',{look1:'left',recoil1:'face',spin2:'left1',hand2:'both',landing2:'soft'})
 const evade=applyChanges(src,{recoil1:'evade'})
 assert.equal(evade.look1,undefined)
 assert.equal(adjustmentFields(evade).find(t=>t.key==='look1').label,'よける方向')
 const bind=applyChanges(evade,{look1:'left'})
 const take=applyChanges(bind,{recoil1:null})
 assert.deepEqual(take,action('receive-dunk',{spin2:'left1',hand2:'both',landing2:'soft'}))
 assert.ok(!adjustmentFields(take).some(f=>f.key==='look1'))
 assert.equal(src.look1,'left')
 assert.throws(()=>validateRoutine(action('receive',{look1:'left'})))
 assert.throws(()=>validateRoutine(action('spike',{hand1:'both'})))
 assert.throws(()=>validateRoutine(action('shot',{spin1:'right1'})))
 assert.throws(()=>validateRoutine(action('comet',{hand1:'both'})))
 assert.throws(()=>validateRoutine(action('dunk',{spin1:'left3'})))
})
test('every example exports a valid draft and offers three distinct working edits',()=>{
 const examples=[...courtTakes,...comebackTakes,...gameScenes]
 assert.equal(examples.length,87)
 assert.equal(new Set(examples.map(routineText)).size,87)
 for(const src of examples){
  assert.match(courtGuide(src),/小道具/)
  assert.equal(decodeDraft(encodeDraft(src)),describe(src))
  const options=courtReplies(src)
  assert.equal(options.length,3)
  const revised=new Set()
  for(const s of options){
   const {intent}=reviseCourt(s,src)
   validateRoutine(intent)
   assert.notDeepEqual(intent,src,s)
   assert.equal(intent.plan,src.plan)
   revised.add(routineText(intent))
  }
  assert.equal(revised.size,3,routineText(src))
 }
})
test('one body rate controls preparation but never stretches free fall',()=>{
 const timeline=(key,params)=>makeRoutine(action(key,params)).idle.routine[0]
 for(const id of ['shot','spike','dunk']){
  const jump=timeline(id).air.segments[0]
  assert.ok(Math.abs(jump.rise-9.81*jump.duration**2/8)<1e-6)
  for(const rate1 of ['fast','slow']){
   const seg=timeline(id,{rate1}).air.segments[0]
   assert.equal(seg.duration,jump.duration)
   assert.notEqual(seg.start,jump.start)
  }
  const back=timeline(id,{recoil1:'face'})
  assert.ok(back.air.cue>jump.end&&back.air.cue<back.length)
  assert.deepEqual(back.air.segments[0],jump)
 }
 assert.ok(timeline('comet',{hold1:'long'}).air.segments[0].duration>timeline('comet',{hold1:'short'}).air.segments[0].duration)
})
test('the learned trajectories have separate hand coordinates and finite between-knot samples',()=>{
 for(const [sample,keys,width] of [[courtAt,['shot','spike','dunk','twin','comet'],22],[comebackAt,['catch','face','evade'],26]]){
  const distinct=new Set()
  for(const name of keys){
   for(let i=0;i<=149;i++){
    const v=sample(name,i/149)
    assert.equal(v.length,width)
    assert.ok(v.every(Number.isFinite))
   }
   distinct.add(JSON.stringify(sample(name,.57)))
  }
  assert.equal(distinct.size,keys.length)
 }
})

test('the throw and the recovery have independent sides in the editor',()=>{
 const t=play('右手でシュートしたら戻ってきた球を左によけた',
  {plan:'shot',recoil1:'evade',look1:'left',hand1:null}).intent
 assert.equal(decodeDraft(encodeDraft(t)),describe(t))
 const pair=applyChanges(t,{hand1:'left',look1:'right'})
 assert.match(routineText(pair),/左手.*右にしゃがんで/)
 const next=reviseCourt('戻った球は左によけて',pair).intent
 assert.deepEqual(next,{...pair,look1:'left'})
 assert.deepEqual(reviseCourt('戻ってきて顔面に直撃、右手で額をさする',next).intent,
  {...pair,recoil1:'face'})
 const caught=applyChanges(next,{recoil1:'catch'})
 assert.ok(!adjustmentFields(caught).some(f=>f.key==='look1'))
 assert.equal(caught.look1,undefined)
 assert.throws(()=>validateRoutine({...caught,look1:'left'}))
 assert.deepEqual(applyChanges(caught,{recoil1:null}),action('shot',{hand1:'left'}))
})
test('swapping the dodge changes only the return of an exported shot',async()=>{
 const {bakeVrma}=await import('../src/authoring/bake-vrma.mjs')
 const {readAir}=await import('../scripts/aerial-metrics.mjs')
 const {checkComeback,comebackMeasures}=await import('../scripts/comeback-metrics.mjs')
 const take=async look1=>{
  const clip=makeRoutine(action('shot',{recoil1:'evade',look1}))
  const [step]=clip.idle.routine
  const bytes=bakeVrma(clip)
  const {frames}=await readAir(bytes,{gestures:true,balance:true,music:true})
  checkComeback(step,comebackMeasures(frames,step))
  // Compare the actual animation channels as stored. Sampling the
  // exact cue through Three can include a fraction of the next key.
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const {animations:[animation]}=await new GLTFLoader().parseAsync(bytes.buffer,'')
  const n=Math.round(step.air.cue*60)
  const start=Object.fromEntries(animation.tracks.map(t=>{
   const stride=t.getValueSize()
   return [t.name,Array.from({length:n+1},(_,j)=>t.values.slice(
    Math.min(j,t.times.length-1)*stride,(Math.min(j,t.times.length-1)+1)*stride))]
  }))
  return {frames,n,start}
 }
 const a=await take('right'),b=await take('left')
 assert.equal(a.n,b.n)
 assert.equal(a.frames.length,b.frames.length)
 assert.ok(Object.keys(a.start).length>20)
 for(const [key,track] of Object.entries(a.start)){
  assert.equal(b.start[key].length,track.length)
  for(const [j,v] of track.entries())assert.deepEqual(v,b.start[key][j],key+' key '+j)
 }
 const error=Math.max(...a.frames.slice(0,a.n+1).flatMap((f,j)=>
  f.xyz.map((p,i)=>p.distanceTo(b.frames[j].xyz[i]))))
 assert.ok(error<1e-6,String(error))
 const m=a.n+Math.round((a.frames.length-1-a.n)*.446)
 const [x,y]=[a,b].map(t=>t.frames[m].xyz[1].x)
 assert.ok(x*y<0&&Math.abs(x-y)>.36)
})
test('resolve who receives an object and who is just watching',()=>{
 play('急に飛んできた赤いバラの束が額に命中',{plan:'receive',recoil1:'face'})
 play('空からの小包を両手でキャッチした',{plan:'receive',recoil1:null})
 const fan=readRequest('仲間がダンクを決めたので応援する私は手を振る')
 assert.equal(fan.intent?.plan??fan.intent?.motion,'wave')
 play('左手でスパイク、相手に跳ね返されて右にしゃがんでよける',{plan:'spike',recoil1:'evade',hand1:'left',look1:'right'})
 play('シュートが壁で跳ね返って、左手で額をさする',{plan:'shot',recoil1:'face',hand1:null,look1:'left'})
})

test('the object changes hands, the actor and timing stay explicit',()=>{
 play('左のジャンプシュートを放ったら、ボードに当たって返ってきたので右にかがんで避ける',{plan:'shot',recoil1:'evade',hand1:'left',look1:'right'})
 play('ダンクしたらスタンドから拍手が返ってきた',{plan:'dunk-wave-curtain'})
 play('大きな毛糸の玉が飛んできたので胸で受け止める',{plan:'receive',recoil1:null})
 play('迫る大きな水風船を左にかがんでやり過ごす',{plan:'receive',recoil1:'evade',look1:'left'})
 play('スパイクした後、最後に深々と一礼',{plan:'spike-curtain'})
 assert.equal(readRequest('ダンクは封印。手を振るだけ').intent.motion,'wave')
 for(const t of ['この選手はどうやってスパイクを打てるのかな？','ダンクとジャンプシュートの違いを教えて','スリー、ツー、ワンで高くジャンプ！','ぬるい雨を頬に受ける','ダンクの時に着る上着のデザイン']){
  const out=readRequest(t)
  for(const row of [out,...out.takes??[]])assert.doesNotMatch(row.intent?.plan??'',/dunk|comet|spike|shot|receive/,t)
 }
})

test('a flinch is shortened only between a return and a collapse',()=>{
 const steps=i=>makeRoutine(i).idle.routine
 const [a,b,c]=steps(action('dunk-shock-collapse',{recoil1:'face',look1:'left'}))
 const [x,y]=steps(action('dunk-shock-collapse'))
 const [,z]=steps(action('dunk-shock-bow',{recoil1:'face'}))
 assert.ok(a.length>x.length&&b.length<y.length&&b.flinch===1)
 assert.equal(y.length,z.length)
 assert.ok(!y.flinch&&!z.flinch&&c.start>b.start)
 assert.equal(steps(action('receive-shock-collapse',{recoil1:'evade'}))[1].flinch,-1)
})

test('the standalone dodge has a right-hand default through editing and saving',async()=>{
 const {intent}=play('ブーメランが戻ってきたので慌てて右にしゃがむ',{plan:'receive',recoil1:'evade'})
 const fields=adjustmentFields(intent)
 const right=fields.find(f=>f.key==='look1')
 assert.equal(intent.look1??right.defaultValue,'right')
 assert.match(routineText(intent),/右にしゃがんで/)
 assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
 const incoming=r=>makeRoutine(r).idle.routine[0].incoming
 assert.deepEqual(incoming(intent),incoming({...intent,look1:'right'}))
 assert.notEqual(incoming(intent).side,incoming({...intent,look1:'left'}).side)
 const {bakeVrma}=await import('../src/authoring/bake-vrma.mjs')
 const {readAir}=await import('../scripts/aerial-metrics.mjs')
 const positions=async r=>{
  const clip=bakeVrma(makeRoutine(r))
  const {frames}=await readAir(clip,{gestures:true,balance:true,music:true})
  return frames.map(f=>f.xyz[1].x)
 }
 const heads=await positions(intent)
 assert.deepEqual(heads,await positions({...intent,look1:'right'}))
 const opposite=await positions({...intent,look1:'left'})
 assert.ok(heads.some((x,i)=>Math.abs(x-opposite[i])>.08))
})
