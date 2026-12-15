import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Independent reserve. Keep sealed until the director is frozen again.
// One beat set grades the ending. Two sets require a matching start and end.
// Questions without beat sets require abstention.
export const cases={
 emotion:[
  ['無念です……','sad|collapse|stomp|R34|R35|R56|A15'],
  ['後ろめたくて顔を合わせられない気持ち','turn|scratch|sad|bow|R32|R34|R21|A13'],
  ['喜びを抑えきれず小躍りするほどの幸福感','dance|jump|cheer|sway|R40|R31|A21'],
  ['まったくもって同感です、という反応をください','nod|R12'],
  ['腹の虫がおさまらず、思わず床を踏み鳴らすくらい','stomp|R35'],
  ['身に余る光栄です。深い感謝を表したい','bow|nod|dogeza|R21|R12|A10|A61|A62|A63']
 ],
 scene:[
  ['庭に落ちた紙飛行機を拾った子がいます。私は窓からその子に手を振り返します','wave|R08|A02'],
  ['コーチの私も、初めてゴールを決めた子に向かって両手を高く掲げて喜びたい','cheer|R31'],
  ['初めて海を見た人が、水平線の広さを両腕いっぱいで示すところ','open|R50'],
  ['目の前の風景を描こうとしたら、さっきまであった山が消えています。目を疑う瞬間をお願いします','shock|tilt|jump|R33|R36|R38'],
  ['かくれんぼで鬼がすぐそばまで来たので、草むらに身をかがめます','dip|crouch|squat|A11'],
  ['旅館の部屋に入って、畳にごろんと横になる旅人','lie|R61']
 ],
 metaphor:[
  ['風に押された看板が片側に傾くように、体を横へ倒したい','lateral|sidebend|sway|A21|A23'],
  ['海面からイルカが勢いよく飛び上がるような、全身の跳躍を','jump|bounce|vertical|A22'],
  ['背中に小さな山を背負ったような重みで、上体が前に折れる感じです','bow|fold|sad|collapse|R21|R34|R56|A10'],
  ['片手が木の枝で、光を求めて遠くへ伸びていく様子','reach|present'],
  ['花壇のチューリップが音楽に合わせてそよそよと揺れているように','sway|lateral|dance|A21|A23|R40'],
  ['組み立てた積み木の塔が一気に床にくずれ落ちるイメージ','collapse|lie|R56|R61|A15']
 ],
 reversal:[
  ['星の名前が分からず首をひねっていましたが、思い出して何度も納得します','tilt|scratch|R38|R59|A19','nod|R12'],
  ['ご近所さんにお裾分けを差し出すと、お返しに大きな魚を渡されて仰天しました','reach|present','shock|jump|R33|R36'],
  ['ペットの芸が成功して大はしゃぎ。直後に自分の靴が隠されていたと知って激怒します','cheer|jump|dance|wild|R31|R40','stomp|turn|R35|R39'],
  ['スタジオで監督に陽気に手を振ります。撮影中の画面に映り込んだと気づいて深く謝ります','wave|approach|R08|A02','bow|dogeza|R21|A10|A61|A62|A63'],
  ['片付けを押し付けられてむくれていたら、中から子供の頃の宝物が出てきて大喜びです','turn|stomp|sad|R35|R39|R34','cheer|jump|dance|R31|R40'],
  ['堂々と指揮台に上がった先生が、自分だけ衣装が裏返しだと気づいて照れています','proud|open|R73|R50','scratch|turn|tilt|R32|A13']
 ],
 comedy:[
  ['部長が通るたびにお辞儀が深くなっていく新人さん','bow|dogeza|R21|A10|A61|A62|A63'],
  ['想像上の愛犬にお手をお願いする飼い主です。手だけ差し出して、ずっと待ちます','reach|present'],
  ['エアコンの風を指揮しているつもりで、偉そうに胸を張る人をお願いします','proud|open|R73|R50'],
  ['ぬいぐるみに道を尋ねられたかのように、全力で困惑してください','tilt|scratch|shock|R38|R59|R33|A19'],
  ['かばんの中で鍵が見つからないだけで、この世の終わりのように膝から崩れる人','collapse|R56|A15'],
  ['靴に妖精が住み着いて、本人の意思に反して激しいダンスが始まる場面','dance|wild|A28|R40']
 ],
 explicit:[
  ['両腕を高く上げてバンザイしてください','cheer|R31'],
  ['体を前に倒して深く一礼','bow|R21|A10'],
  ['膝から崩れ落ちる動きをください','collapse|R56|A15'],
  ['胸を張ってからゆっくりうなずく','proud|R73','nod|R12'],
  ['跳び上がった後で両手を振ります','jump|vertical|bounce|A22','wave|R08|A02']
 ],
 negative:[
  ['お辞儀の角度にはどのような種類がありますか？'],
  ['このページの背景色の変え方を知りたいです'],
  ['いま選択しているファイル名を教えてください'],
  ['ダンスの練習日を来月の予定表に追加してください'],
  ['体は動かさず、何も生成しないでください']
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
