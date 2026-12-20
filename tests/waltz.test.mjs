import {test} from 'node:test'
import {canAnimate,cueFor} from '../src/authoring/sprong.mjs'
import {stageExamples} from '../service/stage-examples.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readRequest} from '../service/request.mjs'
import {rankWaltz} from '../service/waltz-language.mjs'
import {waltzFeatures} from '../service/waltz-features.mjs'
import {explainTake,revise,suggestions} from '../service/consultation.mjs'
import {arrange} from '../service/scene-editor.mjs'
import {decodeDraft,describe,encodeDraft} from '../service/draft.mjs'
import {makeRoutine,routineFields,routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {waltzMeasures,checkWaltz} from '../scripts/waltz-metrics.mjs'
import {waltzTakes} from '../scripts/waltz-gallery.mjs'
import model from '../service/waltz-model.json' with {type:'json'}
import approved from '../scripts/waltz-approved.json' with {type:'json'}
import families from '../scripts/waltz-stories.json' with {type:'json'}

const act=(plan,fields={})=>({motion:'routine',plan,...fields})
const lead=fields=>act('dance',{role1:'lead',...fields})
const follow=fields=>act('dance',{role1:'follow',...fields})
const edit=(s,r)=>revise(s,r)?.intent
const first=s=>readRequest(s).intent

test('the stage examples go through free text, including punch lines and hand choice',()=>{
 const goals=[
  act('hero',{spin1:'right1',hand1:'left'}),
  act('hero',{hand1:'left',role1:'sting',size1:'soft'}),
  act('hero',{hand1:'left',role1:'burst',size1:'strong'}),
  act('kneel',{hand1:'left',hold1:'long'}),
  act('kneel',{hand1:'left',rate1:'slow',role1:'vow'}),
  act('hero-kneel',{role1:'burst',role2:'vow'}),
  act('kneel-cheer'),act('kneel-sad'),act('kneel-dance',{role2:'lead'}),
  lead(),follow(),lead({rate1:'slow',beats1:'2'})
 ]
 assert.equal(new Set(stageExamples.map(([label])=>label)).size,goals.length)
 for(const [i,[label,s]] of stageExamples.entries()){
  const director=readRequest(s)
  assert.deepEqual(director.intent,goals[i],label)
  assert.equal(new Set(director.takes.map(t=>t.intent.plan)).size,3,label)
 }
 assert.equal(first('ヒーロー着地、でも手が痛い')?.role1,'sting')
 assert.equal(first('誘われてもワルツには参加しません')?.plan,'refuse')
 assert.notEqual(first('押し入れから飛び出して驚かす')?.plan,'hero')
})

test('separate an invitation from a dance, a partner, a spectator and an unrelated rhythm',()=>{
 for(const [s,r] of [
  ['ワルツ',lead()],
  ['後退からのワルツ',follow()],
  ['リードは任せた！二人で踊ろう',follow()],
  ['向こうがリードして私はついて行く舞踏会',follow()],
  ['大股の社交ダンスを速く',lead({size1:'strong',rate1:'fast'})],
  ['社交ダンスの受け側を12歩',follow({beats1:'2'})],
  ['ワルツに誘ってから一緒に踊る',act('kneel-dance',{role2:'lead'})],
  ['片膝でお誘い→ワルツ',act('kneel-dance',{role2:'lead'})],
  ['ワルツに誘いたいのでひざまずく',act('kneel')],
  ['ワルツ→拍手',act('dance-clap',{role1:'lead'})],
  ['お辞儀→ワルツ→一礼',act('bow-dance-bow',{role2:'lead'})],
  ['土下座→ワルツ→片膝でプロポーズ',act('dogeza-dance-kneel',{role2:'lead'})]
 ]){
  const {intent,takes}=readRequest(s)
  assert.deepEqual(intent,r,s)
  assert.equal(new Set(takes.map(t=>t.intent.plan)).size,3,s)
  for(const {intent:take} of takes){
   validateRoutine(take)
   assert.equal(decodeDraft(encodeDraft(take)),describe(take))
   const dance=take.plan.split('-').indexOf('dance')
   if(dance!==-1)assert.equal(take['role'+(dance+1)],r.role1??r.role2)
  }
 }
 assert.equal(first('ペアダンスを見て拍手する')?.plan,'clap')
 for(const s of ['ワルツは禁止','円舞曲を調べて','ダンスでミスった相方を励まそう','王冠を拾ってダンス','ヒップホップの激しいダンス']){
  assert.ok(!first(s)?.plan?.split('-').some((id,i)=>id==='dance'&&first(s)['role'+(i+1)]),s)
 }
 assert.ok(readRequest('ボックスステップを5回').error)
})

test('keep contact constraints during variations and distinguish a cue from a dance',()=>{
 for(const r of [act('hero'),act('kneel'),lead(),follow(),act('kneel-dance',{role2:'lead'})]){
  assert.equal(canAnimate(r),false)
  for(const stage of makeRoutine(r).idle.routine)assert.equal(cueFor(stage),undefined)
 }
 assert.equal(canAnimate(act('dance')),true)
 assert.equal(canAnimate(act('wave-dance',{role2:'lead'})),true)
 // The conductor now has an editable meter. A waltz can be the score
 // on the stand or a dance with the conductor as the partner.
 assert.deepEqual(first('三拍子に合わせて指揮をしてほしい'),act('conduct',{meter1:'3'}))
 assert.deepEqual(first('ワルツの指揮をして'),act('conduct',{meter1:'3'}))
 assert.deepEqual(first('指揮者とワルツを踊りたい'),lead())
 for(const [s,side,last] of [
  ['バイオリンの生演奏に合わせてワルツを踊る','lead'],
  ['タクトを振る相方に合わせて二人で踊る側、私はワルツ','lead'],
  ['フィドルに合わせて後退からワルツを踊る','follow'],
  ['指揮者とワルツを踊ってからお辞儀','lead','bow']
 ]){
  const {takes}=readRequest(s)
  assert.equal(new Set(takes.map(x=>x.intent.plan)).size,3,s)
  for(const {intent:r} of takes){
   const acts=r.plan.split('-')
   assert.equal(r['role'+(acts.indexOf('dance')+1)],side,s)
   assert.ok(!acts.some(id=>id==='conduct'||id==='violin'))
   if(last)assert.equal(acts.at(-1),last)
  }
 }
 assert.equal(first('会場のダンスを眺めつつ乾杯')?.motion,'R48')
 assert.equal(first('ダンスはせずに手拍子だけ')?.plan,'clap')
 assert.equal(first('片膝をついた家来にこっくりとうなずいてみせる')?.plan,'nod')
 assert.equal(first('いきなり膝をつかれた姫が驚く')?.plan,'shock')
 assert.equal(first('押し入れから飛び出して驚かす')?.plan,'star')
 assert.equal(first('もう一曲踊りませんかと手を差し出す')?.plan,'kneel')
 assert.equal(first('踊りのリーダーは自分がやります')?.role1,'lead')
 assert.equal(first('フォローは向こう、二人でワルツ')?.role1,'lead')
 assert.equal(first('激しいダンスはやめといて'),undefined)
 assert.equal(first('ヒーロー着地、でも手が痛い')?.role1,'sting')
})

test('edit one step without resetting the role, tempo or other scenes',()=>{
 const start=act('kneel-dance',{hand1:'left',role2:'lead',rate2:'slow'})
 const expected={...start,role2:'follow'}
 assert.deepEqual(edit('ワルツを後退から',start),expected)
 assert.deepEqual(edit('2場面目を12歩に',expected),{...expected,beats2:'2'})
 assert.deepEqual(edit('2場面目の歩幅を広げて',expected),{...expected,size2:'strong'})
 assert.deepEqual(edit('もう一回',lead()),lead({beats1:'2'}))
 assert.deepEqual(edit('18歩に',follow()),follow({beats1:'3'}))
 assert.ok(revise('4回に',lead()).error)
 assert.ok(revise('24歩に',lead()).error)
 assert.ok(revise('もう1回',lead({beats1:'3'})).error)
 assert.deepEqual(edit('リズムダンスに戻す',lead()),act('dance'))
 assert.deepEqual(edit('ワルツにして',act('dance')),lead())
 assert.deepEqual(arrange(start,[1,0]),act('dance-kneel',{role1:'lead',rate1:'slow',hand2:'left'}))
 assert.deepEqual(routineFields(lead()).map(f=>f.label),['踊り方','速さ','歩幅','6歩の繰り返し'])
 assert.equal(explainTake(start),routineText(start))
 for(const hint of suggestions(start)){
  const result=edit(hint,start)
  assert.equal(result?.hand1,'left',hint)
  assert.notDeepEqual(result,start,hint)
 }
})

test('match the trained dance encoder and the reviewed motion inventory',()=>{
 assert.equal(model.families,families.length)
 assert.equal(model.rows,families.length*4)
 for(const s of ['社交ダンス','招待のポーズ','ワルツのフォローをする','手を振ろう']){
  assert.equal(waltzFeatures(s).length,model.detail.length)
  assert.ok(rankWaltz(s).every(r=>Number.isFinite(r.score)))
 }
 assert.deepEqual(approved.map(row=>row.intent),waltzTakes)
 assert.equal(new Set(approved.map(row=>row.digest)).size,10)
 for(const {intent,digest} of approved){
  const clip=makeRoutine(intent)
  clip.idle.routine[0].waltz.teacher=true
  assert.equal(createHash('sha256').update(bakeVrma(clip)).digest('hex'),digest)
 }
})

test('opposite partners move on the same beat and keep the supporting toe planted',async()=>{
 for(const extra of [{},{rate1:'fast',size1:'strong',beats1:'3'}]){
  const actors=[]
  for(const r of [lead(extra),follow(extra)]){
   const clip=makeRoutine(r),step=clip.idle.routine[0]
   const {frames,traits}=await readAir(bakeVrma(clip))
   assert.ok(traits.seam<1e-6&&traits.maxStep<12)
   checkWaltz(step,waltzMeasures(frames,step))
   actors.push({frames,step})
  }
  const [{frames:a,step},{frames:b}]=actors
  const hz=Math.round(step.waltz.step*60)
  assert.equal(a.length,b.length)
  for(let i=2.5*hz;i<=(2.5+step.beats*6)*hz;i++){
   const p=a[i].xyz[2],q=b[i].xyz[3]
   assert.ok(Math.abs(p.x+q.x)<.0001&&Math.abs(p.y-q.y)<.0001)
   assert.ok(p.z+q.z>.648&&p.z+q.z<.683)
  }
 }
})
