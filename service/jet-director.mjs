import {blocksMotion} from '../planner/text-guard.mjs'
import {isJet} from '../src/authoring/jet.mjs'
import {directAir,simpleBeat} from './air-director.mjs'
import {characterIntent} from './character-language.mjs'
import {mimeIntent} from './mime-language.mjs'
import {noRoll,noShrug} from './jet-controls.mjs'
import {jetAction,rider} from './jet-language.mjs'
import {playScenes,step} from './play-scenes.mjs'

// Keep the response of the player when a different character performs
// the aerial trick. Drop an explicitly rejected trick only when a
// concrete, independently recognizable instruction follows it.
export function jetSubject(text){
 const s=text.trim()
 if(!/(?:飛|滑空|エアダ|空ダ|泳|回避|ロール|空中|グライド)/.test(s))return text
 const now=s.match(/^(?:[^。]{1,45}夢から(?:目を)?[さ覚]ま(?:し(?:て|たら|た)|めて)|[^。]{1,45}泳げないのに.{0,14}誘われ(?:て|たので|たから)?)[、,]?(.{1,25})$/)
 if(now&&/^(?:急に|びっくりして|軽く|大きく)?(?:驚|びっくり|断|おじぎ|お辞儀|手を振|びくっ|飛び起き|焦|うろたえ|ほっと|安心)/.test(now[1]))return now[1]
 const other=s.match(/^(?:[^。→、,]{0,33}(?:して|んで|しながら飛んで|泳いで|飛び)(?:くる|きた|いる|い[くた]|来た|ゆく)?|[^。→、,]{0,33}(?:上手な|得意な|中の|てくれた))(?:友人|仲間|選手|友達|友だち|味方|相手|人|親友|先輩|同僚|相棒)(?:に|へ)(?:向かって|向けて)?[、,]?(.+)$/)
 const avoid=s.match(/^(?:(?:空中ダッシュ|滑空|ロール|空中回避|平泳ぎ|飛行|グライド|水平飛行)(?:を|は)?(?:しないで|はせずに|せずに|ではなく(?:て)?|じゃなく(?:て)?|の代わりに|と見せかけて)|(?:泳が|飛ば)(?:ずに|ないで))[、,]?(?:本当は)?(.+)$/)
 const rest=(other??avoid)?.[1]
 if(rest&&!blocksMotion(rest)&&/^(?:笑顔で|軽く|ゆっくり|深く|大きく|元気に|[左右]手[をで])?(?:お辞儀|おじぎ|会釈|一礼|拍手|ばいばい|バイバイ|手を[振ふ]|[振ふ]る|お礼|挨拶|あいさつ|土下座|しゃが|ノック|指をさ|[お御]祝い|応援|万歳|バンザイ)/.test(rest))return rest
 return text
}

const variations={
 airdash:[['びくっとして逃げ切り、得意顔','shock','proud'],['身を縮めて飛び出し、照れ隠し','dip','scratch'],['うなずいて出発し、最後に一礼','nod','bow']],
 glide:[['胸を張って飛び、着地で万歳','proud','cheer'],['腕を開いて発進、着地で一礼','open','bow'],['うなずいて出発し、最後に決め顔','nod','proud']],
 airswim:[['首をかしげて試し、成功して万歳','tilt','cheer'],['得意げに泳ぎ、降りて一礼','proud','bow'],['腕を開いて泳ぎ、最後にうなずく','open','nod']]
}
const joke=[['得意げに出たのに、最後は照れ隠し','proud','scratch'],['はっとしてもがき、肩を落とす','shock','sad'],['首をかしげて、困り果てる','tilt','worry']]
const pivot=/(?:(?:それ|して|した|終わって|た|着地して|着地|[てで])から(?:の)?|その(?:後|あと)|(?:の|した|いだ|んだ|た)(?:後|あと)(?:で|は|に)?|続いて|そして|次[には]|最後[には]|からの|[、,。⇒→]|して(?:すぐ|最後)|(?:し|っ|い)たら|だけど|けど|と思ったら|が[、,])/g
const cue=/(?:から|[てで]から|[後]|のあと|たあと|[。→⇒,、]|次に|最後|すると|その後|して|いて|って|んで|たら|なのに|けど|ので|ついでに)/
const actor=/(?:くる|きた|[てで]いる)(?:友人|友達|相棒|相手|仲間|先輩|親友)(?:を|[へのに])|飛んで[くき来]|見せかけ|(?:[泳跳飛]|空中|スイム|滑空|ロール).{0,12}(?:得意な|上手い|うまい|していく|している|中の)(?:相手|人|仲間|[子鳥犬猫]|他人|友達)|(?:運動|[泳行])部の|飛べなく|(?:[てで]くれた|している)(?:人|友人|友達|仲間|味方|相手|友だち|相棒|同僚|先輩|親友)(?:[をにへ]|と一緒)|(?:隣の[人子]|目の前の人|あの子|背後の人|誰か|女の子|男の子|ボール|[鉄小]?[船球]|(?<![飛行魔宝])[鉄小]?石|紙飛行機|相手|親友|友達|仲間|友だち|友人|相棒|敵|彼女?|先輩|後輩|誰か|家族|猫|犬|ロボット)[がは]|(?:る|た)人(?:を|に)|のを[見み追]|[見み]送る|飛(?:び込ん|ん)で[き来]た.{0,9}(?:を|が|から|に)/
const next=/(?<=ダッシュ|飛行|ロール|回避|滑空|ノック|拍手|ジャンプ|バク宙|ダンス|一礼|会釈|土下座|手を振る|尻もち|回転|お辞儀|激突|宙返り|万歳|着地)し?て(?=.{2})|(?<=飛ん|泳い|撃っ|放っ|[手水]をかい|驚い|手を振っ|踊っ|しゃがん|跳ん|踏ん|首をかしげ)[てで](?!から|も|み[たてる]|い[るた]|ほし|くれ)(?=.{2})|(?<=泳ぎ|飛行|滑空|ダッシュ|ロール|回避|ジャンプ|挨拶|着地|飛び|キック|一礼)から(?=.{2})/g
export function companion(text){
 if(!text||blocksMotion(text)||actor.test(text))return
 const s=text.replace(/^(?:[初始]めに|はじめに|最初に|まずは?)[、,]?/,'').replace(/^着地(?:したら|後に?|して|し|、|と同時に)?/,'')
 if(!s)return
 if(/^(?:少し|がっくり|がっかりして)?肩を?落と/.test(s))return step('sad')
 if(/^(?:深[いく]|軽[くい]|ゆっくり|素早く|丁寧に)?(?:お辞儀|会釈|おじぎ|一礼)/.test(s)){
  const act=step('bow')
  if(/ゆっくり|丁寧/.test(s))act.rate1='slow'
  if(/軽[いく]|会釈/.test(s))act.size1='soft'
  if(/深[いく]/.test(s))act.size1='strong'
  return act
 }
 if(/照れ隠し|[て照]れ[るて]/.test(s))return step('scratch')
 if(/^(?:ひと|1|一)回転(?:する)?$/.test(s))return {...step('airspin'),turns1:'1'}
 if(/土下座/.test(s))return step('dogeza')
 if(/(?:決めポーズ|決め顔|自慢|得意[げ顔そ満]|どうだ|ドヤ|どや|胸を張|腰に[手拳]|[手拳]を腰)/.test(s))return step('proud')
 if(/(?:[弾術球]|魔法|光線|レーザー|ビーム|エネルギー).{0,7}(?:撃|放|発射)/.test(s))return step('release')
 if(/首を(?:かしげ|傾げ|かたむけ)/.test(s))return step('tilt')
 if(/うなず|うなづ|頷/.test(s))return step('nod')
 if(/(?:しりもち|尻[餅も]|おしりから落|頭を抱|ノック|[励慰]|断[っる])/.test(s)){
  const act=characterIntent(s)
  if(act)return act
 }
 if(/(?:[前後]|バッ?ク)宙|宙返|回転|ジャンプ|ぴょん|キック|蹴り|浮[遊かい]|バウンド|ホバ|跳ね/.test(s)){
  const act=directAir(s,{setupOnly:true})?.intent
  if(act?.motion==='routine'&&!act.plan.includes('-'))return act
 }
 return mimeIntent(s)??simpleBeat(s,false)??characterIntent(s)
}
function proposals(rows){
 if(rows.length>6)return {error:'一つの演技には6場面まで入れられます。',choices:[]}
 if(rows.some((e,i)=>e.plan==='plop'&&isJet(rows[i-1]?.plan)))return playScenes(rows,{plop:[]})
 const fail=rows.some(r=>r.plan==='airswim'&&r.recoil1==='shrug')
 return playScenes(rows,fail?{...variations,airswim:joke}:variations)
}
// Explicit boundaries take priority over て/で. Keep a failed attempt
// with its consequence until the next actual action. Never split 泳いでも,
// 飛んでいる or a shared motion modifier into another take.
function* sequences(s){
 const actions='土下座|一礼|お辞儀|おじぎ|拍手|万歳|バンザイ|地団駄|尻もち|手を振|照れ|倒れ|崩れ|頭を抱え|肩を落と'
 const cut=new RegExp('(?:ので|(?<![てで])から)(?=(?:急に|すぐ|いきなり|最後に)?(?:'+actions+'))','g')
 const strong=s.replace(cut,'→')
 if(/[→⇒]/.test(strong))yield strong.split(/[→⇒]/).filter(Boolean)
 const turns=s.replace(/([いんっ])(?:て|で)から/g,'$1→').replace(next,'→')
 for(const split of new Set([turns,s])){
  const chunks=split.split(pivot).filter(t=>t&&t!=='着地')
  // A shrug is performed during the last stroke, not from standing.
  const phrases=[]
  for(const part of chunks){
   if(phrases.length&&/^(?:オチ[はにを]?|最後に|その場で|万策尽きて)?(?:肩を?[す竦]|お手上げ|降参)/.test(part)&&
      /泳|泳ぎ|スイム|[漕こ掻か][いきぐ]|水をか/.test(phrases.at(-1)))phrases[phrases.length-1]+='、'+part
   else phrases.push(part)
  }
  yield phrases
 }
}

function resolveActions(parts){
 const jets=parts.map(t=>jetAction(stalled(t)))
 if(!jets.some(j=>j?.intent))return
 const actions=[]
 for(const [i,t] of parts.entries()){
  const prior=actions.at(-1)?.plan
  const act=jets[i]?.intent??(prior==='airdash'&&/^[左右](?:に|へ)(?:急に|も)?(?:ダッシュ|回避|シフト|ステップ)$/.test(t)?
    jetAction('空中で'+t)?.intent:companion(t))
  if(!act||act.error||act.plan.includes('-'))return
  actions.push(act)
 }
 return actions
}

const stalled=s=>s.replace(/((?:泳[ぎいぐ]|[漕こ]い|[手水空]を?[か掻]い).{0,15}?(?:でも|ても|けど|が|のに|、|全然|まったく|びくとも).{0,7})動かない(?=$|[、,。]|ので|から|けど)/,'$1進まない')
export function directJet(text){
 // Motionless scenery at the end of a failed swim describes the
 // outcome. Leave actual instructions to stay still to the guard.
 const s=text.trim().toLowerCase().replace(/[\s「」!！]+/g,'')
  .replace(/^(?:ベッド|布団|ふとん|ソファ)(?:の上)?で(?:見|み)(?:る|た)夢(?:の[中で]|みたいに|のように)?/,'')
  .replace(/^着地(?:後に|してから|して)(バンザイ|万歳|拍手|一礼|お辞儀|土下座)(?:を)?する(.+)$/,'$2→$1')
 if(!s||s.length>80||actor.test(s)||rider.test(s))return
 const guard=stalled(s)
 if(blocksMotion(guard))return
 if(!/(?:空|宙|浮|泳|スイマ|スイミング|スイム|壁キック|ジャンプ|ダッシュ|コックピット|カエル|ブースト|瞬間移動|一閃|真横|横[にへ]|離陸|隣の足場|ゴール|急停止|平お|およぎ|掻き|かき|ダイブ|突っ込|ブレーキ|[旋軸]|機動|ゴールキーパー|[ネね]ジ|コルク|螺|神速|クルー|真空|飛|跳|無重力|ロール|滑|きりもみ|キリモミ|横へ|グライ|スカイ|エア|ジェット|戦闘機|機体|空戦|魚雷|航空|風を|雲|[漕こ][いぐ]|水|エルロン|ドリル|矢|ヒーロー|流れ星|サイド|ドッジ|遊[え泳]|ひこうき|[と飛]んでいる|ねじれ)/.test(s))return
 const whole=jetAction(guard)
 // A momentary lift is already the first phase of a dash. Two full
 // take-offs would land the actor again before dodging.
 const brief=whole?.intent?.plan==='airdash'&&/^(?:一瞬|ちょっと|少し)(?:だけ)?(?:浮い|跳ん|飛ん)[てで]から/.test(guard)&&
  !/その後|次に|着地後|最後|[、,。⇒→]/.test(guard)
 if(!brief&&cue.test(s)){
  for(const parts of sequences(s)){
   if(parts.length<2)continue
   // A request to remove the ending edits a control, it is not a
   // separate refusal by the performer.
   if(parts.length===2&&whole?.intent&&(
    whole.intent.plan==='airswim'&&noShrug.test(parts[1])||
    whole.intent.plan==='glide'&&noRoll.test(parts[1])))break
   const actions=resolveActions(parts)
   if(!actions)continue
   if(whole?.intent?.plan==='airswim'&&whole.intent.recoil1&&
      actions.some((r,i)=>r.plan==='wall'&&!/壁|ガラス|遮|バリア|シールド|結界|塞|ブロック/.test(parts[i])))continue
   // A reaction to being stuck in mid-water is part of the stroke.
   if(whole?.intent?.plan==='airswim'&&whole.intent.recoil1&&actions.length===2&&
      /肩を?[す竦]|お手上げ|両手を[広開]|降参/.test(parts[1])&&!/着地|拍手|礼|飛|跳|謝|尻|しりもち/.test(parts[1]))break
   if(whole?.intent?.plan==='airswim'&&whole.intent.recoil1&&
     !/⇒|→|[てで]から|その後|着地|次に|最後|一礼|拍手|土下座|地団駄|万歳|照れ隠し|頭を抱|肩を落と|尻[も餅]|しりもち/.test(s)&&
     /進[まめ]|失敗|もが|すくめ|お手上げ|あれ|かけられ|なかった|オチ|空回/.test(s))break
   if(!/[→⇒]|からの|続いて|それから|てから|その(?:後|あと)/.test(s)&&whole?.intent){
    // The direction of a dodge, roll or stroke can be given after the
    // verb. Repeated descriptions do not imply repeated launches.
    if(actions.every(a=>a.plan===whole.intent.plan||a.plan==='dodge'&&whole.intent.plan==='airdash')&&
       new Set(actions.map(a=>a.look1??a.spin1).filter(Boolean)).size<=1)break
   }
   return proposals(actions)
  }
 }
 if(whole?.error)return whole
 if(!whole)return
 const {intent}=whole,result=proposals([intent])
 // In an uncounted attempt to swim, letting the arms flail is another
 // reading of the same struggle. Keep the specified stroke and its
 // settings for counted or choreographed moves.
 if(intent.plan==='airswim'&&intent.recoil1==='shrug'&&Object.keys(intent).length===3&&
    /泳ごう|泳ぐつもり|泳ぎたかった|泳いでみよう/.test(s)&&/空回り|もが|失敗|ばたばた/.test(s)&&
    !/平泳ぎ|スイム|[一二三123]度|ストローク|肩を/.test(s)){
  const hover=directAir(s)
  if(hover?.intent?.plan==='levitate'&&hover.intent.signal1==='flail'&&hover.takes?.[0]){
   result.takes[2]={...hover.takes[0],label:'その場に浮いたまま、手足をばたつかせる'}
  }
 }
 return result
}
