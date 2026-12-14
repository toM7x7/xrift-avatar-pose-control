import model from './beats.json' with {type:'json'}
import {rankPhrases} from '../service/character-model.mjs'
import {parseScore} from './score.mjs'

// The classifier names a beat. Only validated gestures can reach the renderer.
const beats={
 triumph:['歓喜','cheer proud strong'],pride:['自信','open proud'],hope:['期待','open dip soft 2'],
 shy:['照れ隠し','scratch turn soft'],down:['落胆','sad slow'],floor:['脱力','collapse'],
 shock:['驚き','shock fast'],confused:['困惑','tilt slow'],nervous:['緊張','tilt dip soft 1'],
 relief:['安心','nod slow'],recover:['立ち直り','proud strong'],offer:['差し出す','reach'],
 greet:['挨拶','wave'],thanks:['お礼・謝罪','bow'],apology:['平謝り','dogeza'],
 angry:['悔しさ','stomp strong'],jump:['跳躍','jump 1'],dance:['ダンス','dance'],rest:['寝転がる','lie']
}
export function beatFor(id){
 const [title,score]=beats[id]
 return {id,title,score}
}
function readBeat(part){
 // Prefer decisive later evidence over earlier cues in the same clause.
 part=part.replace(/だった(?:よ|ね)?$/,'だ').replace(/(?:になった|していた|してた|している|してる|でいた|ていた|でした|なのだ)$/,'')
 const candidates=[part,part.slice(-8),part.slice(-5)].map(x=>rankPhrases(model,x)[0])
 const best=candidates.reverse().find(x=>x?.confidence>=.69)??candidates.find(x=>x?.confidence>=.56)
 if(!best||!Object.hasOwn(beats,best.label))return
 const [title,base]=beats[best.label]
 let score=best.label==='dance'&&/激し|全力|踊り狂/.test(part)?'wild':base
 if(/^(wave|reach)$/.test(score)){
  const side=part.match(/(左|右|両)(?:の)?(?:腕|手)/)?.[1]
  if(side)score+=' '+({左:'left',右:'right',両:'both'})[side]
 }
 if(/ゆっくり|素早く/.test(part))score=score.replace(/ (slow|fast)/,'')+(/ゆっくり/.test(part)?' slow':' fast')
 return {title,score,id:best.label}
}
export function storyPlan(text){
 if(typeof text!=='string'||text.length>80)return
 const s=text.normalize('NFKC').replace(/\s+/g,'').replace(/[。!?…]+$/,'')
 const negative=/ない|しなかった|らず|ません|せず|ずに|禁止|喜ばず|なく|せんで|なしで|不要|やめ|以外|ではなく|じゃなく|なかったら|するな|振るな|踊らず|動かず|静止/
 // Body-specific instructions must keep their original controls.
 if(/腕|手を(?:上|あ|下|さ|伸|広|開|前|横)|振りながら|振りつつ|しつつ|腰|ひざを|膝を曲|屈伸|上下|横揺れ|左右に|テンポ|速さ|大きく|小さく|両手|同時|揺ら|向いて|合成/.test(s))return
 const unsupported=/[0-9秒+→]|[一二三四五六七八九十百]+回|BPM|教えて|文章|翻訳|検索|天気|書いて|キャンセル|しゃが|拍手して|スピン|回転|走って|歩いて|片足|逆立ち|宙返り|同時に/
 if(s.length>80||negative.test(s.replace(/知らない人|誰もいない|待ちきれない/g,''))||unsupported.test(s))return
 const parts=s.split(/と思ったら|とおもったら|のに|けれども?|けど|たところが|ところが|しかし|でも実は|直後に?|その後|そのあと|がまさかの|最後に|たあとに?|た後に?|てから|(?<=た)ら|[、,。!?…]/).filter(Boolean)
 if(parts.length<2||parts.length>3||parts.some(p=>/^(?:ゆっくり|素早く|速く|静かに|小さく|深く|軽く|お願い(?:します)?)$|(?:たいので|合わせて|に合わせ)$/.test(p)))return
 // One clause may set the scene without a gesture of its own.
 const steps=parts.map(readBeat)
 if(steps.length===3&&!steps[1]&&/たら/.test(s)&&!/[左右手腕足頭膝顔]|動|踊|振|跳|走|飛|立|座|寝|しゃが|礼/.test(parts[1]))steps.splice(1,1)
 if(steps.length===3&&steps[1]?.id===steps[2]?.id)steps.splice(1,1)
 if(steps.some(x=>!x)||steps.some((x,i)=>x.id===steps[i-1]?.id))return
 return assembleStory(steps,/と思ったら|のに|たら|まさか|直後|実は|ところが/.test(s))
}
export function assembleStory(steps,surprise){
 const [a,b]=steps
 if(steps.length===2&&surprise
  &&['pride','triumph','hope','dance','greet','offer'].includes(a.id)
  &&['shy','down','floor','apology','angry'].includes(b.id)){
  steps.splice(1,0,{id:'notice',title:'気づく',score:'shock fast soft'})
 }
 if(steps.every(x=>['jump','dance','offer','greet','thanks','apology','rest'].includes(x.id)))return
 const score=steps.map(x=>x.score).join(';')
 return {intent:parseScore(score),score,roles:steps.map(x=>x.id),mood:steps.map(x=>x.title).join(' → '),source:'suggestion'}
}
