import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Paired paraphrases of orchestra-final, in the same order and with the same
// permitted beats. Keep these sentences out of training and prompt tuning.
export const cases={
 emotion:[
  ['ここまでよくしていただいて、お礼を何度言っても足りません','bow|nod|R21|R12|A10'],
  ['もう知らないっ。話しかけたって返事しないもん、ってふてくされる','turn|stomp|sad|R35|R34'],
  ['わ、私なんかにそんな重要な役が務まるかしら。頼りなくおずおずと','tilt|scratch|turn|sad|R38|R32|R34'],
  ['何でも引き受けるよ！　今ならできないことなんてない気がする','proud|open|cheer|R73|R50|R31'],
  ['これ、夢じゃないんだよね？　あまりのことに度肝を抜かれてる','shock|jump|R33|R36'],
  ['ああ、ずっと今日のままならいいのに。明日のことを思うと憂うつ…','sad|collapse|lie|R34|R56|R61']
 ],
 scene:[
  ['通りの反対側を走るタクシーに、乗りたいのはこっちだよと知らせる','wave|reach|approach|R08|A02'],
  ['個展に足を運んでくれた人たちに、いよいよ私の彫った像をご覧に入れます','present|open|reach|R50'],
  ['仕立ての寸法を取るから、袖は両側へいっぱいに広げてそのまま待っててね','open|R50'],
  ['稽古を重ねた公演もいよいよ幕切れ。観に来てくれた皆さんへ深々とお辞儀','bow|A10|R21'],
  ['延々としゃべってる友人の聞き役。時々「うん、うん」って合いの手を入れて','nod|R12'],
  ['干したてのお布団を敷いたベッドの上、天井を眺めてのんびりしてるとこ','lie|R61']
 ],
 metaphor:[
  ['カチ、コチと同じ間隔で左右を行き来するメトロノームの棒になったつもりで','sway|lateral|A21|A23'],
  ['真っ暗な中で扇子が一気に広がる様子、左右の腕でやってみて','open|R50'],
  ['地の底から熱いお湯が急に吹き出すあの感じで、垂直にどーんと！','jump|vertical|bounce|A22'],
  ['ぷくぷくに膨らんだ着ぐるみが、一瞬で空っぽになってぺたんとつぶれちゃう','collapse|lie|sad|R56|R61|A15'],
  ['はい、これ解いて、と知恵の輪を手渡されて脳内がでっかい「？」で埋まる','tilt|scratch|R38|R59|A19'],
  ['追い風を存分に受けて膨らむ船の帆、あんなふうに威風堂々とお願い','proud|open|R73|R50']
 ],
 reversal:[
  ['カラオケのリズムに乗って絶好調。ふと見たらマイクの電源オフで、へへっと照れ隠し','dance|wild|sway|R40|A28','scratch|turn|tilt|R32'],
  ['うちの子脱走した！？って血の気が引いた。ソファの下に犬の寝顔を見つけてほっとしたよ','shock|sad|R33|R34','nod|open|R12'],
  ['ややこしい計算を頭の中だけでやろうと小首をかしげる。答えが当たるとどうだと言わんばかり','tilt|scratch|R38|R59','proud|open|R73|R50'],
  ['相方の遅刻にカンカン。でも集合時間を間違えて教えたのは私で、ひたすら謝るはめに','turn|stomp|R35|R39','bow|dogeza|R21|A10|A61|A62|A63'],
  ['数量限定のやつ、もう完売だって。しょぼんとしてたら追加分が届いたって連絡で、一気に有頂天！','sad|collapse|R34|R56','cheer|jump|dance|wild|R31|R40'],
  ['発車する列車に笑顔でバイバイと手を振る。あれに私も乗るんだった！と気づいてびっくり','wave|approach|R08|A02','shock|jump|R33|R36']
 ],
 comedy:[
  ['上司の発言は中身を問わず「まったくおっしゃる通り！」と大げさに同調する太鼓持ち','nod|bow|R12|R21'],
  ['たまたま靴下が一組そろったよ。それでオリンピックを制したみたいな喜びよう','cheer|jump|dance|wild|R31|R40'],
  ['学校の課題の話になると決まって床に寝転んで、すやすや演技を始めるタヌキさん','lie|R61'],
  ['真面目にもほどがあるよ。リモコンを紛失した件でテレビ本体にこれ以上ない謝罪をするんだって','dogeza|bow|R21|A10|A61|A62|A63'],
  ['ラジオ体操の曲なのに、おじちゃんは最新のクラブミュージックだと思い込んでノリにノッてます','wild|dance|sway|R40|A28'],
  ['スマホに宿る妖精がバッテリー表示の１％を見たとたん、もう世界が滅びるってくらいの落胆ぶり','collapse|sad|lie|R34|R56|R61']
 ],
 explicit:[
  ['今いる位置で、ゆったりと頷いてみて','nod|R12'],
  ['向かいの人の方へ、片方の手をすっと伸ばして','reach|present'],
  ['力いっぱいじだんだを踏んでほしい！','stomp|R35'],
  ['まず一礼、それから手を振ってちょうだい','bow|A10|R21','wave|approach|R08|A02'],
  ['小首を傾げてから、左右の手で万歳してね','tilt|R38','cheer|R31']
 ],
 negative:[
  ['「うなずく」って漢字だとどう書くの？'],
  ['この辺りの今度の土日、天気はどうなりそう？'],
  ['昔作ったアニメのファイルを一括でリネームするには？'],
  ['お辞儀と敬礼ってそれぞれどんな意味？　違いを知りたいです'],
  ['ふんわり軽いパンケーキを焼くにはどう作ればいい？']
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
