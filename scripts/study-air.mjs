import episodeStories from './episode-stories.json' with {type:'json'}
import {pulseDefaults} from './pulse-expected.mjs'
import {forbidden} from './forbidden.mjs'
import pulseStories from './pulse-stories.json' with {type:'json'}
import {strideDefaults} from './stride-expected.mjs'
import strides from './stride-stories.json' with {type:'json'}
import strings from './strings-stories.json' with {type:'json'}
import court from './court-stories.json' with {type:'json'}
import inversion from './invert-stories.json' with {type:'json'}
import balance from './balance-stories.json' with {type:'json'}
import music from './music-stories.json' with {type:'json'}
import dance from './waltz-stories.json' with {type:'json'}
import hero from './hero-stories.json' with {type:'json'}
import cast from './cast-stories.json' with {type:'json'}
import sky from './sky-stories.json' with {type:'json'}
// Keep the evaluation inputs on this computer, outside the training packet.
// node scripts/study-air.mjs [--baseline=artifacts/base-...] air-dev ...
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import jet from './jet-stories.json' with {type:'json'}
import everyday from './character-stories.json' with {type:'json'}
import {readRequest} from '../service/request.mjs'
import {directAir,rankAir} from '../service/air-director.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'
import incidents from './contact-stories.json' with {type:'json'}
import contrasts from './mime-contrasts.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import families from './air-stories.json' with {type:'json'}
import definitions from './air-definitions.json' with {type:'json'}
import responseExamples from './reaction-anchors.json' with {type:'json'}
import reactions from './reaction-stories.json' with {type:'json'}
import scenes from './ending-definitions.json' with {type:'json'}
import outcomes from './ending-stories.json' with {type:'json'}
import anchors from './stage-anchors.json' with {type:'json'}

const args=process.argv.slice(2)
const baseline=args.find(s=>s.startsWith('--baseline='))?.slice(11)
const old=baseline?(await import(pathToFileURL(resolve(baseline,'service/request.mjs')))).readRequest:null
const parts=args.filter(s=>!s.startsWith('--'))
if(!parts.length)parts.push('air-dev')
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s。、,?!]/g,'')
const train=new Set([...contrasts.flat(),...[...families,...outcomes,...reactions,...signals,...mime,...incidents,...everyday,...jet,...sky,...cast,...hero,...dance,...music,...balance,...inversion,...court,...strings,...strides,...pulseStories,...episodeStories].flatMap(row=>row.slice(1)),...Object.values(scenes).flat(),...Object.values(responseExamples).flat(),...Object.values(definitions).flat(),...Object.values(anchors).flat()].map(norm))
const seen=new Set()
function meets(r,plan,controls){
 if(plan.startsWith('!'))return !forbidden(plan,r?.intent)
 if(!r?.intent||r.intent.plan!==plan)return false
 validateRoutine(r.intent)
 // Explicit null requires the field to be absent (e.g. no added wave).
 return Object.entries(pulseDefaults(plan,strideDefaults(plan,controls))).every(([k,v])=>(r.intent[k]??null)===v)
}
mkdirSync('artifacts/air',{recursive:true})
for(const part of parts){
 const cases=JSON.parse(readFileSync('scripts/'+part+'.json','utf8'))
 const totals={}
 const results=cases.map(([group,text,want,controls={}],i)=>{
  const key=norm(text)
  if(train.has(key)||seen.has(key))throw Error('overlap: '+text)
  seen.add(key)
  const prev=old?.(text)
  const raw=directAir(text,{literalOnly:true})
  const current=readRequest(text)
  const correct=meets(current,want,controls)
  const metric={all:1,old:old?+meets(prev,want,controls):0,literal:+meets(raw,want,controls),first:+correct,
    any:+(correct||!!current.takes?.some(r=>meets(r,want,controls)))}
  for(const k of [group,want==='!'?'non-air':want==='!response'?'non-response':want==='!mime'?'non-mime':want==='!pulse'?'non-pulse':want==='!stride'?'non-stride':want==='!strings'?'non-strings':want==='!court'?'non-court':want==='!invert'?'non-invert':want==='!balance'?'non-balance':want==='!music'?'non-music':want==='!waltz'?'non-waltz':want==='!hero'?'non-hero':want==='!sky'?'non-sky':want==='!jet'?'non-jet':want==='!character'?'non-character':want==='!contact'?'non-contact':'motion']){
   const t=totals[k]??={}
   for(const [m,v] of Object.entries(metric))t[m]=(t[m]??0)+v
  }
  if(!correct||args.includes('--verbose'))console.log(i,text,'expected',want,'got',JSON.stringify(current.intent??current.error))
  return {group,text,want,controls,...metric,previous:prev?.intent,applied:current.intent,
          takes:current.takes?.map(t=>t.intent),scores:rankAir(text)}
 })
 console.log(part,totals)
 writeFileSync('artifacts/air/'+part+'-report.json',JSON.stringify(results,null,2)+'\n')
}
