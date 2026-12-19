import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readRequest} from '../service/request.mjs'
import {heroCues,heroFeatures} from '../service/hero-features.mjs'
import {rankHero} from '../service/hero-language.mjs'
import {explainTake,revise,suggestions} from '../service/consultation.mjs'
import {arrange} from '../service/scene-editor.mjs'
import {decodeDraft,describe,encodeDraft} from '../service/draft.mjs'
import {makeRoutine,routineFields,routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {heroMeasures,checkHero} from '../scripts/hero-metrics.mjs'
import {heroTakes} from '../scripts/hero-gallery.mjs'
import {jetOptions} from '../scripts/jet-gallery.mjs'
import model from '../service/hero-model.json' with {type:'json'}
import approved from '../scripts/hero-approved.json' with {type:'json'}
import families from '../scripts/hero-stories.json' with {type:'json'}

const act=(plan,fields={})=>({motion:'routine',plan,...fields})
const land=fields=>act('hero',fields)
const kneel=fields=>act('kneel',fields)
const first=s=>readRequest(s).intent
const edit=(s,r)=>revise(s,r)?.intent

test('distinguish the landing itself, the hand that hurts and the hand that casts',()=>{
 for(const [s,r] of [
  ['ヒーロー着地',land()],
  ['右に一周して左ひざでヒーロー着地',land({spin1:'right1',hand1:'left'})],
  ['左手から三点着地。いてて',land({hand1:'left',role1:'sting'})],
  ['ヒーロー着地したら思いのほか床が硬かった',land({role1:'sting'})],
  ['着地したまま手のひらビーム',land({role1:'burst'})],
  ['右スピンして左拳を床について光線を撃つ',land({spin1:'right1',hand1:'left',role1:'burst'})],
  ['片膝をついてプロポーズして',kneel()],
  ['ひざまずき左手を差し伸べます',kneel({hand1:'left'})],
  ['片膝をついて胸に拳を当てる',kneel({role1:'vow'})],
  ['左膝で短めの忠誠ポーズ',kneel({hand1:'left',role1:'vow',hold1:'short'})]
 ]){
  const result=readRequest(s)
  assert.deepEqual(result.intent,r,s)
  assert.equal(new Set(result.takes.map(t=>t.intent.plan)).size,3,s)
  for(const {intent} of result.takes){
   const i=intent.plan.split('-').indexOf(r.plan)+1
   assert.ok(i,s)
   for(const key of ['rate','hand','spin','size','role','hold'])assert.equal(intent[key+i],r[key+1],s)
   assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
  }
 }
})

test('leave a spectator, a negative instruction and other body mechanics to their own director',()=>{
 for(const text of ['友人のプロポーズを拍手で祝う','ひざまずいた相手の肩をポンポン',
  'ヒーローの着地を見て拍手してあげる','婚約指輪の値段を教えて','プロポーズされたのでのけぞって驚く',
  'ひざを抱えて空中に浮かぶ','三点倒立','ヒーロー着地のやり方を教えて','立ったまま手を差し出して',
  '王子様がプロポーズしてきたときの返事を考える仕草','片膝をつかないで真っすぐお辞儀']){
  const r=readRequest(text)
  for(const t of [r,...r.takes??[]])assert.ok(!t.intent?.plan?.split('-').some(s=>s==='hero'||s==='kneel'),text)
 }
 assert.ok(!heroCues('ホバリング').present)
 assert.ok(!heroCues('バランス').present)
 assert.ok(!heroCues('バラバラ').present)
 assert.ok(!heroCues('拍手を贈る').present)
 assert.equal(first('右手で挨拶しながら左ひざを上げてホバリング').plan,'levitate')
 assert.equal(first('左手をふりながら右に二周、左膝を残してホバリング').plan,'levitate')
 assert.equal(first('空中回転の着地後、低い棚に頭をぶつけてイテッ').plan,'airspin-shock-bonk')
})

test('preserve a specified ending and make the lower helping hand available when the height is open',()=>{
 const cases=[
  ['手を振ってから片膝をついて忠誠を誓う',act('wave-kneel',{role2:'vow'})],
  ['片膝の着地でビームを放って最後にお辞儀',act('hero-bow',{role1:'burst'})],
  ['三点着地→陛下に忠誠を誓う',act('hero-kneel',{role2:'vow'})],
  ['プロポーズが成功して両手を上げて喜ぶ',act('kneel-cheer')],
  ['片膝ついて求婚したものの断られちゃった',act('kneel-sad')]
 ]
 for(const [text,expected] of cases){
  const r=readRequest(text)
  assert.deepEqual(r.intent,expected,text)
  assert.equal(r.takes.length,3)
  for(const {intent} of r.takes){
   assert.equal(intent.plan.split('-').at(-1),expected.plan.split('-').at(-1))
   validateRoutine(intent)
  }
 }
 const help=readRequest('転んだ友達にそっと手を差し伸べる')
 assert.equal(help.intent.plan,'comfort')
 assert.ok(help.takes.some(t=>t.intent.plan==='kneel'))
})

test('follow-ups address a scene without changing the other pose or direction',()=>{
 const start=act('hero-kneel',{role1:'burst',spin1:'right1',hand1:'left',role2:'vow',hold2:'long'})
 const a=edit('2場面目を左手で短めに',start)
 assert.deepEqual(a,{...start,hand2:'left',hold2:'short'})
 const b=edit('1場面目だけ痛がるオチに',a)
 assert.deepEqual(b,{...a,role1:'sting'})
 const c=edit('着地の回転を外す',b)
 const {spin1,...expected}=b
 assert.deepEqual(c,expected)
 assert.deepEqual(arrange(b,[1,0]),act('kneel-hero',{role1:'vow',hold1:'short',hand1:'left',role2:'sting',spin2:'right1',hand2:'left'}))
 for(const r of [land(),land({role1:'burst',hand1:'left',spin1:'left1'}),land({role1:'sting'}),
    kneel(),kneel({role1:'vow',hold1:'long'})]){
  for(const reply of suggestions(r)){
   const updated=edit(reply,r)
   assert.equal(updated?.plan,r.plan,reply)
   assert.notDeepEqual(updated,r,reply)
   assert.equal(explainTake(updated),routineText(updated))
  }
 }
})

test('match the packed Japanese encoder, the human-reviewed originals and supported controls',()=>{
 assert.equal(model.families,families.length)
 assert.equal(model.rows,families.length*4)
 for(const text of ['ヒーロー登場','空中で回転','忠誠を誓う','プロポーズ','宇宙から降りて手を痛めた']){
  const features=heroFeatures(text)
  assert.ok(features.every(Number.isFinite))
  assert.equal(features.length,model.detail.length)
  assert.ok(rankHero(text).every(t=>Number.isFinite(t.score)))
 }
 assert.deepEqual(approved.map(row=>row.intent),heroTakes)
 assert.equal(new Set(approved.map(row=>row.digest)).size,30)
 for(const {intent,digest} of approved){
  const source=makeRoutine(intent)
  source.idle.routine[0].hero.teacher=true
  assert.equal(createHash('sha256').update(bakeVrma(source)).digest('hex'),digest)
 }
 for(const [r,count] of [[land(),162],[kneel(),36]]){
  const options=[...jetOptions(r)]
  assert.equal(options.length,count)
  for(const row of options)validateRoutine(row)
 }
 for(const r of [land({role1:'vow'}),kneel({role1:'burst'}),kneel({spin1:'left1'}),land({hold1:'short'}),land({spin1:'right2'})])
  assert.throws(()=>validateRoutine(r))
 assert.deepEqual(routineFields(land()).map(f=>f.key),['role1','hand1','spin1','size1','rate1'])
 assert.deepEqual(routineFields(kneel()).map(f=>f.key),['role1','hand1','hold1','rate1'])
})

test('check all five outcomes on the decoded VRMA, including a two-contact performance',async()=>{
 for(const intent of [
  land({spin1:'left1',size1:'soft',rate1:'fast'}),
  land({spin1:'right1',hand1:'left',size1:'strong',role1:'sting'}),
  kneel({hand1:'left',hold1:'long',rate1:'slow'}),
  act('hero-kneel',{role1:'burst',hand1:'left',spin1:'right1',role2:'vow',hold2:'short'})
 ]){
  const clip=makeRoutine(intent)
  const {frames,traits}=await readAir(bakeVrma(clip),{gestures:true})
  for(const step of clip.idle.routine)checkHero(step,heroMeasures(frames,step))
  assert.ok(traits.seam<1e-6&&traits.maxStep<24)
 }
})
