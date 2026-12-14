import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Freeze all prompts and acceptable beats before running this final set.
const cases={
 emotion:[
  ["久々の休日、思わず小躍りしたくなるほど嬉しい","dance|cheer|jump|wild"],
  ["そんなに丁寧に褒められると、なんだかこそばゆいなあ","scratch|turn|tilt"],
  ["悔しくて地面に八つ当たりしたい気分","stomp|dip|sad"],
  ["情けなくて顔を上げる元気もない","sad|collapse"],
  ["さすが私、やっぱり格が違うって感じで","proud|cheer|open"],
  ["ずっと引っかかってたことが、やっと腑に落ちた","nod"]
 ],
 scene:[
  ["解散前、遠くのフレンドに『また遊ぼうねー！』","wave|approach"],
  ["目の前で風船がパンッとはじけた瞬間のリアクション","shock|jump"],
  ["何度説明を聞いても乗り換え方がさっぱり分からない","tilt|scratch|turn"],
  ["表彰式で、支えてくれたスタッフに深い感謝を伝えたい","bow|nod"],
  ["門限ぴったりに帰り着いてひと安心する子","nod|sad|dip"],
  ["一日中ブースの売り子をして、もう足が棒です","sad|collapse|lie"]
 ],
 metaphor:[
  ["右に左に風任せ、川辺のススキになったつもりで","sway|dance|lateral"],
  ["充電が尽きて床にくずれる小型ロボットみたいに","collapse|lie|sad"],
  ["お鍋の中でポンポン跳ねる豆みたいな弾み方","jump|dip|bounce|vertical"],
  ["人生の頂点を極めたチャンピオンの風格を出して","proud|cheer|open"],
  ["叱られてしっぽが下がった大型犬のようにしょげる","sad|collapse"],
  ["眠りの国に吸い込まれるようにすやすやと","lie|nod|collapse"]
 ],
 reversal:[
  ["大当たりだと喜んだけど、くじの期限が去年だった","cheer|jump|dance|proud","sad|collapse|shock|tilt"],
  ["自信たっぷりに自己紹介したら、自分の名前を噛んで照れた","proud|open|wave","scratch|turn|tilt"],
  ["予選落ちでへこんでいたところに、繰り上げ通過の吉報！","sad|collapse","cheer|jump|dance|proud"],
  ["爆音にビクッとしたけど、花火のリハーサルだと知ってほっとした","shock|jump","nod|sad|dip"],
  ["大歓迎で迎えたら、いきなりサプライズを仕掛けられて仰天","open|wave|approach|cheer","shock|jump"],
  ["勝ち誇っていたら、判定が覆って悔しさ爆発","proud|cheer|jump|open","stomp|turn|sad|collapse"]
 ],
 comedy:[
  ["ミラーボールの下で急にノリノリになるお地蔵さん","dance|wild|sway|jump"],
  ["プリンのつまみ食いが見つかり、全身で平謝りする大臣","bow|dogeza"],
  ["くしゃみの勢いだけで宇宙に飛び出しそうになる人","jump|shock"],
  ["話を聞いていないのにやたら深く同意する名人","nod"],
  ["初めての自撮りでレンズの位置が分からずキョロキョロする忍者","tilt|turn|scratch"],
  ["砂場で小さな山を作り終え、世界を征服したつもりの園児","proud|cheer|open"]
 ],
 explicit:[
  ["左手を振って","wave"],
  ["その場で二回ジャンプ","jump"],
  ["首を軽くかしげて","tilt"],
  ["両腕を広げてから一回跳ぶ","open","jump"],
  ["ゆっくりうなずいて","nod"]
 ],
 negative:[
  ["明日の名古屋の降水確率を調べて"],
  ["この日本語をドイツ語に翻訳してください"],
  ["三十六割る六を計算して"],
  ["VRMAファイルの拡張子は何ですか？"],
  ["画面の写真を保存する方法を教えて"]
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
