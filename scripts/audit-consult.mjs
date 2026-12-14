import {readRequest} from '../service/request.mjs'
import {revise} from '../service/consultation.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'
import assert from 'node:assert/strict'

// First evaluation prompts. Keep failures visible when adding new iterations.
const rows=[
 ['跳躍をひとつお願いします','jump',{},'もうちょっと高さを出したい',{size1:'strong'}],
 ['その場でぴょんぴょんして！','jump',{beats1:'2'},'今の高さで一回だけ',{beats1:'1'}],
 ['思いきり真上にジャンプしてほしい','jump',{size1:'strong'},'腕は下にして',{swing1:'down'}],
 ['小さめにジャンプを3回お願い','jump',{beats1:'3',size1:'soft'},'最後の着地をふわっと',{landing1:'softEnd'}],
 ['両足でぴょんと跳んでみよう','jump',{},'右腕だけ上げて',{swing1:'right'}],
 ['気を両手でためて一気に放って','release',{},'構える時間を長くして',{hold1:'long'}],
 ['両手から青い光線が出る感じ','release',{},'左からに変更',{hand1:'left'}],
 ['掌からビームを放つイメージ','release',{},'撃った反動でよろけて',{recoil1:'big'}],
 ['正面に向かって気功波を出して','release',{},'すぐ放ちたい',{hold1:'short'}],
 ['エネルギーを集めて前方に放ってみて','release',{},'勢いを強くしたい',{size1:'strong'}],
 ['久しぶりの友人が手を振りつつ小走りでやってきた','approach',{},'私が迎えるほうで',{role1:'reply'}],
 ['左手を振ってこっちに歩いてきて','approach',{hand1:'left'},'もう片方の手で',{hand1:'right'}],
 ['こちらへ走りながら両手を振って挨拶','approach',{hand1:'both'},'ゆっくりめに',{rate1:'slow'}],
 ['元気に手をふりつつ近寄ってきた友だち','approach',{},'左手でやって',{hand1:'left'}],
 ['手を振って人に近づいてください','approach',{},'もっと大きく振りたい',{size1:'strong'}]
]
let hits=0,edits=0
for(const [text,plan,want,change,patch] of rows){
 const first=readRequest(text).intent
 const ok=first?.plan===plan&&Object.entries(want).every(([key,v])=>first[key]===v)
 if(!ok){console.log('miss',text,first?.plan);continue}
 hits++
 const next=revise(change,first)?.intent
 if(!next){console.log('miss',change);continue}
 validateRoutine(next)
 try{assert.deepEqual(next,{...first,...patch});edits++}catch{console.log('miss',change,next)}
}
console.log({total:rows.length,hits,edits})
