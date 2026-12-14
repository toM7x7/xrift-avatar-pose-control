import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {readRequest} from '../service/request.mjs'
import {describe} from '../service/draft.mjs'

// Frozen before the first run. Do not feed the prompts or grading keys to training.
// One cue must end with a matching action. Two cues require distinct first and last
// beats in order. Dotted simultaneous actions count within their own beat only.
// This proxy scores the first plan, not timing, style, rendering or perceived intent.
export const cases={
 emotion:[
  ['なんだか無性にご機嫌です','cheer|jump|dance|sway|R31|R40|A21'],
  ['やらかした、穴があったら入りたい','scratch|turn|sad|collapse|bow|dogeza|R32|R38|R34|R24|A01'],
  ['もう堪忍袋の緒が切れそう','stomp|turn|R35|R39'],
  ['お腹の底からやる気が湧いてくる感じ','proud|cheer|jump|R31|R73|A17'],
  ['今日も空回り、心が折れました','sad|collapse|lie|R34|R39|R56|R61|A15'],
  ['あの子に名前を呼ばれて顔が熱い','scratch|turn|tilt|R32|A13']
 ],
 scene:[
  ['何年も会えなかった幼なじみと駅でばったり','wave|approach|open|welcome|cheer|shock|R08|R33|A02'],
  ['初出勤の朝、全員の視線がこっちに集まってる','tilt|dip|scratch|bow|turn|R32|R38|R36|A01|A11'],
  ['子犬が頑張って階段をのぼってる。あと一段だよ！','cheer|jump|reach|nod|R29|R28'],
  ['先輩に助けられたので心から恩を伝えたい','bow|dogeza|R21|A10'],
  ['暗い道で急に肩を叩かれた時の反応','shock|turn|jump|R33|R36|R52'],
  ['終電を目の前で逃した瞬間の気持ち','sad|collapse|shock|stomp|R34|R39|R33|A15']
 ],
 reversal:[
  ['満を持して登場、客席は全員寝ていた','proud|open|cheer|wave','sad|scratch|tilt|shock|collapse'],
  ['涙目で諦めかけたところに採用の連絡が届いた','sad|collapse|tilt','cheer|jump|proud|dance'],
  ['意気揚々と乾杯したらコップの底に穴があった','proud|open|cheer|reach','shock|tilt|sad|scratch'],
  ['雷に腰を抜かしたけど録音だと知って拍子抜け','shock|collapse|jump','nod|turn|scratch|tilt|sad'],
  ['憧れの選手に声をかけたらそっくりさんで赤っ恥','wave|approach|reach','scratch|turn|sad|bow'],
  ['新記録に沸いた直後、計測ミスが発覚','cheer|jump|dance|proud','sad|shock|collapse|scratch|tilt']
 ],
 metaphor:[
  ['風に揺れる柳になったつもりで','sway|lateral|A21|A23'],
  ['しぼんだ風船みたいに元気がなくなってく','sad|collapse|lie|R34|R56|R61'],
  ['バネ仕掛けのおもちゃみたいに勢いよく弾けて','jump|dip|vertical|bounce|A22'],
  ['雲の上にいるほど幸せな気分','cheer|jump|dance|sway|open|R31|R37|A21'],
  ['お化け屋敷に連れてこられた子鹿みたいな感じ','shock|tilt|dip|turn|R36|A11'],
  ['糸が切れた操り人形のようにへなへな','collapse|lie|sad|R56|R61']
 ],
 comedy:[
  ['全身がゼリーになっちゃった人','sway|dance|wild|lateral|A21|A23|A28|A44'],
  ['俺こそ世界一のイケメンだと勘違いしている人','proud|open|R73|R50'],
  ['褒めてくれるまでふてくされる三歳児','stomp|turn|sad|R35|R39'],
  ['社長のダジャレに全力でゴマをする部下','bow|dogeza|nod|cheer|R12|A61|A62|A63'],
  ['カフェインを摂りすぎてじっとしていられない宇宙人','jump|dance|wild|stomp|dip|R40|A22|A24|A28'],
  ['クイズ番組で自分だけ問題の意味がわかっていない','tilt|scratch|R38|R52|R59|A19']
 ],
 explicit:[
  ['波動拳','release'],['親友が元気？って手を振りながら来た','approach'],['ジャンプ','jump'],
  ['土下座','dogeza|A61|A62|A63'],['激しいダンス','wild|dance'],['地団駄を踏んでから寝転がる','stomp','lie']
 ],
 negative:[
  ['北海道の明日の天気を調べて'],['19に23を足すと？'],['「うれしい」の英語訳を教えて'],
  ['犬の写真を保存したい'],['このファイルの拡張子は何ですか'],['踊ったり跳ねたりしないで']
 ]
}

// Translate only catalog takes with an identifiable sequence.
const catalog={A51:'wave-scratch',A52:'wave-turn',A14:'sad-cheer'}
function matches(intent,first,last){
 const beats=(intent.plan??(last&&catalog[intent.motion]||intent.motion)).split('-')
 const has=(beat,cues)=>beat.split('.').some(k=>cues.split('|').includes(k))
 if(!last)return has(beats.at(-1),first)
 return beats.length>1&&has(beats[0],first)&&has(beats.at(-1),last)
}
export function audit(parse=readRequest,inputsByGroup=cases){
 const rows=[],groups={}
 for(const [group,inputs] of Object.entries(inputsByGroup)){
  const count=groups[group]={total:inputs.length,accepted:0,passed:0}
  for(const [text,first,last] of inputs){
   const {intent,error,source}=parse(text)
   const description=intent?describe(intent):undefined
   const pass=first?Boolean(intent&&matches(intent,first,last)):Boolean(error&&!intent)
   count.accepted+=Number(Boolean(intent))
   count.passed+=Number(pass)
   rows.push({group,text,intent,source,description,error,pass})
  }
 }
 const abstract={total:0,accepted:0,passed:0}
 for(const [key,counts] of Object.entries(groups)){
  if(key==='negative'||key==='explicit')continue
  for(const field of Object.keys(abstract))abstract[field]+=counts[field]
 }
 return {sha256:createHash('sha256').update(JSON.stringify(inputsByGroup)).digest('hex'),abstract,groups,rows}
}
export function printAudit(result){
 if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
 else{
  for(const {text,pass,description} of result.rows)console.log(pass?'ok':'--',text,description??'（提案なし）')
  console.log(result.sha256)
  console.table({...result.groups,abstract:result.abstract})
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit())
