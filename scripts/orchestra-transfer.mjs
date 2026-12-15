import {pathToFileURL} from 'node:url'
import {audit,printAudit} from './audit-imagination.mjs'

// Frozen paraphrases of the first four abstract cases per group in orchestra-blind.mjs.
// Keep this fixed and out of the training set. Single cues score the final beat,
// pairs score both the opening and closing beats. Rows without cues must abstain.
export const cases={
 emotion:[
  ['休みが何日も続くんだって！　もうはしゃぎ放題！','cheer|dance|wild|jump'],
  ['大勢の前で変な声出ちゃった。顔から火が出そう','scratch|turn|sad'],
  ['へとへとで立っていられず床にへたり込むような感じ','collapse|lie'],
  ['行列で順番抜かされてムカムカする私','stomp|turn']
 ],
 scene:[
  ['出港する船を岸から見送って、友人にバイバーイ！','wave|approach'],
  ['妹のレースもゴール目前。観客席で力いっぱい応援したい','cheer|jump|wave'],
  ['会議に遅れてきて、みなさん本当に申し訳ありませんって深く謝る','bow|dogeza'],
  ['真っ暗な通路でいきなり背中をつつかれてビクッとした','shock|jump|turn']
 ],
 metaphor:[
  ['海にぷかぷか浮いて揺れるボートの気分で','sway|lateral'],
  ['押し込んでいたスプリングが真上にぽんと飛び出すみたいに','jump|bounce|vertical'],
  ['水切れでぐったりした鉢のお花になった気持ちで','sad|collapse'],
  ['フライパンで熱されて跳ね回るトウモロコシの粒のつもりで','jump|bounce|vertical']
 ],
 reversal:[
  ['抽選に当たって歓喜！　でも中身のない箱を渡されてしょんぼり','cheer|jump|dance|wild','sad|collapse'],
  ['花びんを壊して真っ青。怒られずに済んでひと安心','shock|sad|collapse','nod|open'],
  ['自信満々に語った武勇伝が夢の話だと見抜かれちゃって恥ずかしい','proud|open','scratch|turn'],
  ['難しい謎解きに頭を抱えてるところから、答えがひらめいて大喜びするまで','tilt|scratch|sad','cheer|jump|dance|wild']
 ],
 comedy:[
  ['扉が勝手に開いたのを魔法が効いたと思い込んでドヤ顔する人','proud|open'],
  ['一歩踏み出すたびに空中へ跳ねちゃうスプリング入りの靴','jump|bounce|vertical'],
  ['冷蔵庫に一個だけ残ってたプリンをつい食べました。最大限のごめんなさいを表現して','dogeza|bow'],
  ['クラブに紛れ込んで音楽に合わせてノリノリになるペンギン','wild|dance|sway']
 ]
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)printAudit(audit(undefined,cases))
