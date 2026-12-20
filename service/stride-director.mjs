// Keep an uninterrupted action together even when it contains an
// apparent second action ("the ground vanished" or "the rope caught").
// Intent composition is bounded to six explicit beats.
import {strideAction,readStride,strideHint,skipSubject,optionsError,skipStyle} from './stride-language.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
import {beside,action} from './acted-beat.mjs'
import {joinScenes} from './air-director.mjs'
import {readOutcome,consequences} from './air-story.mjs'
import {playEnding} from './air-endings.mjs'
import {routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

const stride=r=>strideMoves.includes(r?.plan)
const only=/(?:だけ|のみ|以外なし|余計な.{0,3}なし|(?<!消える|落ちる|落下する|引っかかる|ひっかかる|慌てる|する|転ぶ|つまずく)オチ(?:は|が|を)?(?:不要|いらない|なし|無し|抜き|ぬき)|他は(?:不要|いらない))(?:で|ね|にして|お願い|やって)?[!。,.]*$/
const normal=/(?:失敗|ミス)(?:せず|をせず|せぬ|しない)|(?:失敗|落下|パニック|引っかかり|オチ|ミス)(?:は|を)?(?:無し|なし|不要|付けない|いらない|抜き|ぬき)|(?:引っ?か[かけ]|引っ?掛[かけ]|失敗し|ミスし|落ち|慌て|消え)(?:な[いく]|ず)|成功|普通に(?:着地|降り)/
const audience=/(?:友達|友人|みんな|皆|誰|だれ|会場|観客|客席|観衆|大勢|[観聴]衆|スタンド|周り|同級生|相手|仲間)(?:は|にも|には|が|も|に|から)|拍手喝采|歓声/
const solo=s=>!audience.test(s)||/(?:客席|友達|相手|みんな|観客|仲間|皆)に(?:向かって|向けて)?(?:[一お]礼|お辞儀|手を[振ふ]|[両左右]手|ピース)/.test(s)

const clean=s=>s.replace(/^(?:[、。,.!…]|その後|そのあと|そして|いきなり|そのまま|それで|それから|まずは?|最初[はに]|最後[には]|次に|続いて|着地(?:して|したら|と同時に|しながら)|降り(?:て|たら))+|[、。,.!…]+$/g,'')
const reaction=/(?:お?[じ辞][ぎ儀]|礼|会釈|拍手|バイバイ|ばいばい|[手腕]を?[振ふ]|ドヤ|どや|得意満面|[挨拶]|あいさつ|胸を|頭を[か掻]|照れ|恥ずかし|[踊躍]|ダンス|倒れ|崩れ|寝転|土下座|[頷驚]|びっくり|万歳|[がガ][っッ][つツ]|ガッツ|ガッカリ|がっかり|しょんぼり|地団駄|ジャンプ|宙返り|呆然)/
const cut=/(?<=[ただ])のち|(?<=遊ん|跳ん|飛ん|駆け込ん)だら|の次[はに]|の[し締]め(?:くくり)?に|[、。,.!…→⇒]+|(?:をやって|して|て|た|だ|で)から|(?<=[たのだ])(?:あと|後|直後)[でに]?|からの|(?:次|続い)て|そのあと|その後|それから|そして|次に|最後[には]|(?:着地|降り|戻っ)(?:と同時に|したら|して|たら|て|のあと)|(?<=跳び|飛び|とび|縄|走|ラン|[一二三四五六七八1-8]回)から(?![回跳])|(?:が|を)?(?:終わっ|終え|[決きキ][めメ])(?:たら|てから|て)(?=得意|お辞儀|一礼|[礼拍踊胸頭照手驚万土会両左右]|ドヤ|どや|ダンス)|(?<=決め|走っ|跳ん|飛ん|振っ|披露し|かけ|駆け|した|走り終え|てき|終わっ|着い|かかっ|かけ|掛け|しまっ|絡[んま]|踊っ|し|ん)(?<!隠し)[てでた](?=[膝両左右手腕拍万驚礼照頭恥踊頷寝土崩倒会縄駆空宙月胸地]|ドヤ|どや|ダンス|お辞儀|一礼|ジャンプ|次は|そのまま)|で(?=ドヤ|どや|得意満面|胸を張|ガッツポーズ)|(?<=跳び|とび|飛び|ラン|走り|駆け)の?後[にで]?/g

function adjacent(s){
 if(!reaction.test(s)||!solo(s)||blocksMotion(s))return
 if(/(?:[膝ひざ]から|床に|そのまま|^)(?:崩れ|倒れ)/.test(s))return action('collapse')
 if(/(?:恥ずかし|照れ|頭を[掻か])/.test(s))return action('scratch')
 if(/^(?:客席に|みんなに|お客さんに)?(?:一礼|お辞儀|礼|会釈)/.test(s))return action('bow')
 if(/(?:胸を張|ドヤ|どや|得意満面|ガッツポーズ)/.test(s))return action('proud')
 if(/(?:[両左右]手で(?:挨拶|あいさつ)|[手腕]を?[振ふ]|手で手を?[振ふ]|バイバイ|ばいばい)/.test(s)){
  const side=s.match(/([左右両])(?:の)?(?:手|腕)/)?.[1]
  return action('wave',side?{hand1:{両:'both',左:'left',右:'right'}[side]}:{})
 }
 if(/拍手/.test(s))return action('clap')
 const r=beside(s)
 return r?.plan&&!r.plan.includes('-')?r:undefined
}
function arrange(rows,s){
 const i=rows.findLastIndex(stride)
 if(i===-1)return
 if(rows.length>6)return optionsError('連続する演技は6場面までです。')
 const takes=[]
 function add(label,beats){
  if(beats.length>6||takes.length===3)return
  const intent=joinScenes(beats),title=routineText(intent)
  if(takes.some(t=>t.intent.plan===intent.plan))return
  takes.push({intent,label,title,note:title})
 }
 const main=rows[i],rope=main.plan==='skip',accident=main.landing1
 add('そのまま',rows)
 if(!only.test(s)){
  const after=(label,...plans)=>add(label,[...rows,...plans.map(plan=>action(plan))])
  if(i===rows.length-1){
   if(accident){
    after(rope?'誰も見てないよね':'平気なふり','turn','scratch')
    if(!normal.test(s))after('足に力が入らない','collapse')
    else after('顔を上げて笑顔で応える','nod','wave')
   }else{
    after(rope?'記録更新！':'空の上で決めて一礼',...rope?['cheer','proud']:['proud','bow'])
    if(!normal.test(s)){
     add(rope?'あっ、足が…':'道が途中で切れる',[...rows.slice(0,-1),{...main,landing1:rope?'snag':'panic'},action('scratch')])
    }else after('照れながら手を振る','scratch','wave')
   }
  }
  const at=i&&stride(rows[i-1])?0:i
  for(const [label,id] of [['ひと呼吸おく','nod'],['見られているか気にする','turn'],['自信満々で挑戦','proud']]){
   if(rows[at-1]?.plan!==id)add(label,[...rows.slice(0,at),action(id),...rows.slice(at)])
  }
 }
 const {intent,note}=takes[0]
 return {intent,note,source:'suggestion',directed:true,takes,selected:0}
}

function follow(actionBefore,after){
 const outcome=readOutcome(after)
 const what=outcome?.key??(audience.test(after)&&/歓声|拍手|湧[いく]|喝采/.test(after)?'acclaim':
   /見られ|赤面|気まず/.test(after)?'shy':/力尽き|へとへと/.test(after)?'spent':undefined)
 if(what)return playEnding(actionBefore,what)
}
export function directStride(text){
 // In conversational prompts the finished action may be tacked
 // on as a condition. Recover the chronology before identifying cuts.
 const s=readStride(text).replace(/^(.{1,38}?)[、。,.](.{2,32}(?:た|だ|の)(?:あと|後)(?:で|に))[。!]*$/,'$2、$1')
 if(!strideHint(s)||skipSubject(s))return
 if(/(?:やめ|じゃなく|ではなく|の代わりに|しないで|ないで|せずに|絶対に?しない)/.test(s)&&!/(?:失敗|ミス|引っ?か|[慌焦]|足場|落下|回転|消え|オチ|じゃなく|ではなく)/.test(s))return
 const main=strideAction(s)
 if(main?.error)return main
 // Do not turn the missing ground into a second (unrequested)
 // collapse. It already lives inside the moving cycle.
 const reveal=main?.landing1&& !/(?:着地|降り|その後|[、。,.→]|してから|跳んでから|終[わえ]|[最終]後)/.test(s)
 if(main&&audience.test(s)){
  for(const [before,after] of consequences(s)){
   if(!audience.test(after))continue
   const a=strideAction(before)
   const result=a?.plan&&follow(a,after)
   if(result)return result
  }
 }
 if(!reveal||reaction.test(s)){
  const cuts=[...s.matchAll(cut)].slice(0,10)
  if(cuts.length&&cuts.length<10){
   const cache=new Map()
   const one=t=>{
    t=clean(t)
    if(!t||/^(?:縄|ロープ|ひも|紐|手|手首|[足脚])(?:が|の|を).{0,5}(?:速さ|[高長]さ|回し方|順番)(?:は|を|が)/.test(t)||/^(?:.*[0-9一二三四五六七八九]回|.*[0-9一二三四五六七八九]歩)$/.test(t)&&!strideHint(t))return
    if(!cache.has(t)){
     const a=strideAction(t)??adjacent(t)
     if(a?.plan)validateRoutine(a)
     cache.set(t,a?.plan?a:undefined)
    }
    return cache.get(t)
   }
   const tails=[]
   // Try longer cuts first. When a clause is only a modifier, leave
   // it attached to its action instead of inventing a second beat.
   for(let i=cuts.length;i>=0;i--){
    const from=i?cuts[i-1].index+cuts[i-1][0].length:0
    for(let j=cuts.length;j>=i;j--){
     if(j!==cuts.length&&!tails[j+1])continue
     const raw=s.slice(from,cuts[j]?.index)
     const next=j!==cuts.length?tails[j+1]:[]
     const head=one(raw)
     if(!head)continue
     if(stride(head)&&stride(next[0])){
      const explicit=/から|続い|そして|[→⇒]|次|あと|後/.test(cuts[j][0])
      if(head.plan===next[0].plan&&!explicit&&!skipStyle(raw))continue
     }
     const score=(stride(head)?4:1)+next.reduce((n,a)=>n+(stride(a)?4:1),0)
     if(score>(tails[i]?.score??0)){
      tails[i]=[head,...next]
      tails[i].score=score
     }
    }
   }
   if(tails[0]?.length>1&&tails[0].some(stride))return arrange(tails[0],s)
   for(const m of cuts){
    const after=clean(s.slice(m.index+m[0].length))
    if(!after||!/(?:観客|会場|誰も|みんな|気まず|見られ|大歓声|力尽き|赤面|へとへと|客席|拍手喝采|大成功|静ま|大喜び|誰一人)/.test(after))continue
    const head=one(s.slice(0,m.index))
    const result=stride(head)&&follow(head,after)
    if(result)return result
   }
  }
 }
 if(!main)return
 if(!reveal&&!(main.landing1&&/(?:宙ぶらりん|足場|足元|足下|地面|下の雲|道が|床が|気[付づ]い)/.test(s)&&!reaction.test(s))){
  for(const [before,after] of consequences(s)){
   const head=strideAction(before)
   if(!head?.plan)continue
   if(main.landing1&&/(?:慌て|あわて|パニック|焦|[ばバ][たタ]|落下|空振り|足が空回り)/.test(after)&&!reaction.test(after))continue
   if(/足[元場]|地面|床|靴|失敗|[引ひ]っ?[か掛]|縄|ひも|絡|もつれ|つま[ずづ]/.test(after))continue
   const next=adjacent(after)
   if(next)return arrange([head,next],s)
   if(/^[1-9一二三四五六七八九]回目/.test(after))continue
   if(/(?:[0-9一二三四五六七八九十]+(?:回|歩|連|セット|度)|[をが]?[左右](?:から|[脚足]|手)|だけ|のみ|[速早遅高低][くめい])/.test(after))continue
   const result=follow(head,after)
   if(result)return result
  }
 }
 return arrange([main],s)
}
