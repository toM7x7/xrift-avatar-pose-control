import {consultation} from './consultation.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'
import {musicWords,instrument,podium,foreign} from './music-features.mjs'
import {musical,musicAction,talking,refusing,spectator} from './music-language.mjs'
import {waltzAction} from './waltz-language.mjs'
import {directWaltz} from './waltz-director.mjs'
import {heroAction} from './hero-language.mjs'
import {simpleBeat} from './air-director.mjs'
import {playScenes,step} from './play-scenes.mjs'
import {finishStory} from './air-story.mjs'
import {skyAction} from './sky-language.mjs'
import {jetAction} from './jet-language.mjs'
import {namedAerial,airOptions} from './air-directives.mjs'
import {characterIntent} from './character-language.mjs'

const ideas={
 violin:[['一礼してから演奏し、照れ笑い','bow','scratch'],['客席に手を振り、最後に胸を張る','wave','proud'],['静かに入り、両手を上げて大喜び','nod','cheer']],
 conduct:[['うなずいて振り始め、深く一礼','nod','bow'],['会場に手を振り、堂々と締める','wave','proud'],['肩の力を抜いてから振り、照れ笑い','bow','scratch']]
}
const accident={...ideas,violin:[
 ['音を出す前は自信満々、失敗して頭をかく','proud','scratch'],
 ['丁寧に一礼したのに、最後はその場に崩れる','bow','collapse'],
 ['手を振って登場し、客席に謝る','wave','bow']
]}
const separate=/[→⇒]|(?:[いたっんだし]た|た|だ|の)(?:あと|後(?!ろ))(?:[にで])?|[てで]から|その後|それから|続いて|次に|からの/
const split=/[、,。]|[てで](?=お辞儀|一礼|バイオリン|ピチカート|演奏|指揮者に|踊[るっ]|おじぎ|万歳|手を[振ふ]|土下座)/
const later=/たら|だら|たのに|思った|見られ|ふと|気[づ付]|電池|歓声|観客|喝采|拍手|誰も|いない|静ま|滑っ|失敗|間違|反応|知らない|けれど|けど|すると|終[わえ]|はずが|すぎて|うちに|[一1]人|会場|盛り上が|熱狂|音が|ブラボー|達成|受賞|優勝|[大入]賞|自分|自画自賛|誰にも|照れ|急に|空っぽ|客席|称賛|どよめき|[大爆]笑|赤面|体力|ヘトヘト|疲れ/
const mishap=/失敗|しくじ|ミス|故障|事故|やらか|ドジ|弦.{0,8}(?:切れ|切っ|ちぎ|飛[んぶ]|破断|逃げ)|断弦|弓が|壊れ|ぷつ|プツ|(?:弦|糸|一本|1本).{0,8}(?:ぱちん|ぷちん|パチン|プチン|プッツン)/
const music=r=>r?.plan==='violin'||r?.plan==='conduct'
const show=rows=>playScenes(rows,rows.find(music)?.role1==='snap'?accident:ideas)
const modifier=/^(?:[一二三四五六七八九十1-9]|[34]\/4|テンポ|[左右]手|小さ|大き|優雅|振り|ゆっくり|ゆったり|軽快|速く|急い|控え|ワルツ|円舞曲|最後の|静か|そっと|激しく|最後まで|短く|長く|強く|主役|[一1]曲)/
const stageAction=/踊[っる]|演奏|弾[いく]|奏で|[跳飛][んぶ]|ジャンプ|ダンス|一礼|お辞儀|拍手|挨拶|手を振|回転|ひざま|万歳|土下座|プロポーズ|[膝ひ]をつ/
const strip=s=>s.replace(/^[、,。「」!・]+|[、,。「」!・]+$/g,'').replace(/^(?:続けて|そのまま|次に|最後に|私[がは]|自分[がは]|僕[がは]|俺[がは])/,'')
function other(s){
 if(/拍手|手を[た叩]|手拍子/.test(s)&&!/(?:浴び|もら|くれ|返っ|湧|沸|包ま|届|起[こき])/.test(s))return step('clap')
 if(/お[辞じ][儀ぎ]|会釈|一礼/.test(s))return step('bow')
 if(!/撃たれ|当たり|受け|浴び|来た|よけ|かわ/.test(s)&&/ビーム|[光波]線|魔法|レーザー|気功波|衝撃波/.test(s)){
  const pulse=consultation(s)?.intent
  if(pulse?.plan==='release')return pulse
  if(/ビーム|気功波|衝撃波|レーザー/.test(s))return {motion:'routine',plan:'release',...(/左/.test(s)&&{hand1:'left'})}
 }
 const id=namedAerial(s)
 return waltzAction(s)??heroAction(s)??skyAction(s)?.intent??jetAction(s)?.intent??characterIntent(s)??
  (id?airOptions(id,s).intent:simpleBeat(s))
}
// A role seen on stage may only be the addressee. Keep the actor's
// own reaction and do not sneak the other person's part into a take.
function audience(s){
 if(!spectator.test(s)&&!refusing.test(s)&&!/(?:欲しい|ほしくて|届かず|もらえず|買って|買うため|になりたく|に合わせて|から目を|人に|友人へ|彼に|彼女に)/.test(s)&&!/(?:指揮者|奏者|バイオリニスト|バイオリン|マエストロ).{0,9}(?:に[はも]?|へ|が来た|から)(?=.{0,9}(?:お辞儀|一礼|手を振|拍手))/.test(s))return
 const act=s.match(/(?:[左右両]の?)?手を[ふ振]|拍手|手拍子|お[辞じ][儀ぎ]|会釈|一礼|万歳|土下座|笑顔で手を振|踊[るりっ]|ダンス|ジャンプ/)
 if(!act||blocksMotion(s.slice(act.index)))return
 if(/(?:もら|くれ|てほしい人|している人|する人|禁止|せず|しない|しなく|やめて)/.test(s.slice(act.index+act[0].length)))return
 const p=act.index
 // The performer supplies the music. The dancer still owns the full
 // waltz, including role, tempo and the alternate interpretations.
 if(/踊|ダンス/.test(act[0])&&/円舞|ワルツ/.test(s)){
  const phrase=s.replace(/^.*に合わせて/,'').replace(/(?:バイオリニスト|指揮者|マエストロ|奏者)と/,'相手と')
  const pair=directWaltz(phrase)??directWaltz('ワルツ'+s.slice(p))
  if(pair)return pair
 }
 const r=other(s.slice(p))
 if(r?.plan)return {intent:r,source:'direct'}
}

export function directMusic(text){
 const s=strip(musicWords(text))
 if(!s||s.length>80||!musical(s))return
 const context=instrument.test(s)||podium.test(s)||/ピチカート|トレモロ|運弓/.test(s)
 if(!separate.test(s)&&/空に浮|宙に浮|ふわふわ浮|[空宙]中で|ホバリング/.test(s)&&
   !instrument.test(s)&&!/演奏|合奏|弾[いく]|タクト|振[るっ]|指揮(?:して|する|を)/.test(s))return
 if(context&&talking.test(s))return {error:'演奏する人か、聴いている人の動きを入力してください。',choices:[]}
 if(blocksMotion(s)||foreign.test(s)||/(?:友人|仲間|あの子|相手|奏者|踊っている人|観客)を(?:指差|指さ|応援|撮影)/.test(s))return
 const consequence=/(?:拍手|歓声|手拍子|喝采|声援)(?:が|を|は|の|も|に)?.{0,9}(?:浴び|もら|貰|聞こ|届|返っ|起[こき]|湧|沸|鳴|嵐|包ま|降|殺到|響|ない|なかっ)|自分(?:自身)?[にを]|誰も|観客|ステージの下|客席|熱狂|静寂|ブラボー|拍手がした|拍手がする|喝采|物音/.test(s)
 if(later.test(s)&&!mishap.test(s)&&(!separate.test(s)||consequence&&!/[→⇒]/.test(s))){
  // The note after a performance can be about the audience, or the
  // performer. Leave explicit clap counts and a second command alone.
  const passage=s.replace(/弾きすぎて/,'弾いているうちに')
   .replace(/終わると|[いしっ]て(?=自分のために|自分自身|我ながら|自画自賛)/,'を終えると')
   .replace(/(?:[物もの]+音|音|声)(?:ひとつ|一つ|すら|さえ|も)しない/,'音がない')
   .replace(/(?:目|視線|目線)(?:が|は).{0,8}(?:向かない|来ない|こない|合わない)/,'無反応')
   .replace(/(鳴[らっ]|聞こえ|響い)?(?:拍手|手拍子)がした$/,'拍手が響いた')
   .replace(/自分(?:のために|に|へ)拍手(?:を(?:贈|送)[るっり])?$/,'自分に拍手')
   .replace(/(コンクール|大会)(?=で?(?:優勝|入賞|大賞))/,'の競技会で')
   .replace(/(?:した|[いしで]て|って|きって)(?=自分[にをで]|自ら|(?:盛大な|大きな)?(?:拍手|喝采|歓声))/,'を終えると')
   .replace(/(?:終え[たて]|終わって)(?=自分[にで])/, 'を終えると')
   .replace(/(?:自分で|自ら)(?:自分[にを])?拍手(?!を?[1-9一二三])/, '自分に拍手')
   .replace(/(?<=観客|全員|お客さん|客席|みんな)(?:[がはも])大喜び/, 'が喜んでくれた')
   .replace(/(?:一人|ひとり|1人)もいません/,'誰もいなかった')
  const end=finishStory(passage,prefix=>{
   // Do not turn a listener, host or spectator into a musician.
   if(/弾く(?:のを|人)|指揮する人|友人が|知人が|友達が|を[聞聴](?!かせ)|が演奏|に[向も]|の姿|[にへ]向か/.test(prefix))return
   if(separate.test(prefix))return
   const play=musicAction(prefix)
   if(music(play))return play
  })
  if(end)return end
 }
 const entry=s.split(separate,1)[0]
 if(!separate.test(s)||/(?:指揮者|マエストロ|バイオリニスト|奏者)と|に合わせて/.test(entry)&&/ワルツ|円舞/.test(entry)&&/踊|ダンス/.test(entry)){
  const response=audience(s)
  if(response&&(!separate.test(s)||response.intent?.plan?.split('-').includes('dance')))return response
  if(!separate.test(s)&&refusing.test(s)&&context)return {error:'演奏を外しました。代わりにしたい動きを教えてください。',choices:[]}
 }
 if(mishap.test(s)&&/(?:からの|最後に)(?!.*(?:バイオリン|フィドル|指揮|ピチカート|運弓|マエストロ))/.test(s)&&!/[→⇒]|土下座|拍手|ジャンプ|お辞儀|一礼/.test(s)){
  const same=musicAction(s)
  if(same?.plan==='violin'&&same.role1==='snap')return show([same])
 }
 for(const separator of [separate,split]){
  const parts=s.split(separator).map(strip).filter(Boolean)
  if(parts.length<2)continue
  if(parts.length>6&&context&&separator===separate)return {error:'一度の演技は6場面までです。',choices:[]}
  if(parts.length>6)continue
  if(separator===split&&parts.some(v=>modifier.test(v)&&!stageAction.test(v)&&!musical(v)))continue
  const players=parts.map(musicAction)
  if(!players.some(music))continue
  // A comma often just separates a tempo, an instrument or a role
  // from its modifiers. Only join complete actions.
  const rows=parts.map((part,i)=>players[i]??(!musical(part)?other(part):null))
  const invalid=rows.find(row=>row?.error)
  if(invalid)return invalid
  if(rows.some(row=>!row?.plan))continue
  if(separator===split&&rows.every(music))continue
  return show(rows)
 }
 if(separate.test(s))return
 const play=musicAction(s)
 if(play?.error)return play
 if(play)return show([play])
}
