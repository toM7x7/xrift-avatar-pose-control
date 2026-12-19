import {checkLandingClap} from '../scripts/landing-metrics.mjs'
import cast from '../service/cast-model.json' with {type:'json'}
import {castFeatures} from '../service/cast-features.mjs'
import castFamilies from '../scripts/cast-stories.json' with {type:'json'}
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readRequest,prioritize} from '../service/request.mjs'
import {revise,suggestions} from '../service/consultation.mjs'
import {arrange} from '../service/scene-editor.mjs'
import {decodeDraft,describe,encodeDraft} from '../service/draft.mjs'
import {skyFeatures} from '../service/sky-features.mjs'
import {makeRoutine,routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {onStage} from '../src/authoring/sky-basis.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {skyMeasures,checkSky} from '../scripts/sky-metrics.mjs'
import {characterMeasures,checkCharacter} from '../scripts/character-metrics.mjs'
import {skyTakes} from '../scripts/sky-gallery.mjs'
import {jetOptions} from '../scripts/jet-gallery.mjs'
import model from '../service/sky-model.json' with {type:'json'}
import approved from '../scripts/sky-approved.json' with {type:'json'}
import families from '../scripts/sky-stories.json' with {type:'json'}

const act=(plan,settings={})=>({motion:'routine',plan,...settings})
const first=s=>readRequest(s).intent
const edit=(s,r)=>revise(s,r)?.intent

test('separate a jump with applause, two ordered beats and a spectator',()=>{
 assert.deepEqual(first('ジャンプしながら頭の上で2回拍手'),act('skybeat',{beats1:'2'}))
 assert.equal(first('拍手してからジャンプ').plan,'clap-jump')
 assert.equal(first('ジャンプのあとで手をたたく').plan,'jump-clap')
 assert.equal(first('上司の空中ショーに拍手').plan,'clap')
 assert.deepEqual(first('ぷかっとしたままぱちぱちして'),act('floatbeat',{beats1:'2'}))
 assert.deepEqual(first('空中待機中に3回拍手'),act('floatbeat',{beats1:'3'}))
 for(const text of ['空中でパンパンに膨らむ風船','スケーターが氷を蹴って空中で一周',
  '空間を押すパントマイム','拍手しないで飛んで','空中回し蹴りの方法を教えて','サッカーで左に曲がるシュートを回転を付けて蹴る']){
  const r=readRequest(text)
  for(const take of [r,...r.takes??[]])assert.ok(!take.intent?.plan?.split('-').some(onStage),text)
 }
 for(const text of ['空中で4回拍手','空中で2回転しながら蹴る','ジャンプしたら足の下で拍手']){
  assert.ok(readRequest(text).error,text)
 }
})
test('edit rotation without dropping the knee or changing applause height',()=>{
 const take=first('左膝を上げて右に回りながら宙に浮いて頭上で拍手')
 assert.deepEqual(take,act('floatbeat',{meet1:'above',hand1:'left',spin1:'right1'}))
 const quiet=edit('回転を外す',take)
 assert.deepEqual(quiet,act('floatbeat',{meet1:'above',hand1:'left'}))
 assert.deepEqual(edit('回転を左に',quiet),{...take,spin1:'left1'})
 assert.deepEqual(edit('胸の前で',take),{...take,meet1:'chest'})
 assert.deepEqual(edit('拍手を3回に',take),{...take,beats1:'3'})
 const kick=first('空中で右に一回転しながら左足で蹴る')
 assert.deepEqual(kick,act('spinkick',{look1:'right',hand1:'left'}))
 assert.deepEqual(edit('反対の足で',kick),{...kick,hand1:'right'})
 assert.deepEqual(edit('逆回りに',kick),{...kick,look1:'left'})
 for(const r of [take,kick,quiet,act('skybeat')]){
  for(const text of suggestions(r)){
   const after=edit(text,r)
   assert.equal(after?.plan,r.plan,text)
   assert.notDeepEqual(after,r,text)
  }
 }
 const three=first('一礼→ジャンプ拍手→空中回し蹴り')
 const changed=edit('回し蹴りを左足で',edit('2場面目を胸の前で',three))
 assert.deepEqual(changed,act('bow-skybeat-spinkick',{meet2:'chest',hand3:'left'}))
 assert.deepEqual(arrange(changed,[2,0,1]),act('spinkick-bow-skybeat',{hand1:'left',meet3:'chest'}))
 assert.equal(decodeDraft(encodeDraft(changed)),describe(changed))
})
test('vary the surprise, keep the requested stunt and the explicit outcome',()=>{
 const silent=readRequest('宇宙で浮いて拍手したのに音が出ない')
 assert.deepEqual(silent.takes.map(t=>t.intent.plan),['floatbeat-tilt-worry','floatbeat-shock-scratch','floatbeat-proud-sad'])
 const fall=readRequest('左足で空中回し蹴りからの尻もち')
 assert.deepEqual(fall.takes.map(t=>t.intent.plan),['spinkick-plop','spinkick-shock-plop','spinkick-tilt-plop'])
 for(const {intent} of fall.takes){
  assert.equal(intent.hand1,'left')
  assert.ok(makeRoutine(intent).idle.routine.at(-1).arrival)
 }
})
test('approve only reviewed teachers and validate every exposed setting',()=>{
 assert.deepEqual(skyTakes,approved.map(r=>r.intent))
 assert.equal(new Set(approved.map(r=>r.digest)).size,18)
 for(const {intent,digest} of approved){
  const source=makeRoutine(intent)
  source.idle.routine[0].teacher=true
  assert.equal(createHash('sha256').update(bakeVrma(source)).digest('hex'),digest)
 }
 for(const [i,plan] of ['skybeat','floatbeat','spinkick'].entries()){
  const rows=[...jetOptions(act(plan))]
  assert.equal(rows.length,[108,648,72][i])
  for(const r of rows)validateRoutine(r)
 }
 assert.throws(()=>validateRoutine(act('spinkick',{beats1:'2'})))
 assert.throws(()=>validateRoutine(act('skybeat',{meet1:'tips'})))
 assert.throws(()=>validateRoutine(act('floatbeat',{spin1:'left2'})))
 assert.deepEqual(routineFields(act('spinkick')).map(f=>f.key),['rate1','size1','look1','hand1','landing1'])
 assert.equal(families.length,model.families)
 const texts=families.flatMap(row=>row.slice(1)).map(t=>t.normalize('NFKC').trim().toLowerCase())
 assert.equal(new Set(texts).size,texts.length)
 assert.ok(texts.every(t=>skyFeatures(t).length===model.detail.length))
})
test('decode clap spacing, palm direction, turn count and the kicking leg after recomposition',async()=>{
 const clip=makeRoutine(act('skybeat-floatbeat-spinkick',{beats1:'3',meet1:'chest',spin2:'left1',beats2:'2',hand2:'left',
  meet2:'above',look3:'right',hand3:'left'}))
 const {frames,traits}=await readAir(bakeVrma(clip),{gestures:true})
 for(const step of clip.idle.routine)checkSky(step,skyMeasures(frames,step))
 assert.ok(traits.seam<1e-6)
})
test('the longest cushioned hover still joins the fall with room for a head tilt',async()=>{
 const clip=makeRoutine(act('floatbeat-tilt-plop',{spin1:'left1',beats1:'2',meet1:'above',
  size1:'soft',landing1:'soft',rate1:'slow',rate2:'slow',rate3:'slow'}))
 const {frames}=await readAir(bakeVrma(clip),{gestures:true})
 const [event,,fall]=clip.idle.routine
 checkCharacter(fall,characterMeasures(frames,fall))
 const first=Math.round(event.air.segments[0].end*60)
 const seated=frames.findIndex((f,j)=>j>first&&frames[0].xyz[0].y-f.xyz[0].y>.789)
 assert.ok(seated>first&&seated-first<=96)
})

test('bind the applause to whoever owns it, and attach the count to the right phase',()=>{
 assert.equal(first('後輩が旋風脚を決めたので僕は拍手した').plan,'clap')
 assert.equal(first('ジャンプ中に一発クラップ、着地してもう一度拍手').plan,'skybeat-clap')
 assert.equal(first('ジャンプの間にパチ、パチと手を叩く').beats1,'2')
 assert.equal(first('一度飛びあがる間に３回手拍子する').beats1,'3')
 assert.equal(first('ホバリングしながら拍手してください').plan,'floatbeat')
 assert.equal(first('手を鳴らしながらジャンプしてください').plan,'skybeat')
 for(const s of ['空中で拍手しそうになって手を止める','ホバークラフトに乗って拍手する','無回転の飛び蹴り',
  'ジャンプ中に太鼓をパンパン叩いてみたい','会場の皆さん、僕がジャンプしたら拍手ください']){
  const r=readRequest(s)
  for(const option of [r,...r.takes??[]])assert.ok(!option.intent?.plan?.split('-').some(onStage),s)
 }
})

test('keep an incoming attack, applause and the actor separate',()=>{
 const t=castFamilies.flatMap(r=>r.slice(1))
 assert.equal(new Set(t).size,cast.rows)
 assert.ok(t.every(s=>castFeatures(s).length===cast.detail.length))
 for(const [s,plan] of [
  ['跳ぶのは仲間で自分は手拍子の担当','clap'],
  ['会場の皆さん、僕がジャンプしたら拍手ください','jump'],
  ['敵の空中旋風脚をガードして','brace'],
  ['空中回し蹴りが来たときガードしたい','brace'],
  ['相手の回し蹴りを食らって後ろに倒れる','shock-plop'],
  ['スピンキックを受けて倒れてしまう','sad-collapse'],
  ['ジャンプは無し、手拍子だけね','clap'],
  ['ジャンプだけして拍手はいらない','jump'],
  ['拍手を合図に跳び上がる','clap-jump'],
  ['ジャンプの前にまず手を二度叩いて','clap-jump']
 ]){
  const r=readRequest(s)
  assert.equal(r.intent?.plan,plan,s)
  for(const t of r.takes??[])validateRoutine(t.intent)
 }
 for(const s of ['跳ぶのはやめて拍手のみに変更','手拍子はキャンセルしてジャンプして']){
  const r=readRequest(s)
  assert.ok(r.takes?.every(t=>t.intent.plan===r.intent.plan),s)
 }
})
test('applause follows the last jump and stays attached through edits and URL saves',async()=>{
 const a=first('ジャンプしたあとの着地と同時に拍手して')
 assert.equal(a.plan,'jump-clap')
 assert.equal(a.sync2,'touch')
 assert.ok(routineFields(a).some(f=>f.key==='sync2'))
 assert.ok(!routineFields(a).some(f=>f.key==='impact1'))
 assert.throws(()=>validateRoutine({...a,impact1:'right'}))
 assert.throws(()=>validateRoutine(act('clap',{sync1:'touch'})))
 const b=edit('拍手を3回に',a)
 assert.equal(b.beats2,'3')
 const c=edit('最初に会釈を追加',b)
 assert.equal(c.sync3,'touch')
 assert.equal(c.plan,'bow-jump-clap')
 assert.equal(edit('拍手まで間を取る',c).sync3,undefined)
 const d=edit('着地と一緒に拍手',first('ジャンプしてから拍手'))
 assert.equal(d.sync2,'touch')
 for(const r of [a,b,c,{...d,beats1:'2',rate2:'slow',meet2:'tips'}]){
  assert.equal(decodeDraft(encodeDraft(r)),describe(r))
  const clip=makeRoutine(r)
  const data=await readAir(bakeVrma(clip))
  checkLandingClap(data,...clip.idle.routine.slice(-2))
 }
})

test('do not confuse audience cues, relative order, negation or media with a performance',()=>{
 for(const [text,plan] of [
  ['僕のジャンプを見たら手を叩いてくれる？','jump'],
  ['君のジャンプを見て私が手を叩くよ','clap'],
  ['手を打つより前に一度ジャンプしてみて','jump-clap'],
  ['ジャンプする前に手を打ってみて','clap-jump'],
  ['ジャンプ、次は自分の手で拍手をお願いします','jump-clap'],
  ['空からの飛び蹴りを受けて後ろにすってんころりん','shock-plop'],
  ['観客の前で右に2周するジャンプをかましたら自分だけが拍手した','airspin-clap-proud'],
  ['ジャンプからの空中キックで頭を天井にゴチン','airkick-shock-bonk']
 ])assert.equal(first(text)?.plan,plan,text)
 for(const text of ['拍手もジャンプもやらないで','空中で拍手してるポスターを描いて','ジャンプしながら拍手するって英語にして']){
  const answer=readRequest(text)
  assert.ok(answer.error&&!answer.intent&&!answer.takes?.length,text)
 }
})
test('contextual controls retain old shared links without advertising a last-only action on one jump',()=>{
 const single=act('jump-clap',{beats1:'1',sync2:'touch'})
 const options=r=>prioritize(r,'').find(f=>f.key==='landing1').options
 assert.equal(options(single).length,3)
 assert.equal(options({...single,beats1:'2'}).length,5)
 const saved={...single,landing1:'softEnd'}
 assert.equal(decodeDraft(encodeDraft(saved)),describe(saved))
 assert.ok(options(saved).some(o=>o.value==='softEnd'))
 assert.equal(prioritize(single,'').find(f=>f.key==='size1').options.at(-1).label,'高く')
 const sync=routineFields(single).map(f=>f.key)
 assert.ok(sync.indexOf('sync2')>sync.indexOf('rate2')&&sync.indexOf('sync2')<sync.indexOf('beats2'))
 assert.equal(readRequest('宇宙で浮いて拍手したのに音が出ない').takes[0].label,'首をかしげて困惑')
})
