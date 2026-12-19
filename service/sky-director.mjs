import {blocksMotion} from '../planner/text-guard.mjs'
import {onStage} from '../src/authoring/sky-basis.mjs'
import {contactBetween,divisions,performanceText,separateEvents} from './sky-events.mjs'
import {skyAction} from './sky-language.mjs'
import {skyRoles} from './sky-features.mjs'
import {finishStory} from './air-story.mjs'
import {companion} from './jet-director.mjs'
import {jetAction} from './jet-language.mjs'
import {playScenes,step} from './play-scenes.mjs'

const beat=/手の[ひ平]|両の手|[手掌]をなら|拍手|手拍子|拍掌|クラッ?プ|かしわ手|柏手|ハイタッチ|たた|[打叩鳴]|[ぱパぽポ][っんチちンッ]|[手掌].{0,5}[合あ]わ|clap/i
const wheel=/蹴|キック|[けげ]り|[足脚](?:技|刀|を[回振]|で[薙払])|[旋風]脚|振り抜|kick|roundhouse/i
const motion=/引力|着地|トランポリン|うか[ぶんび]|うい[てた]|[飛と]ん[でだ]|[跳飛宙浮漂空蹴]|ジャン|回転|旋[回風]|[くぐ]る|ホバ|ピョ|ぴょ|ふわ|重力|[と飛]ん[でぶだ]|とび|はね|跳ね|跳|ホップ|ぷか|プカ|フワ|ただよ|てっぺん|最高点|地面から離|足が離れ|クラッ?プ|キック|まわ|ターン|エア|spin|jump|hover|air|float|roundhouse/i

// Trim the stimulus only when there is an independently playable
// response. "Alongside" is different from "watching".
export function skySubject(text){
 if(!beat.test(text)||!motion.test(text))return text
 const response=text.match(/^(?:[^、,。]{0,8})?(?:先輩|後輩|親友|兄|姉|友達|弟|妹|部下|選手|敵|仲間|師匠|友人|友だち|相手)[はが][^、,。]{0,22}(?:ので|から|けど|ため|とき|時)[、,]?(?:僕|私|自分|俺|ぼく|わたし)[はが](.+)$/)
 if(response)return response[1]
 if(!/跳|浮|回し[蹴げ]|クラップ|手拍子|空中ショー|を見て|のを[み見]て|ジャンプ|スピンキック/.test(text))return text
 if(/拍手[でを]迎|拍手.*くれ|自分で|[手掌]を打ち出|してから|[てで]から|最後[には]|[→⇒]|役|者|技を決めたら/.test(text))return text
 const other=text.match(/^(.{1,52}?)(?:のを[み見]て|[をにへ](?:向けて|向かって|めがけて|応えて)?|を[み見](?:上げ|て|守っ)て?|(?:ので|から))[、,]?(?:自分は|僕は|私は)?((?:軽く|大きく|[1-3一二三]回|思わず|盛大に|[左右]手を)?(?:拍手|手拍子|クラップ|手を[叩振ふ]|手をたた|バイバイ|びっくり|ガード|地団駄|しゃがむ|お辞儀|会釈|降参|[驚避]|[かよ]わす).*)$/)
 if(other&&/(?:[んるうだた]人|人を見て|に向かって|に向けて|(?:跳|飛|浮).{0,26}(?:してきた|友[達人]|み[たて]|見[たて]|相手|選手|あの子|猫|仲間)|(?:ショー|演技|相手|選手|猫|仲間|友達|を見て))$/.test(other[1])&&/(?:[仲友]間?|他人|[子人親]|相手|親友|先輩|彼女|選手|俳優|後輩|上司|観客|敵|鳥|猫|芝居|演技|ショー|技を見|を[み見]て)/.test(other[1])&&!/(?:一緒|そろ[えて]|真似|つもり|自分|セルフ|のよう|みたい)/.test(other[1])&&
    (skyRoles(text).conflicts[0]||/(?:人|友達|親友|選手|相棒|仲間|[敵子]|観客|[鳥犬猫]|相手|友だち|同僚|先輩|後輩)$/.test(other[1])))return other[2]
 return text
}

const ideas={
 skybeat:[['膝を曲げて勢いをつけ、空で手を打って一礼','dip','bow'],['胸を張って飛び上がり、照れ隠し','proud','scratch'],['はっとして跳び、着地で万歳','shock','cheer'],['うなずいて始め、手を振る','nod','wave']],
 floatbeat:[['首をかしげて浮かび、気に入って万歳','tilt','cheer'],['得意げに浮かび、最後はお辞儀','proud','bow'],['驚きつつ浮かんで照れ隠し','shock','scratch'],['うなずいて始め、手を振る','nod','wave']],
 spinkick:[['一度身を沈め、蹴りを決めて胸を張る','dip','proud'],['はっとして反撃し、強がって照れる','shock','scratch'],['うなずいて蹴り、一礼','nod','bow'],['自信満々で蹴って万歳','proud','cheer']]
}
const emptyHouse=/無反応|静まり返|静か(?:なまま|だった|で)|(?:^|[、,。]|[でらがはと])(?:シ[ーィ]ン|しーん)(?=[とだっに。、,]|$)|スベ[りるっ]|[す滑]っ[たて]|(?:誰も|だれも|観客[がは]|客[がは]).{0,8}(?:いな|見て|来な|反応|聞い|無[言反])|盛り上がら|音が(?:鳴ら|出な)|無音|気まず|空振り|(?:[たはがの]の?|のは)(?:ひとり|自分|[ひ一]人)だけ(?![無有]重力)/
const stumble=/(?:勢い余|バランス|着地|足元|降り|足が).{0,9}(?:失敗|ミス|崩|(?:滑|すべ)(?:っ|らせ)|転[んぶ]|こけ|コケ|尻|しりもち|つまず)|尻[餅も]|尻から落|しりもち|すってんころりん|ひっくり返/
const ending=/お辞儀|おじぎ|一礼|会釈|拍手|手拍子|礼を|万歳|バンザイ|手を[振ふ]|びっくり|照れ|キメ|決め|[自得]慢|ドヤ|頭を[掻か抱]|胸を張|首を[傾か]|倒れ|尻|しりもち|こけ|転[んぶ]|肩を落|地団駄|土下座|しょんぼり|落ち込|うなだ|ジャンプ|飛行|浮遊|回し蹴り|滑空|泳ぎ?|ダッシュ|ダンス|踊|エネルギー|ビーム|[光弾]|発射/
const respond=s=>{
 if(stumble.test(s))return step('plop')
 if(/^(?:少し|急に)?(?:照れ|[恥は]ずかし)/.test(s))return step('scratch')
 if(/^(?:きめ|キメ|決め)(?:ポーズ|顔|る)/.test(s))return step('proud')
 if(/^(?:地上で|自分で|両手で|その場で|[1-3一二三]回)?(?:拍手|手拍子|クラップ|手を[叩打]|手をたた)/.test(s)){
  const times=s.match(/([123一二三])回/)?.[1]
  return {...step('clap'),...(times?{beats1:String(Number(times)||' 一二三'.indexOf(times))}:{})}
 }
 return jetAction(s)?.intent??companion(s.replace(/(弾|球|レーザー|ビーム|光線)(を)?飛ば[すし]/,'$1を放つ'))
}
function performScenes(rows){
 if(rows.length>6)return {error:'一つの演技には6場面まで入れられます。',choices:[]}
 if(rows.some((r,i)=>r.plan==='plop'&&onStage(rows[i-1]?.plan)))return playScenes(rows,{plop:[]})
 return playScenes(rows,ideas)
}
function punchline(intent,s){
 if(stumble.test(s))return performScenes([intent,step('plop')])
 if(!emptyHouse.test(s))return
 const embarrassed=/照れ|[恥は]ずかし/.test(s)
 const surprised=/驚|びっくり/.test(s)
 const lost=/困惑|困っ|頭を抱/.test(s)
 const down=/しょんぼり|肩を落と|落ち込|がっかり/.test(s)
 const silence=/無音|音が|聞こえ|鳴らない/.test(s)
 const tail=embarrassed?'scratch':surprised?'shock':lost?'worry':down?'sad':null
 const plays=tail?[
  [null,tail],['tilt',tail],['proud',tail]
 ]:silence?[
  ['tilt','worry'],['shock','scratch'],['proud','sad']
 ]:[
  ['shock','sad'],['tilt','scratch'],['proud','worry']
 ]
 const labels=tail?['首をかしげてから','得意げな顔をしてから']:
  silence?['驚いて照れ隠し','胸を張ったあと、しょんぼり']:['首をかしげて照れ隠し','得意げな顔から一転、頭を抱える']
 const takes=plays.map(([before,last],i)=>{
  const rows=[intent,...(before?[step(before)]:[]),step(last)]
  const {takes:[take]}=performScenes(rows)
  const first=tail?{scratch:'照れ隠し',shock:'驚く',worry:'頭を抱える',sad:'しょんぼり'}[tail]:silence?'首をかしげて困惑':'驚いてしょんぼり'
  return {...take,label:i?labels[i-1]:first}
 })
 return {intent:takes[0].intent,note:takes[0].note,directed:true,source:'suggestion',takes,selected:0}
}

export function directSky(text){
 const raw=text.normalize('NFKC').trim().toLowerCase()
 if(raw.length>80)return
 if(/して自分で自分に拍手/.test(raw))return
 const s=performanceText(raw)
 if(!motion.test(s)||!(beat.test(s)||wheel.test(s))||blocksMotion(s))return
 // A counted interlude between two jumps is a separate scene.
 if(/(?:ジャンプ|跳躍|[跳飛]んで)(?:して)?(?:から)?[1-3一二三]回の?(?:拍手|手拍子).{0,10}(?:再び|もう一度|また|最後に)(?:ジャンプ|跳躍|跳ぶ)/.test(s))return
 if(contactBetween(s)||/着地(?:したら|して|後に|時に|した瞬間に)?[、,]?(?:もう|再び|また|さらに)/.test(s)){
  // A second request on the ground must not replace the airborne
  // gesture. Neither one alone satisfies the user's timing.
  const landing=s.match(/^(.+?)[、,]?(?:着地|[床地]面?に[降お]り)(?:して|たら|したら|て|した瞬間に|時に|後に)?[、,]?(?:もう|再び|また|さらに)?(.+)$/)
  if(landing){
   const first=skyAction(landing[1]),rest=respond(landing[2].replace(/^一度/,'1回'))
   if(first?.intent&&rest)return performScenes([first.intent,rest])
  }
  return
 }
 const finish=stumble.test(s)||emptyHouse.test(s)
 // A quiet room is an outcome. Its occupants cannot retroactively
 // become the performer just because the sentence names an audience.
 const stem=finish?s.split(/(?:[でに](?:客席|会場|周り)[はが]|したら|ったら|ってたら|したのに|たのに|なのに|けれど|けど|した途端|そしたら)/)[0]:s
 const whole=(stem!==s&&skyAction(stem))||skyAction(s)
 // Offer the airborne action to the same outcome model as the other
 // stunts. Only the part before a turn in the story can be the setup.
 if(!finish&&!whole?.error&&!/(?:あと|後|最後)に?(?:照れ|[笑踊驚]|お辞儀|一礼|万歳)/.test(s)&&/たら|だら|なのに|けれど|したのに|ところが|すると|[たの]後|オチ|成功|観客|拍手喝采|充電|電池|視界|[目頭]が|めまい|大歓声|金メダル|優勝|力尽|[怖恐]く|見[らて]|息切れ|歓声|大うけ/.test(s)){
  const performance=finishStory(s.replace(/視界が(?:ぐる|グル){1,2}/g,'目が回った'),t=>skyAction(t)?.intent)
  if(performance)return performance
 }
 if(whole?.intent&&/(?:、|,)(?:ジャンプ|飛び上がり|跳躍)(?:[一1]回|[一1]発|は一度)/.test(s))return performScenes([whole.intent])
 if(whole?.intent&&/、(?:高さは?|(?:手|バンザイ|万歳|頭上|胸元)の(?:高さ|位置|あたり))/.test(s))return performScenes([whole.intent])
 if(whole?.intent&&finish&&!separateEvents(s))return punchline(whole.intent,s)
 if(whole?.intent&&!separateEvents(s)&&!/[、,。]|(?:して|いて|って|んで)(?:から|お辞儀|照れ|決め|[一お]礼|キメ|ガッツ|ドヤ|胸を張|万歳|土下座|尻|頭を抱|地団駄|しりもち)/.test(s))return performScenes([whole.intent])
 for(const parts of divisions(s)){
  const found=parts.map(t=>skyAction(t))
  if(whole?.intent&&!separateEvents(s)&&found.some(f=>f?.intent)&&
     parts.some((t,i)=>!found[i]&&/^(?:ぷか|フワ|ふわ|手の位置|浮い|宙に浮|空中で|高く|(?:[左右]膝|胸の|頭の))/.test(t)))continue
  if(!found.some(f=>f?.intent))continue
  const rows=parts.map((t,i)=>found[i]?.intent??(ending.test(t)||i===0?respond(t):undefined))
  if(rows.some(r=>!r))continue
  if(stumble.test(s)&&onStage(rows.at(-1).plan)&&!rows.some(x=>x.plan==='plop'))rows.push(step('plop'))
  return performScenes(rows)
 }
 if(!whole)return
 if(whole.error)return whole
 return punchline(whole.intent,s)??performScenes([whole.intent])
}
