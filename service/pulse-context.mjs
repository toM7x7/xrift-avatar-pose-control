import {keepDetail,withLongerReading} from './pulse-detail.mjs'
// Let the existing directors compete with the new reader. Otherwise a
// perfectly good interpretation of one adjective ("happy") can erase
// the action it describes ("a happy double jump with a clap"). Keep an
// actor's stated technique, partners and physical contact constraints.
import {misfortune} from './episode.mjs'
import {pulseCues,pulseWords} from './pulse-features.mjs'
import {explicitEmotion,explicitFreeze,footDown} from './pulse-language.mjs'

// Their stance or their interaction with another actor is part of the
// request. A mood word in the same clause is only an adverb.
const props=new Set(('knock kneel plop flutter drifter comet rebound floatbeat skybeat shot receive dunk spike wall comfort tangle puller limp shutter violin conduct beamup puppet').split(' '))
const force=new Set(('airkick spinkick airswim airdash star tuck flip brace glide skip skyrun invert gravity').split(' '))
const accidents=new Set(['bonk','stagger','dodge','flinch'])
const jumpTime=/跳[ぶねんび躍]|飛び[上あ]|飛ん|ジャンプ|ぴょん|頂[上点]|駆け上が|跳ね|蹴り上が|飛び出|上昇/
const specialTime=/時間|ヒットストップ|フリーズ|タイム|世界|時[止をが戻]|ラグ|固ま|凍[結りっ]|ピタ|ぴたり|リトライ|リプレイ|巻き戻|逆再生/
const pattern=/[二三23]重[跳飛]|[横左右]っ?飛び|空中回避|着地に.{0,7}合わせ|(?:駆|[空宙](?:[中をで])?か)け(?:て|る|た)|[歩走]いた[ら後]|縄[跳飛]|なわとび/
const inverted=/倒立|逆立|逆さ|ハンドスタンド|手で立|手をついて|上下が逆/
const barrier=/慰め|なだめ|励ま|がんば|頑張|エール|拒否|否定|お断り|通さ|通せんぼ|慰労|ぶつか|[床尻]もち|髪を|座り込|おすわり|膝をつ|頭を[抱か]|しりもち/
const directSkill=/水泳|水をか|クロール|平泳ぎ|パーに|大の字|クラッカー|[片左右]ひざ|ハンドスタンド|[前後](?:ろ|方)?宙|宙[返が]|バク宙|着地失敗|反重力|重力(?:が|オフ)|引力|緊急|急[停制]|ブレーキ|よろ|踏ん張|踏みとど|こらえ|転びそう|トランポリン|体操|飛びつ|回し蹴|ダブルジャンプ|[二2]段|縦[回軸]|バリア|盾|魔法使い|両[掌手]|打ち合わせ|手拍子|クラップ|拍手|タック|抱え[込こ]|かかえ[込こ]|翼|ペダル|大の字|指輪|プロポーズ|磁石|ロケット|[片左右][脚足膝]|ホバ|飛行|宇宙[船遊ス]|浮遊|球|撮影|カメラ|マラソン|足場|踊[っる]|ダンス|[な縄]わ?とび|羽ばた|バウンド|水平|泳[ぐい]|魔力|スリーポイント|メテオ|隕石|受け止め|キック|[蹴げ]り|必殺/
const loss=/しょ[んげぼ]|しゅん|肩を落|うなだれ|落胆|がっ[かく]|[萎枯]れ|しおれ|悲し|悔し|気力|力が抜|立ったまま|しぼ[むん]/
const win=/幸せ|ハッピー|絶頂|当選|[大歓]喜|喜び|[嬉喜]|最高の気分|天国|感情|落胆|やった|ハッピー|大逆転|復活|ハイテンション|有頂天/

const other=/(?:[兄弟姉妹]|友達|友人|相手|仲間|彼[女氏]?|他人|親友|あの人|推し|子供たち).{0,6}(?:が|の|を見て|に向かって)/
const audience=/歓声|拍手喝采|誰も見|客席|観客|見物人|会場|誰もいな|周りから|みんな[はが]/
export function choosePerformance(text,proposal,previous){
 const s=pulseWords(text)
 const ids=previous?.intent?.plan?.split('-')??[]
 const next=proposal.intent?.plan.split('-')??[]
 const keep=keepDetail(s,proposal,previous)
 if(keep)return keep==='option'?withLongerReading(previous,proposal):previous
 const missing=k=>ids.includes(k)&&!next.includes(k)
 const story=next.includes('pulse')&&['swing','dip','rescue','hasty'].includes(proposal.intent?.['role'+(next.indexOf('pulse')+1)])
 const arc=story||explicitEmotion(s),time=explicitFreeze(s)
 const c=pulseCues(s)
 const complex=!!arc||next.includes('lag')
 if(missing('boost')&&/(?:再点火|[予補]備|エンジン|ブースタ|ノズル|燃料|噴射)/.test(s))return previous
 if(missing('levitate')&&!time&&/重力|重量|浮力|[空宙]を漂/.test(s)&&!/(?:感情|喜[びぶん]|[欲希絶]望|落胆)/.test(s))return previous
 const complete=complex&&/[→⇒]|着地後|終えたあと|次に|してから|その後/.test(s)
 // The floating handstand can already freeze in flight. A clause
 // describing that suspension should not add a second takeoff.
 if(ids.includes('gravity')&&next.includes('gravity')&&next.includes('lag')&&
    !/[→⇒]|別の|次に|続いて|もう一度|もう一回|降りてから|(?:着地|着く|着いて).{0,8}(?:ジャンプ|[跳飛][ぶびん])/.test(s))return previous
 const enacted=time&&next.includes('lag')&&!directSkill.test(s)
 const lifted=arc||win.test(s)&&/(?:気分|気持|夢|願|歓喜|嬉しさ|喜び)/.test(s)
 if(/(?:取り消[しす]|やめ|なし|代わりに|せず|キャンセル).{0,9}(?:跳[ぶね]|飛[ぶん]|ジャンプ|手を振|拍手)/.test(s)&&!next.includes('lag')&&ids.some(missing)&&!win.test(s))return previous
 if(missing('shock')&&/(?:[宙回]転|宙返|バク宙|[後前]宙|びっくり|驚[いく])/.test(s)&&!arc&&!time)return previous
 if(missing('worry')&&/絶望/.test(s)&&!win.test(s)&&!time&&!arc)return previous
 if(ids.some(id=>props.has(id)&&missing(id))){
  const incidental=ids.every(id=>!props.has(id)||!missing(id)||
   id==='kneel'&&story&&/告白|求婚|プロポーズ/.test(s)&&/もら|され|からの|届[いく]|言われ/.test(s)&&!/指輪|膝/.test(s)||
   id==='puppet'&&/(?:心|精神|集中|緊張|気[合力]|やる気)の糸/.test(s)||
   id==='comfort'&&lifted&&/救[い助]|助[けか]|救わ|味方が|援軍/.test(s)&&!/励ま|慰め|なだめ/.test(s)||
   id==='wall'&&lifted&&!/壁|防[いぐ]|バリア|手を前|受け止め|遮|押[しすせさ]|押さえ/.test(s)||
   id==='rebound'&&arc&&/喜び|落胆|気[分持]|夢|どん底/.test(s)&&/みたい|ような|ぐらい|くらい/.test(s)||
   id==='rebound'&&!/跳ね返|バウン|トランポリン|弾み|連続|何度/.test(s)&&(lifted||enacted)||
   id==='knock'&&enacted&&time==='thaw'&&!/扉|ドア|壁|ノック/.test(s)||
   id==='wall'&&enacted&&!/壁|防[いぐ]|遮|守|バリア/.test(s))
  if(!incidental)return previous
 }
 if(ids.some(id=>force.has(id))){
  if(missing('skip')&&/持ち手|ひも|ロープ|縄|[二三23]重/.test(s))return previous
  if(inverted.test(s)&&!complete&&!/天国|地獄|どん底|奈落|谷底/.test(s))return previous
  const reversal=story&&/(?:逆転(?:勝|優勝)|大逆転|ぬか喜|一喜一憂)/.test(s)&&!/回転|宙返|[前後]宙|[ばバ][くク]宙|サマーソルト|一周|くるり/.test(s)
  if(!complete&&(ids.includes('airkick')||ids.includes('flip')&&!reversal||
   ids.includes('tuck')&&!time&&(!win.test(s)||/かが|タック|丸[くめ]|抱え|かかえ|縮|[脚足膝]|[ひヒ][ざザ]/.test(s))))return previous
  if(ids.some(id=>force.has(id)&&missing(id))&&(directSkill.test(s)||pattern.test(s)))return previous
 }
 if(ids.includes('hero')&&/[片左右]ひざ|助っ人|屋上|ヒーロー|[三3]点|片膝|拳で|地面[をに](?!(?:戻|降り|下り|おり|着地|かえ|帰))|膝[をが]|痛/.test(s))return previous
 if(ids.includes('levitate')&&!footDown.test(s)&&/浮[いかく]|[ゼ0]ロ?g|無重力/.test(s)&&!time)return previous
 if(ids.some(id=>accidents.has(id)&&missing(id))&&(!arc&&!time||/ぶつ|直撃|着地失敗|よろけ|目[がを]回|止まら|ふらふら|フラフラ|[打ぶ]つけ|天井|頭を打|頭[がに]|[転倒]び|よろけ/.test(s)))return previous
 if(pattern.test(s)&&!arc&&!time)return previous
 if((ids.length>1&&audience.test(s)&&/跳|飛|ジャンプ|[客手観演歌]席|[回空]転|[宙空]中|大歓声|演奏|発表|披露/.test(s)||missing('cheer')&&other.test(s))&&!complete)return previous
 if(missing('clap')&&/叩|たた|[ぱパ][ちチんン]|[鳴合]ら|クラップ|拍/.test(s))return previous
 if(missing('balance')&&/転倒|ぐらっ|グラッ|起き上がり|ふらつ|[腕手]を.{0,6}回|転倒回避|地面に吸|立て直|バランス|ぐらつ/.test(s))return previous
 if(barrier.test(s)&&ids.some(missing)&&!next.includes('scratch')&&!/ほしい|くらい|ぐらい/.test(s))return previous
 if(ids.some(id=>['hero','balance','levitate','airspin','boost'].includes(id)&&missing(id))&&directSkill.test(s)){
  const knee=/片(?:ひざ|膝)(?:を)?浮か|(?:上げ|持ち上げ|振り上げ).{0,8}まま|片膝/.test(s)&&time&&!/片膝[をに]?つ/.test(s)
  if(!knee)return previous
 }
 if(!next.length)return time||arc||win.test(s)?proposal:previous
 if(missing('worry')&&!time&&!(story&&/(?:喜び|歓喜|希望|どん底|助か|合格(?!発表)|勝利)/.test(s))){
  // Regret after one's own mistake is a more specific story.
  if(!/(?:当選|当落|抽選|朗報|吉報|一転|やっぱ[りし]?正し)/.test(s)&&/絶望[!。]*$|誤送信|送り先|間違え[たて]|[ずズ][れレ]|上書き|遅し|やらか|送[る信].{1,8}違/.test(s)&&!/(?:なのに|はず|からの|大喜び|やった|当た|嬉し|天国|最後は|乱高下|一喜|一筋|希望)/.test(s))return previous
  if(/頭を抱|こめかみ|途方|悩|焦[るりっ]|なんてこっ|請求|課金|後悔|不安|[合当抽]格?選?発表/.test(s)&&!/(?:はず|まさか|のに|ぬか|思っ|落胆|嬉し|歓喜|当たっ|最後は|希望|大喜び|絶頂)/.test(s))return previous
  if(/自分のせい|やらかし|忘れ|途方|後悔|失敗し|頭[をが]|こめかみ|絶望[!。]*$|困っ/.test(s)&&!arc&&!loss.test(s)&&!/(?:やった|なのに|はず|一転|やっぱ|希望|復活|からの|ぬか喜)/.test(s))return previous
  if(!arc&&!loss.test(s)&&!misfortune(s)&&!/(?:消えて|が消え|消し|が消失|消され|空っぽ|抜け殻|使い切|あーあ)/.test(s)&&!(c.low&&c.reverse)&&!/(?:抽選|当選|決定|受か|合格(?!発表|者)|落第|落選|失望|嬉し|悲し|休み|おしまい)/.test(s))return previous
  if(/セーブ|全財産|絶望感|絶望し|絶望[!。]*$/.test(s)&&!c.reverse&&!/希望|歓喜|やった|ぬか喜|また|直後/.test(s))return previous
 }
 if(missing('refuse')&&!time&&/(?:両手|ストップ|来ない|断[っる]|制止|通さ|拒否)/.test(s))return previous
 if(missing('refuse')&&!(arc||c.reverse&&(c.wants||c.low)||time))return previous
 if(missing('levitate')&&!jumpTime.test(s)&&!/(?:時[間空]|時計|ジャンプ|世界|フリーズ|巻き戻|ラグ|静止画)/.test(s)&&/無重力|重力オフ|重量|浮力|重力が消|反重力/.test(s))return previous
 if(missing('levitate')&&next.includes('lag')&&!jumpTime.test(s)&&!/(?:[左右](?:まわり|回り|回転)|[左右]に[一1]周|一時停止|時間[はがを]?停止|フリーズ|硬直|ピタリ|ぴたり)/.test(s)&&(!specialTime.test(s)||/魔法|鳥|軽く|静止|浮力|反重力|重量|ふわ|[無低]重力/.test(s))&&time!=='retry'&&time!=='thaw')return previous
 if(missing('airspin')&&!time&&!arc&&(!win.test(s)||/空中(?:スピン|回転)|[二2]回転|大会|見られ|成功|着地[した後]|全国|[酔暈]|金メダル|拍手|独楽/.test(s)))return previous
 if(next.includes('pulse')&&!arc&&!win.test(s)&&!loss.test(s)&&!footDown.test(s)&&!c.reverse&&ids.some(id=>missing(id)&&(force.has(id)||['hero','balance','levitate','boost'].includes(id))))return previous
 return proposal
}
