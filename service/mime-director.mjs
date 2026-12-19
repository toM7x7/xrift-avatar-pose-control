import {hasMime,mimeMoves} from '../src/authoring/mime.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {groundedResponse} from './air-context.mjs'
import {mimeContext} from './mime-features.mjs'
import {mimeSettings} from './mime-controls.mjs'
import {identifyMime,mimeRoles,inFlight,groundedMime,pressingPanel,stageFact} from './mime-language.mjs'
import {finishStory} from './air-story.mjs'
import {directAir,simpleBeat,joinScenes} from './air-director.mjs'
import {namedAerial} from './air-directives.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

// Build a short scene around the physical constraint. The primary take
// starts and ends exactly as requested. Other takes may insert a reaction.
const ideas={
 brace:[['驚いてから反撃','shock','release'],['身を低くし、よろける','dip','stagger']],
 dodge:[['寸前で避けて得意顔','shock','proud'],['警戒したあと腰を抜かす','tilt','collapse']],
 wall:[['首を傾げて、頭をかく','tilt','scratch'],['押し切って万歳','dip','cheer']],
 flutter:[['飛ぶ気満々、そして落胆','proud','sad'],['膝を曲げてから試し、照れ笑い','dip','scratch']]
}
const step=plan=>({motion:'routine',plan,...(plan==='dip'?{beats1:'1'}:{})})
function play(rows){
 const first=joinScenes(rows),note=routineText(first)
 const takes=[{intent:first,label:'そのまま',title:note,note}]
 const at=rows.findIndex(row=>mimeMoves.includes(row.plan))
 for(const [caption,before,after] of ideas[rows[at].plan]){
  if(rows.length===6)break
  const choices=rows.length===1?[[step(before),rows[0],step(after)]]:[
    ...(at<rows.length-1?[rows.toSpliced(at+1,0,step(after))]:[]),rows.toSpliced(at,0,step(before))]
  for(const beats of choices){
   if(beats.some((beat,i)=>beats[i-1]?.plan===beat.plan))continue
   const intent=joinScenes(beats)
   if(takes.some(t=>t.intent.plan===intent.plan))continue
   const title=routineText(intent)
   const extra=beats[at]===rows[at]?after:before
   const label=rows.length===1?caption:routineText(step(extra))+'を挟む'
   takes.push({label,intent,title,note:title})
   break
  }
 }
 return {intent:first,source:'suggestion',directed:true,note,takes,selected:0}
}
const handoff=/(?:てから|でから|からの|のあと(?:で|に)?|の後(?:で|に)?|(?<=[しっいげけめん])[ただ]後(?:で|に)?|(?:し|っ|い|げ|け|め|ん)[ただ]あと(?:で|に)?|それから|その後|そのあと|最後[はに]|次[はに]|続いて|[⇒→、。,])+/g
const joined=/(?<=避け|よけ|かわし|かがん|防い|押し|羽ばたい|ガードし|回避し|ジャンプし|手を振っ|一礼し)[てで](?!から|も|い[るた]|み[るてた]|ほし)(?=.{2})/g
const plainEvent=/^(?:拍手喝采|大歓声|誰も|周りが|会場が|客席が|みんなが|観客が|仲間が|相手が|友達が|失敗|怒られ|誰かが)/
function nextBeat(s){
 if(!s||plainEvent.test(s)||blocksMotion(s))return
 if(/首を(?:かしげ|傾[けげ]|かたむけ)/.test(s))return step('tilt')
 if(namedAerial(s)){
  const air=directAir(s,{setupOnly:true})?.intent
  if(air?.motion==='routine'&&!/[.-]/.test(air.plan))return air
 }
 return simpleBeat(s,false)
}
function sequence(text){
 const parts=text.replace(joined,'→').split(handoff).filter(Boolean)
 if(parts.length<2||parts.length>6)return
 const rows=[]
 for(const part of parts){
  const plan=identifyMime(part)
  if(plan){
   const {patch,error}=mimeSettings(plan,part)
   if(error)return {error,choices:[]}
   rows.push({...step(plan),...patch})
  }else{
   const row=nextBeat(part)
   if(!row)return
   rows.push(row)
  }
 }
 if(!rows.some(row=>hasMime(row.plan))||rows.some((r,i)=>r.plan===rows[i-1]?.plan)&&!/[⇒→]|てから|でから/.test(text))return
 return {rows}
}
function propose(text){
 const order=sequence(text)
 if(order)return order
 const plan=identifyMime(text)
 if(!plan||/[⇒→]|最後[はに]|そのあと|その後|からの(?=.{1,8}(?:ジャンプ|挨拶|手を振))/.test(text))return
 const {patch,error}=mimeSettings(plan,text)
 if(error)return {error,choices:[]}
 return {rows:[{...step(plan),...patch}]}
}
export function directMime(text){
 const s=text.normalize('NFKC').replace(/[\s「」]/g,'').replace(/[。!?]+$/,'')
  // A local correction replaces only the cancelled clause.
  .replace(/(^|[、。,⇒→]|最後[には]|そのあと|てから)(?:敬礼|踊り|ダンス|一礼|挨拶|拍手|手を振る|回避|ガード|防御|お辞儀|土下座|ジャンプ)じゃなくて?(?=.{2})/g,'$1')
 if(!s||s.length>80)return
 if(/おすすめ|お勧め|オススメ|ランキング|紹介して|金額|価格|検索して/.test(s))return
 const context=mimeContext(s)
 if(!pressingPanel.test(s)&&/(?:腕|手|脚|足|肘|指|膝).{0,5}(?:開|閉じ|伸ば|曲げ|縮め).{0,12}(?:スクワット|ストレッチ|体操|ダンス)|(?:押し出[すし]|かわりばんこに押|両手両足が|びっくり箱|交互に押)/.test(s)&&!/(?:壁|防御|回避|ガード|避け|よけ|かわす|羽ばた|家具|重い|車|クルマ)/.test(s))return
 if(!mimeRoles(s,context).visible||/(?:鳥肌|のは対戦相手|(?:髪型|画像|ポスター|服装|模様)を見|[相手友達仲間]が.{1,8}のを[見み])/.test(s))return
 const observer=groundedResponse(s)
 if(observer&&!observer.stay)return
 if(/(?:友[達人]|選手|相手|親友|仲間|味方)(?:が|の(?!方[へに]|ほう[へに]|前に|いる方)).{0,12}(?:ガード|防[御い]|よけ|避け|回避|押し|羽ばた|マイム)|(?:くれた|もらった).{0,8}(?:礼|感謝|手を振|喜)|(?:盾|シールド|結界|バリア).{0,8}(?:点検|消え|壊れ|砕け|破れ|重くて)|(?:飛ぼうと|飛べなくて).{0,9}(?:転ん|怒っ|地団駄)|(?:左右|右[、,]左|左[、,]右|交互).{0,12}(?:押[すし]|交互)|(?:どのくらい|どれくらい|なぜ|どうして|何秒|どうやって|いくら)/.test(s))return
 if(/(?:空気[がのを]抜|跳ね返[るりっ]|はね返[るりっ]|弾[むみん力]|バウンド|ぽよ[よん]|跳ねた|反動で跳)/.test(s)&&!/(?:手で|ガード|避け|よけ|壁を押)/.test(s))return
 const distinct=/(?:[⇒→]|からの|てから|でから|その後|そのあと|最後[には]|(?:た|の)(?:あと|後に)|着地|次[には])/
 if(inFlight(s,context)&&(!distinct.test(s)||!/(?:防[御いぐ]|シールド|ガード|結界|かば|バリア|受け[止と]|回避|避け|よけ|かわ[しす]|ダッキング|身を[引屈]|(?:壁|見えない|板|扉|ドア).{0,7}押|パントマイム|飛べ[なず]|地上.{0,5}羽ばた)/.test(s)))return
 if(!stageFact(s)&&!groundedMime.test(s)&&/(?:浮遊|浮(?:い|き|かび|かん)|ホバ|宙で|空[で中]|滞空|無重力|軌道上|重力が?ゼロ|飛行中|スピン|ジャンプ|回転|宙返り|旋回)/.test(s)&&
   !/(?:[⇒→]|からの|(?:て|で)から|その後|のあと|最後[はに]|次[はに]|着地(?:し[たて]|後))/.test(s)&&!/(?:上空|空中)から/.test(s))return
 if(/(?:見上げ|を眺め|のを見|[上下]から見)|(?:(?<!も)しない(?!よう)|禁止|(?<!応|飛び|ローリング)せず|使わず|じゃなく|やめて|させない)|(?:両?手|両?腕)を広げ(?:る|たまま).{0,8}(?:飛[ばび]|そのまま)/.test(s))return
 // A named finish takes precedence over fatigue or surprise in the same beat.
 if(/(?:[⇒→]|てから|でから|からの|続いて|そのあと|[たなの]後|最後[はに]|倒れ込|崩れ落|膝をつ|土下座|地団駄|首を(?:傾|かし)|手を振|胸を張|立ち上が)/.test(s)&&!/(?:拍手|客席|観客|歓声|会場)/.test(s)){
  const explicit=sequence(s)
  if(explicit?.rows)return play(explicit.rows)
 }
 if(!/ごっこ|のまね|の真似|似た感じ|みたいに|手の場所/.test(s)&&s.length>=6&&/(?:[。⇒→、,]|たら|たが|けど|のに|ところ|直後|はず|と思|会場|拍手|客席|歓声|見て|つもりが|失笑|照れ|力尽|疲れ|へとへと)/.test(s)){
  const result=!/(?:すれすれ|かすめ|ひやっ|冷やっ).{0,5}(?:とする|とした)$/.test(s)&&finishStory(s.replace(/(?:[すでき]る|す|わす|かわす|して|る)と(?=会場|周り|みんな|観客|拍手|歓声|客席|仲間)/,'$&→'),prefix=>{
   const setup=propose(prefix)
   if(setup?.rows)return joinScenes(setup.rows)
  })
  if(result)return result
 }
 const current=propose(s)
 if(current?.error)return current
 if(current)return play(current.rows)
}
