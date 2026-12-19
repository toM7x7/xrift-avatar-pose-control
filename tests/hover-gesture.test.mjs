import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {revise} from '../service/consultation.mjs'
import {arrange} from '../service/scene-editor.mjs'
import {decodeDraft,encodeDraft,describe} from '../service/draft.mjs'
import {makeRoutine,routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir,checkAir,checkSignal} from '../scripts/aerial-metrics.mjs'
import {hasAerial} from '../service/air-directives.mjs'
import {directAir} from '../service/air-director.mjs'
import {rankSignal} from '../service/hover-director.mjs'
import {signals} from '../src/authoring/hover-signal.mjs'

const read=text=>readRequest(text).intent
const edit=(s,row)=>revise(s,row,readRequest)
const flight={motion:'routine',plan:'levitate'}
const spin={...flight,hand1:'right',spin1:'left2'}
const request='右膝を上げて左に2周しながら浮いて左手で挨拶'
test('hand, knee, turn and hold remain independent across consultation and scene edits',()=>{
 const left={...spin,signal1:'left'}
 assert.deepEqual(read(request),left)
 const right=edit('反対の手で',left).intent
 assert.deepEqual(right,{...spin,signal1:'right'})
 for(const text of ['手振りなし','手を振らない','手の動きはなし','上半身の動きを外して']){
  assert.deepEqual(edit(text,right).intent,spin,text)
 }
 assert.ok(edit('浮遊しないで',left).error)
 assert.ok(edit('手振りなしでジャンプもしないで',left).error)
 const pulse=edit('両手で放つ',spin).intent
 assert.deepEqual(pulse,{...spin,signal1:'pulse'})
 assert.ok(edit('反対の手で',pulse).error)
 assert.ok(edit('手振りなし',pulse).error)
 assert.deepEqual(edit('逆回りに',pulse).intent,{...pulse,spin1:'right2'})
 assert.deepEqual(edit('膝は左',pulse).intent,{...pulse,hand1:'left'})
 assert.deepEqual(edit('手振りに変更',pulse).intent,right)
 assert.deepEqual(edit('回転なし',left).intent,{...flight,signal1:'left',hand1:'right'})
 const two=arrange(left,['bow',0])
 assert.deepEqual(edit('2場面目の手振りなし',two).intent,arrange(spin,['bow',0]))
 assert.deepEqual(edit('最後は両手で',two).intent,arrange({...spin,signal1:'both'},['bow',0]))
 assert.deepEqual(arrange(two,[1]),left)
 assert.ok(edit('手振りなし',arrange(left,[0,'wave'])).error)
 assert.equal(routineFields(two).filter(r=>r.key.startsWith('signal')).length,1)
 assert.throws(()=>validateRoutine({motion:'routine',plan:'airkick',signal1:'pulse'}))
 assert.throws(()=>validateRoutine({...flight,signal1:'invalid'}))
})
test('guard and flap can replace one another, discharge and wave without moving the knee',()=>{
 const q='右膝を上げて左に二周しながらホバリングして右手でガード'
 const high={...spin,signal1:'shieldRight'}
 assert.deepEqual(read(q),high)
 assert.deepEqual(read('低く浮きながら右手を高くしてガード'),{...flight,signal1:'shieldRight',size1:'soft'})
 assert.deepEqual(read('空中で右手を高くしてバリアを張る'),{...flight,signal1:'shieldRight'})
 const left=edit('反対の手で',high).intent
 assert.deepEqual(left,{...spin,signal1:'shieldLeft'})
 for(const s of ['防御をやめて','シールドを解除','バリアなし'])assert.deepEqual(edit(s,left).intent,spin,s)
 assert.deepEqual(edit('右手でバリア',spin).intent,high)
 const bird=edit('羽ばたきに変更',high).intent
 assert.deepEqual(bird,{...spin,signal1:'flap'})
 for(const s of ['羽ばたかずに','羽ばたきは無し'])assert.deepEqual(edit(s,bird).intent,spin,s)
 const pulse=edit('魔法を放つ',bird).intent
 assert.deepEqual(pulse,{...spin,signal1:'pulse'})
 for(const s of ['羽ばたかずに','羽ばたきなし','シールドを解除','手振りなし','バリアを張らないで'])
  assert.ok(edit(s,pulse).error,s)
 assert.ok(edit('反対の手で',bird).error)
 const story=arrange(bird,['bow',0,'cheer'])
 assert.deepEqual(edit('真ん中を右手で防御',story).intent,arrange(high,['bow',0,'cheer']))
 assert.deepEqual(edit('2場面目の羽ばたきなし',story).intent,arrange(spin,['bow',0,'cheer']))
 assert.deepEqual(read('鳥みたいに空を飛ぶ'),{...flight,signal1:'flap'})
 for(const text of ['空中の防壁を下から見上げた','ホバリングした選手のバリアを見て拍手','鳥の飛び方を教えて','風船が浮いているのを眺めて喜ぶ']){
  const out=readRequest(text)
  for(const t of [out,...out.takes??[]])assert.ok(!hasAerial(t.intent?.plan),text)
 }
})
test('the moving subject and the carried gesture survive the ending',()=>{
 const r=readRequest('空中で左手を振ってアピールしたら誰も見てくれなかった')
 assert.equal(r.intent.plan,'levitate-turn-sad')
 assert.equal(new Set(r.takes.map(t=>t.intent.plan)).size,3)
 for(const {intent} of r.takes){
  assert.equal(intent.signal1,'left')
  assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
  const another=edit('オチは拍手喝采',intent).intent
  assert.equal(another.plan,'levitate-wave-curtain')
  assert.equal(another.signal1,'left')
  assert.equal(edit('浮遊中の手振りなし',another).intent.hand2,'both')
 }
 const spent=read('ホバリングで必殺技を放ったらMPが尽きた')
 assert.equal(spent.plan,'levitate-sad-lie')
 assert.equal(spent.signal1,'pulse')
 const after=read('右手を振ってから宙に漂う')
 assert.deepEqual(after,{motion:'routine',plan:'wave-levitate',hand1:'right'})
 assert.deepEqual(read('浮いている間は手を振らないで'),flight)
 assert.deepEqual(read('浮遊中は何もしない。着地してから両手を振る'),{motion:'routine',plan:'levitate-wave',hand2:'both'})
 for(const s of ['漂ってきた看板を両手で押し返す','空中にある的に向かって両手から光線','空に向かって衝撃波を撃つ','上空を通る機体を見送って右手を振る']){
  const reply=readRequest(s)
  for(const t of [reply,...reply.takes??[]])assert.ok(!hasAerial(t.intent?.plan),s)
 }
})
test('the gesture model is active on implied actions and leaves explicit sides untouched',()=>{
 for(const [s,key,value] of [
  ['雲の上から旧友にやっほー','wave','right'],
  ['お祭りの山車みたいに浮かんで盛大な歓迎','both','both'],
  ['宙に漂う光の番人が結界を展開','shield','shieldLeft'],
  ['無重力なのに泳ごうとして空回り','flail','flail']
 ]){
  const options=rankSignal(s)
  assert.equal(options.find(x=>x.key!=='ground').key,key,s)
  const top=readRequest(s)
  // An unsuccessful attempt to swim now also has a full stroke.
  // Verify the independent hover director and its retained alternative.
  const r=key==='flail'?directAir(s):top
  if(key==='flail'){
   assert.deepEqual(top.intent,{motion:'routine',plan:'airswim',recoil1:'shrug'})
   assert.equal(top.takes.length,3)
   assert.deepEqual(top.takes[2].intent,r.intent)
  }
  assert.equal(r.intent.plan,'levitate',s)
  assert.equal(r.intent.signal1,value,s)
  assert.equal(new Set(r.takes.map(t=>t.intent.plan)).size,3)
  for(const {intent} of r.takes){
   const n=intent.plan.split('-').indexOf('levitate')+1
   assert.equal(intent['signal'+n],value,s)
  }
 }
})
test('the airborne subject can be the addressee, the performer or a prop',()=>{
 const examples=[
  ['浮かぶ友達が手を振ってくれたので左手で振り返す',{plan:'wave',hand1:'left'}],
  ['宙に浮いた友達に呼ばれて嬉しい',{plan:'cheer'}],
  ['知らない人がホバリングしながら私に手を振ってきたので固まる',{plan:'shock'}],
  ['上空からのビームにびっくり',{plan:'shock'}],
  ['自分も浮いて向こうの人に手を振る',{plan:'levitate',signal1:'right'}]
 ]
 for(const [s,want] of examples){
  const {intent}=readRequest(s)
  for(const [k,v] of Object.entries(want))assert.equal(intent?.[k],v,s)
 }
})
test('a bilateral greeting visibly raises both wrists in the saved file',async()=>{
 const {clip,failed}=perform(read('両手でやっほー'))
 assert.ok(!failed)
 const {frames}=await readAir(bakeVrma(clip))
 const both=frames.filter(({xyz})=>Math.min(xyz[2].y,xyz[3].y)-xyz[0].y>.15)
 assert.ok(both.length>=60)
 for(const side of [2,3]){
  const ys=frames.map(({xyz})=>xyz[side].y-xyz[0].y)
  assert.ok(Math.max(...ys)-Math.min(...ys)>.6)
 }
})
test('different people and airborne decorations must not move the speaker into the air',()=>{
 const applause=read('空中スピンで優勝した友達を褒めてあげたい')
 assert.equal(applause?.plan,'clap')
 assert.equal(read('味方が空中ガードを成功させてくれて大喜び')?.plan,'cheer')
 assert.deepEqual(read('仲間が空を飛んでいくのを追いかけるように両手を振る'),
  {motion:'routine',plan:'wave',hand1:'both'})
 assert.equal(read('立ったまま風を受けて髪だけ浮く')?.motion,'standing')
 assert.equal(read('空飛ぶ鳥の真似で両手を広げるけれど、飛びません')?.plan,'open')
 assert.ok(readRequest('空中キックってどうやるの？').error)
 assert.equal(read('浮きながら右手でピースじゃなくてバイバイ')?.signal1,'right')
})
test('flapping, thanking an audience and being the target of a joke are distinct readings',()=>{
 for(const [cause,first] of [
   ['一座を笑わせた','wave-curtain'],['笑われてしまった','scratch-turn'],['誰も笑わなかった','turn-sad']
 ]){
  const r=readRequest('空中で羽ばたいたら'+cause)
  assert.equal(r.intent?.plan,'levitate-'+first,cause)
  assert.equal(new Set(r.takes.map(row=>row.intent.plan)).size,3,cause)
  for(const t of r.takes)assert.equal(t.intent.signal1,'flap')
  const editResult=edit('オチは充電が切れて寝転んだ',r.takes[1].intent)
  assert.equal(editResult.intent?.plan,'levitate-sad-lie')
  assert.equal(editResult.intent.signal1,'flap')
 }
})
test('each exported gesture remains visible in the rotating body frame',async()=>{
 const distinct=new Set()
 const plain=makeRoutine(spin).idle.routine[0].air.segments
 for(const signal1 of Object.keys(signals)){
  const r={...spin,signal1}
  const {clip,failed}=perform(r)
  assert.ok(!failed)
  const air=clip.idle.routine[0].air
  assert.deepEqual(air.segments,plain)
  const bytes=bakeVrma(clip)
  const data=await readAir(bytes)
  checkAir(data,r)
  checkSignal(data.frames,signal1,air.segments[0])
  distinct.add(Buffer.from(bytes).toString('base64'))
 }
 assert.equal(distinct.size,8)
})

test('distinguish the direction of a turn, its arm and a greeting on landing',()=>{
 for(const [text,fields] of [
  ['0Gで左へ回りながら片手で挨拶',{plan:'levitate',spin1:'left1',signal1:'right'}],
  ['重力ゼロで翼を大きく羽ばたかせる',{plan:'levitate',signal1:'flap'}],
  ['ヒーローみたいに跳んで両手でバイバイ',{plan:'jump-wave',hand2:'both'}],
  ['空中キックをしてからステージで最敬礼',{plan:'airkick-curtain'}]
 ]){
  const {intent}=readRequest(text)
  for(const [k,v] of Object.entries(fields))assert.equal(intent?.[k],v,text)
 }
 for(const text of ['ローブだけがふわっと浮き上がる','ジャンプが上手くなる条件って何だろう','反重力装置はどういう原理？'])
  assert.equal(readRequest(text).intent,undefined,text)
 assert.ok(readRequest('「どういう原理？」と驚いてジャンプ').intent)
})

test('photo marker catches the gesture but leaves the physical apex in place',()=>{
 for(const [signal1,phase] of Object.entries({right:.248,left:.248,both:.248,pulse:.526,flail:.37,shieldLeft:.38,shieldRight:.38,flap:.295})){
  for(const hold1 of ['long','short']){
   const step=makeRoutine({motion:'routine',plan:'levitate',signal1,spin1:'left2',hold1}).idle.routine[0]
   const {start,duration,peak}=step.air.segments[0]
   assert.ok(Math.abs(peak-(start+duration/2))<1e-8)
   assert.ok(Math.abs(step.peak*step.length-(start+duration*phase))<1e-8)
  }
 }
})

test('a hand edit in a story targets one eligible limb and preserves knee, spin, and the later wave',()=>{
 const current={...readRequest('宙を舞うヒーローがシールドで光線を防いだら大喝采').intent,
  hand1:'right',spin1:'left2',hold1:'long'}
 const changed={...current,signal1:'shieldRight'}
 for(const text of ['反対の手で','空中では反対の手で','浮遊中は反対の手で','バリアは反対の手で',
  '防御は右手で','右手でバリア','右手で防御','高くする手を逆にして'])
  assert.deepEqual(edit(text,current).intent,changed,text)
 for(const text of ['手振りは左手で','2番目は左手で'])assert.deepEqual(edit(text,current).intent,{...current,hand2:'left'},text)
 const ambiguous={...current,hand2:'left'}
 assert.ok(edit('反対の手で',ambiguous).error)
 assert.deepEqual(edit('空中では反対の手で',ambiguous).intent,{...changed,hand2:'left'})
 assert.deepEqual(edit('右手でバリア',ambiguous).intent,{...changed,hand2:'left'})
 const two={motion:'routine',plan:'levitate-levitate',hand1:'right',signal1:'left',signal2:'shieldLeft'}
 assert.ok(edit('浮遊中は反対の手で',two).error)
 assert.deepEqual(edit('2番目は反対の手で',two).intent,{...two,signal2:'shieldRight'})
})
