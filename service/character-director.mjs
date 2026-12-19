import {compatible,identifyCharacter} from './character-language.mjs'
import {characterSettings} from './character-controls.mjs'
import {playScenes,step} from './play-scenes.mjs'
import {directAir,simpleBeat} from './air-director.mjs'
import {mimeIntent} from './mime-language.mjs'
import {hasCharacter} from '../src/authoring/character-actions.mjs'
import {reactionPlan} from './reaction-plan.mjs'
import {directStory} from '../planner/plan.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

const ideas={
 plop:[['胸を張った途端にすってん、照れ隠し','proud','scratch'],['驚いて尻もち、しょんぼり','shock','sad']],
 knock:[['首を傾げて訪ね、返事にびっくり','tilt','shock'],['堂々と訪ねて、丁寧にお辞儀','proud','bow']],
 comfort:[['はっとして手を差し伸べ、うなずく','shock','nod'],['そっと様子をうかがい、両腕で迎える','tilt','open']],
 refuse:[['驚いて断り、そっぽを向く','shock','turn'],['首をかしげて断り、一礼','tilt','bow']],
 worry:[['得意顔から一転、肩を落とす','proud','sad'],['驚き、悩み、最後に頭をかく','shock','scratch']]
}
const link=/(?:(?<=うなずき|頷き|あいさつ|ノック)から(?=やっぱり?|一転|つぎ|次|すぐ)|(?<=ジャンプ|バック宙|バク宙|前宙|後宙|宙返り|回転|キック|飛び蹴り|浮遊|ステップ|着地|ノック|一礼|お辞儀|演技|ガード|ポーズ)から(?=.{2})|[→⇒、。,]|からの|[てで]から|[たのだ]後(?!ろ|方|頭|悔|退|転|宙)(?:で|に)?|[たのだ]あと[でに]?|[たのだ]直後[でに]?|[そあ]の(?:後|あと)に?|それから|続いて|最後[はに]|次[はに]|したら|た途端に?|なのに|たのに|けれども?|けど|と思ったら|ところが|[した]着地で|着地(?:時に|したら|後に?|で))+/g
const join=/(?<=抱え(?!て(?:[飛跳]|ジャンプ|宙))|首を振っ|首を横に振っ|断っ|拒否し|励まし|なぐさめ|慰め|ノックし|叩い|たたい|尻もちをつい|尻餅をつい|(?:尻もち|尻餅|しりもち)を?つい|驚い|びっくりし|手を振っ|ジャンプし|一礼し|お辞儀し|踊っ|かしげ|胸を張っ|地団駄を踏ん|拍手し)[てで](?!から|い[るた]|ほし|み[たるせ]|あげ|くれ|しま|ます|ください)(?=.{2})/g
const differentActor=/(?:小鳥|[子小]?(?:猫|犬|ねこ|いぬ|ロボット)|動物|ペット|親友|友人|友達|仲間|相棒|先輩|妹|弟|同僚|敵|相手|誰か|隣の人|後輩|彼女?)[はが]|(?:た|る|った)(?:子(?:ども)?[をに]|人|友|仲間|相手|相棒|のを見)|を見て/
const inactive=/(?:禁止|使わず|(?:[しきれべ]な|[れき]ず)|代わり|せず|しようと|やめて|のつもり(?!で\S)|する前|苦手|やっていない)/
const airtime=/空中|(?:バッ?ク|[前後])宙|宙返|回転|宙に|前宙|後宙|キック|蹴り|ジャンプ|飛び|跳[びぶんね]|浮(?:遊|い|き|か)|バウンド|[弾は]む|ホバ|滞空|ぴょん/
const rigid=/[⇒→]|から(?:やっぱり?|一転)|からの|[てで]から|[そあ]の(?:後|あと)|最後[はに]|次[はに]|それから|続いて/
// Reserve factual questions, parameter edits, and distinct reversals
// (finding the lost item, succeeding after a setback) for their owners.
const skipScene=/(?:いやいや|イヤイヤ|嫌々)(?:だけど|だが|しながら|ながら)|やっぱり?やめ|の(?:を)?やめ|(?:天気|天候|ニュース|情報).{0,8}調べて|(?<!立ち入り|立入|通行|侵入)禁止(?!された|になった)|(?:いらない|要らない).{0,4}(?:動き|モーション)|(?:待機|歩[いくき]|立っ|屈伸|ポーズ|ジャンプ|動[きか]|しゃが).{0,10}(?:いらない|しない|嫌|不要|やめて)|反対の(?:膝|ひざ|足|脚|腕|手)(?:だけ|で|に)?$|(?:見つか|(?:手|机|鞄|かばん|カバン|ポケット)に(?:あった|持ってた)|逆転|喜ぶ|取り(?:戻|返[せし]た)|助かっ|安心した|元気(?:が[で出]|にな[っるり])|無事だっ)/
const error=message=>({error:message,choices:[]})
function ordinary(s){
 if(!s||inactive.test(s)||differentActor.test(s)||blocksMotion(s))return
 if(/(?:行|い)かない|やらない|[で出]きない|いらない|(?:私|僕|俺)じゃない/.test(s))return
 if(/(?:ものすご|めちゃくちゃ|激し|アクロバティック|強烈|パワフル).{0,6}(?:ダンス|踊)/.test(s))return step('wild')
 if(/首を(?:かしげ|傾げ|かたむけ)/.test(s))return step('tilt')
 if(/うなず|うなづ|頷/.test(s))return step('nod')
 if(/(?:両手|腕)(?:を|は)?広[げが]/.test(s))return step('open')
 if(airtime.test(s)){
  const act=directAir(s,{setupOnly:true})?.intent
  if(act?.motion==='routine'&&!act.plan.includes('-'))return act
 }
 return mimeIntent(s)??simpleBeat(s,false)
}
function directed(plan,s){
 const {changes,error:invalid}=characterSettings(plan,s)
 return invalid?error(invalid):{...step(plan),...changes}
}
// Interpret the answer to a knock. Count only a second knock when
// repetition was requested. Carry the hand, never duplicate the pause.
function doorstep(s){
 const nextBeat=rows=>playScenes(rows,{knock:[['','tilt','turn'],['','proud','scratch']]})
 const parts=s.match(/^(.+?)(?:[、,。]|したら|けど|しても|のに|たら)*(?:(?:お?返事|応答|反応|返答|リアクション|手応え)(?:が|は|も)?(?:な[いくし]|無[いくし]|あ[りっる])|誰も(?:[出で]な|いな))(.{0,26})$/)
 if(!parts||identifyCharacter(parts[1])!=='knock'||differentActor.test(s))return
 const knock=directed('knock',parts[1])
 if(knock.error)return knock
 const tail=parts[2]
 if(/もう(?:一|1|[二三23]|ひと)|(?:再び|ふたたび)|再度|もういちど|やり直|叩き直|たたき直|[0-9一二三四五六七八九十](?:回|発|度).{0,5}(?:叩|ノック|たた)/.test(tail)){
  const next=directed('knock',tail.replace(/もうひと(?:つ|たび)/,'もう1回'))
  if(next.error)return next
  return nextBeat([knock,step('tilt'),{...knock,beats1:'1',...next}])
 }
 if(/びっくり|驚[きいく]|はっ[とし]/.test(tail))return nextBeat([knock,step('shock')])
 if(/ガッカリ|がっかり|しょんぼり|肩を落と/.test(tail))return nextBeat([knock,step('sad')])
 if(/^(?:て|で|った|から|ので|ったので|っぽい|な|[い、。…!?])*$/.test(tail)&&!/(?:あ[りっる])/.test(s))return nextBeat([knock,step('tilt')])
}
function sequence(s){
 if(/(?:ではなく|じゃなくて)/.test(s))return
 const parts=s.replace(join,'→').split(link).filter(Boolean)
 if(parts.length<2)return
 const actions=parts.map(p=>identifyCharacter(p))
 if(!rigid.test(s)&&/(?:無理|だめ|ダメ|苦手).{0,3}(?:だけど|けど|でも|ですが)/.test(s))return
 if(!actions.some(Boolean))return
 if(actions.some(k=>k==='plop')&&/回避し|転ばず|持ち直/.test(s))return
 if(!/[→⇒]|から(?:やっぱり?|一転)|[てで]から|次[には]|最後|それから|その後/.test(s)&&
    actions.some(key=>key&&!compatible(s,key)))return
 if(parts.length>6&&rigid.test(s))return error('演技は6場面までです。場面を絞ってみてください。')
 if(parts.length>6)return
 // "Landing failed, fell on my seat" describes one fall. A separate
 // collapse would play two impacts with an unwanted recovery between them.
 const rows=parts.flatMap((p,i)=>{
  if(actions[i-1]==='plop'&&/(?:へたり[込こ]|崩れ[お落]|[尻し]り?もち|地べたに座)/.test(p)&&!rigid.test(s))return []
  if(actions[i+1]==='plop'&&/^(?:着地|着陸|バランス|体勢|足)(?:に|で|が|を)?(?:失敗|ミス|崩[しすれ]|滑[っりる]|もつれ)(?:した?|た)?$/.test(p))return []
  return [actions[i]?directed(actions[i],p):ordinary(p)]
 })
 if(rows.some(r=>!r))return
 if(rows.some(r=>r.plan==='comfort')&&/(?:自分|わたし|私|僕|俺)[をに].{0,8}(?:鼓舞|言い聞か|はげま|励ま|慰め|応援|エール)/.test(s))return
 if(/と思ったら/.test(s)&&rows.at(-1).plan==='plop'&&rows.length<6)rows.splice(rows.length-1,0,step('shock'))
 const invalid=rows.find(r=>r.error)
 if(invalid)return invalid
 if(!rigid.test(s)&&rows.some((row,j)=>row.plan===rows[j-1]?.plan))return
 return playScenes(rows,ideas)
}
export function directCharacter(text){
 const s=text.normalize('NFKC').replace(/[\s「」『』]/g,'')
  // A door that will not open is an obstacle, not a prohibited movement.
  .replace(/(玄関|鍵|ドア|戸|窓|扉|門)[がは]開か(?:ず|ない|なく)/g,'$1が閉じたまま')
  .replace(/([跳飛]んで)(?=(?:お?しり|お?尻|シリモチ))/g,'$1から')
  .replace(/((?:尻もち|尻餅|しりもち)(?:を?ついた|の)?)(?:あとの?|後に?)([^、。→⇒]{0,9}?[左右]の?手を?[上あ]げ)/,'$2$1')
 if(!s||s.length>80||blocksMotion(s)||skipScene.test(s)||/翻訳|検索|画像|やり方|教えて|取り消|キャンセル|(?:ノック|首振り|尻もち|頭を抱える)の(?:意味|仕方)/.test(s))return
 // Specific short reactions and established multi-beat stories already
 // have an opening and an ending. Don't collapse them into one mood.
 if(!/(?:頭|あたま).{0,5}(?:抱え|かかえ)|尻[も餅]|ノック|(?:ドア|戸|扉|窓|壁).{0,8}(?:トントン|コンコン|ドンドン|叩|たた)|[励慰]|いたわ|労わ|介抱|首を?横|失態|[や切]り忘れ|なんてこっ/.test(s)){
  if(s.length<=6&&reactionPlan(s)?.intent)return
  if(/(?:たら|のに|人前|壇上|舞台|と思ったら|[登出]場|[期賞]待|がんば|頑張|ずっと|本日|完売|逆転|発表|ショー)/.test(s)&&directStory(s)?.intent)return
 }
 const answer=doorstep(s)
 if(answer)return answer
 const first=identifyCharacter(s)
 const staged=rigid.test(s)
 if(!first&&!staged&&!/[、。,]|[てで].{2}|たら|のに|着地/.test(s))return
 // An accident involving a friend sets up *my* response. Don't perform
 // the friend's fall or jump as the first beat of the helping gesture.
 if(!differentActor.test(s)||staged){
  const explicit=sequence(s)
  if(explicit)return explicit
 }
 if(!first)return
 const alone=directed(first,s)
 if(alone.error)return alone
 if(first!=='comfort'&&airtime.test(s)&&!inactive.test(s)&&!differentActor.test(s)){
  const front=s.split(/(?:(?:し|い|っ)たら|して|[、。!]|着地|降り|最後|(?:した|の)?後|と思|直後|[たの]に|足が|お?[尻し]り?もち|尻餅|尻[かで]|腰が|頭を抱|絶望|のあと|の終わり)/)[0]
  const before=airtime.test(front)&&ordinary(front)
  if(before&&!hasCharacter(before.plan))return playScenes([before,alone],ideas)
 }
 return playScenes([alone],ideas)
}
