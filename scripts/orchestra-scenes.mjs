import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Independent situations. Freeze before evaluation and exclude from training.
// One key group scores the ending, two score opening and ending in order.
// A prompt on its own expects no performance.
export const cases={
 emotion:[
  ['推しに名前呼ばれた！うれしすぎてじっとしてられん','cheer|jump|dance|wild|bounce|R31|R40'],
  ['卒業式のあと、一人だけ教室に残ってなんか寂しいなって感じ','sad|turn|R34'],
  ['くっそー、あと一秒あれば勝てたのに！悔しくてバタバタしたい','stomp|R35'],
  ['好きな人と目が合って照れくさくて見てられない','turn|scratch|R32'],
  ['ん？今のってほめられてる？けなされてる？っていう微妙な困惑','tilt|scratch|R38|R59|A19'],
  ['ここだけの話、実はあの曲作ったの俺なんだよね。ちょっと自慢げに','proud|open|R73|R50']
 ],
 scene:[
  ['集合写真で後ろの列からどうにか顔を出したい。シャッターに合わせてぴょん','jump|bounce|vertical|A22'],
  ['キャンプに来たので芝生に大の字になって星を眺めたい','lie|R61'],
  ['握手会でこっちからファンに手を出す瞬間を作りたい','reach|present'],
  ['夜中にひとりで鏡見てたら後ろに誰か映ったときのリアクション','shock|jump|turn|R33|R36'],
  ['ライブの最後のバラードで、客席のみんなと一緒にゆったり横ノリ','sway|lateral|dance|A21|A23|R40'],
  ['じゃあこの条件で契約しましょう、って静かに承諾する感じで','nod|bow|R12|R21']
 ],
 metaphor:[
  ['雪が積もりすぎてだんだんおじぎしていく竹みたいに','bow|sad|R21|A10|R34'],
  ['巨大な磁石に足元から引っ張られて床にべたーっと吸い付く感じ','collapse|lie|R56|R61|A15'],
  ['ドラマーの足元にあるペダルになったつもりでドコドコ足踏み','stomp|R35'],
  ['ボールをドリブルしてる時の、ボールの方をやりたい。小刻みにぽんぽん','bounce|vertical|jump|A22'],
  ['遠くまで電波を飛ばすアンテナみたいに、片腕をすらっと伸ばして','reach|wave|present|R08'],
  ['洗濯機の中のTシャツみたいな、めちゃくちゃな踊りで頼む','wild|dance|R40|A28']
 ],
 reversal:[
  ['怖い映画なんて余裕だよって胸を張った途端に、予告編でびびる','proud|open|R73|R50','shock|jump|R33|R36'],
  ['合格通知にびっくりして、それからじわじわ喜びが爆発する','shock|R33|R36','cheer|jump|dance|wild|R31|R40'],
  ['両手広げて猫を待ってたのに、素通りされてしょんぼり','open|welcome|R50','sad|collapse|R34|R56'],
  ['自信なさげに頭をかきながら登場、拍手をもらって最後は堂々の決めポーズ','scratch|tilt|R32|R38|R59','proud|open|cheer|R73|R50|R31'],
  ['お会計で店員さんに軽く会釈。財布に手をかけて、あれ、どこ行った？って首をひねる','bow|nod|R21|R12|A10','tilt|scratch|R38|R59|A19'],
  ['駅伝で優勝してばんざい！そのまま力尽きて地面に倒れ込む','cheer|R31','collapse|lie|R56|R61|A15']
 ],
 comedy:[
  ['写真を撮るたびに、かわいくしようとして首の角度が極端になる人','tilt|R38'],
  ['こっそりおならした犯人が、全力でよそを向いてしらばっくれてる','turn|scratch|R32'],
  ['今日の目玉商品は、なんと空気です！って通販番組のノリで見せて','present|open|reach|R50'],
  ['花粉一粒のくしゃみで全身が跳ね上がる巨人','jump|bounce|vertical|shock|A22|R33'],
  ['有給ください！って床に頭をこすりつけて頼み込む勇者','dogeza|A61|A62|A63'],
  ['隣の人のラーメンにだけ味玉が二つ入ってて、子供みたいに駄々をこねる大人','stomp|turn|R35']
 ],
 explicit:[
  ['腰を左右にゆっくり揺らしたいです','sway|lateral|A21|A23'],
  ['仰向けに寝転がってください','lie|R61'],
  ['派手に踊りまくって！','wild|dance|R40|A28'],
  ['両手を振ってから深く頭を下げて','wave|approach|R08|A02','bow|A10|R21'],
  ['一度うなずいてから高くジャンプしてほしい','nod|R12','jump|vertical|A22']
 ],
 negative:[
  ['今のポーズを保存するボタンどこ？'],
  ['おはようございます。ここの利用料金を教えてください'],
  ['ダンス動画におすすめの曲を3つ挙げて'],
  ['胸を張る、を使った例文を作って'],
  ['アバターの読み込みが途中で止まるのはなぜ？']
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
