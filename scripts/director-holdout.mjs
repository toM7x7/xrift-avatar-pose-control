import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// First independent test. Neither text nor accepted beats belong in training.
// A single set of keys scores the last beat. Two sets score first and last.
// Rows containing only a question expect no motion.
export const cases={
 emotion:[
  ['圧倒的なドヤ顔','proud|open|R73|R50'],
  ['あーもう、拗ねた。そっぽ向いちゃう','turn|R39'],
  ['えっっ、今なんて！？　二度見するくらいびっくり','shock|turn|tilt|R33|R36|R52'],
  ['恋バナ振られて照れ隠しするやつ','scratch|turn|tilt|R32|A13'],
  ['やったああ！めちゃめちゃはしゃぎたい','cheer|jump|dance|wild|bounce|R31|R40'],
  ['虚無。もうこのまま床と一体化したい','collapse|lie|R56|R61|A15']
 ],
 scene:[
  ['フレンドがログアウトする直前、笑顔でばいばーい','wave|approach|R08|A02'],
  ['マイクの順番きた！前の人からマイクを受け取るとこ','reach|present'],
  ['パレードが来た！人垣の後ろでぴょんぴょんして見ようとする','jump|bounce|vertical|A22'],
  ['相方がすごい勢いで弁解してる横で、私はひたすらペコペコ','bow|nod|R12|R21|A10'],
  ['推しの新衣装の背中にファスナーが二本ある。なんで？ってなってる私','tilt|scratch|R38|R59|A19'],
  ['引っ越しの段ボール全部運んだぞ。もう膝からガクッといく感じ','collapse|dip|sad|R56|R34|A15']
 ],
 metaphor:[
  ['振られたサイリウムになりたい。右へ左へ大きくゆらゆら','sway|lateral|dance|A21|A23'],
  ['打ち上げ花火の最初のヒューンって空に飛び出すとこ！','jump|bounce|vertical|A22'],
  ['氷のお城が根元からガラガラ崩れるみたいにへたり込んで','collapse|lie|R56|R61|A15'],
  ['ライブ会場のスピーカーみたいに重低音で全身ズンズンしてる感じ','dance|wild|dip|stomp|bounce|vertical|R40|A22|A28'],
  ['朝顔のつぼみが開くのを腕でふわっとやってみて','open|welcome|R50'],
  ['空気入れを押すみたいに腰を上下にシュコシュコ','dip|vertical|bounce|A22']
 ],
 reversal:[
  ['レアアイテム出たーって飛び上がったらレンタル品だった。がっくし','jump|bounce|cheer|R31|A22','sad|collapse|R34|R56|A15'],
  ['画面にドアップの顔が出てビクッ！自分の配信だと気づいて照れ笑い','shock|jump|R33|R36','scratch|turn|tilt|R32|A13'],
  ['新入りさんを両手広げて歓迎したら運営の偉い人だった。慌ててお辞儀','open|welcome|R50','bow|dogeza|R21|A10|A61|A62|A63'],
  ['謎の振付に首をかしげてたけど、サビに来たらまさかのキレッキレ','tilt|scratch|R38|R59|A19','dance|wild|R40|A28'],
  ['回線落ちでしょんぼりしてたら全員迎えにきてくれた！ばんざーい','sad|collapse|R34|R56','cheer|jump|R31'],
  ['俺が案内するぜって得意げに前に出たものの、あれ？ここどこ？','proud|open|R73|R50','tilt|scratch|turn|R38|R52|R59|A19']
 ],
 comedy:[
  ['電子レンジがチンするまで全力で踊る人','wild|dance|R40|A28'],
  ['しゃべるイスに座っちゃったので、床にひれ伏して謝る','dogeza|A61|A62|A63'],
  ['うどんの生地を踏んでたら急に本気になった職人。両足でダダダッ','stomp|R35'],
  ['透明な壁に顔面からぶつかったパントマイム。大げさにのけぞるやつ','shock|R33|R36'],
  ['たこ焼きに最後の一個は君だよって丁寧にお別れする','wave|bow|R08|R21|A10'],
  ['全然くじけない人のモノマネ。何を言われてもふんぞり返る','proud|open|R73|R50']
 ],
 explicit:[
  ['首を右にかしげて','tilt|R38'],
  ['ぴょこぴょこ屈伸して','dip|vertical|A22'],
  ['ちょっと頭をかいて','scratch|R59|R32'],
  ['片手を振った後に両腕を広げて','wave|approach|R08|A02','open|R50'],
  ['地団駄を踏んでから土下座','stomp|R35','dogeza|A61|A62|A63']
 ],
 negative:[
  ['VRMAって何の略だっけ？'],
  ['この画面の文字をもうちょっと大きくするには？'],
  ['バンザイと万歳って書き方以外に違いある？'],
  ['「またね」を韓国語に訳してほしい'],
  ['ジャンプは禁止。何も動かさないで']
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
