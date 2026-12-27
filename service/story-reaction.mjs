// Interpret a reported event from the viewpoint of a single performer.
// The same independent reading can be offered alongside a literal result.
// It is never allowed to replace a user's correction or a working routine.
import {rankFeelings} from './rank-feelings.mjs'
import {nuanceRoles} from '../src/authoring/nuance.mjs'
import {declined} from './nuance-priority.mjs'

const exclusion=/だけで|[左右][腕手足]|[0-9一二三四五六七八九十]+[回秒度周拍]|(?:[2-9二三四五六七八九十]|[0-9]{2,})歩|DM|URL/i
const narration=/(?:[。…、!][^。!?…、]{3,}|[がは].{3,}(?:た|たんだ|いた|いく|なる|てる|った|ない|しまう|よ)[。!…]*$)/
const someone=/(?:友達|仲間|相手|隣の人|彼女|彼氏|友人|先輩|後輩|観客|家族|誰か|あの人|親友|先生|あの子|みんな)[がはも]/
const shared=/二人で|ふたりで|一緒に|私[がはも]|僕[がはも]|自分[がはも]|俺[がはも]/
const ends=[
 ['peek',/(?:目を[凝こ]ら|見入|のぞき込|覗き込|首[をが]伸[ばび]|耳を[澄す]ま)/],
 ['recoil',/身を[引ひ]|後ずさ|あとずさ|飛びの[きい]|たじろ|息をの[むん]/],
 ['relief',/肩の力|膝の力が抜け|息を[吐つ]い|胸をなでおろ/],
 ['shy',/頬[がを].{0,5}(?:赤|染|火照)|顔を(?:伏せ|埋め|うずめ|隠)|目を(?:そら|逸ら)/],
 ['resolve',/踏み出し|歩き出し|拳を握りしめ|腹を[括く]っ/],
 ['joy',/万歳|ばんざい|笑[いっ].{0,10}(?:跳|止まら)|跳ね回|歓声/],
 ['loss',/肩を落と|うなだれ|膝から崩れ/],
 ['pride',/胸を[張は]っ|鼻[がを]高|得意げ/]
]
const solid=r=>r&&r.key!=='other'&&r.words+r.cues>=2&&r.score>=.36&&r.gap>=.09
const action=(key,more={})=>({motion:'routine',plan:'nuance',role1:key,...more})

export function actorReaction(text){
 if(!text||text.length>80||text.length<6||!narration.test(text)||exclusion.test(text)||declined(text))return
 const clauses=text.split(/[、。!?…]+/).map(s=>s.trim()).filter(x=>x.length>1)
 if(!clauses.length||someone.test(text)&&!shared.test(text)||/(?:役|物|だけ|ように|ふり|するな|ください|して|ほしい|する人|相手|ところ)[。!]*$/.test(text))return
 const last=clauses.at(-1)
 const cue=ends.find(([,pattern])=>pattern.test(last))?.[0]
 const all=rankFeelings(text)
 const tail=clauses.length>1?rankFeelings(last):all
 const head=clauses.length>1?rankFeelings(clauses[0]):null
 const final=cue??(solid(tail)&&(!solid(all)||tail.gap>=all.gap||tail.key===all.key)?tail.key:solid(all)?all.key:null)
 if(!final)return
 const previous=solid(head)&&head.key!==final&&(cue||solid(tail)&&tail.key===final)?head.key:null
 const intent=previous?{motion:'routine',plan:'nuance-nuance',role1:previous,hold1:'short',signal1:'stay',role2:final}:action(final)
 return {label:'気持ちで演じる',intent,final,title:(previous?nuanceRoles[previous]+' → ':'')+nuanceRoles[final]}
}

// Stage the emotional line of a story without claiming to move props
// or a second character. Keep unsupported actions explicitly optional.
export function stageStory(text,old){
 if(old.intent||old.choices?.length||old.editing||old.parent||!/^まだ動きに変換|^動きを特定|^動きを1つに絞り/.test(old.error??''))return
 // A request with numbered, conditional or split body instructions
 // must not turn into a monologue simply because it has punctuation.
 // A positive report needs a completed event in the final clause.
 if(!/(?:た|だ|ている|ていく|ったんだ|たのに|たんだよ|止まらない)[!。…]*$/.test(text)||
   /左右|上下|交互|繰り返|(?:顔|目線|首|頭|体|手|足|腕)を(?:右|左|上|下|前|後)|ときだけ|の時だけ|向けて|前に向かって|やって|してね|してほし|してください|してもら/.test(text))return
 const idea=actorReaction(text)
 if(!idea)return
 const {intent,title,final}=idea
 const last=text.split(/[、。!?…]+/).filter(Boolean).at(-1)
 const feel={intent,label:title,note:'一人分の気持ちを表します。人物や小物は追加されません。'}
 const choices=[feel]
 const before={motion:'routine',role1:final,signal1:'stay',hold1:'short'}
 if(/(?:くるくる|ぐるぐる|一周|回[るっり])/.test(last)&&!/跳ね回|踊り回|走り回/.test(last)){
  return {error:'その場の回転を空中のスピンに置き換えるか、気持ちだけを演じるか選べます。',choices:[
   {label:'跳んで回る',intent:{...before,plan:'nuance-airspin',turns2:'1'},reason:'一人分の身振りです'},feel]}
 }
 const next=/(?:跳ね|ジャンプ|飛び上が)/.test(last)?['jump','跳ぶ']:/踊|ダンス/.test(last)?['dance','踊る']:/走り出|駆け出|走った/.test(last)?['jog','その場で走る']:null
 if(next){
  const i=intent.plan==='nuance-nuance'?{...intent,signal2:'stay',hold2:'short'}:before
  choices.unshift({intent:{...i,plan:intent.plan+'-'+next[0]},label:title+' → '+next[1],note:'一人分の身振りにまとめました。相手や小物は含みません。'})
 }
 else if(intent.plan==='nuance-nuance')choices.push({label:'最後の気持ちだけ',intent:action(final)})
 else if(/相手|二人で|一緒に|同時に|ながら(?!も)|しつつ|逆立ち|回転|バク転|土下座|飛[んぶ]|転[んぶ]|しゃが|ジャンプ|走[りる]|一礼|お辞儀|拍手する|腕を|手を|足を/.test(text)){
  return {error:'場面の一部を、一人の反応で表せます。',choices}
 }
 return {...choices[0],source:'suggestion',directed:true,...choices.length>1&&{takes:choices,selected:0}}
}
