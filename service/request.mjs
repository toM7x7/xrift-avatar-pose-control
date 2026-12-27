import {sketchIfUnresolved} from './scene-sketch.mjs'
import {castFeeling} from './nuance-director.mjs'
import {omitTimeEffects} from './time-effects.mjs'
import {keepWritten} from './keep-written.mjs'
import {choosePerformance} from './pulse-context.mjs'
import {directPulse} from './pulse-director.mjs'
import {directStride} from './stride-director.mjs'
import {lensRole} from './lens-role.mjs'
import {directStrings} from './strings-director.mjs'
import {mimingShot} from './strings-language.mjs'
import {directCourt} from './court-director.mjs'
import {courtSubject} from './court-language.mjs'
import {courtWords} from './court-features.mjs'
import {directInvert} from './invert-director.mjs'
import {eventRole} from './event-role.mjs'
import {afterAct} from './after-act.mjs'
import {directBalance} from './balance-director.mjs'
import {directMusic} from './music-director.mjs'
import {offStage} from './stage-role.mjs'
import {directWaltz} from './waltz-director.mjs'
import {heroSubject} from './hero-subject.mjs'
import {directHero} from './hero-director.mjs'
import {directCast} from './cast-director.mjs'
import {bodySides,sidedGreeting} from './side-words.mjs'
import {directSky,skySubject} from './sky-director.mjs'
import {directJet,jetSubject} from './jet-director.mjs'
import {directCharacter} from './character-director.mjs'
import {directContact} from './contact-director.mjs'
import {directMime} from './mime-director.mjs'
import {directAir} from './air-director.mjs'
import {directScene} from './stage-director.mjs'
import {physicalGesture} from './physical-gesture.mjs'
import {imagine} from './imagination.mjs'
import {consultation,joinTakes} from './consultation.mjs'
import {armsDownDance,blocksMotion,negativeMessage} from '../planner/text-guard.mjs'
import {directStory} from '../planner/plan.mjs'
import {explicitBody} from './explicit-body.mjs'
import {adjustmentFields} from './controls.mjs'
import {describe,interpret} from './draft.mjs'
import model from './motion-note-ja-v1.json' with {type:'json'}
import {modifiers} from './modifiers.mjs'
import {suggestParameters} from './parameter-model.mjs'
import {hasMotionStyle,suggestFreeMotion} from './motion-language.mjs'
import {moodSuggestion} from './mood.mjs'
import {socialNames,socialCues} from '../src/authoring/social-intent.mjs'
import {dynamicNames,dynamicCues,learnedNames} from '../src/authoring/dynamic-intent.mjs'
import {exerciseSuggestion} from './exercise-suggestion.mjs'

import {reactionPlan} from './reaction-plan.mjs'
import {interpretScene} from './scene-suggestion.mjs'
import {suggestMaster,suggestScene} from './master-suggestion.mjs'
import {directedGesture,readRoutine} from './routine-language.mjs'
export function prioritize(intent,text,suggested=false){
 const keys=[]
 const rows=adjustmentFields(intent)
 if(intent.motion==='routine')return rows.map(f=>{
  const field={...f,mentioned:f.key in intent}
  // Preserve older shared links. Ending-only gestures remain valid
  // in the motion file but need only one button on a single jump.
  if(f.key.startsWith('landing')&&intent['beats'+f.key.slice(7)]==='1'){
   field.options=f.options.filter(o=>!o.value?.endsWith('End')||o.value===intent[f.key])
  }
  return field
 })
 if(intent.motion==='compose'&&hasMotionStyle(text))keys.push({key:'style',at:-1})
 const cues=intent.motion==='compose'?rows.map(({key,label})=>[key,label]):
  Object.hasOwn(dynamicNames,intent.motion)?dynamicCues:
  Object.hasOwn(socialNames,intent.motion)?socialCues:modifiers
 if(intent.motion==='bow'&&/会釈|ぺこり/.test(text))keys.push({key:'depth',at:text.search(/会釈|ぺこり/)})
 for(const [key,re] of cues){
  const at=text.search(re)
  if(key==='intensity'&&intent.motion==='hoist'&&!intent.intensity)continue
  if(at>=0)keys.push({key:key==='depth'&&['sidebend','fold'].includes(intent.motion)?'intensity':key,at})
 }
 const priority=[...new Set(keys.sort((a,b)=>a.at-b.at).map(f=>f.key))]
 // Highlight settings that the model picked up from paraphrases, too.
 if(suggested)for(const {key} of rows)if(key in intent&&!priority.includes(key))priority.push(key)
 return [...rows.filter(f=>priority.includes(f.key)).sort((a,b)=>priority.indexOf(a.key)-priority.indexOf(b.key)),
  ...rows.filter(f=>!priority.includes(f.key))].map(f=>({...f,mentioned:priority.includes(f.key)}))
}

// A movement mentioned as the subject of a question or file operation
// is not an instruction to perform it. Keep quoted dialogue in scenes intact.
// A plea for help can be the last line of a role-play. Only paraphrase
// it after a first-person transformation, never a standalone help request.
const stranded=/((?:自分|体|身体|僕|私|俺|ぼく|わたし)(?:だけ)?(?:が|は|も).{1,10}にな(?:って|り).{0,12}(?:浮|飛|上が|漂).{0,9}[、。,!])どうやって(?:元に|地上に|地面に|下に)?(?:戻|降り|帰|止ま)[るれ](?:の|んだ|んだろ|のかな|んだよ)[!?。]*$/
function isInformationRequest(value){
 // Keep questions about a device in the information filter. In a past
 // event the subject can itself be software, not a translation request.
 value=value.replace(/翻訳(?:機|装置|アプリ)(?=[がはのにで])/g,'機械').replace(/訳して(?=しま[っいう]|いた|くれた)/g,'変えて')
 // A hypothetical performance can itself be a question. Preserve
 // explicit help, factual and language questions handled below.
 // A punchline can end in a rhetorical question. Require a setup
 // AND the actor's own unexpected result, not just a passive verb.
 const surprise=/(?:つもり|はず|のに|したら|仕掛け|ていた|操って|してた|思った|狙った).{0,14}(?:[私俺僕]|こっち|自分|本人)(?:の方)?[がはも].{0,18}(?:された|られた|れた|ちゃった|しまった)のはなぜ[?。]*$/
 const text=(surprise.test(value)?value.replace(/のはなぜ[?。]*$/,''):value).replace(/[「『][^」』]*[」』]/g,'引用').replace(
  /((?:役|気分|つもり|中身|なりき|自分|私|僕|俺|ぼく|わたし).{0,22}(?:だったら|なら|としたら|になったら))どうやって(?=.{1,16}かな[?。]*$)/,'$1')
 if(/(?:直し方|直す方法|修理方法|作り方|使い方|組み方|やり方|選び方)(?:は|を|って)?(?:何|どう|教えて|教えてほしい|調べて)?[?。!]*$|(?:機材|レンズ|カメラ|機種|価格|手順|原因|道具|名前)(?:を|について)(?:詳しく)?教え[てる][よねください下さい。!?]*$/.test(text))return true
 // Chores for a computer, and questions that end in "teach me".
 if(/(?:データ|ファイル|作った(?:の|やつ|もの)|さっきの(?:やつ|の)?|これ|それ|フォルダ|画像|動画|VRMA?|PDF|表|エクセル|Excel|書類|請求書)[^。!?]{0,16}(?:保存|コピー|ダウンロード|アップロード|印刷|送信|インストール|削除|共有)(?:し|を|$)/i.test(text))return true
 if(/^(?:これ|それ|(?:この|その)(?:動き|モーション|サイト|アプリ|ツール|ページ|ファイル))[^。!?]{0,16}(?:使え|持って(?:い)?[いけ]|対応|動く|動き?ます|でき|入れ(?:ら)?れ|読み込め)[^。!?]{0,5}[?？]$/.test(text))return true
 if(/どこ(?:で|から|に)[^、。!?]{0,8}(?:見れ|見られ|見え|買え|ダウンロード|落とせ|DL|保存|でき|あり|開け|変え)[^、。!?]{0,5}[?？]?$/.test(text))return true
 if(/(?:を|って|か|の)(?:[^、。!?]{0,16}(?:ように|く))?(?:教えて|おしえて|調べて|検索して|翻訳して|計算して)(?:ください|ほしい(?:です)?|くれ(?:ない|ます|ません)?|もらえ(?:る|ます)|ね|よ)?か?[?。!]*$/.test(text))return true
 if(/(?:小説|記事|説明文|報告書|脚本|物語|台本|企画書|解説文|論文)(?:を|に)(?:書|かい|まとめ|作|直|変換|翻訳)|(?:重さ|長さ|高さ|距離|寸法|数値)(?:の|を)(?:測定|計測|測って|算出)/.test(text))return true
 if(/(?:写って(?:い)?る|している|やってる|やった)のは(?:誰|だれ)|(?:打てる|決められる|できる|使える|やれる)のか(?:な|しら)[？?。!！]*$/.test(text))return true
 if(/(?:の違い|の定義|撮り方|作り方|意味|仕組み|条件|動かし方|ルール|手順)(?:は|を|について).{0,9}(?:教え|説明|調べ|まとめ|解説)|(?:どう|どのように)(?:使う|使えば|動かす|動かせば|曲げる|曲げれば|握る|支える)(?:の|のか|のですか|べき|といい|いい)?[？?。!！]*$/.test(text))return true
 if(/(?:撮り方|作り方|カメラ(?:の設定|の操作)|撮影(?:の設定|方法))[？?。!！]*$/.test(text))return true
 if(/(?:の由来|語源|発祥|歴史|考案者|意味|読み方)(?:は|を|って)?.{0,6}(?:知り|聞き|しり|きき|教えて|何|なに|どこ|調べ)|(?:どこ|どれ|おすすめ|オススメ|どんな|どの).{0,16}(?:買[うえ]|メーカー|売っ|ブランド|通販|店で選)/.test(text))return true
 if(/(?:で|は|って)(?:[合あ]ってる|正解|正しい)(?:か|の|かな|んだっけ|んですか)?[?。]*$|(?:日本語|英語|カタカナ|ひらがな|漢字)(?:で|だと)(?:何|なん)(?:て|と)(?:い[いう]|言[いう]|呼|書|訳)/.test(text))return true
 if(/(?:写真|画像|図版|画面|動画)(?:の上下|の向き|の左右)?を(?:上下|左右)?(?:逆さ|逆に|反転|回転)(?:にし|し|させ)/.test(text))return true
 if(/何(?:キロ|メートル|センチ|度|秒|分|日|km|kg|cm|m|回)(?:から|まで|くらい|ぐらい|で|が|に|なの|なん|です).{0,24}(?:べき|ばいい|がいい|ですか|ますか|[?？]$)/i.test(text))return true
 if(/(?:どういう|どんな)(?:原理|法則|条件|仕組み|構造)|(?:条件|原理|仕組み|規則|ルール|違い|意味)(?:って|は|とは)(?:何|なに|なん|どんな|どう)|(?:漢字|カタカナ|ひらがな|ローマ字|平仮名|片仮名)(?:表記)?に(?:直|変[え換]|書き換|し[てた]|する)/.test(text))return true
 return /(?:という|って)?(?:言葉|動き|単語)の解説|(?:箇条書き|図解|翻訳|説明文|記事(?:を|に)して)|(?:は|と|って)?どう違(?:い|う|って)|(?:って|は|が)どう(?:いう(?:仕組み|構造)|なって|なっ(?:た|てい))|(?:選び|使い|調べ|作り|読み|書き|遊び|使い)方(?:を|について)?(?:説明|解説|教え|知り|調べ)|(?:語|文|英訳|日本語)に(?:直|訳)|訳して|何の(?:略|こと)|略称|何という意味|(?:とは|って何)[?。]*$|例文|類義語|同義語|保存.*ボタン|読み込み.*(?:なぜ|どうして)|どうやって|どう(?:や[るれり]|するの|動[かき]す)(?:んだ|んです|んでしょう|の|んだろう)?(?:か|かな)?[?。!]*$|どこにある|なぜ[?。]*$/.test(text)||/(?:どんな|どういう)(?:意味|違い)|(?:違い|意味|理由)(?:が|を)?知りたい|どう(?:すれ|作れ|書け|やれ)ば(?:いい|良い|よい)/.test(text)||
  /(?:どう|なんて|何と|なんと)(?:読[むみ]|発音|書[くき])/.test(text)||/(?:仕組み|原理|構造|条件|仕方|やり方|方法|手順|意味|由来|読み方|読み仮名|読みがな|発音|表記|英語|和訳|使い方|(?<!コツ)コツ)(?:を|が|は|って|について)?(?:[^。!?]{0,14}(?:教えて|知りたい|解説|説明|調べ|書[いく]|表示)|[?。!]*$)/.test(text)||
  /(?:ファイル(?:名)?|拡張子|リンク|URL|データ|コード|歌詞|曲名|料金|価格|値段|相場|日時|日程|公開日|発売日|人数|件数|回数)(?:を|の|は|って|が|について).{0,16}(?:教えて|知りたい|調べ|一覧|保存|表示|出力|変更|確認|数え|いくら|いつ|何|どこ|どれ|[?]$)/i.test(text)||
  /(?:人|回数|個数|数)を数えて[。!]*$|(?:に|へ)(?:訳して|翻訳して)[。!]*$/.test(text)
}

// Keep the recipient of thanks outside the actor's action list. The
// benefactive verb belongs to the person who helped. Do this once,
// after the information and title checks, never for quoted negatives.
function stageSubject(text){
 // Distinguish a target from the subject of the sentence.
 if(/(?:キック|蹴り)(?:を)?(?:仕掛け|放[つっち]|繰り出|決め|お見舞い)/.test(text)&&!blocksMotion(text))
  text=text.replace(/(相手|敵|ボス|ライバル)の(?:方|ほう)[にへ]/,'$1めがけて')
 const witness=skySubject(text)
 if(witness!==text)return witness
 const speaker=jetSubject(text)
 if(speaker!==text)return speaker
 if(blocksMotion(text))return text
 // A projectile owned by the opponent is a prop in the actor's
 // response. Retain the incoming attack and the actor's own settings.
 const incoming=/(?:相手|敵|ライバル|ボス|怪獣|友[達人]|親友|仲間|味方|魔王|魔法使い)(?:から|が|の)(?:.{0,6}?(?:放った|撃った|投げた|放つ|撃つ|投げる|飛ばした))?[^、。,→]{0,5}(?:ビーム|光線|弾|魔法|稲妻|電撃|火球|雷撃|衝撃波|レーザー)(?:を(?:放[っつ]|撃[っつ]|飛ば[すし]|発射)[たてしきるの]*)?(?:から|ので|を|に|のを)?/
 if(incoming.test(text)&&/(?:防御|ガード|受け[と止]|かば|守る|避け|よけ|回避|かわす|防[いぐ])/.test(text)&&
    !/(?:守っ|防い|ガードし|避け|よけ|回避し)[でて](?:くれ|もら)/.test(text))
  return text.replace(incoming,'飛んできた攻撃を')
 return text
  .replace(/^(?:.{0,8}を)?(?:ガードし|回避し|防い|かばっ|守っ|助け|支え|押し|よけ|避け)[てで]くれた(?:友人|友達|親友|先輩|仲間|味方|相手|あの人|人)(?:に|へ)(?:向けて|向かって)?[、,]?(?=.{0,10}(?:お辞儀|会釈|一礼|手を振|拍手|感謝|お礼|土下座))/,'')
  .replace(/^(?:友人|友達|親友|先輩|仲間|味方|相手|あの人|人)[がは][^。⇒→、,]{0,18}(?:ガードし|回避し|防い|かばっ|守っ|助け|支え|押し|よけ|避け)[てで]くれた(?:ので|から|とき|ため)[、,]?(?=.{0,10}(?:お辞儀|会釈|一礼|手を振|拍手|感謝|お礼|土下座))/,'')
  .replace(/(手を振って)お礼(?:を)?(?:する|したい|して)[!。]*$/,'$1感謝')
  .replace(/(?:稲[妻光]|電撃|電気|雷撃|雷光)(?=を(?:飛ば[すし]|撃[つちっ]|放[つちっ]|発射)(?!され))/, 'ビーム')
}
// Preserve canonical names in an imported link, including pace.
const titles=new Set([...Object.values(learnedNames),...Object.values(dynamicNames),...Object.values(socialNames)].map(s=>s.normalize('NFKC')))
export function readRequest(text,current,learner){
 const original=text.normalize('NFKC').trim()
 // A visual analogy describes a performance. Keep ordinary photo
 // requests in the information filter.
 const caption=original.length<=80?bodySides(original):original
 const lens=caption.length<=80?lensRole(caption):null
 const photographer=caption.length<=80&&mimingShot(caption)
 const value=original.length<=80&&!photographer?caption.replace(/の?写真を撮(?:る|っている)(?=よう|みたい|ふり|つもり)/g,(phrase,index)=>/足の裏|足先|[両片]手で支え|逆立ち|倒立/.test(original.slice(0,index))?'を狙う':'をカメラで狙う'):caption
 if(/バク転/.test(value))
  return {error:'バク転にはまだ対応していません。両手で支える逆立ちや、手をつかない後方宙返りを試せます。'}
 if(/^(?:VRMA|モーション)(?:を)?(?:作って|ください)$/i.test(value))
  return {error:'どんな様子にしますか？　「照れ隠し」「得意げ」など気分を一言足してみてください。',choices:[]}
 const scene=value.replace(stranded,'$1戻り方がわからず困る')
 if(isInformationRequest(scene)||/^(?:これ|この(?:動き|モーション|演技|ポーズ)).{0,28}(?:に使え(?:る|ます)|に合います|に使っていい|で大丈夫)(?:か|の|かな)?[?？]$/.test(scene)||/(?:壁紙|設定|背景色|パスワード)(?:を|の).*(?:変更|変え|設定|忘れ|リセット)/.test(value)||/翻訳(?!機|装置|アプリ)|(?:英語|日本語|中国語|韓国語|仏語|仏文|英文|和文)(?:にして|にする|に直し|に変[え換])|(?:意味|訳|読み方|読み仮名|方法)を.*教えて|(?:漢字|ひらがな|カタカナ|ローマ字)で[書か](?:く|い|け)|英語訳|何ですか|レシピ|天気予報|を検索|を調べて/.test(value)||/(?:写真|画像|動画|イラスト|絵|漫画|スケッチ|ポスター|アイコン|壁紙|スタンプ)(?:を|が)(?:作|保存|撮|[描か]い|描く|描き|ください|欲しい|ほしい|生成)/.test(photographer?value.replace(/写真を撮/g,'撮影'):lens?.own?value.replace(/写真を撮ら/g,'撮ら'):value))
  return {error:'動きを作る画面です。表したい気持ちや場面を入力してください。',choices:[]}
 if(value.length<=80&&learner?.lookup(value)!=='reject'&&!titles.has(value.replace(/^(?:ゆっくり|速く)/,''))){
  if(lens?.own&&learner?.lookup(lens.own)!=='reject'){
   const mine=lens.own.replace(/^(?:サッと|急いで|とっさに|咄嗟に)?(?:身を)?伏せ(?:る|た|て|たい)$/,'身をかがめる')
   const role=planPerformance(mine,mine,current,learner,true)
   if(role?.intent)return role
   // Never promote a bystander if the actor's response is unfamiliar.
   return readLiteral(mine,current,learner)
  }
  if(lens?.other)return {error:'撮る人を見て、あなたはどう動きますか？　「レンズに向かって手を振る」などと書けます。',choices:[]}
  const simpler=omitTimeEffects(scene)
  if(simpler&&learner?.lookup(simpler)!=='reject'){
   const natural=readEstablished(simpler,simpler,current,learner)
   if(natural?.intent)return keepWritten(original,natural,current)
  }
  const feeling=directPulse(scene)
  const previous=readEstablished(value,scene,current,learner)
  const prior=keepWritten(original,feeling?choosePerformance(scene,feeling,previous):previous,current)
  return learner?.lookup(value)?prior:sketchIfUnresolved(original,castFeeling(original,prior))
 }
 return planPerformance(value,scene,current,learner,false)
}

function readEstablished(value,scene,current,learner){
 const steps=directStride(scene)
 if(steps)return steps
 const performance=directStrings(scene)
 if(performance)return performance
 const reaction=eventRole(scene)??courtSubject(courtWords(scene))
 if(reaction)return reaction.only?planPerformance(reaction.only,reaction.only,current,learner,true):reaction
 const responseAfter=afterAct(scene,prefix=>{
  const game=directCourt(prefix)
  if(game)return game.intent
  const trick=directInvert(prefix)
  if(trick)return trick.intent
  const music=directMusic(prefix)
  if(music?.intent)return music.intent
  return planPerformance(prefix,prefix,undefined,learner,true)?.intent
 })
 if(responseAfter)return responseAfter
 const game=directCourt(scene)
 if(game)return game
 const trick=directInvert(scene)
 if(trick)return trick
 const recovery=directBalance(scene)
 if(recovery)return recovery
 const music=directMusic(scene)
 if(music)return music
 const response=offStage(scene)
 if(response&&!response.only)return response
 const own=response?.only??heroSubject(scene)?.only
 if(own&&!blocksMotion(own)&&learner?.lookup(own)!=='reject')return planPerformance(own,own,current,learner,true)
 const dance=directWaltz(scene)
 if(dance)return dance
 const hero=directHero(scene)
 if(hero)return hero
 const cast=directCast(scene)
 if(cast)return cast
 const subject=stageSubject(scene.replace(/^(?:ジャンプ|跳躍)からの(?=(?:空中|[飛跳]び)(?:キック|けり|蹴り))/,''))
 if(subject!==scene&&learner?.lookup(subject)!=='reject')return planPerformance(subject,subject,current,learner,true)
 return planPerformance(value,scene,current,learner,true)
}
function planPerformance(value,scene,current,learner,enabled){
 if(enabled){
  const concurrent=directSky(scene)
  if(concurrent)return concurrent
  const flight=directJet(scene)
  if(flight)return flight
  const everyday=directCharacter(scene)
  if(everyday)return everyday
  const contact=directContact(scene,part=>directAir(part,{setupOnly:true}))
  if(contact)return contact
  const physical=directMime(scene)
  if(physical)return physical
  const aerial=directAir(scene)
  if(aerial)return aerial
  const greeting=sidedGreeting(value)
  if(greeting)return {intent:greeting,source:'direct'}
 }
 const result=readLiteral(value,current,learner)
 const draft=imagine(value,result,learner)??result
 return directScene(value,draft,learner)??draft
}

function readLiteral(text,current,learner){
 const value=text.normalize('NFKC').trim()
 if(value.length<=80&&blocksMotion(value)){
  const intent=armsDownDance(value)
  return intent?{intent,source:'direct'}:{error:negativeMessage}
 }
 if(value.length<=80&&learner?.lookup(value)!=='reject'){
  // A quick opening, receiving an object, and dozing upright have
  // different support requirements from an arm swing or lying down.
  const physical=physicalGesture(value)
  if(physical)return {intent:physical,source:'direct'}
  // Step-touch is one dance, not two competing lower-body layers.
  if(/ステップ(?:を踏み|し)ながら踊/.test(value)){
   const step=suggestMaster(value)
   if(step?.motion==='A71')return {intent:step,source:'suggestion'}
  }
  const consult=directedGesture(value)??joinTakes(value)??consultation(value,current)
  if(consult)return consult
  const body=explicitBody(value)
  if(body)return {intent:body,source:'direct'}
  const routine=readRoutine(value)
  if(routine?.intent)return routine
  const scene=interpretScene(value)
  if(scene)return scene
  const story=directStory(value)
  if(story)return story
  if(routine)return routine
  const reaction=reactionPlan(value)
  if(reaction)return reaction
 }
 if(!value)return {error:'作りたい動きを入力してください。'}
 try{
  const intent=interpret(value,current)
  if(Object.hasOwn(learnedNames,intent.motion)&&learner?.lookup(value)==='reject')
   return {error:'この言葉からの提案はオフになっています。別の表現を試してください。'}
  describe(intent)
  return {intent,source:'direct'}
 }catch(e){
  if(!value.startsWith('合成')&&learner?.lookup(value)!=='reject'){
   const scene=suggestScene(value)
   if(scene)return scene
   const learned=suggestMaster(value)
   if(learned)return {intent:learned,source:'suggestion'}
  }
  if(e.message.startsWith('未対応の表現')&&!value.startsWith('合成')){
   const exercise=exerciseSuggestion(value,learner)
   if(exercise)return exercise
  }
  // Never reinterpret an explicit, invalid setting as a successful prediction.
  if(!value.startsWith('合成')&&learner?.lookup(value)!=='reject'){
   const proposal=suggestFreeMotion(value)
   if(proposal)return {intent:proposal,source:'suggestion'}
  }
  if(!e.message.startsWith('未対応の表現'))return {error:e.message}
 }
 if(hasMotionStyle(value))return {error:'動き方を1つ選び、腕の向きや腰の動きを指定してください。'}
 const intent=suggestParameters(model,value,learner)
 if(!intent)return moodSuggestion(value,learner)??{error:'まだ動きに変換できません。腕の向き、腰の揺れ、速さなどを指定してください。'}
 return {intent,source:'suggestion'}
}
