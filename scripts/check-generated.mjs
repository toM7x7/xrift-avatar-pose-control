import {pulseDefaults,pulseStory} from './pulse-expected.mjs'
import {pulseMoves} from '../src/authoring/pulse.mjs'
const pulse=r=>r?.plan?.split('-').some(id=>pulseMoves.includes(id))
let pulseCount=0,pulseChoices=0,pulseNeg=0
import {strideDefaults} from './stride-expected.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
const stride=r=>r?.plan?.split('-').some(id=>strideMoves.includes(id))
import {stringMoves} from '../src/authoring/strings.mjs'
const strings=r=>r?.plan?.split('-').some(id=>stringMoves.includes(id))
import {courtMoves} from '../src/authoring/court.mjs'
const game=r=>r?.plan?.split('-').some(id=>courtMoves.includes(id))
import {isEndingPlan,endings} from '../service/air-endings.mjs'
function endingMatch(first,other,n){
 const start=r=>r.plan.split('-').slice(0,n).join('-')
 if(start(first)!==start(other)||!Object.entries(first).filter(([k])=>Number(k.at(-1))<=n).every(([k,v])=>other[k]===v))return false
 const close=r=>r.plan.split('-').slice(n).join('-')
 const family=Object.values(endings).find(paths=>paths.some(([,path])=>path===close(first)))
 if(family&&family.some(([,path])=>path===close(other)))return true
 return isEndingPlan(6-n,close(first))&&isEndingPlan(6-n,close(other))&&first.plan.split('-').at(-1)===other.plan.split('-').at(-1)
}
// Re-read each scenario after changing the director. Do not reuse numeric
// reports if the motion generator, reviewer, baking or playback has changed.
import {readFileSync as read,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {hasContact} from './contact-check.mjs'
import {readRequest} from '../service/request.mjs'
import {hasAerial} from '../service/air-directives.mjs'
import {onStage} from '../src/authoring/sky-basis.mjs'
import {isJet} from '../src/authoring/jet.mjs'
import {hasCharacter} from '../src/authoring/character-actions.mjs'
import {hasMime} from '../src/authoring/mime.mjs'
import {hasReaction} from '../service/reaction-language.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'
const key=r=>JSON.stringify(Object.entries(r).sort(([a],[b])=>a.localeCompare(b,'en')))
const args=process.argv.slice(2)
// Also allow auditing the exact physical outputs from a study with
// imperfect text matching. Always count and print semantic differences.
const observed=args.includes('--observed'),disagreements=[]
const names=args.filter(s=>s.startsWith('air-'))
const reports=args.filter(s=>s.startsWith('--out=')).map(s=>s.slice(6))
assert.ok(names.length&&reports.length)
const records=new Map()
for(const folder of reports){
 assert.match(folder,/^[a-z0-9-]+$/i)
 const path='artifacts/air/'+folder+'/'
 for(const file of readdirSync(path).filter(x=>/^[0-9]+\.json$/.test(x))){
  for(const row of JSON.parse(read(path+file,'utf8'))){
   assert.deepEqual(row.issues,[],key(row.intent))
   const id=key(row.intent)
   if(records.has(id))assert.equal(records.get(id).digest,row.digest,id)
   records.set(id,row)
  }
 }
}
// Find each requested scene (including directional and timing controls)
// in order after insertions. A multi-scene request also fixes its ending.
function includesPerformance(first,other){
 const expected=first.plan.split('-'),candidate=other.plan.split('-')
 const options=(settings,n)=>Object.fromEntries(Object.entries(settings)
  .filter(([k])=>k.endsWith(String(n))).map(([k,v])=>[k.slice(0,-1),v]))
 let at=0
 for(const [i,act] of expected.entries()){
  const values=options(first,i+1)
  while(at<candidate.length){
   const next=options(other,at+1)
   if(candidate[at]===act&&Object.entries(values).every(([k,v])=>next[k]===v))break
   at++
  }
  if(at===candidate.length)return false
  at++
 }
 return expected.length===1||at===candidate.length||expected.at(-1)==='balance'
}
const inverted=r=>r?.plan?.split('-').some(id=>id==='invert'||id==='gravity')
let strideCount=0,strideChoices=0,strideNeg=0
let stringCount=0,stringChoices=0,stringNeg=0
let throws=0,courtChoices=0,courtNeg=0
let inversions=0,invertChoices=0,invertNeg=0
let saves=0,savedVariants=0,balanceNeg=0
const recovery=r=>r?.plan?.split('-').includes('balance')
const music=r=>r?.plan?.split('-').some(id=>id==='violin'||id==='conduct')
let concerts=0,musicNeg=0
const waltz=r=>r.plan?.split('-').some((id,i)=>id==='dance'&&['lead','follow'].includes(r['role'+(i+1)]))
let dances=0,waltzNeg=0
const supported=s=>s==='hero'||s==='kneel'
let heroes=0,heroAlt=0,heroNeg=0,helpAsAlternative=0
let flights=0,flightChoices=0,sky=0,skyChoices=0,skyNeg=0
const main=new Set(),all=new Set(),moves=new Set(),missing=[]
let positives=0,alternatives=0,distinct=0,airNeg=0,reactNeg=0,mimeNeg=0,contactNeg=0,characterNeg=0,jetNeg=0,triples=0,stories=0,storyControls=0
for(const name of names){
 assert.match(name,/^air-[a-z0-9-]+$/)
 for(const [i,[group,text,want,opts={}]] of JSON.parse(read('scripts/'+name+'.json','utf8')).entries()){
  const id=name+' '+i
  const {intent,takes=[]}=readRequest(text)
  const variants=[...new Map([intent,...takes.map(t=>t.intent)].filter(Boolean).map(r=>[key(r),r])).values()]
  if(want==='!pulse'){
   pulseNeg++
   for(const r of variants)assert.ok(!pulse(r),id+' unexpected switch of emotion or time hold')
   continue
  }
  if(want==='!stride'){
   strideNeg++
   for(const r of variants)assert.ok(!stride(r),id+' unexpected jump rope or sky run')
   continue
  }
  if(want==='!strings'){
   stringNeg++
   for(const r of variants)assert.ok(!strings(r),id+' unexpected puppet, camera or flight')
   continue
  }
  if(want==='!court'){
   courtNeg++
   for(const r of variants)assert.ok(!game(r),id+' unexpected ball game')
   continue
  }
  if(want==='!invert'){
   invertNeg++
   for(const r of variants)assert.ok(!inverted(r),id+' unexpected inversion')
   continue
  }
  if(want==='!balance'){
   balanceNeg++
   for(const r of variants)assert.ok(!recovery(r),id+' unexpected recovery')
   continue
  }
  if(want==='!music'){
   musicNeg++
   for(const r of variants)assert.ok(!music(r),id+' unexpected performance')
   continue
  }
  if(want==='!waltz'){
   waltzNeg++
   for(const r of variants)assert.ok(!waltz(r),id+' unexpected ballroom performance')
   continue
  }
  if(want==='!hero'){
   heroNeg++
   for(const r of variants)assert.ok(!r.plan?.split('-').some(supported),id+' unexpected kneel '+r.plan)
   continue
  }
  if(want==='!sky'){
   skyNeg++
   for(const r of variants)assert.ok(!r.plan?.split('-').some(onStage),id+' unexpected mid-air activity '+r.plan)
   continue
  }
  if(want==='!jet'){
   jetNeg++
   for(const r of variants)assert.ok(!r.plan?.split('-').some(isJet),id+' unexpected flight '+r.plan)
   continue
  }
  if(want==='!character'){
   characterNeg++
   for(const r of variants)assert.ok(!hasCharacter(r.plan),id+' unexpected acting '+r.plan)
   continue
  }
  if(want==='!contact'){
   contactNeg++
   for(const r of variants)assert.ok(!hasContact(r),id+' unexpected contact '+r.plan)
   continue
  }
  if(want==='!'||want==='!response'||want==='!mime'){
   if(want==='!')airNeg++
   else if(want==='!mime')mimeNeg++
   else reactNeg++
   for(const r of variants)assert.ok(!(want==='!'?hasAerial:want==='!mime'?hasMime:hasReaction)(r.plan),id+' unexpected alternative '+r.plan)
   continue
  }
  positives++
  assert.ok(intent?.plan,id+' missing routine')
  if(intent.plan!==want||Object.entries(pulseDefaults(want,strideDefaults(want,opts))).some(([k,v])=>(intent[k]??null)!==v))
   disagreements.push({id,want,opts,intent})
  main.add(key(intent))
  alternatives+=variants.length-1
  const plans=new Set(variants.map(r=>r.plan))
  if(plans.size>=3)distinct++
  if(variants.length>=3)triples++
  // In the absence of an explicit knee or instruction to get low, a
  // standing helping hand is also feasible. Count it as a top-1 miss
  // when the test asks for a kneel, and require that exact alternative.
  if(want==='kneel'&&intent.plan==='comfort'){
   assert.equal(plans.size,3,id+' expected distinct options')
   assert.ok(variants.some(r=>r.plan==='kneel'&&
    Object.entries(opts).every(([k,v])=>(r[k]??null)===v)),id+' absent kneeling option')
   assert.equal(variants.filter(r=>includesPerformance(intent,r)).length,2,id+' lost helping response')
   helpAsAlternative++
  }else if(want.split('-').some(supported)){
   heroes++
   if((intent.plan.split('-').length===6||plans.size===3)&&variants.every(v=>includesPerformance(intent,v)))heroAlt++
   else console.log('Landing variation changed',id,variants.map(v=>v.plan))
  }
  if(pulse(intent)){
   pulseCount++
   const scenes=intent.plan.split('-')
   const stories=new Set(variants.map(pulseStory))
   const short=scenes.length===6||/(?:だけ|のみ|以上|おしまい|他はなし|オチなし|追加なし|余計な動き)(?:で|にして|お願い|ください|ね|は不要)?[。!！.]*$/.test(text)
   assert.equal(stories.size,variants.length,id+' parameters do not count as stories')
   if(stories.size>=3)pulseChoices++
   else assert.ok(short,id+' expected three different stories')
   for(const v of variants){
    const turn=scenes.length===1&&intent.plan==='pulse'&&v.plan==='pulse'&&
     ['swing','dip'].includes(v.role1)&&['swing','dip'].includes(intent.role1)&&
     !/最後|ラスト|結末|オチ|で終|に終|締め|結局/.test(text)
    const base=turn?{...intent,role1:v.role1}:intent
    assert.ok(includesPerformance(base,v),id+' lost action, order or controls')
    if(scenes.length===1&&/最後|ラスト|結末|で終|に終|締め|結局/.test(text)){
     assert.equal(v.plan.split('-').at(-1),intent.plan,id+' changed explicit ending')
    }
   }
  }
  if(stride(intent)){
   strideCount++
   const seq=intent.plan.split('-')
   const n=seq.findLastIndex(k=>strideMoves.includes(k))+1
   for(const v of variants){
    const extend=n===seq.length&&v.plan.split('-').slice(0,n).join('-')===intent.plan&&
     Object.entries(intent).filter(([k])=>/\d$/.test(k)).every(([k,value])=>v[k]===value)
    const ending=group==='結末'&&endingMatch(intent,v,n)
    assert.ok(extend||ending||includesPerformance(intent,v),id+' lost skill, order or landing')
   }
   // Reject the specified accident even in a second or third take.
   if(/(?:消える|慌てる|落ちる|引っ?かかる)オチ(?:は|が|を)?(?:なし|無し|不要|抜き|ぬき)/.test(text)){
    assert.ok(variants.every(v=>!Object.keys(v).some(k=>/^landing[0-9]/.test(k)&&['snag','panic'].includes(v[k]))),id+' reintroduced the removed ending')
   }
   if(plans.size>=3)strideChoices++
   else assert.ok(seq.length===6||/だけ|のみ|余計|オチなし|オチは不要|他は不要/.test(text),id+' expected distinct stories')
  }
  if(strings(intent)){
   stringCount++
   const seq=intent.plan.split('-')
   const n=seq.findLastIndex(k=>stringMoves.includes(k))+1
   for(const v of variants){
    const prefix=v.plan.split('-').slice(0,n)
    const twist=prefix[n-1]==='tangle'&&seq[n-1]==='puller'&&!intent['beats'+n]
    if(twist)prefix[n-1]='puller'
    const extend=n===seq.length&&prefix.join('-')===intent.plan&&Object.entries(intent)
     .filter(([k])=>/\d$/.test(k)).every(([k,value])=>v[k]===value)
    const ending=group==='結末'&&endingMatch(intent,v,n)
    assert.ok(extend||ending||includesPerformance(intent,v),id+' lost role, instruction or ending')
   }
   if(plans.size>=3)stringChoices++
   else assert.ok(seq.length===6||/だけ|のみ|余計|オチなし|オチは不要/.test(text),id+' expected three actual stories')
  }
  if(game(intent)){
   throws++
   const prefix=intent.plan.split('-')
   const n=prefix.findLastIndex(k=>courtMoves.includes(k))+1
   const story=new Set()
   for(const v of variants){
    const end=group==='結末'&&endingMatch(intent,v,n)
    const free=group==='跳ね返り'
    const retain=free?Object.fromEntries(Object.entries(intent).filter(([k])=>k!=='recoil'+n)):intent
    const opening=n===prefix.length&&v.plan.startsWith(intent.plan+'-')&&Object.entries(retain)
     .filter(([k])=>/\d$/.test(k)).every(([k,value])=>v[k]===value)
    assert.ok(end||opening||includesPerformance(retain,v),id+' lost an explicit beat or control')
    story.add(v.plan.split('-').map((id,i)=>id+(v['recoil'+(i+1)]??'')).join('-'))
   }
   if(story.size>=3)courtChoices++
   else assert.ok(prefix.length===6||/だけ|のみ|余計/.test(text),id+' expected distinct options')
  }
  if(inverted(intent)){
   inversions++
   const prefix=intent.plan.split('-')
   const n=prefix.findLastIndex(k=>['invert','gravity','balance'].includes(k))+1
   for(const v of variants){
    const end=group==='結末'&&endingMatch(intent,v,n)
    assert.ok(includesPerformance(intent,v)||end,id+' lost an explicit beat or control')
    const g=v.plan.split('-')
    for(let j=1;j<n;j++)if(prefix[j]==='balance'&&['invert','gravity'].includes(prefix[j-1])){
     assert.ok(g.some((k,i)=>k==='balance'&&g[i-1]===prefix[j-1]),id+' unlinked save')
    }
   }
   if(plans.size>=3)invertChoices++
   else assert.ok(prefix.length===6||/だけ|のみ|余計/.test(text),id+' expected distinct story choices')
  }
  if(recovery(intent)&&!inverted(intent)){
   saves++
   const at=intent.plan.split('-').indexOf('balance')+1
   const through=r=>r.plan.split('-').slice(0,at).join('-')
   assert.ok(variants.every(v=>group==='結末'?endingMatch(intent,v,at):through(v)===through(intent)&&includesPerformance(intent,v)),id+' changed the setup, recovery or ending')
   if(plans.size===3)savedVariants++
   else assert.ok(intent.plan.split('-').length===6||/だけ|のみ|余計/.test(text),id+' no alternative')
  }
  if(music(intent)){
   concerts++
   assert.ok(intent.plan.split('-').length===6||plans.size===3,id+' expected different developments')
   if(!['余韻','結末'].includes(group)){
    assert.ok(variants.every(v=>includesPerformance(intent,v)),id+' lost a part or a cue')
   }else{
    const upto=intent.plan.split('-').findLastIndex(x=>x==='violin'||x==='conduct')+1
    const end=intent.plan.split('-').slice(0,upto).join('-')
    assert.ok(variants.every(v=>v.plan.split('-').slice(0,upto).join('-')===end&&
      Object.entries(intent).filter(([k])=>Number(k.at(-1))<=upto).every(([k,x])=>v[k]===x)),id+' changed opening')
   }
  }
  if(waltz(intent)){
   dances++
   if(group!=='幕切れ'){
    assert.ok(intent.plan.split('-').length===6||plans.size===3,id+' expected different developments')
    assert.ok(variants.every(v=>includesPerformance(intent,v)),id+' lost a step or an explicit ending')
   }else{
    const end=intent.plan.split('-').indexOf('dance')
    const kept=variants.every(v=>v.plan.split('-').slice(0,end+1).join('-')===intent.plan.split('-').slice(0,end+1).join('-')&&
      Object.entries(intent).filter(([k])=>Number(k.at(-1))<=end+1).every(([k,x])=>v[k]===x))
    assert.ok(kept&&plans.size===3,id+' missing setup or endings')
   }
  }
  if(want.split('-').some(onStage)){
   sky++
   // For an open ending keep the event and its settings fixed.
   // Other stories preserve all of the beats, including the last one.
   const prefix=intent.plan.split('-')
   const n=prefix.findLastIndex(onStage)+1
   const kept=group==='余韻'||group==='結末'?variants.every(v=>v.plan.split('-').slice(0,n).join('-')===prefix.slice(0,n).join('-')&&
     Object.entries(intent).filter(([k])=>Number(k.at(-1))<=n).every(([k,x])=>v[k]===x)):
    variants.every(v=>includesPerformance(intent,v))
   if((prefix.length===6||plans.size===3)&&kept)skyChoices++
   else console.log('Concurrent variation changed',id,variants.map(v=>v.plan))
  }
  if(want.split('-').some(isJet)){
   flights++
   const end=intent.plan.split('-').findLastIndex(id=>isJet(id)||id==='balance')+1
   if((intent.plan.split('-').length===6||plans.size===3)&&variants.every(v=>group==='結末'?endingMatch(intent,v,end):includesPerformance(intent,v)))flightChoices++
   else console.log('Flight variation changed',id,variants.map(v=>v.plan))
  }
  if(group==='結末'){
   stories++
   const prefix=intent.plan.split('-')
   const end=prefix.findLastIndex(id=>hasAerial(id)||id==='jump')
   if(end>=0&&plans.size>=3&&variants.every(v=>v.plan.split('-').slice(0,end+1).join('-')===prefix.slice(0,end+1).join('-')&&
    Object.entries(intent).filter(([k])=>Number(k.at(-1))<=end+1).every(([k,x])=>v[k]===x)))storyControls++
  }
  for(const row of variants){
   validateRoutine(row)
   moves.add(row.plan)
   const k=key(row)
   if(!records.has(k))missing.push([id,k])
   all.add(k)
  }
 }
}
console.log({pulseCount,pulseChoices,pulseNeg,positives,alternatives,main:main.size,recipes:all.size,moves:moves.size,distinct,triples,airNeg,reactNeg,mimeNeg,contactNeg,characterNeg,jetNeg,stories,storyControls,flights,flightChoices,sky,skyChoices,skyNeg,heroes,heroAlt,heroNeg,helpAsAlternative,dances,waltzNeg,concerts,musicNeg,saves,savedVariants,balanceNeg,inversions,invertChoices,invertNeg,throws,courtChoices,courtNeg,stringCount,stringChoices,stringNeg,strideCount,strideChoices,strideNeg})
assert.equal(heroes,heroAlt,'preserve the type of landing or kneel')
assert.equal(skyChoices,sky,'alternatives must keep the airborne event')
assert.equal(flightChoices,flights,'flight alternatives must preserve the request')
if(disagreements.length)console.log('Text mismatches',disagreements.length,disagreements)
if(missing.length)console.log('Unreviewed',missing.length,missing.slice(0,3))
assert.equal(missing.length,0)
const rows=[...all].map(k=>records.get(k))
for(const k of ['slide','speed','floor','maxStep','seam','minHands','minHead','seconds']){
 assert.ok(rows.every(r=>Number.isFinite(r[k])),k)
 const highest=!k.startsWith('min')
 const values=rows.map(r=>r[k])
 const value=(highest?Math.max:Math.min)(...values)
 console.log(k,value,key(rows[values.indexOf(value)].intent))
}
console.log({frames:rows.reduce((n,r)=>n+r.frames,0),uniqueVRMA:new Set(rows.map(r=>r.digest)).size,duration:rows.reduce((n,r)=>n+r.seconds,0),aerial:rows.filter(r=>r.jumps.length).length,arranged:rows.filter(r=>r.seed>=0).length})
if(!observed)assert.equal(disagreements.length,0,'text mismatches')
