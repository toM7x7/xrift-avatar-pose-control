import assert from 'node:assert/strict'
import test from 'node:test'
import {readRequest} from '../service/request.mjs'
import {revise,suggestions} from '../service/consultation.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'
import {strideGuide,reviseStride} from '../service/stride-controls.mjs'
import {strideExamples} from '../service/stage-examples.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {makeRoutine,routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {strideAt} from '../src/authoring/stride-poses.mjs'
import {strideTakes,firstTakes} from '../scripts/stride-gallery.mjs'
import {strideScenes} from '../scripts/stride-scenes.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {checkStride,strideMeasures} from '../scripts/stride-metrics.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

function play(text,expected){
 const reply=readRequest(text)
 assert.ok(reply.intent,text+' '+reply.error)
 validateRoutine(reply.intent)
 for(const [name,want] of Object.entries(expected))assert.equal(reply.intent[name]??null,want,text+' '+name)
 return reply
}

const take=(plan,opts)=>({motion:'routine',plan,...opts})

// Check no *other* instruction was inferred. E.g. 跳びして must
// not be a shoe hitting the rope, and 回して can be a count.
test('preserve a plain request across endings, counts and spelling',()=>{
 const forms=[['縄跳び'],['とびなわ'],['エアなわとび'],['前とび'],['短縄'],['跳縄'],['ジャンプロープ'],['前跳び'],['二重跳び','double'],['にじゅうとび','double'],['ダブルアンダー','double'],['クロス跳び','cross'],['あやとび','cross'],['交差飛び','cross'],['駆け足跳び','step'],['走りとび','step'],['交互とび','step'],['足踏み跳び','step']]
 const tail=['','して','しよう','しながら前へ','したいな','してほしい','してよ','し続けて','してから一礼','を','お願い','をやって','練習','が得意なんです']
 for(const [skill,role1] of forms)for(const end of tail)for(const beats of ['','1','2','3','8']){
  const phrase=skill+(beats?beats+'回':'')+end
  const plan=end.includes('一礼')?'skip-bow':'skip'
  const intent=take(plan,{...role1&&{role1},...beats&&{beats1:beats}})
  assert.deepEqual(readRequest(phrase).intent,intent,phrase)
 }
 play('二重とびをしたら足にばしっと当たった',{plan:'skip',role1:'double',landing1:'snag'})
})

test('read jump, grip, step and turn counts independently',()=>{
 play('二重跳びを３回',{plan:'skip',role1:'double',beats1:'3'})
 play('一回のジャンプで縄を二周、これを5回',{plan:'skip',role1:'double',beats1:'5'})
 play('左腕を上に交差跳びを四回、右足に引っかかる',{plan:'skip',role1:'cross',hand1:'left',foot1:'right',landing1:'snag',beats1:'4'})
 play('空中を左脚から6歩走りながら右へ一周',{plan:'skyrun',hand1:'left',spin1:'right1',beats1:'6'})
 play('月面みたいに大股で空を走る',{plan:'skyrun',role1:'moon'})
 play('崖から飛び出して空を走り、下を見て大慌て',{plan:'skyrun',landing1:'panic'})
 play('縄跳びを二回してから空を三歩走る',{plan:'skip-skyrun',beats1:'2',beats2:'3'})
 for(const text of ['縄跳びの方法を調べて','縄跳びで回す係をする','ピアノの二重奏','交差点を右に曲がる','空を走る星を見る','空港へ走る','空を走るのはやめて','空を走ってる友達を撮る']){
  const reply=readRequest(text)
  for(const row of [reply,...reply.takes??[]])assert.doesNotMatch(row.intent?.plan??'',/skip|skyrun/,text)
 }
 // More skips than one scene holds are spread over several.
 play('二重跳びを十回',{plan:'skip-skip',role1:'double',role2:'double',beats1:'8',beats2:'2'})
 assert.match(readRequest('縄跳びを三十回').error??'',/24回まで/)
 assert.match(readRequest('空中を1歩走って').error??'',/2〜8/)
})
test('suggest different endings without undoing the specified outcome',()=>{
 for(const [name,text] of strideExamples){
  const reply=readRequest(text)
  assert.ok(reply.intent,name+' '+reply.error)
  assert.ok(reply.intent.plan.split('-').some(id=>id==='skip'||id==='skyrun'),name)
  const plans=reply.takes.map(x=>x.intent.plan)
  assert.equal(plans[0],reply.intent.plan)
  assert.equal(new Set(plans).size,text.includes('だけ')?1:3,name+' '+plans)
  for(const row of reply.takes)validateRoutine(row.intent)
 }
 const {takes}=play('左へ回りつつ空を走っていたら足場が消えた',{plan:'skyrun',spin1:'left1',landing1:'panic'})
 assert.ok(takes.every(({intent})=>intent.landing1==='panic'&&intent.spin1==='left1'))
 const normal=play('交差跳びを失敗なしで',{plan:'skip',role1:'cross',landing1:null})
 assert.ok(normal.takes.every(({intent})=>!intent.landing1))
})

test('every take has a unique description, a reversible link and three working edits',()=>{
 const examples=[...strideTakes,...strideScenes]
 assert.equal(examples.length,88)
 assert.equal(new Set(examples.map(routineText)).size,88)
 for(const src of [...examples,take('wave-skip-skyrun-bow-skip-collapse'),take('wave-skyrun-bow-skip-skyrun-skip')]){
  assert.match(strideGuide(src),/縄は表示|その場で演じる/)
  assert.equal(decodeDraft(encodeDraft(src)),describe(src))
  const options=suggestions(src)
  assert.equal(options.length,3)
  const revised=new Set()
  for(const text of options){
   const reply=revise(text,src)
   assert.ok(reply?.intent,JSON.stringify(src)+' '+text+' '+reply?.error)
   validateRoutine(reply.intent)
   assert.notDeepEqual(reply.intent,src,text)
   const label=routineText(reply.intent)
   assert.notEqual(label,routineText(src),text)
   revised.add(label)
  }
  assert.equal(revised.size,3,routineText(src))
 }
})

test('the first foot, the top hand and the caught shoe are independent',()=>{
 const r=take('wave-skip-skyrun',{role2:'cross',hand2:'left',landing2:'snag',foot2:'right',spin3:'left1',beats3:'5'})
 const adjust=(text,src)=>revise(text,src).intent
 const s=adjust('2場面目を7回にして',r)
 assert.deepEqual(s,{...r,beats2:'7'})
 const t=adjust('最後の場面を月面で大股で',s)
 assert.deepEqual(t,{...s,role3:'moon'})
 const u=adjust('2場面目の失敗なし',t)
 const {landing2,foot2,...remaining}=t
 assert.deepEqual(u,remaining)
 // With no saved foot yet, editing one arm or one leg does not
 // silently mirror the other. Migrating to a single side keeps the shoe.
 const original=take('skip',{role1:'cross',hand1:'left',landing1:'snag'})
 const right=applyChanges(original,{hand1:'right'})
 assert.equal(right.foot1,'left')
 assert.equal(applyChanges(right,{role1:'double'}).hand1,'left')
 const failedStep=take('skip',{role1:'step',hand1:'left'})
 const foot=adjust('右足に引っかかる',failedStep)
 assert.deepEqual(foot,{...failedStep,landing1:'snag',foot1:'right'})
 assert.deepEqual(adjust('左足にひっかかる',foot),{...foot,foot1:'left'})
 const basic=applyChanges(u,{role2:null})
 assert.equal(basic.hand2,undefined)
 assert.equal(basic.beats3,'5')
 assert.ok(reviseStride('交差跳びに変更',take('skip-skip')).error)
 const ids=r=>adjustmentFields(r).map(f=>f.key).sort()
 assert.deepEqual(ids(take('skip')),['beats1','landing1','rate1','role1','size1'])
 assert.deepEqual(ids(take('skyrun')),['beats1','hand1','landing1','rate1','role1','size1','spin1'])
 assert.throws(()=>validateRoutine(take('skip',{spin1:'left1'})))
 assert.throws(()=>validateRoutine(take('skyrun',{beats1:'1'})))
})

test('read pace, subject, chronology and the part that is alternating',()=>{
 for(const [a,b,hand1] of [['左','右','left'],['右','左','right']]){
  for(const phrase of [a+'の手を'+b+'手の上に',b+'手を'+a+'手の下に',b+'腕の上に'+a+'手をのせる',a+'手を上に',b+'手を下に']){
   play(phrase+'してあやとび',{plan:'skip',role1:'cross',hand1})
  }
 }
 play('エアなわとび、はやめに',{plan:'skip',rate1:'fast',landing1:null})
 play('両腕を入れ替えながら縄をとぶ',{plan:'skip',role1:'cross'})
 play('足を交替するなわとび',{plan:'skip',role1:'step'})
 play('なわとびをみっつ',{plan:'skip',beats1:'3'})
 play('夜空を走ったあとで一礼',{plan:'skyrun-bow'})
 play('お辞儀、雲を走った後に',{plan:'skyrun-bow'})
 for(const text of ['短縄はやめてね','縄跳びをやめて会釈','二重とびは決してしない','エアなわとびをする仲間に声援','宇宙を駆ける光を眺めている','着地寸前に右手を床につき光線を撃つ','両腕でバランスを取る途中で落下を回避']){
  const r=readRequest(text)
  for(const option of [r,...r.takes??[]])assert.ok(!option.intent?.plan?.split('-').some(k=>['skip','skyrun'].includes(k)),text)
 }
})

test('removing a specific accident leaves other endings open',()=>{
 for(const text of ['空中ラン、失敗はなし','雲の上を走る、落ちるオチ不要','空を駆ける、足場が消えるオチは抜き','縄跳びでミスは無し','二重跳び、引っかかるオチは抜き']){
  const {takes}=readRequest(text)
  assert.equal(new Set(takes.map(t=>t.intent.plan)).size,3,text)
  for(const {intent} of takes)assert.ok(!intent.landing1,text)
 }
 for(const text of ['空中ランだけ','前跳びのみ','クロス跳び、オチは抜き']){
  assert.equal(readRequest(text).takes.length,1,text)
 }
})

test('combine leading side, cross, shoe, running turn, ending and explicit cancellation',()=>{
 const all=[]
 const role=(type,i='1')=>type?{['role'+i]:type}:{}
 const push=(t,props={},plan='skip')=>all.push([t,{motion:'routine',plan,...props}])
 const cc=[['右','right'],['左','left']]
 const rhythms=[['速く','fast'],['ゆっくり','slow'],['',null]]
 for(const [ja,h] of cc)for(const [ja2,f] of cc)for(const [speed,rate1] of rhythms){
  const pace=rate1?{rate1}:{}
  const n=h===f?'3':'6'
  const opposite=ja==='右'?'左':'右'
  for(const arm of [ja+'手が上になるようにして',opposite+'腕を下にして',ja+'手を'+opposite+'腕の上にして',opposite+'の手の上に'+ja+'手をのせて']){
   for(const technique of ['交差跳び','あやとび','クロス跳び']){
    const skill=speed+arm+technique+'を'+n+'回'
    const props={...pace,beats1:n,role1:'cross',hand1:h}
    push(skill,props)
    push(skill+'、最後に'+ja2+'足に引っかかる',{...props,foot1:f,landing1:'snag'})
   }
  }
  for(const running of ['足踏みとび','かけ足跳び','交互とび']){
   const skill=ja+'脚から'+speed+running+n+'回'
   const props={...pace,role1:'step',hand1:h,beats1:n}
   push(skill,props)
   push(skill+'の後で'+ja2+'の靴にひっかかる',{...props,landing1:'snag',foot1:f})
  }
  for(const key of ['skyrun','moon']){
   const s=speed+ja+'足から'+(key==='moon'?'月面で':'宙を')+n+'歩走りながら'+ja2+'に一回転'
   const props={...pace,...role(key==='moon'?'moon':null),spin1:f+'1',hand1:h,beats1:n}
   for(const [end,fin] of [['',{}],['、足場が消えた',{landing1:'panic'}],['、足場は消えない',{}],['、普通に着地',{}]]){
    push(s+end,{...props,...fin},'skyrun')
    push(s+end+'→お辞儀',{...props,...fin},'skyrun-bow')
   }
  }
 }
 for(const [tech,kind] of [['交差跳び','cross'],['あや飛び','cross'],['足踏みとび','step'],['ダブルアンダー','double'],['前とび',null],['縄跳び',null]]){
  for(const [jp,rate1] of [['はやめに','fast'],['急いで','fast'],['スローで','slow'],['遅めに','slow']]){
   for(const end of ['','！','、失敗なし','、最後に一礼']){
    push(tech+'、'+jp+end,{...role(kind),rate1},end.includes('一礼')?'skip-bow':'skip')
   }
  }
  for(const no of ['はやめて','はもうやめて','をせずに','をしないで','はやめにして','を辞めて','はせずに','やらないで','をパスして']){
   for(const next of ['会釈','ジャンプ','腕を広げる'])all.push([tech+no+next,null])
  }
 }
 for(const [text,want] of all){
  const reply=readRequest(text)
  if(want)assert.deepEqual(reply.intent,want,text)
  else for(const opt of [reply,...(reply.takes??[])])assert.ok(!opt.intent?.plan?.split('-').some(k=>['skip','skyrun'].includes(k)),text)
 }
})

test('the ten fitted movement curves drive the VRMA under ordinary and extreme settings',async()=>{
 for(const key of ['basic','double','cross','step','snag','sprint','moon','alarm','windup','settle']){
  const pose=strideAt(key,.416)
  assert.equal(pose.length,41)
  assert.ok(pose.every(Number.isFinite)&&pose.some(v=>Math.abs(v)>.1))
 }
 for(const intent of [...firstTakes,
  take('skip',{role1:'double',rate1:'slow',beats1:'2',size1:'soft'}),
  take('skip',{role1:'cross',rate1:'fast',size1:'strong',hand1:'left',landing1:'snag',foot1:'right'}),
  take('skyrun',{role1:'moon',hand1:'left',size1:'soft',beats1:'7',rate1:'fast',spin1:'left1',landing1:'panic'}),
  take('skip-skyrun',{role1:'step',beats1:'2',beats2:'3',spin2:'right1'}),
  ...['balance','star','worry','plop','airspin','dogeza','bow'].map(k=>take('skip-'+k,{beats1:'1'}))]){
  const clip=makeRoutine(intent)
  const motion=await readAir(bakeVrma(clip),{gestures:true,balance:true,music:true})
  for(const step of clip.idle.routine){
   if(!step.strides)continue
   const m=strideMeasures(motion.frames,step)
   checkStride(motion,step,m)
  }
 }
})

test('recognize who turns what and when the floor disappears',()=>{
 for(const hand of ['両手首','握った手首','左右の手首']){
  const sample='一回飛び上がって'+hand+'で二回転'
  play(sample,{plan:'skip',beats1:'1',role1:'double',landing1:null})
 }
 play('たった一回の二重跳びでドヤッ',{plan:'skip-proud',beats1:'1',role1:'double'})
 play('月面を歩幅を広くしてジョギング',{plan:'skyrun',role1:'moon'})
 play('空中を走って道が消えちゃった',{plan:'skyrun',landing1:'panic'})
 play('空中を走って消えたのは雲の向こうの飛行機',{plan:'skyrun',landing1:null})
 for(const text of ['短縄の素材は何ですか','僕は空を走る列車に敬礼する','宙を二回転してから手を振る','短縄を回す役','二重とびを決めた親友に拍手','あの子が空を走ったので僕は拍手']){
  const reply=readRequest(text)
  assert.ok(!reply.intent?.plan?.split('-').some(k=>['skip','skyrun'].includes(k)),text)
 }
})
