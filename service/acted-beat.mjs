// A short named action from a separate clause, before or after a
// longer performance. A prop or external event belongs to its own act.
import {simpleBeat,directAir} from './air-director.mjs'
import {balanceAction} from './balance-language.mjs'
import {invertAction} from './invert-language.mjs'
import {closingPose} from './closing-pose.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

export const likely=/お[じ辞][ぎ儀]|一礼|会釈|おはよ|挨拶|こんにちは|手を?[振ふ]|拍手|ジャンプ|宙返り|逆立ち|倒立|飛び蹴り|[前後]宙|驚|びっくり|どや|ドヤ|胸を[張は]|得意げ|照れ|[頭顔]を[掻か]|万歳|バンザイ|ガッツ|得意|喜[ぶびん]|ダンス|踊[りるっ]|しょんぼり|がっかり|崩れ落ち|膝から崩れ|寝転|土下座|地団駄|[手腕]を腰に|頷|うなず|よろ[けめ]|踏みとど|こらえ|立て直/
export const action=(plan,opts)=>({motion:'routine',plan,...opts})
export function beside(s){
 if(/^礼(?:を(?:[すし]る?|した)?)?$/.test(s))return action('bow')
 if(!likely.test(s)||blocksMotion(s)||/からのパス|戻っ|返っ|ボール|自分[にの]|飛んでき|当た|キャッチ|直撃|[顔額]に|よけ|[避受]け|かが[むみん]|かわせ|反動|着地.{0,4}跳|踏み切|[投落]げ|[片両]手で(?!ガッツポーズ)|タイミング|驚くほど|のように|つもりで/.test(s))return
 if(/倒立|逆立ち/.test(s))return invertAction(s)
 if(/よろ|踏みとど|立て直|こらえ/.test(s))return balanceAction(s)
 const end=closingPose(s)
 if(end)return action(end.plan,end)
 if(/うなず|頷/.test(s))return action('nod')
 if(/^((?:小さく|大きく|力強く|思わず|勝利の|喜びの|ドヤ顔で))?ガッツポーズ/.test(s))return action('proud')
 if(/崩れ落ち|膝から崩れ/.test(s))return action('collapse')
 if(/喜[ぶびん]|バンザイ|両(?:手|腕)でガッツポーズ/.test(s)&&!/踊|ダンス|ジャンプ|拍手/.test(s))return action('cheer')
 if(/飛び蹴り|宙返り|[前後]宙|回転ジャンプ/.test(s)){
  const air=directAir(s,{setupOnly:true})
  return air?.intent?.plan&&!air.intent.plan.includes('-')?air.intent:undefined
 }
 return simpleBeat(s)
}
