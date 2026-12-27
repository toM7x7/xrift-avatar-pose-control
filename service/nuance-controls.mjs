import {nuanceRoles,nuanceTiming} from '../src/authoring/nuance.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {applyChanges} from './controls.mjs'

const keys=r=>r?.motion==='routine'?r.plan.split('-').flatMap((id,i)=>id==='nuance'?[i+1]:[]):[]
const descriptions={
 peek:'気になる方を先に見て、片手をひさしのようにかざします。',
 recoil:'両手で身をかばい、一瞬遅れて相手を見直します。',
 relief:'胸をふくらませてから息を吐き、肩をゆるめます。',
 joy:'小さく沈み込んでから、片方の拳を高く突き上げます。',
 shy:'顔を隠すように手を寄せ、目をそらしてからちらっと見返します。',
 resolve:'目を伏せて息を整え、片方の拳を顔の横に構えます。',
 loss:'期待して顔を上げた後、肩と腕の力が抜けていきます。',
 pride:'片手を腰に寄せて胸を張り、もう片方の手を広げます。'
}
export function nuanceGuide(r,active=0){
 const j=active||keys(r)[0]
 if(active&&!keys(r).includes(active))return
 if(!j)return
 const {key,stride,d}=nuanceTiming(r,j).nuance
 return descriptions[key]+(stride?(d>0?'左足':'右足')+'で'+(stride>0?'前':'後ろ')+'へ一歩出てから元の位置に戻ります。':'')
}
export function nuanceReplies(r,active=0){
 const j=active||keys(r)[0]
 if(active&&!keys(r).includes(active))return
 if(!j)return
 const {key,stride,d}=nuanceTiming(r,j).nuance
 return [stride?'足をその場に':key==='shy'||key==='loss'||key==='recoil'?'後ろに一歩':'前に一歩',
  r['hold'+j]==='long'?'余韻を短く':'余韻を長く',d>0?'右側で':'左側で']
  .map(t=>r.plan.includes('-')?j+'場面目は'+t:t)
}

const command=/^(?:(?:第)?([1-6一二三四五六])(?:場面目?|つ目|シーン目?)|(最初|最後)(?:の場面)?)(?:だけ|は|の|を)?/
const steps=[
 ['signal','stay',/^(?:足(?:を|は)?(?:その場[にで]|動かさず|動かさないで|止めて|固定)|その場で|踏み出さないで|一歩(?:は|を)?なし|ステップなし)$/],
 ['signal','forward',/^(?:前[にへ](?:一歩|1歩)(?:出て)?|一歩前[にへ]|一歩踏み出して)$/],
 ['signal','back',/^(?:後ろ[にへ](?:一歩|1歩)(?:下がって)?|一歩後ろ[にへ]|後ずさり)$/],
 ['hand','left',/^左(?:手|足|側)?(?:に|で|から)?$/],['hand','right',/^右(?:手|足|側)?(?:に|で|から)?$/],
 ['hold','long',/^(?:余韻|間|ため|タメ)(?:を|は)?(?:もう少し)?(?:長く|長め|増やして)$/],
 ['hold','short',/^(?:余韻|間|ため|タメ)(?:を|は)?(?:短く|短め|減らして)$/],
 ['size','soft',/^(?:身振りを)?(?:小さく|控えめに?|さりげなく)$/],
 ['size','strong',/^(?:身振りを)?(?:大きく|強めに?|大げさに|派手に)$/],
 ['rate','fast',/^(?:速く|素早く|早めに?)$/],['rate','slow',/^(?:ゆっくり|遅く|遅めに?)$/]
]
const choices={peek:'好奇心|興味津々|覗き込む',recoil:'驚き|びっくり',relief:'安堵|安心|ほっとする',joy:'喜び|大喜び',
 shy:'照れ|照れ隠し|恥ずかしがる',resolve:'決意|覚悟',loss:'落胆|がっかり',pride:'自慢|得意げ'}
const roles=Object.keys(nuanceRoles).map(k=>[k,new RegExp('^(?:'+nuanceRoles[k]+'|'+choices[k]+')$')])

// Only consume a complete, unambiguous edit. Anything else continues to
// the multi-scene editor, including additions, exclusions and reordering.
export function reviseNuance(s,r){
 const ids=keys(r)
 if(!ids.length)return
 const m=s.match(command)
 const j=m?.[1]?Number(m[1])||'一二三四五六'.indexOf(m[1])+1:m?.[2]?m[2]==='最初'?1:r.plan.split('-').length:ids.at(-1)
 if(!ids.includes(j)||!m&&ids.length>1)return
 const tail=s.slice(m?.[0].length??0).replace(/^(?:もっと|もう少し|もうちょっと)/,'')
 const clean=tail.replace(/(?:に?して|に?する|に変え[てる]|に変更|ください)$/,'')
 const patch={}
 const op=steps.find(([,v,p])=>p.test(tail)||p.test(clean))
 if(op){
  if(op[0]==='hand'&&clean.includes('足')&&!nuanceTiming(r,j).nuance.stride)return
  patch[op[0]+j]=op[1]
 }
 else if(/^(?:逆側|反対側|左右反転|反対の手|左右を入れ替えて)$/.test(clean))patch['hand'+j]=r['hand'+j]==='left'?'right':'left'
 else if(/に(?:して|変え|変更)|反応を/.test(tail)){
  const role=roles.find(([,re])=>re.test(clean.replace(/^反応を/,'')))
  if(!role)return
  patch['role'+j]=role[0]
 }else return
 const intent=applyChanges(r,patch)
 return {intent,editing:true,note:routineText(intent)}
}
