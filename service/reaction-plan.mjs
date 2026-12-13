// Shared scene planner. Only full readings can generate directly. Partial
// matches are for explicit selection, never inputs to the physics solver.
import model from '../src/authoring/masters-v1.json' with {type:'json'}
import {rankPhrases} from './character-model.mjs'
import {unsupportedAction} from './motion-language.mjs'
import labels from '../src/authoring/learned-labels.json' with {type:'json'}
import {learnedNames} from '../src/authoring/dynamic-intent.mjs'

const roles={
 驚き:['R33','上体を引いて両手を開く'],疑い:['R52','横を見てからもう一度振り向く'],
 落胆:['R34','肩を落とし、頭を下げる'],共感:['R12','身を乗り出して二度うなずく'],
 納得:['R13','少し引いてから深くうなずく'],困惑:['R38','両手を浮かせて肩をすくめる'],
 照れ:['R32','顔をそらして髪に手を添える'],喜び:['R31','片手を高く突き上げる'],
 悔しさ:['R39','膝を曲げて下を向く'],期待:['R40','小刻みに弾んで期待を伝える'],
 応援:['R29','拳を胸の横で弾ませる'],脱力:['R56','力が抜けて膝で止まる'],
 怖がる:['R36','両腕を寄せてそっとのぞく'],怒り:['R35','肘を張って顔を背ける'],
 歓迎:['R04','胸を開いて両腕で迎える'],感謝:['R21','胸元に手を寄せて会釈する'],
 自慢:['R73','両腕で力こぶを見せる'],緊張:['A11','肩を上げ、息を吐いて腕をほぐす'],
 見間違い:['A51','振った手で髪を直してごまかす'],眠気:['A18','うとうとしてから背を伸ばす']
}
export const readings=Object.keys(roles)
const cues=[
 [/びっくり|ビックリ|驚(?:く|き|い(?:て|た))|おどろ(?:く|き|いた)|びくっ|ビクッ|ぎょっ|わーお|😲|😳/,'驚き'],
 [/うんうん|それな|わかるわかる|共感|同意|そうそう|ほんとそれ|わかりみ|相[づ槌]ち?/,'共感'],
 [/納得|なるほど|腑に落ちた/,'納得'],
 [/がっかり|ガッカリ|がーん|ガーン|ショック|落ち込む|しょぼん|しょんぼり|へこむ|😞/,'落胆'],
 [/困惑|困っ(?:た|てる)|戸惑(?:う|い)|困る|あたふた|困り果てた/,'困惑'],
 [/照れ(?:る|てる|くさい|くさそうに?|た)?|テレる|赤面/,'照れ'],
 [/喜(?:ぶ|び|んだ)|大喜び|うれし(?:い|そう)|歓喜|大歓声|大はしゃぎ|ガッツポーズ|🙌/,'喜び'],
 [/くやしい|悔し(?:い|がる)|くやしがる|ちくしょう/,'悔しさ'],
 [/待ちきれない|興奮して待っていられない|楽しみ|ワクワク|わくわく|期待/,'期待'],
 [/もう限界|疲れた|くたくた|疲労困憊|疲れ果てた|ぐったり|脱力/,'脱力'],
 [/おびえる|怯える|こわがる|怖がる|怖い|ビビる|怯えた/,'怖がる'],
 [/怒る|怒った|怒り|激おこ|ムカッ|ぷんすか|ぷんぷん|😡/,'怒り'],
 [/感謝|ありがたい|お礼|ありがとう|🙏/,'感謝'],
 [/応援|声援|ファイト|がんばって|がんばれ/,'応援'],
 [/緊張|緊張してる|緊張をほぐす/,'緊張'],
 [/眠い|ねむい|眠そう|うとうと|眠気/,'眠気'],
 [/おはよ(?:う|ー)?[、,]いい朝だね/,'R09'],
 [/はじめまして[、,]よろしく|初めまして[、,]よろしく/,'R03']
]
const ambiguous=[
 [/えっ*|ええ+|えー+|まじ(?:かよ|か|で)?|マジ(?:かよ|か|で)?|うそ(?:でしょ)?|嘘でしょ|信じられない|ドン引き/,'驚き','疑い','困惑'],
 [/すごい|すごっ|すげー|さすが|おお+|おー+|最高|感動/,'驚き','喜び','応援'],
 [/おふざけ|ふざける|変|面白|おもしろ|ふざけた|ヘンテコ|変な|面白い|おもしろい|ネタ|笑える|ウケ狙い/,'A41','R51','A44'],
 [/ツッコミ|なんでやねん|ずっこけ|ズッコケ/,'R64','R52','R38'],
 [/笑う|大笑い|爆笑|笑った|草|w{2,}|😂/,'R40','R31','A44'],
 [/かわいい|可愛い|かわいく/,'R75','照れ','R47'],
 [/リアクション|反応|感情|エモート/,'共感','驚き','喜び'],
 [/ドヤ顔|ドヤる|ドヤッ|自慢/,'自慢','R50','A17']
]
for(const row of [...cues,...ambiguous])row[0]=new RegExp('^(?:'+row[0].source+')$')
const exact=(re,s)=>re.test(s)
const dictionary=new Map()
for(const [id,name] of Object.entries(learnedNames)){
 for(const p of [name,...(labels[id]?.phrases??[])]){
  const key=p.normalize('NFKC').replace(/[。!?]+$/,'')
  if(!dictionary.has(key))dictionary.set(key,new Set())
  dictionary.get(key).add(id)
 }
}
function unpack(text){
 if(!text||text.length>80)return
 let s=text.normalize('NFKC').replace(/\s/g,'').replace(/[!?.。…]+$/,'')
 const original=s
 if(/^(?:合成|[0-9])|[→+]|しない|やめて|せず|ずに|禁止|不要|じゃなく/.test(s))return
 s=s.replace(/^(?:今日は|思わず|なんか|ちょっと|なんとなく|めっちゃ|すごく|とても|すごい勢いで|全力で)[、,]?/,'')
 const speed=s.match(/^(ゆっくり|素早く|のんびり|元気に|速く|しぶしぶ)/)?.[0]
 if(speed)s=s.slice(speed.length)
 for(let i=0;i<5;i++){
  const reduced=s.replace(/(?:を?お願い(?:します)?|して(?:ください|ほしい)?|してください|を?する|したい|した|のような|そうに|っぽく|ような|感じ(?:で|の)?|リアクション|モーション|ポーズ|仕草|動き|反応|気分|みたいな|だよ|だね|です|っぽい|的な|に|な|の|を)$/,'')
  if(!reduced||dictionary.has(s)||[...cues,...ambiguous].some(([re])=>exact(re,s)))break
  if(s===reduced)break
  s=reduced
 }
 return {s,original,pace:speed?(/元気|素早|速く/.test(speed)?'fast':'slow'):undefined}
}
function option(key,pace){
 const [motion,reason]=roles[key]??[key,labels[key]?.phrases[1]]
 const label=learnedNames[motion]
 return {label,reason:reason??label,intent:{motion,...(pace&&{pace})}}
}
export function reactionPlan(text){
 const parsed=unpack(text)
 if(!parsed)return
 const {s,original,pace}=parsed
 const menu=ambiguous.find(([re])=>exact(re,s))
 const cue=cues.find(([re])=>exact(re,s))
 const keys=menu?.slice(1)??(cue?[cue[1]]:Array.from(dictionary.get(s)??[]))
 if(!keys.length||original===s&&dictionary.has(s)&&!menu)return
 const choices=keys.map(k=>option(k,pace)).filter(c=>c.label)
 if(choices.length>1)return {choices,error:'どの表現が近いですか？'}
 const first=choices[0]
 if(first)return {intent:first.intent,mood:first.reason,source:'suggestion'}
}

// Relax the confidence gate only for a shortlist that requires a click.
function blocked(s){
 s=s.replace(/遠足|満足|足りる|顔が赤|笑顔|真顔|上手|相手|苦手|選手|手紙|指輪|目指|指名|指示|手伝|拍手喝采|足音|寝てない|眠れない|一睡もしてない|知らない|届かなかった/g,'・')
 return unsupportedAction(s)||/合成|なし|せず|やらず|無い|な[いく]|ずに|禁止|不要|やめ|以外|ません|[→+0-9]|[左右両]|手|腕|腰|頭|首|脚|足|膝|指|顔|向く|座|踊|歩|屈伸|立つ|お辞儀|静止|ながら|てから|次に|その後|走|逆立ち|回転|速度|テンポ|BPM/i.test(s)
}
export function relatedReactions(text){
 const parsed=unpack(text)
 if(!parsed||blocked(parsed.original))return
 const {s,pace}=parsed
 if(s.length<2)return
 const ranked=rankPhrases(model.scenes,s)
 if(!ranked.length||ranked[0].label==='reject')return
 const matches=ranked.filter(({label,confidence})=>{
  if(!labels[label]||confidence<.08)return false
  // Require an actual shared cue, not just punctuation or a common suffix.
  return labels[label].phrases.some(p=>Array.from(p).some((_,i)=>{
   const token=p.slice(i,i+2)
   return token.length===2&&s.includes(token)&&!/^([ぁ-ん]{2}|[ー！。])$/.test(token)
  }))
 }).slice(0,3)
 if(!matches.length)return
 return {message:'近い表現を選んで試せます。',choices:matches.map(x=>option(x.label,pace))}
}

// The local language model ranks semantic readings for a scene.
// Disallow extra actions and negation. A proposal never starts playback.
export function proposeReading(text,reading){
 const parsed=unpack(text)
 if(!parsed||!Object.hasOwn(roles,reading)||blocked(parsed.original))return
 return option(reading,parsed.pace)
}

// Preserve strong cues before consulting the model. Uncertain associations
// affect the displayed shortlist only. They never start playback.
const signals=[
 [/疲れ|疲労|くたくた|へとへと|力尽き|ぐったり|クタクタ|限界/,'脱力'],
 [/待ち遠し|楽しみ|まだかな|順番が来|番が来|わくわく|ワクワク|そわそわ/,'期待'],
 [/褒め|ほめられ|顔が赤|照れ|赤面|恥ずかし/,'照れ'],
 [/物音|おばけ|幽霊|暗闇|真っ暗|悲鳴|怖|恐怖|ぞっと/,'怖がる'],
 [/助けて(?:もら|くれ)|ありがとう|感謝|親切にされた/,'感謝'],
 [/なくした|落とした|逃し[たて]|乗り遅れ|壊れ|紛失|失敗し|破れた|なくなった|失くした|失恋|落選|がっかり|振られた|落ち込/,'落胆'],
 [/合格|成功|優勝|プレゼントをもら|祝ってもら|当選|勝った|やった|喜ん/,'喜び'],
 [/目が点|びっくり|驚|突然(?!.{0,12}真っ暗)|いきなり|急に/,'驚き'],
 [/本番前|面接|スピーチ|発表の前|初舞台|緊張|ドキドキ|どきどき|心配/,'緊張'],
 [/負け|くやし|悔し/,'悔しさ'],
 [/ムカつ|怒り|腹が立|イライラ/,'怒り'],
 [/あくび|眠く|眠気|徹夜|まぶたが重|寝不足|一睡もしてない|寝てない/,'眠気']
]
export function sceneChoices(text,indices,draft){
 if(!proposeReading(text,readings[0]))return []
 const byId=new Map()
 function add(c){
  if(c?.label&&!byId.has(c.intent.motion))byId.set(c.intent.motion,c)
 }
 const exact=draft?.intent?.motion
 if(exact&&Object.hasOwn(learnedNames,exact))add(option(exact,draft.intent.pace))
 const hints=signals.filter(([re])=>re.test(text))
 if(hints.length===1)add(proposeReading(text,hints[0][1]))
 // When the sentence gives a clear emotion, keep the reranking within
 // compatible expressions. Unknown scenes retain the model's own order.
 const related={
  脱力:['眠気','落胆','困惑'],喜び:['自慢','感謝','驚き','期待'],
  落胆:['困惑','悔しさ','脱力','驚き'],照れ:['見間違い','喜び','驚き'],
  怖がる:['驚き','緊張','困惑'],期待:['喜び','緊張','驚き'],
  感謝:['喜び','照れ','共感'],眠気:['脱力','困惑','落胆'],
  緊張:['怖がる','期待','困惑'],悔しさ:['怒り','落胆','脱力']
 }
 const pool=hints.length===1&&related[hints[0][1]]
 for(const i of indices){
  if(Number.isInteger(i)&&(!pool||pool.includes(readings[i])))add(proposeReading(text,readings[i]))
 }
 if(pool)for(const role of pool)add(proposeReading(text,role))
 return [...byId.values()].slice(0,3)
}
