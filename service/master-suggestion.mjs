import model from '../src/authoring/masters-v1.json' with {type:'json'}
import labels from '../src/authoring/learned-labels.json' with {type:'json'}
import {classifyPhrase} from './character-model.mjs'

// Select a whole audited take only for an unambiguous short request.
// More complex descriptions must still reach the existing composition grammar.
const cues={
 R01:/やっほ|遠く.*(?:挨拶|手を振)|高く手を振/,
 R06:/また会おう|名残惜|別れ際|最後にもう一度バイバイ/,
 R11:/(?:軽|小さ|一度|一回).*(?:相づち|相槌|うなず|頷)/,
 R12:/わかる|共感|(?:二度|二回|うんうん).*(?:うなず|頷)/,
 R51:/フリーズ|通信.*(?:止ま|途切)|回線.*固ま|手を振る途中で固ま/,
 R52:/二度見|横を二度|驚いて見直|振り向き直/,
 A22:/縦ノリ|縦のり|四拍|縦にノ|ライブで力強く弾/,
 A71:/ステップ|左右に踏/
}
// Only let the model fill a scene when its core is close to a learned
// expression. Keep ordering, negation, limbs and follow-up settings intact.
export function suggestScene(text){
 const s=text.normalize('NFKC').replace(/[！!。\s]/g,'')
 if(s.length<2||s.length>30||/ない|ずに|せず|禁止|抜き|やめ|なく|以外|ません|なし|不要|違う|[0-9→+]|回転|[左右両]手(?!$)|拍手|秒|激しく|速く|ゆっくり|最後|ながら|てから|その後|のあと|続けて|[、,]/.test(s))return
 const id=classifyPhrase(model.scenes,s)
 if(!id||!Object.hasOwn(labels,id))return
 const core=s.replace(/^(?:今すぐ|その場で|ちょっと|自然に)/,'')
  .replace(/(?:みたいな感じ|みたいな動き|したい|してほしい|して|した|を?お願い(?:します)?|のポーズ|という感じ|する|だよ|だね|ですね|です|だな|な感じ|な気分|って感じ)$/,'')
 const {phrases}=labels[id]
 if(core.length<2||!phrases.some(p=>p===s||p===core||core.length>=3&&p.includes(core)))return
 return {intent:{motion:id},source:'suggestion',mood:phrases[1]}
}
export function suggestMaster(text){
 const m=text.normalize('NFKC').replace(/[！!。\s]/g,'').replace(/^信じられなくて(?=二度見)/,'').match(/^(ゆっくり|速く)?(.{2,26})$/)
 if(!m||/ない|ぬ$|なし|せず|ずに|やめ|禁止|不要|ません|じゃ|なく|だけど|後で|から.*(?:踊|礼)|[→+0-9]|三回|逆|左手|両手|右手|秒|BPM|座|すわって|寝|片足|片脚|お辞儀|拍手|回転|ジャンプ|しゃが|最後に(?!もう一度バイバイ)|その後|てから|て次|大きく|小さく手|速く|ゆっくり/.test(m[2]))return
 const id=classifyPhrase(model.lang,m[2])
 if(id!=='R11'&&id!=='R12'&&/頷|うなず/.test(m[2]))return
 if(id!=='A71'&&/踊|ダンス|ステップ/.test(m[2]))return
 if(!id||!cues[id]?.test(m[2])||Object.values(cues).filter(re=>re.test(m[2])).length!==1)return
 return {motion:id,...(m[1]&&{pace:m[1]==='速く'?'fast':'slow'})}
}
