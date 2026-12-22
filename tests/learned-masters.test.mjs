import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeMaster} from '../src/authoring/masters.mjs'
import {makeMotion,parseMotion} from '../src/authoring/motion-intent.mjs'
import {learnedNames} from '../src/authoring/dynamic-intent.mjs'
import {readRequest} from '../service/request.mjs'
import {applyChanges} from '../service/controls.mjs'
import {describe,encodeDraft,decodeDraft} from '../service/draft.mjs'
import model from '../src/authoring/masters-v1.json' with {type:'json'}
import approved from '../scripts/master-acceptance.json' with {type:'json'}

test('approved takes only, tied to reviewed VRMA and predicted between training frames',()=>{
 assert.deepEqual(Object.keys(learnedNames).sort(),Object.keys(approved).sort())
 assert.deepEqual(Object.keys(model.tracks).sort(),Object.keys(approved).sort())
 const scene=new Scene(),body=createDetailedPoseFixture()
 scene.add(body.mesh);scene.updateMatrixWorld(true)
 const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
 try{
  for(const [motion,digest] of Object.entries(approved)){
   const a=makeMaster(motion),b=makeMotion({motion})
   assert.equal(createHash('sha256').update(bakeVrma(a)).digest('hex'),digest,motion)
   assert.equal(model.tracks[motion].digest,digest)
   assert.equal(b.idle.learned,motion)
   for(let i=1;i<120*a.idle.duration;i+=2){
    const x=sampleIdle(a,info,i/120),y=sampleIdle(b,info,i/120)
    for(const s of ['left','right']){
     const err=Math.hypot(...x.hands[s].position.map((v,j)=>v-y.hands[s].position[j]))
     assert.ok(err<.00055,motion+' wrist '+err)
     assert.deepEqual(x.feet[s],y.feet[s])
    }
   }
  }
 }finally{body.dispose()}
})

test('short prompts, pace controls, exact links, no unaudited IDs',()=>{
 for(const [motion,text] of Object.entries({
 R01:'遠くにいる友達に挨拶したい',R06:'名残惜しそうに手を振りたい',R11:'軽い相づちを打って',
 R12:'共感して二回うなずいて',R51:'通信が途中で止まったふりをして',R52:'驚いて思わず二度見して',
 A22:'ライブみたいに縦ノリで',A71:'左右にステップを踏んでダンスしたい'})){
  assert.deepEqual(readRequest(text).intent,{motion},text)
  for(const pace of [null,'slow','fast']){
   const intent=applyChanges({motion},{pace})
   assert.deepEqual(parseMotion(describe(intent)),intent)
   assert.deepEqual(readRequest(decodeDraft(encodeDraft(intent))).intent,intent)
  }
  assert.throws(()=>applyChanges({motion},{side:'left'}))
 }
 for(const motion of ['R49','A49','A53','A88'])assert.throws(()=>makeMotion({motion}))
 for(const [motion,text] of Object.entries(learnedNames)){
  for(const pace of [undefined,'slow','fast']){
   const intent={motion,...(pace&&{pace})}
   assert.deepEqual(parseMotion(describe(intent)),intent,text)
   assert.deepEqual(readRequest(decodeDraft(encodeDraft(intent))).intent,intent,text)
  }
 }
 for(const text of ['フリーズから拍手','二度見しない'])assert.ok(readRequest(text).error,text)
 assert.equal(readRequest('軽く一度うなずいて踊る').intent.plan,'nod-dance')
})

test('additional Japanese requests and out-of-scope instructions after review',()=>{
 const groups={
  R01:['少し遠くの仲間に挨拶したい','遠くまで届くように手を振って','やっほーって声をかける感じ'],
  R06:['去り際に名残惜しく手を振って','また会おうねってバイバイ','別れ際にもう一度手を振りたいな'],
  R11:['控えめに軽い相槌を打つ','一度だけ小さく頷いてほしい','話を聞いて軽く相づちを返す'],
  R12:['本当にわかるという顔で','二回しっかりうなずきたい','深く共感している雰囲気'],
  R51:['回線が固まったみたいにして','手を振る途中でフリーズさせたい','通信が途切れちゃった感じで'],
  R52:['信じられなくて二度見する','横を二度見てびっくり','思わず二度見しちゃった'],
  A22:['音楽に合わせて縦ノリしたい','膝で四拍リズムを取る','リズムに乗って縦のり'],
  A71:['左右にステップしながら踊って','ステップタッチを披露して','横にステップを踏んで踊りたい'],
  reject:['二度見はしないで','右手で拍手','土下座しながら二度見','二度見してから飛び跳ねる','その場で倒れる','縦ノリはやめて','ステップダンスのあとにお辞儀','フリーズせずに踊る','ステップしながら逆立ち','座って二回うなずいて','ステップを踏まないで','やっほーじゃなくて土下座']
 }
 for(const [gold,rows] of Object.entries(groups))for(const t of rows){
  const actual=readRequest(t).intent?.motion
  if(gold==='reject')assert.ok(!Object.hasOwn(learnedNames,actual),t)
  else assert.equal(actual,gold,t)
 }
 assert.ok(readRequest('座って二回うなずいて').error)
})
