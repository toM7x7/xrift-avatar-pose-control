// The movements a sentence names outright, in the order they are written, with the settings said about each.
// This does not guess moods. It only answers "what did the person actually write down for the actor to do?", so
// that a longer interpretation can be checked against it.
import {adjustmentFields} from './controls.mjs'
import {movements,certain} from './movement-words.mjs'
// A likeness, a wish that it had not happened, or a plan that is not carried out names no movement.
const unreal=/^(?:[^、。]{0,4}のかな|(?:つ)?か?ず(?!っ)|る?気[^、。]{0,6}(?:ない|ありま)|[ぶるすくつむうぐ]?(?:準備|用意)|ボタン|機能|モード|設定|スイッチ|まで(?:は|も)?[^、。]{0,4}(?:ず|ない|なく))|^[^、。!→]{0,3}(?:ない(?!と)|なかった|せ?ずに|ません|なくて|禁止|抜き|なし|無し|以外|はずだっ|みたい[なにで]|っぽ[いく]|のよう[なに]|ようなイメ|ほど|くらい|ぐらい|に失敗|し損|そこね|(?:け|し|れ|り)?かけ[たてる]|そうにな|そうだっ|る?つもり|(?:る|た)?(?:ふり|フリ)(?:だけ)?で|(?:に|の)?お?誘|を?(?:パス|省[いくけ]|飛ばし)|(?:の)?(?:マーク|ロゴ|シール|ポスター|柄)|[ろお]?うと|の(?:練習|仕方|やり方|写真|動画|衣装|曲|先生|教室|大会|話)|用の|には)/
const manner=/^(?:そうに|げに|つつ|ながら|気味|の(?!で|に)|な(?=気|感|様|よ|ジ|ダ))/
const person='(?:[あこそ]いつ|味方|仲間|小学生|(?:大切な|好きな|隣の|周りの)?人|友[だ達]ち?|友人|親友|フレンド|相方|相手(?:役|チーム|選手)?|敵|ボス|ライバル|(?:と|隣)なりの?(?:人|子|席)|隣の(?:人|子|席)?|彼[女氏]?|先生|先輩|後輩|上司|同僚|部下|弟|妹|[兄姉](?:ちゃん|さん)?|お?[母父](?:さん|ちゃん)?|ママ|パパ|(?:うち|あ|こ|そ)の子|[いな]子|幼なじみ|助手|相棒|コーチ|孫|イルカ|名人|皆さん|客席|君|きみ|あなた|そっち|そちら|向こう|子ども?(?:たち)?|子供(?:たち)?|赤ちゃん|みんな|観客|お?客(?:さん)?|推し|センター|選手|誰か|だれか|あの人|知らない人|[ねネ]コ|ねこ|猫|犬|いぬ|鳥|妻|夫|嫁|旦那|娘|息子)'
const subject=new RegExp(person+'(?:全員|たち|さん)?[がは](?!いる|いて|いない|[^、。]{0,6}来|き[たて])','g')
const holder=new RegExp('^(?:て(?:い)?る)?(?:'+person+'|子)(?:たち|さん)?(?:を|に|へ|から|が|の|と)|^[^、。]{0,7}?(?:た|る|てる|んでる|い)(?:'+person+'|人|やつ|奴|子)(?:全員|たち|さん)?(?:を|に|へ|から|が|の|と)|^[^、。]{0,7}(?:た|る)の(?:を|が|に(?!合))[^、。]{0,6}(?:見|み[てる]|聞|気づ|びっくり|つられ|心配|応援|待)')
// "Clap before you jump" is written in the wrong order on purpose. Leave those to the readers that know it.
const reversed=/(?:する|る|ぶ|く|す|つ|う|ん)(?:前に|より先に|より前に|まえに)|(?:前に|先に)(?:まず|一度)|に先立ち/
const given=/^[^、。]{0,3}[てで]くれ(?:な(?!い(?:$|か|で|です)?[?？]|いか)|ず|ませ(?!んか))|^を(?:見|み[てる]|聞|眺)|^[^、。]{0,3}(?:[てで]くれ(?:た|て|る(?:人|の|から|と|か))|て?ほしい(?:とき|時|人|くらい|ぐらい|ほど)|てもら|でもら|られ|されて|された)|^を?(?:ください|下さい|ちょうだい)/
// "The acrobat who did a handstand": a verb that only describes a noun is not a request, unless the noun is a time.
const relative=/^し?たり[^、。]*する[^、。はが]{1,8}(?:を|に|へ)|^[^、。!?]{0,4}?(?:た|だ|る|く|う|す|ぶ|ぐ|む|つ|てくれた)(?!僕|私|俺|自分|わたし|ぼく|おれ|後|あと|時|とき|瞬間|拍子|前|まま|よう|ため|途端|勢い|反動|感じ|つもり|直後|気分|こと|ところ|所|流れ|状態|ふり|フリ|方|ほう|の(?!は)|ん|と|か|な|ら|り|け|が|し|も|だ|よ|ね|わ|っ|み|ほど|くらい|ぐらい|だけ|まで|くせ)[^、。!?はがもで]{1,9}?(?:を|に|へ|が|の(?!で|に))(?!なっ|なる|し)|^(?:て(?:い)?る|た|る|ぶ|く)のは/
const theirs=new RegExp(person+'の$|(?:見せ(?:てくれ)?た|てくれた|披露した|決めた|きめた)$')
// "Everybody clap": the particle is often left out.
const people=/(?:みんな|皆|皆さん|みなさん)$/
const mine=/(?:僕|私|俺|ぼく|わたし|おれ|自分)の[^、。]{1,12}$/
// "A pose where a child claps": the child is the part to play.
const part=/(?:ポーズ|モーション|動き|演技|シーン|真似|まね)(?:を|で|に|が|[。!]|$)/
// A noun such as "jump" or "a dunk" is something to do only where a verb could stand: "the origin of skipping ropes",
// "take off the spikes" and "a flag that says dunk" name no movement.
const noun=/(?:[ァ-ヴー]{2,}|拍手|手拍子|はくしゅ|お?辞儀|おじぎ|一礼|会釈|倒立|逆立ち|さか立ち|さかだち|とうりつ|屈伸|土下座|どげざ|平謝り|宙返り|バク宙|[前後]宙|縄[跳飛]び|縄とび|なわとび|大縄|万歳|ばんざい|回転ジャンプ|蹴り|げり)$/
const doing=/^(?:[、。!?→…・♪～]|$|で(?:謝|あやま|お?詫び)|(?:を)?[0-9一二三四五六七八九十]+(?:回|度|発|連続)|(?:を|と)?(?:[^、。でに]{0,6}?)(?:し(?:て|た|ま|ろ|よ|つ|な|、|$)|する|やっ|やる|やろ|やり|お願|おねが|見せ|みせ|披露|決め|きめ|キメ|頼|よろ|くださ|下さ|ちょうだ|打[ちっつ]|放[っつ]|送|贈|返|撃|出[しすせ]|張|叩|くり?返|続け|締|しめ|終|フィニッシュ|挨拶|応え|こたえ|ほめ|褒め|祝|迎え)|からの|の?(?:後|あと)|も|と(?:、|[一-龥ァ-ヴ])|だけ|のみ|や)/
// "Do A and do B" keeps its actor. After "when", "because" or "but" someone else may take over.
const onward=/^(?:$|[^、。!?]{0,3}?(?:て|で)(?!る|い[るた]|た|も)|[^、。!?]{0,4}?(?:後|あと)|[^、。!?はがを]{0,4}?[、。!→⇒・]|[^、。]{0,3}?[てで]?も[^、。]{0,10}?(?:な|ず)|[^、。!?]{0,6}?(?:ながら|つつ|けど|けれど|ので|から))/
// Without a new subject Japanese keeps the same actor, also after "because" and "but".
const handover=/(?<!終わっ|おわっ|済ん|すん|着い|降り|なっ)[ただ]ら|のに|ところ|とき|時に|思|[^、。]中[に、で]/
const befalls=new Set(['fall','stagger','bump','lie'])
const chains=(a,b,text)=>{const s=text.slice(a.end-(/[てで]$/.test(a.word)?1:0),b.at);return handover.test(s)?befalls.has(b.tag):onward.test(s)}
const turnOver=/[、。!?…→⇒\n]|(?:(?:とき|時)(?:に|は)|てきて|(?:て(?:い)?る|た)のを|から|ので|けど|横で|隣で|そばで|のを(?:見て|み)|てるのに)/g
const plain=s=>s.normalize('NFKC').replace(/([ぁ-ん一-龥])[ー〜~]+(?=[ぁ-ん])/g,'$1')
 .replace(/\p{Extended_Pictographic}+/gu,'、').replace(/[\s　]+|\.{2,}/g,'、').replace(/[〜~ー]+(?=$|[、。!])/g,'').replace(/[wｗ]+$/,'')
const kanji=s=>{const d=c=>'一二三四五六七八九'.indexOf(c)+1,[a,b]=s.split('十');return b===undefined?d(s.at(-1)):(a?d(a):1)*10+(b?d(b):0)}
const cues={
 hand:s=>/左(?:手|腕)/.test(s)?'left':/右(?:手|腕)/.test(s)?'right':/両(?:手|腕)/.test(s)?'both':null,
 foot:s=>/左(?:足|脚|膝|ひざ)/.test(s)?'left':/右(?:足|脚|膝|ひざ)/.test(s)?'right':null,
 size:s=>/(?:ほんの)?(?:少し|ちょっと|ちょい|わずか)(?:だけ)?(?:$|[^、。]{0,3}(?:浮|跳|飛|と[んび]|揺|ジャンプ))|(?:低|ひく)[くい]|浅[くいめ]|小さ[くな]|控えめ|軽く|ちょこん|ちいさく/.test(s)?'soft':/(?<!背が|手を|腕を)(?:高|たか)[くい]|大き[くな]|めいっぱい|特大|全力|力いっぱい|深[くい]|深々/.test(s)?'strong':null,
 rate:s=>/ゆっくり|のろのろ|スロー|じわ[じっ]|徐々に|のんびり/.test(s)?'slow':/速[くい]|はや[くい](?!も)|素早く|すばやく|早く(?!も)|急いで|サッと|さっと|高速|超速|爆速|猛スピード|全速|一瞬で(?!止)|キビキビ/.test(s)?'fast':null,
 hold:s=>/(?:長[くめ]|しばらく|ずっと|数秒|[3-9]秒)/.test(s)?'long':/一瞬(?:だけ)?(?:止|静止|固|フリ|浮)/.test(s)?'short':null,
 turn:s=>/左(?:回|まわ|に[1一]?(?:回|周|くる))/.test(s)?'left':/右(?:回|まわ|に[1一]?(?:回|周|くる))/.test(s)?'right':null,
 count:s=>{const m=s.match(/([0-9]{1,4}|[一二三四五六七八九十]{1,3})(?:回|度|発|拍|歩|連続|連発)(?!目|し(?!て)|も|転)/);return m?Number(m[1])||kanji(m[1]):null}
}
const limb={hand:/手|腕|^[左右]$/,foot:/足|膝/},airborne=/^(?:高く|低く)$/
/** Turn the words around one movement into the settings that movement has. */
export function settle(step,words){
 const out={...step},fields=adjustmentFields(out),find=k=>fields.find(f=>f.key===k+'1'),has=(f,v)=>f?.options.some(o=>o.value===v)
 // Saying the usual setting out loud changes nothing.
 const usual=(f,v)=>f?.defaultValue===v
 for(const [k,read] of Object.entries(cues)){
  const v=read(words);if(v===null||k==='count')continue
  if(k==='hand'||k==='foot'){const f=['hand','swing'].map(find).find(f=>f&&f.options.some(o=>limb[k].test(o.label)));if(has(f,v)&&!usual(f,v)&&!out[f.key])out[f.key]=v}
  // "Wave big" is about the arm; only high and low are about a jump.
  else if(k==='size'&&find(k)?.options.some(o=>airborne.test(o.label))&&!/高|低|たか[くい]|ひく[くい]|特大|少し|ちょっと|わずか|ちょこん/.test(words))continue
  else if(k==='turn'){const f=find('spin'),g=find('look');if(has(f,v+'1'))out[f.key]??=v+'1';else if(has(g,v)&&/回/.test(g.options[0].label))out[g.key]??=v}
  else{const f=find(k);if(has(f,v))out[f.key]??=v}
 }
 return out
}
// Ten squats are more than one scene can hold, so repeat the scene.
function repeat(step,words){
 const n=cues.count(words);if(!n)return [step]
 const f=adjustmentFields(step).find(f=>f.key==='beats1'),most=f?Math.max(...f.options.map(o=>+o.value)):1,least=f?Math.min(...f.options.map(o=>+o.value)):1
 // Three scenes is what a plain routine holds. Do as many as fit and say so.
 const rows=[];for(let left=n;left>0&&rows.length<3;left-=most)rows.push(f?{...step,beats1:String(Math.max(least,Math.min(most,left)))}:{...step})
 return rows
}
/** {steps:[{tag,at,rows}], others:[tag], text}: steps belong to the actor, others to someone else in the sentence. */
export function spokenActs(input,words=movements){
 const text=plain(input),hits=[]
 for(const a of words)for(const m of text.matchAll(a.re))hits.push({a,at:m.index,end:m.index+m[0].length,word:m[0]})
 hits.sort((x,y)=>x.at-y.at||y.end-x.end)
 const kept=[];for(const h of hits)if(!kept.some(k=>h.at<k.end&&h.end>k.at))kept.push(h)
 const breaks=[...text.matchAll(turnOver)].map(m=>m.index+m[0].length),owners=part.test(text)?[]:[...text.matchAll(subject)].map(m=>m.index)
 const steps=[],others=[]
 kept.forEach((h,i)=>{
  // The match may already have swallowed the verb ending that tells what follows.
  const rest=text.slice(h.end),whole=h.word.slice(-1).replace(/[^たぶくうるすむだ]/,'')+rest,before=text.slice(0,h.at),from=Math.max(0,...breaks.filter(b=>b<=h.at)),until=Math.min(text.length,...breaks.filter(b=>b>=h.end))
  // "Landed on what somebody left": that somebody belongs to the thing, not to the landing.
  const owned=o=>/(?:た|る)(?!後|前|時|瞬間|途端|拍子)[一-龥ァ-ヴー]{1,6}(?:に|を|で|から)/.test(text.slice(o,h.at))
  if(owners.some(o=>o>=from&&o<h.at&&!owned(o))||theirs.test(before)||people.test(before)||holder.test(rest)||holder.test(whole)||given.test(rest)||/^[^、。]{0,2}てくれる/.test(rest)&&mine.test(before)){others.push(h.a.tag);return}
  // Passive: somebody else holds the camera.
  if(/[らわかさたばまが]$/.test(h.word)&&/^れ[てたるな]/.test(rest)||/^[らわかさたばまが]れ[てたるな]/.test(rest)){others.push(h.a.tag);return}
  // "The balloon floats": what a thing does in the air is not the actor's part.
  if(['float','fly','sway','freeze','spin','swim','jump','fall','stagger'].includes(h.a.tag)&&/(?:が|は)(?:[^、。!?はが]{0,4}[にをでとり])?$/.test(before)&&!/(?:体|からだ|身体|私|僕|俺|わたし|ぼく|おれ|自分|アバター|足|脚|手|腕|腰|頭|髪|膝|ひざ|気持ち|心|尻尾|しっぽ)(?:が|は)(?:[^、。!?はが]{0,4}[にをでとり])?$/.test(before)){others.push(h.a.tag);return}
  if(h.a.tag==='shoot'&&/蹴|サッカー|キック|足で/.test(text))return
  if(relative.test(rest)||relative.test(whole))return
  if(h.a.tag!=='proud'&&noun.test(h.word)&&!doing.test(rest))return
  // Shaking a hand that hurts is no greeting, and jumping aside is one movement.
  if(h.a.tag==='greet'&&/(?:痛|しびれ|熱)[^、。]{0,6}$/.test(before)||h.a.tag==='jump'&&/^で(?:かわ|よけ|避け)/.test(rest))return
  if(unreal.test(rest))return
  if(manner.test(rest)&&['joy','sad','proud','shy','surprise','angry','worry'].includes(h.a.tag))return
  if(/(?:飛んで|とんで)$/.test(before)&&h.a.tag==='jump')return
  // What follows a verb belongs to the next one, except for a short tail such as "five times".
  const tail=kept[i+1]?rest.match(/^[^、。]{0,6}?(?:て|で|たら|た|、|。|$)/)?.[0].length??0:text.length
  const around=text.slice(Math.max(from,kept[i-1]?.end??0),Math.min(until,h.end+tail,kept[i+1]?.at??text.length)),extra=h.a.set?.(around)??{},{plan=h.a.plan,...set}=extra
  const step=settle({motion:'routine',plan,...set},around)
  const asked=cues.count(kept.length===1?text:around)
  steps.push({asked,word:h.word,tag:h.a.tag,at:h.at,end:h.end,words:around,rows:repeat(step,kept.length===1?text:around)})
 })
 // "Plops down and lies down" is one movement said twice.
 const once=steps.filter((s,i)=>i===0||steps[i-1].tag!==s.tag||s.rows.length>1||/もう一|また|→/.test(text.slice(steps[i-1].end,s.at)))
 return {steps:reversed.test(text)?[]:once,others,text,named:kept.length,chained:steps.every((s,i)=>!i||chains(steps[i-1],s,text)),ends:text.slice(breaks.find(b=>b>=(kept.at(-1)?.end??0))??text.length),left:kept.reduceRight((s,h)=>s.slice(0,h.at)+'／'+s.slice(h.end),text)}
}
export const spokenPlainly=input=>spokenActs(input,certain)
