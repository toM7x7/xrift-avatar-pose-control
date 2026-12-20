import {blocksMotion} from '../planner/text-guard.mjs'
import {danceWords,danceCues} from './waltz-features.mjs'
import {danceStep} from './waltz-controls.mjs'
import {aboutDance,ballroom,waltzAction,declinedDance,roleWords} from './waltz-language.mjs'
import {heroAction} from './hero-language.mjs'
import {simpleBeat} from './air-director.mjs'
import {finishStory} from './air-story.mjs'
import {playScenes,step as singleStep} from './play-scenes.mjs'
import {jetAction} from './jet-language.mjs'
import {skyAction} from './sky-language.mjs'
import {namedAerial,airOptions} from './air-directives.mjs'
import {characterIntent} from './character-language.mjs'

const inviting={kneel:[
 ['手を振って招き、少し照れる','wave','scratch'],
 ['力を込めて誘い、返事に喜ぶ','nod','cheer'],
 ['一礼して誘ったが、首をかしげる','bow','tilt']
]}
const ideas={dance:[
 ['踊る前に一礼、踊り終えてはにかむ','bow','scratch'],
 ['客席に応えて、自信たっぷりに締める','wave','proud'],
 ['一呼吸おいて、最後に両手で喜ぶ','nod','cheer']
]}
const sequence=/[→⇒]|(?:した|た|の)(?:あと|後(?!ろ|退|方))(?:に|で)?|してから|てから|その後|続いて|最後に|それから|(?<!前進|後退|後ろ|前|右足|左足|下がって)からの/
const invited=/片[膝ひ]|ひざま|跪|一曲|誘|手を差し出|手を差し伸|お手を|エスコート/
const dance=/ダンス|踊|ステップ|一曲/
const later=/たら|たのに|思った|見られ|ふと|気[づ付]|電池|歓声|観客|喝采|拍手|誰も|いない|静ま|滑っ|失敗|間違|反応|知らない|けれど|けど|すると/
const step=s=>{
 const id=namedAerial(s)
 return skyAction(s)?.intent??jetAction(s)?.intent??heroAction(s)??characterIntent(s)??
  (id?airOptions(id,s).intent:simpleBeat(s))
}
const strip=s=>s.replace(/^[,、。・]+|[,、。!・]+$/g,'').replace(/^(?:立ち上がって|そのまま|二人で一緒に|続けて|それから|最後に|次に)/,'')
function play(parts,all){
 if(parts.length<2||parts.length>6)return
 const rows=[]
 for(const [i,s] of parts.entries()){
  const prior=parts[i-1]
  const invitation=prior&&invited.test(prior)&&rows.at(-1)?.plan==='kneel'&&!rows.at(-1).role1
  const basic=invitation&&dance.test(s)&&!/激し|ヒップホップ|リズムダンス/.test(s)
  const role=basic&&/誘われ|手を取られ/.test(prior)?'follow':'lead'
  // "フォローはあちら、ワルツ" is one role assignment, not
  // a request for emotional support followed by a second action.
  if(!sequence.test(all)&&!dance.test(s)&&!ballroom.test(s)&&
   /フォロ|リード|リーダー|後退役|前進役|受け[側手役]/.test(s))return
  const scene=basic&&!ballroom.test(s)?danceStep(s,role):waltzAction(s)??step(s)
  if(!scene)return
  if(scene.error)return scene
  rows.push(scene)
 }
 if(!rows.some(r=>r.role1&&r.plan==='dance'))return
 if(!sequence.test(all)&&rows.every(r=>r.plan==='dance'))return
 if(!ballroom.test(all)&&!rows.some(r=>r.plan==='kneel')&&!/ペア|二人|踊|ダンス/.test(all))return
 return playScenes(rows,ideas)
}
export function directWaltz(text){
 const s=strip(danceWords(text))
  .replace(/(?:指揮者|演奏者|奏者|楽器奏者|撮影係)(?:が|も)(?=.{0,5}(?:踊|ワルツを踊|社交ダンスを踊))/, '自分が')
 if(!s||s.length>80||!ballroom.test(s)&&!dance.test(s)&&!/舞[いうっ]|お城|宮殿|紳士|ドレス|舞踏|三拍子|仮面|四角|長方形|いちにさん/.test(s))return
 if(ballroom.test(s)&&/解説|(?:図|絵|画像|動画|イラスト|記事|文章)にし|音響|衣装の|楽譜|教えて|説明|調べて|知りたい|やり方|意味は|何ですか|とは[?？]?$|翻訳|英訳/.test(s))return {error:'踊りたい動きや演じたい役を入力してください。',choices:[]}
 if(/(?:円舞曲|ワルツ|ペアダンス|社交ダンス)(?:は|を)?(?:しない|禁止|やめて|なし|不要|せず)/.test(s))return {error:'踊らずにしたい動きを教えてください。',choices:[]}
 if(blocksMotion(s))return
 const watching=s.match(/(?:踊|ワルツ|社交ダンス|ペアダンス).{0,20}?(?:のを見[てた]|を観て|のをみて|に向かって|を見て|観客(?:は|が)|(?:を見[てた]|けれど|けど|のに|一方|[、,。])(?:自分|私|僕|俺)(?:は|が))(.+)$/)
 if(watching&&!/つられ|一緒|二人で|合わせて|後ろ|前進|リード|受け手|先導|フォロ|後退|下が|踏み込|ステップ|踊[るろり]|ダンス|ワルツ|円舞曲/.test(watching[1])){
  const own=step(watching[1])??(/拍手|手を[叩た]/.test(watching[1])?singleStep('clap'):null)
  if(own)return {intent:own,source:'direct'}
  return
 }
 if(/踏み鳴ら|踏みなら/.test(s)&&!/踊[るり]|ステップ|ワルツから/.test(s))return {intent:singleStep('stomp'),source:'direct'}
 // A declined invitation or a mishap on the beat need not include
 // even one step of the dance. Preserve a separately requested reaction.
 const f=danceCues(s)
 if(!sequence.test(s)){
  if(declinedDance(s,f)&&/(?:誘|招待|申し込|頼まれ|お断り|拒否|断[るっり]|辞退|遠慮)/.test(s)&&!/代わり|手を振|拍手|お辞儀|一礼/.test(s))
   return {intent:singleStep('refuse'),source:'direct'}
  if(f.beat&&f.accident&&!/踊|ワルツ|ステップ|ダンス/.test(s))
   return {intent:singleStep(/尻[も餅]|ひっくり|よろけ/.test(s)?'plop':'collapse'),source:'direct'}
 }
 if(later.test(roleWords(s))&&!aboutDance(s)){
  const end=finishStory(s,prefix=>{
   const m=waltzAction(prefix)
   if(m?.plan==='dance')return m
  })
  if(end)return end
 }
 // A quotation followed by a comma may describe a single invitation.
 // A transition or a separate dance after the offer still makes two acts.
 if(!sequence.test(s)&&/[,、]/.test(s)&&invited.test(s)&&/(?:誘[うい]|片[ひ膝]|ひざま|跪|お手を)/.test(s)){
  const single=waltzAction(s)??heroAction(s)
  if(single?.plan==='kneel'&&!single.role1&&!/(?:して|て|た)[、,].{0,10}(?:踊[るっり]|社交ダンス|ワルツ$)/.test(s))return playScenes([single],inviting)
 }
 const clean=s.replace(/[,、](?=と(?:言|誘わ|声をかけ))/g,'')
 for(const sep of [sequence,/(?:[、,。]|踊って(?=お辞儀|一礼|万歳|手を|拍手|転)|て(?=ワルツ|社交ダンス|ペアダンス))/]){
  const parts=clean.split(sep).map(strip).filter(Boolean)
  if(parts.length>6&&parts.some(v=>ballroom.test(v)))return {error:'一つの演技には6場面まで入れられます。',choices:[]}
  const show=play(parts,s)
  if(show)return show
 }
 if(sequence.test(s))return
 const move=waltzAction(s)
 if(move?.error)return move
 if(move)return playScenes([move],move.plan==='kneel'?inviting:ideas)
}
