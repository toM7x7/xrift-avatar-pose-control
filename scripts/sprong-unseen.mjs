import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Held out from training. Keep the prompts and their acceptable beats fixed together.
export const cases={
 emotion:[
  ['待ち遠しくて、もう今からウキウキしてる！','cheer|jump|dance|sway|bounce|R31|R40|A21|A22'],
  ['なんで私ばっかり。悔しくてたまらない感じを出して','stomp|sad|collapse|turn|R35|R39|R34|A15'],
  ['今なら何をやってもうまくいく。そんな自信たっぷりの私で','proud|open|cheer|R73|R50|A17'],
  ['えっ、嘘でしょ？　びっくりしたなあ、もう！','shock|jump|R33|R36|R52'],
  ['考えれば考えるほど、わけがわからなくなってきた……','tilt|scratch|R38|R52|R59|A19'],
  ['私のせいでごめん、っていう申し訳なさを全身で伝えたい','bow|dogeza|sad|R21|R34|A01|A10|A61|A62|A63'],
  ['そんなに褒められると照れちゃうよぉ','scratch|turn|tilt|dip|R32|A13'],
  ['もう何もかも面倒くさい。気力ゼロです','sad|collapse|lie|R34|R56|R61|A15']
 ],
 scene:[
  ['改札の向こうに待ち合わせ相手が見えた。「おーい、こっちだよー！」','wave|open|reach|jump|R08|A02'],
  ['上の棚にあるマグカップ、あと指一本ぶんで届くのに！','reach|jump|vertical|A22'],
  ['VRのライブで推しが目の前のステージに出てきた！　最前列のファン役でお願い','cheer|jump|dance|wave|R31|R40|R08|A02'],
  ['宅配の人が帰るとこ。重い荷物を五階までありがとうございました、の気持ちで','bow|wave|R21|A10|R08|A02'],
  ['鏡の中の自分に、あるはずのない尻尾が生えてた瞬間をやって','shock|jump|turn|tilt|R33|R36|R52'],
  ['初めて自分のワールドに遊びに来てくれた人を、入口で大歓迎してあげて','welcome|open|wave|approach|cheer|R08|R31|A02'],
  ['ラスト一周、仲間が二位の選手に追いつきそう。沿道から「いけーっ！」','cheer|jump|wave|reach|R29|R28|R31'],
  ['徹夜で作ったアバターが保存前に消えた。今の自分の絶望を代わりに演じて','sad|collapse|lie|shock|R34|R56|R61|R33|A15']
 ],
 metaphor:[
  ['古い柱時計の振り子みたいに、右へ左へ、ゆったりと','sway|lateral|A21|A23'],
  ['焼き上がったトーストがトースターからポンッと飛び出す感じ！','jump|bounce|vertical|A22'],
  ['電池が切れたロボットみたいに、その場でくたっとなって','collapse|lie|sad|R56|R61|R34'],
  ['王様が国じゅうを見渡すような、堂々とした風格で頼む','proud|open|R73|R50'],
  ['頭の上にでっかい「？」が浮かんでるイメージで','tilt|scratch|R38|R52|R59|A19'],
  ['おなかの中で小さな火山が噴火中。怒りが足元から漏れてるよ','stomp|R35|R39'],
  ['朝日をいっぱいに浴びようと花びらが開いていくように','open|reach|welcome|R50'],
  ['浜に打ち上げられた魚のつもりで、ぴちぴちっと！','jump|bounce|wild|vertical|A22|A28|A44']
 ],
 reversal:[
  ['優勝したぞーって大喜び。よく見たら表彰状に書いてあるの、隣の人の名前でがっくり','cheer|jump|dance|proud|R31|R40','sad|collapse|R34|R56|A15'],
  ['財布をなくしてしょんぼりしてたら、交番から見つかったって電話が来て大はしゃぎ！','sad|collapse|R34|A15','cheer|jump|dance|R31|R40'],
  ['友達に向かって「やっほー！」って合図。知らない人だと気づいて照れ隠しするところまで','wave|R08|A02','scratch|turn|bow|R32|A13'],
  ['自慢の発明品を得意げにお披露目した途端、煙が噴き出してびっくり仰天','proud|open|R73|R50','shock|jump|R33|R36'],
  ['勝手にプリンを食べられたと思ってカンカン。自分で食べたのを思い出して平謝り','stomp|turn|R35|R39','bow|dogeza|R21|A10|A61|A62|A63'],
  ['背後で風船が割れてビクッ！　振り返ると誕生日のサプライズで大喜び','shock|jump|turn|R33|R36','cheer|dance|open|R31|R40'],
  ['暗号が解けずに困り果ててるところから、紙が上下逆だとわかって急にドヤ顔になるまで','tilt|scratch|R38|R59|A19','proud|R73|R50'],
  ['お客さんに丁寧にお辞儀したらカツラが落ちた！　最後は恥ずかしくて後ろを向いちゃう','bow|R21|A10','turn']
 ],
 comedy:[
  ['一粒だけお米を炊けたことを人類史上最大の偉業だと思ってる料理長','proud|open|cheer|R73|R50|R31'],
  ['床がアツアツの鉄板だった人、裸足です！','jump|stomp|bounce|wild|dance|A22|A24|A28'],
  ['「うんうん」しか言えない相づち専門のロボをやってみて','nod|R12'],
  ['寝坊の言い訳がもう底をついた社員。部長の前で史上最大級のおわびをどうぞ','dogeza|bow|R21|A10|A61|A62|A63'],
  ['くしゃみ一発で世界が終わったかのように驚く大げさな役者さん','shock|jump|collapse|R33|R36|R56'],
  ['おしりに勝手にリズムを刻む機能が付いたので、静かな図書館でもノリノリです','dance|sway|wild|lateral|R40|A21|A23|A28'],
  ['自動ドアにまで無視されて人生のどん底にいる人を、思いっきり大げさに','sad|collapse|lie|R34|R56|R61|A15'],
  ['自分のメガネをかけたまま「メガネどこ？」って本気で悩んでる探偵','tilt|scratch|R38|R52|R59|A19']
 ],
 explicit:[
  ['こっちに手を振ってくれる？','wave|R08|A02'],
  ['その場でぴょんとジャンプして','jump'],
  ['床にごろんと寝転んでください','lie|R61'],
  ['お辞儀をしてから、両手を広げて','bow|R21|A10','open'],
  ['まず首をかしげて、最後に頭をかいてね','tilt','scratch'],
  ['跳び上がって着地したあと、勢いよく踊って！','jump','dance|wild|R40|A28']
 ],
 negative:[
  ['たまねぎを長持ちさせる保存方法は？'],
  ['このワールドの公開日はいつですか'],
  ['「首をかしげる」の読み仮名を書いてください'],
  ['ダンス動画の再生速度を半分にする方法を知りたい'],
  ['来週の打ち合わせを金曜に変更しておいて'],
  ['手を振るアニメーションのファイル名を一覧にして']
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
