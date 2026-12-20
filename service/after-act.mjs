// Preserve a complete action, including the recovery, before looking
// for the audience's response. A noun like 拍手 can be a command to
// clap, a sound the actor hears, or even the absence of that sound.
import {blocksMotion} from '../planner/text-guard.mjs'
import {isAerial} from './air-directives.mjs'
import {consequences,readOutcome} from './air-story.mjs'
import {playEnding} from './air-endings.mjs'
import {separateFinish} from './story-finishes.mjs'
import {directBalance} from './balance-director.mjs'
import {selfClap} from './reaction-language.mjs'

const publicCue=/(?:会[場館]|劇場|もぬけ|自画自賛|人違い|別人|見間違|無人|無観客|席|拍手|声援|歓声|歓呼|手を[叩た]|視線|目が合|目撃|気まず|[一1]位|勝者|栄冠|新記録|記録[更達]|見られ|視聴者|聞き手|聴衆|観客|誰も|[一1]人も|優勝|金メダル|喝采|見つめ|アンコール|配信|放送|中継|赤面|恥ずかし|みんな|ブラボー)/
import {courtMoves} from '../src/authoring/court.mjs'
const act=/(?:ダンク|スパイク|シュート|バスケ|アタック|メテオ|光[球玉]|隕石|キャッチ|ドッジ|ボール|逆立ち|倒立|さかだち|ハンドスタンド|とうりつ|ジャンプ|[跳飛][び躍んぶ]|回転|スピン|宙|空中|ダッシュ|キック|蹴り|[飛滑]行|滑空|浮遊|ホバ|バウンド|指揮|バイオリン|ヴァイオリン|フィドル|もつれ|取り直|立ち直|[堪こ]らえ|傾[くいき]|おっと|よろ|転[び倒]|[気空]を[か掻]|耐え|持ち直|立て直|踏みとど|踏ん張|[急制]動|急停止|ブレーキ|逆噴射|ふら|ぐら|こけ|滑っ|転ば)/
const neg=/(?:しないで|いらない|無し|省[くき]|見ないで|変え[ずな]|禁止|やめ|なかったことに|起きないよう|かもしれ|可能性|なったらいい|たらいい|てほしいけど|ほしいな|嘘の|があるか|できるか|どうすれば|を教え|って何)/
const self=/(?:自分(?:自身)?(?:で|に|を|の.{0,5}に).{0,12}(?:拍手|手を[た叩])|(?:自画自賛|我ながら))/
const witnessed=/(?:拍手|歓声|喝采|声援|見て|会場|劇場|観客|アンコール|目撃|放送|見られ|恥ずかし|赤面|誰も|人違い|別人|誤解|優勝|大会|[客観]席|スタンド|手を[叩た])/
// The person asking for applause, and a spectator who claps, have
// their own readings in stage-role and reaction-language.
const observer=/(?:として|客席から|見(?:て|ていた)|を目にした)(?:の|私|僕|俺|自分|わたし|[、,])?.{0,6}(?:思わず|盛大に)?(?:拍手[しす]|手を[叩た]|応援[しす])|(?:として|見ていた).{0,5}(?:私|自分|僕|俺|わたし)[はがも]|[へに]?(?:拍手|クラップ|手拍子)(?:します|してほしい|してください|してくれ[るま]|してね|しよう|を送る)|(?:拍手|手を[叩た]|応援).{0,7}(?:ほしい|くれる[?？]|ください|てよ)|(?:客|観客|客席|ファン|人)[はに].{0,7}(?:拍手する|叩いて[、。!！]?$|たたいて[、。!！]?$)/
const confirmedClap=/(?:歓声|喝采|応援|拍手喝采|声援|どよめき|ブラボー|アンコール|スタンディング|手を[叩た].{0,8}くれ|拍手(?:された|してもら[っえ]|をもら[っえ])|拍手を浴|(?:劇場|会場|ホール|ドーム|競技場|[客観]席|舞台|スタジアム|仲間|友人|友達|家族|観客).{0,13}拍手|拍手.{0,7}(?:湧|わい|起き|起こ|沸い|浴び|いただ|降り|轟|包ま|なかっ|な[いし]|くれ)|(?:割れんばかり|嵐のよう|鳴り[や止]まない|止まらない)(?:な|の)?拍手|盛大な拍手|万雷の拍手|拍手の(?:嵐|渦|雨))/
const fullStop=/^[、,。・→⇒!！]+|[、,。・→⇒!！]+$/g

export function afterAct(text,resolve){
 // The opening wish is distinct from the action that follows.
 // A returned sound belongs to the audience. Do not interpret it
 // as the object itself bouncing back, or make the actor applaud.
 const s=text.replace(/を見た(?=(?:会場|客席|観客|みんな|観衆|スタンド)(?:から|が|は))/g,'を披露したら')
  .replace(/(拍手|声援|喝采|歓声)(?:が|も)(?:返って|返っ|かえって|戻って)[くき来た][るた]?/g,'$1が起こった')
  .replace(/(?:客席|会場|スタンド|観客席)(?:のほう)?を(?:見た|見回した|見渡した)ら(?=.{0,6}(?:無人|空っぽ|空席|がらん|誰も|客が|観客が))/g,'、会場は')
  .replace(/\s+(?=(?:まさか|ところが|意外|結局|なんと|観客|会場|客席|みんな|誰も|優勝|拍手|[一1]位))/g,'、').replace(/\s+/g,'').replace(/^(?:(?:観客|客席|会場|みんな|友人|お客さん)(?:から)?の)?(?:[大小]きな|万雷の|盛大な)?(?:拍手|声援|歓声|喝采|大喝采|大歓声)(?:を|が)?(?:期待し|想像し|夢見|求め|浴びたく|もらいたく|聞きたく)て[、,]?(?=.{1,34}(?:のに|ところが|はずが|思ったら|けど|けれど|実際は))/,'')
 if(!act.test(s)||!publicCue.test(s)||neg.test(s)||observer.test(s)||blocksMotion(s))return
 // A failed attempt to elicit applause is a physical part of
 // simultaneous clapping and airborne kicks, with its own timing.
 if(/(?:拍手[をで]煽|スピンキック|回し蹴り).{0,15}(?:静まり|シーン|しーん|無反応)/.test(s)&&!/(?:立て直|踏みとど|よろ|制動)/.test(s))return
 // Try the last complete action first. Only a prefix with a known
 // performance can be expanded, and it must not swallow a reaction.
 const points=consequences(s)
 for(const m of s.matchAll(/(?:[決き]めて|キメて|が[決き]まり|を成功させ)(?=(?:まさか|なんと|優勝|初優勝|[一1]位|金メダル|客席|観客|スタンド|拍手|歓声))|(?:の|した|った)(?:あと|後)(?:で|は|に)?(?=(?:自分|自画自賛|歓声|観客|拍手|誰も))|[、。→⇒,.!？?！・…]+|(?<=[ただ])(?:ので|から(?=自分|仲間|家族|みんな|お客|友達))|(?<=[るた])と(?=(?:自分|観客|拍手|声援|大歓|歓声|会場|誰も|みんな|先生|お客|優勝|仲間))|(?:ところ|瞬間|姿|とこ)を(?=.{0,18}(?:撮影|目撃|見られ|見つか|録画|配信))|(?:を|が)(?=うっかり.{0,9}(?:収録|放送|撮影|配信|中継))|(?<=直し|戻し|整え|直っ|堪え|戻っ)て(?=.{0,9}(?:客席|スタンド|観客|仲間|視聴者|会場))|(?:した|った|た|だ)(?:直後|瞬間|ら)(?:に|は)?/g)){
  points.push([s.slice(0,m.index),s.slice(m.index+m[0].length)])
 }
 const checked=new Set()
 for(const [left,right,,last] of points.sort((a,b)=>b[0].length-a[0].length)){
  const prefix=left.replace(fullStop,'')
  const tail=right.replace(fullStop,'').replace(/(?:[、。]|そして|と)(?:最後[はに])(?=お辞儀|一礼|土下座|深[くい]|しょんぼり|胸を張る)/,'、')
  if(!prefix||!act.test(prefix)||!publicCue.test(tail)||checked.has(prefix)||checked.size>=5)continue
  if(/(?:観客|審査員|見物人|客|応援|観戦)(?:として|役|目線)|選手に(?:思わず|向けて)?(?:拍手|手を)|[手頭]を[掻か][くいき]|(?:[右左両]手|[0-9]回)で?[拍手]/.test(tail)||/(?:人|選手|彼女?|ダンサー|パフォーマー|アバター|先輩)(?:に|へ)$/.test(prefix))continue
  if(witnessed.test(prefix.replace(/ハンドスタンド/g,'倒立'))&&!/ジャンプ拍手|浮遊拍手/.test(prefix))continue
  if(/^(?:自身|自分)?[のを]?(?:右|左)[手肩足]|[回周](?:転)?(?:の)?(?:指示|方向)|追加|キャンセル|[腕手]を振[るっ]|[1-4一二三四]回(?:手を|拍手)|拍手してから/.test(tail))continue
  if(/(?:人|友人|友達|仲間|親友|相手|他人|彼女?|男|女|誰か|家族|子供)(?:たち)?[はが].{0,14}(?:飛|跳|よろ|滑|ジャンプ|宙|回転|演奏|踊|踏みとど)/.test(prefix))continue
  if(/(?:金メダル|優勝|[一1]等[賞位]?|チャンピオン)(?:選手|者)?(?:みたい|のよう|っぽ|のつもり)/.test(tail))continue
  const fixed=separateFinish(tail)
  const event=(fixed?.cause??tail).replace(/(浴び|もらっ|起き|湧い)てから$/,'$1た')
  if(selfClap(event)&&!self.test(event)&&!/(?:声|大きな拍手|拍手を待|喝采|拍手を浴|会場|拍手[がはの]|から.*拍手|ない|くれた)/.test(event))continue
  const reading=readOutcome(event)
  if(!reading||!['acclaim','empty','shy','self','win','dizzy'].includes(reading.key))continue
  if(reading.key==='self'&&!self.test(event))continue
  if(reading.key==='acclaim'&&!confirmedClap.test(event)&&!/(?:会場|客席|劇場|観客).{0,7}(?:沸[いく]|湧[いく])/.test(event))continue
  if(/(?:ジャンプ|キック|宙返り|スピン|ダッシュ|蹴り|前宙|バク宙).{0,13}(?:拍手を|手を[叩た])/.test(event)&&!self.test(event))continue
  checked.add(prefix)
  const save=/逆立[ちっつ]|倒立|さかだち|ハンドスタンド|とうりつ/.test(prefix)?null:directBalance(prefix)
  const setup=save?.intent??resolve(prefix.replace(/(?:を|の|後|あと|からの|から)$/,''))
  if(!setup?.plan)continue
  // Keep simultaneous actions with the flight interpreter. It needs
  // the original verb, including the ending that disappeared at a split.
  if(setup.plan==='levitate'&&!setup.signal1&&/(?:[手腕]を[振ふ]|バイバイ|挨拶|手を上げ|手を広げ)/.test(prefix))continue
  const steps=setup.plan.split('-')
  const recovery=steps.at(-1)==='balance'
  if(!recovery&&(steps.length!==1||!['jump','conduct','violin','invert','gravity',...courtMoves].includes(setup.plan)&&!isAerial(setup.plan)))continue
  if(!recovery&&/(?:踏みとど|腕を回[しす]|耐え|急停止|逆噴射|おっと|こらえ|立て直|よろ|持ち直|急制動|ブレーキ)/.test(s))continue
  if(recovery&&/(?:おっと|こらえ|立て直|よろ|持ち直|踏みとど|反動|腕を回|ブレーキ|急制動|転倒)/.test(event))continue
  const result=playEnding(setup,reading.key,fixed?.id??last)
  if(result)return result
 }
}
