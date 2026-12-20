// A background event can be a noun in the sentence. Resolve the
// response or the person's job before extracting movements from it.
import {blocksMotion} from '../planner/text-guard.mjs'
import {step} from './play-scenes.mjs'
const direct=intent=>({intent,source:'direct'})
const act=plan=>direct(step(plan))
const event=/舞踏|[円輪]舞|ワルツ|ダンス|踊|社交|[三3]拍子|ステップ|[交管]響|演奏|音楽|曲[をで]|舞台/
const visitor=/相手|相棒|親友|友[達人]|主人公|英雄|ヒーロー|姫|殿下|家来|家臣|騎士|王子|勇者|彼女?|ファン|観客/
const arrival=/跪|ひざま|片[膝ひ]|(?:膝|ひざ)をつ|着地|登場|降臨|忠誠|求婚|プロポーズ|告白/
const bow=/お[辞じ][儀ぎ]|会釈|一礼|[拝敬]礼|[頭あ]を下げ|頭を[さ下]げ/
const clap=/拍手|手拍子|手を[た叩]/
const body=/浮[くきいか]|漂|[上空]昇|ふわふわ|ホバリング|[空宙]を|無重力|跳|ジャンプ|飛[んぶび]|地団駄|土下座|一回転|[二2三3]回転|[左右]手|空[中へ]|[膝ひ]ざ?を抱え/
const playing=/(?:指揮棒|タクト)を[振ふ]|指揮(?:を[取と]|を?し|者|する|を$)/
const directions=/のを見|見て|に向かって|見物|見学|見ながら|観客|眺め|を見[るた]|[応声]援|応えて|見守/
const negated=/(?:を|は)?(?:するな|[しや]ない|禁止|なし|拒否|やめ|不要|せず|抜き)|[な止]いで|[らさ]ず|ずに|しません|しなくて/
const clips=/[→⇒]|その後|最後に|してから|[たの]あとに|[たの]後に/
export function offStage(raw){
 const s=raw.normalize('NFKC').replace(/\s/g,'')
 if(!s||s.length>80||clips.test(s))return
 // Only isolate a positive request when a named action has been
 // removed and the rest stands on its own.
 const instead=s.match(/^(?:踊らず|(?:ペアダンス|ワルツ|社交ダンス|ダンス|片膝|跪くの|演技|お辞儀)(?:は|を)?(?:せず|抜きで|しないで)|跪かず)(?:に)?[、,]?((?:[軽深]く|[一二三123]回)?(?:拍手|手拍子|お辞儀|会釈|一礼)(?:だけ|する|して|してね|してほしい|してください)?)[。!]?$/)
 if(instead)return {only:instead[1].replace(/だけ$/,'')}
 if(blocksMotion(s)||/何ですか|教えて|知りたい|どうやる|方法|解説|翻訳|図解|意味を|説明して|描いて|どんな曲|[演表]示して|検索/.test(s))return
 // Read the reaction from the observer's side. "The athlete saw
 // the spectators clap" is not a directive for the athlete to clap.
 const witness=s.match(/(?:選手|演者|競技者|ダンサー|友達|親友|仲間|人|姿|の)を(?:見(?:ながら|て|守って)|眺めて)[、,]?((?:(?:私|自分|僕|俺|わたし)(?:も|は|が))?(?:思わず|大きく|力強く|思い[切き]り|そっと|静かに|盛大に|指先で)?(?:[1-6一二三四五六]回)?(?:拍手|手拍子|手を(?:叩|たた)[くいっ])(?:し?[たて]|する|いて|したい)?)[。!]?$/)
 if(witness&&!negated.test(s))return {only:witness[1].replace(/^(?:私|自分|僕|俺|わたし)(?:も|は|が)/,'').replace(/手を(?:叩|たた)(?:く|いた|いて)$/,'拍手')}
 // For a loose prop, show the reach towards it. There is no real
 // object in the exported skeleton, so do not promise a grasp.
 const prop=s.match(/(?:倒れかけ|落ちかけ|ぐらつ|揺れ|滑り(?:落ち|そう)|倒れそう|崩れかけ).{0,14}(?:植木鉢|花瓶|箱|荷物|瓶|ビン|コップ|積み木|グラス|本|皿|マグカップ)を(両|右|左)(?:の)?手で(?:押さえ|おさえ|支え|ささえ|受け止め|つか|掴)/)
 if(prop&&!negated.test(s)&&!/(?:ずに|落とした|手遅れ|届かな|間に合わ|られな|失敗|ふりをやめ|他人|相手|友人|友達|[姉妹兄弟]|あの人|飛び|ジャンプ)/.test(s))return {only:prop[1]+'手を前に伸ばす'}
 // Remove a negated attempt only when the remaining personal
 // request is an unambiguous single action.
 const alternative=s.match(/(?:よろけ|ぐらつ|転[び倒]|踏[みん]|つまず).{0,14}(?:は?やめ(?:て|てね)|なしで|入れずに?|抜きで|しないで)[、,]?(?:最後は|その場で|代わりに)?((?:[左右]に)?(?:回転)?ジャンプ|お辞儀|一礼|会釈|拍手)(?:だけ|のみ)(?:で|して|お願い)?[。!]?$/)
 if(alternative)return {only:alternative[1]}
 if(/(?:人|選手|演者|ダンサー|同僚|友人|仲間|友達)の(?:横|隣|そば|後ろ|脇)で(?:小さく|軽く|大きく)?(?:うなず|頷)(?:く|いて|いた)[。!]*$/.test(s)&&!negated.test(s))return direct({motion:'routine',plan:'nod',.../小さく|軽く/.test(s)&&{size1:'soft'}})
 // A cancelled wobble can end with a proud pose.
 if(/(?:よろけ|ふらつ|ぐらつ|転ば|転び|つまず).{0,5}(?:ずに?|ないで|入れずに?)[、,]?(?:着地(?:で|後に)?)?(?:最後に|すぐ|軽く|ぐっと|力強く)?胸を張(?:る|って|ってね)[。!]*$/.test(s)&&!body.test(s))return act('proud')
 if(!event.test(s)&&!arrival.test(s)&&!playing.test(s)&&!/(?:[二2]人|ふたり)で/.test(s))return
 if(/(?:感想|意見|評価|要約)(?:は|を)?(?:言って|聞かせ|教えて|書いて|述べて)|どんな感想/.test(s))
  return {error:'動きの例は「見終わってうなずく」「驚いて拍手」のように入力できます。',choices:[]}
 if(!body.test(s)&&!negated.test(s)&&/^(?:息を合わせて)?(?:[二2]人|ふたり)で(?:一緒に)?(?:手拍子|拍手)して(?:一礼|お[辞じ][儀ぎ])/.test(s))
  return direct({motion:'routine',plan:'clap-bow'})
 if(!body.test(s)&&!clap.test(s)&&!/手を[振ふ]|万歳|[踊舞]っ|踊[るり]/.test(s)&&bow.test(s)&&!/お辞儀(?:は|を)?(?:しない|せず|やめ|なし|抜き)|一礼(?:は|を)?(?:なし|しない)/.test(s)&&
  (/立ったまま|跪かない|(?:片膝|ひざまずき|跪き).{0,6}(?:なし|抜き)|(?:二人|ふたり)で.{0,5}(?:お辞儀|礼)/.test(s)))return act('bow')
 if(negated.test(s))return
 if(playing.test(s)&&!directions.test(s)&&!body.test(s)&&
  !/(?:指揮者|指揮する人)(?:が|の|を|に|と).{0,6}(?:踊|ダンス|見|拍手|礼|まねて踊)/.test(s)&&!/指揮[官権]|軍|部隊|作戦|上官|兵士|監督/.test(s))
  return direct({motion:'A26'})
 if(!body.test(s)&&clap.test(s)&&!bow.test(s)&&
  (playing.test(s)&&directions.test(s)||/誘われ.{0,10}(?:感動|嬉|うれし|感激|喜び)/.test(s)))
  return {only:(s.match(/(?:[一二三四五六1-6][回度])?(?:拍手|手拍子)/)?.[0]??'拍手')}
 if(/(?:跪|ひざま|片[膝ひ]|求婚|プロポーズ|膝をつ|膝を着).{0,9}(?:かれた|された|差し出された|誘われた).{0,11}(?:驚|びっくり|仰天)/.test(s))
  return act('shock')
 if(arrival.test(s)&&visitor.test(s)&&/に(?:こっくりと?|一度|軽く)?(?:うな[ずづ]|頷)/.test(s)&&!body.test(s))return act('nod')
 if(!event.test(s)||body.test(s))return
 if(clauses(s))return
 if(/(?:[中休]止|キャンセル).{0,7}(?:という|する|知らせ|仕草)/.test(s))return act('refuse')
 if(/乾杯/.test(s))return direct({motion:'R48'})
 if(/(?:断られ|拒否され|ふられ).{0,8}(?:驚|びっくり|ショック|仰天)/.test(s))return act('shock')
 if(directions.test(s)&&!/(?:自分|一緒|つられ|誘われ|振り付け).{0,5}(?:踊|舞[うっり]|ワルツを|ステップ)/.test(s)){
  if(/(?:二人|ふたり|ペア|姫|王子|カップル).{0,12}(?:踊[るりっ]|舞[ういっ])/.test(s)&&/声援|応援/.test(s))return direct({motion:'R29'})
  if(/(?:見学|観客|見物)(?:する)?(?:だけ|[、,。]|[をのに])/.test(s)&&!clap.test(s)&&!bow.test(s)&&!/手を振|応援|驚|びっくり|万歳|誘|声援/.test(s))return act('nod')
 }
}
function clauses(s){
 return /(?:踊りながら|踊ったあと|踊ってから|手を振りながら|ワルツから|ワルツの後|踊って.{0,8}から|一緒に踊ろう)/.test(s)
}
