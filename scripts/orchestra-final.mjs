import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Independent final check. Freeze the examples and accepted actions before
// the first run. Never use these rows as training or prompt-tuning examples.
// A pair requires both endpoint beats. A single cue scores only the ending.
export const cases={
 emotion:[
  ['こんなに親切にしてくれるなんて。心から感謝しています','bow|nod|R21|R12|A10'],
  ['ふん、もう口きいてあげない。すっかりすねた感じで','turn|stomp|sad|R35|R34'],
  ['そんな大役、私にできるのかなあ……自信なさげにおどおど','tilt|scratch|turn|sad|R38|R32|R34'],
  ['今日はなぜか無敵な気分。どんな難題でも任せて！','proud|open|cheer|R73|R50|R31'],
  ['え、これが現実なの？　信じられないほどの驚き','shock|jump|R33|R36'],
  ['気が重いなぁ。明日が来てほしくないよ','sad|collapse|lie|R34|R56|R61']
 ],
 scene:[
  ['道路の向こうのタクシーに、ここで拾って！って合図したい','wave|reach|approach|R08|A02'],
  ['展覧会で、自分が作った彫刻を来場者にお披露目するところ','present|open|reach|R50'],
  ['仕立て屋さんで採寸してもらうために、両袖を左右に大きく広げた姿で待つ','open|R50'],
  ['たくさん練習した舞台の幕が下りる前に、客席に向かって深く一礼','bow|A10|R21'],
  ['友達の長い話を聞く係です。ところどころ相づちを打ってほしい','nod|R12'],
  ['布団を干したばかりのベッドで、天井を見ながらくつろぐ','lie|R61']
 ],
 metaphor:[
  ['メトロノームの針のように、一定のリズムで右、左、右、左','sway|lateral|A21|A23'],
  ['暗闇でぱっと開く扇子を両腕で表現したい','open|R50'],
  ['地下から勢いよく噴き上がる間欠泉みたいに、真上にぽーん！','jump|vertical|bounce|A22'],
  ['中の空気がいっぺんに抜けた着ぐるみみたいに、ぺしゃんこになる','collapse|lie|sad|R56|R61|A15'],
  ['知恵の輪を渡された瞬間、頭の中に巨大な疑問符が浮かぶ感じ','tilt|scratch|R38|R59|A19'],
  ['風を胸いっぱいにはらんだ帆みたいに、堂々とした姿を見せて','proud|open|R73|R50']
 ],
 reversal:[
  ['カラオケでノリノリだったのに、マイクが入ってないと気づいて照れ笑い','dance|wild|sway|R40|A28','scratch|turn|tilt|R32'],
  ['犬が逃げたと真っ青になったら、ソファの下で寝てるだけでひと安心','shock|sad|R33|R34','nod|open|R12'],
  ['難しい暗算に手こずって首をひねったあと、正解を出して得意顔','tilt|scratch|R38|R59','proud|open|R73|R50'],
  ['遅れてきた相方に腹を立てていたら、自分が時刻を伝え間違えてたので平謝り','turn|stomp|R35|R39','bow|dogeza|R21|A10|A61|A62|A63'],
  ['限定品が売り切れでがっくり。そこへ再入荷の知らせが来て大喜び！','sad|collapse|R34|R56','cheer|jump|dance|wild|R31|R40'],
  ['にこやかに手を振ってお見送りした瞬間、自分も乗るはずの電車だったと気づいて仰天','wave|approach|R08|A02','shock|jump|R33|R36']
 ],
 comedy:[
  ['何を言われても「さすが社長です！」と全力で賛同する腰ぎんちゃく','nod|bow|R12|R21'],
  ['くつ下の左右が偶然そろっただけで金メダル級に大はしゃぎする人','cheer|jump|dance|wild|R31|R40'],
  ['宿題の話が出るたびに、床にごろんと寝たふりをするタヌキ','lie|R61'],
  ['リモコンをなくした責任を取ってテレビに最上級のおわびをする律儀すぎる人','dogeza|bow|R21|A10|A61|A62|A63'],
  ['ラジオ体操の音楽をクラブの新曲だと信じてビートに乗りまくるおじさん','wild|dance|sway|R40|A28'],
  ['充電が残り一パーセントになった瞬間、この世の終わりみたいに絶望するスマホの精','collapse|sad|lie|R34|R56|R61']
 ],
 explicit:[
  ['その場でゆっくりうなずいて','nod|R12'],
  ['前にいる相手に片手を差し出す','reach|present'],
  ['勢いよく地団駄を踏んで','stomp|R35'],
  ['一度お辞儀をして、続けて手を振る','bow|A10|R21','wave|approach|R08|A02'],
  ['首をかしげたあとに両手でバンザイ','tilt|R38','cheer|R31']
 ],
 negative:[
  ['「うなずく」の漢字を教えてください'],
  ['この地域の週末の天気予報が知りたい'],
  ['古いアニメーションのファイル名をまとめて変更したい'],
  ['敬礼とお辞儀の意味の違いは何ですか？'],
  ['パンケーキがふわふわに仕上がるレシピが知りたい']
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
