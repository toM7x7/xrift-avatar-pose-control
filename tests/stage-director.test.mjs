import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {readRequest} from '../service/request.mjs'
import {stageScores} from '../service/stage-scores.mjs'
import {validateRoutine,makeRoutine,routineFields} from '../src/authoring/routine.mjs'
import {decodeDraft,encodeDraft,describe} from '../service/draft.mjs'
import references from '../service/stage-plans.json' with {type:'json'}
import model from '../service/stage-model.json' with {type:'json'}
import acting from '../service/imagination.json' with {type:'json'}

const stories=['stories','figures'].flatMap(n=>JSON.parse(readFileSync(new URL('../scripts/director-'+n+'.json',import.meta.url))))
const anchors=JSON.parse(readFileSync(new URL('../scripts/stage-anchors.json',import.meta.url)))
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s。!?、,「」…]/g,'')

test('Colab director shares the frozen subword space and separates the two audit sets',async()=>{
 assert.equal(model.vocabSize,acting.tokens.length)
 assert.equal(model.revision,acting.revision)
 assert.equal(model.labels.length,23)
 assert.equal(Buffer.from(model.weights,'base64').length,(model.vocabSize+model.grams.length)*model.labels.length)
 assert.equal(model.rows,stories.flatMap(s=>s.texts).length)
 assert.equal(model.anchors,Object.values(anchors).flat().length)
 assert.deepEqual(references,stories.map(s=>s.plans))
 const captions=new Set([...stories.flatMap(s=>s.texts),...Object.values(anchors).flat()].map(norm))
 for(const [id,hash] of [['holdout','41ff7c1e124a9dd4a22b790fede155fb99ecd0b7fc9213e94a3a8fa58d9b8064'],['reserve','c746eaa678b568989455ad9d73d41aee1274d2046323bec1525ce2d174b8aa12']]){
  const url=new URL('../scripts/director-'+id+'.mjs',import.meta.url)
  const source=readFileSync(url,'utf8').replaceAll('\r\n','\n')
  assert.equal(createHash('sha256').update(source).digest('hex'),hash)
  const {cases}=await import(url)
  for(const [text] of Object.values(cases).flat())assert.ok(!captions.has(norm(text)))
 }
})

test('all supervised reference plans survive authoring and sharing',()=>{
 for(const group of references){
  assert.equal(new Set(group).size,3)
  for(const plan of group){
   const intent={motion:'routine',plan}
   assert.ok(makeRoutine(intent).idle.duration>0)
   assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
  }
 }
})

test('a figurative direction recovers two independent endpoints and editable variants',()=>{
 const text='空へ向かって噴き上がる間欠泉みたいに'
 const {start,end}=stageScores(text)
 assert.equal(start[0].key,'dip')
 assert.equal(end[0].key,'jump')
 assert.ok([...start,...end].every(x=>Number.isFinite(x.score)))
 const d=readRequest(text)
 assert.equal(d.directed,true)
 assert.equal(d.intent.plan,'dip-jump')
 assert.equal(new Set(d.takes.map(t=>t.intent.plan)).size,3)
 for(const {intent} of d.takes){
  validateRoutine(intent)
  assert.equal(intent.plan.split('-').at(-1),'jump')
  assert.ok(routineFields(intent).some(f=>f.key.startsWith('landing')))
 }
})

test('a missed cue can be played off three ways while named endings are kept',()=>{
 const {takes}=readRequest('自信満々に登場したら会場を間違えていた')
 assert.deepEqual(takes.map(t=>t.intent.plan.split('-').at(-1)),['scratch.turn','bow','wave'])
 assert.equal(takes[0].intent.size2,'soft')
 const forced=readRequest('優勝してバンザイ！そのまま力尽きて地面に倒れ込む')
 for(const {intent} of forced.takes){
  assert.equal(intent.plan.split('-')[0],'cheer')
  assert.equal(intent.plan.split('-').at(-1),'collapse')
 }
})

test('explicit body controls, exclusions and personal choices have priority',()=>{
 for(const [phrase,key,target] of [['首を左にかしげて','look1','left'],['首を右にかしげて','look1','right'],['ちょっと頭をかいて','size1','soft']]){
  const {intent}=readRequest(phrase)
  assert.equal(intent[key],target)
  validateRoutine(intent)
 }
 for(const t of ['手を振ってから瞬間移動','「感動した」を英語に訳してほしい','VRMAって何の略？','ただしジャンプはしないで'])assert.ok(!readRequest(t).directed)
 const phrase='噴き上がる間欠泉みたいな感じ'
 assert.ok(!readRequest(phrase,undefined,{lookup:()=> 'reject'}).directed)
})
