import {encounterNames,encounterMoves} from '../src/authoring/encounter.mjs'
import {routineText} from '../src/authoring/routine.mjs'

const approach=/^(?:(?:フレンド|友達|友人|親友|仲間|相手|みんな)(?:を見つけて|に気[づ付]いて|のところに|の元へ|に向かって|と|に|の方へ))?/
const run=/^(?:その場で)?(?:走[るれりっ]|走って|走り出[すし]|かけ足|駆け足|駆け寄[るりっ]|駆け寄って|走り寄[るっ]|ダッシュ|ジョギング|ランニング|全力疾走|小走り|とことこ|トコトコ|ラン|駆け出[すし]|もも上げ)$/
const five=/^(?:ハイタッチ|ハイファイブ|high[- ]?five|掌を合わせる挨拶)$/i
const warp=/^(?:瞬間移動|ワープ|テレポート|テレポーテーション|瞬身|テレポ|warp)(?:の)?(?:ポーズ|の構え|する構え|するふり|のふり|の瞬間|の動き)?$/i
const trim=s=>s.replace(/(?:してみて|してください|して欲しい|してほしい|してくれ|をお願い|したい|します|して|する|した|し|ください|だよ|だ|で|お願い|て)$/,'')
const adjectives=/その場で|素早く|さっと|サッと|全力で|元気に|小さく|大きく|ゆっくり(?:と)?|速く|早く|急いで|高く|低く|軽く|大げさに|長めに|一瞬で|短めに|ももを高く|膝を高く|[左右](?:手|脚|足|側)(?:から|で|を)?/g
const howMany=/([2468二四六八])歩(?:だけ|で)?/
const count=s=>String(+s||'一二三四五六七八'.indexOf(s)+1)
const plain=(id,mods={})=>({id,mods,title:encounterNames[id]})
export function requestedEncounter(s,settings){
 const raw=s.replace(/[\s、。,.!！?？「」]/g,'')
 if(/しない|だけは|動かさ|禁止|できる|方法|左.+右|右.+左|[1-9一二三四五六七八九十]+[回秒]/.test(raw))return
 const start=raw.replace(approach,'')
 const phrase=trim(start.replace(adjectives,'').replace(howMany,''))
 const hit=phrase.match(/^(?:駆け寄って|走り寄って|走って|ダッシュで|駆け足で|小走りで)(.+)$/)
 const id=order(phrase,hit?.[1])
 function order(x,tail){
  if(five.test(tail??x))return 'highfive'
  if(start===raw&&warp.test(x))return 'warp'
  if(start===raw&&run.test(x))return 'jog'
 }
 if(!id)return
 const {hand,rate,size}=settings(raw)
 if(id==='jog'&&/[左右]手/.test(raw)||id!=='jog'&&/[左右][足脚]/.test(raw))return
 if(id!=='jog'&&howMany.test(raw)&&!hit)return
 const mods={}
 if(hand||/[左右]脚/.test(raw))mods.hand=hand??(raw.includes('左脚')?'left':'right')
 if(rate||/全力|急いで|ダッシュ|早く/.test(raw))mods.rate=rate??'fast'
 if(size||/高く|低く|軽く|とことこ|トコトコ|小走り/.test(raw))mods.size=size??(raw.includes('高く')?'strong':'soft')
 if(id==='jog'){
  const n=howMany.exec(raw)
  if(n)mods.beats=count(n[1])
 }else if(/一瞬|短め|長め/.test(raw))mods.hold=raw.includes('長め')?'long':'short'
 if(hit)return [plain('jog',{beats:count(howMany.exec(raw)?.[1]??'4'),rate:rate??'fast'}),plain(id,mods)]
 return [plain(id,mods)]
}

export function encounterStory(s,settings){
 const a=requestedEncounter(s,settings)
 if(a)return a
 // A goal supplies motivation to a real action. Keep the run in the plan.
 if(/^(?:初|初めての)?(?:マラソン|大会|運動会|試合|本番)に向けて(?:今朝|今週|今日|明日)?(?:から)?走り始め(?:た|る)[!。]*$/.test(s)){
  return [{key:'resolve',title:'決意を固める',mods:{signal:'stay',hold:'short'}},plain('jog')]
 }
}
export const encounterPlan=r=>r?.motion==='routine'&&r.plan.split('-').some(id=>encounterMoves.includes(id))
const guide={
 jog:'その場で足を交互に上げます。前進する速さに合わせる移動用ループとは別の、短い演技です。',
 highfive:'1人分の動きです。相手の手の高さに合わせて調整します。2人で使う場合、距離とタイミングは実際に合わせてください。',
 warp:'指をこめかみに寄せ、身を沈めて向きを切り替えます。場所の移動や姿が消える効果は含みません。'
}
export function encounterGuide(r,j=0){
 if(!encounterPlan(r))return
 const steps=r.plan.split('-')
 if(j)return guide[steps[j-1]]
 return [...new Set(steps.map(id=>guide[id]).filter(Boolean))].join('')
}
export function encounterReplies(r,j=0){
 if(!encounterPlan(r))return
 const ids=r.plan.split('-')
 if(!j)j=ids.length===1?1:0
 const id=ids[j-1]
 if(!encounterMoves.includes(id))return
 const side=r['hand'+j]==='left'?'右':'左'
 const actions=id==='jog'?[side+'足から',r['beats'+j]==='6'?'4歩にして':'6歩にして','膝を高く']:
  [side+'手で',id==='highfive'?'肩の高さで':'大きく',r['hold'+j]==='long'?'一瞬だけ':'長めに']
 return actions.map(a=>ids.length>1?j+'場面目は'+a:a)
}
export function reviseEncounter(s,r,active=0){
 if(!encounterPlan(r))return
 const ids=r.plan.split('-')
 s=s.normalize('NFKC').replace(/[\s。!?、,「」]/g,'')
 const ref=/^(?:第)?([1-6一二三四五六](?=場面|シーン|つ目)|最初|最後)(?:の)?(?:場面目?|シーン目?|つ目)?(?:だけ|は|を)?/.exec(s)
 const name=ref?.[1]
 const j=name==='最初'?1:name==='最後'?ids.length:ref?+name||'一二三四五六'.indexOf(name)+1:active||(ids.length===1?1:0)
 const id=ids[j-1]
 if(!encounterMoves.includes(id))return
 const t=s.slice(ref?.[0].length??0).replace(/^(?:もっと|もう少し)/,'').replace(/(?:にして|に変えて|にする|して|してください)$/,'')
 const patch=(k,v)=>{const intent={...r,[k+j]:v};return {intent,editing:true,note:routineText(intent)}}
 if(/^(?:右|左)(?:手|側|足|脚)?(?:から|で)?$/.test(t)){
  if(id==='jog'?t.includes('手'):/足|脚/.test(t))return
  return patch('hand',t.startsWith('左')?'left':'right')
 }
 if(/^(?:速く|早く|ゆっくり|遅く)$/.test(t))return patch('rate',/ゆっくり|遅く/.test(t)?'slow':'fast')
 if(/^(?:大きく|小さく|控えめに?)$/.test(t))return patch('size',t==='大きく'?'strong':'soft')
 if(id==='jog'){
  if(/^[2468二四六八]歩(?:だけ)?$/.test(t))return patch('beats',count(t[0]))
  if(/^(?:膝|もも)を[高低]く$/.test(t))return patch('size',t.endsWith('高く')?'strong':'soft')
 }else{
  if(id==='highfive'&&/^(?:肩|顔|頭)(?:の高さ|の上)[でに]?$/.test(t)){
   if(t.startsWith('顔')){
    const intent={...r}
    delete intent['size'+j]
    return {intent,editing:true,note:routineText(intent)}
   }
   return patch('size',t.startsWith('肩')?'soft':'strong')
  }
  if(/^(?:間を)?(?:長めに?|長く|短く|短めに?|一瞬だけ)$/.test(t))return patch('hold',t.includes('長')?'long':'short')
 }
}
