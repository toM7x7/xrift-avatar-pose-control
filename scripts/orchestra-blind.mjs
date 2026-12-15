import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Frozen before running the orchestra baseline.
// Keep this fixed and out of the training set. Single cues score the final beat,
// pairs score both the opening and closing beats. Rows without cues must abstain.
export const cases={
 emotion:[
  ['ついに連休だー！　全身で浮かれまくりたい','cheer|dance|wild|jump'],
  ['人前で声が裏返っちゃって、恥ずかしくてたまんない','scratch|turn|sad'],
  ['もうくたくた。立ってるのも無理だよ','collapse|lie'],
  ['横入りされた。もーっ、腹が立つ！','stomp|turn'],
  ['えっ、どういうこと？　頭の中が謎だらけ','tilt|scratch'],
  ['ちょっとだけ鼻高々な私を表現して','proud|open'],
  ['期待はずれでがっくり、って伝わる感じに','sad|collapse'],
  ['その意見、ものすごくわかる！　って無言で伝えたい','nod']
 ],
 scene:[
  ['港で、遠ざかる船の友達に精いっぱいのお別れを','wave|approach'],
  ['決勝戦のスタンドから、あと少しでゴールの妹に声援を送るところ','cheer|jump|wave'],
  ['遅刻して会議に入ったときの、すみませんの気持ちを深々と','bow|dogeza'],
  ['暗い廊下で急に背中をトンってされた瞬間','shock|jump|turn'],
  ['久々の再会。相手をぎゅっと迎え入れる直前のポーズ','open|reach|welcome'],
  ['配達のお兄さんから荷物を両手で受け取ろうとする仕草','reach|open'],
  ['玄関先でお客さんに、さあ中へどうぞって案内したい','open|reach|bow|welcome'],
  ['長い授業の最中、居眠りしそうで頭がこっくりこっくり','nod|sad']
 ],
 metaphor:[
  ['波の上に浮かぶ小舟みたいに、ゆらりゆらり','sway|lateral'],
  ['ぎゅっと縮まったばねが一気に空へ弾ける感じ','jump|bounce|vertical'],
  ['水やりを忘れられた鉢植えみたいに、しおしお〜っと','sad|collapse'],
  ['油の中のポップコーンになりきって、ポンポンッと！','jump|bounce|vertical'],
  ['紐を切られた操り人形みたいに、床にくしゃっとなりたい','collapse|lie'],
  ['海辺で翼を目いっぱい広げる大きな鳥のイメージ','open'],
  ['強風にあおられる柳の枝になったつもりで左右にしなる','sway|lateral'],
  ['表彰台のてっぺんに立つ王者のような威厳がほしい','proud|open']
 ],
 reversal:[
  ['くじが当たって大喜びしたら、景品が空き箱だと気づいてがっかり','cheer|jump|dance|wild','sad|collapse'],
  ['うっかり花瓶を割って青ざめたけど、許してもらえてほっとした','shock|sad|collapse','nod|open'],
  ['威張って自慢話をしていたら、全部夢だったとバレて赤面','proud|open','scratch|turn'],
  ['困り果ててたパズルが突然解けた！　最後は大はしゃぎ','tilt|scratch|sad','cheer|jump|dance|wild'],
  ['失礼なことを言われてカンカン、でも聞き間違いと気づいて平謝り','stomp|turn','bow|dogeza'],
  ['面接に落ちてしょげていたところへ、追加採用の電話で大歓喜！','sad|collapse','cheer|jump|dance|wild'],
  ['親切な店員さんにお礼の一礼。顔を上げたら双子の兄で仰天','bow','shock|jump'],
  ['ご機嫌で踊ってたら急に音楽が止まって、気まずく目をそらす','dance|wild|sway','turn|scratch']
 ],
 comedy:[
  ['自動ドアが開いたことを自分の魔力だと信じる、得意満面の魔法使い','proud|open'],
  ['靴の裏に強力なバネがついたので、一歩ごとにぴょーん！','jump|bounce|vertical'],
  ['最後のプリンを食べた犯人です。冷蔵庫の前で世界一大げさな謝罪を','dogeza|bow'],
  ['ナイトクラブに迷い込んだペンギンが全力でビートに乗る感じ','wild|dance|sway'],
  ['一歩歩くたびに足の裏が激熱になる床を踏んじゃった人','jump|stomp|bounce'],
  ['うっかり自分の冗談に自分でドン引きしてる芸人さん','shock|turn|sad'],
  ['うなずき担当の会議ロボが、賛成しすぎて壊れかけてる','nod'],
  ['宅配ピザがあと一分で来ると聞いてお祭り騒ぎの宇宙人','dance|wild|jump|cheer']
 ],
 explicit:[
  ['右手でバイバイして','wave|approach'],
  ['その場で一回ジャンプ','jump'],
  ['両腕をぱっと広げてほしい','open'],
  ['土下座して','dogeza'],
  ['まず胸を張って、それからお辞儀して','proud','bow'],
  ['ジャンプしたあとに地団駄を踏んで！','jump','stomp']
 ],
 negative:[
  ['この文章を英語に翻訳してほしい'],
  ['デスクトップの背景を変更したいです'],
  ['「地団駄を踏む」の由来は？'],
  ['ジャンプをするときのコツを教えて'],
  ['大阪の明日の天気を調べて'],
  ['「土下座」ってどう読むの？']
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
