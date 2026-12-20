// A change in feeling can span several clauses inside one beat. Do not
// insert a return to the neutral stance at every comma. Only split off
// a separate, named action. Keep an explicit landing inside its jump.
import {pulseWords} from './pulse-features.mjs'
import {pulseAction,pulseHint,pulseError,forbiddenPulse} from './pulse-language.mjs'
import {pulseMoves} from '../src/authoring/pulse.mjs'
import {routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {beside,action} from './acted-beat.mjs'
import {joinScenes,simpleBeat} from './air-director.mjs'
import {strideAction} from './stride-language.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'
const main=r=>pulseMoves.includes(r?.plan)
const extra=/拍手|クラップ|お[辞じ][儀ぎ]|会釈|一礼|礼を|手を[振ふ]|バイバイ|挨拶|おはよ|[前後]宙|宙返|逆立|倒立|その場で踊|踊|ダンス|縄|なわとび|二重跳|空[を中](?:全力で)?(?:[駆走か]け?|ダッシュ)|崩れ|倒れ|寝転|土下座|地団[駄太]|じだんだ|平伏|ドヤ|どや|胸を張|驚[いきく]|びっくり|ガッツポーズ|得意げ|頭を?[掻か]|頷|首を[か傾]|振り返|[両手腕]+を腰に|飛び蹴り|波動|溜めて放/
const speaker=/(?:友達|友人|会場|周り|観客|大勢|親友|仲間|相手|あの人|他人|みんな|皆|誰か|彼女?|人)(?:全員|が|も|の|を)/
const chained=/次に|続いて|[→⇒]|それから|からの|さらに|場面|もう一回|二つ目|その[後あ]|もう一度|してから|してそして|[だた]後(?:で|に)|終え[たて]|最後[はに]/
const cuts=/[、。,.→⇒!…]+|したあと|で(?=(?:全力で|激しく|ノリノリで|[ひ一]しきり)?(?:激し|踊|ダンス|地団駄|土下座))|(?:して|た|だ|て|で)から|からの|その後[でに]?|それから|そして|そのあと[でに]?|続いて|最後[には]|次に|(?<=[たのだ])(?:直後|後|あと)(?:で|に|の)?|終わったら|着地(?:したら|してから|した後|して)|(?:して|(?<=踊っ|跳ん|飛ん|振っ|頷い|てき|崩れ|跳び|し|踏ん|ん|止め|て|終え|び|げ|っ|笑っ|落ち込ん|え|思っ|まっ|覗い|続け|立っ|り|叩い)[てで])(?=から|次|その|続い|気持|大喜|感情|情緒|天国|ぬか喜|[お空手腕足腰時感左拍右両喜落土激地踊寝崩飛跳会宙胸膝一驚]|ドヤ|どや|ダンス|ジャンプ|フリーズ|しょんぼり|がっかり)/g
const clean=s=>s.replace(/^(?:[、,。.→⇒]|まずは?|そのまま|[最結]後[には]|最初[には]|その次に?|もう一度|さらに|それから|最後|そして|次[はに]|それで|または|から)+|[、,。.]+$/g,'')
function neighbour(s){
 if(!extra.test(s)||/大?喜[びん]|落胆|しょげ|がっかり|ぬか喜|失望|がっくり|悲し/.test(s)&&!/^大喜び$/.test(s)||speaker.test(s)||blocksMotion(s)||/けど|なのに|のに|みたい|ような|とき|思っ|そうに|してい[るた]人/.test(s))return
 if(/びっくり|驚い|驚く/.test(s))return action('shock')
 if(/首を(?:かし|傾)/.test(s))return action('tilt')
 if(/振り返/.test(s))return action('turn')
 if(/縄|なわとび|二重跳|(?:空|宙).{0,4}(?:走|駆け|ダッシュ)/.test(s))return strideAction(s)
 if(/じだんだ|地団[駄太]/.test(s))return action('stomp')
 if(/^一礼(?:の|する)?$/.test(s))return action('bow')
 if(/平伏|土下座/.test(s))return action('dogeza')
 if(/激し|狂|キレキレ|全力/.test(s)&&/踊|ダンス/.test(s))return action('wild')
 if(/頭を?[掻か][くい]/.test(s))return action('scratch')
 if(/得意げ|ドヤ|どや|胸を張/.test(s))return action('proud')
 if(/(?:左|右|両)?手を[振ふ]|バイバイ/.test(s))return action('wave',/左/.test(s)?{hand1:'left'}:/両/.test(s)?{hand1:'both'}:{})
 const row=beside(s)??simpleBeat(s)
 return row?.plan&&!row.plan.includes('-')?row:undefined
}

// Build a different cause or consequence. A specified ending (including
// the person who is meant to perform it) remains at the end of each take.
const leadIns={
 thrill:[['半信半疑から大喜び','tilt'],['びっくりしてから弾む','shock']],
 rescue:[['一度は諦めかける','turn'],['手を伸ばしても届かず…','reach']],
 hasty:[['自信満々で始める','proud'],['何かを見つける','reach']],
 swing:[['疑いながら確かめる','tilt'],['最初は強気','proud']],
 dip:[['期待して手を伸ばす','reach'],['覚悟を決める','nod']],
 wilt:[['視線をそらしてから','turn'],['衝撃を受けてから','shock']],
 paused:[['時計を止めるつもりで','reach'],['見せ場の前に一礼','bow']],
 thaw:[['先に違和感に気づく','tilt'],['自信満々で試す','proud']],
 retry:[['失敗を取り戻す','shock'],['手を伸ばして時を戻す','reach']]
}
const noExtras=/(?:だけ|のみ|以上|おしまい|他はなし|オチなし|追加なし|余計な動き(?:は|を)?(?:いらない|なし|無し|禁止|不要))(?:で|にして|お願い|ください|ね)?[。!.]*$/
const ending=/(?:最後|ラスト|終わり|終えて|で終|に終|結局|締め|終える|幸せ|ハッピー|最終的に|結末|着地|降りて|手を[振ふ]|照れ|隠し|ごまか|しょんぼり|ぐったり|普通|そのまま|オチ|なし|無し|不要|やめ|以外|止めておく|終止)/
const waver=/コース|高低差|忙し|情緒|乱高下|大波|シーソー|喜怒哀楽|一喜一憂|浮き沈|アップダウン/
function perform(rows,s){
 const i=rows.findLastIndex(main)
 if(i<0)return
 if(rows.length>6)return pulseError('一度に演じられるのは6場面までです。')
 const r=rows[i]
 const role=r.role1??(r.plan==='lag'?'thaw':'thrill')
 const title={thrill:'喜びを爆発させる',rescue:'がっかりからの大逆転',hasty:'喜ぶのが早すぎた',swing:'最後は大喜び',dip:'最後にもうひと落ち',wilt:'肩まで力が抜ける',
  thaw:'手だけ先に動き出す',paused:'空中でぴたり',retry:'途中まで巻き戻る'}[role]
 const takes=[]
 const add=(label,list)=>{
  if(list.length>6||takes.length===3)return
  const intent=joinScenes(list)
  if(takes.some(v=>v.intent.plan===intent.plan&&v.intent['role'+(i+1)]===intent['role'+(i+1)]&&v.intent['landing'+(i+1)]===intent['landing'+(i+1)]))return
  const note=routineText(intent)
  takes.push({intent,label,note,title:note})
 }
 add(title,rows)
 if(rows.length<6&&!noExtras.test(s)){
  const before=(label,plan)=>{if(rows[i-1]?.plan!==plan)add(label,[...rows.slice(0,i),action(plan),...rows.slice(i)])}
  const after=(label,...ids)=>add(label,[...rows,...ids.map(id=>action(id))])
  if(rows.length===1&&!ending.test(s)){
   const change=(label,patch)=>add(label,[{...r,...patch}])
   if(r.plan==='lag'&&!r.landing1){
    change('着地したら照れ隠し',{landing1:'glitch'})
    change('気力まで止まる',{landing1:'wilt'})
   }else if(waver.test(s)&&['swing','dip'].includes(role)&&!/(?:喜び|絶望|大喜び|朗報|悲報|がっかり|最高|地獄|失望|落胆|やった|嬉し)/.test(s)){
    change(role==='dip'?'大逆転で終わる':'希望が見えたと思ったのに',{role1:role==='dip'?'swing':'dip'})
    if(!r.signal1)after('振り回されてへとへと','collapse')
   }else if(r.plan==='pulse'){
    if(['thrill','rescue','swing'].includes(role)){
     if(/表彰|優勝|[一1]位|舞台|主役|出演|授賞|拍手|観客|発表/.test(s))after('晴れ舞台で一礼','open','bow')
     else if(/親友|仲間|彼女|会え|君|一緒|一同/.test(s))after('仲間に知らせる','wave')
     else if(!r.signal1&&/お祭り|ノリノリ|最高潮|[はハ]しゃ|飛び跳ね|祝杯/.test(s))after('そのまま踊り出す','dance')
     else after('自信たっぷりに決める','proud')
    }else if(role==='hasty'&&/勘違|早とちり|間違|うそ|誰|別人|そっくり|よく見|見直|人違い|ぬか/.test(s))after('気まずくて目をそらす','turn','scratch')
    else if(!r.signal1&&/だめ|ガーン|絶望|地獄|ダメ|どん底|最悪|涙|無理|もう|失格/.test(s))after('こらえきれず膝から崩れる','collapse')
    else if(!r.signal1&&role==='dip')after('悔しさに足を踏み鳴らす','stomp')
    else after('照れて頭をかく','scratch')
   }
  }
  for(const [label,id] of [...leadIns[role],['一瞬びっくりしてから','shock'],['そっとうなずく','nod']])before(label,id)
 }
 return {intent:takes[0].intent,note:takes[0].note,source:'suggestion',directed:true,takes,selected:0}
}

export function directPulse(text){
 const s=pulseWords(text)
 if(!s||s.length>80||forbiddenPulse(s))return
 const full=pulseAction(text)
 if(full?.error)return full
 // A raised fist is already the pose in the second jump.
 const gestures=full?.plan==='pulse'&&/ジャンプ|飛び上が|跳[んぶ]/.test(s)&&!/[→⇒]|続いて|次に/.test(s)?s.replace(/ガッツポーズ/g,''):s
 const mixed=extra.test(gestures)||chained.test(s)&&pulseHint(s)
 if(!mixed||full?.plan==='pulse'&&!extra.test(gestures)&&!/次に|その次|また別|もう一度|(?:まず|最初).{1,30}続いて/.test(s))return full?perform([full],s):undefined
 if(!pulseHint(s)&&!full&&!(chained.test(s)&&/(?:負[けっ]|勝[利った]|期待|決定|間違|だめ|駄目|大成功)/.test(s)))return
 const matches=Array.from(s.matchAll(cuts))
 if(matches.length&&matches.length<=10&&(!speaker.test(s)||/自分|僕|私|俺/.test(s))){
  const cache=new Map()
  const single=t=>{
   const a=clean(t)
   if(!a)return
   if(!cache.has(a)){
    const r=neighbour(a)??pulseAction(a)
    if(r?.plan)validateRoutine(r)
    cache.set(a,r?.plan?r:undefined)
   }
   return cache.get(a)
  }
  const tails=[]
  for(let i=matches.length;i>=0;i--){
   const begin=i===0?0:matches[i-1].index+matches[i-1][0].length
   for(let j=matches.length;j>=i;j--){
    const tail=j===matches.length?{rows:[],score:0}:tails[j+1]
    if(!tail)continue
    const head=single(s.slice(begin,matches[j]?.index))
    if(!head)continue
    const next=tail.rows[0]
    // A second predicate can describe the same pose. Do not
    // award an extra beat for "chest out and look smug".
    if(next&&next.plan===head.plan&&!main(head)&&!chained.test(matches[j][0]))continue
    if(main(head)&&next){
     const cut=matches[j][0]
     if(head.plan===next.plan){
      const repeat=/^(?:[、,。.!…]*)(?:[→⇒]|続いて|次に|その次|もう一度|もう一回)/.test(s.slice(matches[j].index))||/^(?:[、,。.!…]*)(?:もう一度|もう一回)/.test(s.slice(matches[j].index+cut.length))
      if(!repeat)continue
      // Two opposite moods on the same breath should share a
      // landing. Preserve an explicit restart or changes of side.
      if(head.plan==='pulse'&&!/もう一|続い|次に|場面/.test(s)&&
       [head,next].every(x=>!x.role1||x.role1==='wilt')&&head.role1!==next.role1&&
       Object.keys(next).every(k=>['motion','plan','role1'].includes(k))){
       const combined=single(s.slice(begin,matches[j+1]?.index))
       if(combined?.plan==='pulse'&&['hasty','rescue'].includes(combined.role1))continue
      }
     }
     if(head.plan==='lag'&&full?.plan==='lag'&&full.landing1&&!/[→⇒]|してから|次に|続いて|直後/.test(cut)&&(['wave','scratch','sad'].includes(next.plan)||next.role1==='wilt'||next.plan==='pulse'&&/降り|着地|地面|復帰|落ちて/.test(s.slice(matches[j].index))))continue
    }
    // Reward a performed transition over a loose fragment, but do
    // not turn every comma inside an arc into a change of scene.
    const score=(main(head)?3:1)+tail.score+(main(head)?({dip:2,swing:2,rescue:1,hasty:1}[head.role1]??0):0)
    const separate=next&&main(head)!==main(next)&&chained.test(matches[j][0])
    const total=score+(separate ? .5 : 0)
    if(total>(tails[i]?.score??0))tails[i]={score:total,rows:[head,...tail.rows]}
   }
  }
  if(tails[0]?.rows.length>1&&tails[0].rows.some(main))return perform(tails[0].rows,s)
 }
 if(full)return perform([full],s)
}
