import {groundedResponse,motionText,airborneTarget,otherFlight,hasAirborneActor,implicitFlight,interaction,onlooker,propInMotion,propulsion,asObject,airVocabulary} from './air-context.mjs'
import {interpretScene} from './scene-suggestion.mjs'
import {suggestResponse} from './reaction-candidate.mjs'
import {reactionIntent} from './reaction-language.mjs'
import model from './air-model.json' with {type:'json'}
import {motionCues,motionFeatures} from './air-features.mjs'
import {cueRanker} from './packed-scorer.mjs'
import {finishStory} from './air-story.mjs'
import {planSignal,hoverContext,freeFall} from './hover-director.mjs'
import {unsupportedWhile,withoutSignal} from './hover-directives.mjs'
import {airOptions,hasAerial,isAerial,namedAerial} from './air-directives.mjs'
import {routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'
import {resolveBeat} from './imagination.mjs'

// The head was trained against trajectories sampled from exported VRMAs.
// It ranks interpretations. Literal direction, count and timing win.
export const rankAir=cueRanker(model,motionFeatures)
const grounded=/(?:離[さしれ]ず|浮かせず|地面から動[かき]ない)|(?:床|地面|地上|フロア|マット)(?:の上)?で(?:の)?(?:くるっ?と|くるりと|一度|ゆっくり)?(?:前転|後転|転が|回|スピン|ターン)|足を(?:着|つ)けたまま|(?:手|肩|腕|首|腰|足首)(?:だけ)?を?(?:ぐるぐる|くるくる)?回[しす]|(?:腕|手|首|指|腰|肩|片脚)だけ|宙を見|指先(?!.{0,10}(?:拍手|手拍子|手を[た叩]))|指[差さ][しす]|見送|見守|目で追|を(?:たた|畳)んで(?:片[付づ]|しま)|曲名|BGM|写真|画像|イラスト|動画|教えて|翻訳|調べ|方法|発音|歌詞|作り方|検索|意味/i
const unsupported=/(?:地面を離れず|(?:[足床]を?|地面に)つけたまま|(?:手のひら|掌)(?:の上)?に(?!(?:電気|エネルギー|魔力|気|光|力)(?:を|が)(?:ため|貯め|溜め|集め))|(?:飛|跳)ばない|逆さ(?:ま)?にならず|手を(?:つい|着い|つき|着き)|片(?:足|脚)(?:で|だけ)|[左右]の?[足脚](?:だけで|のみで|で(?:踏み切|踏切|着地))|歩きながら|走りながら|前進しながら|側転|逆立ち|倒立|バク転|(?:前|後)転跳び|瞬間移動|水平飛行|[0-9]+(?:[.][0-9]+)?(?:m|メートル|秒)|[三四五六七八九十3-9]段(?:跳び|ジャンプ)|三角跳び|回し蹴り|回転(?:しながら)?キック|キックボード|まわしげり|回しげり|ドロップキック|飛び膝蹴り|二段蹴り|かかと落とし|両足で(?:空中)?キック)/i
const decline=/(?:しない|せず|やめて|禁止|なしで|いらない|不要|しなく|回らな|跳ばな|飛ばな|浮か(?:ばな|ず)|しません|(?:回転|ジャンプ|宙返り|スピン|浮遊)[はをも]?なし)/
const observer=/(?:先輩|友人|友達|親友|仲間|相手|観客|彼女?|他人|知り合い|あの子|みんな|目の前の人|隣の人|その人|選手|先生|子供|子ども)(?:は|が|の(?!みなさん|皆さん|方々|みんな|前で|目の前で|前に立|イメージ|気分|ように|真似|まね|つもり|役で|ふりを)|だけ)|(?:様子|姿|ところ|の|人)を(?:見て|見ながら|眺め|指差|見送)/
// A metaphor may name no technique. Use evidence about what is moving
// and how, instead of firing on substrings like 空 alone (お腹が空いた).
function kickCue(c,s){
 const launch=c.jump||c.air||c.takeoff||c.float
 const drive=c.extend||c.reach||c.shoe&&/タッチ|挨拶|一撃|叩[きく]|盾|ぶつけ|当て[るて]|押[すし]/.test(s)
 return launch&&(c.kick||(c.oneLeg||c.shoe)&&drive||c.performance&&c.shoe&&c.feet)
}
function evidence(text){
 const s=airVocabulary(text)
 const c=motionCues(s)
 if(!c.takeoff&&!c.jump&&!c.air&&/(?:仰向[けい]|あおむけ|寝[た転]|横たわ|うつ[伏ぶ]|寝そべ|ごろごろ|ごろん)/.test(s))return 0
 if(c.limb&&!c.air&&!c.jump&&!c.roll&&!c.takeoff&&!c.invert&&/(?:肩|首|腕|手|腰)(?:だけ)?を.{0,7}(?:上げ|下げ|あげ|さげ|持ち上げ|伸ば|動か)/.test(s))return 0
 if(/キック|飛び蹴り|蹴り出し/.test(s)&&!c.air&&!c.jump&&!c.takeoff&&!c.thrust)return 0
 if(c.watch&&!c.air&&!c.jump&&!c.float&&!c.thrust&&!c.roll&&!c.invert)return 0
 const airborne=c.takeoff||c.jump||c.air
 // Inverting an opinion or a coat is not turning a person upside down.
 if((c.roll||c.invert)&&/(?:衣装|服|靴下|ズボン|シャツ|上着|意見|話|予定|判断|判定|方針|立場|勝負|結果|形勢|状況)(?:が|は|を|の|だけ|も|なら)?.{0,9}(?:裏返|逆転|ひっくり|引っくり)|(?:大逆転|逆転勝|逆転の|逆転負|一発逆転|逆転劇|逆転ホームラン)/.test(s)&&!/(?:天地|上下|アクロバット|逆さ)/.test(s))return 0
 if(/(?:浮かれ|うかれ|飛びの[いく]|飛び退|飛び起き|飛び散る汗|気分が浮|膝だけ|膝を使って.{0,10}リズム)/.test(s)&&!c.air&&!(c.float&&c.drift))return 0
 if(!airborne&&!c.roll&&!c.invert&&!c.elastic&&!c.float&&/(?:しゃがん|膝を上げ|地べた|から立ち上が|足踏み|両足立ち)/.test(s))return 0
 if(/(?:ぴょんぴょん|ピョンピョン).{0,7}ながら/.test(s)||/飛び跳ね[るてた]/.test(s)&&!c.elastic&&!c.repeat&&!c.image&&!c.thrust&&!c.extra&&!c.turn)return 0
 // A propeller can describe an arm and an explosion can describe an
 // emotion. Look for evidence of a full-body takeoff first.
 if(!airborne&&!c.float&&!c.invert){
  if(c.limb&&/(?:手首|腕|肩|首|腰)(?:だけ)?を[^、。]{0,13}(?:回[しす]|まわ[しす]|ぐるぐる|くるくる)/.test(s))return 0
  if(!c.spread&&/(?:気持ち|感情|喜び|うれしさ|嬉しさ|怒り|楽しさ|興奮|不満)(?:が|を|の)?(?:大)?爆発/.test(s))return 0
 }
 if(/(?:避け|よけ|かわ)/.test(s)&&/(?:足[元下首]|ロープ|障害|地面|床|ハードル)/.test(s)&&/(?:(?:体|からだ|腰|両脚|ひざ|膝).{0,8}(?:畳|たたむ|たたん|丸め|縮め|コンパクト)|(?:だんご|団子|球|玉)にな)/.test(s))return 2
 // "A head bows" and "the head is now below the feet" must not share
 // an inversion. Grounded action words have priority over weak imagery.
 if(implicitFlight(s,c))return 2
 if(!airborne&&!c.float&&!c.thrust&&!c.burst&&!c.axis&&(
   c.ground&&!c.elastic&&!c.bounce||c.floor&&c.feet&&!c.elastic&&!c.invert&&!c.extra||
   /崩れ|がくっ|ガク|ふらつ|吸い付|寝返り|振り返|見回す|腹を抱え|ふわふわした気持ち/.test(s)))return 0
 if(c.takeoff&&/最初|上がる瞬間|踏み切りだけ|離陸だけ/.test(s)&&!c.spread&&!c.turn&&!c.float&&!c.extra)return 0
 if(kickCue(c,s))return 2
 const event=airborne&&/(?:泡|気泡|海の[底中]|磁石|反発|吸[いわ]|そのまま|静止|制止|止まる|しゃがんだ|うずくま)/.test(s)||c.back&&airborne&&/転が|ひっくり|逆さ/.test(s)||c.float||c.thrust||c.elastic||c.invert||c.roll||
  c.extra&&(c.rise||c.feet||c.thrust||airborne||/空気の|透明な|見えない/.test(s))||c.burst&&(c.spread||c.surprise||airborne)||c.surprise&&c.spread&&!c.limb||
  c.turn&&(airborne||c.axis)||c.knees&&(c.fold||c.rise||c.avoid||/天井|引力|磁[石力]|吸[いわ]|ハイタッチ|(?:膝|ひざ).{0,5}(?:額|胸|顎|おでこ)/.test(s))||
  c.fold&&c.jump||c.ball&&(c.image||c.repeat)&&c.floor||c.bounce&&(airborne||c.repeat||c.ball||c.image)||
  c.drift&&(c.air||c.rise||/ふよ|フヨ|ぷか|プカ|水中|水の中|羽毛|羽根|綿毛|ふわり/.test(s))
 if(event||/ドリブル|破裂|つむじ風|トルネード|螺旋|旋風/.test(s))return 2
 if(airborne&&(c.axis||c.fold||c.avoid||c.knees||c.turn||c.burst||c.surprise||c.bounce))return 1
 if(c.image&&(c.axis||c.ball||c.avoid||c.turn||c.burst||c.surprise&&c.spread))return 1
 return 0
}
const story=/(?:気分|感じ|みたい|変身|ように|のよう|つもり|たとえ|なりき|ふり|になっ|ごっこ|したら|けど|なのに|演技|のマネ|リアクション|劇|のノリ|まね|風に|雰囲気|っぽく)/
// Read compatible alternatives from the trained motion scores. A close
// score alone is not enough to invent a flip, a kick or a second spin.
function supports(key,c,s){
 switch(key){
 case 'airkick':return kickCue(c,s)
 case 'flip':case 'back':return c.roll||c.invert||c.back&&c.air&&/転が/.test(s)||c.fold&&c.back||/両足が頭|地面が上|足が上/.test(s)
 case 'double':return (c.axis||c.turn)&&c.many
 case 'airspin':return c.axis||c.turn
 case 'tuck':return c.fold||c.knees||c.avoid
 case 'star':return c.burst||c.spread||c.surprise
 case 'levitate':return c.float||c.drift||c.air&&/止ま|静止|止め|滞|そのまま/.test(s)
 case 'boost':return c.thrust||c.extra||c.rise&&c.feet
 case 'rebound':return c.bounce||c.elastic||c.repeat||c.ball
 default:return false
 }
}
function readMotion(key,s,cue){
 const id=key==='double'?'airspin':key==='back'?'flip':key
 const result=airOptions(id,s)
 if(!result.intent)return
 if(key==='back'&&!(cue.front&&!cue.back))result.intent.flip1='back'
 if(key==='double')result.intent.turns1='2'
 return result.intent
}
function alternatives(s,cue,ranked,first,intent){
 // Only a simile with a second physical reading can change the central
 // move. Never reinterpret an explicit side, duration or count.
 if(!story.test(s)||/[左右]|[0-9一二三四五六七八九十](?:回|段|周|度)|長め|長く|短く|着地|手足を|前方|後方|[前後]ろ/.test(s))return []
 const other=ranked.find(x=>x.key!==first.key&&x.score>=.16&&x.score>=first.score-.22&&supports(x.key,cue,s))
 if(!other)return []
 const variant=readMotion(other.key,s,cue)
 if(!variant||intent.plan===variant.plan)return []
 return [variant]
}
function infer(text){
 const s=airVocabulary(text)
 const weight=evidence(text)
 if(grounded.test(s)||!weight)return
 const cue=motionCues(s)
 if(!story.test(s)&&!cue.extra&&!kickCue(cue,s)&&!(cue.bounce&&(cue.repeat||cue.ball||cue.elastic))&&/^(?:その場で)?(?:(?:小さく|大きく|軽く|高く|ゆっくり|低く|低めに|元気に|垂直に|勢いよく|速く|[1-3一二三]回)+)?(?:ジャンプ|跳[ぶねん]|飛[ぶびん]|ぴょん)/.test(s))return
 const ranked=rankAir(s)
 // Directional words like "後ろの人" do not justify an inversion. A
 // direction refines the axis only when the text actually suggests one.
 // Whirling and drifting can be close in score. A visible axis or
 // a vortex supports the former when both are plausible.
 let first=ranked.find(r=>r.key!=='ground')
 if(cue.axis&&cue.turn&&!cue.invert&&!cue.roll&&!cue.fold&&!cue.knees&&!cue.avoid&&!cue.many){
  const spin=ranked.find(r=>r.key==='airspin')
  if(spin.score>=.2&&spin.score+.2>=first.score)first=spin
 }
 if(first.key==='levitate'&&cue.axis&&!cue.float&&/(?:竜巻|つむじ風|旋風|渦巻|うずまき|足元が渦)/.test(s)){
  const spin=ranked.find(r=>r.key==='airspin')
  if(spin.score>=.25&&spin.score+.22>=first.score)first=spin
 }
 if(cue.float&&/磁[石力].{0,10}反発|(?:重さ|質量|体重).{0,3}(?:ゼロ|消え|なく)/.test(s)&&!cue.turn){
  const float=ranked.find(r=>r.key==='levitate')
  if(float.score>.18)first=float
 }
 if((first.key==='flip'||first.key==='back')&&!(supports(first.key,cue,s)||cue.axis||cue.turn))return
 if(first.key==='airkick'&&!kickCue(cue,s))return
 const negative=ranked.find(r=>r.key==='ground')
 // After the subject / activity checks, strong cues can rescue a clear
 // motion match. Short ambiguous phrases still defer to the ground model.
 const definite=weight===2?first.score>=.26&&negative.score<.75:first.score>=.32&&first.score+.24>=negative.score
 const groundScore=negative.score-(model.margin??0)*first.score
 if(first.score<.19||!definite&&groundScore>model.threshold)return
 const intent=readMotion(first.key,s,cue)
 if(!intent)return
 return {intent,source:'suggestion',note:routineText(intent),alternatives:alternatives(s,cue,ranked,first,intent)}
}
const error=message=>({error:message,choices:[]})
const transition=/(?:(?:を)?して(?=(?:指先で拍手|自分で拍手|得意げ|誇らし|胸を張|ドヤ|頭を[掻か]|土下座|地団駄|お辞儀|バンザイ|万歳|会釈|最後に|拍手|手拍子))|→|⇒|してから|てから|でから|(?:した|た|だ|の)(?:直後|あと|後(?!ろ|方|頭|転|宙))(?:で|に)?|からの|それから|そのあと|その後|最後[はにの]|次に|(?<=跳び|ジャンプ|バウンド|宙返り|スピン|飛び|回転|キック|蹴り)後に?|と思ったら|(?<!い|な|る)ところが|けれども?|だけど|けど|なのに|たのに|したら|(?<!当)たら(?!ない|ず)|(?<=ん)だら|た途端に?|着地(?:したら|後に)|続いて|[、,。!]+)/
const plain=(plan,settings={})=>({motion:'routine',plan,...settings})
export {neighbour as simpleBeat,compose as joinScenes}
function neighbour(s,allowGuess){
 const exact=reactionIntent(s)??reactionIntent(s+'て')
 if(exact)return exact
 const wave=/(?:手を?[ふ振][るりっ]|バイバイ|ばいばい|おはよ|やっほ|さよなら|こんにちは|あいさつ|挨拶)/
 const map=[
  ['dogeza',/土下座|平伏/],['lie',/寝転|寝そべ|横になる|仰向け/],
  ['collapse',/崩れ|倒れ[こ込]|力尽き|腰を抜か|へたり|膝から落|失敗|ずっこけ/],['stomp',/地団駄|じだんだ|踏み鳴ら/],
  ['release',/波動|かめは|エネルギー弾|溜めて放/],['wave',wave],['bow',/会釈|お辞儀|おじぎ|ぺこり|ペコリ|(?:一|お)?礼(?:し|を|$)/],
  ['scratch',/頭を[掻か]|照れ|恥ずかし/],['proud',/胸を張|ドヤ|得意げ|キメ顔|決め顔|誇らし/],
  ['sad',/落ち込|しょんぼり|がっかり|うなだれ/],['shock',/驚|びっくり|のけぞ|びくっ/],
  ['cheer',/万歳|バンザイ|ばんざい|大喜び|よろこ/],['wild',/激し.*(?:踊|ダンス)|踊り狂|踊りまく/],
  ['dance',/踊|ダンス/],['jump',/ジャンプ|跳[ぶんね]|ぴょん/],['dip',/屈伸|膝を曲|しゃが[むみんめ]/],['open',/腕を広げ/]
 ]
 const id=map.find(([,re])=>re.test(s))?.[0]
 if(!id){
  if(!allowGuess)return
  const choice=resolveBeat(s)
  return choice?.motion==='routine'&&validateRoutine(choice).length===1?choice:undefined
 }
 const scene=plain(id)
 if(id==='wave'&&/[左右両]/.test(s))scene.hand1=/左/.test(s)?'left':/両/.test(s)?'both':'right'
 if(id==='jump')scene.beats1='1'
 const times=s.match(/([123一二三])(?:回(?!転)|度(?!目))/)
 if(times&&['jump','dance','dip','wild','stomp'].includes(id))scene.beats1=String(Number(times[1])||' 一二三'.indexOf(times[1]))
 if(/ゆっくり|ゆったり|のんびり/.test(s))scene.rate1='slow'
 if(/さっと|素早|すばや|急いで/.test(s))scene.rate1='fast'
 if(/小さく|軽く|控えめ|低く/.test(s))scene.size1='soft'
 if(/大きく|高く|激しく|豪快/.test(s))scene.size1='strong'
 return scene
}

// Each variation changes the action around the main event. Keep every
// explicit beat, its order, the ending and its per-scene settings intact.
const reactions={
 tuck:[['dip','proud'],['shock','scratch']],
 airspin:[['proud','shock'],['dance','bow']],
 levitate:[['tilt','shock'],['dip','proud']],
 airkick:[['dip','proud'],['shock','cheer']],
 boost:[['dip','cheer'],['reach','collapse']],
 star:[['shock','scratch'],['dance','proud']],
 rebound:[['shock','collapse'],['dip','cheer']],
 flip:[['dip','proud'],['shock','scratch']]
}
function compose(rows){
 const intent=plain(rows.map(x=>x.plan).join('-'))
 for(const [i,row] of rows.entries()){
  for(const [k,v] of Object.entries(row))if(k.endsWith('1'))intent[k.slice(0,-1)+(i+1)]=v
 }
 validateRoutine(intent)
 return intent
}
function direct(rows,interpretation,other=[]){
 const intent=compose(rows),note=routineText(intent)
 if(!interpretation||rows.length>=6)return {intent,source:'direct',note}
 const ix=rows.findIndex(r=>isAerial(r.plan))
 if(ix<0)return {intent,source:'suggestion',note}
 const signal=rows[ix].signal1
 const brace=[['shock','proud'],['dip','stagger']]
 const [a,b]=signal?({
  shieldRight:brace,shieldLeft:brace,flap:[['tilt','cheer'],['dip','collapse']],
  pulse:[['dip','proud'],['shock','stagger']],flail:[['tilt','stagger'],['shock','collapse']]
 }[signal]??[['tilt','bow'],['cheer','scratch']]):reactions[rows[ix].plan]
 const variants=[[intent,'そのまま']]
 for(const [before,after] of [a,b]){
  const more=rows.slice()
  if(ix===rows.length-1&&rows.length===1){
   more.push(plain(after))
   more.unshift(plain(before))
  }else if(ix===0){
   more.splice(1,0,plain(after))
  }else more.splice(ix,0,plain(before))
  if(more.some((r,i)=>r.plan===more[i-1]?.plan))continue
  variants.push([compose(more),routineText(plain(rows.length===1||ix===0?after:before))+(rows.length===1?'で締める':'を挟む')])
 }
 if(rows.length===1&&other.length){
  const alt=other[0]
  variants.splice(2,1,[alt,routineText(alt)])
 }
 const takes=variants.map(([intent,label])=>({label,intent,title:routineText(intent),note:routineText(intent)}))
 return {intent,source:'suggestion',note:'空中の演技案　'+note,takes,selected:0,directed:true}
}

// Sequences containing an explicit reaction also work without a jump.
// All beats must be requested and recognized. Never invent an in-between.
function explicitReactions(s){
 // A simple hop followed by a greeting is sequential. "While jumping"
 // and holding the waving arm in midair belong to different parsers.
 const landing=s.match(/^((?:両(?:足|脚)を(?:揃え|そろえ)て)?(?:軽く|小さく|高く|大きく)?)(?:ジャンプ|跳[びん]|とび)(?:し[てた]|で)?[、,。]?(?:地面に|床に)?(?:着[い地]|降り|下り)(?:てから|たら|後|したら|してから)[、,。]?(.*)$/)
 if(landing&&!namedAerial(s)){
  const end=neighbour(landing[2],false)
  if(end&&end.plan!=='jump')return direct([neighbour(landing[1]+'ジャンプ',false),end],false)
 }
 const basic=s.match(/^((?:大きな|小さな|ハイ|低い|高い|かるい|軽い|小さく|高く|低く)?ジャンプ)(?:のあと|したら|したあと|の後|してから)[にで]?[、,]?(.*)$/)
 if(basic&&!namedAerial(s)&&!/(?:と思|はず|つもり|ながら)/.test(s)){
  const end=neighbour(basic[2],false)
  if(end&&!['jump','dip'].includes(end.plan)){
   const lead=neighbour(basic[1].replace('ハイジャンプ','高くジャンプ'),false)
   if(lead?.plan==='jump')return direct([lead,end],false)
  }
 }
 const hop=s.match(/^(.{0,20}?(?:ジャンプして|はねて|跳ねて|跳んで|飛び上がって|跳び上がって))(?:から)?[、,]?(?:次に)?((?:上機嫌で|笑顔で|嬉しそうに|楽しげに|元気に|張り切って)?(?:[左右両]の?)?(?:手|腕)(?:で|を)?(?:[振ふ][るっり]|バイバイ|ばいばい|挨拶|あいさつ).*)$/)
 if(hop&&!namedAerial(hop[1])&&!/(?:見て|相手|友達|彼女?|[人鳥]が|くれ)/.test(s)&&
   /(?:ジャンプ|ぴょん|ピョン|跳[びんね]|飛び上が)/.test(hop[1])){
  const welcome=neighbour(hop[2],false)
  const lead=neighbour(hop[1].replace(/(?:跳び|飛び)上がって|ピョン/g,'ジャンプ'),false)
  if(lead?.plan==='jump'&&welcome?.plan==='wave')return direct([lead,welcome],false)
 }
 if(!/(?:拍手|手を[た叩打]|手拍子|パチパチ|ぱちぱち|よろけ|ふらつ|頭を押さえ|深々と一礼|カーテンコール)/.test(s))return
 const bits=s.replace(/して(?=(?:[123一二三][度回](?:の)?(?:手拍子|拍手)|最後|一礼|胸を張|お辞儀|ジャンプ|拍手|会釈|飛び跳ね|手を振|手拍子))/g,'→')
  .replace(/(?<=ジャンプ|会釈|拍手|手拍子)と(?=(?:会釈|拍手|手拍子|手を|一礼|ジャンプ))/g,'→')
  .split(transition).filter(Boolean)
 if(bits.length<2||bits.length>6||!bits.some(bit=>reactionIntent(bit)||reactionIntent(bit+'て')))return
 const commands=bits.map(bit=>neighbour(bit,false))
 if(!commands.every(Boolean))return
 if(commands.length>3&&!commands.some(r=>['jump','stomp','wild','dogeza','lie','collapse'].includes(r.plan)))return
 return direct(commands,false)
}

function gestures(s){
 return s.replace(/[、。,]?(?:そして|それから)/g,'→')
  .replace(/(?:地面|地上|床)で(?=深[くい](?:お[辞じ]|礼|一礼))/g,'')
  .replace(/深く(?:お)?礼(?:を)?(?:す[るれ]|した|して)?/g,'深く一礼')
  .replace(/(?<=お(?:辞儀|じぎ)|万歳|会釈|土下座|挨拶|拍手)して(?=(?:[大小左右]|ゆっくり|勢いよく|すぐに|両足で)?(?:前宙|バク宙|後方宙返り|前方宙返り|ホバリング|浮遊|二段ジャンプ|空中|飛び蹴り))/g,'→')
  .replace(/((?:[左右両]の?)?手を?[振ふ])(?:って|り返して)(?=(?:軽く|深く|ゆっくり)?(?:会釈|お[辞じ][儀ぎ]|一礼|土下座|ジャンプ|飛び蹴り|空中|前宙|後ろ宙|拍手|万歳|バンザイ))/g,'$1る→')
  .replace(/(?<=地団駄|宙返り|前宙|後宙|浮遊|ホバリング|ジャンプ|ダンス|土下座|踊り|回転|スピン|会釈|一礼|バウンド)と(?=(?:最後の|次の)?(?:土下座|前宙|バク宙|宙返り|浮遊|空中|一礼|お辞儀|会釈|ダンス|地団駄|バンザイ|万歳|ジャンプ|ホバリング|二段ジャンプ))/g,'→')
  .split(transition).filter(Boolean)
}
// When the other person's action is explicit, keep all the performer's
// beats in the reply, even when the first gesture has a strong match.
function replySequence(s){
 const bits=gestures(s)
 if(bits.length<2||bits.length>6||bits.some(bit=>namedAerial(bit)||unsupported.test(bit)||observer.test(bit)))return
 const rows=bits.map(bit=>neighbour(bit,false))
 if(rows.every(Boolean)&&(bits.length<=3||rows.some(r=>['jump','stomp','wild','dogeza','lie','collapse'].includes(r.plan))))return direct(rows,false)
}

export function directAir(text,{literalOnly=false,setupOnly=false}={}){
 if(!text||text.length>80)return
 const s=motionText(text)
  // A conditional success followed by a complete instruction does
  // not call for a second, unsolicited celebration.
  .replace(/[、。,](?:無事に)?(?:成功したら|うまくいったら)(?=(?:胸を張|手を振|ぺこり|会釈|お辞儀|万歳|バンザイ))/g,'→')
  // A sustained pose during a drift describes an airborne leg, not a
  // request for a new tuck jump after touching down.
  .replace(/(漂[いっう]|浮き|浮い[てた]|浮遊|ホバリング)[、。,](?=[左右]の?(?:膝|ひざ|足)を(?:高く|低く)?(?:維持|保[っつ]|キープ|上げたまま))/g,'$1')
 const ground=groundedResponse(s)
 if(ground){
  if(ground.accessory)return error('服や小物だけを動かすことはできません。見上げる、手を振るなど、体の動きを指定できます。')
  const answer=ground.reply
  if(ground.stay&&/(?:手|腕).{0,9}(?:翼|鳥|羽ばた|飛)/.test(answer))
   return direct([plain('flutter')],true)
  if(ground.solo){
   if(/(?:ここで|その場で)?(?:待[つっち]|待機|立ち止ま|見守)/.test(answer))return {intent:{motion:'standing'},source:'direct'}
   if(/(?:首|顔)を(?:左右に|横に)?[振ふ]/.test(answer))
    return direct(['left','right','left'].map(look1=>plain('turn',{look1,rate1:'fast',size1:'soft'})),true)
   if(/しゃが|かがむ/.test(answer))return {intent:{motion:'crouch'},source:'direct'}
   const response=neighbour(answer,false)
   if(response&&!decline.test(answer)&&!blocksMotion(answer)&&response.plan!=='jump')return direct([response],false)
   return {intent:{motion:'standing'},source:'suggestion'}
  }
  if(!answer||blocksMotion(answer)||decline.test(answer))return
  if(/(?:にらみ|睨み)/.test(answer))return direct([plain('tilt',{size1:'soft'}),plain('proud',{size1:'soft'})],true)
  if(/褒め|ほめ|讃え|拍手|お祝い|祝福/.test(answer))return direct([plain('clap',{meet1:'tips',beats1:'2'})],false)
  if(/励ま|応援/.test(answer))return direct([plain('cheer')],false)
  if(/手を[振ふ]|挨拶|バイバイ|ばいばい/.test(answer)){
   const reaction=neighbour(answer,false)
   if(reaction?.plan==='wave')return direct([reaction],false)
  }
  if(/地上から.{0,11}(?:驚|びっくり)/.test(answer))return direct([plain('shock')],false)
  if(/(?:両手|両腕|腕|手)を広げ/.test(answer))return direct([plain('open')],false)
  // Let the regular editor handle a named grounded gesture.
  return
 }
 if(/(?:蝶|鳥|飛行機|飛んで|浮い|宙に|空中).{0,14}?(?:を|の)(?:下から|地上から|目だけで)?目で追/.test(s)&&
    !/(?:さらに|てから|その後|自分も|一緒に|顔を向け|挨拶|手を振)/.test(s))
  return error('視線だけで物を追う動作はまだ作れません。「首をかしげる」「顔を左に向ける」のように、頭の動きを選べます。')
 // A seated observer and an obstacle above a player do not fly.
 if(/(?:下から|地面から|地上から)(?:見[るた上]|眺め|観察)|(?:空中|浮遊|宙に|飛んで).{0,30}を(?:地上|床|地面)で(?:[防守]|かば|受け|止め|ブロック|ガード)|(?:座っ|腰掛け|横になっ|寝転ん|立っ)(?:た|だ)まま(?:手|腕|動か|振|翼|飛|羽ばた|[ま真]ね)/.test(s))return
 // A request for one cautious jump has no second beat to animate.
 if(/^(?:軽く|小さく|高く|ゆっくり|大きく)?(?:ジャンプ|跳んで|飛び跳ねて)(?:して|で|の)?そっと着地$/.test(s))
  return direct([neighbour(s,false)],false)
 // Standard standalone bows already have dedicated depth and pace controls.
 // A curtain call, or a beat inside a longer routine, has its own pose.
 if(/^(?:その場で|礼儀正しく|丁寧に|ゆっくりと?|速く|すばやく|深く|深めに|軽く|浅く|大きく|小さく|深々と)*(?:お(?:辞儀|じぎ)|一礼)(?:する|して|します|してください|をして)?$/.test(s))return
 // A requested replacement invalidates only its left side.
 const instead=s.match(/^(.+?)(?:の代わりに|のかわりに|に代えて|よりも?(?=.+(?:方|ほう)が)|じゃなくて|ではなく|[はを]?やめ(?:て|とく|ておく)|[はを]?抜きで)[、,]?(.+)$/)
 if(instead&&namedAerial(instead[1])&&!blocksMotion(instead[2])){
  const current=directAir(instead[2],{literalOnly,setupOnly})
  if(current)return current
  const cmd=neighbour(instead[2],false)
  if(cmd&&!decline.test(instead[2])&&!unsupported.test(instead[2]))return direct([cmd],false)
  return error('代わりに演じたい動作を教えてください。')
 }
 if(/(?:役|主役|立場|視点)(?:は|が|を)(?:観客|見物|見ている|見る[側人])|(?:人|選手|友達|仲間|キャラ)を(?:応援|見守|見学)|(?:石|玉|球|ロボット|風船|人形|おもちゃ|ぬいぐるみ|物|花びら)(?:が|は).{0,25}を(?:追[いっ]|探[すし]|見|眺め)/.test(s))return
 // A round of applause can be the cue for the next gesture. Keep
 // recipient vs. performer separate even without a first-person pronoun.
 const applause=s.match(/^(.{0,20}?)(?:手拍子|拍手|歓声|喝采)(?:を?(?:もら[いっ]|貰[いっ]|聞きながら|聞いて|受け|浴び|返され|贈られ|送られ|され|しに来てくれた)|に包まれ)(?:て|た)?(?:あと|後|ので|から|うちに)?(?:[、,。])?(?:私|僕|俺|自分)?(?:は|も)?(.+)$/)
 if(applause&&!namedAerial(s)&&!transition.test(applause[1])&&!/(?:飛び|ジャンプ|走|踊|緊張|手を振|土下座)/.test(applause[1])&&
    !blocksMotion(s)&&!decline.test(s)&&!unsupported.test(s)&&!transition.test(applause[2])&&!observer.test(applause[2])){
  const reply=neighbour(applause[2],false)
  if(reply)return direct([reply],false)
 }
 // Distinguish 'my friend flips and I react' from 'I flip and my
 // friends react'. Never give the spectator the other person's stunt.
 // In a phrase such as "in front of friends", the friends are the
 // location, not the people doing the stunt. Only take over the response
 // if the scene actually names another subject.
 const focus=s.match(/(?:自分も|私も|こちらも|こっち[はもが]|僕も|ぼくも|わたしも|俺も|私は|わたしは|僕[はが]|ぼく[はが]|私だけ|自分は|自分だけ|こちらは|俺は|私が)(.+)$/)
 if(focus&&focus.index>0){
  const before=s.slice(0,focus.index)
  // A new grammatical subject after punctuation can mark a perspective
  // change even if the first performer is not in a list of common nouns.
  const differentSubject=/^(?!私|自分|俺|僕|こちら|こっち)[^、,。]{1,15}(?:が|は).{0,22}(?:浮かん|浮い|飛ん|跳ん|宙返り|ジャンプ|ホバリング|キック|浮遊|滞空).{0,10}(?:。|[たるだいでてす][、,])$/.test(before)
  const reacting=differentSubject||/(?:手拍子|拍手).{0,7}(?:もら|され|くれ|送ら|贈ら|貰)/.test(before)||observer.test(before)||onlooker(before)||
    /(?:船|ロケット|飛行機|機体|宇宙船|魔法使い|ロボット|機械|戦士|ドローン|敵|友だち|味方)(?:は|が).{0,30}(?:撃|放|挨拶|振|近づ|突っ込|飛|現れ)/.test(before)||/(?:人|彼女?|友達|先輩|先生|相手|選手|誰か|様子|ボール|ロボット|ドローン|飛行機|宙返り|回転|ジャンプ|キック|子).*(?:追|見|眺|応援|隣|近く)|(?:人|友達|友人|先生|仲間|相手|選手|先輩|子)[にへ]$/.test(before)
  if(reacting&&!blocksMotion(s)&&!decline.test(s)){
   const part=focus[1].replace(/^[、,。]/,'')
   const series=replySequence(part)
   if(series)return series
   const response=reactionIntent(part)??(!literalOnly&&!namedAerial(part)?suggestResponse(part)?.intent:undefined)
   if(response)return direct([response],false)
   if(namedAerial(part))return directAir(part,{literalOnly,setupOnly})
   // A turn can refer back to the jump just described.
   if(namedAerial(before)==='airspin'&&/回転|回り|まわり|スピン/.test(part))
    return airOptions('airspin',part)
   if(differentSubject||hoverContext(before)||namedAerial(before)||evidence(before)||/跳[んぶね]|はね[るた]|ジャンプ|アクロバット|回転|スピン|眺める役/.test(before)){
    const command=neighbour(part,false)
    if(command)return direct([command],false)
    return namedAerial(before)?error('演じる人の動きだけを指定してください。'):undefined
   }
  }
 }
 // The viewpoint can be the spectators' even with no first-person
 // pronoun. Parse their response before the stunt on the stage.
 const spectator=s.match(/^(.*?)(?:の|姿|人|様子)?を(?:見上げ|見守|見てい|眺め|見|応援す)る(?:側|観客|自分|人)(?:の|は|が|として)(.*)$/)
 if(spectator&&namedAerial(spectator[1])&&!decline.test(s)&&!blocksMotion(s)){
  const response=neighbour(spectator[2],false)
  if(response)return direct([response],false)
  return
 }
 // A reaction to somebody else's flying gesture stays on the ground.
 if(otherFlight(s)&&!decline.test(s)&&!blocksMotion(s)&&!/(?:教えて|翻訳|画像|動画|記事|写真|撮影|保存|何ですか)/.test(s)){
  const parts=s.split(/(?:くれ[たて]|された|呼ばれ(?:て)?|驚いて|ので|たら|を受けて|てきて|きたから)/)
  const answer=parts.at(-1)
  const response=neighbour(answer,false)
  if(parts.length>1){
   if(/(?:[左右両](?:の)?手で)?(?:手を)?[振ふ]り[返かえ]/.test(answer)&&/手を[振ふ]|挨拶/.test(s)){
    const hand1=/左/.test(answer)?'left':/両/.test(answer)?'both':'right'
    return direct([plain('wave',{hand1})],false)
   }
   if(/固ま|かたま|呆然|呆気|ぽかん/.test(answer))return direct([plain('shock')],false)
   if(/嬉し|うれし|大喜び|喜[ぶんび]/.test(answer))return direct([plain('cheer')],false)
   if(response?.plan==='wave')return direct([response],false)
  }
  if(response?.plan==='bow'&&/(?:照れ|恥ずかし)/.test(answer))return direct([plain('scratch'),response],false)
  if(response&&!isAerial(response.plan)&&!['jump','wave','release'].includes(response.plan))return direct([response],false)
  if(/(?:ギョッ|仰天|驚|おどろ|びっくり|のけぞ|ひる[むん])/i.test(s))return direct([plain('shock')],false)
  if(/(?:焦|慌て|あたふた|うろた|おろおろ|パニック)/.test(s))return direct([plain('shock'),plain('stagger')],false)
  if(/手を[振ふ]|合図|声をかけ|挨拶/.test(s))return direct([plain('tilt'),plain('wave')],false)
  return
 }
 // Objects in the sky can be the recipients of a greeting.
 const recipient=s.match(/(?:ufo|飛行機|船|鳥|風船|ドローン|ロボット|友達|友人|相手|人|仲間|子)(?:に|へ)(?:向かって)?(.+)$/i)
 if(recipient&&!hasAirborneActor(s.slice(0,recipient.index))&&!(namedAerial(s.slice(0,recipient.index))&&transition.test(s.slice(0,recipient.index)))&&!decline.test(s)&&!blocksMotion(s)&&/(?:空中|空|宙|浮|回転|ホバ|飛[んぶ]|ジャンプ)/.test(s.slice(0,recipient.index))){
  const series=replySequence(recipient[1])
  if(series)return series
  const command=neighbour(recipient[1],false)
  if(command&&!namedAerial(recipient[1])&&command.plan!=='jump')return direct([command],false)
 }
 // Resolve the actor of a reaction before extracting a technique from
 // the thing being watched. Only use an explicit, supported response.
 if(!decline.test(s)&&!blocksMotion(s)){
  const single=reactionIntent(s)
  if(single)return direct([single],false)
 }
 // If hands reach towards a performer, the trick belongs to that
 // performer. The action to animate is the gesture after the particle.
 const target=s.match(/^(.+?)(?:する|した|したばかりの|している|してる|中の)([^、。]{1,10}?)(?:の(?:方|ほう))?(?:へ|に)(?:向かって)?(.+)$/)
 if(target&&namedAerial(target[1])&&!/^(?:ら|い|あと|後)|ず$/.test(target[2])&&/(?:手|腕|指|両手|声)(?:だけ)?を(?:伸ば|のば|向け|振|ふる|かけ|貸|差し|さし)|指[差さ]す/.test(target[3])&&!/(?:ため|とき|ついで|瞬間|前|あと|後|たび|自分|私|僕|つもり|よう|みたい|気分|真似|役で|風|なりき|音|調子)/.test(target[2])){
  const response=neighbour(target[3],false)
  return response&&!decline.test(s)&&!blocksMotion(s)?direct([response],false):undefined
 }
 // Looking down after one's own leap is different from watching
 // another performer or an inanimate object move.
 const lookingAround=/(?:足[下元]|真下|眼下|上空|手元|辺り|辺りの様子|風景|周り|まわり|景色|遠く|天井|地面|客席|会場|左右|仲間|みんな|方向|方|ほう|下|上)$/
 const watch=s.match(/^(.+?)(?:様子|姿|の|ところ|人)?を(?:見届け|見つめ|見詰め|見上げ|見下ろし|眺め|見守[りっ]|見|見送[りっ])(?:てから|てる|ている|ながら|て|た)[、,。]?(?:自分は|僕は|私は|私が)?(.+)$/)
 // 「跳んだ人を見て手を振る」 and 「跳んだ私を見た人と目が合う」
 // put the performer on different sides of the gaze.
 const witnessed=watch&&/^(?:い?た|る)?.{0,10}(?:先輩|先生|人|彼女?|友[人達]|推し|観客|客|後輩|仲間|ファン)と(?:視線|目)(?:が|を)/.test(watch[2])
 const applauded=watch&&/^(?:い?た|る)?.{0,8}(?:観客|お客|仲間|先生|ファン|友[達人]|観衆|先輩|みんな)(?:たち)?(?:が|は|から).{0,14}(?:拍手|歓声|手を叩|声援|喝采)/.test(watch[2])
 if((witnessed||applauded)&&!literalOnly&&!setupOnly&&!observer.test(watch[1])&&!decline.test(s)&&!blocksMotion(s)&&!unsupported.test(s)){
  const result=finishStory(watch[1]+'→'+watch[2],part=>{
   const cmd=directAir(part,{setupOnly:true})?.intent
   return hasAerial(cmd?.plan)?cmd:undefined
  })
  if(result)return result
 }
 if(watch&&!/^(?:自分|私|僕|俺|わたし|ぼく)の/.test(watch[1])&&!lookingAround.test(watch[1])&&(namedAerial(watch[1])||evidence(watch[1])||/ジャンプ|跳[ぶんね]|飛び跳|ダンス|踊[るりっ]/.test(watch[1]))&&!/頭[部]?で|背中で|空を|天井を/.test(watch[1])){
  if(!blocksMotion(s)&&!decline.test(s)){
   const series=replySequence(watch[2])
   if(series)return series
   const response=neighbour(watch[2],false)
   if(response&&!namedAerial(watch[2])&&response.plan!=='jump')return direct([response],false)
  }
  return
 }
 if(!decline.test(s)&&!blocksMotion(s)&&!observer.test(s)){
  const hand=interaction(s)
  if(hand){
   const gesture=direct([plain('reach',{hand1:hand})],false)
   return {...gesture,note:gesture.note+'。対象物や指先の動きは含みません。'}
  }
 }
 if(airborneTarget(s))return
 if(propInMotion(s)){
  if(/目(?:だけ|のみ)で/.test(s))return error('目だけの追従には対応していません。顔を向けるか、首をかしげることができます。')
  const subject=s.match(/(?:ように|みたいに|合わせて|につられて)(.{2,})$/)
  if(subject&&/(?:音|ビート|ドラム|リズム|歌|手拍子)/.test(s)&&!decline.test(s)&&!blocksMotion(s)){
   const response=reactionIntent(subject[1])??neighbour(subject[1],false)
   if(response&&!isAerial(response.plan)&&response.plan!=='jump')return direct([response],false)
  }
  const reaction=!literalOnly&&!blocksMotion(s)&&!decline.test(s)&&suggestResponse(s)
  return reaction||undefined
 }
 if(/(?:風車|独楽|コマ|ドローン|乗り物|おもちゃ|鳥|雲|気球|ロケット|風船|飛行機|人形|ボール|物体)を.{0,9}(?:見|眺め|目で追|撮る|撮影)/.test(s))return
 const passing=/(?:空中|宙|上空|浮遊|ホバリング|滞空|無重力).{0,15}(?:ボール|玉|球)を両手で(?:パス|送り出|押し返)/.test(s)
 if(!passing&&!propulsion(s)&&!asObject(s)&&/(?:(?:雲|鳥|気球|風船|(?<!段|ダン)ボール|飛行機|コイン|ドローン|ホログラム|星)(?:が|は)(?!自分|ぼく|私|.{0,5}(?:頭|額|おでこ)(?:を|に))|筋斗雲|雲乗り|雲(?:の上)?(?:に|を|で)乗|(?:ボール|玉|球)を.{0,9}(?:バウンド|投げ|弾ま)|(?:ボール|玉|球)を(?:キャッチ|受け|つか|手で)|(?:ボール|(?<!地)球|風船|人形|ぬいぐるみ|物)を.{0,12}(?:させる|させて|片手で|投げ|回して|両手で)|ボール運び|つかんで|(?:箱|ボール|荷物|大玉)を持ち上げ|雲の上.*(?:踏ん張|転ば|立つ))/.test(s))return
 if(/(?:[三四五六七八九十]|[3-9]|\d\d+)段(?:階)?(?:で|の)?(?:飛び|跳び|ジャンプ|跳躍)|トリプルジャンプ/.test(s))
  return error('一度の踏み切りで跳べるのは二段までです。着地を挟む場合は「3回ジャンプ」と指定できます。')
 const named=namedAerial(s)
 // Airborne hand work is often the only evidence for the base motion.
 // Consider it before the general scene interpreter, and in each part of
 // a sequence. Do not lose the second beat to an early "wave" match.
 const possibleHover=hoverContext(s)
 const layer=possibleHover?planSignal(s,named,literalOnly):undefined
 const orderedHover=(!named||named==='airspin')&&possibleHover&&transition.test(s)&&gestures(s).some(part=>planSignal(part,namedAerial(part),literalOnly))
 const hover=layer||orderedHover
 if(named&&/(?:仲間|友達|友人|相手|家族|先輩|人|選手|子|彼女?)に.{0,18}(?:して|やって|見せて)(?:もら|貰|いただ)/.test(s)&&!blocksMotion(s)&&!decline.test(s)){
  const rest=s.split(/(?:もら|貰|いただ)(?:い|き|った|いた|って|いて)(?:から|ので|[、。])?/).at(-1)
  if(rest&&rest!==s){
   const response=replySequence(rest)
   if(response)return response
   const command=neighbour(rest,false)
   if(command&&!namedAerial(rest))return direct([command],false)
  }
  return direct([plain('tilt'),plain('shock')],false)
 }
 // A known, whole grounded motif or a simultaneous body request should
 // keep its original adjustable representation.
 if(!named&&!possibleHover&&!literalOnly&&!setupOnly&&!decline.test(s)&&!blocksMotion(s)&&
   /(?:頭|額|おでこ|脳天|頭上)/.test(s)&&/(?:命中|衝撃|ぶつ|直撃|ヒット|痛|ゴ[ツチンッ])/.test(s)){
  const impact=suggestResponse(s)
  if(impact?.intent.plan==='bonk')return impact
 }
 if(!named&&/(?:椅子|いす|イス|ソファ|ベンチ|床)(?:に|で)(?:座[るりっ]|腰[掛か]け)|仰向け|寝転[がん]/.test(s)&&/膝|ひざ|両[脚足]|もも/.test(s)&&!/(?:空中|ジャンプ|跳[びぶん]|飛[ぶびん]|浮[かき遊]|ふり|振りをする)/.test(s))return
 if(!named&&!hover&&interpretScene(s))return
 // Only split a story once. The setup still goes through the same
 // parsing and controls as an isolated technique, including constraints.
 // Panic can be expressed in the arms throughout the hover. Protect
 // that layer while allowing a later landing or punchline to be read.
 const panicDuring=layer?.value==='flail'&&/(?:慌て|パニック|動転|あたふた|もが[きく]|バタバタ|ジタバタ)/.test(s)&&
   !/(?:着[地陸氷]|降り|尻[も餅]|しりもち|落ちて|倒れ|転[ぶびん倒]|激突|頭を打|おでこ|目が回|ぐらぐら|ふらつ|酔|その後|続いて|終[わえ]|最後|観客|友達|歓声|手拍子|拍手|笑われ|恥|誰も|見られ|オチ|結末)/.test(s)
 const inFlight=panicDuring||layer?.value==='flail'&&freeFall(s)||layer?.value==='flail'&&/(?:上空|雲(?:より上|の上)|高い所|空の上|空中|宙)で|(?:足元|眼下|下界).{0,10}(?:みたい|遠く|小さく)|(?:尽き|切れ|こけ|落ち)そう/.test(s)&&!/(?:回転|スピン|ジャンプ)/.test(s)&&
   /(?:怖|こわ|ビビ|びび|焦|パニック|あたふた|取り乱|もが|慌)/.test(s)&&!/(?:着地|落ちた|その後|歓声|拍手|誰|客席|最後|倒れ|オチ|仲間|友達)/.test(s)
 if(!setupOnly&&!inFlight&&!literalOnly&&!decline.test(s)&&!blocksMotion(s)&&!unsupported.test(s)&&
    (named||hover||possibleHover||/ジャンプ|跳[んぶ]|飛び跳ね/.test(s)||evidence(s))){
  const result=finishStory(s,part=>{
   if(observer.test(part)||grounded.test(part))return
   // Before a spectator's reaction, a continuing wave belongs to the
   // hover. Preserve a separate landing or a later command.
   const setup=part.replace(/浮遊して(?=(?:[左右両]の?)?手を[振ふ][っりる]$)/,'浮遊中に')
   const row=directAir(setup,{setupOnly:true})
   if(row?.intent&&hasAerial(row.intent.plan))return row.intent
   if(row||namedAerial(part)||!/(?:ジャンプ|飛び跳ね|跳ん)/.test(part))return
   const action=neighbour(part,false)
   if(action?.plan==='jump'&&!/(?:回転|スピン|飛行|[4-9]回|[四五六七八九十]回)/.test(part))return action
  })
  if(result)return result
 }
 // A concurrent upper-body gesture is a layer, not a later beat. Resolve
 // the actor and the ending first. Preserve an explicit sequence.
 if(layer&&!observer.test(s)&&!unsupported.test(s)&&
    !grounded.test(s.replace(/(?:お?見送[りるっ]|(?:右|左|片)手だけ|(?:手|腕)だけ(?=で(?:空を)?飛))/g,''))){
  const instruction=layer.value===null?withoutSignal(s):s
  if(!blocksMotion(instruction)&&!decline.test(instruction)){
   const part=airOptions('levitate',s,undefined,layer)
   if(!part.intent)return part
   return direct([part.intent],layer.guess||story.test(s)&&s.length>8)
  }
 }
 if(!named&&!blocksMotion(s)&&!decline.test(s)&&/ジャンプ.*着地[。、,].*ジャンプ/.test(s)){
  const two=s.split(/着地[。、,]+/)
  if(two.length===2){
   const jumps=two.map(t=>neighbour(t,false))
   if(jumps.every(row=>row?.plan==='jump')&&!unsupported.test(s)){
    if(/同じ/.test(two[1]))for(const k of ['size1','rate1'])if(jumps[0][k])jumps[1][k]??=jumps[0][k]
    return direct(jumps,false)
   }
  }
 }
 if(!named&&!orderedHover&&!setupOnly&&!literalOnly&&!observer.test(s)&&!blocksMotion(s)&&!decline.test(s)&&!unsupported.test(s)){
  const result=explicitReactions(s)
  if(result)return result
  const response=suggestResponse(s)
  if(response)return response
 }
 if(!named&&!orderedHover&&(!evidence(s)||/ゆらゆら/.test(s)&&!/[空宙]|浮[いき遊]/.test(s)||/上下に(?:弾|はず|揺)|腕を上げた|横揺れ|左右に揺|バランスを|(?:指|肩|手首|腰).{0,4}回[しす]|(?:ように|みたいに)[、,]?(?:手を振|踊)/.test(s)))return
 if(grounded.test(s)||decline.test(s)||blocksMotion(s)||unsupported.test(s)){
  if(named)return error('その場で両足から踏み切る動作に対応しています。技と前後の仕草を分けて指定してください。')
  return
 }
 if(observer.test(s))return
 if(named&&!orderedHover&&(named==='levitate'?unsupportedWhile.test(s):/(?:振り|踊り|拍手し|走り|パンチし|横揺れし|円を描き|お辞儀し)ながら|ながら.{0,6}(?:手を振|踊|拍手|お辞儀)/.test(s)))
  return error('空中の技は全身を使います。「手を振ってから宙返り」のように順番を指定できます。')
 const choose=part=>{
  const id=namedAerial(part)
  const signal=planSignal(part,id,literalOnly)
  if(signal){
   const result=airOptions('levitate',part,undefined,signal)
   if(signal.guess&&result.intent)result.source='suggestion'
   return result
  }
  return id?airOptions(id,part):!literalOnly?infer(part):undefined
 }
 // A tuck can be the preparation of the inversion, separated by a
 // comma. Only collapse these cues within one uninterrupted flight.
 if(named==='flip'&&/(?:膝|ひざ|腿|足|脚).{0,7}(?:抱え|たた[みん]|畳[みん]|引きつけ)/.test(s)&&
    /(?:後頭部|背中|頭から|頭を前|縦に)/.test(s)&&!/(?:着地|してから|→|⇒|その[後あ]|次に|てから|最後|(?:宙返り|前宙|後宙|タックジャンプ).+[、,])/.test(s))return airOptions('flip',s)
 // A lift followed by a second impulse, or a turn during ascent, is
 // one aerial episode. An explicit landing or a new named trick splits it.
 if((named==='boost'||named==='airspin')&&!/着地|降りた|地上|次に|→|⇒|お辞儀|手を振|ダンス|地団駄|礼|拍手|万歳|最後|バンザイ/.test(s)){
  const single=named==='boost'?
   /(?:ジャンプ|跳ん|飛ん|離陸|踏み切|上がっ|上昇し).{0,25}(?:空|宙|浮[いか]|頂点).{0,22}(?:追加|さらに|もっと|もう[一1]|再び)|(?:空中|上空|宙|頂点).{0,16}(?:噴射|加速|爆発|破裂|点火|反発|推進).{0,6}(?:再び|さらに|もう[一1]).{0,8}(?:上|高|跳|飛)/.test(s):
   /(?:ジャンプ|跳ね|跳ん|飛ん|飛び上が).{0,12}(?:竜巻|渦|風|つむじ|トルネード|旋風).{0,12}(?:くる|クル|回転|ぐる|回[るり])/.test(s)
  if(single){
   const scene=airOptions(named,s)
   if(scene.intent)return direct([scene.intent],true)
  }
 }
 // A short adverb separated by a comma belongs to the same action.
 // Repeated sound symbolism can describe decaying bounces with no
 // explicit verb. A drift can be the entire action after losing gravity.
 if(!literalOnly&&!named&&/(?:(?:ぽ[むんよ]|ポ[ムンヨ]|ボ[ヨン]|ぼ[んよ])[っッーんン、,]*){2,}(?:と|する|して|に)?$/.test(s)&&motionCues(s).elastic&&!/→|⇒|その後|最後|てから/.test(s)){
  const full=choose(s)
  if(full?.intent?.plan==='rebound')return direct([full.intent],true)
 }
 if(!literalOnly&&!named&&/引力|重力|無重|重さ/.test(s)&&/ふわふわ|ふわり|ぷかぷか|漂う/.test(s)&&!/(?:手を振|失敗|最後|会釈|回転|お辞儀)/.test(s)){
  const full=choose(s)
  if(full?.intent?.plan==='levitate')return direct([full.intent],true)
 }
 const simpleDescription=named&&/[、,]/.test(s)&&!/(?:→|⇒|からの|てから|(?:した|た|だ|の)(?:あと|後)|したら|次に|最後|それから|後で|続いて|着地後)/.test(s)
 if(simpleDescription){
  const bits=s.split(/[、,]+/).filter(Boolean)
  const rows=bits.map(namedAerial).filter(Boolean)
  if(!rows.length&&named==='tuck'&&bits.some(r=>/膝|ひざ|脚/.test(r)))return airOptions(named,s)
  if(rows.length===1&&bits.every(bit=>namedAerial(bit)||!/(?:踊|ダンス|礼|振|座|落ち|立っ|宙返|崩れ|胸を張|バイバイ|腰を抜か|へたり|頭を[掻か]|照れ|ドヤ|万歳|バンザイ|手をふる|拍手|手拍子|しょんぼり|地団駄|ガッツポーズ)/.test(bit)))return airOptions(named,s)
 }
 // と joins two actions only when it sits between independent
 // action names. Keep body pairs like 腕と足 and similes intact.
 const orderedText=s
  .replace(/((?:[左右](?:に|へ)?|[左右]回りで)?[1-2一二](?:周|回転))[、。](?=(?:高く)?(?:跳び|飛び|ジャンプ))/, '$1')
  .replace(/(?:跳び|飛び)上がって着地したら/g,'ジャンプ→')
  .replace(/[、,。]?(?:降りたら|着地して)(?=(?:[、,。]?(?:地団駄|深く|大きく|手を|両手で|拍手|土下座|会釈|万歳|ダンス|寝転|最後に)))/g,'→').replace(/(?:[、,。]?着地してから|[、,。]?着地した後に?)/g,'→')
 const parts=gestures((named||possibleHover)?orderedText.replace(/[、。,]?(?:(?:地上に|床に)?降りてから|(?:地上|床|地面)に戻って(?:から)?)/g,'→'):orderedText)
 // A preparatory squat already exists in the tuck itself. Explicit
 // sequences, numbered dips and a later action remain separate beats.
 if(parts.length===2&&named==='tuck'&&/^(?:一旦|いったん|軽く|深く)?しゃがん$/.test(parts[0])&&
    !/→|⇒/.test(s)&&namedAerial(parts[1])==='tuck')return airOptions('tuck',s)
 const ordered=/→|⇒|たら|てから|からの|最後[はに]|次に|その後|のあと|続いて|もう一(?:度|回)/.test(s)
 const rows=[]
 let inferred=false
 if(parts.length>=2){
  for(const part of parts){
   const one=choose(part)
   if(one?.error)return one
   let row=one?.intent
   if(one?.source==='suggestion')inferred=true
   if(!row)row=neighbour(part,ordered&&!/(?:頭|後頭部|背中|おでこ).{0,10}(?:天井|空|地面)を見/.test(part))
   rows.push(row)
  }
  if(rows.every(Boolean)&&rows.some(row=>isAerial(row.plan))){
   // A mood or simile separated by punctuation may describe the
   // very same action. An explicit arrow still asks for repetition.
   if(inferred&&!ordered&&rows.every(row=>row.plan===rows[0].plan)){
    const combined=choose(s)
    if(combined?.intent?.plan===rows[0].plan)return direct([combined.intent],true)
   }
   if(rows.length>6)return error('空中の技を含む演技は6場面まで指定できます。')
   return direct(rows,inferred)
  }
  if(named&&/→|てから|た後|最後[には]|次に|からの|それから|のあと/.test(s)&&rows.some(r=>!r))
   return error('つなげられない場面があります。「会釈→二段ジャンプ→お辞儀」のように動きを区切ってください。')
 }
 const one=choose(s)
 if(!one?.intent)return one
 return direct([one.intent],one.source==='suggestion'||story.test(s)&&s.length>8,one.alternatives)
}
