import {cueRanker} from './packed-scorer.mjs'
import model from './waltz-model.json' with {type:'json'}
import {blocksMotion} from '../planner/text-guard.mjs'
import {danceWords,danceCues,waltzFeatures,namedRoles} from './waltz-features.mjs'
import {danceStep} from './waltz-controls.mjs'
import {heroStep} from './hero-controls.mjs'

export const rankWaltz=cueRanker(model,waltzFeatures)
export const ballroom=/ワルツ|waltz|円舞|えんぶきょく|社交ダンス|ソシアルダンス|ボールルーム|ボックス|ペアダンス|[3三]拍子|舞踏|宮廷|ダンスホール/
const observing=/鑑賞|解説|図に|音響|踏[みま]鳴ら|足を踏まれ|踏みなら|のを(?:見|み)|(?:踊|舞).{0,12}(?:見て|見た[らの]|見守|眺め|観客|観て|応援)|拍手を送|手拍子|指揮者|断[らっるり]|拒否|踊れず|踊れない|やめ|必要ない|不要|動かず|方法|やり方|教えて|会場の|設定|英訳|衣装|フォローお願い|励ま|慰め|一礼|謝罪|挨拶だけ|お礼/
const request=/片[膝ひ]|ひざま|跪|誘(?:[うえっおい])|申[し込]|お手を|踊(?:りませんか|らないか|っていただけ)|一曲[、,]?(?:どう|いかが|お願い)|手を差し/
// A negative question is a common Japanese invitation. An explicit
// rejection after that offer still refers to the speaker's response.
export const declinedDance=(s,f)=>f.declined&&
 (!/ませんか|ないか(?:な|[?!]|と|$)/.test(s)||/断[るっり]|不参加|拒否|辞退|無理/.test(s))
// Exclude references to a score, recording, prop or venue. A role
// assignment is part of the same beat even if phrased after "けど".
export const aboutDance=s=>/演奏|楽器|奏者|奏で|歌[っうい]|弾[くい]|合唱|ピアノ|バイオリン|ヴァイオリン|楽団|楽隊|指揮|歌手|撮影|動画|収録|録画|感想|記事|実況|取材|映画を|観戦|鑑賞|配信を|解説|評価して|採点|振付師|レッスン代|トロフィーを|床を[掃拭]|通り[すぬ抜]|通[るっ過]|横[ぎ切]|素通り|座席|客席で|前を走|すれちが/.test(s)||
 /ボックス(?:を|に|が|の中|は|から)?.{0,4}(?:持[つてっち]|運[ぶん]|乗[るっ]|入[るっ]|出る|開[けく]|積[むん]|置[くい]|渡[すし]|投げ|隠れ|上に)/.test(s)
export const roleWords=s=>s
 .replace(/フォロ(?:ワー|アー|ー)(?=(?:の?役|側|担当)?[はをがので])/g,'フォロ')
 .replace(/受け(?=が|は|の[人方])/g,'受け側')
 .replace(/(?:先に出る|先に進む|先に動く|前に出る|先に踏み出す)(?:の|ほう|方)(?=は|が)/g,'前進役')
 .replace(/(?:あとに続く|後ろへ下がる|後ろに引く)(?:の|ほう|方)(?=は|が)/g,'後退役')
 .replace(/(?:[なだん]+)?け[れ]?ど(?:も)?(?=(?:私|俺|僕|自分|先導|受け|[前後]|フォロ|リード|リーダー|あの|相[手棒方]|パートナー|あなた|そちら|向こう))/g,'')
export function waltzAction(text){
 const s=danceWords(text)
 if(!s||s.length>80||blocksMotion(s)||aboutDance(s)||observing.test(s)||/プロポーズ|求婚|忠誠|(?:ワルツ|ダンス|ペア|円舞曲)(?:は|を)?(?:しない|禁止|要らない|せず|なし)/.test(s))return
 const f=danceCues(s)
 const thematic=f.room||f.named||f.stage||f.fairy||f.bride||f.beat||f.box
 if(!thematic&&!f.action)return
 // A courtesy phrase like "ダンスをお願い" says nothing about a
 // partner. Only consider a ballroom duet when there is evidence.
 const partner=f.paired&&/信じ|任せ|従[うい]|ついて|合わせ|導|頼[っりる]|[引ひ]かれ/.test(s)
 const duet=partner||f.duet||f.give||f.partner||f.together||f.frame||f.guiding||f.back||f.paired&&f.follower||f.invite||/受け[役側手がは]|フォロ|後退役|リーダー役|[二2]人で/.test(s)
 if(!thematic&&!duet)return
 if(!f.action&&!f.named&&!f.stage&&!f.box&&!f.beat)return
 if(!f.named&&!f.stage&&!f.duet&&/舞い[上あ]|舞い[降お]|飛[ぶびん]|[浮う]か|浮[きくい]|ふわふわ|落ち葉|木の葉|竜巻|旋風|上昇|落下/.test(s))return
 if(declinedDance(s,f)||f.crossing||f.accident||f.explaining||f.otherJob||f.stageOnly&&!f.named&&!/足運び|踊|ステップ/.test(s))return
 if(f.otherDance||/土下座|地団駄|寝転|ジャンプ|[跳飛]び|回し蹴り|[宙空]中|おじぎ|お辞儀|手を[振ふ]|拍手/.test(s))return
 const scores=rankWaltz(s),other=scores.find(r=>r.key==='ground')
 const command=!/一緒|ポーズ|ひざ|[膝掌]|誘|招待|お願い(?:と|しに|って)|手を/.test(s)&&f.requestDance||/(?:踊って|ワルツを(?:して)?|ダンスして)(?:くれ|下さい|ください|ほしい|欲しい|くれない|もらえる|くれる)(?:よ|ますか|る|るかな|ね)?[。!?]*$/.test(s)
 const escort=/(?:舞踏会|ダンスホール|宮殿)[にへ](?:ご|お)?(?:エスコート|招待|連れ|案内)/.test(s)&&!/踊[りるっ]|ワルツ|ステップ|一曲/.test(s)
 const asking=request.test(s)&&!f.respond&&!/誘[いう]に応|誘われ|誘っ[たて].{0,6}(?:踊り出|踊る|踊っ|ステップ)/.test(s)
 const offer=scores.find(r=>r.key==='invite')
 if(escort||asking&&offer.score>.17||!command&&(f.offer||f.courtship||f.invite&&f.directed)&&!f.respond&&offer===scores[0]&&offer.score>.41)return heroStep('offer',s)
 if(asking||/手(?:を|のひらを)差し|ひざま|片[膝ひ]|お誘い|の誘い(?:方)?$/.test(s))return
 const winner=scores.find(r=>r.key==='lead'||r.key==='follow')
 const roles=namedRoles(roleWords(s))
 const hasRole=roles.otherLead||roles.otherBack||roles.ownLead||roles.ownBack
 const definite=f.named||hasRole&&f.action||f.duet&&f.action||f.room&&/開[幕演]|始ま|デビュー/.test(s)||f.beat&&f.floorPattern||/^(?:仮面)?舞踏会$/.test(s)||f.stage&&(f.frame||f.guiding||f.respond)||f.box&&f.beat
 if(!definite&&(winner.score<.21||other.score-winner.score*model.margin>model.threshold))return
 if(definite&&winner.score<.14&&other.score>.76)return
 // An explicit role or first foot takes precedence over a style cue.
 const lead=roles.otherBack||roles.ownLead||f.partnerBack||f.give||f.mine&&!f.partnerLead
 const follow=partner&&/ついて|従[うい]|身を[任委]|頼[りる]|リードを任せ/.test(s)||roles.otherLead||roles.ownBack||roles.passive||f.partnerLead||f.entrusted||/(?:リード|先導|案内|エスコート|誘)(?:され|われ|してくれ|してもら)|手を引かれ|導かれ|導いてもら/.test(s)
 let key=winner.key
 // Resolve who was given a particular side before applying bare foot words.
 if(roles.ownLead!==roles.ownBack)key=roles.ownLead?'lead':'follow'
 else if(roles.otherLead!==roles.otherBack)key=roles.otherLead?'follow':'lead'
 else if(f.partnerLead&&!f.partnerBack)key='follow'
 else if(lead!==follow)key=lead?'lead':'follow'
 else if(/後退|右足|後ろ(?:へ|に|から)|フォロ|受け[手側]|下がる(?:側|方)/.test(s))key='follow'
 else if(/前進|前へ|左足|リード(?:する|し[てた]|役|側|で)|先導役/.test(s))key='lead'
 return danceStep(s,key)
}
