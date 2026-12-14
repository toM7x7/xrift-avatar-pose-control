import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Second independent set. Keep these prompts and labels out of model development.
export const cases={
 emotion:[
  ['心の底から誇らしい。ここまでよくやったよ私','proud|cheer|open|R31|R50|R73|A17'],
  ['そろそろ眠さが勝ちそうです','sad|dip|nod|collapse|lie|R56|A18'],
  ['自分ばっかり損してる気がしてむしゃくしゃする','stomp|turn|sad|R35|R39'],
  ['誕生日の前夜みたいに胸が高鳴る','cheer|jump|dip|sway|dance|R40|R31'],
  ['申し訳なさでいっぱいです','bow|dogeza|sad|R24|A61|A62|A63'],
  ['話が難しくて頭の中はハテナだらけ','tilt|scratch|shock|R38|R52|R59|A19']
 ],
 scene:[
  ['フェリーで旅立つ友達に岸から別れを告げたい','wave|open|bow|R06|A03'],
  ['マラソンを走り切って一歩も動けそうにない','sad|lie|collapse|R56|R61'],
  ['満員のエレベーターで自分のお腹だけ鳴り響いた時','scratch|turn|sad|tilt|R32|R38|R66|A01'],
  ['家に帰ると廊下に巨大なクモがいた！','shock|jump|collapse|turn|R33|R36|R52'],
  ['ようやく迷子のうちの猫が帰ってきたよ','open|welcome|reach|cheer|jump|nod|bow|R04|R31|A02|A06'],
  ['どうぞこちらへ、と空いた席を譲る感じ','present|open|reach|bow|R16']
 ],
 reversal:[
  ['発表の順番が迫ってガチガチ、終わってみたら大好評！','dip|tilt|scratch|sad','cheer|jump|proud|bow|open'],
  ['楽しみにしていた弁当のふたを開けたら白米だけ','dip|open|reach|cheer','sad|tilt|shock|collapse|scratch'],
  ['格好よく投げキッスしたら先生と目が合って気まずい','proud|open|reach|wave','scratch|turn|tilt|bow|shock'],
  ['大事な指輪をなくして真っ青、ポケットにあってひと安心','sad|collapse|shock|tilt','nod|open|cheer|scratch'],
  ['自分の絵が入賞して大はしゃぎ、部門は幼児の部だった','cheer|jump|dance|proud','shock|tilt|scratch|turn|sad'],
  ['応援していたチームが負けそうで沈んでたらロスタイムで勝ち越し','sad|collapse|tilt','cheer|jump|dance|proud']
 ],
 metaphor:[
  ['トランポリンの上のポップコーンみたいな勢いで','jump|dip|bounce|vertical|dance|wild|A22'],
  ['真夏の日差しで溶けていく雪だるまになって','sad|collapse|lie|R56|R61'],
  ['ゆりかごに乗っているような心地よさを表現','sway|lateral|A21|A44'],
  ['借りてきた猫みたいにおずおずと','turn|tilt|scratch|dip|sad|R32|R36|A01|A11'],
  ['孔雀が羽を見せつけるように華やかに決めて','open|welcome|proud|cheer|R73|A29'],
  ['宝の山を見つけた海賊みたいな歓喜','cheer|jump|dance|wild|open|R31|R50']
 ],
 comedy:[
  ['運動会でわが子より張り切っている保護者','cheer|jump|wave|dance|wild|R29|A27'],
  ['最後のプリンを食べた犯人が必死にしらばっくれる','turn|scratch|tilt|R57|R38|R66'],
  ['一円拾っただけで億万長者のテンションになる人','cheer|jump|dance|wild|proud|R31|R50'],
  ['ラスボスなのに小さな虫にビビり散らかす','shock|jump|collapse|turn|R36|R33'],
  ['盆踊りの会場に紛れ込んだ故障気味のロボ','dance|wild|sway|A24|A28|A42|A50'],
  ['推しの尊さに耐えきれずその場で成仏するオタク','collapse|lie|sad|dogeza|R37|R56|R61']
 ],
 explicit:[
  ['手のひらで気を溜めて前へ放つ','release'],['手を振りながらこちらに近づく','approach'],
  ['その場で一度ジャンプ','jump'],['深くお辞儀して','bow|A10'],['左右にステップを踏んで踊る','dance|wild|A71'],
  ['両手を広げた後にお辞儀','open|welcome','bow']
 ],
 negative:[
  ['札幌から函館まで何キロ？'],['36を4で割ってください'],['「怒った」の読み仮名を教えて'],
  ['スマホの壁紙を変えたい'],['このアプリの利用料金はいくらですか'],['ジャンプも手振りも禁止']
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
