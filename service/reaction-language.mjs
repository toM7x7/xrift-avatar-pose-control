import {reactionMoves} from '../src/authoring/reactions.mjs'
import {routineText} from '../src/authoring/routine.mjs'

// A standalone reaction also works without an aerial setup.
export const hasReaction=plan=>!!plan?.split('-').some(r=>reactionMoves.includes(r))
// The performer's hands and the audience are different subjects.
// Keep actor, count, tempo and amplitude independent.
// Normalize case particles and small variations, keeping the verb
// frame anchored so applause by other people stays in the outcome model.
const clapNoun=/(?:拍手|手を(?:[123一二三][回度])?[叩た打]|手拍子|ぱちぱち|パチパチ|ぱちん|パチン|パンッ)/
function modifiers(text){
 return text.replace(/([左右両])の(手|足)/g,'$1$2')
  .replace(/軽めの|軽めに/g,'軽く')
  .replace(/(?:ゆったり|のんびり|ゆっくり)(?:と)?/g,'ゆっくり')
  .replace(/(?:普通の|普通に|その場で|そのまま|嬉しそうに|うれしそうに|楽しそうに|よろこんで|喜んで)/g,'')
  .replace(/(?:しぐさ|仕草|動作|動き)(?:を)?(?:作って|ください|お願いします)?$/,'')
}
export function selfClap(s){
 if(!clapNoun.test(s))return
 // An indirect object can precede the command. A topic or speaker,
 // however, changes who claps. Never strip it from the earlier action.
 // Explicitly sending applause to a listener is the performer's action.
 s=s.replace(/^(?:お客(?:さん|様)?|観客(?:席)?|客席|ファン|仲間|みんな|友達|友だち|家族|友人|先生|先輩|後輩)(?:たち)?(?:の(?:方|ほう))?[へに](?:向けて|向かって)?(?=(?:指先で|大きな|小さな|盛大な|[123一二三][拍回度])?(?:拍手|手拍子))/,'')
 const target=s.match(/^(.*?(?:仲間|友達|友人|先輩|後輩|選手|みんな|皆|[相役]手|人|子|先生|演者|舞台|作品|演奏|プレー|演技|シュート|活躍|蹴り|宙返り|姿))(?:たち)?(?:へ|に)(?:向けて|向かって)?[、,]?(.+)$/)
 if(target&&!/(?:が(?!んば)|は|から|片手|だけ|拍手|手拍子|して|自分の|[左右]手|[0-9一二三][回度]|→|⇒|最後|てから|[。、])/.test(target[1])&&
    /(?:拍手|手拍子|手を).*(?:返(?:す|して|したい)|[贈送](?:る|っ[たて]|りたい)|する|しよう|して(?:あげる)?|したい|たたく|叩く)$/.test(target[2]))s=target[2]
 // Match a volume or rhythm instruction only on an explicit hand clap.
 // A long sequence of applause observed in the audience is not a count.
 s=modifiers(s).replace(/指の先/g,'指先')
  .replace(/^.{0,16}?(?:を起こさない|に聞こえない|に響かない|を驚かせない|音を立てない)ように?[、,]?(?=指先|手のひら|拍手|手を|静かに|そっと)/,'静かに')
  .replace(/^(?:遠く|後ろ|後方|最後列|一番奥|奥)(?:の人)?(?:まで|に)(?:も)?(?:届く|響く|聞こえる)ように?[、,]?/,'大きく')
  .replace(/([一二三123])拍(?!手|子)/g,'$1回')
  .replace(/(?<!ぱち|パチ)(?:ぱち|パチ){3}(?:っ|ッ)?と?(手を|拍手|手拍子|$)/,(_,noun)=>'三回'+(noun||'拍手'))
  .replace(/^そっと/,'静かに')
 const tips=/(?:長袖|長い袖|袖)(?:が|を)(?:ぶつか|重な|かぶ|当た|干渉し|引っかか)(?:ら)?ないように?|(?:長袖|袖が長い|袖の長い服|長い袖)(?:向け|用)?(?:に|で)|指先(?:だけ)?(?:を合わせて|で)/
 const palms=/(?:両)?(?:掌|手のひら|手の平)(?:を合わせて|で)/
 if(tips.test(s)&&palms.test(s))return
 const word=s.replace(/して(?:締め|しめ|終え|終わっ)(?:て|る|よう|たい|た)?$/,'して')
  .replace(tips,'').replace(tips,'').replace(palms,'')
  .replace('両手を','手を').replace(/([一二三123][回度])の(?=拍手|手拍子)/,'$1')
  .replace(/(?:ぱちぱち|パチパチ)(?:っ|ッ)?(?:と)?(?=手を|叩|たた|打|拍手)/,'')
  .replace(/([一二三123]回)連続で?/,'$1')
  .replace(/(?:ください|お願い(?:します)?|ほしい|くれる|してみて|ね$)$/,'')
 const match=word.match(/^((?:(?:両手|自分|自分自身)で|私[がは]|[僕俺]は|胸の前で|小さく|大きく|盛大に|ゆっくり|軽く|速く|勢いよく|強く|素早く|すばやく|控えめに|静かに|大きな|小さな|軽い|盛大な|小刻みに|力強く|元気に|高速で|かわいく|短く|[、,])*)(?:([一二三123])[回度](?:だけ)?)?(拍手|手拍子|手を|ぱちぱち|パチパチ|ぱちん|パチン|パンッ)(?:を)?(?:([一二三123])[回度](?:だけ)?)?(する|し|して|した|しよう|したい|してあげる|[贈送](?:る|っ[たて]|りたい)|返(?:す|して|したい)|叩く|叩いて|たたく|たたいて|打つ|打って)?$/)
 if(!match)return
 const [,tone,first,verb,last,end]=match
 if(first&&last||verb==='手を'&&!/^(?:叩|たた|打)/.test(end))return
 const intent={motion:'routine',plan:'clap'}
 if(tips.test(s))intent.meet1='tips'
 if(palms.test(s))intent.meet1='palm'
 const number=first??last
 if(number)intent.beats1=String(Number(number)||' 一二三'.indexOf(number))
 const slow=tone.includes('ゆっくり'),fast=/速|素早|すばや/.test(tone)
 const quiet=/小さ|控え|静か|軽/.test(tone),loud=/大き|強|盛大|勢い|元気に/.test(tone)
 if(quiet&&loud||slow&&fast)return
 if(quiet||loud)intent.size1=loud?'strong':'soft'
 if(slow||fast)intent.rate1=fast?'fast':'slow'
 return intent
}
export function reactionIntent(s){
 const clap=selfClap(s)
 if(clap)return clap
 const words=modifiers(s)
  .replace(/^(?:目眩|めまい|立ちくらみ|眩暈)で(?=ふら|よろ)/,'')
  .replace(/^(?:ステージ|舞台|舞台上|劇場|ステージ上|観客の前)で(?=カーテンコール|深|丁寧)/,'')
  .replace(/^(?:(?:演奏|歌|発表|出番|ステージ|コンサート|発表会|舞台|講演|スピーチ|発言|自己紹介|試合|挨拶|撮影|仕事|披露|ライブ|司会)(?:が|を)(?:終えた|終わった|済んだ|終えて|終わって|終える)(?:あと|後|ので|ところで|際に)?)[、,]?/,'')
  .replace(/^(?:よろっ|ふらっ|よろよろ|ふらふら)と?/,'')
  .replace(/(?:お願い(?:します)?|ください|ほしい|を作って|の(?:動き|ポーズ)|してみて)$/,'')
 const match=words.match(/^(?:そっと|やさしく|ゆっくり|すばやく|素早く|速く|小さく|大きく|強く|浅く|軽く|低く|左[にへ]|右[にへ]|[左右]手で|左から|右から|勢いよく|ふらふらと|よろよろと)*(.*)$/)
 const core=match?.[1]??''
 let plan
 if(/^(?:(?:左右に|ふらっと|酔っ払って)?(?:よろけ(?:る|て|た)|ふらつ(?:く|いて|いた))|千鳥足のふらつき|目が(?:回る|まわる|回った)|立ちくらみ|めまい|目眩)$/.test(core))plan='stagger'
 if(/^(?:[頭額]|おでこ|あたま)(?:を(?:ぶつけ(?:て|た|る)|打っ(?:て|た)|押さえ(?:て|る)|抱えた|さする|ゴツン|ごつん)|に手を(?:当て|やっ)て)(?:痛がる|かがむ|かがんで|痛そうにする)?$/.test(core))plan='bonk'
 if(/^(?:深々と|深く|舞台で|舞台の|カーテンコールで|丁寧に深く)(?:お[辞じ][儀ぎ]|一礼)(?:する|して)?$|^(?:(?:舞台|ステージ)(?:の上)?で)?(?:カーテンコール|最敬礼(?:を?(?:して|する))?)$/.test(core))plan='curtain'
 if(!plan)return
 const intent={motion:'routine',plan}
 if(/ゆっくり/.test(words))intent.rate1='slow'
 if(/速く|素早く|すばやく/.test(words))intent.rate1='fast'
 if(/深|大きく|強く|勢いよく/.test(words))intent.size1='strong'
 if(/小さく|そっと|やさしく|軽く|浅く/.test(words))intent.size1='soft'
 if(plan==='stagger'&&/^[左右](?:から|へ|に)/.test(words))intent.look1=words[0]==='右'?'right':'left'
 if(plan==='bonk'&&/[左右]手/.test(words))intent.hand1=words.includes('左手')?'left':'right'
 return intent
}
export function changeReaction(s,current){
 if(!reactionMoves.includes(current.plan))return
 if(current.plan==='clap'){
  const mode=s.match(/^(?:(?:手|拍手|合わせ方|手の合わせ方)(?:は|を))?(長袖向け|長袖用|指先|手のひら|手の平|掌)(?:で|に|だけ|を合わせて|にして|に変更|に変えて)?$/)
  if(mode){
   const intent={...current,meet1:/長袖|指先/.test(mode[1])?'tips':'palm'}
   return {intent,editing:true,note:routineText(intent)}
  }
 }
 // An edit changes the current beat. Do not swallow a replacement
 // request such as "左手で大きく手を振って" as a change of hand.
 if(!/^(?:もっと|もう少し|だけ|このまま|は|反対|逆|左|右|側|から|の手|手|に|で|を|へ|向き|方向|浅く|軽く|小さく|深く|大きく|大げさ|強く|ゆっくり|ゆったり|速く|すばやく|素早く|変えて|して|してほしい|してください|お願い)+$/.test(s))return
 if(/右/.test(s)&&/左/.test(s)||/浅く|小さく|軽く/.test(s)&&/大きく|深く|強く/.test(s)||
    /ゆっくり|ゆったり/.test(s)&&/速く|すばやく|素早く/.test(s))return
 const intent={...current}
 if(current.plan==='stagger'&&/左|右|反対|逆/.test(s)&&!/手/.test(s))
  intent.look1=/逆|反対/.test(s)?current.look1==='left'?'right':'left':s.includes('左')?'left':'right'
 if(current.plan==='bonk'&&/左手|右手|反対|逆/.test(s))
  intent.hand1=/逆|反対/.test(s)?current.hand1==='left'?'right':'left':s.includes('左')?'left':'right'
 if(/浅く|軽く|小さく/.test(s))intent.size1='soft'
 if(/深く|大きく|大げさ|強く/.test(s))intent.size1='strong'
 if(/ゆっくり|ゆったり/.test(s))intent.rate1='slow'
 if(/速く|すばやく|素早く/.test(s))intent.rate1='fast'
 if(Object.keys(intent).some(k=>intent[k]!==current[k]))return {intent,editing:true,note:routineText(intent)}
}
