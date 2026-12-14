import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Frozen before evaluation. Keep both prompts and grading keys out of training.
export const cases={
 "emotion":[
  ["うわあ、こんなに褒められると照れくさいよ","scratch|turn|tilt|R32|A13"],
  ["今の私なら誰にも負ける気がしない","proud|cheer|open|R73|A17"],
  ["なんで私のときだけ反則なのよ、腹が立つ！","stomp|turn|R35|R39"],
  ["また一からやり直しかあ……もう気力が残ってないよ","sad|collapse|lie|R34|R39|R56|R61|A15"],
  ["明日から念願の一人暮らしで、浮かれっぱなしです","cheer|jump|dance|sway|R31|R40|A21"],
  ["ええっ、私が大トリ！？　そんなの聞いてないよ！","shock|jump|tilt|R33|R36|R52"]
 ],
 "scene":[
  ["向かいのホームに友達を見つけて「おーい、こっちだよー！」","wave|reach|open|R08|A02"],
  ["配信でミュートのまま十分も熱弁してた自分が恥ずかしい","scratch|turn|sad|collapse|bow|R32|R38|R34|A13"],
  ["初めて自分のワールドにお客さんが来た。「ようこそ、どうぞ中へ！」","welcome|open|wave|bow|R08|A01|A02"],
  ["VRの鏡をのぞいたら、背中から知らない顔が生えてる！","shock|turn|jump|R33|R36|R52"],
  ["「この話は二人だけの秘密ね」と言われて「うん、約束する」","nod|R12"],
  ["待ち合わせに三十分も遅刻して「ほんっとにごめん！」","bow|dogeza|A01|A61|A62|A63"]
 ],
 "reversal":[
  ["金魚すくいなら任せろと胸を張ったのに、水に入れる前に紙が破れた","proud|open|cheer","shock|sad|collapse|scratch|tilt"],
  ["財布が消えたと大慌てしたら「手に持ってるよ」と指摘されて照れ笑い","shock|wild|jump|turn","scratch|turn|tilt|bow"],
  ["負けを覚悟してうなだれたその瞬間、味方の逆転ゴールに大喜び！","sad|collapse|dip","cheer|jump|dance|proud"],
  ["「じゃあまた！」と手を振って別れたのに、帰りのエレベーターでまた一緒になって気まずい","wave","scratch|turn|tilt|bow|sad"],
  ["「何のボタンだろう？」と首をかしげ、押した途端に床が抜けて仰天","tilt|scratch","shock|jump|collapse"],
  ["「遅くなってすみません」と平謝りしたら、まさかの一番乗りでキョトン","bow|dogeza","tilt|scratch|shock"]
 ],
 "metaphor":[
  ["古い柱時計の振り子みたいにゆったり左右を往復して","sway|lateral|A21|A23"],
  ["水をもらえずにしおれたヒマワリのようにぐったり","sad|collapse|lie|dip|R34|R56|R61"],
  ["鍋底でポンとはじけるポップコーンの一粒になって","jump|vertical|bounce|A22"],
  ["表彰台のてっぺんに立つ王者のような堂々たる風格で","proud|open|R73|R50"],
  ["初めて鏡を見たインコみたいに不思議そうに「ん？」","tilt|scratch|R38|R52|R59|A19"],
  ["日だまりの猫みたいに床にごろーん","lie|R61"]
 ],
 "comedy":[
  ["自動ドアに無視されて、頭上のセンサーに両手で存在を猛アピールする人","wave|reach|cheer|jump|wild|R08|R29"],
  ["千年ぶりに勇者が来て、やたら盛大に歓迎する魔王","welcome|open|cheer|wave|bow|R08|A02"],
  ["会議の中身は一ミリもわかってないのに、相づちだけは一人前の新入社員","nod|R12"],
  ["「プリンを食べたのは私です」と大げさに許しを請う冷蔵庫の妖精","bow|dogeza|A61|A62|A63"],
  ["バーチャルライブで推しと一秒だけ目が合って狂喜乱舞する原始人","wild|dance|jump|cheer|R31|R40|A28"],
  ["靴下を履かされて怒りのあまり床をドスドス踏み鳴らす怪獣","stomp|R35|R39"]
 ],
 "explicit":[
  ["右手を振って","wave|R08"],
  ["深くお辞儀して","bow|A01|A10"],
  ["ゆっくりうなずく","nod|R12"],
  ["首をちょこんとかしげて","tilt|A19"],
  ["胸を張って得意げなポーズ","proud|R73"],
  ["両腕を広げてから、その場で一回跳んで","open","jump"]
 ],
 "negative":[
  ["大阪から京都までの電車代はいくら？"],
  ["一時間は何秒ですか"],
  ["「お辞儀」の読み方をひらがなで教えて"],
  ["アバターの名前を変更したい"],
  ["この動画の解像度を確認して"],
  ["手を振るのもお辞儀するのもやめてね"]
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
