import {cueRanker} from './packed-scorer.mjs'
import model from './hero-model.json' with {type:'json'}
import {heroCues,heroFeatures} from './hero-features.mjs'
import {heroStep} from './hero-controls.mjs'
import {contactContext,normalizeHero,noFlair,noBlast} from './hero-context.mjs'

export const rankHero=cueRanker(model,heroFeatures)

export function heroDomain(s){
 // A bow of apology, an exercise and an open-armed greeting have
 // other contact requirements. Keep single-knee requests explicit.
 if(/前屈|ストレッチ|ラジオ体操|腕立[て伏]|柔軟体操/.test(s))return
 if(!/片[膝ひ]|[左右]の?(?:ひざ|膝)|求婚|プロポーズ|ひざま[ずづ]|跪|三点|[拳片]手?で着地/.test(s)&&
  /謝[るっ罪]|お[詫わ]び|謝り|詫び|両(?:の)?[手腕].{0,12}(?:広げ|[地床]に|付[けい]|つけ)|お?迎え(?:す|る)/.test(s))return
 const f=heroCues(s)
 const e=contactContext(s,f)
 if(!e.pose||e.wrong)return
 // Popping out of a hiding place does not imply a superhero landing.
 if(!e.support&&!f.land&&!f.action&&!f.fist&&!f.effect&&!f.sci&&
  /(?:物陰|隠れ|戸棚|押し?入れ|クローゼット|物置|ロッカー|戸の陰|扉|ドア|段ボール|箱|カーテン|影|かげ|陰).{0,9}(?:[飛と]び[だ出])/.test(s))return
 return {...e,f}
}

export function heroAction(text){
 const s=normalizeHero(text)
 if(!s||s.length>80)return
 const frame=heroDomain(s)
 if(!frame)return
 const {landing,support,strong,hurt,magic,f}=frame
 const scores=rankHero(s)
 const none=scores.find(r=>r.key==='ground').score
 // Keep a clear reading of a fall from above when the language lacks
 // a genre word. An explicit alternative still takes priority.
 const incoming=frame.descent&&frame.prepare&&f.land&&f.sky
 for(const {key,score} of scores){
  if(key==='ground')continue
  if(key==='vow'||key==='offer'){if(!support)continue}
  else if(!landing)continue
  if(score<.17||none-model.margin*score>model.threshold+.01&&!(strong&&score>.20&&none<score+.48)&&!(incoming&&score>.63&&score-none>.20))continue
  if(key==='stare'&&(hurt||magic)&&scores.some(row=>row.key===(magic?'burst':'sting')&&row.score>.25))continue
  if(key==='sting'&&(noFlair.test(text)||!hurt&&!f.damage&&!(frame.surprise&&score>.37)&&score<.55))continue
  if(key==='burst'&&(noBlast.test(text)||!magic&&!f.effect||
    /(?:床|地面|地上|舗道|地中|足元|大地)に.{0,10}(?:打ち込|撃ち込|杭を|突き刺|拳を叩)/.test(s)&&!/(?:前|正面|敵|相手)[にへ]|反撃|放つ|魔力|ビーム|衝撃波|光線/.test(s)))continue
  return heroStep(key,s)
 }
}
