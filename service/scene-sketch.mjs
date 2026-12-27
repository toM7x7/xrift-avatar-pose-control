// Only for an unresolved line. A physical limit or an unknown noun
// gets named alternatives, not a silently weakened version of the request.
import {stageStory} from './story-reaction.mjs'
import {declined} from './nuance-priority.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

function option(plan,label,fields={},reason){
 return {label,intent:{motion:'routine',plan,...fields},reason}
}

const reaction=(role,label,fields={})=>option('nuance',label,{role1:role,...fields})
const both=(a,b,label)=>option('nuance-nuance',label,{role1:a,role2:b,signal1:'stay',hold1:'short'})
function suggest(first,...rest){
 return {...first,note:first.reason??first.label,selected:0,source:'suggestion',directed:true,takes:[first,...rest]}
}

function spinOptions(text,old){
 // These are two different jumps. Let the author decide about landing.
 if(!old.error?.startsWith('空中スピンは1回転か2回転')||!/^(?:[^0-9一二三四五六七八九十左右。]+。)?(?:無重力.{0,10}で|空中で?|ジャンプして)?(?:左|右)?に?[3三]回転(?:する|して|した|ジャンプ)?[!。]*$/.test(text))return
 const hand=/左/.test(text)?'left':'right'
 const look={look1:hand},two={turns1:'2',...look}
 return {error:'一度に回れるのは2回転までです。途中で着地して、もう一度跳びますか？',choices:[
  option('airspin-airspin','2回転 → 着地 → 1回転',{...two,look2:hand,turns2:'1'}),
  option('airspin','1回のジャンプで2回転',two),
  option('airspin','1回転だけ試す',{...look,turns1:'1'})
 ]}
}

function wordOptions(text){
 const word=text.replace(/[。!]+$/,'')
 if(!/^[ァ-ヴぁ-ん一-龠ー]{1,14}$/.test(word)||/(?:適当|おまかせ|てきとう|やめ|いいえ|ストップ|拒否|変更|調整|ままで|なし|でき|違う|違い|嫌|いや|はず|だめ|ダメ|できな|下さい|ください|おねがい|何か|なんか|して|ない|ほしい|お願い|どう|だれ|誰|何|分から|わから|左|右|片[腕足手脚]|両|回|度|秒|から|どこ|いつ|いう|先に|だけ|続け|最後|教え|質問|作成|作る|生成|編集)/.test(word))return
 const marks=Array.from(word.replace(/[ァィゥェォャュョぁぃぅぇぉゃゅょ]/g,'')).length
 // Small contracted kana share a beat. Do not guess the reading of kanji.
 const beats=/^[ぁ-んァ-ヴー]+$/.test(word)&&marks>=2&&marks<=6?marks:0
 const selections=[]
 if(beats){
  const more=beats>3
  selections.push(option(more?'clap-clap':'clap','響きに合わせて'+beats+'拍の手拍子',
   {beats1:String(Math.min(3,beats)),...more&&{beats2:String(beats-3)}}))
 }
 selections.push(both('peek','joy','見つけて喜ぶ'),both('recoil','relief','びっくりしてから安心する'))
 if(!beats)selections.push(option('levitate','ふわりと浮かぶ'))
 return {error:'この言葉をどう演じますか？　近い案を選ぶと再生できます。あとから調整もできます。',choices:selections}
}


export function sketchIfUnresolved(s,old){
 if(old.intent||old.editing||old.parent||old.choices?.length||!s||s.length>80||blocksMotion(s))return old
 // A completed decision followed by a new physical step has two scopes.
 // Only the last statement can supply movement here.
 const decision=s.match(/(?:のは|のを)(?:もう)?やめる[。!]+([^。!]+(?:歩き出し|踏み出し)た)[。!]*$/)
 if(decision&&!declined(decision[1]))return stageStory(decision[1],old)??old
 // “Without assistance” qualifies an achievement. It is not a request
 // to drop a gesture. Keep all motion-specific prohibitions in force.
 const earned=/(?:初めて|ようやく|やっと|ついに).{0,20}(?:乗れた|走れた|できた|出来た|やり遂げた|成功した)/.test(s)&&/歓声|笑[い顔声っ]|喜[びん]|大声|はしゃ|うれし|嬉し/.test(s)
 const check=earned?s.replace(/(?:援助|手伝い|補助輪?|助け|支え|アシスト|サポート|ヒント)なしで/g,'自力で'):s
 if(declined(check)||/ないで/.test(s))return old
 const jumps=spinOptions(s,old)
 if(jumps)return jumps
 if(!/^まだ動きに変換|^動きを特定/.test(old.error??''))return stageStory(s,old)??old
 // No accidental transfer of another actor's actions to the viewer.
 if(/を見ている|を見[たる]だけ|[左右]手|[左右]足|[0-9一二三四五六七八九十]+(?:秒|歩|回|度|拍)/.test(s))return old
 if(/(?:友達|仲間|相手|隣の人|彼女|彼氏|友人|先輩|後輩|観客|家族|誰か|あの人|親友)[がはも]/.test(s))return stageStory(s,old)??old
 // A narrated physical cue can be clearer than the sentiment of a noun.
 const closing=s.split(/[!、。…]/).filter(Boolean).at(-1)??s
 if(/^(?:つい|思わず|気づけば|じっと|そっと|ちょっと|おもわず|身を乗り出して)*(?:首[がを]伸[ばび]|[目顔]を近[づ付]け|目を[凝こ]ら|耳を[澄す]ま|身を乗り出)[したてす]*(?:てみた)?$/.test(closing))return suggest(
  reaction('peek','気になって、そっと覗く',{signal1:'stay',size1:'soft'}),reaction('peek','一歩近づいて覗く',{signal1:'forward'}))
 if(/(?:[飛跳]び|跳ね)上が[るっ](?:た|て)?$/.test(closing))return suggest(
  option('jump','一気に跳ね上がる'),option('nuance-jump','驚いてからジャンプ',{role1:'recoil',signal1:'stay'}))
 if(/(?:手拍子|拍手|手を[叩た]た?き).{0,8}ながら(?:小)?走[るっ](?:た|て)?[!。]*$/.test(s)){
  return {error:'走りながらの拍手は、いまは別々の動きです。順番を選んで試せます。',choices:[
   option('jog-clap','4歩走ってから拍手',{beats1:'4',beats2:'2'}),option('clap-jog','拍手してから4歩走る',{beats1:'2',beats2:'4'})
  ]}
 }
 if(earned)
  return suggest(reaction('joy','できた喜びを伝える'),both('relief','joy','ほっとして、喜びがこみ上げる'))
 return stageStory(s,old)??wordOptions(s)??old
}
