import {heroSubject,performanceWords} from './hero-subject.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'
import {directCharacter} from './character-director.mjs'
import {heroStep} from './hero-controls.mjs'
import {heroAction} from './hero-language.mjs'
import {requestsOther,skipHero,normalizeHero,helpingChoice} from './hero-context.mjs'
import {finishStory} from './air-story.mjs'
import {companion} from './jet-director.mjs'
import {jetAction} from './jet-language.mjs'
import {skyAction} from './sky-language.mjs'
import {playScenes,step} from './play-scenes.mjs'

const ideas={
 stare:[['決意を固め、降りて胸を張る','nod','proud'],['勢いよく現れ、見られて照れる','dip','scratch'],['観客に応えて一礼','wave','bow']],
 sting:[['強がって登場、最後は照れ隠し','proud','scratch'],['構えて降りたら、痛くてへこむ','dip','sad'],['うなずいて挑み、負けを認める','nod','bow']],
 burst:[['攻撃を受け止めて反撃、勝ち誇る','brace','proud'],['驚いて反撃、辺りをうかがう','shock','tilt'],['決心して放ち、疲れ果てる','nod','sad']],
 offer:[['挨拶して手を差し出し、照れる','wave','scratch'],['勇気を出して誘い、喜ぶ','nod','cheer'],['丁寧なお誘いの後、返事に迷う','bow','tilt']],
 vow:[['胸を張って誓い、うなずく','proud','nod'],['任命に驚き、立って一礼','shock','bow'],['張り切って敬礼、照れ隠し','cheer','scratch']]
}
function play(rows){
 if(rows.length>6)return {error:'一つの演技には6場面まで入れられます。',choices:[]}
 const lead=rows.find(r=>r.plan==='kneel'||r.plan==='hero')
 const key=lead.role1??(lead.plan==='kneel'?'offer':'stare')
 return playScenes(rows,{[lead.plan]:ideas[key]})
}

const tail=/(?:[最終]後に?|改めて|次に|たあとに?|したあとに?|着地した直後に|締め[はに]|のあとに?|(?:た|の)?後に?|してから|から|てから|その後|それから|続いて|そのまま|て|で|たら|したら|[、,。→⇒])(?:[、,。]|立ち上がって|起き上がって|(?:会場|客席|観客|ファン|みんな|皆|お客さん)(?:たち)?(?:へ|に)|すぐ|最後に|それから|思わず)*(?=(?:[左右]手(?:で|を)?|両手で(?:万歳|バンザイ|拍手)|両手を上げ|万歳|バンザイ|喜ぶ|大喜び|拍手|ドヤ|得意|胸を張|照れ|頭をか|[手腕]を[振ふ]|[軽深]く|[お一]礼|お[辞じ]|会釈|首を|踊[るっ]|ダンス|激し|地団駄|土下座|うな[ずづ]|頷|がっかり|しょんぼり|尻[も餅]|倒れ|崩れ|寝[っ転]|手拍子|切り返し))/
const explicit=/→|⇒|その後|それから|続いて|次に|最後に|してから|[てで]から|した(?:あと|後)に?|の(?:あと|後)に?/
const focus=/ヒーロ|[3三]点|片[膝ひ]|着[地弾]|[地床]面|拳|降[臨り下]|登場|参上|忠|騎[兵士]|王|姫|[求結]婚|指輪|プロポーズ|ひざま|跪|手を差し/
const outro=/たら|のに|けれど|けど|成功|断ら|無[言視反音]|見られ|気[付づ]|喜び|プロポーズが|歓声|喝采|大うけ|違[うっ]|静ま|失敗|[しシ][ーいィ][んン]|困惑|誰も|驚[いく]|拍手の嵐|思ったら|やっぱり|電池|不発|出な|外れ|なくな|力尽|オチ/
const ends=/[。!?・、,]+$/
const reaction=s=>{
 const value=s.replace(/^(?:立ち上がって|(?:会場|客席|観客|ファン|みんな|皆|お客さん)(?:たち)?(?:へ|に)|[、,。]|最後に|それから|一旦|次に|そのまま)+/,'')
 if(/^(?:ダンス|踊る|踊って)(?:よ|ください)?$/.test(value))return step('dance')
 const r=skyAction(value)?.intent??jetAction(value)?.intent??companion(value)
 if(r)return r
 if(/両手を上げ|喜[ぶん]|大[喜歓]び|歓喜/.test(value))return step('cheer')
 if(/残念|がっかり|落ち込|しょんぼり/.test(value))return step('sad')
}

const dismount=/立ち[上あ]が|立って|起きて|戻って/
const issue=/(?:ヒーロー|三点|片[膝ひ]|片手|拳|ひざまず|求婚|プロポーズ|[忠誓]|降臨)/
function pair(s,whole){
 for(const sep of [explicit,tail]){
  const parts=s.split(sep).map(x=>x.replace(ends,'').trim()).filter(Boolean)
  if(parts.length<2||parts.length>6)continue
  const main=parts.map(t=>heroAction(t))
  if(!main.some(Boolean))continue
  const beats=parts.map((t,i)=>main[i]??reaction(t))
  if(beats.some(r=>!r))continue
  const scoped=parts.some((t,i)=>main[i]&&issue.test(t))
  if(!whole&&!scoped)continue
  if(whole?.role1==='sting'&&beats.at(-1).plan==='wave'&&!/観客|お客|みんな|バイバイ|挨拶|立ち[上あ]が|立って/.test(s))continue
  if(beats.some((r,i)=>r.plan==='kneel'&&beats[i+1]?.plan==='comfort')&&!dismount.test(s))continue
  // A projected barrier from the planted hand belongs to the same
  // pose. Keep a separate defensive move when explicitly requested.
  if(whole?.role1==='burst'&&beats.at(-1)?.plan==='brace'&&/盾|バリア|結界/.test(s)&&
   !/[→⇒]|身構|防[御ぐ]|構え|立ち上が|両手/.test(s))continue
  if(whole?.role1==='burst'&&beats.some((r,i)=>r.plan==='hero'&&beats[i+1]?.plan==='flutter')&&!/羽|翼|はばた|羽ばた/.test(s))continue
  if(beats.some((r,i)=>r.plan==='hero'&&['jump','airspin'].includes(beats[i-1]?.plan))&&!/→|⇒|もう一(?:度|回)/.test(s))continue
  if(beats.some((r,i)=>r.plan==='kneel'&&r.role1==='vow'&&beats[i+1]?.plan==='bow')&&!explicit.test(s)&&!dismount.test(s))continue
  if(beats.some((r,i)=>r.plan==='hero'&&beats[i+1]?.plan==='release')&&!dismount.test(s)&&!/[→⇒]/.test(s))continue
  if(beats.some((r,i)=>main[i]&&main[i+1]?.plan===r.plan)&&!/[→⇒]|もう一(?:度|回)/.test(s))continue
  return play(beats)
 }
}
function answer(s){
 const starts=s.match(/^(.{0,40}?(?:プロポーズ|求婚|指輪|告白|婚約).{0,16}?)((?:成功|ok|いいよ|いいです[よね]|[oお]っ?け[ーぇい]|はいと|いい返事|受けてくれ|うなずいてくれ|承諾|快諾|イエス|喜[ぶん]|断ら|拒否|(?:フラ|[振ふ]ら)れ|失恋|しょんぼり|お断り|ノー|[ダ駄]メ).*)$/)
 if(!starts||requestsOther(s))return
 const lead=heroAction(starts[1])
 if(lead?.plan!=='kneel'||lead.role1)return
 return play([lead,step(/断ら|拒否|(?:フラ|[振ふ]ら)れ|失恋|しょんぼり|お断り|ノー|[ダ駄]メ/.test(starts[2])?'sad':'cheer')])
}
export function directHero(text){
 if(/(?:諦め|途方|絶望|もう駄目|もうダメ|ピンチ|と思った|落ち込).{0,16}(?:救[世い]|味方|助け|ヒーロー).{0,9}(?:現れ|来て|きて|来た|来る)/.test(text)&&
  !/自分が|になって|として|役で/.test(text))return
 const s=performanceWords(normalizeHero(text).replace(ends,''))
  .replace(/踊らない(?:か|[?？])(?=(?:な|[?？]|と|って|$))/,'踊りませんか')
 if(s.length>80||!s||blocksMotion(s)||requestsOther(s)||heroSubject(text.normalize('NFKC')))return
 const proposal=answer(s)
 if(proposal)return proposal
 const whole=heroAction(s)
 if(helpingChoice(s)&&(!whole||whole.plan==='kneel')&&!skipHero(s)){
  const upright=directCharacter(s)
  if(upright?.intent?.plan==='comfort'&&upright.takes?.length===3){
   if(/大丈夫|励ま|元気|声をかけ/.test(s))return upright
   const kneel=play([heroStep('offer',s)]).takes[0]
   const low={...kneel,label:'片膝をついて手を差し出す'}
   return {...upright,takes:[upright.takes[0],low,upright.takes[1]]}
  }
 }
 if(!whole&&!focus.test(s))return
 if(skipHero(s)&&!/[→⇒]|その後|次に|最後に|してから|てから|[たの]後/.test(s))return
 const sequence=pair(s,whole)
 if(sequence)return sequence
 if(outro.test(s)&&!whole?.role1?.match(/sting|burst/)){
  const outcome=finishStory(s,part=>heroAction(part))
  if(outcome)return outcome
 }
 if(!whole)return
 return play([whole])
}
