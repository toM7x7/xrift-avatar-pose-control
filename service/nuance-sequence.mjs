// A complete gesture is allowed to carry its own timing, footwork
// and laterality. Match complete clauses before asking the ranker. A
// nearby noun is never enough to cast an observer as the performer.
import {requestedEncounter} from './encounter-language.mjs'
import {nuanceRoles} from '../src/authoring/nuance.mjs'
const verbs={
 peek:/^(?:のぞ[くきい]|覗[くきい]|見入|見つめ|気にな|興味津々|好奇心|なになに|どれどれ|何だろ|耳を澄ま)/,
 recoil:/^(?:びっくり|ビックリ|驚[きいくか]|び[くっ]と|びくっ|ビクッ|ぎょっと|仰天|のけぞ|たじろ)/,
 joy:/^(?:喜[ぶびん]|うれし|嬉し|歓喜|やった|はしゃ[いぐ]|大喜び)/,
 shy:/^(?:照れ|てれ|恥ずかし|はにか|赤面|もじもじ|目をそら|きまず|気まず)/,
 loss:/^(?:がっかり|しょんぼり|落ち込|落胆|うなだれ|肩を落と|しゅん|絶望|がくっと)/,
 relief:/^(?:ほっと|ホッと|一安心|ひと安心|安堵|安心|一息|無事だった|事なきを|胸をなで下ろ)/,
 resolve:/^(?:意を決|覚悟|決意|やる気|奮起|気合[いを]|決心|よしっ?|やってやる|勇気を[出振]|(?:私|僕|俺)に任せ)/,
 pride:/^(?:自慢|ドヤ|どや|得意げ|勝ち誇|誇らし|自信満々|胸を張|堂々|ふふん)/
}
const literals=[
 ['wave',/^(?:手を振る|手を振っ|手を振|手を振り|おはよう|こんにちは|挨拶|あいさつ|手振り|やっほー)$/,'手を振る'],
 ['bow',/^(?:お辞儀|おじぎ|会釈|一礼|礼をする|お辞儀し|頭を下げ)$/,'お辞儀'],
 ['jump',/^(?:ジャンプ|飛び跳ね[る]?|跳び上が[るっ]|飛び上が[るっ])$/,'ジャンプ'],
 ['clap',/^(?:拍手|手を叩[くい])$/,'拍手'],
 ['dogeza',/^土下座$/,'土下座'],
 ['stomp',/^地団駄(?:を踏[むん])?$/,'地団駄'],
 ['collapse',/^崩れ落ち[るた]?$/,'崩れ落ちる'],
 ['lie',/^寝転[がん][るだ]?$/,'寝転がる'],
 ['wild',/^激し[いく]ダンス$/,'激しいダンス'],
 ['tilt',/^(?:首を(?:かしげ|傾げ)[る]?|小首をかしげ[る]?)$/,'首をかしげる']
]
const connector=/(?:→|⇒|それから|そして|その後[には]?|そのあと[には]?|続いて|次に|からの|あと(?:で)?|てから|けれども?|だけど|でも|けど|(?:、|。)(?=最後に)|(?<![左右])から(?![だの])|[、。](?!$))/
const accents=/突然|急に|大きく|大げさに|思いきり|思い切り|思いっきり|全力で|そっと|さっと|小さく|ちょっと(?:だけ)?|控えめに?|ゆっくり(?:と)?|素早く|速く|一瞬で|ゆったり(?:と)?|静かに|最後[には]|最初[には]|一度|まず[は]?|少し(?:だけ)?/g
const travel=/(?:足(?:は|を)?(?:動かさず(?:に)?|動かさないで|そのまま|固定|止めて)|その場で|(?:前|後ろ)[へに][1一]歩(?:出て|下がって|踏み出し(?:て)?)?|[一1]歩(?:前[へに]?|後ろ[へに]?|踏み出[すし](?:て)?|後ずさり(?:し(?:て)?)?)|後ずさり(?:し(?:て)?)?|踏み出さずに?)/g
const laterality=/(?:左|右)(?:手|足|側|から)(?:で|から|は|を)?/g
const end=/(?:[っいん]?て|した|する|して|してる|し|だった|です|になって|してください|してほしい|ように|ふうに|感じで|のポーズ|の反応|な感じで|してみて|してみる|する様子)$/
const clean=s=>s.replace(/[\s、。,.!！?？「」]/g,'')
function clause(part,settings){
 const raw=clean(part)
 if(/右.+左|左.+右|前.+後ろ|後ろ.+前|ゆっくり.+速く|速く.+ゆっくり|大きく.+小さく|小さく.+大きく/.test(raw))return
 const encounter=requestedEncounter(raw,settings)
 if(encounter?.length===1)return {...encounter[0],encounter:true}
 const mods=settings(raw)
 if(/左足|右足/.test(raw)&&/動かさない|固定|その場/.test(raw))return
 const body=raw.replace(/^(?:うれし|嬉し)そうに(?=(?:ジャンプ|跳び|飛び))/, '').replace(accents,'').replace(travel,'').replace(laterality,'').replace(/^(?:そして|ふと|急に|一旦|いったん)/,'')
 if(!body||/しない|じゃない|なかった|やめ|ないで|っぽく|[がはを]見|した人|され|しながら|つつ|ふりして/.test(body))return
 const label=body.replace(end,'').replace(/し$/,'')
 // Only consume plain skill names and supported modifiers. Special
 // landings, simultaneous actions, counts etc. stay with their own parser.
 for(const [id,re,title] of literals){
  if(!re.test(body)&&!re.test(label))continue
  if(mods.signal||mods.hold||mods.hand&&id!=='wave')return
  return {id,mods:{...mods,...id==='jump'&&{beats:'1'}},title}
 }
 for(const [key,test] of Object.entries(verbs)){
  const m=test.exec(body)
  if(!m||!/^(?:込[むんみ]|込んだ|こんだ|こむ|き込む|きこむ|だ|んだ|た|な|に|[っいてしらこす]|る|れる|れて|いた|った|そうに|そう|げに|を|と|り|く|で|たら|がる|なった|決め[てる]|固め[てる]|入れ[てる]|息をつ[くい]|肩の力を抜[くい]|目をそら[すし]|目を逸ら[すし]|顔を隠[すし]|隠し|せて|振り絞[るっ]|欲しい|ください|から|ポーズ|する|反応|して|してみて|してほしい|になって|になる|しました|する様子|する感じで|みたい|しそう|ました|です|だけ){0,4}$/.test(body.slice(m[0].length)))continue
  if(/[左右]足/.test(raw)&&(!mods.signal&&!['resolve','recoil'].includes(key)||mods.signal==='stay'))return
  return {key,mods,title:nuanceRoles[key]}
 }
}
export function literalBeats(s,settings){
 const parts=s.replace(/(?:、|。)(?=そして|その後|そのあと|次に|それから|でも|だけど)/g,'').replace(/(てから|けど|そして|からの|その後|そのあと|次に|続いて|それから|[⇒→])[、。]/g,'$1').split(connector)
 // Combining teleportation with physical travel needs an explicit pose
 // request. An animation file cannot deliver a world-space teleport.
 if(parts.length>1&&parts.some(p=>/瞬間移動|ワープ|テレポ/.test(p)&&!/ポーズ|構え|ふり/.test(p)))return
 if(parts.length>6||parts.some(x=>!x.trim()))return
 const steps=parts.map(x=>clause(x,settings))
 if(!steps.every(Boolean))return
 if(!steps.some(x=>x.key||x.encounter)&&steps.length!==2)return
 if(steps.length===1&&steps[0].encounter)return
 if(steps.length===1&&!Object.keys(steps[0].mods).length&&!/^(?:私|僕|俺)に任せ|^よし[、!。]?やるぞ/.test(s))return
 if(steps.some((x,i)=>['joy','loss'].includes(x.key)&&['joy','loss'].includes(steps[i-1]?.key)))return
 return steps
}
